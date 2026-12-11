import { expect, test } from '@playwright/test';

for (const width of [360, 768, 1440]) {
  test(`workspace em ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 360 ? 900 : 960 });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto('/');
    await expect(page.getByRole('textbox', { name: 'Python code' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Execution results' })).toHaveCount(0);
    const editor = await page.getByRole('region', { name: 'Editor' }).boundingBox();
    expect(editor?.height).toBeGreaterThanOrEqual(480);
    if (width === 1440) expect(editor?.width).toBeGreaterThan(1000);
    await page.screenshot({ path: info.outputPath(`idle-${width}.png`), fullPage: true });
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await expect(page.locator('.run-state')).toHaveText('Run complete');
    await expect(page.getByRole('group', { name: 'List values' })).toBeVisible();
    const results = await page.getByRole('region', { name: 'Execution results' }).boundingBox();
    expect(results!.y).toBeGreaterThanOrEqual(editor!.y + editor!.height);
    await page.getByRole('button', { name: 'View results' }).click();
    await expect(page.getByRole('heading', { name: 'Execution results' })).toBeInViewport();
    await page.screenshot({ path: info.outputPath(`trace-${width}.png`), fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.getByRole('heading', { name: 'Variables' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Console' })).toBeVisible();
    expect(errors).toEqual([]);
  });
}
