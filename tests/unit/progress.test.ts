import { describe, expect, it } from 'vitest';
import { matchesAnswer } from '../../src/lib/answers';
import { loadProgress, mergeProgress, readProgress, reviewIds } from '../../src/lib/progress';

describe('проверка ответа', () => {
  it('иначе обрабатывает незначимые пробелы и немецкие буквы', () => {
    expect(matchesAnswer('   Das   Haus ist groß . ', ['Das Haus ist groß.'])).toBe(true);
    expect(matchesAnswer('fu\u0308nf', ['fünf'])).toBe(true);
    expect(matchesAnswer('funf', ['fünf'])).toBe(false);
    expect(matchesAnswer('sie', ['Sie'])).toBe(false);
    expect(matchesAnswer('  ', ['  '])).toBe(false);
  });
});

describe('сохранение прогресса', () => {
  it('проверяет экспорт и отвергает неподдерживаемые данные', () => {
    const progress = loadProgress();
    expect(readProgress(JSON.stringify(progress))).toEqual(progress);
    expect(readProgress('{"version":1}')).toBeUndefined();
    expect(readProgress(JSON.stringify({ ...progress, completedLessons: ['1'] }))).toBeUndefined();
  });

  it('объединяет завершённые уроки и учитывает снятие отметки о повторении', () => {
    const a = loadProgress();
    const b = loadProgress();
    a.completedLessons.push(1);
    b.completedLessons.push(2);
    a.review['1-1-01'] = { value: true, at: 123 };
    b.review['1-1-01'] = { value: false, at: 124 };
    b.review['2-1-02'] = { value: true, at: 122 };
    const combined = mergeProgress(a, b);
    expect(combined.completedLessons).toEqual([1, 2]);
    expect(reviewIds(combined)).toEqual(['2-1-02']);
  });
});
