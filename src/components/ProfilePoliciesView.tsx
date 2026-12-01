import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  Bookmark,
  CalendarRange,
  CheckCircle2,
  Compass,
  Download,
  Gauge,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  Lock,
  Mail,
  Monitor,
  Moon,
  Shield,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import type { CourseCatalogItem, EnrollmentRecord, LocaleCode, Subject, UserSummary, XpLedgerEntry } from '../shared/types';
import { getLevelCheckCopy, LEVEL_CHECK_SUBJECTS, type LevelCheckState } from '../lib/level-check';
import { getTourCopy } from '../lib/product-tour';
import { t } from '../lib/i18n';
import { apiFetch, persistCachedUserSummary, readJsonSafely } from '../lib/auth-client';
import { notificationCopy } from '../lib/notification-copy';
import { describeError, notify } from '../lib/notifications';
import { resolveBookmarkedCourses } from '../lib/course-bookmarks';
import { calculatePasswordStrength } from './AuthPageView';
import {
  resolveCachedCourseDetails,
  type CachedCourseEntry,
  type ServiceWorkerAvailability,
} from '../lib/offline-cache';
import type { BrowserNotificationPermission } from '../lib/study-notifications';
import { buildWeeklyStudyDigest } from '../lib/study-features';
import type { ThemeMode } from '../lib/theme';
import type { AmbientFocusAudioController } from '../hooks/useAmbientFocusAudio';
import { AudioSettingsPanel } from './AudioSettingsPanel';
import { InteractiveDotGrid } from './ui/InteractiveDotGrid';
import { BrutalBookmarkSkeleton, ContentReveal } from './ui/BrutalSkeleton';

interface ProfilePoliciesViewProps {
  locale: LocaleCode;
  theme?: ThemeMode;
  themeSyncWithOs?: boolean;
  onToggleThemeSyncWithOs?: (nextSyncWithOs: boolean) => void;
  onSelectManualTheme?: (manualTheme: ThemeMode) => void;
  ambientAudio?: AmbientFocusAudioController;
  user: UserSummary | null;
  courses: CourseCatalogItem[];
  catalogLoading?: boolean;
  enrollments: EnrollmentRecord[];
  xpLedger?: XpLedgerEntry[];
  bookmarkBusyId: string | null;
  swStatus: ServiceWorkerAvailability;
  cachedEditionKeys: ReadonlySet<string>;
  goalNotificationsEnabled: boolean;
  notificationPermission: BrowserNotificationPermission;
  onToggleGoalNotifications: (nextEnabled: boolean) => Promise<{
    enabled: boolean;
    permission: BrowserNotificationPermission;
    error?: string;
  }>;
  onSendTestNotification: () => Promise<{ sent: boolean; reason?: string }>;
  onClearCourseCache: (courseId: string, editionLocale: LocaleCode) => Promise<void>;
  onToggleBookmark: (courseId: string) => Promise<void>;
  onOpenBookmarkedCourse: (courseId: string, openLocale: LocaleCode) => void;
  onUpdateProfile: (patch: {
    displayName: string;
    preferredLocale: LocaleCode;
    timezone: string;
    leaderboardOptIn: boolean;
    leaderboardPseudonym: string;
    weeklyDigestEmailEnabled?: boolean;
  }) => Promise<void>;
  onToggleWeeklyDigestEmail?: (enabled: boolean) => Promise<void>;
  onPasswordUpdated?: (user: UserSummary) => void;
  onAccountDeleted: () => Promise<void>;
  onRequireAuth: () => void;
  onReplayTour?: () => void;
  levelCheckState?: LevelCheckState;
  onOpenLevelCheck?: (subject: Subject) => void;
}

