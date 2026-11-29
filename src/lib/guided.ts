export type Pair = readonly [string, string];

type Prompt = {
  id: string;
  lesson: number;
  prompt: string;
  context?: string;
  contextLang?: 'de' | 'ru';
  explanation: string;
  sourceIds?: readonly string[];
  audio?: string;
};
export type GuidedTask = Prompt & (
  | { kind: 'choice'; options: readonly string[]; correct: number }
  | { kind: 'order'; options: readonly string[]; answers: readonly (readonly string[])[] }
  | { kind: 'pairs'; pairs: readonly Pair[]; options: readonly string[] }
);
export type PracticeSet = { id: string; title: string; tasks: GuidedTask[] };

export function selectionSize(task: GuidedTask) {
  if (task.kind === 'pairs') return task.pairs.length;
  if (task.kind === 'order') return task.answers[0].length;
  return 1;
}

export function restoreSelection(task: GuidedTask, saved: number[]) {
  const valid = saved.every(index => Number.isInteger(index) && index >= 0 && index < task.options.length);
  return valid && saved.length <= selectionSize(task) && new Set(saved).size === saved.length ? [...saved] : [];
}

export function isCorrect(task: GuidedTask, selection: number[]): boolean {
  if (selection.length !== selectionSize(task)) return false;
  if (task.kind === 'choice') return selection[0] === task.correct;
  if (task.kind === 'pairs') return task.pairs.every((pair, index) => pair[1] === task.options[selection[index]]);
  return task.answers.some(answer => answer.every((word, index) => word === task.options[selection[index]]));
}

export function solution(task: GuidedTask) {
  if (task.kind === 'choice') return task.options[task.correct];
  if (task.kind === 'order') return task.answers[0].join(' ');
  return task.pairs.map(([left, right]) => left + ' — ' + right).join('\n');
}
