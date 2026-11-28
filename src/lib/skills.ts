import records from '../data/skills.json';
import type { SkillWork } from './progress';

export const skills = records;
export const skillSections = [
  { id: 'reading', label: 'Чтение', lang: 'Lesen' },
  { id: 'listening', label: 'Аудирование', lang: 'Hören' },
  { id: 'writing', label: 'Письмо', lang: 'Schreiben' },
  { id: 'speaking', label: 'Говорение', lang: 'Sprechen' },
] as const;
export const skillDone = (work: SkillWork) => skillSections.every(section => work.checks[section.id]);