export const ProfilePoliciesView: React.FC<ProfilePoliciesViewProps> = ({
  locale,
  theme = 'dark',
  themeSyncWithOs = false,
  onToggleThemeSyncWithOs,
  onSelectManualTheme,
  ambientAudio,
  user,
  courses,
  catalogLoading = false,
  enrollments,
  xpLedger = [],
  bookmarkBusyId,
  swStatus,
  cachedEditionKeys,
  goalNotificationsEnabled,
  notificationPermission,
  onToggleGoalNotifications,
  onSendTestNotification,
  onClearCourseCache,
  onToggleBookmark,
  onOpenBookmarkedCourse,
  onUpdateProfile,
  onToggleWeeklyDigestEmail,
  onPasswordUpdated,
  onAccountDeleted,
  onRequireAuth,
  onReplayTour,
  levelCheckState = {},
  onOpenLevelCheck,
}) => {
  const strings = t(locale);
  const toastCopy = notificationCopy(locale);
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [preferredLocale, setPreferredLocale] = useState<LocaleCode>(user?.preferredLocale || locale);
  const [timezone, setTimezone] = useState(user?.timezone || 'Asia/Tashkent');
  const [leaderboardOptIn, setLeaderboardOptIn] = useState(user?.leaderboardOptIn || false);
  const [pseudonym, setPseudonym] = useState(user?.leaderboardPseudonym || '');
  const [weeklyDigestEnabled, setWeeklyDigestEnabled] = useState<boolean>(
    Boolean(user?.weeklyDigestEmailEnabled)
  );

  // Password management states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);

  const passwordStrength = useMemo(() => calculatePasswordStrength(newPassword), [newPassword]);
  const [digestBusy, setDigestBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [clearingKey, setClearingKey] = useState<string | null>(null);
  const [notifBusy, setNotifBusy] = useState(false);

  const weeklyDigest = useMemo(
    () =>
      buildWeeklyStudyDigest({
        xpLedger,
        enrollments,
        courses,
        locale,
      }),
    [xpLedger, enrollments, courses, locale]
  );

  const handleToggleDigestEmail = async () => {
    const next = !weeklyDigestEnabled;
    setWeeklyDigestEnabled(next);
    setDigestBusy(true);
    try {
      if (onToggleWeeklyDigestEmail) {
        await onToggleWeeklyDigestEmail(next);
      } else if (user) {
        await onUpdateProfile({
          displayName,
          preferredLocale,
          timezone,
          leaderboardOptIn,
          leaderboardPseudonym: pseudonym,
          weeklyDigestEmailEnabled: next,
        });
      }
      notify.success(next ? toastCopy.profile.digestOn : toastCopy.profile.digestOff);
    } catch (err) {
      setWeeklyDigestEnabled(!next);
      notify.error(toastCopy.profile.digestFailed, describeError(err, toastCopy.common.genericError));
    } finally {
      setDigestBusy(false);
    }
  };

  const cachedCourses = useMemo(
    () => resolveCachedCourseDetails(cachedEditionKeys, courses),
    [cachedEditionKeys, courses]
  );

  const bookmarkedCourses = useMemo(
    () =>
      resolveBookmarkedCourses({
        bookmarkedIds: user?.bookmarkedCourseIds ?? [],
        courses,
        locale,
        enrollments,
      }),
    [user?.bookmarkedCourseIds, courses, locale, enrollments]
  );

  const handleClearCourseCache = async (entry: CachedCourseEntry) => {
    setClearingKey(entry.key);
    try {
      await onClearCourseCache(entry.courseId, entry.locale);
      notify.success(toastCopy.profile.cacheCleared, strings.offlineManager.clearedNotice);
    } catch (err) {
      notify.error(toastCopy.profile.cacheClearFailed, describeError(err, toastCopy.common.genericError));
    } finally {
      setClearingKey(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onUpdateProfile({
        displayName,
        preferredLocale,
        timezone,
        leaderboardOptIn,
        leaderboardPseudonym: pseudonym,
      });
      // The saved locale may differ from the current one; confirm in the language now active.
      const savedCopy = notificationCopy(preferredLocale);
      notify.success(savedCopy.profile.saved, t(preferredLocale).profile.savedStatus);
    } catch (err) {
      notify.error(toastCopy.profile.saveFailed, describeError(err, toastCopy.common.genericError));
    }
  };

  const handleExport = async () => {
    try {
      const res = await apiFetch('/api/me/export');
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || toastCopy.common.genericError);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `econova-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify.success(toastCopy.profile.exported, a.download);
    } catch (err) {
      notify.error(toastCopy.profile.exportFailed, describeError(err, toastCopy.common.genericError));
    }
  };

  const handleDelete = async () => {
    try {
      const res = await apiFetch('/api/me/account', { method: 'DELETE' });
      const out = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(out.error || strings.profile.deleteError);
    } catch (err) {
      notify.error(toastCopy.profile.deleteFailed, describeError(err, strings.profile.deleteError));
      return;
    }
    await onAccountDeleted();
  };

  const notificationsActive =
    goalNotificationsEnabled && notificationPermission === 'granted';

  const handleToggleNotifications = async () => {
    setNotifBusy(true);
    try {
      const next = !goalNotificationsEnabled;
      const result = await onToggleGoalNotifications(next);
      if (result.error) {
        notify.warning(toastCopy.studyGoal.remindersFailed, result.error);
      } else if (result.enabled) {
        notify.success(toastCopy.studyGoal.remindersOn, strings.notifications.enabledNotice);
      } else {
        notify.info(toastCopy.studyGoal.remindersOff, strings.notifications.disabledNotice);
      }
    } catch (err) {
      notify.error(toastCopy.studyGoal.remindersFailed, describeError(err, toastCopy.common.genericError));
    } finally {
      setNotifBusy(false);
    }
  };

  const handleTestNotification = async () => {
    setNotifBusy(true);
    try {
      const res = await onSendTestNotification();
      if (res.sent) {
        notify.success(toastCopy.studyGoal.testSent, strings.notifications.testSent);
      } else {
        notify.warning(toastCopy.studyGoal.testFailed, res.reason || strings.notifications.deniedHelp);
      }
    } catch (err) {
      notify.error(toastCopy.studyGoal.testFailed, describeError(err, toastCopy.common.genericError));
    } finally {
      setNotifBusy(false);
    }
  };

  const rawBookmarkCount = user?.bookmarkedCourseIds?.length ?? 0;

  const bookmarksSection = (
    <section
      aria-labelledby="bookmarked-courses-title"
      className="relative overflow-hidden space-y-4 rounded-xl border-2 border-slate-500 bg-white/25 p-5 sm:p-6 shadow-[8px_8px_0px_#000000] backdrop-blur-2xl dark:border-[#222B3D] dark:bg-[#101522]/25"
      data-testid="profile-bookmarks-section"
    >
      <InteractiveDotGrid testId="profile-bookmarks-dot-grid" />
      <div className="relative z-10 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-3">
        <div>
          <h2
            id="bookmarked-courses-title"
            className="flex items-center gap-2 text-base font-semibold text-ink"
          >
            <Bookmark className="h-4 w-4 text-accent fill-accent" aria-hidden="true" />
            <span>{strings.bookmarks.sectionTitle}</span>
          </h2>
          <p className="mt-1 text-xs text-muted">{strings.bookmarks.sectionSubtitle}</p>
        </div>
        {user && (
          <span
            className="font-mono text-xs tabular-nums text-muted"
            aria-live="polite"
            data-testid="profile-bookmarks-count"
          >
            {rawBookmarkCount === 1
              ? strings.bookmarks.countSingular
              : `${rawBookmarkCount} ${strings.bookmarks.countPlural}`}
          </span>
        )}
      </div>

      {!user ? (
        <div className="rounded-lg border-2 border-slate-500 bg-white/40 p-4 text-xs text-muted backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/55">
          {strings.bookmarks.emptyGuest}
        </div>
      ) : catalogLoading && rawBookmarkCount > 0 && bookmarkedCourses.length === 0 ? (
        <BrutalBookmarkSkeleton count={Math.min(rawBookmarkCount, 3)} locale={locale} />
      ) : bookmarkedCourses.length === 0 ? (
        <div
          className="rounded-lg border-2 border-slate-500 bg-white/40 p-4 text-xs text-muted backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/55"
          data-testid="profile-bookmarks-empty"
        >
          {strings.bookmarks.emptyAuthenticated}
        </div>
      ) : (
        <ContentReveal>
          <ul className="space-y-2.5" aria-label={strings.bookmarks.sectionTitle}>
            {bookmarkedCourses.map((item) => (
              <li
                key={item.courseId}
                data-testid={`profile-bookmark-item-${item.courseId}`}
                className="flex flex-col gap-3 rounded-lg border-2 border-slate-500 bg-white/40 p-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between dark:border-[#222B3D] dark:bg-[#080B14]/55"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
                    <span>
                      {strings.subjects[item.subject]} · {strings.levels[item.level]} · {item.estimatedMinutes} min
                    </span>
                    {item.enrollment && (
                      <span className="font-medium text-teal">
                        · {strings.journey[item.enrollment.journeyStatus]}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-ink">{item.title}</h3>
                  {item.subtitle && (
                    <p className="mt-0.5 text-xs text-muted line-clamp-1">{item.subtitle}</p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenBookmarkedCourse(item.courseId, item.openLocale)}
                    data-testid={`profile-bookmark-open-${item.courseId}`}
                    className="min-h-[38px] rounded-lg bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-ink hover:bg-accent-hover whitespace-nowrap"
                  >
                    {strings.bookmarks.openCourse}
                  </button>
                  <button
                    type="button"
                    disabled={bookmarkBusyId === item.courseId}
                    onClick={() => void onToggleBookmark(item.courseId)}
                    aria-label={`${strings.bookmarks.removeLabel}: ${item.title}`}
                    aria-pressed={true}
                    data-testid={`profile-bookmark-remove-${item.courseId}`}
                    className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-accent/60 bg-accent/15 text-accent transition-colors hover:bg-accent/25 disabled:opacity-50"
                  >
                    <Bookmark className="h-4 w-4 fill-current" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </ContentReveal>
      )}
      </div>
    </section>
  );

  const weeklyDigestSection = (
    <section
      aria-labelledby="weekly-study-digest-title"
      data-testid="weekly-study-digest-section"
      className="relative overflow-hidden space-y-4 rounded-xl border-2 border-slate-500 bg-white/25 p-5 sm:p-6 shadow-[8px_8px_0px_#000000] backdrop-blur-2xl dark:border-[#222B3D] dark:bg-[#101522]/25"
    >
      <InteractiveDotGrid testId="profile-weekly-digest-dot-grid" />
      <div className="relative z-10 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-theme-border pb-3">
        <div>
          <h2
            id="weekly-study-digest-title"
            className="flex items-center gap-2 text-base font-bold text-ink"
          >
            <CalendarRange className="h-4 w-4 text-theme-accent" aria-hidden="true" />
            <span>
              {locale === 'uz' ? 'Haftalik o‘quv xulosasi (7 kun)' : 'Weekly Study Digest'}
            </span>
          </h2>
          <p className="mt-1 text-xs text-muted">
            {locale === 'uz'
              ? 'So‘nggi 7 kun davomida to‘plangan XP va yakunlangan kurslar ko‘rsatkichi.'
              : 'Summary of total non-cash XP earned and courses completed over the last 7 days.'}
          </p>
        </div>
        <span className="font-mono text-xs text-theme-cyan">
          {weeklyDigest.windowStartIso.slice(0, 10)} → {weeklyDigest.windowEndIso.slice(0, 10)}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border-2 border-slate-500 bg-white/55 p-3.5 backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/60">
          <div className="text-xs text-muted">
            {locale === 'uz' ? '7 kunlik jami XP' : 'Total XP (Last 7 Days)'}
          </div>
          <div
            data-testid="weekly-digest-xp-value"
            className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-theme-accent"
          >
            +{weeklyDigest.weeklyXpEarned} XP
          </div>
          <div className="mt-0.5 text-[11px] text-muted">
            {weeklyDigest.weeklyEventsCount}{' '}
            {locale === 'uz' ? 'ta tasdiqlangan o‘quv harakati' : 'verified learning events'}
          </div>
        </div>

        <div className="rounded-lg border-2 border-slate-500 bg-white/55 p-3.5 backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/60">
          <div className="text-xs text-muted">
            {locale === 'uz' ? 'Yakunlangan kurslar (7 kun)' : 'Completed Courses (7 Days)'}
          </div>
          <div
            data-testid="weekly-digest-completed-courses"
            className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-theme-cyan"
          >
            {weeklyDigest.completedCoursesCount}
          </div>
          <div className="mt-0.5 text-[11px] text-muted">
            {weeklyDigest.completedCoursesCount > 0
              ? weeklyDigest.completedCourses.map((c) => c.title).join(', ')
              : locale === 'uz'
              ? 'So‘nggi 7 kunda yakunlangan kurs yo‘q'
              : 'No courses finished in the past 7 days'}
          </div>
        </div>

        <div className="rounded-lg border-2 border-slate-500 bg-white/55 p-3.5 backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/60">
          <div className="text-xs text-muted">
            {locale === 'uz' ? 'Faol o‘quv kunlari' : 'Active Study Days'}
          </div>
          <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-ink">
            {weeklyDigest.activeDaysCount} / 7
          </div>
          <div className="mt-0.5 text-[11px] text-muted">
            {locale === 'uz' ? 'Sinxronlangan qaydlar: ' : 'Synced Quick Notes: '}
            {Object.keys(user?.lessonNotes ?? {}).length}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border-2 border-slate-500 bg-white/55 p-4 backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/60 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div id="weekly-digest-email-label" className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Mail className="h-4 w-4 text-theme-cyan" aria-hidden="true" />
            <span>
              {locale === 'uz'
                ? 'Haftalik xulosani email orqali olish'
                : 'Email-Based Weekly Study Summary'}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted">
            {user
              ? locale === 'uz'
                ? `Har dushanba kuni ${user.email} manziliga 7 kunlik XP va kurs natijalari yuboriladi.`
                : `Receive a weekly digest of your 7-day XP and completed courses at ${user.email}.`
              : locale === 'uz'
              ? 'Haftalik email xulosasini yoqish uchun hisobingizga kiring.'
              : 'Sign in to enable weekly email study summaries for your learner account.'}
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={weeklyDigestEnabled}
          aria-labelledby="weekly-digest-email-label"
          disabled={digestBusy}
          onClick={() => {
            if (!user) {
              onRequireAuth();
              return;
            }
            void handleToggleDigestEmail();
          }}
          data-testid="weekly-digest-email-toggle"
          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-theme-accent disabled:opacity-50 ${
            weeklyDigestEnabled
              ? 'border-theme-border bg-theme-accent'
              : 'border-theme-border bg-theme-panel'
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
              weeklyDigestEnabled
                ? 'translate-x-5 bg-theme-accent-ink'
                : 'translate-x-0.5 bg-muted'
            }`}
          />
        </button>
      </div>
      </div>

    </section>
  );

  const levelCheckCopy = getLevelCheckCopy(locale);
  const tourCopy = getTourCopy(locale);
  const skillCalibrationSection = user && onOpenLevelCheck ? (
    <section
      aria-labelledby="profile-skill-calibration-title"
      data-testid="profile-skill-calibration-section"
      className="relative overflow-hidden space-y-4 rounded-xl border-2 border-slate-500 bg-white/25 p-5 sm:p-6 shadow-[8px_8px_0px_#000000] backdrop-blur-2xl dark:border-[#222B3D] dark:bg-[#101522]/25"
    >
      <InteractiveDotGrid testId="profile-skill-calibration-dot-grid" />
      <div className="relative z-10 space-y-4">
        <div className="border-b-2 border-theme-border pb-3">
          <h2 id="profile-skill-calibration-title" className="flex items-center gap-2 text-base font-bold text-ink">
            <Gauge className="h-4 w-4 text-theme-accent" aria-hidden="true" />
            <span>{levelCheckCopy.profileTitle}</span>
          </h2>
          <p className="mt-1 text-xs text-muted">{levelCheckCopy.profileSubtitle}</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {LEVEL_CHECK_SUBJECTS.map((subject) => {
            const record = levelCheckState[subject];
            const completed = record?.status === 'completed' && record.level;
            return (
              <li
                key={subject}
                data-testid={`profile-skill-calibration-${subject.toLowerCase()}`}
                className="flex flex-col justify-between gap-3 rounded-lg border-2 border-slate-500 bg-white/55 p-3 dark:border-[#222B3D] dark:bg-[#080B14]/60"
              >
                <div>
                  <div className="text-xs font-bold text-ink">{strings.subjects[subject]}</div>
                  {completed && record?.level ? (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="inline-flex rounded-md border-2 border-slate-900 bg-[#9274FF] px-2 py-0.5 text-[11px] font-extrabold text-white shadow-[2px_2px_0px_#090D16] dark:border-[#090D16] dark:shadow-[2px_2px_0px_#000000]">
                        {strings.levels[record.level]}
                      </span>
                      <span className="font-mono text-[11px] font-bold tabular-nums text-muted">
                        {record.score} / {record.total}
                      </span>
                    </div>
                  ) : (
                    <div className="mt-1.5 text-[11px] font-semibold text-muted">
                      {record?.status === 'skipped' ? levelCheckCopy.skipped : levelCheckCopy.notChecked}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLevelCheck(subject)}
                  data-testid={`profile-level-check-btn-${subject.toLowerCase()}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-slate-500 bg-white/55 px-3 py-1.5 text-xs font-bold text-ink shadow-brutal-sm transition-colors hover:bg-slate-900/10 hover:border-slate-900 hover:text-slate-950 dark:border-[#222B3D] dark:bg-[#080B14]/60 dark:hover:border-theme-accent dark:hover:text-ink"
                >
                  {completed ? levelCheckCopy.retakeCheck : levelCheckCopy.takeCheck}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  ) : null;

  const themeSyncSection = (
    <section
      aria-labelledby="profile-theme-sync-title"
      data-testid="profile-theme-sync-section"
      className="relative overflow-hidden space-y-4 rounded-xl border-2 border-slate-500 bg-white/25 p-5 sm:p-6 shadow-[8px_8px_0px_#000000] backdrop-blur-2xl dark:border-[#222B3D] dark:bg-[#101522]/25"
    >
      <InteractiveDotGrid testId="profile-theme-sync-dot-grid" />
      <div className="relative z-10 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-theme-border pb-3">
        <div>
          <h2
            id="profile-theme-sync-title"
            className="flex items-center gap-2 text-base font-bold text-ink"
          >
            <Monitor className="h-4 w-4 text-theme-cyan" aria-hidden="true" />
            <span>
              {locale === 'uz'
                ? 'Mavzu va operatsion tizim (OS) bilan sinxronizatsiya'
                : 'Theme & OS Preference Synchronization'}
            </span>
          </h2>
          <p className="mt-1 text-xs text-muted">
            {locale === 'uz'
              ? 'ECONOVA mavzusini qurilmangizning prefers-color-scheme sozlamasi bilan avtomatik moslashtiring yoki yuqori panel orqali qo‘lda boshqaring.'
              : 'Automatically synchronize the ECONOVA theme with your OS preference (prefers-color-scheme), while keeping manual override via the header toggle.'}
          </p>
        </div>

        <span
          data-testid="profile-theme-sync-status"
          className="inline-flex items-center gap-1.5 rounded-md border-2 border-slate-500 bg-white/55 px-2.5 py-1 font-mono text-xs font-bold text-theme-cyan backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/60"
        >
          {themeSyncWithOs
            ? locale === 'uz'
              ? `OS bilan avto-sinxron (${theme.toUpperCase()})`
              : `Synced with OS (${theme.toUpperCase()})`
            : locale === 'uz'
            ? `Qo‘lda tanlangan (${theme.toUpperCase()})`
            : `Manual Override (${theme.toUpperCase()})`}
        </span>
      </div>

      <div className="flex flex-col gap-4 rounded-lg border-2 border-slate-500 bg-white/55 p-4 backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/60 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div id="theme-sync-os-label" className="text-sm font-semibold text-ink">
            {locale === 'uz'
              ? 'OS rang sxemasi bilan avtomatik sinxronlash (prefers-color-scheme)'
              : 'Sync Theme with OS Preference (prefers-color-scheme)'}
          </div>
          <p className="mt-1 text-xs text-muted">
            {locale === 'uz'
              ? 'Yoqilganda tizimingiz Tungi yoki Yorug‘ rejimga o‘zgarganda platforma avtomatik moslashadi. Yuqori paneldagi tugma istalgan vaqtda qo‘lda o‘zgartirish imkonini beradi.'
              : 'When enabled, ECONOVA automatically follows your operating system Dark or Light mode. Clicking the header theme button anytime applies a manual override.'}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border-2 border-slate-500 bg-white/55 p-0.5 text-xs backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/60">
            <button
              type="button"
              onClick={() => onSelectManualTheme?.('dark')}
              data-testid="theme-manual-dark-btn"
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition-colors ${
                !themeSyncWithOs && theme === 'dark'
                  ? 'bg-theme-accent text-theme-accent-ink'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locale === 'uz' ? 'Tungi' : 'Dark'}</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectManualTheme?.('light')}
              data-testid="theme-manual-light-btn"
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition-colors ${
                !themeSyncWithOs && theme === 'light'
                  ? 'bg-theme-accent text-theme-accent-ink'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locale === 'uz' ? 'Yorug‘' : 'Light'}</span>
            </button>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={themeSyncWithOs}
            aria-labelledby="theme-sync-os-label"
            onClick={() => onToggleThemeSyncWithOs?.(!themeSyncWithOs)}
            data-testid="theme-sync-os-toggle"
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-theme-accent ${
              themeSyncWithOs
                ? 'border-theme-border bg-theme-cyan'
                : 'border-theme-border bg-theme-panel'
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
                themeSyncWithOs
                  ? 'translate-x-5 bg-theme-base'
                  : 'translate-x-0.5 bg-muted'
              }`}
            />
          </button>
        </div>
      </div>

      {onReplayTour && (
        <div className="pt-3 border-t-2 border-theme-border/60 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-ink">{tourCopy.replayCard.title}</div>
            <div className="text-[11px] text-muted">{tourCopy.replayCard.description}</div>
          </div>
          <button
            type="button"
            onClick={onReplayTour}
            data-testid="profile-replay-tour-btn"
            className="inline-flex items-center gap-1.5 rounded-lg border-2 border-slate-500 bg-white/55 px-3 py-1.5 text-xs font-bold text-ink shadow-brutal-sm backdrop-blur-md transition-all hover:bg-slate-900/10 hover:border-slate-900 hover:text-slate-950 hover:shadow-[3px_3px_0px_#090D16] dark:border-[#222B3D] dark:bg-[#080B14]/60 dark:hover:border-theme-accent dark:hover:text-ink shrink-0"
          >
            <Compass className="h-3.5 w-3.5 text-theme-accent" aria-hidden="true" />
            <span>{tourCopy.replayCard.button}</span>
          </button>
        </div>
      )}
      </div>
    </section>
  );

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (user.hasPassword && !currentPassword) {
      notify.warning(
        toastCopy.common.genericError,
        strings.profile.security.currentPasswordRequired
      );
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      notify.warning(
        toastCopy.common.genericError,
        strings.profile.security.passwordTooShort
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      notify.warning(
        toastCopy.common.genericError,
        strings.profile.security.passwordsDoNotMatch
      );
      return;
    }

    setPasswordSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: user.hasPassword ? currentPassword : undefined,
          newPassword,
        }),
      });
      const data = await readJsonSafely<{ ok: boolean; hasPassword?: boolean; error?: string }>(res);
      if (!res.ok || !data.ok) {
        throw new Error(data.error || toastCopy.profile.passwordFailed);
      }
      const updatedUser: UserSummary = { ...user, hasPassword: true };
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (onPasswordUpdated) {
        onPasswordUpdated(updatedUser);
      } else {
        persistCachedUserSummary(updatedUser);
      }
      notify.success(
        user.hasPassword
          ? toastCopy.profile.passwordUpdated
          : toastCopy.profile.passwordSet,
        user.hasPassword
          ? strings.profile.security.passwordChangeSuccess
          : strings.profile.security.passwordSetSuccess
      );
    } catch (err) {
      notify.error(
        toastCopy.profile.passwordFailed,
        err instanceof Error ? err.message : toastCopy.common.genericError
      );
    } finally {
      setPasswordSubmitting(false);
    }
  };

  const accountSecuritySection = user && (
    <section
      aria-labelledby="account-security-title"
      data-testid="account-security-section"
      className="relative overflow-hidden space-y-4 rounded-xl border-2 border-slate-500 bg-white/25 p-5 sm:p-6 shadow-[8px_8px_0px_#000000] backdrop-blur-2xl dark:border-[#222B3D] dark:bg-[#101522]/25"
    >
      <InteractiveDotGrid testId="profile-account-security-dot-grid" />
      <div className="relative z-10 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <h2 id="account-security-title" className="flex items-center gap-2 text-base font-semibold text-ink">
            <ShieldCheck className="h-4 w-4 text-theme-accent" aria-hidden="true" />
            <span>{strings.profile.security.title}</span>
          </h2>
          <p className="mt-1 text-xs text-muted">
            {strings.profile.security.subtitle}
          </p>
        </div>
        <span
          data-testid="account-security-badge"
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold font-mono uppercase tracking-wider ${
            user.hasPassword
              ? 'border-theme-emerald/40 bg-theme-emerald/10 text-theme-emerald'
              : 'border-theme-cyan/40 bg-theme-cyan/10 text-theme-cyan'
          }`}
        >
          {user.hasPassword ? strings.profile.security.passwordSetBadge : strings.profile.security.googleOnlyBadge}
        </span>
      </div>

      <p className="text-xs text-muted leading-relaxed">
        {user.hasPassword
          ? strings.profile.security.changePasswordDescription
          : strings.profile.security.setPasswordDescription}
      </p>

      <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
        {user.hasPassword && (
          <div>
            <label htmlFor="sec-current-password" className="block text-xs font-bold text-ink">
              {strings.profile.security.currentPasswordLabel}
            </label>
            <div className="relative mt-1.5">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="sec-current-password"
                data-testid="current-password-input"
                type={showCurrentPassword ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder={strings.profile.security.currentPasswordPlaceholder}
                className="min-h-[42px] w-full rounded-lg border-2 border-slate-500 bg-white/50 pl-10 pr-10 text-sm text-ink backdrop-blur-md focus:border-theme-accent focus:outline-none dark:border-[#222B3D] dark:bg-[#080B14]/60"
              />
              <button
                type="button"
                data-testid="toggle-current-password"
                onClick={() => setShowCurrentPassword((v) => !v)}
                aria-label={showCurrentPassword ? strings.auth.hidePassword : strings.auth.showPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink transition-colors p-1"
              >
                {showCurrentPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>
        )}

        <div>
          <label htmlFor="sec-new-password" className="block text-xs font-bold text-ink">
            {strings.profile.security.newPasswordLabel}
          </label>
          <div className="relative mt-1.5">
            <Lock
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="sec-new-password"
              data-testid="new-password-input"
              type={showNewPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={strings.profile.security.newPasswordPlaceholder}
              className="min-h-[42px] w-full rounded-lg border-2 border-slate-500 bg-white/50 pl-10 pr-10 text-sm text-ink backdrop-blur-md focus:border-theme-accent focus:outline-none dark:border-[#222B3D] dark:bg-[#080B14]/60"
            />
            <button
              type="button"
              data-testid="toggle-new-password"
              onClick={() => setShowNewPassword((v) => !v)}
              aria-label={showNewPassword ? strings.auth.hidePassword : strings.auth.showPassword}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink transition-colors p-1"
            >
              {showNewPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>

          {/* 4-Segment Strength Bar */}
          <div
            data-testid="profile-password-strength-bar"
            data-strength={passwordStrength.score}
            className="mt-2 space-y-1"
          >
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-muted">{strings.auth.passwordStrengthLabel}</span>
              <span
                className={`font-bold ${
                  newPassword.length === 0
                    ? 'text-muted'
                    : passwordStrength.score === 1
                    ? 'text-red-500'
                    : passwordStrength.score === 2
                    ? 'text-amber-500'
                    : passwordStrength.score === 3
                    ? 'text-theme-cyan'
                    : 'text-theme-emerald'
                }`}
              >
                {newPassword.length === 0 ? '—' : strings.auth[passwordStrength.labelKey]}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((seg) => {
                const isActive = newPassword.length > 0 && passwordStrength.score >= seg;
                return (
                  <div
                    key={seg}
                    className={`h-1.5 rounded-full transition-colors ${
                      isActive
                        ? passwordStrength.score === 1
                          ? 'bg-red-500'
                          : passwordStrength.score === 2
                          ? 'bg-amber-500'
                          : passwordStrength.score === 3
                          ? 'bg-theme-cyan'
                          : 'bg-theme-emerald'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="sec-confirm-password" className="block text-xs font-bold text-ink">
            {strings.profile.security.confirmPasswordLabel}
          </label>
          <div className="relative mt-1.5">
            <Lock
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="sec-confirm-password"
              data-testid="confirm-password-input"
              type={showConfirmPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={strings.profile.security.confirmPasswordPlaceholder}
              className="min-h-[42px] w-full rounded-lg border-2 border-slate-500 bg-white/50 pl-10 pr-10 text-sm text-ink backdrop-blur-md focus:border-theme-accent focus:outline-none dark:border-[#222B3D] dark:bg-[#080B14]/60"
            />
            <button
              type="button"
              data-testid="toggle-confirm-password"
              onClick={() => setShowConfirmPassword((v) => !v)}
              aria-label={showConfirmPassword ? strings.auth.hidePassword : strings.auth.showPassword}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink transition-colors p-1"
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div className="pt-1">
          <button
            type="submit"
            disabled={passwordSubmitting}
            data-testid="submit-password-btn"
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border-2 border-theme-border bg-theme-accent px-5 py-2 text-xs font-extrabold text-theme-accent-ink shadow-brutal-sm hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none active:translate-x-[2px] active:translate-y-[2px] disabled:opacity-50 transition-transform"
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>
              {passwordSubmitting
                ? strings.profile.security.updatingPassword
                : user.hasPassword
                ? strings.profile.security.changePasswordButton
                : strings.profile.security.setPasswordButton}
            </span>
          </button>
        </div>
      </form>
      </div>
    </section>
  );

  return (
    <div className="space-y-6">
      {ambientAudio && (
        <AudioSettingsPanel
          locale={locale}
          audio={ambientAudio}
          variant="section"
        />
      )}
      {themeSyncSection}
      {skillCalibrationSection}
      {weeklyDigestSection}
      {user && bookmarksSection}

      {user ? (
        <form onSubmit={handleSave} className="relative overflow-hidden space-y-4 rounded-xl border-2 border-slate-500 bg-white/25 p-5 sm:p-6 shadow-[8px_8px_0px_#000000] backdrop-blur-2xl dark:border-[#222B3D] dark:bg-[#101522]/25">
          <InteractiveDotGrid testId="profile-settings-dot-grid" />
          <div className="relative z-10 space-y-4">
          <div className="border-b border-line pb-3">
            <h1 className="text-xl font-semibold text-ink">{strings.profile.title}</h1>
            <p className="mt-1 text-xs text-muted">
              {strings.profile.subtitle}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-name" className="block text-xs text-muted">{strings.profile.displayNameLabel}</label>
              <input
                id="prof-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-lg border-2 border-slate-500 bg-white/50 px-3 text-sm text-ink backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/60"
              />
            </div>
            <div>
              <label htmlFor="prof-locale" className="block text-xs text-muted">{strings.profile.preferredLanguageLabel}</label>
              <select
                id="prof-locale"
                value={preferredLocale}
                onChange={(e) => setPreferredLocale(e.target.value as LocaleCode)}
                className="mt-1 min-h-[42px] w-full rounded-lg border-2 border-slate-500 bg-white/50 px-3 text-sm text-ink backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/60"
              >
                <option value="en">English (en)</option>
                <option value="uz">O‘zbekcha (uz)</option>
              </select>
            </div>
            <div>
              <label htmlFor="prof-tz" className="block text-xs text-muted">{strings.profile.timezoneLabel}</label>
              <select
                id="prof-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-lg border-2 border-slate-500 bg-white/50 px-3 text-sm text-ink backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/60"
              >
                <option value="Asia/Tashkent">Asia/Tashkent (UTC+5)</option>
                <option value="Europe/London">Europe/London</option>
                <option value="America/New_York">America/New_York</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
            <div>
              <label htmlFor="prof-pseudo" className="block text-xs text-muted">{strings.profile.pseudonymLabel}</label>
              <input
                id="prof-pseudo"
                value={pseudonym}
                onChange={(e) => setPseudonym(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-lg border-2 border-slate-500 bg-white/50 px-3 text-sm text-ink backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/60"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-ink">
            <input
              type="checkbox"
              checked={leaderboardOptIn}
              onChange={(e) => setLeaderboardOptIn(e.target.checked)}
              className="accent-teal"
            />
            <span>{strings.profile.optInLeaderboardLabel}</span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <button
              type="submit"
              className="min-h-[42px] rounded-lg bg-accent px-5 py-2 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
            >
              {strings.profile.savePreferences}
            </button>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-elevated px-3.5 py-2 text-xs text-ink"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{strings.profile.exportDataJson}</span>
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-danger/50 bg-danger-surface/30 px-3.5 py-2 text-xs text-danger-text"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{strings.profile.deleteAccount}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="min-h-[40px] rounded-lg bg-danger px-3.5 py-2 text-xs font-semibold text-white"
                >
                  {strings.profile.confirmPermanentDelete}
                </button>
              )}
            </div>
          </div>
          </div>
        </form>
      ) : (
        <section className="relative overflow-hidden rounded-xl border-2 border-slate-500 bg-white/25 p-6 shadow-[8px_8px_0px_#000000] backdrop-blur-2xl dark:border-[#222B3D] dark:bg-[#101522]/25">
          <InteractiveDotGrid testId="profile-guest-dot-grid" />
          <div className="relative z-10">
          <h1 className="text-xl font-semibold text-ink">{strings.profile.guestTitle}</h1>
          <p className="mt-2 text-sm text-muted">
            {strings.profile.guestSubtitle}
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="mt-4 min-h-[42px] rounded-lg border-2 border-theme-border bg-accent px-5 py-2 text-xs font-semibold text-accent-ink shadow-brutal-sm hover:bg-accent-hover"
          >
            {strings.signIn}
          </button>
          </div>
        </section>
      )}

      {accountSecuritySection}

      {!user && bookmarksSection}

      {/* Study Goal Push Notifications */}
      <section
        aria-labelledby="study-goal-notifications-title"
        className="relative overflow-hidden space-y-4 rounded-xl border-2 border-slate-500 bg-white/25 p-5 sm:p-6 shadow-[8px_8px_0px_#000000] backdrop-blur-2xl dark:border-[#222B3D] dark:bg-[#101522]/25"
        data-testid="study-goal-notifications-section"
      >
        <InteractiveDotGrid testId="profile-notifications-dot-grid" />
        <div className="relative z-10 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-3">
          <div>
            <h2
              id="study-goal-notifications-title"
              className="flex items-center gap-2 text-base font-semibold text-ink"
            >
              {notificationsActive ? (
                <Bell className="h-4 w-4 text-teal" aria-hidden="true" />
              ) : (
                <BellOff className="h-4 w-4 text-muted" aria-hidden="true" />
              )}
              <span>{strings.notifications.title}</span>
            </h2>
            <p className="mt-1 text-xs text-muted">{strings.notifications.subtitle}</p>
          </div>

          <span
            className={`font-mono text-xs font-medium ${
              notificationPermission === 'unsupported' || notificationPermission === 'denied'
                ? 'text-warning'
                : notificationsActive
                ? 'text-success'
                : 'text-muted'
            }`}
            data-testid="notification-permission-status"
          >
            {notificationPermission === 'unsupported'
              ? strings.notifications.statusUnsupported
              : notificationPermission === 'denied'
              ? strings.notifications.statusDenied
              : goalNotificationsEnabled && notificationPermission === 'granted'
              ? strings.notifications.statusActive
              : goalNotificationsEnabled
              ? strings.notifications.statusPermissionNeeded
              : strings.notifications.statusOff}
          </span>
        </div>

        <div className="flex flex-col gap-4 rounded-lg border-2 border-slate-500 bg-white/40 p-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between dark:border-[#222B3D] dark:bg-[#080B14]/55">
          <div className="min-w-0">
            <div id="goal-notif-switch-label" className="text-sm font-medium text-ink">
              {strings.notifications.toggleLabel}
            </div>
            <p className="mt-1 text-xs text-muted">{strings.notifications.toggleHint}</p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {notificationsActive && (
              <button
                type="button"
                disabled={notifBusy}
                onClick={() => void handleTestNotification()}
                className="min-h-[36px] rounded-lg border border-line bg-elevated px-3 py-1.5 text-xs font-medium text-ink hover:border-teal/50 disabled:opacity-50"
              >
                {strings.notifications.testButton}
              </button>
            )}

            <button
              type="button"
              role="switch"
              aria-checked={goalNotificationsEnabled}
              aria-labelledby="goal-notif-switch-label"
              disabled={notifBusy || notificationPermission === 'unsupported'}
              onClick={() => void handleToggleNotifications()}
              data-testid="study-goal-notifications-switch"
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-accent disabled:cursor-not-allowed disabled:opacity-50 ${
                goalNotificationsEnabled
                  ? 'border-teal bg-teal'
                  : 'border-line-strong bg-elevated'
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
                  goalNotificationsEnabled
                    ? 'translate-x-6 bg-teal-ink'
                    : 'translate-x-1 bg-muted'
                }`}
              />
            </button>
          </div>
        </div>

        {notificationPermission === 'denied' && (
          <p className="text-xs text-muted">{strings.notifications.deniedHelp}</p>
        )}

        {notificationPermission === 'unsupported' && (
          <p className="text-xs text-muted">{strings.notifications.unsupportedHelp}</p>
        )}
        </div>
      </section>

      {/* Offline Cache Manager */}
      <section
        aria-labelledby="offline-cache-manager-title"
        className="relative overflow-hidden space-y-4 rounded-xl border-2 border-slate-500 bg-white/25 p-5 sm:p-6 shadow-[8px_8px_0px_#000000] backdrop-blur-2xl dark:border-[#222B3D] dark:bg-[#101522]/25"
      >
        <InteractiveDotGrid testId="profile-cache-dot-grid" />
        <div className="relative z-10 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-3">
          <div>
            <h2
              id="offline-cache-manager-title"
              className="flex items-center gap-2 text-base font-semibold text-ink"
            >
              <HardDrive className="h-4 w-4 text-teal" aria-hidden="true" />
              <span>{strings.offlineManager.title}</span>
            </h2>
            <p className="mt-1 text-xs text-muted">{strings.offlineManager.subtitle}</p>
          </div>
          <span className="font-mono text-xs tabular-nums text-muted" aria-live="polite">
            {cachedCourses.length === 1
              ? strings.offlineManager.storedCountSingular
              : `${cachedCourses.length} ${strings.offlineManager.storedCountPlural}`}
          </span>
        </div>


        {swStatus === 'unsupported' || swStatus === 'error' ? (
          <div className="rounded-lg border-2 border-slate-500 bg-white/40 p-4 text-xs text-muted backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/55">
            {strings.offlineManager.unavailable}
          </div>
        ) : cachedCourses.length === 0 ? (
          <div className="rounded-lg border-2 border-slate-500 bg-white/40 p-4 text-xs text-muted backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/55">
            {strings.offlineManager.empty}
          </div>
        ) : (
          <ul className="space-y-2.5" aria-label={strings.offlineManager.title}>
            {cachedCourses.map((item) => (
              <li
                key={item.key}
                data-cached-course-key={item.key}
                className="flex flex-col gap-3 rounded-lg border-2 border-slate-500 bg-white/40 p-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between dark:border-[#222B3D] dark:bg-[#080B14]/55"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                    <span className="inline-flex items-center gap-1 rounded-md border border-success/40 bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{strings.catalog.offlineCached}</span>
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {[
                      item.subject ? strings.subjects[item.subject] : null,
                      item.level ? strings.levels[item.level] : null,
                      item.locale === 'uz' ? 'O‘Z' : 'EN',
                      item.estimatedMinutes ? `${item.estimatedMinutes} min` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={clearingKey === item.key}
                  onClick={() => void handleClearCourseCache(item)}
                  aria-label={`${strings.offlineManager.clearButton}: ${item.title} (${item.locale.toUpperCase()})`}
                  className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-danger/50 bg-danger-surface/30 px-3.5 py-1.5 text-xs font-medium text-danger-text transition-colors hover:bg-danger-surface/50 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {clearingKey === item.key
                      ? strings.offlineManager.clearing
                      : strings.offlineManager.clearButton}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        </div>
      </section>

      {/* Policies, Privacy, Age Safeguards & Disclosures */}
      <section className="relative overflow-hidden space-y-4 rounded-xl border-2 border-slate-500 bg-white/25 p-5 sm:p-6 shadow-[8px_8px_0px_#000000] backdrop-blur-2xl dark:border-[#222B3D] dark:bg-[#101522]/25">
        <InteractiveDotGrid testId="profile-policies-dot-grid" />
        <div className="relative z-10 space-y-4">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <Shield className="h-4 w-4 text-teal" aria-hidden="true" />
          <span>{strings.profile.policiesTitle}</span>
        </h2>

        <div className="grid gap-4 md:grid-cols-2 text-xs leading-relaxed text-muted">
          <div className="rounded-lg border-2 border-slate-500 bg-white/40 p-4 backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/55">
            <h3 className="font-semibold text-ink">{strings.profile.policyPrivacyTitle}</h3>
            <p className="mt-1">{strings.profile.policyPrivacyBody}</p>
          </div>
          <div className="rounded-lg border-2 border-slate-500 bg-white/40 p-4 backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/55">
            <h3 className="font-semibold text-ink">{strings.profile.policyNonCashTitle}</h3>
            <p className="mt-1">{strings.nonCashNotice}</p>
          </div>
          <div className="rounded-lg border-2 border-slate-500 bg-white/40 p-4 backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/55">
            <h3 className="font-semibold text-ink">{strings.profile.policyCertificatesTitle}</h3>
            <p className="mt-1">{strings.nonAccreditationNotice}</p>
          </div>
          <div className="rounded-lg border-2 border-slate-500 bg-white/40 p-4 backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/55">
            <h3 className="font-semibold text-ink">{strings.profile.policyEditorialTitle}</h3>
            <p className="mt-1">{strings.profile.policyEditorialBody}</p>
          </div>
          <div className="rounded-lg border-2 border-slate-500 bg-white/40 p-4 backdrop-blur-md dark:border-[#222B3D] dark:bg-[#080B14]/55 md:col-span-2">
            <h3 className="font-semibold text-ink">{strings.profile.policySupportTitle}</h3>
            <p className="mt-1">
              {strings.profile.policySupportBody}{' '}
              <a
                href="mailto:support@econova-app.uz"
                className="inline-flex items-center gap-1 font-semibold text-theme-cyan underline underline-offset-2"
                data-testid="support-email-link"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                support@econova-app.uz
              </a>
            </p>
          </div>
        </div>
        </div>
      </section>
    </div>
  );
};
