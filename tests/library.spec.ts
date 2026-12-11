import { expect, test } from '@playwright/test';

test('opens the visualizer library on mobile and runs a selected example only on request', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  const source = page.getByRole('textbox', { name: 'Python code' });
  await source.fill('print("keep this draft")');
  const library = page.getByRole('button', { name: 'Visualizer Library' });
  await library.click();
  const dialog = page.getByRole('dialog', { name: 'Visualizer Library' });
  for (const name of ['Array', 'Stack', 'Queue', 'Linked List', 'Call stack']) {
    await expect(dialog.getByRole('button', { name: new RegExp(`^${name}\\b`) })).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(library).toBeFocused();

  await library.click();
  await dialog.getByRole('button', { name: /^Linked List\b/ }).click();
  await expect(source).toContainText('LinkedList("playlist")');
  await expect(page.getByRole('heading', { name: 'Execution results' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.run-state')).toHaveText('Run complete');
  await expect(page.getByRole('group', { name: 'Linked List', exact: true })).toBeVisible();

  const speed = page.getByRole('combobox', { name: 'Speed' });
  await expect(speed).toHaveValue('1');
  await speed.selectOption('recorded');
  await expect(speed).toHaveValue('recorded');
  await speed.selectOption('0.5');
  await expect(speed).toHaveValue('0.5');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByRole('button', { name: 'bubble_sort.py', exact: true }).click();
  await expect(source).toHaveText('print("keep this draft")');
});
