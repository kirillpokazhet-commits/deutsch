import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const exercises = JSON.parse(readFileSync(new URL('../../src/data/exercises.json', import.meta.url), 'utf8')) as
  typeof import('../../src/data/exercises.json');

test('маршрут, исправление ошибки и восстановление позиции', async ({ page, request }, testInfo) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Сегодня', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Выбрать тему' }).click();
  await expect(page.locator('[data-course-lesson]')).toHaveCount(50);
  await page.goto('./');
  await page.screenshot({ path: 'test-results/course-' + testInfo.project.name + '.png' });
  await page.getByRole('link', { name: 'Начать урок 1' }).click();
  await expect(page.getByRole('heading', { name: 'Числительные.' })).toBeVisible();
  await expect(page.locator('audio')).toHaveCount(4);
  const mp3 = await request.get('./media/audio/02.mp3', { headers: { Range: 'bytes=0-4095' } });
  expect([200, 206]).toContain(mp3.status());
  expect(mp3.headers()['content-type']).toMatch(/audio/);
  const pdf = page.getByRole('link', { name: 'Исходный PDF', exact: false });
  expect((await request.get((await pdf.getAttribute('href'))!)).headers()['content-type']).toMatch(/pdf/);
  await page.evaluate(async () => {
    const first = document.querySelector('audio')!;
    first.muted = true;
    await first.play();
    first.pause();
  });
  await page.locator('#written-bank summary').click();
  await page.locator('[data-answer]').fill('zwei');
  await page.locator('#exercises').getByRole('button', { name: 'Проверить', exact: true }).click();
  await expect(page.locator('[data-feedback-label]')).toContainText('Есть отличие');
  await page.locator('#exercises').screenshot({ path: 'test-results/trainer-' + testInfo.project.name + '.png' });
  await page.goto('./review/');
  await page.locator('#written-review summary').click();
  await expect(page.locator('[data-total]')).toHaveText('В очереди: 1');
  await page.locator('[data-answer]').fill('eins');
  await page.locator('#exercises').getByRole('button', { name: 'Проверить', exact: true }).click();
  await expect(page.getByText('Очередь пуста.', { exact: false })).toBeVisible();
  await page.goto('./lessons/1/#exercises');
  await page.getByRole('button', { name: 'Следующее задание' }).click();
  await page.reload();
  await expect(page.locator('[data-prompt]')).toHaveText('2');
  await page.getByRole('button', { name: 'Отметить урок пройденным' }).click();
  await page.goto('./');
  await expect(page.locator('#completed-count')).toHaveText('1');
  await expect(page.getByRole('link', { name: 'Начать урок 2' })).toBeVisible();
  await page.getByRole('link', { name: 'Начать урок 2' }).click();
  await expect(page.getByRole('heading', { name: 'Местоимения и произношение.' })).toBeVisible();
});

