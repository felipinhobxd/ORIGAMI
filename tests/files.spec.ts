import { expect, test } from '@playwright/test';

test('imports UTF-8 Python files, keeps existing names intact, and saves edits across reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Import .py' })).toBeEnabled();
  await page.locator('input[type=file]').setInputFiles([
    { name: 'bubble_sort.py', mimeType: 'text/x-python', buffer: Buffer.from('print("imported")') },
    { name: 'cálculo.py', mimeType: 'text/x-python', buffer: Buffer.from('print(21 * 2)') },
    { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('skip this') },
    { name: 'oversize.py', mimeType: 'text/x-python', buffer: Buffer.alloc(16_385, 65) },
    { name: 'invalid.py', mimeType: 'text/x-python', buffer: Buffer.from([0xff]) },
  ]);
  await expect(page.getByText('Files imported: 2')).toBeVisible();
  await expect(page.getByText(/notes.txt, oversize.py, invalid.py/)).toBeVisible();
  const editor = page.getByRole('textbox', { name: 'Python code' });
  await expect(editor).toHaveText('print("imported")');
  await expect(page.getByRole('button', { name: 'bubble_sort_2.py' })).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('heading', { name: 'Execution results' })).toHaveCount(0);
  await editor.fill('print("saved draft")');
  await expect.poll(() => page.evaluate(async () => {
    const result = <T>(request: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('origami-workspace');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const active = await result(db.transaction('preferences').objectStore('preferences').get('active')) as string;
    const file = await result(db.transaction('files').objectStore('files').get(active)) as { code?: string };
    db.close();
    return file?.code;
  })).toBe('print("saved draft")');
  await expect(page.getByText('Saved locally', { exact: true })).toBeVisible();
  await page.reload();
  await expect(editor).toHaveText('print("saved draft")');
  await page.getByRole('button', { name: 'bubble_sort.py', exact: true }).click();
  await expect(editor).toContainText('def bubble_sort');
  await page.getByRole('button', { name: 'cálculo.py' }).click();
  await expect(editor).toHaveText('print(21 * 2)');
});

test('confirms deletion and keeps the workspace empty after the last file is deleted', async ({ page }) => {
  await page.goto('/');
  const erase = page.getByRole('button', { name: 'Delete file' });
  await erase.click();
  const dialog = page.getByRole('dialog', { name: 'Delete file' });
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'bubble_sort.py' })).toBeVisible();
  await erase.click();
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('Create or import a Python file to start editing.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'New file' })).toBeFocused();
  await page.reload();
  await expect(page.getByText('Create or import a Python file to start editing.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'bubble_sort.py' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Run', exact: true })).toBeDisabled();
});

test('creates and renames a Python file, protects drafts, and reports the chosen source name', async ({ page }) => {
  await page.goto('/');
  const editor = page.getByRole('textbox', { name: 'Python code' });
  await editor.fill('print("bubble draft")');
  await page.getByRole('button', { name: 'New file' }).click();
  const dialog = page.getByRole('dialog', { name: 'New file' });
  await dialog.getByRole('textbox', { name: 'File name' }).fill('bubble_sort.py');
  await dialog.getByRole('button', { name: 'Create' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('A file with this name already exists.');
  await dialog.getByRole('textbox', { name: 'File name' }).fill('../invalid');
  await dialog.getByRole('button', { name: 'Create' }).click();
  await expect(dialog.getByRole('alert')).toContainText('without path separators');
  await dialog.getByRole('textbox', { name: 'File name' }).fill('practice 1');
  await dialog.getByRole('button', { name: 'Create' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(editor).toContainText('# Welcome to ORIGAMI!');
  await expect(editor).toBeFocused();
  await expect(page.getByRole('button', { name: 'practice 1.py' })).toHaveAttribute('aria-current', 'true');

  await editor.fill('print("custom draft")');
  await page.getByRole('button', { name: 'Rename file' }).click();
  const rename = page.getByRole('dialog', { name: 'Rename file' });
  await rename.getByRole('textbox', { name: 'File name' }).fill('Exploração 2.py');
  await rename.getByRole('button', { name: 'Rename', exact: true }).click();
  await expect(editor).toHaveText('print("custom draft")');

  await page.getByRole('button', { name: 'bubble_sort.py' }).click();
  await expect(editor).toHaveText('print("bubble draft")');
  await page.getByRole('button', { name: 'Exploração 2.py' }).click();
  await page.reload();
  await expect(editor).toHaveText('print("custom draft")');
  await expect(page.getByRole('button', { name: 'Exploração 2.py' })).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('heading', { name: 'Execution results' })).toHaveCount(0);
  await editor.fill('raise ValueError("check source")');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Exploração 2.py:1');
});

test('uses the selected language for a new file and preserves it when the language changes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Language' }).selectOption('pt-BR');
  await page.getByRole('button', { name: 'Novo arquivo' }).click();
  const dialog = page.getByRole('dialog', { name: 'Novo arquivo' });
  await dialog.getByRole('textbox', { name: 'Nome do arquivo' }).fill('meu exemplo');
  await dialog.getByRole('button', { name: 'Criar' }).click();
  await expect(page.getByRole('textbox', { name: 'Código Python' })).toContainText('# Boas-vindas ao ORIGAMI!');
  await page.getByRole('combobox', { name: 'Idioma' }).selectOption('en');
  await expect(page.getByRole('textbox', { name: 'Python code' })).toContainText('# Boas-vindas ao ORIGAMI!');
  await page.getByRole('button', { name: 'Rename file' }).click();
  await page.getByRole('textbox', { name: 'File name' }).press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'meu exemplo.py' })).toHaveAttribute('aria-current', 'true');
});

for (const [example, output] of [
  ['insertion', '[-11, -3, 0, 5, 8, 8, 14, 27]'],
  ['quicksort', '[2, 5, 9, 11, 17, 22, 31, 42, 54]'],
  ['breadthFirst', '[0, 1, 2, 3, 4, 5]'],
]) {
  test(`executes the ${example} example`, async ({ page }) => {
    await page.goto('/');
    await page.getByRole('combobox', { name: 'Example' }).selectOption(example);
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await expect(page.locator('.run-state')).toHaveText('Run complete');
    await expect(page.locator('.console pre').first()).toHaveText(output);
  });
}
