import { expect, test, type Page } from '@playwright/test';
import axe from 'axe-core';

const routes = [
  { name: 'today', path: '/', ready: '#today-topic' },
  { name: 'course', path: '/course/', ready: '.route-block' },
  { name: 'lesson', path: '/lessons/49/', ready: '#theory' },
  { name: 'exercise', path: '/lessons/9/#guided', ready: '[data-guided-prompt]' },
  { name: 'reference', path: '/reference/', ready: '#reference-query' },
  { name: 'review', path: '/review/', ready: '[data-guided-empty]' },
] as const;

const widths = [320, 390, 768, 1280, 1440];

async function fitViewport(page: Page) {
  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.width + 1);
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.width + 1);
}

for (const route of routes) {
  test(`Swiss Modernism · ${route.name}`, async ({ page }, info) => {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 960 });
      await page.goto(route.path);
      await expect(page.locator(route.ready).first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await fitViewport(page);
      await expect(page.locator('.top-nav a')).toHaveCount(4);
      await expect(page.locator('.header-inner')).toHaveCSS('font-family', '"Inter Variable", system-ui, sans-serif');
      if (width === 390 || width === 1440) {
        await info.attach(`${route.name}-${width}`, { body: await page.screenshot(), contentType: 'image/png' });
      }
    }
  });
}

test('Playground renders real feedback and leaves browser progress alone', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto('/design-system/');
  await expect(page.getByRole('heading', { name: 'Дизайн-система', exact: true })).toBeVisible();
  const initial = await page.evaluate(() => ({ local: Object.entries(localStorage), session: Object.entries(sessionStorage) }));
  const exercise = page.locator('#guided');
  await exercise.getByRole('button', { name: 'ein', exact: true }).click();
  await expect(exercise.getByRole('button', { name: 'ein', exact: true })).toHaveCSS('background-color', 'rgb(250, 238, 239)');
  await exercise.getByRole('button', { name: 'Проверить', exact: true }).click();
  await expect(exercise.locator('[data-feedback-state="error"]')).toHaveCSS('background-color', 'rgb(251, 236, 232)');
  await exercise.getByRole('button', { name: 'Попробовать снова' }).click();
  await exercise.getByRole('button', { name: 'einen', exact: true }).click();
  await exercise.getByRole('button', { name: 'Проверить', exact: true }).click();
  await expect(exercise.locator('[data-feedback-state="success"]')).toHaveCSS('background-color', 'rgb(231, 242, 233)');
  expect(await page.evaluate(() => ({ local: Object.entries(localStorage), session: Object.entries(sessionStorage) }))).toEqual(initial);
  await page.selectOption('#system-width', '390');
  await page.selectOption('#system-screen', '/reference/');
  await expect(page.locator('#system-viewport')).toContainText('390 px · 4 колонок');
  await expect(page.frameLocator('.system-preview').getByRole('heading', { name: 'Справочник.' })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 860 });
  await fitViewport(page);
});

test('computed accessibility of key study controls at mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  for (const path of ['/', '/course/', '/lessons/1/', '/lessons/9/#guided', '/reference/', '/design-system/']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await page.addScriptTag({ content: axe.source });
    const result = await page.evaluate(async () => (await window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })).violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) })));
    expect(result, path).toEqual([]);
  }
});

test('keyboard focus and reduced motion use the approved tokens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/');
  const skip = page.getByRole('link', { name: 'К основному содержанию' });
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await expect(skip).toHaveCSS('outline-color', 'rgb(179, 33, 48)');
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  const action = page.locator('#resume');
  await expect(action).toHaveCSS('transition-duration', '0s, 0s, 0s');
  await page.keyboard.press('Tab');
  await expect(action).toBeFocused();
});

test('Design Lab still compares two themes', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/design-lab/?theme=modernism&compare=editorial&screen=today&device=desktop');
  const selected = page.frameLocator('[data-preview="primary"] iframe');
  const other = page.frameLocator('[data-preview="comparison"] iframe');
  await expect(selected.locator('html')).toHaveAttribute('data-design-theme', 'modernism');
  await expect(other.locator('html')).toHaveAttribute('data-design-theme', 'editorial');
  await expect(selected.locator('#today-topic')).toBeVisible();
  await expect(other.locator('#today-topic')).toBeVisible();
});
