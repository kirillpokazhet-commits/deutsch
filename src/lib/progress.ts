export type Mark = 'accepted' | 'review' | 'compare';
export type Location = { route: string; task?: string };
type Timed<T> = { value: T; at: number };
export type Attempt = { answer: string; mark: Mark; method?: 'auto' | 'self' };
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
  study?: StudyWork;
};

export type SkillWork = { text: Record<string, string>; checks: Record<string, boolean> };

export type ReviewSchedule = { due: number; stage: number };
export type GuidedResponse = { selection: number[]; checked: boolean };
type StudyWork = {
  version: 1;
  drafts: Record<string, Timed<string>>;
  responses: Record<string, Timed<GuidedResponse>>;
  skillSteps: Record<string, Timed<string>>;
  schedule?: Record<string, Timed<ReviewSchedule>>;
};

const key = 'deutschkurs.progress.v1';
const studyKey = 'deutschkurs.study.v1';
let unsavedStudy: StudyWork | undefined;

export function studyWork(progress: Progress): StudyWork {
  return progress.study ??= { version: 1, drafts: {}, responses: {}, skillSteps: {} };
}
const empty = (): Progress => ({
  version: 1, updatedAt: 0, completedLessons: [],
  cursors: {}, attempts: {}, review: {}, test: { at: 0, value: { answers: {}, submitted: false } },
});
export { empty as createEmptyProgress };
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
  return object(value) && word(value.answer) && mark(value.mark) &&
    (value.method === undefined || value.method === 'auto' || value.method === 'self');
}

function validDraft(value: unknown): value is Draft {
  return object(value) && flag(value.submitted) && record(value.answers, word);
}

function validSkill(value: unknown): value is SkillWork {
  return object(value) && record(value.text, word) && record(value.checks, flag);
}

function validResponse(value: unknown): value is GuidedResponse {
  return object(value) && flag(value.checked) && Array.isArray(value.selection) &&
    value.selection.length <= 24 && value.selection.every(index => Number.isInteger(index) && index >= 0 && index < 32);
}

function validSchedule(value: unknown): value is ReviewSchedule {
  return object(value) && time(value.due) && typeof value.stage === 'number' &&
    Number.isInteger(value.stage) && value.stage >= 0 && value.stage <= 4;
}

function validStudy(value: unknown): value is StudyWork {
  return object(value) && value.version === 1 && record(value.drafts, timed(word)) &&
    record(value.responses, timed(validResponse)) && record(value.skillSteps, timed(word)) &&
    (value.schedule === undefined || record(value.schedule, timed(validSchedule)));
}

function readStudy(raw: string): StudyWork | undefined {
  try {
    const value: unknown = JSON.parse(raw);
    return validStudy(value) ? value : undefined;
  } catch {
    return undefined;
  }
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
    if (p.study !== undefined && !validStudy(p.study)) return;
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
    const base = readProgress(localStorage.getItem(key) ?? '') ?? empty();
    const savedStudy = readStudy(localStorage.getItem(studyKey) ?? '');
    const study = mergeStudy(mergeStudy(base.study, savedStudy), unsavedStudy);
    return study ? { ...base, study } : base;
  } catch {
    return empty();
  }
}

export function saveProgress(progress: Progress): boolean {
  progress.updatedAt = Date.now();
  try {
    const previous = readProgress(localStorage.getItem(key) ?? '') ?? empty();
    const combined = mergeProgress(progress, previous);
    const { study, ...base } = combined;
    localStorage.setItem(key, JSON.stringify(base));
    unsaved = undefined;
    if (study) {
      try {
        const existing = readStudy(localStorage.getItem(studyKey) ?? '');
        localStorage.setItem(studyKey, JSON.stringify(mergeStudy(study, existing)));
        unsavedStudy = undefined;
      } catch {
        unsavedStudy = study;
        return false;
      }
    }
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

function mergeStudy(a?: StudyWork, b?: StudyWork): StudyWork | undefined {
  if (!a || !b) return a ?? b;
  return {
    version: 1,
    drafts: merge(a.drafts, b.drafts),
    responses: merge(a.responses, b.responses),
    skillSteps: merge(a.skillSteps, b.skillSteps),
    schedule: a.schedule || b.schedule ? merge(a.schedule ?? {}, b.schedule ?? {}) : undefined,
  };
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
    study: mergeStudy(a.study, b.study),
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

const reviewIntervals = [1, 3, 7, 14];
const day = 86_400_000;

export function updateGuidedReview(progress: Progress, id: string, correct: boolean, at = Date.now(), inReview = false) {
  const work = studyWork(progress);
  const existing = work.schedule?.[id]?.value;
  const pointed = progress.review[id]?.value === true;
  progress.review[id] = { at, value: !correct };
  if (!correct || pointed || (inReview && !existing) || (existing && existing.due <= at)) {
    const stage = correct ? Math.min(existing?.stage ?? 0, reviewIntervals.length - 1) : 0;
    const due = correct ? at + reviewIntervals[stage] * day : at;
    (work.schedule ??= {})[id] = { at, value: { stage: correct ? stage + 1 : 0, due } };
  }
}

export function dueReviewIds(progress: Progress, now = Date.now()) {
  const due = Object.entries(progress.study?.schedule ?? {})
    .filter(([, entry]) => entry.value.due <= now)
    .map(([id]) => id);
  return [...new Set([...reviewIds(progress), ...due])];
}

export function reviewIds(progress: Progress) {
  return Object.entries(progress.review).filter(([, entry]) => entry.value).map(([id]) => id);
}
