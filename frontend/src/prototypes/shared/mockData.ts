import { BodyMetric, ExerciseDefinition, RecoveryLog, Workout } from './types';

export const TODAY_DATE = '2026-11-28';
export const TODAY_LABEL = 'Суббота, 28 ноября 2026';

export const EXERCISE_CATALOG: ExerciseDefinition[] = [
  {
    id: 'step_ups',
    name: 'Зашагивания на тумбу',
    muscleGroups: ['Ноги', 'Ягодицы', 'Стабилизация'],
    equipment: 'Тумба / платформа',
    description: 'Контролируемый подъём без отталкивания опорной ногой от пола.',
    metrics: ['platform_height_cm', 'repetitions', 'side'],
    unilateralMode: 'grouped',
  },
  {
    id: 'horizontal_back_ext',
    name: 'Горизонтальная гиперэкстензия',
    muscleGroups: ['Поясница', 'Ягодицы', 'Бицепс бедра'],
    equipment: 'Римский стул',
    description: 'Разгибание корпуса с фиксацией таза, без переразгибания в пояснице.',
    metrics: ['repetitions', 'weight_kg'],
    unilateralMode: 'none',
  },
  {
    id: 'incline_plank_shoulder_taps',
    name: 'Касания плеч в наклонной планке',
    muscleGroups: ['Кор', 'Плечи'],
    equipment: 'Опора / тумба',
    description: 'Поочерёдные касания противоположного плеча с удержанием нейтрального таза.',
    metrics: ['repetitions', 'side'],
    unilateralMode: 'grouped',
  },
  {
    id: 'dead_bug',
    name: 'Мёртвый жук',
    muscleGroups: ['Кор', 'Глубокие мышцы живота'],
    equipment: 'Коврик',
    description: 'Противоположное вытяжение руки и ноги с плотным прижатием поясницы к полу.',
    metrics: ['repetitions', 'side'],
    unilateralMode: 'grouped',
  },
  {
    id: 'side_plank',
    name: 'Боковая планка',
    muscleGroups: ['Кор', 'Косые мышцы', 'Стабилизация'],
    equipment: 'Коврик',
    description: 'Статическое удержание линии корпуса на предплечье для каждой стороны.',
    metrics: ['duration_seconds', 'side'],
    unilateralMode: 'grouped',
  },
  {
    id: 'bird_dog',
    name: 'Птица-собака',
    muscleGroups: ['Поясница', 'Кор', 'Ягодицы'],
    equipment: 'Коврик',
    description: 'Контролируемое разгибание разноимённой руки и ноги из упора на коленях.',
    metrics: ['repetitions', 'side'],
    unilateralMode: 'grouped',
  },
  {
    id: 'pull_ups',
    name: 'Подтягивания',
    muscleGroups: ['Спина', 'Бицепс', 'Хват'],
    equipment: 'Турник / дополнительный вес',
    description: 'Подтягивания прямым хватом с контролем лопаток и полным выпрямлением внизу.',
    metrics: ['repetitions', 'weight_kg'],
    unilateralMode: 'none',
  },
  {
    id: 'scapular_pull_ups',
    name: 'Лопаточные подтягивания',
    muscleGroups: ['Спина', 'Лопатки', 'Хват'],
    equipment: 'Турник',
    description: 'Приведение и опускание лопаток из чистого виса без сгибания локтей.',
    metrics: ['repetitions'],
    unilateralMode: 'none',
  },
  {
    id: 'dead_hang',
    name: 'Вис на турнике',
    muscleGroups: ['Хват', 'Предплечья', 'Плечи'],
    equipment: 'Турник',
    description: 'Активный или пассивный вис на время для укрепления хвата и декомпрессии.',
    metrics: ['duration_seconds', 'weight_kg'],
    unilateralMode: 'none',
  },
  {
    id: 'hangboard_edge',
    name: 'Вис на фингерборде (20 мм)',
    muscleGroups: ['Пальцы', 'Предплечья'],
    equipment: 'Фингерборд',
    description: 'Полуоткрытый хват на планке 20 мм с контролем плечевого пояса.',
    metrics: ['duration_seconds', 'weight_kg'],
    unilateralMode: 'none',
  },
  {
    id: 'bulgarian_split_squat',
    name: 'Болгарские выпады',
    muscleGroups: ['Ноги', 'Ягодицы'],
    equipment: 'Гантели / скамья',
    description: 'Приседания на одной ноге с задней стопой на опоре.',
    metrics: ['repetitions', 'weight_kg', 'side'],
    unilateralMode: 'split_sides',
  },
  {
    id: 'romanian_deadlift',
    name: 'Румынская тяга',
    muscleGroups: ['Бицепс бедра', 'Ягодицы', 'Поясница'],
    equipment: 'Штанга / гантели',
    description: 'Тазово-доминантный наклон с сохранением нейтральной спины.',
    metrics: ['repetitions', 'weight_kg'],
    unilateralMode: 'none',
  },
  {
    id: 'farmers_walk',
    name: 'Прогулка фермера',
    muscleGroups: ['Хват', 'Кор', 'Трапеции'],
    equipment: 'Гантели / гири',
    description: 'Перенос отягощения на заданную дистанцию с ровной осанкой.',
    metrics: ['distance_meters', 'weight_kg'],
    unilateralMode: 'none',
  },
  {
    id: 'pallof_press',
    name: 'Жим Паллофа',
    muscleGroups: ['Кор', 'Антиротация'],
    equipment: 'Блок / резина',
    description: 'Антиротационное удержание и выжимание рукояти от груди.',
    metrics: ['repetitions', 'weight_kg', 'side'],
    unilateralMode: 'split_sides',
  },
  {
    id: 'dumbbell_row',
    name: 'Тяга гантели одной рукой',
    muscleGroups: ['Спина', 'Бицепс'],
    equipment: 'Гантель / скамья',
    description: 'Тяга гантели к поясу с опорой на скамью и фиксацией корпуса.',
    metrics: ['repetitions', 'weight_kg', 'side'],
    unilateralMode: 'split_sides',
  },
  {
    id: 'push_ups',
    name: 'Отжимания от пола',
    muscleGroups: ['Грудь', 'Трицепс', 'Кор'],
    equipment: 'Без инвентаря',
    description: 'Строгая линия корпуса от пяток до макушки на всей амплитуде.',
    metrics: ['repetitions', 'weight_kg'],
    unilateralMode: 'none',
  },
];