test('восемь уроков, черновик белого теста и полный разбор', async ({ page }) => {
  for (let n = 1; n <= 8; n++) {
    await page.goto('./lessons/' + n + '/');
    await expect(page.getByRole('heading', { name: 'Речевая задача' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    await page.getByRole('button', { name: 'Отметить урок пройденным' }).click();
  }
  await page.goto('./');
  await expect(page.locator('#completed-count')).toHaveText('8');
  await page.getByRole('link', { name: 'Открыть белый тест' }).click();

  const items = exercises.white.flatMap(group => group.items);
  expect(items).toHaveLength(60);
  const answer = page.locator('[data-answer]');
  await answer.fill(items[0].answers[0]);
  await page.reload();
  await expect(answer).toHaveValue(items[0].answers[0]);
  await expect(page.locator('[data-feedback]')).toBeHidden();
  for (let i = 1; i < items.length; i++) {
    await page.getByRole('button', { name: 'Следующее задание' }).click();
    await answer.fill(items[i].answers[0]);
  }
  await page.getByRole('button', { name: 'Завершить попытку' }).click();
  await expect(page.locator('[data-test-status]')).toContainText('Совпали с ключом: 60');
  await expect(page.locator('[data-solutions]')).toContainText(items[0].answers[0]);
  await page.reload();
  await expect(page.locator('[data-feedback]')).toBeVisible();
  await expect(answer).toHaveJSProperty('readOnly', true);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test('немецкие символы и перенос прогресса', async ({ page, browser, baseURL }) => {
  await page.goto('./lessons/1/#exercises');
  await page.locator('[data-answer]').fill('f');
  await page.getByRole('button', { name: 'Вставить ü', exact: true }).click();
  await expect(page.locator('[data-answer]')).toHaveValue('fü');
  await page.getByRole('button', { name: 'Отметить урок пройденным' }).click();
  await page.goto('./progress/');
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Скачать прогресс' }).click();
  const download = await pending;

  const context = await browser.newContext({ baseURL });
  try {
    const target = await context.newPage();
    await target.goto('./progress/');
    await target.locator('#import-progress').setInputFiles(await download.path());
    await expect(target.locator('#transfer-status')).toContainText('Прогресс загружен');
    await target.goto('./');
    await expect(target.locator('#completed-count')).toHaveText('1');
  } finally {
    await context.close();
  }
});

test('границы пяти блоков, независимые контрольные и практика C1', async ({ page, request }) => {
  const boundaries = [
    [8, 'Белый тест.'], [18, 'Жёлтый тест.'], [25, 'Оранжевый тест.'],
    [35, 'Зелёный тест.'], [50, 'Чёрный тест.'],
  ] as const;
  for (const [lesson, title] of boundaries) {
    await page.goto('./lessons/' + lesson + '/');
    await page.getByRole('link', { name: /К белому тесту|К контрольной/ }).click();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
  }
  const answer = page.locator('[data-answer]');
  await answer.fill('schwarzer Entwurf');
  await page.goto('./test/yellow/');
  await expect(answer).toHaveValue('');
  await answer.fill('gelber Entwurf');
  await page.goto('./test/black/');
  await expect(answer).toHaveValue('schwarzer Entwurf');
  await page.goto('./test/yellow/');
  await expect(answer).toHaveValue('gelber Entwurf');

  await page.goto('./skills/final-c1/#listening');
  await expect(page.getByRole('heading', { name: 'Итоговая практика C1.' })).toBeVisible();
  const audioSource = await page.locator('#listening audio').getAttribute('src');
  const audioFile = await request.get(audioSource!, { headers: { Range: 'bytes=0-127' } });
  expect([200, 206]).toContain(audioFile.status());
  expect(audioFile.headers()['content-type']).toMatch(/audio/);
  await page.evaluate(async () => {
    const player = document.querySelector<HTMLAudioElement>('#listening audio')!;
    player.muted = true;
    await player.play();
    player.pause();
  });
  await page.getByRole('link', { name: 'Письмо', exact: true }).click();
  await page.locator('#writing-answer').fill('Die Stadt sollte den Zugang zum Angebot verbessern.');
  await page.getByRole('checkbox', { name: 'Текст написан и проверен по критериям' }).check();
  await page.reload();
  await expect(page.locator('#writing-answer')).toHaveValue('Die Stadt sollte den Zugang zum Angebot verbessern.');
  await page.getByRole('link', { name: 'Итог', exact: true }).click();
  await expect(page.locator('[data-skill-count]')).toHaveText('1 / 4');
  await page.getByRole('link', { name: 'Все модули навыков' }).click();
  await expect(page.getByRole('link', { name: /Итоговая практика C1.*1 \/ 4 навыков/ })).toBeVisible();
});

test('практика без печати, сохранение и повторение', async ({ page }) => {
  await page.goto('./lessons/9/');
  await page.getByRole('link', { name: 'К практике', exact: true }).click();
  const panel = page.locator('#guided');
  await expect(panel.locator('textarea')).toHaveCount(0);
  await panel.getByRole('button', { name: 'ein', exact: true }).click();
  await page.goto('./reference/?q=gefahren');
  await expect(page.getByRole('link', { name: /fahren Глагол/ })).toBeVisible();
  await page.goto('./lessons/1/#theory');
  await page.goto('./');
  await page.getByRole('link', { name: 'Продолжить урок 9' }).click();
  await expect(page).toHaveURL(/lessons\/9\/\?study=1#guided$/);
  await expect(panel.getByRole('button', { name: 'ein', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('button', { name: 'Проверить', exact: true }).click();
  await expect(panel.locator('[data-guided-explanation]')).toContainText('einen');
  await page.reload();
  await expect(panel.locator('[data-guided-result]')).toHaveText('Проверьте ответ');
  await page.goto('./review/');
  const review = page.locator('#guided-review');
  await review.getByRole('button', { name: 'einen', exact: true }).click();
  await review.getByRole('button', { name: 'Проверить', exact: true }).click();
  await expect(review.locator('[data-guided-result]')).toHaveText('Верно');
  await review.getByRole('button', { name: 'Дальше', exact: true }).click();
  await expect(review.getByRole('heading', { name: 'Подборка завершена' })).toBeVisible();
  await page.reload();
  await expect(page.getByText(/На сегодня заданий нет/)).toBeVisible();
});

test('пары, сборка фразы и дополнительные наборы', async ({ page }) => {
  await page.goto('./lessons/9/#guided');
  const panel = page.locator('#guided');
  for (let i = 0; i < 3; i++) await panel.getByRole('button', { name: 'Пропустить' }).click();
  await expect(panel.locator('[data-guided-selection]')).toContainText('der');
  for (const word of ['den', 'die', 'das']) await panel.getByRole('button', { name: word, exact: true }).click();
  await panel.getByRole('button', { name: 'Проверить', exact: true }).click();
  await expect(panel.locator('[data-guided-result]')).toHaveText('Верно');
  await panel.getByRole('button', { name: 'Дальше', exact: true }).click();
  for (let i = 0; i < 2; i++) await panel.getByRole('button', { name: 'Пропустить' }).click();
  await panel.getByRole('button', { name: 'Ich', exact: true }).click();
  await panel.getByRole('button', { name: 'kaufe', exact: true }).click();
  await page.reload();
  await expect(panel.locator('[data-guided-selection]')).toHaveText('Ich kaufe');
  await panel.getByRole('button', { name: 'Убрать последнее' }).click();
  await expect(panel.locator('[data-guided-selection]')).toHaveText('Ich');
  for (const word of ['kaufe', 'einen', 'Tisch.']) await panel.getByRole('button', { name: word, exact: true }).click();
  await panel.getByRole('button', { name: 'Проверить', exact: true }).click();
  await expect(panel.locator('[data-guided-result]')).toHaveText('Верно');
  await panel.getByRole('button', { name: 'Дальше', exact: true }).click();
  for (let i = 0; i < 3; i++) await panel.getByRole('button', { name: 'Пропустить' }).click();
  await expect(panel.getByRole('heading', { name: 'Набор завершён' })).toBeVisible();
  await panel.getByRole('button', { name: 'Ещё практика' }).click();
  await expect(panel.locator('[data-set]')).toHaveValue('forms');
});
