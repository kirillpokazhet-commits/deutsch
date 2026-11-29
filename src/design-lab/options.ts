import { coursePath, lessonUrl } from '../lib/paths';

export const themes = {
  modernism: 'Swiss Modernism',
  saas: 'Alpine SaaS',
  editorial: 'Alpine Editorial',
  precision: 'Swiss Precision',
} as const;

export const screens = {
  today: { label: 'Сегодня', url: coursePath() },
  course: { label: 'Учебный путь', url: coursePath('course/') },
  theory: { label: 'Теория урока', url: lessonUrl(1) },
  exercise: { label: 'Упражнение', url: lessonUrl(1) + '#guided' },
  reference: { label: 'Справочник', url: coursePath('reference/') },
} as const;

export const widths = { desktop: 1440, laptop: 1280, tablet: 768, mobile: 390 } as const;
export type Theme = keyof typeof themes;