// Mandatory Real Historical Fixture (2026-11-25)
export const HISTORICAL_WORKOUT_FIXTURE: Workout = {
  id: 'w-2026-11-25-core',
  type: 'strength',
  status: 'completed',
  title: 'Кор и поясница',
  workoutDate: '2026-11-25',
  durationSeconds: null,
  location: 'Зал ОФП',
  perceivedExertion: null,
  notes: 'Плановая сессия на стабилизацию корпуса, таза и поясницы. Итоговое время не засекалось.',
  isSynthetic: false,
  fixtureLabel: 'Реальный исторический пример',
  cardioSegments: [
    {
      id: 'cs-1',
      activityType: 'treadmill',
      activityLabel: 'Беговая дорожка (разминка)',
      durationSeconds: 480,
      averageSpeedKmh: 5.5,
      inclineValue: 5,
      inclineUnit: 'unknown',
    },
  ],
  exercises: [
    {
      id: 'we-step-ups',
      exerciseId: 'step_ups',
      position: 1,
      notes:
        'На третьем подходе снизил высоту платформы до 50 см, поскольку заметил, что отталкиваюсь ногой от пола. На меньшей высоте техника стала лучше.',
      sets: [
        { id: 's-1', setNumber: 1, platformHeightCm: 75, repetitions: 10, side: 'both', isWarmup: false, isCompleted: true },
        { id: 's-2', setNumber: 2, platformHeightCm: 75, repetitions: 10, side: 'both', isWarmup: false, isCompleted: true },
        { id: 's-3', setNumber: 3, platformHeightCm: 50, repetitions: 10, side: 'both', isWarmup: false, isCompleted: true },
      ],
    },
    {
      id: 'we-back-ext',
      exerciseId: 'horizontal_back_ext',
      position: 2,
      sets: [
        { id: 's-4', setNumber: 1, repetitions: 12, weightKg: 10, side: 'not_applicable', isWarmup: false, isCompleted: true },
        { id: 's-5', setNumber: 2, repetitions: 12, weightKg: 10, side: 'not_applicable', isWarmup: false, isCompleted: true },
        { id: 's-6', setNumber: 3, repetitions: 12, weightKg: 10, side: 'not_applicable', isWarmup: false, isCompleted: true },
      ],
    },
    {
      id: 'we-shoulder-taps',
      exerciseId: 'incline_plank_shoulder_taps',
      position: 3,
      sets: [
        { id: 's-7', setNumber: 1, repetitions: 10, side: 'both', isWarmup: false, isCompleted: true },
        { id: 's-8', setNumber: 2, repetitions: 10, side: 'both', isWarmup: false, isCompleted: true },
        { id: 's-9', setNumber: 3, repetitions: 10, side: 'both', isWarmup: false, isCompleted: true },
      ],
    },
    {
      id: 'we-dead-bug',
      exerciseId: 'dead_bug',
      position: 4,
      notes: 'Больше повторений выполнить не получилось. Тяжело спине и прессу.',
      sets: [
        { id: 's-10', setNumber: 1, repetitions: 7, side: 'both', isWarmup: false, isCompleted: true },
        { id: 's-11', setNumber: 2, repetitions: 7, side: 'both', isWarmup: false, isCompleted: true },
        { id: 's-12', setNumber: 3, repetitions: 7, side: 'both', isWarmup: false, isCompleted: true },
      ],
    },
    {
      id: 'we-side-plank',
      exerciseId: 'side_plank',
      position: 5,
      sets: [
        { id: 's-13', setNumber: 1, durationSeconds: 25, side: 'both', isWarmup: false, isCompleted: true },
        { id: 's-14', setNumber: 2, durationSeconds: 25, side: 'both', isWarmup: false, isCompleted: true },
        { id: 's-15', setNumber: 3, durationSeconds: 25, side: 'both', isWarmup: false, isCompleted: true },
      ],
    },
    {
      id: 'we-bird-dog',
      exerciseId: 'bird_dog',
      position: 6,
      sets: [
        { id: 's-16', setNumber: 1, repetitions: 8, side: 'both', isWarmup: false, isCompleted: true },
        { id: 's-17', setNumber: 2, repetitions: 8, side: 'both', isWarmup: false, isCompleted: true },
        { id: 's-18', setNumber: 3, repetitions: 8, side: 'both', isWarmup: false, isCompleted: true },
      ],
    },
  ],
};

