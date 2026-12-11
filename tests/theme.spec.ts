import { expect, test, type Page } from '@playwright/test';

async function contrast(page: Page, text: string, background: string) {
  return page.evaluate(({ text, background }) => {
    const color = (selector: string) => {
      const value = getComputedStyle(document.querySelector(selector)!).color;
      return value.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    };
    const backgroundColor = (selector: string) => {
      const value = getComputedStyle(document.querySelector(selector)!).backgroundColor;
      return value.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    };
    const luminance = (rgb: number[]) => {
      const channels = rgb.map((value) => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    };
    const first = luminance(color(text));
    const second = luminance(backgroundColor(background));
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  }, { text, background });
}

test('uses dark by default and persists the light theme across reload and the help page', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f3f6fb');
  await expect(page.locator('.cm-editor')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.getByRole('button', { name: 'Run', exact: true })).toHaveCSS('color', 'rgb(255, 255, 255)');
  expect(await page.evaluate(() => localStorage.getItem('origami.theme'))).toBe('light');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
  await page.getByRole('link', { name: 'About execution' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('link', { name: 'Back to the lab' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('keeps the light replay and dialogs readable without mobile overflow', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  for (const locale of ['de', 'ru', 'ar', 'en']) {
    await page.locator('.language-picker select').selectOption(locale);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  }

  await page.getByRole('button', { name: 'Session', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Session backup' });
  await expect(dialog).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  expect(await contrast(page, '.session-privacy', '.session-dialog')).toBeGreaterThanOrEqual(4.5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.run-state')).toHaveText('Run complete');
  await expect(page.locator('.stage-body')).toHaveCSS('background-color', 'rgb(248, 250, 255)');
  await expect(page.locator('stop').first()).toHaveCSS('stop-color', 'rgb(46, 108, 200)');
  expect(await contrast(page, '.run-state', '.editor .panel-head')).toBeGreaterThanOrEqual(4.5);
  expect(await contrast(page, '.stage-meta', '.stage-body')).toBeGreaterThanOrEqual(4.5);
  expect(await contrast(page, '.console-body pre', '.console')).toBeGreaterThanOrEqual(4.5);
  expect(await contrast(page, '.cm-editor .cm-line', '.cm-editor')).toBeGreaterThanOrEqual(4.5);

  await page.setViewportSize({ width: 1440, height: 960 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1440);
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('.editor .cm-editor')).toHaveCSS('background-color', 'rgb(10, 18, 35)');
  expect(errors).toEqual([]);
});
