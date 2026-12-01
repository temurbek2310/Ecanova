/**
 * Level Check question bank: 12 questions per subject (4 per tier), each with a
 * short explanation in en / uz / ru. A session serves 2 per tier (6 total) —
 * see `selectLevelCheckQuestions` in level-check.ts.
 */
import type { Subject } from '../shared/types';
import type { LevelCheckQuestion, LevelCheckTier, LocalizedText } from './level-check';

const L = (en: string, uz: string, ru: string): LocalizedText => ({ en, uz, ru });

/** Same text in every language (numbers, formulas). */
const same = (s: string): LocalizedText => ({ en: s, uz: s, ru: s });

type Opts = [LocalizedText, LocalizedText, LocalizedText, LocalizedText];

function q(
  id: string,
  subject: Subject,
  tier: LevelCheckTier,
  prompt: LocalizedText,
  options: Opts,
  correctIndex: 0 | 1 | 2 | 3,
  explanation: LocalizedText
): LevelCheckQuestion {
  return { id, subject, tier, prompt, options, correctIndex, explanation };
}

export const LEVEL_CHECK_QUESTIONS: readonly LevelCheckQuestion[] = [
  // ============================== Economics ==============================
  q(
    'econ-f1',
    'Economics',
    1,
    L(
      'When the price of a good rises (all else equal), what usually happens to the quantity demanded?',
      'Tovar narxi oshganda (boshqa omillar o‘zgarmasa), talab miqdori odatda qanday o‘zgaradi?',
      'Если цена товара растёт (при прочих равных), что обычно происходит с величиной спроса?'
    ),
    [
      L('It increases', 'Oshadi', 'Увеличивается'),
      L('It decreases', 'Kamayadi', 'Уменьшается'),
      L('It stays exactly the same', 'Aynan o‘zgarmaydi', 'Остаётся точно таким же'),
      L('It always doubles', 'Doimo ikki barobar oshadi', 'Всегда удваивается'),
    ],
    1,
    L(
      'This is the law of demand: a higher price makes buyers purchase less, so the quantity demanded falls.',
      'Bu talab qonuni: narx oshsa, xaridorlar kamroq sotib oladi, shuning uchun talab miqdori kamayadi.',
      'Это закон спроса: при более высокой цене покупатели берут меньше, поэтому величина спроса снижается.'
    )
  ),
  q(
    'econ-f2',
    'Economics',
    1,
    L('What does “opportunity cost” mean?', '“Muqobil xarajat” nimani anglatadi?', 'Что означают «альтернативные издержки»?'),
    [
      L(
        'The value of the next best alternative you give up',
        'Voz kechilgan eng yaxshi muqobil variantning qiymati',
        'Ценность лучшей упущенной альтернативы'
      ),
      L('The money price you pay at checkout', 'Kassada to‘langan pul narxi', 'Денежная цена, уплаченная на кассе'),
      L('A cost that has already been paid', 'Allaqachon to‘langan xarajat', 'Уже понесённые затраты'),
      L('The total cost of production', 'Ishlab chiqarishning umumiy xarajati', 'Совокупные издержки производства'),
    ],
    0,
    L(
      'Every choice gives something up. Opportunity cost is the value of the single best option you did not choose — not the sum of all of them.',
      'Har bir tanlovda nimadir qurbon qilinadi. Muqobil xarajat — tanlanmagan eng yaxshi bitta variantning qiymati, barcha variantlar yig‘indisi emas.',
      'Любой выбор требует от чего-то отказаться. Альтернативные издержки — это ценность одного лучшего варианта, который вы не выбрали, а не сумма всех вариантов.'
    )
  ),
  q(
    'econ-f3',
    'Economics',
    1,
    L(
      'Consumers’ incomes rise. For a normal good, what happens to demand?',
      'Iste’molchilar daromadi oshdi. Oddiy (normal) tovarga talab qanday o‘zgaradi?',
      'Доходы потребителей выросли. Что происходит со спросом на нормальный товар?'
    ),
    [
      L('The demand curve shifts left', 'Talab egri chizig‘i chapga siljiydi', 'Кривая спроса сдвигается влево'),
      L('Nothing changes', 'Hech narsa o‘zgarmaydi', 'Ничего не меняется'),
      L('Supply rises automatically', 'Taklif o‘z-o‘zidan oshadi', 'Предложение автоматически растёт'),
      L('The demand curve shifts right', 'Talab egri chizig‘i o‘ngga siljiydi', 'Кривая спроса сдвигается вправо'),
    ],
    3,
    L(
      'By definition, demand for a normal good rises with income, so at every price people want more: the whole curve shifts right.',
      'Ta’rifga ko‘ra, normal tovarga talab daromad bilan birga o‘sadi: har bir narxda odamlar ko‘proq xohlaydi, ya’ni butun egri chiziq o‘ngga siljiydi.',
      'По определению, спрос на нормальный товар растёт вместе с доходом: при каждой цене люди хотят больше, и вся кривая сдвигается вправо.'
    )
  ),
  q(
    'econ-f4',
    'Economics',
    1,
    L(
      'In a competitive market, the equilibrium price is where…',
      'Raqobatli bozorda muvozanat narxi qayerda shakllanadi?',
      'На конкурентном рынке равновесная цена устанавливается там, где…'
    ),
    [
      L('Quantity demanded equals quantity supplied', 'Talab miqdori taklif miqdoriga teng', 'Величина спроса равна величине предложения'),
      L('Sellers earn the highest possible price', 'Sotuvchilar eng yuqori narxni oladi', 'Продавцы получают максимально возможную цену'),
      L('Buyers pay nothing', 'Xaridorlar hech narsa to‘lamaydi', 'Покупатели ничего не платят'),
      L('Production costs are zero', 'Ishlab chiqarish xarajatlari nolga teng', 'Издержки производства равны нулю'),
    ],
    0,
    L(
      'At equilibrium the market clears: every buyer willing to pay that price finds a seller, so there is neither shortage nor surplus.',
      'Muvozanatda bozor “tozalanadi”: shu narxga rozi bo‘lgan har bir xaridor sotuvchi topadi, yetishmovchilik ham, ortiqcha ham qolmaydi.',
      'В точке равновесия рынок очищается: каждый готовый заплатить такую цену находит продавца, нет ни дефицита, ни излишка.'
    )
  ),
  q(
    'econ-a1',
    'Economics',
    2,
    L(
      'Demand for a product is price-elastic. If the firm cuts its price, total revenue will…',
      'Mahsulotga talab narx bo‘yicha elastik. Firma narxni tushirsa, umumiy tushum…',
      'Спрос на товар эластичен по цене. Если фирма снизит цену, общая выручка…'
    ),
    [
      L('Fall', 'Kamayadi', 'Снизится'),
      L('Stay unchanged', 'O‘zgarmaydi', 'Не изменится'),
      L('Rise', 'Oshadi', 'Вырастет'),
      L('Shift the demand curve left', 'Talab egri chizig‘ini chapga suradi', 'Сдвинет кривую спроса влево'),
    ],
    2,
    L(
      'When demand is elastic, the percentage rise in quantity is larger than the percentage fall in price, so revenue (P × Q) goes up.',
      'Talab elastik bo‘lganda miqdorning foizli o‘sishi narxning foizli pasayishidan katta bo‘ladi, shuning uchun tushum (P × Q) oshadi.',
      'При эластичном спросе рост количества в процентах больше снижения цены в процентах, поэтому выручка (P × Q) растёт.'
    )
  ),
  q(
    'econ-a2',
    'Economics',
    2,
    L(
      'Nominal GDP grew by 8% while inflation was 5%. Real GDP growth is approximately…',
      'Nominal YaIM 8% o‘sdi, inflyatsiya esa 5% bo‘ldi. Real YaIM o‘sishi taxminan…',
      'Номинальный ВВП вырос на 8%, инфляция составила 5%. Реальный рост ВВП примерно…'
    ),
    [same('13%'), same('8%'), same('−3%'), same('3%')],
    3,
    L(
      'Real growth ≈ nominal growth − inflation = 8% − 5% = 3%. Inflation inflates the nominal figure without adding real output.',
      'Real o‘sish ≈ nominal o‘sish − inflyatsiya = 8% − 5% = 3%. Inflyatsiya nominal raqamni kattalashtiradi, ammo real ishlab chiqarishni oshirmaydi.',
      'Реальный рост ≈ номинальный рост − инфляция = 8% − 5% = 3%. Инфляция раздувает номинальную цифру, но не добавляет реального выпуска.'
    )
  ),
  q(
    'econ-a3',
    'Economics',
    2,
    L(
      'A price ceiling is set below the equilibrium price. What is the most likely result?',
      'Narx chegarasi (price ceiling) muvozanat narxidan past belgilandi. Eng ehtimoliy natija qaysi?',
      'Потолок цены установлен ниже равновесной цены. Каков наиболее вероятный результат?'
    ),
    [
      L('A surplus of the good', 'Tovar ortiqchaligi', 'Излишек товара'),
      L('A shortage of the good', 'Tovar tanqisligi (taqchilligi)', 'Дефицит товара'),
      L('A higher equilibrium price', 'Muvozanat narxining oshishi', 'Рост равновесной цены'),
      L('No effect at all', 'Hech qanday ta’sir bo‘lmaydi', 'Никакого эффекта'),
    ],
    1,
    L(
      'A binding ceiling keeps the price too low: buyers want more than sellers are willing to supply, so quantity demanded exceeds quantity supplied — a shortage.',
      'Majburiy narx chegarasi narxni juda past ushlab turadi: xaridorlar sotuvchilar taklif qiladiganidan ko‘proq xohlaydi, ya’ni talab miqdori taklif miqdoridan oshadi — tanqislik yuzaga keladi.',
      'Действующий потолок удерживает цену слишком низкой: покупатели хотят больше, чем готовы предложить продавцы, величина спроса превышает величину предложения — возникает дефицит.'
    )
  ),
  q(
    'econ-a4',
    'Economics',
    2,
    L(
      'The Consumer Price Index (CPI) measures…',
      'Iste’mol narxlari indeksi (ISI) nimani o‘lchaydi?',
      'Индекс потребительских цен (ИПЦ) измеряет…'
    ),
    [
      L('The total output of an economy', 'Iqtisodiyotning umumiy ishlab chiqarish hajmini', 'Совокупный выпуск экономики'),
      L(
        'The change in the cost of a fixed basket of goods and services',
        'Tovarlar va xizmatlarning qat’iy savati narxining o‘zgarishini',
        'Изменение стоимости фиксированной корзины товаров и услуг'
      ),
      L('The share of people without jobs', 'Ishsizlar ulushini', 'Долю людей без работы'),
      L('The amount of money in circulation', 'Muomaladagi pul miqdorini', 'Количество денег в обращении'),
    ],
    1,
    L(
      'CPI tracks what a typical household’s fixed basket costs over time; its percentage change is the usual measure of consumer inflation.',
      'ISI odatiy xonadonning qat’iy iste’mol savati vaqt o‘tishi bilan qancha turishini kuzatadi; uning foizli o‘zgarishi iste’mol inflyatsiyasining odatiy o‘lchovi hisoblanadi.',
      'ИПЦ отслеживает, сколько со временем стоит фиксированная потребительская корзина типичного домохозяйства; его изменение в процентах — обычная мера потребительской инфляции.'
    )
  ),
  q(
    'econ-x1',
    'Economics',
    3,
    L(
      'In the IS–LM model with a fixed money supply, expansionary fiscal policy leads to…',
      'Pul taklifi o‘zgarmas IS–LM modelida kengaytiruvchi fiskal siyosat nimaga olib keladi?',
      'В модели IS–LM при фиксированном предложении денег стимулирующая фискальная политика приводит к…'
    ),
    [
      L('Higher output and higher interest rates', 'Yuqoriroq ishlab chiqarish va yuqoriroq foiz stavkalari', 'Росту выпуска и росту процентных ставок'),
      L('Higher output and lower interest rates', 'Yuqoriroq ishlab chiqarish va pastroq foiz stavkalari', 'Росту выпуска и снижению процентных ставок'),
      L('Lower output and higher interest rates', 'Pastroq ishlab chiqarish va yuqoriroq foiz stavkalari', 'Снижению выпуска и росту процентных ставок'),
      L('No change in output or rates', 'Ishlab chiqarish ham, stavkalar ham o‘zgarmaydi', 'Никаких изменений выпуска и ставок'),
    ],
    0,
    L(
      'Fiscal expansion shifts the IS curve right. Along a fixed LM curve, output rises, and higher money demand pushes interest rates up (partial crowding out).',
      'Fiskal kengayish IS egri chizig‘ini o‘ngga suradi. O‘zgarmas LM bo‘ylab ishlab chiqarish oshadi, pulga talab ko‘tarilgani uchun foiz stavkalari ham ortadi (qisman siqib chiqarish).',
      'Фискальное расширение сдвигает кривую IS вправо. Вдоль неизменной LM выпуск растёт, а возросший спрос на деньги поднимает ставки (частичное вытеснение).'
    )
  ),
  q(
    'econ-x2',
    'Economics',
    3,
    L(
      'A profit-maximizing monopolist chooses output where…',
      'Foydani maksimallashtiruvchi monopolist ishlab chiqarish hajmini qayerda tanlaydi?',
      'Монополист, максимизирующий прибыль, выбирает объём выпуска там, где…'
    ),
    [
      L('Price equals marginal cost', 'Narx chekli xarajatga teng', 'Цена равна предельным издержкам'),
      L('Price equals average total cost', 'Narx o‘rtacha umumiy xarajatga teng', 'Цена равна средним общим издержкам'),
      L('Marginal revenue equals marginal cost', 'Chekli daromad chekli xarajatga teng', 'Предельный доход равен предельным издержкам'),
      L('Marginal revenue equals zero', 'Chekli daromad nolga teng', 'Предельный доход равен нулю'),
    ],
    2,
    L(
      'Every profit maximizer produces until MR = MC. The monopolist then reads the price off the demand curve, so price ends up above MC.',
      'Foydani maksimallashtiruvchi har qanday firma MR = MC bo‘lguncha ishlab chiqaradi. Monopolist narxni talab egri chizig‘idan oladi, shu sababli narx MC dan yuqori bo‘ladi.',
      'Любой максимизатор прибыли производит до MR = MC. Монополист затем берёт цену с кривой спроса, поэтому цена оказывается выше MC.'
    )
  ),
  q(
    'econ-x3',
    'Economics',
    3,
    L(
      'In the long run, a perfectly competitive firm earns…',
      'Uzoq muddatda mukammal raqobatli firma qancha foyda oladi?',
      'В долгосрочном периоде фирма в условиях совершенной конкуренции получает…'
    ),
    [
      L('Positive economic profit forever', 'Doimiy ijobiy iqtisodiy foyda', 'Положительную экономическую прибыль постоянно'),
      L('Zero economic profit', 'Nolga teng iqtisodiy foyda', 'Нулевую экономическую прибыль'),
      L('Negative economic profit forever', 'Doimiy salbiy iqtisodiy foyda', 'Отрицательную экономическую прибыль постоянно'),
      L('Monopoly profit', 'Monopol foyda', 'Монопольную прибыль'),
    ],
    1,
    L(
      'Entry erodes profits and exit removes losses until price equals minimum average cost. Firms then cover all costs, including the owners’ opportunity cost, and no more.',
      'Bozorga kirish foydani kamaytiradi, chiqib ketish zararni yo‘qotadi — narx minimal o‘rtacha xarajatga tenglashguncha. Shunda firma barcha xarajatlarni (egalarining muqobil xarajatini ham) qoplaydi, ortig‘ini emas.',
      'Вход фирм съедает прибыль, а выход устраняет убытки, пока цена не сравняется с минимумом средних издержек. Тогда фирма покрывает все издержки, включая альтернативные издержки владельцев, и не более.'
    )
  ),
  q(
    'econ-x4',
    'Economics',
    3,
    L(
      'By the Fisher effect, if expected inflation rises by 2 percentage points and the real interest rate is unchanged, the nominal interest rate…',
      'Fisher effektiga ko‘ra, kutilayotgan inflyatsiya 2 foiz punktga oshsa va real foiz stavkasi o‘zgarmasa, nominal foiz stavkasi…',
      'Согласно эффекту Фишера, если ожидаемая инфляция вырастет на 2 процентных пункта, а реальная ставка не изменится, номинальная ставка…'
    ),
    [
      L('Falls by 2 points', '2 punktga kamayadi', 'Снизится на 2 пункта'),
      L('Stays the same', 'O‘zgarmaydi', 'Не изменится'),
      L('Rises by 2 points', '2 punktga oshadi', 'Вырастет на 2 пункта'),
      L('Rises by 4 points', '4 punktga oshadi', 'Вырастет на 4 пункта'),
    ],
    2,
    L(
      'Fisher: nominal rate ≈ real rate + expected inflation. With the real rate fixed, each extra point of expected inflation passes one-for-one into the nominal rate.',
      'Fisher: nominal stavka ≈ real stavka + kutilayotgan inflyatsiya. Real stavka o‘zgarmas bo‘lsa, kutilayotgan inflyatsiyaning har bir qo‘shimcha punkti nominal stavkaga birga bir tarzda o‘tadi.',
      'Фишер: номинальная ставка ≈ реальная ставка + ожидаемая инфляция. При неизменной реальной ставке каждый дополнительный пункт ожидаемой инфляции один к одному переходит в номинальную ставку.'
    )
  ),

  // ============================= Mathematics =============================
  q(
    'math-f1',
    'Mathematics',
    1,
    L('Solve for x: 3x + 5 = 20', 'x ni toping: 3x + 5 = 20', 'Найдите x: 3x + 5 = 20'),
    [same('3'), same('5'), same('15'), same('25/3')],
    1,
    L(
      'Subtract 5 from both sides: 3x = 15, then divide by 3: x = 5.',
      'Ikkala tomondan 5 ni ayiring: 3x = 15, so‘ng 3 ga bo‘ling: x = 5.',
      'Вычтите 5 из обеих частей: 3x = 15, затем разделите на 3: x = 5.'
    )
  ),
  q(
    'math-f2',
    'Mathematics',
    1,
    L('What is 25% of 80?', '80 ning 25% i nechaga teng?', 'Чему равны 25% от 80?'),
    [same('20'), same('25'), same('32'), same('40')],
    0,
    L(
      '25% is one quarter: 80 ÷ 4 = 20 (or 0.25 × 80 = 20).',
      '25% — bu chorak qism: 80 ÷ 4 = 20 (yoki 0,25 × 80 = 20).',
      '25% — это четверть: 80 ÷ 4 = 20 (или 0,25 × 80 = 20).'
    )
  ),
  q(
    'math-f3',
    'Mathematics',
    1,
    L('Simplify: 2(x + 3) − x', 'Soddalashtiring: 2(x + 3) − x', 'Упростите: 2(x + 3) − x'),
    [same('x + 6'), same('2x + 6'), same('x + 3'), same('3x + 6')],
    0,
    L(
      'Expand: 2x + 6 − x. Combine like terms: 2x − x = x, so the result is x + 6.',
      'Qavsni oching: 2x + 6 − x. O‘xshash hadlarni birlashtiring: 2x − x = x, natija x + 6.',
      'Раскройте скобки: 2x + 6 − x. Приведите подобные: 2x − x = x, получаем x + 6.'
    )
  ),
  q(
    'math-f4',
    'Mathematics',
    1,
    L('If y = 2x + 1, what is y when x = 4?', 'y = 2x + 1 bo‘lsa, x = 4 da y nechaga teng?', 'Если y = 2x + 1, чему равен y при x = 4?'),
    [same('7'), same('8'), same('9'), same('10')],
    2,
    L(
      'Substitute x = 4: y = 2·4 + 1 = 8 + 1 = 9.',
      'x = 4 ni qo‘ying: y = 2·4 + 1 = 8 + 1 = 9.',
      'Подставьте x = 4: y = 2·4 + 1 = 8 + 1 = 9.'
    )
  ),
  q(
    'math-a1',
    'Mathematics',
    2,
    L(
      'What is the derivative of f(x) = x³?',
      'f(x) = x³ funksiyaning hosilasi nimaga teng?',
      'Чему равна производная функции f(x) = x³?'
    ),
    [same('x²'), same('3x'), same('3x²'), same('x⁴/4')],
    2,
    L(
      'Power rule: d/dx xⁿ = n·xⁿ⁻¹, so d/dx x³ = 3x². (x⁴/4 is the antiderivative, not the derivative.)',
      'Daraja qoidasi: d/dx xⁿ = n·xⁿ⁻¹, demak d/dx x³ = 3x². (x⁴/4 — boshlang‘ich funksiya, hosila emas.)',
      'Правило степени: d/dx xⁿ = n·xⁿ⁻¹, значит d/dx x³ = 3x². (x⁴/4 — первообразная, а не производная.)'
    )
  ),
  q(
    'math-a2',
    'Mathematics',
    2,
    L(
      'What are the roots of x² − 5x + 6 = 0?',
      'x² − 5x + 6 = 0 tenglamaning ildizlari qaysilar?',
      'Каковы корни уравнения x² − 5x + 6 = 0?'
    ),
    [
      L('1 and 6', '1 va 6', '1 и 6'),
      L('−2 and −3', '−2 va −3', '−2 и −3'),
      L('−1 and 6', '−1 va 6', '−1 и 6'),
      L('2 and 3', '2 va 3', '2 и 3'),
    ],
    3,
    L(
      'Factor: x² − 5x + 6 = (x − 2)(x − 3). Each factor equals zero at x = 2 and x = 3 (sum 5, product 6).',
      'Ko‘paytuvchilarga ajrating: x² − 5x + 6 = (x − 2)(x − 3). Ildizlar x = 2 va x = 3 (yig‘indisi 5, ko‘paytmasi 6).',
      'Разложите на множители: x² − 5x + 6 = (x − 2)(x − 3). Корни: x = 2 и x = 3 (сумма 5, произведение 6).'
    )
  ),
  q(
    'math-a3',
    'Mathematics',
    2,
    L(
      'What is the derivative of 5x² − 3x + 7?',
      '5x² − 3x + 7 ifodaning hosilasi nimaga teng?',
      'Чему равна производная выражения 5x² − 3x + 7?'
    ),
    [same('10x − 3'), same('10x + 7'), same('5x − 3'), same('10x² − 3x')],
    0,
    L(
      'Differentiate term by term: (5x²)′ = 10x, (−3x)′ = −3, and the constant 7 has derivative 0. Total: 10x − 3.',
      'Hadma-had hosila oling: (5x²)′ = 10x, (−3x)′ = −3, o‘zgarmas 7 ning hosilasi 0. Jami: 10x − 3.',
      'Дифференцируйте почленно: (5x²)′ = 10x, (−3x)′ = −3, производная константы 7 равна 0. Итого: 10x − 3.'
    )
  ),
  q(
    'math-a4',
    'Mathematics',
    2,
    L('If log₁₀ x = 3, what is x?', 'log₁₀ x = 3 bo‘lsa, x nechaga teng?', 'Если log₁₀ x = 3, чему равен x?'),
    [same('30'), same('100'), same('1000'), same('10 000')],
    2,
    L(
      'log₁₀ x = 3 means 10³ = x, so x = 1000.',
      'log₁₀ x = 3 degani 10³ = x, ya’ni x = 1000.',
      'log₁₀ x = 3 означает 10³ = x, то есть x = 1000.'
    )
  ),
  q(
    'math-x1',
    'Mathematics',
    3,
    L('Evaluate ∫₀¹ 2x dx', '∫₀¹ 2x dx ni hisoblang', 'Вычислите ∫₀¹ 2x dx'),
    [same('0'), same('1/2'), same('1'), same('2')],
    2,
    L(
      'An antiderivative of 2x is x². Evaluate from 0 to 1: 1² − 0² = 1.',
      '2x ning boshlang‘ich funksiyasi x². 0 dan 1 gacha hisoblang: 1² − 0² = 1.',
      'Первообразная для 2x — это x². Подставьте пределы от 0 до 1: 1² − 0² = 1.'
    )
  ),
  q(
    'math-x2',
    'Mathematics',
    3,
    L(
      'What is the determinant of the matrix [[2, 1], [4, 3]]?',
      '[[2, 1], [4, 3]] matritsaning determinanti nechaga teng?',
      'Чему равен определитель матрицы [[2, 1], [4, 3]]?'
    ),
    [same('10'), same('2'), same('−2'), same('6')],
    1,
    L(
      'For [[a, b], [c, d]] the determinant is ad − bc = 2·3 − 1·4 = 6 − 4 = 2.',
      '[[a, b], [c, d]] uchun determinant ad − bc = 2·3 − 1·4 = 6 − 4 = 2.',
      'Для [[a, b], [c, d]] определитель равен ad − bc = 2·3 − 1·4 = 6 − 4 = 2.'
    )
  ),
  q(
    'math-x3',
    'Mathematics',
    3,
    L(
      'f(x) = x³ − 3x has a local minimum at x =',
      'f(x) = x³ − 3x funksiya x ning qaysi qiymatida lokal minimumga ega?',
      'Функция f(x) = x³ − 3x имеет локальный минимум при x ='
    ),
    [same('−1'), same('0'), same('1'), same('3')],
    2,
    L(
      'f′(x) = 3x² − 3 = 0 gives x = ±1. The second derivative f″(x) = 6x is positive at x = 1 (a minimum) and negative at x = −1 (a maximum).',
      'f′(x) = 3x² − 3 = 0 dan x = ±1. Ikkinchi hosila f″(x) = 6x: x = 1 da musbat (minimum), x = −1 da manfiy (maksimum).',
      'f′(x) = 3x² − 3 = 0 даёт x = ±1. Вторая производная f″(x) = 6x положительна при x = 1 (минимум) и отрицательна при x = −1 (максимум).'
    )
  ),
  q(
    'math-x4',
    'Mathematics',
    3,
    L(
      'Two fair six-sided dice are rolled. What is the probability that the sum is 7?',
      'Ikki adolatli oltiyoqli kub tashlandi. Ochkolar yig‘indisi 7 bo‘lish ehtimoli qancha?',
      'Бросают два правильных шестигранных кубика. Какова вероятность, что сумма равна 7?'
    ),
    [same('1/12'), same('1/6'), same('1/4'), same('7/36')],
    1,
    L(
      'There are 36 equally likely outcomes, and six of them sum to 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1). So 6/36 = 1/6.',
      'Teng ehtimolli 36 ta natija bor, ulardan oltitasining yig‘indisi 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1). Demak 6/36 = 1/6.',
      'Всего 36 равновероятных исходов, из них шесть дают сумму 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1). Значит, 6/36 = 1/6.'
    )
  ),

  // ============================== Business ===============================
  q(
    'biz-f1',
    'Business',
    1,
    L('Profit is calculated as…', 'Foyda qanday hisoblanadi?', 'Прибыль рассчитывается как…'),
    [
      L('Revenue − Costs', 'Tushum − Xarajatlar', 'Выручка − Затраты'),
      L('Revenue + Costs', 'Tushum + Xarajatlar', 'Выручка + Затраты'),
      L('Costs − Revenue', 'Xarajatlar − Tushum', 'Затраты − Выручка'),
      L('Revenue × Number of employees', 'Tushum × Xodimlar soni', 'Выручка × Число сотрудников'),
    ],
    0,
    L(
      'Profit is what is left after paying for everything: revenue minus total costs. If the result is negative, it is a loss.',
      'Foyda — hamma narsa uchun to‘lagandan keyin qolgan summa: tushum minus jami xarajatlar. Natija manfiy bo‘lsa, bu zarar.',
      'Прибыль — это то, что остаётся после оплаты всего: выручка минус совокупные затраты. Если результат отрицательный, это убыток.'
    )
  ),
  q(
    'biz-f2',
    'Business',
    1,
    L(
      'Which of these is a fixed cost for a small café?',
      'Kichik kafe uchun quyidagilardan qaysi biri doimiy xarajat?',
      'Что из перечисленного является постоянными издержками для небольшого кафе?'
    ),
    [
      L('Coffee beans', 'Qahva donalari', 'Кофейные зёрна'),
      L('Paper cups', 'Qog‘oz stakanlar', 'Бумажные стаканы'),
      L('Monthly rent', 'Oylik ijara haqi', 'Ежемесячная аренда'),
      L('Card fees on each sale', 'Har bir sotuvdagi karta komissiyasi', 'Комиссия за каждую оплату картой'),
    ],
    2,
    L(
      'Rent is owed whether the café sells 10 cups or 1,000. Beans, cups and card fees grow with sales, so they are variable costs.',
      'Kafe 10 stakan sotsa ham, 1000 ta sotsa ham ijara haqi o‘zgarmaydi. Qahva, stakan va karta komissiyasi sotuv bilan birga ortadi, shuning uchun ular o‘zgaruvchan xarajat.',
      'Аренду нужно платить, продаст кафе 10 чашек или 1000. Зёрна, стаканы и комиссии растут вместе с продажами, поэтому это переменные издержки.'
    )
  ),
  q(
    'biz-f3',
    'Business',
    1,
    L('Revenue from selling a product equals…', 'Mahsulot sotishdan tushgan tushum nimaga teng?', 'Выручка от продажи товара равна…'),
    [
      L('Price × Quantity sold', 'Narx × Sotilgan miqdor', 'Цена × Количество проданного'),
      L('Price − Unit cost', 'Narx − Birlik tannarxi', 'Цена − Себестоимость единицы'),
      L('Quantity ÷ Price', 'Miqdor ÷ Narx', 'Количество ÷ Цена'),
      L('Unit cost × Quantity sold', 'Birlik tannarxi × Sotilgan miqdor', 'Себестоимость единицы × Количество проданного'),
    ],
    0,
    L(
      'Revenue is the money coming in: selling 200 items at $5 gives 200 × $5 = $1,000. Unit cost × quantity is total cost, not revenue.',
      'Tushum — kirib kelgan pul: 200 ta mahsulotni $5 dan sotsangiz, 200 × $5 = $1000. Tannarx × miqdor esa jami xarajat, tushum emas.',
      'Выручка — это поступившие деньги: 200 штук по $5 дают 200 × $5 = $1000. Себестоимость × количество — это общие затраты, а не выручка.'
    )
  ),
  q(
    'biz-f4',
    'Business',
    1,
    L('A SWOT analysis looks at a business’s…', 'SWOT tahlili biznesning nimalarini ko‘rib chiqadi?', 'SWOT-анализ рассматривает у бизнеса…'),
    [
      L('Sales, wages, operations, taxes', 'Sotuv, ish haqi, operatsiyalar, soliqlar', 'Продажи, зарплаты, операции, налоги'),
      L(
        'Strengths, weaknesses, opportunities, threats',
        'Kuchli tomonlar, zaif tomonlar, imkoniyatlar, tahdidlar',
        'Сильные и слабые стороны, возможности, угрозы'
      ),
      L('Suppliers, workers, owners, tenants', 'Yetkazib beruvchilar, ishchilar, egalar, ijarachilar', 'Поставщиков, работников, владельцев, арендаторов'),
      L('Savings, wealth, output, trade', 'Jamg‘arma, boylik, ishlab chiqarish, savdo', 'Сбережения, богатство, выпуск, торговлю'),
    ],
    1,
    L(
      'SWOT sorts internal factors (strengths, weaknesses) and external ones (opportunities, threats) to support strategic decisions.',
      'SWOT ichki omillarni (kuchli va zaif tomonlar) hamda tashqi omillarni (imkoniyatlar va tahdidlar) tartibga solib, strategik qarorlarga yordam beradi.',
      'SWOT разделяет внутренние факторы (сильные и слабые стороны) и внешние (возможности и угрозы), помогая принимать стратегические решения.'
    )
  ),
  q(
    'biz-a1',
    'Business',
    2,
    L(
      'Price is $50, variable cost is $30 per unit and fixed costs are $10,000 per month. How many units break even?',
      'Narx $50, birlik uchun o‘zgaruvchan xarajat $30, oylik doimiy xarajatlar $10 000. Zararsizlik nuqtasi necha birlik?',
      'Цена $50, переменные издержки $30 за единицу, постоянные издержки $10 000 в месяц. Сколько единиц нужно для безубыточности?'
    ),
    [same('200'), same('500'), same('333'), same('1 000')],
    1,
    L(
      'Each unit contributes $50 − $30 = $20 toward fixed costs. Break-even = $10,000 ÷ $20 = 500 units.',
      'Har bir birlik doimiy xarajatlarni qoplashga $50 − $30 = $20 hissa qo‘shadi. Zararsizlik nuqtasi = $10 000 ÷ $20 = 500 birlik.',
      'Каждая единица вносит $50 − $30 = $20 на покрытие постоянных издержек. Точка безубыточности = $10 000 ÷ $20 = 500 единиц.'
    )
  ),
  q(
    'biz-a2',
    'Business',
    2,
    L(
      'CAC is $40. A customer brings $15 gross margin per month and stays 6 months. What is the LTV:CAC ratio?',
      'CAC $40. Mijoz oyiga $15 yalpi marja keltiradi va 6 oy qoladi. LTV:CAC nisbati qancha?',
      'CAC = $40. Клиент приносит $15 валовой маржи в месяц и остаётся 6 месяцев. Каково соотношение LTV:CAC?'
    ),
    [same('0.375'), same('1.5'), same('6'), same('2.25')],
    3,
    L(
      'LTV = $15 × 6 = $90. LTV:CAC = 90 ÷ 40 = 2.25. A common rule of thumb asks for 3 or more.',
      'LTV = $15 × 6 = $90. LTV:CAC = 90 ÷ 40 = 2,25. Odatda kamida 3 bo‘lishi maqsadga muvofiq deb hisoblanadi.',
      'LTV = $15 × 6 = $90. LTV:CAC = 90 ÷ 40 = 2,25. Практическое правило обычно требует 3 и выше.'
    )
  ),
  q(
    'biz-a3',
    'Business',
    2,
    L(
      'Revenue is $200k and cost of goods sold is $120k. What is the gross margin?',
      'Tushum $200k, sotilgan tovarlar tannarxi $120k. Yalpi marja qancha?',
      'Выручка $200k, себестоимость проданных товаров $120k. Какова валовая маржа?'
    ),
    [same('60%'), same('40%'), same('80%'), same('66.7%')],
    1,
    L(
      'Gross profit = 200 − 120 = $80k. Gross margin = 80 ÷ 200 = 40%.',
      'Yalpi foyda = 200 − 120 = $80k. Yalpi marja = 80 ÷ 200 = 40%.',
      'Валовая прибыль = 200 − 120 = $80k. Валовая маржа = 80 ÷ 200 = 40%.'
    )
  ),
  q(
    'biz-a4',
    'Business',
    2,
    L(
      'You invest $1,000 at 10% annual interest, compounded yearly. What is it worth after 2 years?',
      '$1000 ni yillik 10% bilan, foiz yilda bir marta qo‘shilib borish sharti bilan joylashtirdingiz. 2 yildan keyin qancha bo‘ladi?',
      'Вы вкладываете $1000 под 10% годовых с ежегодной капитализацией. Сколько будет через 2 года?'
    ),
    [same('$1,200'), same('$1,210'), same('$1,100'), same('$1,020')],
    1,
    L(
      'Year 1: 1,000 × 1.10 = 1,100. Year 2: 1,100 × 1.10 = 1,210. Compounding earns interest on earlier interest, so it beats simple interest ($1,200).',
      '1-yil: 1000 × 1,10 = 1100. 2-yil: 1100 × 1,10 = 1210. Murakkab foizda foiz avvalgi foizga ham hisoblanadi, shuning uchun oddiy foizdan ($1200) ko‘p bo‘ladi.',
      '1-й год: 1000 × 1,10 = 1100. 2-й год: 1100 × 1,10 = 1210. При сложных процентах доход начисляется и на прошлый доход, поэтому выходит больше простых процентов ($1200).'
    )
  ),
  q(
    'biz-x1',
    'Business',
    3,
    L(
      'A project costs $1,000 today and returns $1,100 in one year. At a 12% discount rate, its NPV is…',
      'Loyiha bugun $1 000 turadi va bir yildan so‘ng $1 100 qaytaradi. 12% diskont stavkasida NPV…',
      'Проект стоит $1 000 сегодня и приносит $1 100 через год. При ставке дисконтирования 12% его NPV…'
    ),
    [
      L('About +$100', 'Taxminan +$100', 'Около +$100'),
      L('About +$18', 'Taxminan +$18', 'Около +$18'),
      L('About −$18', 'Taxminan −$18', 'Около −$18'),
      L('Exactly $0', 'Aynan $0', 'Ровно $0'),
    ],
    2,
    L(
      'PV of the inflow = 1,100 ÷ 1.12 ≈ $982. NPV = 982 − 1,000 ≈ −$18, so at a 12% required return the project destroys value.',
      'Kirimning joriy qiymati = 1100 ÷ 1,12 ≈ $982. NPV = 982 − 1000 ≈ −$18, ya’ni 12% talab etilgan daromadda loyiha qiymatni kamaytiradi.',
      'Приведённая стоимость поступления = 1100 ÷ 1,12 ≈ $982. NPV = 982 − 1000 ≈ −$18, то есть при требуемой доходности 12% проект уничтожает стоимость.'
    )
  ),
  q(
    'biz-x2',
    'Business',
    3,
    L(
      'Current assets are $300k, current liabilities $200k and inventory $120k. What is the quick ratio?',
      'Joriy aktivlar $300k, joriy majburiyatlar $200k, tovar-moddiy zaxiralar $120k. Tezkor likvidlik koeffitsienti qancha?',
      'Оборотные активы $300k, краткосрочные обязательства $200k, запасы $120k. Каков коэффициент быстрой ликвидности?'
    ),
    [same('1.5'), same('0.9'), same('0.6'), same('2.5')],
    1,
    L(
      'Quick ratio = (current assets − inventory) ÷ current liabilities = (300 − 120) ÷ 200 = 0.9. Below 1 suggests tight short-term liquidity.',
      'Tezkor likvidlik = (joriy aktivlar − zaxiralar) ÷ joriy majburiyatlar = (300 − 120) ÷ 200 = 0,9. 1 dan past ko‘rsatkich qisqa muddatli likvidlik taqchilligini bildiradi.',
      'Коэффициент быстрой ликвидности = (оборотные активы − запасы) ÷ краткосрочные обязательства = (300 − 120) ÷ 200 = 0,9. Значение ниже 1 говорит о напряжённой краткосрочной ликвидности.'
    )
  ),
  q(
    'biz-x3',
    'Business',
    3,
    L(
      'A firm’s contribution margin is 40% of revenue and fixed costs are $20,000. What revenue is needed to break even?',
      'Firmaning hissa marjasi tushumning 40% ini tashkil qiladi, doimiy xarajatlar $20 000. Zararsizlik uchun qancha tushum kerak?',
      'Маржа покрытия фирмы составляет 40% выручки, постоянные издержки — $20 000. Какая выручка нужна для безубыточности?'
    ),
    [same('$8,000'), same('$20,000'), same('$50,000'), same('$80,000')],
    2,
    L(
      'Break-even revenue = fixed costs ÷ contribution margin ratio = 20,000 ÷ 0.40 = $50,000. At that revenue, 40% of it ($20,000) exactly covers fixed costs.',
      'Zararsizlik tushumi = doimiy xarajatlar ÷ hissa marjasi ulushi = 20 000 ÷ 0,40 = $50 000. Shu tushumning 40% i ($20 000) doimiy xarajatlarni aynan qoplaydi.',
      'Выручка безубыточности = постоянные издержки ÷ доля маржи покрытия = 20 000 ÷ 0,40 = $50 000. При такой выручке 40% от неё ($20 000) ровно покрывают постоянные издержки.'
    )
  ),
  q(
    'biz-x4',
    'Business',
    3,
    L(
      'By the DuPont identity (ROE = margin × asset turnover × equity multiplier), with margin and turnover unchanged, ROE rises when…',
      'DuPont formulasiga (ROE = marja × aktivlar aylanmasi × kapital multiplikatori) ko‘ra, marja va aylanma o‘zgarmas bo‘lsa, ROE qachon oshadi?',
      'По формуле Дюпона (ROE = маржа × оборачиваемость активов × мультипликатор капитала) при неизменных марже и оборачиваемости ROE растёт, когда…'
    ),
    [
      L('Financial leverage (equity multiplier) rises', 'Moliyaviy leverij (kapital multiplikatori) oshadi', 'растёт финансовый рычаг (мультипликатор капитала)'),
      L('Financial leverage falls', 'Moliyaviy leverij kamayadi', 'снижается финансовый рычаг'),
      L('The company repays all its debt', 'Kompaniya barcha qarzini to‘laydi', 'компания гасит весь долг'),
      L('Nothing — ROE is fixed by margin alone', 'Hech narsa — ROE faqat marjaga bog‘liq', 'ничего — ROE определяется только маржой'),
    ],
    0,
    L(
      'ROE is the product of the three terms, so a higher equity multiplier (more assets financed by debt per dollar of equity) lifts ROE — while also raising risk.',
      'ROE uch ko‘paytuvchining ko‘paytmasi, shuning uchun kapital multiplikatori oshsa (har bir so‘m xususiy kapitalga ko‘proq qarz hisobiga aktiv to‘g‘ri kelsa), ROE ham oshadi — biroq risk ham ortadi.',
      'ROE — произведение трёх множителей, поэтому рост мультипликатора капитала (больше активов, финансируемых долгом, на единицу собственного капитала) повышает ROE, но одновременно увеличивает риск.'
    )
  ),
];