// Active draft workout for interactive gym logging demonstration
export const INITIAL_ACTIVE_WORKOUT: Workout = {
  id: 'w-2026-11-28-active',
  type: 'strength',
  status: 'in_progress',
  title: 'Тяга, хват и стабильность',
  workoutDate: TODAY_DATE,
  durationSeconds: 1860,
  location: 'Зал «Северная стена»',
  notes: 'Фокус на чистом включении лопаток перед завтрашним лазанием.',
  isSynthetic: true,
  fixtureLabel: 'Демо-черновик',
  cardioSegments: [],
  exercises: [
    {
      id: 'awe-1',
      exerciseId: 'pull_ups',
      position: 1,
      previousSummary: 'Пред: 3×6 (+5 кг)',
      notes: 'Пауза 1 сек в нижней точке, без рывка.',
      sets: [
        { id: 'as-1', setNumber: 1, repetitions: 6, weightKg: 7.5, side: 'not_applicable', isWarmup: false, isCompleted: true },
        { id: 'as-2', setNumber: 2, repetitions: 6, weightKg: 7.5, side: 'not_applicable', isWarmup: false, isCompleted: true },
        { id: 'as-3', setNumber: 3, repetitions: 5, weightKg: 7.5, side: 'not_applicable', isWarmup: false, isCompleted: false },
      ],
    },
    {
      id: 'awe-2',
      exerciseId: 'step_ups',
      position: 2,
      previousSummary: 'Пред: 2×10 (75 см), 1×10 (50 см)',
      notes: 'Удерживаем 50 см ради чистой работы без толчка задней стопой.',
      sets: [
        { id: 'as-4', setNumber: 1, platformHeightCm: 50, repetitions: 10, side: 'both', isWarmup: false, isCompleted: true },
        { id: 'as-5', setNumber: 2, platformHeightCm: 50, repetitions: 10, side: 'both', isWarmup: false, isCompleted: false },
      ],
    },
    {
      id: 'awe-3',
      exerciseId: 'dead_hang',
      position: 3,
      previousSummary: 'Пред: 3×35 с',
      sets: [
        { id: 'as-6', setNumber: 1, durationSeconds: 40, weightKg: 0, side: 'not_applicable', isWarmup: false, isCompleted: false },
        { id: 'as-7', setNumber: 2, durationSeconds: 40, weightKg: 0, side: 'not_applicable', isWarmup: false, isCompleted: false },
      ],
    },
    {
      id: 'awe-4',
      exerciseId: 'side_plank',
      position: 4,
      previousSummary: 'Пред: 3×25 с / сторона',
      sets: [
        { id: 'as-8', setNumber: 1, durationSeconds: 30, side: 'left', isWarmup: false, isCompleted: false },
        { id: 'as-9', setNumber: 2, durationSeconds: 30, side: 'right', isWarmup: false, isCompleted: false },
      ],
    },
  ],
};

