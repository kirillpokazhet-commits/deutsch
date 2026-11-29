import { describe, expect, it } from 'vitest';
import { isCorrect, restoreSelection, selectionSize, type GuidedTask } from '../../src/lib/guided';
import { pilotSets } from '../../src/data/guided-pilot';
import { dueReviewIds, loadProgress, mergeProgress, readProgress, studyWork, updateGuidedReview } from '../../src/lib/progress';

describe('практика без печати', () => {
  it('у каждого пробного задания есть корректный вариант в наборе и устойчивый номер', () => {
    const tasks = Object.values(pilotSets).flatMap(sets => sets.flatMap(set => set.tasks));
    expect(new Set(tasks.map(task => task.id)).size).toBe(48);
    for (const task of tasks) {
      const expected = task.kind === 'choice' ? [task.options[task.correct]] :
        task.kind === 'pairs' ? task.pairs.map(([, right]) => right) : task.answers[0];
      const used = new Set<number>();
      const selection = expected.map(word => {
        const index = task.options.findIndex((option, i) => option === word && !used.has(i));
        used.add(index);
        return index;
      });
      expect(restoreSelection(task, selection), task.id).toEqual(selection);
      expect(isCorrect(task, selection), task.id).toBe(true);
      expect(selectionSize(task), task.id).toBe(selection.length);
    }
  });

  it('принимает размеченные варианты и отвергает повреждённый черновик', () => {
    const task: GuidedTask = {
      id: 'guided-test', kind: 'order', lesson: 1, prompt: '', explanation: '',
      options: ['Ich', 'lese', 'heute', 'Bücher.'],
      answers: [['Ich', 'lese', 'heute', 'Bücher.'], ['Ich', 'lese', 'Bücher.', 'heute']],
    };
    expect(isCorrect(task, [0, 1, 2, 3])).toBe(true);
    expect(isCorrect(task, [0, 1, 3, 2])).toBe(true);
    expect(isCorrect(task, [0, 2, 1, 3])).toBe(false);
    expect(restoreSelection(task, [0, 0])).toEqual([]);
    expect(restoreSelection(task, [0, 2])).toEqual([0, 2]);
  });

  it('переносит старый прогресс и сохраняет последнее состояние ответа отдельно от отметки', () => {
    const old = loadProgress();
    old.completedLessons.push(1);
    const a = loadProgress();
    const b = loadProgress();
    studyWork(a).responses['guided-9-buy-table'] = { at: 5, value: { selection: [2], checked: true } };
    studyWork(b).responses['guided-9-buy-table'] = { at: 7, value: { selection: [1], checked: false } };
    const restored = readProgress(JSON.stringify(mergeProgress(mergeProgress(old, a), b)))!;
    expect(restored.completedLessons).toEqual([1]);
    expect(restored.study?.responses['guided-9-buy-table'].value).toEqual({ selection: [1], checked: false });
  });

  it('предлагает ошибку сразу, а после правильного ответа возвращает её через день и затем через три', () => {
    const progress = loadProgress();
    const id = 'guided-9-buy-table';
    const oneDay = 86_400_000;
    updateGuidedReview(progress, id, false, 100);
    expect(dueReviewIds(progress, 100)).toEqual([id]);
    updateGuidedReview(progress, id, true, 200);
    expect(dueReviewIds(progress, 201)).toEqual([]);
    expect(dueReviewIds(progress, 200 + oneDay)).toEqual([id]);
    updateGuidedReview(progress, id, true, 200 + oneDay);
    expect(dueReviewIds(progress, 200 + oneDay * 4 - 1)).toEqual([]);
    expect(dueReviewIds(progress, 200 + oneDay * 4)).toEqual([id]);
  });
});
