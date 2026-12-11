import { expect, test } from '@playwright/test';

test('starts in English and switches every language without replacing the open code', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Watch code unfold.');
  await expect(page.getByRole('combobox', { name: 'Language' })).toHaveValue('en');
  const code = 'print("keep this code")';
  await page.getByRole('textbox', { name: 'Python code' }).fill(code);

  const picker = page.locator('.language-picker select');
  for (const [locale, run] of [
    ['pt-BR', 'Executar'], ['es', 'Ejecutar'], ['fr', 'Exécuter'], ['de', 'Ausführen'],
    ['hi', 'चलाएँ'], ['ru', 'Запустить'], ['zh-CN', '运行'], ['ja', '実行'], ['ar', 'تشغيل'], ['en', 'Run'],
  ]) {
    await picker.selectOption(locale);
    await expect(page.locator('.run-area').getByRole('button', { name: run, exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
    await expect(page.getByRole('textbox')).toHaveText(code);
  }
});

test('preserves the chosen language on reload and localizes the help page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Language' }).selectOption('fr');
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Langue' })).toHaveValue('fr');
  await expect(page).toHaveTitle('ORIGAMI — Laboratoire d’exécution');
  await page.getByRole('link', { name: 'À propos de l’exécution' }).click();
  await expect(page.getByRole('heading', { name: 'À propos de l’exécution' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Langue' }).selectOption('pt-BR');
  await expect(page.getByRole('heading', { name: 'Sobre a execução' })).toBeVisible();
  await page.getByRole('link', { name: 'Voltar ao laboratório' }).click();
  await expect(page.getByRole('combobox', { name: 'Idioma' })).toHaveValue('pt-BR');
  await page.getByRole('textbox', { name: 'Código Python' }).press('Control+f');
  await expect(page.getByRole('textbox', { name: 'Buscar', exact: true })).toBeVisible();
});

test('translates an existing trace and keeps the playback position and raw Python output', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.run-state')).toHaveText('Run complete');
  const slider = page.getByRole('slider', { name: 'Timeline position' });
  const position = await slider.inputValue();
  await page.getByRole('combobox', { name: 'Language' }).selectOption('ru');
  await expect(page.locator('.run-state')).toHaveText('Выполнение завершено');
  await expect(page.getByRole('slider', { name: 'Позиция на шкале времени' })).toHaveValue(position);
  await expect(page.locator('.console pre').first()).toHaveText('[8, 12, 17, 23, 34, 42, 51, 65]');
});

test('fits long and right-to-left labels on a 360px screen', async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto('/');
  for (const locale of ['de', 'hi', 'ru', 'zh-CN', 'ja', 'ar']) {
    await page.locator('.language-picker select').selectOption(locale);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    if (locale === 'zh-CN' || locale === 'ja') {
      const sample = locale === 'zh-CN'
        ? { family: 'Noto Sans SC Variable', text: '简体中文' }
        : { family: 'Noto Sans JP Variable', text: '日本語' };
      const loaded = await page.evaluate(async ({ family, text }) => {
        const fonts = await document.fonts.load(`400 14px "${family}"`, text);
        await document.fonts.ready;
        return fonts.length > 0 && fonts.every((font) => font.status === 'loaded');
      }, sample);
      expect(loaded).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    }
    if (locale !== 'de' && locale !== 'ru') {
      await page.screenshot({ path: info.outputPath(`language-${locale}-360.png`), fullPage: true });
    }
  }
  await expect(page.getByRole('textbox', { name: 'شيفرة Python' })).toBeVisible();
  await expect(page.locator('.code-mount')).toHaveAttribute('dir', 'ltr');
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.screenshot({ path: info.outputPath('language-ar-1440.png'), fullPage: true });
});