export const CLIMBING_DEMO_WORKOUT: Workout = {
  id: 'w-2026-11-27-climb',
  type: 'climbing',
  status: 'completed',
  title: 'Боулдеринг и работа на трудность',
  workoutDate: '2026-11-27',
  durationSeconds: 6300,
  location: 'Скалодром «Атмосфера»',
  perceivedExertion: 7,
  notes: 'Хорошее трение. Проработал перехват на нависании по активникам, но к концу сессии забились предплечья.',
  isSynthetic: true,
  fixtureLabel: 'Демо-данные',
  cardioSegments: [],
  exercises: [],
  climbingMeta: {
    coachFeedback: 'Тренер отметил: раньше ставить правую ногу на высокий мизер перед динамикой.',
    fearOfHeight: 2,
    fingerFatigue: 3,
    forearmFatigue: 4,
  },
  climbingAttempts: [
    {
      id: 'ca-1',
      routeName: 'Бирюзовый угол',
      routeColor: '#2B9EB3',
      gradingSystem: 'font',
      grade: '6A',
      climbingType: 'bouldering',
      attemptNumber: 1,
      result: 'completed',
      style: 'flash',
      notes: 'Спокойный разминочный пролаз, чёткие пятки.',
    },
    {
      id: 'ca-2',
      routeName: 'Гранитный карниз',
      routeColor: '#F2643B',
      gradingSystem: 'font',
      grade: '6B+',
      climbingType: 'bouldering',
      attemptNumber: 1,
      result: 'incomplete',
      notes: 'Сорвался на выходе из-под карниза — недокрутил таз.',
    },
    {
      id: 'ca-3',
      routeName: 'Гранитный карниз',
      routeColor: '#F2643B',
      gradingSystem: 'font',
      grade: '6B+',
      climbingType: 'bouldering',
      attemptNumber: 2,
      result: 'completed',
      style: 'redpoint',
      notes: 'Смена ног через зацеп слева решила ключ.',
    },
    {
      id: 'ca-4',
      routeName: 'Серый пассив',
      routeColor: '#647D6D',
      gradingSystem: 'font',
      grade: '6C',
      climbingType: 'bouldering',
      attemptNumber: 1,
      result: 'incomplete',
      notes: 'Проект: не хватает выносливости на финишном топе.',
    },
    {
      id: 'ca-5',
      routeName: 'Серый пассив',
      routeColor: '#647D6D',
      gradingSystem: 'font',
      grade: '6C',
      climbingType: 'bouldering',
      attemptNumber: 2,
      result: 'incomplete',
      notes: 'Сделал переход в 4-й перехват, но пальцы уже устали.',
    },
    {
      id: 'ca-6',
      routeName: 'Вертикаль №14',
      routeColor: '#E5B23E',
      gradingSystem: 'french',
      grade: '6a+',
      climbingType: 'top_rope',
      attemptNumber: 1,
      result: 'completed',
      style: 'onsight',
      durationSeconds: 260,
      notes: 'Ровное дыхание на всей высоте, без зависаний.',
    },
  ],
};

