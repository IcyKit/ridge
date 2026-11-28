import type { Schema } from '@/shared/api/client';

export const WORKOUT_TYPE_LABELS: Record<Schema['Workout']['type'], string> = {
  strength: 'Силовая',
  climbing: 'Скалолазание',
  cardio: 'Кардио',
  hiking: 'Треккинг',
  recovery: 'Восстановление',
  other: 'Другое',
};

export const WORKOUT_STATUS_LABELS: Record<Schema['Workout']['status'], string> = {
  draft: 'Черновик',
  in_progress: 'В процессе',
  completed: 'Завершена',
};

export const CLIMBING_TYPE_LABELS: Record<Schema['ClimbingAttempt']['climbingType'], string> = {
  bouldering: 'Боулдеринг',
  auto_belay: 'Автостраховка',
  top_rope: 'Верхняя страховка',
  lead: 'Нижняя страховка',
};

export const GRADING_SYSTEM_LABELS: Record<NonNullable<Schema['ClimbingAttempt']['gradingSystem']>, string> = {
  fontainebleau: 'Fontainebleau',
  french: 'Французская',
  v_scale: 'V-шкала',
  yds: 'YDS',
};

export const ASCENT_STYLE_LABELS: Record<NonNullable<Schema['ClimbingAttempt']['style']>, string> = {
  onsight: 'Онсайт',
  flash: 'Флеш',
  redpoint: 'Редпоинт',
  other: 'Другой',
};

export const CARDIO_TYPE_LABELS: Record<Schema['CardioSegment']['activityType'], string> = {
  treadmill_walk: 'Беговая дорожка (ходьба)',
  running: 'Бег',
  cycling: 'Велосипед',
  hiking: 'Треккинг / Поход',
  swimming: 'Плавание',
  kayaking: 'Каякинг',
  other: 'Другое кардио',
};

export const INCLINE_UNIT_LABELS: Record<NonNullable<Schema['CardioSegment']['inclineUnit']>, string> = {
  percent: '%',
  degrees: '°',
  unknown: 'ед. не указана',
};

export const SIDE_LABELS: Record<Schema['ExerciseSet']['side'], string> = {
  both: 'Обе / стор.',
  left: 'Левая',
  right: 'Правая',
  not_applicable: '—',
};

export const FINGER_CONDITION_LABELS: Record<NonNullable<Schema['Recovery']['fingerCondition']>, string> = {
  normal: 'Норма',
  fatigued: 'Усталость',
  pain: 'Боль / дискомфорт',
};

export const METRIC_LABELS: Record<Schema['MeasurementConfig']['allowed'][number], string> = {
  repetitions: 'Повторения',
  weightKg: 'Доп. вес (кг)',
  durationSeconds: 'Длительность (с)',
  platformHeightCm: 'Высота тумбы (см)',
  distanceMeters: 'Дистанция (м)',
  side: 'Сторона (Л/П)',
  rpe: 'RPE',
  restSeconds: 'Отдых (с)',
};
