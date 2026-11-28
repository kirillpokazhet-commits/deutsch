import { z } from 'astro:content';
import records from '../data/exercises.json';
import expanded from '../data/expanded-exercises.json';
import { audioTitles } from '../data/audio';
import { coursePath } from './paths';
import { blocks, lessonCount } from './blocks';

const taskSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().min(1),
  mode: z.enum(['exact', 'translate', 'rewrite', 'spoken']),
  answers: z.array(z.string().min(1)).min(1),
});
const groupSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  items: z.array(taskSchema).min(1),
});
const courseSchema = z.record(z.string(), z.array(groupSchema).min(1));
export const exercises = courseSchema.parse({ ...records, ...expanded });
export type Task = z.infer<typeof taskSchema>;
export type Group = z.infer<typeof groupSchema>;

const trackRanges = [[1, 4], [5, 9], [10, 20], [21, 26], [27, 35]];
export function getAudio(lesson: number) {
  const range = trackRanges[lesson - 1];
  if (!range) return [];
  return audioTitles.slice(range[0] - 1, range[1]).map((title, index) => {
    const id = String(range[0] + index).padStart(2, '0');
    return { id, title, url: coursePath('media/audio/' + id + '.mp3') };
  });
}

const routeIds = [
  ...Array.from({ length: lessonCount }, (_, index) => String(index + 1)),
  ...blocks.map(block => block.test),
];
const ids = new Set<string>();
for (const routeId of routeIds) {
  const groups = exercises[routeId];
  if (!groups) throw new Error('У маршрута нет упражнений: ' + routeId);
  for (const { id, items } of groups) {
    if (ids.has(id)) throw new Error('Повторяющийся идентификатор: ' + id);
    ids.add(id);
    for (const item of items) {
      if (ids.has(item.id)) throw new Error('Повторяющийся идентификатор: ' + item.id);
      ids.add(item.id);
    }
  }
}