export const SYNTHETIC_HISTORY_WORKOUTS: Workout[] = [
  CLIMBING_DEMO_WORKOUT,
  HISTORICAL_WORKOUT_FIXTURE,
  {
    id: 'w-2026-11-23-hike',
    type: 'hiking',
    status: 'completed',
    title: 'Треккинг: Северный гребень',
    workoutDate: '2026-11-23',
    durationSeconds: 8520,
    location: 'Природный парк «Хребет»',
    perceivedExertion: 6,
    notes: 'Сухая тропа до 900 м, выше — плотный наст и ветер.',
    isSynthetic: true,
    fixtureLabel: 'Демо-данные',
    exercises: [],
    cardioSegments: [
      {
        id: 'cs-hike-1',
        activityType: 'hiking',
        activityLabel: 'Треккинг с рюкзаком',
        durationSeconds: 8520,
        distanceMeters: 9400,
        elevationGainMeters: 640,
        backpackWeightKg: 6.5,
        averageHeartRate: 134,
      },
    ],
  },
  {
    id: 'w-2026-11-21-climb',
    type: 'climbing',
    status: 'completed',
    title: 'Нижняя страховка: выносливость',
    workoutDate: '2026-11-21',
    durationSeconds: 5400,
    location: 'Скалодром «Вершина»',
    perceivedExertion: 8,
    isSynthetic: true,
    fixtureLabel: 'Демо-данные',
    exercises: [],
    cardioSegments: [],
    climbingMeta: {
      fearOfHeight: 2,
      fingerFatigue: 4,
      forearmFatigue: 4,
    },
    climbingAttempts: [
      { id: 'c2-1', routeName: 'Кварц', routeColor: '#D9D9D9', gradingSystem: 'french', grade: '6a', climbingType: 'lead', attemptNumber: 1, result: 'completed', style: 'flash' },
      { id: 'c2-2', routeName: 'Линия 7', routeColor: '#F2643B', gradingSystem: 'french', grade: '6b', climbingType: 'lead', attemptNumber: 1, result: 'completed', style: 'redpoint' },
      { id: 'c2-3', routeName: 'Траверс', routeColor: '#647D6D', gradingSystem: 'french', grade: '6b+', climbingType: 'lead', attemptNumber: 1, result: 'incomplete' },
    ],
  },
  {
    id: 'w-2026-11-19-cardio',
    type: 'cardio',
    status: 'completed',
    title: 'Восстановительный велостанок',
    workoutDate: '2026-11-19',
    durationSeconds: 2700,
    location: 'Дома',
    perceivedExertion: 4,
    isSynthetic: true,
    fixtureLabel: 'Демо-данные',
    exercises: [],
    cardioSegments: [
      {
        id: 'cs-cyc-1',
        activityType: 'cycling',
        activityLabel: 'Велотренажёр (Z2)',
        durationSeconds: 2700,
        distanceMeters: 21500,
        averageSpeedKmh: 28.6,
        averageHeartRate: 128,
      },
    ],
  },
];

export const INITIAL_RECOVERY_LOGS: RecoveryLog[] = [
  { date: '2026-11-22', sleepDurationMinutes: 465, sleepQuality: 4, fatigueLevel: 2, muscleSoreness: 2, fingerCondition: 'normal', mood: 4, isSynthetic: true },
  { date: '2026-11-23', sleepDurationMinutes: 430, sleepQuality: 4, fatigueLevel: 3, muscleSoreness: 3, fingerCondition: 'normal', mood: 5, notes: 'После треккинга приятная усталость в икрах.', isSynthetic: true },
  { date: '2026-11-24', sleepDurationMinutes: 480, sleepQuality: 5, fatigueLevel: 2, muscleSoreness: 2, fingerCondition: 'normal', mood: 4, isSynthetic: true },
  { date: '2026-11-25', sleepDurationMinutes: 440, sleepQuality: 4, fatigueLevel: 3, muscleSoreness: 2, fingerCondition: 'normal', mood: 4, isSynthetic: true },
  { date: '2026-11-26', sleepDurationMinutes: 410, sleepQuality: 3, fatigueLevel: 3, muscleSoreness: 3, fingerCondition: 'normal', mood: 3, notes: 'Лёгкая крепатура в пояснице после гиперэкстензий.', isSynthetic: true },
  { date: '2026-11-27', sleepDurationMinutes: 455, sleepQuality: 4, fatigueLevel: 3, muscleSoreness: 2, fingerCondition: 'fatigued', mood: 4, notes: 'Пальцы нагружены после боулдеринга, без боли.', isSynthetic: true },
];

