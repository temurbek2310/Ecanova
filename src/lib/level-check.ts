/**
 * Soft-Gate Level Check (Skill Calibration)
 *
 * A per-subject, 6-question diagnostic that places a learner at one of the
 * repo's existing course levels (`Beginner` | `Intermediate` | `Advanced`) and
 * recommends matching courses. Results are stored per user in localStorage —
 * no server tables or migrations are involved.
 */
import type {
  CourseCatalogItem,
  CourseLevel,
  EnrollmentRecord,
  LocaleCode,
  Subject,
} from '../shared/types';
import enMessages from '../messages/en.json';
import uzMessages from '../messages/uz.json';
import { LEVEL_CHECK_QUESTIONS } from './level-check-bank';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export const LEVEL_CHECK_SUBJECTS: readonly Subject[] = ['Economics', 'Mathematics', 'Business'] as const;
export const LEVEL_ORDER: readonly CourseLevel[] = ['Beginner', 'Intermediate', 'Advanced'] as const;

/** Tier 1 = Foundation (Beginner), 2 = Applied (Intermediate), 3 = Advanced. */
export type LevelCheckTier = 1 | 2 | 3;

/** Locales the question bank carries text for (RU is ready ahead of an app locale). */
export type LevelCheckLocale = LocaleCode | 'ru';

export type LocalizedText = Record<'en' | 'uz' | 'ru', string>;

export interface LevelCheckQuestion {
  id: string;
  subject: Subject;
  tier: LevelCheckTier;
  prompt: LocalizedText;
  options: [LocalizedText, LocalizedText, LocalizedText, LocalizedText];
  correctIndex: 0 | 1 | 2 | 3;
  /** Shown on the results screen so a wrong answer becomes a lesson. */
  explanation: LocalizedText;
}

export interface LevelCheckAnswer {
  tier: LevelCheckTier;
  correct: boolean;
}

export interface TierBreakdownEntry {
  correct: number;
  total: number;
}

export type TierBreakdown = Record<LevelCheckTier, TierBreakdownEntry>;

export interface PlacementResult {
  level: CourseLevel;
  score: number;
  total: number;
  tierBreakdown: TierBreakdown;
}

export interface SubjectLevelCheckRecord {
  status: 'completed' | 'skipped';
  level: CourseLevel | null;
  score: number;
  total: number;
  tierBreakdown: TierBreakdown | null;
  updatedAt: string;
}

export type LevelCheckState = Partial<Record<Subject, SubjectLevelCheckRecord>>;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

// ---------------------------------------------------------------------------
// Question bank (12 per subject, 4 per tier; each session serves 2 per tier)
// ---------------------------------------------------------------------------

export { LEVEL_CHECK_QUESTIONS };

/** Questions served per tier in one Level Check session. */
export const QUESTIONS_PER_TIER = 2;

/** Full bank for a subject, ordered by tier. */
export function getLevelCheckQuestions(subject: Subject): LevelCheckQuestion[] {
  return LEVEL_CHECK_QUESTIONS.filter((q) => q.subject === subject).sort((a, b) => a.tier - b.tier);
}

/** Small deterministic PRNG so a given seed always yields the same session. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Picks QUESTIONS_PER_TIER distinct questions from every tier (Foundation →
 * Advanced order). Questions in `avoidIds` (e.g. those served last attempt) are
 * only used when a tier would otherwise run short.
 */
export function selectLevelCheckQuestions(
  subject: Subject,
  seed: number,
  avoidIds: readonly string[] = []
): LevelCheckQuestion[] {
  const rand = mulberry32(seed);
  const avoid = new Set(avoidIds);
  const bank = getLevelCheckQuestions(subject);
  const picked: LevelCheckQuestion[] = [];
  for (const tier of [1, 2, 3] as const) {
    const pool = bank.filter((q) => q.tier === tier);
    // Fisher–Yates, then stable-partition so unseen questions come first.
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const ordered = [...pool.filter((q) => !avoid.has(q.id)), ...pool.filter((q) => avoid.has(q.id))];
    picked.push(...ordered.slice(0, QUESTIONS_PER_TIER));
  }
  return picked;
}

