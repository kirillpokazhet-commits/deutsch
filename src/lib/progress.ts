export type Mark = 'accepted' | 'review' | 'compare';
export type Location = { route: string; task?: string };
type Timed<T> = { value: T; at: number };
export type Attempt = { answer: string; mark: Mark };
export type Draft = { answers: Record<string, string>; submitted: boolean };

export type Progress = {
  version: 1;
  updatedAt: number;
  completedLessons: number[];
  lastLocation?: Location;
  cursors: Record<string, Timed<string>>;
  attempts: Record<string, Timed<Attempt>>;
  review: Record<string, Timed<boolean>>;
  test: Timed<Draft>;
  tests?: Record<string, Timed<Draft>>;
  skills?: Record<string, Timed<SkillWork>>;
};

export type SkillWork = { text: Record<string, string>; checks: Record<string, boolean> };

const key = 'deutschkurs.progress.v1';
const empty = (): Progress => ({
  version: 1, updatedAt: 0, completedLessons: [],
  cursors: {}, attempts: {}, review: {}, test: { at: 0, value: { answers: {}, submitted: false } },
});
let unsaved: Progress | undefined;

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const word = (value: unknown): value is string => typeof value === 'string';
const flag = (value: unknown): value is boolean => typeof value === 'boolean';
const time = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const identifier = (value: string) => /^[a-z0-9-]+$/.test(value);
const mark = (value: unknown): value is Mark => value === 'accepted' || value === 'review' || value === 'compare';

function record<T>(value: unknown, valid: (item: unknown) => item is T): value is Record<string, T> {
  return object(value) && Object.entries(value).every(([id, item]) => identifier(id) && valid(item));
}

function timed<T>(valid: (item: unknown) => item is T) {
  return (value: unknown): value is Timed<T> => object(value) && time(value.at) && valid(value.value);
}

function validAttempt(value: unknown): value is Attempt {
  return object(value) && word(value.answer) && mark(value.mark);
}

function validDraft(value: unknown): value is Draft {
  return object(value) && flag(value.submitted) && record(value.answers, word);
}

function validSkill(value: unknown): value is SkillWork {
  return object(value) && record(value.text, word) && record(value.checks, flag);
}

export function readProgress(raw: string): Progress | undefined {
  try {
    const p: unknown = JSON.parse(raw);
    if (!object(p) || p.version !== 1 || !time(p.updatedAt) || !Array.isArray(p.completedLessons)) return;
    if (!p.completedLessons.every(n => Number.isInteger(n) && n > 0)) return;
    if (!record(p.cursors, timed(word)) || !record(p.attempts, timed(validAttempt)) || !record(p.review, timed(flag))) return;
    if (!timed(validDraft)(p.test)) return;
    if (p.tests !== undefined && !record(p.tests, timed(validDraft))) return;
    if (p.skills !== undefined && !record(p.skills, timed(validSkill))) return;
    const location = p.lastLocation;
    if (location !== undefined && (!object(location) || !word(location.route) || !identifier(location.route) ||
      (location.task !== undefined && (!word(location.task) || !identifier(location.task))))) return;
    return p as Progress;
  } catch {
    return;
  }
}

export function loadProgress(): Progress {
  if (unsaved) return unsaved;
  try {
    return readProgress(localStorage.getItem(key) ?? '') ?? empty();
  } catch {
    return empty();
  }
}

export function saveProgress(progress: Progress): boolean {
  progress.updatedAt = Date.now();
  try {
    localStorage.setItem(key, JSON.stringify(progress));
    unsaved = undefined;
    return true;
  } catch {
    unsaved = progress;
    return false;
  }
}

function merge<T>(a: Record<string, Timed<T>>, b: Record<string, Timed<T>>) {
  const result = { ...a };
  for (const [id, value] of Object.entries(b)) {
    if (!Object.hasOwn(result, id) || result[id].at < value.at) result[id] = value;
  }
  return result;
}

export function mergeProgress(a: Progress, b: Progress): Progress {
  const latest = a.updatedAt >= b.updatedAt ? a : b;
  return {
    version: 1,
    updatedAt: latest.updatedAt,
    lastLocation: latest.lastLocation,
    completedLessons: [...new Set([...a.completedLessons, ...b.completedLessons])],
    cursors: merge(a.cursors, b.cursors),
    attempts: merge(a.attempts, b.attempts),
    review: merge(a.review, b.review),
    test: a.test.at >= b.test.at ? a.test : b.test,
    tests: a.tests || b.tests ? merge(a.tests ?? {}, b.tests ?? {}) : undefined,
    skills: a.skills || b.skills ? merge(a.skills ?? {}, b.skills ?? {}) : undefined,
  };
}

export function testDraft(progress: Progress, route: string): Timed<Draft> {
  return route === 'white' ? progress.test : progress.tests?.[route] ?? {
    at: 0, value: { answers: {}, submitted: false },
  };
}

export function setTestDraft(progress: Progress, route: string, draft: Draft) {
  const record = { at: Date.now(), value: draft };
  if (route === 'white') progress.test = record;
  else (progress.tests ??= {})[route] = record;
}

export function skillWork(progress: Progress, id: string): SkillWork {
  return progress.skills?.[id]?.value ?? { text: {}, checks: {} };
}

export function updateSkill(progress: Progress, id: string, work: SkillWork) {
  (progress.skills ??= {})[id] = { at: Date.now(), value: work };
}

export function lessonState(progress: Progress, number: number) {
  if (progress.completedLessons.includes(number)) return 'done';
  return progress.cursors[String(number)] ? 'started' : 'new';
}

export function reviewIds(progress: Progress) {
  return Object.entries(progress.review).filter(([, entry]) => entry.value).map(([id]) => id);
}
