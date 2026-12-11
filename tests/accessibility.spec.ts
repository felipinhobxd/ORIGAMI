import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const violations = results.violations.map(({ id, impact, nodes }) => ({
    id, impact,
    nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
  }));
  expect(violations).toEqual([]);
}

test('idle workspace and session dialog pass WCAG AA checks in both themes', async ({ page }) => {
  await page.goto('/');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Session', exact: true }).click();
  await expectAccessible(page);
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Session', exact: true }).click();
  await expectAccessible(page);
});

test('replay passes WCAG AA checks and reduced motion disables visual animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.run-state')).toHaveText('Run complete');
  await expect(page.locator('.bar-fill').first()).toHaveCSS('transition-duration', '0s');
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Visualizer Library' }).click();
  await expectAccessible(page);
});

test('keyboard reaches theme controls and operates the timeline without a pointer', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Language' }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.getByRole('textbox', { name: 'Python code' }).press('Control+Enter');
  await expect(page.locator('.run-state')).toHaveText('Run complete');
  const slider = page.getByRole('slider', { name: 'Timeline position' });
  await slider.focus();
  await page.keyboard.press('Home');
  await expect(slider).toHaveValue('0');
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('1');
  await page.keyboard.press('End');
  const end = await slider.inputValue();
  await page.keyboard.press('ArrowLeft');
  await expect(slider).toHaveValue(String(Number(end) - 1));
});