export function localizeText(text: LocalizedText, locale: LevelCheckLocale | string): string {
  const key = locale === 'uz' || locale === 'ru' ? locale : 'en';
  return text[key] || text.en;
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

function emptyBreakdown(): TierBreakdown {
  return { 1: { correct: 0, total: 0 }, 2: { correct: 0, total: 0 }, 3: { correct: 0, total: 0 } };
}

/**
 * Tier-weighted placement:
 * - 0–2 correct, or no Foundation question answered correctly → Beginner
 * - 5–6 correct with at least one Advanced correct            → Advanced
 * - everything else (3–4 correct)                              → Intermediate
 */
export function calculatePlacementLevel(answers: readonly LevelCheckAnswer[]): PlacementResult {
  const tierBreakdown = emptyBreakdown();
  for (const answer of answers) {
    const bucket = tierBreakdown[answer.tier];
    bucket.total += 1;
    if (answer.correct) bucket.correct += 1;
  }
  const score = answers.filter((a) => a.correct).length;
  const total = answers.length;
  const failedFoundation = tierBreakdown[1].total > 0 && tierBreakdown[1].correct === 0;

  let level: CourseLevel;
  if (score <= 2 || failedFoundation) {
    level = 'Beginner';
  } else if (score >= 5 && tierBreakdown[3].correct >= 1) {
    level = 'Advanced';
  } else {
    level = 'Intermediate';
  }
  return { level, score, total, tierBreakdown };
}

/** Grades raw option selections (questionId → chosen option index) for a subject. */
export function gradeLevelCheckSelections(
  subject: Subject,
  selections: Readonly<Record<string, number | undefined>>,
  questions: readonly LevelCheckQuestion[] = getLevelCheckQuestions(subject)
): LevelCheckAnswer[] {
  return questions.map((q) => ({
    tier: q.tier,
    correct: selections[q.id] === q.correctIndex,
  }));
}

// ---------------------------------------------------------------------------
// Persistence (localStorage, per user)
// ---------------------------------------------------------------------------

export function levelCheckStorageKey(userId: string): string {
  return `econova:level-check:v1:${userId}`;
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage) return storage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // Access to localStorage can throw in privacy mode.
  }
  return null;
}

function isSubject(value: unknown): value is Subject {
  return typeof value === 'string' && (LEVEL_CHECK_SUBJECTS as readonly string[]).includes(value);
}

function isLevel(value: unknown): value is CourseLevel {
  return typeof value === 'string' && (LEVEL_ORDER as readonly string[]).includes(value);
}

export function getLevelCheckState(userId: string | null | undefined, storage?: StorageLike | null): LevelCheckState {
  if (!userId) return {};
  const store = resolveStorage(storage);
  if (!store) return {};
  try {
    const raw = store.getItem(levelCheckStorageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const state: LevelCheckState = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (!isSubject(key) || !value || typeof value !== 'object') continue;
      const rec = value as Partial<SubjectLevelCheckRecord>;
      if (rec.status !== 'completed' && rec.status !== 'skipped') continue;
      state[key] = {
        status: rec.status,
        level: isLevel(rec.level) ? rec.level : null,
        score: typeof rec.score === 'number' ? rec.score : 0,
        total: typeof rec.total === 'number' ? rec.total : 0,
        tierBreakdown: rec.tierBreakdown ?? null,
        updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : new Date(0).toISOString(),
      };
    }
    return state;
  } catch {
    return {};
  }
}

function writeLevelCheckState(userId: string, state: LevelCheckState, storage?: StorageLike | null): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.setItem(levelCheckStorageKey(userId), JSON.stringify(state));
  } catch {
    // Ignore quota / privacy-mode errors.
  }
}

export function shouldPromptLevelCheck(
  userId: string | null | undefined,
  subject: Subject,
  hasSubjectEnrollment: boolean,
  storage?: StorageLike | null
): boolean {
  if (!userId || hasSubjectEnrollment) return false;
  return !getLevelCheckState(userId, storage)[subject];
}

export function saveLevelCheckResult(
  userId: string,
  subject: Subject,
  result: PlacementResult,
  storage?: StorageLike | null,
  now: Date = new Date()
): LevelCheckState {
  const next: LevelCheckState = {
    ...getLevelCheckState(userId, storage),
    [subject]: {
      status: 'completed',
      level: result.level,
      score: result.score,
      total: result.total,
      tierBreakdown: result.tierBreakdown,
      updatedAt: now.toISOString(),
    },
  };
  writeLevelCheckState(userId, next, storage);
  return next;
}

export function markLevelCheckSkipped(
  userId: string,
  subject: Subject,
  storage?: StorageLike | null,
  now: Date = new Date()
): LevelCheckState {
  const current = getLevelCheckState(userId, storage);
  // Skipping never overwrites an existing completed placement.
  if (current[subject]?.status === 'completed') return current;
  const next: LevelCheckState = {
    ...current,
    [subject]: { status: 'skipped', level: null, score: 0, total: 0, tierBreakdown: null, updatedAt: now.toISOString() },
  };
  writeLevelCheckState(userId, next, storage);
  return next;
}

export function resetSubjectLevelCheck(
  userId: string,
  subject: Subject,
  storage?: StorageLike | null
): LevelCheckState {
  const next = { ...getLevelCheckState(userId, storage) };
  delete next[subject];
  writeLevelCheckState(userId, next, storage);
  return next;
}