export const INITIAL_BODY_METRICS: BodyMetric[] = [
  { id: 'bm-1', measuredAt: '2026-10-28', weightKg: 74.8, waistCm: 80.5, isSynthetic: true },
  { id: 'bm-2', measuredAt: '2026-11-05', weightKg: 74.4, waistCm: 80.0, isSynthetic: true },
  { id: 'bm-3', measuredAt: '2026-11-12', weightKg: 74.1, waistCm: 79.8, isSynthetic: true },
  { id: 'bm-4', measuredAt: '2026-11-19', weightKg: 73.9, waistCm: 79.5, isSynthetic: true },
  { id: 'bm-5', measuredAt: '2026-11-26', weightKg: 73.7, waistCm: 79.2, notes: 'Утреннее взвешивание натощак', isSynthetic: true },
];

export const WEEKLY_ACTIVITY_DEMO = [
  { day: 'Пн', date: '23.11', label: 'Треккинг', minutes: 142, type: 'hiking' as const },
  { day: 'Вт', date: '24.11', label: 'Отдых', minutes: 0, type: 'rest' as const },
  { day: 'Ср', date: '25.11', label: 'Силовая', minutes: 48, type: 'strength' as const, note: '18 подх. + 8м дорожка' },
  { day: 'Чт', date: '26.11', label: 'Отдых', minutes: 0, type: 'rest' as const },
  { day: 'Пт', date: '27.11', label: 'Скалолаз.', minutes: 105, type: 'climbing' as const },
  { day: 'Сб', date: '28.11', label: 'В процессе', minutes: 31, type: 'active' as const },
  { day: 'Вс', date: '29.11', label: 'План', minutes: 0, type: 'rest' as const },
];

export const STRENGTH_PROGRESS_DEMO = [
  { date: '02.11', pullUpsAddedKg: 2.5, pullUpsReps: 6, stepUpHeightCm: 50, deadHangSec: 30 },
  { date: '09.11', pullUpsAddedKg: 5, pullUpsReps: 5, stepUpHeightCm: 60, deadHangSec: 32 },
  { date: '16.11', pullUpsAddedKg: 5, pullUpsReps: 6, stepUpHeightCm: 75, deadHangSec: 35 },
  { date: '25.11', pullUpsAddedKg: 5, pullUpsReps: 6, stepUpHeightCm: 75, deadHangSec: 35 },
  { date: '28.11', pullUpsAddedKg: 7.5, pullUpsReps: 6, stepUpHeightCm: 50, deadHangSec: 40 },
];

export const CLIMBING_GRADES_DEMO = [
  { grade: '5C', completed: 4, attempts: 4 },
  { grade: '6A', completed: 6, attempts: 7 },
  { grade: '6A+', completed: 5, attempts: 7 },
  { grade: '6B', completed: 3, attempts: 5 },
  { grade: '6B+', completed: 2, attempts: 5 },
  { grade: '6C', completed: 0, attempts: 3 },
];

export function formatDurationRu(seconds?: number | null): string {
  if (seconds == null) return 'Не указано';
  if (seconds < 60) return `${seconds} с`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h} ч ${m} мин` : `${h} ч`;
  }
  return rem > 0 ? `${mins} мин ${rem} с` : `${mins} мин`;
}

export function formatShortDateRu(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  const months = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const idx = Math.max(0, Math.min(11, Number(m) - 1));
  return `${Number(d)} ${months[idx]} ${y}`;
}

export const WORKOUT_TYPE_LABELS: Record<string, string> = {
  strength: 'Силовая',
  climbing: 'Скалолазание',
  cardio: 'Кардио',
  hiking: 'Треккинг',
  recovery: 'Восстановление',
  other: 'Другое',
};

export const CLIMBING_TYPE_LABELS: Record<string, string> = {
  bouldering: 'Боулдеринг',
  auto_belay: 'Автостраховка',
  top_rope: 'Верхняя страховка',
  lead: 'Нижняя страховка',
};

export const GRADING_SYSTEM_LABELS: Record<string, string> = {
  font: 'Fontainebleau',
  french: 'Французская',
  v_scale: 'V-шкала',
  yds: 'YDS',
};

export const SIDE_LABELS: Record<string, string> = {
  left: 'Л',
  right: 'П',
  both: 'Обе / сторона',
  not_applicable: '—',
};
