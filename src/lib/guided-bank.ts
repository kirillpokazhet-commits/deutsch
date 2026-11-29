import { exercises, type Task } from './course';
import { lessonCount } from './blocks';
import { focusedTasks, pilotSets } from '../data/guided-pilot';
import type { GuidedTask, PracticeSet } from './guided';

function hash(value: string) {
  let result = 2166136261;
  for (const char of value) result = Math.imul(result ^ char.charCodeAt(0), 16777619);
  result = Math.imul(result ^ (result >>> 16), 0x85ebca6b);
  return (result ^ (result >>> 13)) >>> 0;
}

function arrange<T>(values: T[], seed: string): T[] {
  return values.map((value, index) => ({ value, position: hash(seed + ':' + index) }))
    .sort((a, b) => a.position - b.position).map(({ value }) => value);
}

function keys(values: string[]) {
  return values.map(value => value.normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase());
}

function conflict(a: Task, b: Task) {
  const aKeys = keys(a.answers);
  return keys([a.prompt])[0] === keys([b.prompt])[0] || keys(b.answers).some(key => aKeys.includes(key));
}

function contextFor(lesson: number, source: Task[]) {
  return { id: 'guided-source-' + source[0].id, lesson, sourceIds: source.map(task => task.id) };
}

function fromSource(lesson: number): PracticeSet[] {
  const groups = exercises[String(lesson)];
  const items = groups.flatMap(group => group.items).filter(task =>
    task.mode !== 'spoken' && !task.prompt.includes('\n') && task.prompt.length <= 190 &&
    !task.answers[0].includes('\n') && task.answers[0].length <= 210);
  const unused = new Set(items);
  const sourceGroup = new Map(groups.flatMap(group => group.items.map(task => [task.id, group] as const)));
  const instruction = (task: Task) => sourceGroup.get(task.id)!.title
    .replace(/^Задание\s+\d+\s*[·:]\s*/i, '').trim().slice(0, 160);
  const result: GuidedTask[] = [...(focusedTasks[lesson] ?? [])];

  for (const group of groups) {
    const pool = group.items.filter(task => unused.has(task));
    let pairSets = 0;
    for (const task of pool) {
      if (pairSets >= 3 || !unused.has(task) || task.answers[0].length > 70 || task.prompt.length > 85) continue;
      const entries = [task];
      for (const candidate of pool) {
        if (entries.length === 3) break;
        if (unused.has(candidate) && candidate.answers[0].length <= 70 && candidate.prompt.length <= 85 &&
          entries.every(entry => !conflict(entry, candidate))) entries.push(candidate);
      }
      if (entries.length !== 3) continue;
      result.push({
        ...contextFor(lesson, entries), kind: 'pairs',
        prompt: entries.every(entry => entry.mode === 'rewrite') ?
          'Соедините исходные фразы с изменёнными. ' + instruction(task) :
          'Соедините фразы из урока с образцами на немецком.',
        pairs: entries.map(entry => [entry.prompt, entry.answers[0]]),
        options: arrange(entries.map(entry => entry.answers[0]), task.id),
        explanation: 'Сверьте значение и форму каждой фразы с примерами в уроке.',
      });
      entries.forEach(entry => unused.delete(entry));
      pairSets++;
    }
  }

  let slot = 0;
  for (const task of unused) {
    const first = task.answers[0].trim().split(/\s+/);
    const contextLang = /[А-Яа-яЁё]/.test(task.prompt) ? 'ru' : 'de';
    const hint = task.mode === 'rewrite' ? ' ' + instruction(task) : '';
    if (first.length >= 3 && first.length <= 9 && slot % 3 !== 0 && task.mode !== 'exact') {
      const sorted = [...first].sort().join(' ');
      const answers = task.answers.map(answer => answer.trim().split(/\s+/))
        .filter(answer => [...answer].sort().join(' ') === sorted);
      const options = arrange(first, task.id);
      if (options.join(' ') === first.join(' ')) options.push(options.shift()!);
      result.push({
        ...contextFor(lesson, [task]), kind: 'order', prompt: 'Соберите фразу из слов.' + hint,
        context: task.prompt, contextLang, options, answers,
        explanation: 'Это порядок слов в образце из курса. Сверьте его с правилом урока.',
      });
    } else {
      const distractors: Task[] = [];
      const siblings = sourceGroup.get(task.id)!.items.filter(item => items.includes(item));
      for (const candidate of [...arrange(siblings, task.id), ...arrange(items, task.id)]) {
        if (distractors.length === 2) break;
        if (!conflict(task, candidate) && distractors.every(other => !conflict(other, candidate))) distractors.push(candidate);
      }
      if (distractors.length < 2) continue;
      const options = arrange([task, ...distractors].map(item => item.answers[0]), task.id);
      result.push({
        ...contextFor(lesson, [task]), kind: 'choice', prompt: 'Выберите соответствующий образец из урока.' + hint,
        context: task.prompt, contextLang, options, correct: options.indexOf(task.answers[0]),
        explanation: 'Сравните образец с условием. Правило и другие примеры доступны в уроке.',
      });
    }
    slot++;
  }

  // Draw from each format before assigning the individual sets.
  const queues = (['choice', 'pairs', 'order'] as const)
    .map(kind => arrange(result.filter(task => task.kind === kind), String(lesson) + kind));
  const varied: GuidedTask[] = [];
  while (queues.some(queue => queue.length)) {
    for (const queue of queues) {
      const task = queue.shift();
      if (task) varied.push(task);
    }
  }
  return [
    { id: 'main', title: 'Основная практика', tasks: varied.slice(0, 10) },
    { id: 'more-1', title: 'Ещё примеры по теме', tasks: varied.slice(10, 18) },
    { id: 'more-2', title: 'Закрепление', tasks: varied.slice(18, 26) },
  ].filter(set => set.tasks.length);
}

const bank = Object.fromEntries(Array.from({ length: lessonCount }, (_, index) => {
  const lesson = index + 1;
  return [lesson, pilotSets[lesson] ?? fromSource(lesson)];
})) as Record<number, PracticeSet[]>;

export function guidedSets(lesson: number): PracticeSet[] {
  return bank[lesson] ?? [];
}

export const guidedBank = Object.values(bank).flatMap(sets => sets.flatMap(set => set.tasks));
