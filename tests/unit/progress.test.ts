import { describe, expect, it } from 'vitest';
import { matchesAnswer } from '../../src/lib/answers';
import { loadProgress, mergeProgress, readProgress, reviewIds, setTestDraft, skillWork, testDraft, updateSkill } from '../../src/lib/progress';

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

  it('сохраняет существующую попытку белого теста и отдельные данные новых разделов', () => {
    const old = loadProgress();
    old.test = { at: 5, value: { answers: { 'white-1-01': 'Das ist ein Buch.' }, submitted: true } };
    const backup = readProgress(JSON.stringify(old))!;
    setTestDraft(backup, 'yellow', { answers: { 'yellow-1-01': 'Das ist keine Katze.' }, submitted: false });
    updateSkill(backup, 'final-c1', { text: { 'writing-answer': 'Ein Vorschlag.' }, checks: { writing: true } });
    const restored = readProgress(JSON.stringify(backup))!;
    expect(testDraft(restored, 'white')).toEqual(old.test);
    expect(testDraft(restored, 'yellow').value.answers['yellow-1-01']).toBe('Das ist keine Katze.');
    expect(testDraft(restored, 'green').value.answers).toEqual({});
    expect(skillWork(restored, 'final-c1').checks.writing).toBe(true);
  });
});
