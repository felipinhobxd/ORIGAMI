import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('exports and restores files, selection, trace, and timeline without reexecuting code', async ({ page }) => {
  await page.addInitScript(() => {
    window.workerCount = 0;
    window.Worker = class extends Worker {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        window.workerCount++;
      }
    };
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'New file' }).click();
  await page.getByRole('textbox', { name: 'File name' }).fill('notes');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('textbox', { name: 'Python code' }).fill('print("notes")');
  await page.getByRole('button', { name: 'bubble_sort.py', exact: true }).click();

  const editor = page.getByRole('textbox', { name: 'Python code' });
  await editor.fill('print("session restored")');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.run-state')).toHaveText('Run complete');
  await page.getByRole('button', { name: 'Go to start' }).click();
  await page.getByRole('combobox', { name: 'Speed' }).selectOption('recorded');
  expect(await page.evaluate(() => window.workerCount)).toBe(1);

  await page.getByRole('button', { name: 'Session', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Session backup' });
  const downloadPromise = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Download JSON' }).click();
  const download = await downloadPromise;
  const path = await download.path();
  expect(path).toBeTruthy();
  const backupText = await readFile(path!, 'utf8');
  const backup = JSON.parse(backupText) as {
    format: string;
    schemaVersion: number;
    workspace: { files: Array<{ code: string }> };
    execution: { status: string; events: unknown[]; timeline: { index: number; pace: string } };
  };
  expect(backup).toMatchObject({
    format: 'origami-session', schemaVersion: 1,
    execution: { status: 'completed', timeline: { index: 0, pace: 'recorded' } },
  });
  expect(backup.workspace.files).toHaveLength(2);
  expect(backup.execution.events.length).toBeGreaterThan(0);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await editor.fill('print("draft about to be replaced")');
  await expect(page.getByRole('heading', { name: 'Execution results' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Session', exact: true }).click();
  const picker = dialog.locator('input[type=file]');
  await picker.setInputFiles({
    name: download.suggestedFilename(), mimeType: 'application/json', buffer: Buffer.from(backupText),
  });
  await expect(dialog.locator('.session-preview')).toContainText(download.suggestedFilename());
  await expect(dialog.locator('.session-preview')).toContainText('KiB');
  await expect(dialog.locator('.session-preview')).toContainText('2');
  await expect(editor).toHaveText('print("draft about to be replaced")');

  await dialog.getByRole('button', { name: 'Replace current session' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(editor).toHaveText('print("session restored")');
  await expect(page.getByRole('button', { name: 'bubble_sort.py', exact: true })).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('button', { name: 'notes.py', exact: true })).toBeVisible();
  await expect(page.locator('.run-state')).toHaveText('Run complete');
  await expect(page.getByRole('slider', { name: 'Timeline position' })).toHaveValue('0');
  await expect(page.getByRole('combobox', { name: 'Speed' })).toHaveValue('recorded');
  expect(await page.evaluate(() => window.workerCount)).toBe(1);
  await page.getByRole('button', { name: 'Go to end' }).click();
  await expect(page.locator('.console pre').first()).toHaveText('session restored');
  expect(await page.evaluate(() => window.workerCount)).toBe(1);

  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Python code' })).toHaveText('print("session restored")');
  await expect(page.getByRole('button', { name: 'notes.py', exact: true })).toBeVisible();
});

test('rejects an invalid backup before changing the current draft', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  const editor = page.getByRole('textbox', { name: 'Python code' });
  await editor.fill('print("keep this draft")');
  await page.getByRole('button', { name: 'Session', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Session backup' });
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{"schemaVersion":2}'),
  });
  await expect(dialog.getByRole('alert')).toHaveText('Choose a valid ORIGAMI session JSON up to 32 MiB.');
  await expect(dialog.getByRole('button', { name: 'Replace current session' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(editor).toHaveText('print("keep this draft")');
  await expect(page.getByRole('button', { name: 'Session', exact: true })).toBeFocused();
});