/** Placed level for a subject, only when the check was actually completed. */
export function getPlacedLevel(state: LevelCheckState, subject: Subject): CourseLevel | null {
  const rec = state[subject];
  return rec?.status === 'completed' ? rec.level : null;
}

export function hasSubjectEnrollment(
  courses: readonly CourseCatalogItem[],
  enrollments: readonly EnrollmentRecord[],
  subject: Subject
): boolean {
  if (enrollments.length === 0) return false;
  const subjectCourseIds = new Set(courses.filter((c) => c.subject === subject).map((c) => c.id));
  return enrollments.some((e) => subjectCourseIds.has(e.courseId));
}

// ---------------------------------------------------------------------------
// Recommendations
// ---------------------------------------------------------------------------

/**
 * Courses in `subject` at `placedLevel`. When none exist at that level, falls
 * back to the closest level (ties prefer the easier level).
 */
export function getRecommendedCourses(
  courses: readonly CourseCatalogItem[],
  subject: Subject,
  placedLevel: CourseLevel
): CourseCatalogItem[] {
  const inSubject = courses.filter((c) => c.subject === subject);
  if (inSubject.length === 0) return [];
  const target = LEVEL_ORDER.indexOf(placedLevel);
  const distance = (level: CourseLevel) => Math.abs(LEVEL_ORDER.indexOf(level) - target);
  const best = Math.min(...inSubject.map((c) => distance(c.level)));
  const candidates = inSubject.filter((c) => distance(c.level) === best);
  // Prefer the easier level on ties (e.g. Intermediate missing → Beginner before Advanced).
  const easiest = Math.min(...candidates.map((c) => LEVEL_ORDER.indexOf(c.level)));
  return candidates.filter((c) => LEVEL_ORDER.indexOf(c.level) === easiest);
}

// ---------------------------------------------------------------------------
// UI copy (EN/UZ live in the i18n dictionary; RU is kept here like the tour copy)
// ---------------------------------------------------------------------------

export type LevelCheckCopy = typeof enMessages.levelCheck;

export const LEVEL_CHECK_COPY_RU: LevelCheckCopy = {
  telemetryIntro: 'КАЛИБРОВКА // {subject}',
  telemetryRunner: 'КАЛИБРОВКА // {subject} // {current} ИЗ {total}',
  telemetryResult: 'КАЛИБРОВКА // {subject} // РЕЗУЛЬТАТ',
  introTitle: 'Найдём вашу стартовую точку',
  introBody: 'Короткая проверка из 6 вопросов подскажет, с какого уровня курсов по предмету «{subject}» лучше начать.',
  introHigherLevel: '«{course}» — курс уровня «{level}». 2-минутная проверка поможет понять, подходит ли он вам для старта.',
  startCheck: 'Проверить уровень (2 мин · 6 вопросов)',
  skipToCourse: 'Начинаю с нуля / Перейти к курсу',
  skipNoCourse: 'Не сейчас',
  tierFoundation: 'Основы',
  tierApplied: 'Применение',
  tierAdvanced: 'Продвинутый',
  keyboardHint: '1–4 — выбрать · Enter — далее · Esc — закрыть',
  next: 'Далее',
  finish: 'Показать результат',
  resultTitle: 'Ваш уровень',
  scoreLabel: 'Результат',
  recommendedHeading: 'Рекомендуемые курсы',
  fallbackNote: 'Курсов этого уровня пока нет — показываем ближайший уровень.',
  noCourses: 'В этом предмете пока нет опубликованных курсов.',
  startRecommended: 'Начать рекомендуемый курс',
  openOriginal: 'Всё равно открыть выбранный курс',
  close: 'Закрыть',
  recommendedBadge: 'Рекомендовано вам',
  profileTitle: 'Калибровка навыков',
  profileSubtitle: 'Двухминутная проверка по каждому предмету подбирает подходящий уровень курсов. Её можно пройти заново в любой момент.',
  notChecked: 'Ещё не проверено',
  skipped: 'Пропущено',
  takeCheck: 'Пройти проверку',
  retakeCheck: 'Пройти заново',
  reviewHeading: 'Разбор ответов',
  yourAnswer: 'Ваш ответ',
  correctAnswer: 'Правильный ответ',
  correctMark: 'Верно',
  incorrectMark: 'Неверно',
  notAnswered: 'Нет ответа',
};

export function getLevelCheckCopy(locale: LevelCheckLocale | string): LevelCheckCopy {
  const normalized = (locale || '').toLowerCase().trim();
  if (normalized === 'ru') return LEVEL_CHECK_COPY_RU;
  if (normalized === 'uz') return (uzMessages as { levelCheck: LevelCheckCopy }).levelCheck;
  return enMessages.levelCheck;
}

export function tierLabel(copy: LevelCheckCopy, tier: LevelCheckTier): string {
  return tier === 1 ? copy.tierFoundation : tier === 2 ? copy.tierApplied : copy.tierAdvanced;
}
