import { expect, test, type Page } from '@playwright/test';
import { limits, type TraceEvent } from '../src/domain/events';

declare global {
  interface Window { workerTrace: TraceEvent[]; workerCount: number; workerRequests: Array<{ type: string; code?: string }> }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.workerTrace = [];
    window.workerCount = 0;
    window.workerRequests = [];
    window.Worker = class extends Worker {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        window.workerCount++;
        const post = this.postMessage.bind(this);
        this.postMessage = (message: unknown) => {
          if (typeof message === 'object' && message !== null && 'type' in message) {
            window.workerRequests.push(message as { type: string; code?: string });
          }
          post(message);
        };
        this.addEventListener('message', ({ data }) => {
          if (data.type === 'trace.batch') window.workerTrace.push(...data.events);
        });
      }
    };
  });
  await page.goto('/');
});

async function edit(page: Page, source: string) {
  const editor = page.getByRole('textbox', { name: 'Python code' });
  await editor.focus();
  await editor.press('Control+A');
  await page.keyboard.insertText(source);
  await expect(editor).toContainText(source.split('\n').at(-1)!);
}
const run = async (page: Page) => {
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.run-state')).toHaveText(/Loading Pyodide|Running Python/);
};
const status = (page: Page, label: string) => expect(page.locator('.run-state')).toHaveText(label);
const trace = (page: Page) => page.evaluate(() => window.workerTrace);

test('shows a progress bar and keeps the page and editor scroll positions during run and replay', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 600 });
  await edit(page, ['print("start")', ...Array(100).fill('# long file'), 'print("finish")'].join('\n'));
  const scroller = page.locator('.editor .cm-scroller');
  const scrollState = () => scroller.evaluate((element) => ({ top: window.scrollY, editor: element.scrollTop }));
  await scroller.evaluate((element) => { window.scrollTo(0, 100); element.scrollTop = 0; });
  const original = await scrollState();
  const runWithoutFocusing = () => page.getByRole('button', { name: 'Run', exact: true }).evaluate((button: HTMLButtonElement) => button.click());
  await runWithoutFocusing();
  await expect(page.getByRole('progressbar')).toBeVisible();
  await status(page, 'Run complete');
  expect(await scrollState()).toEqual(original);
  await page.getByRole('button', { name: 'View results' }).click();
  const results = await scrollState();
  expect(results.top).toBeGreaterThan(original.top);
  await page.getByRole('button', { name: 'Go to start' }).evaluate((button: HTMLButtonElement) => button.click());
  await page.getByRole('button', { name: 'Go to end' }).evaluate((button: HTMLButtonElement) => button.click());
  expect(await scrollState()).toEqual(results);
  await runWithoutFocusing();
  await expect(page.getByRole('progressbar')).toBeVisible();
  expect(await scrollState()).toEqual(results);
  await status(page, 'Run complete');
  expect(await scrollState()).toEqual(results);
});

test('Bubble Sort gera comparações e trocas coerentes e a timeline nunca refaz a execução', async ({ page }) => {
  const external: string[] = [];
  const errors: string[] = [];
  const origin = new URL(page.url()).origin;
  page.context().on('request', (request) => { if (new URL(request.url()).origin !== origin) external.push(request.url()); });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await run(page);
  await status(page, 'Run complete');
  const events = await trace(page);
  expect(events.map(({ seq }) => seq)).toEqual(events.map((_, index) => index));
  const values = [42, 17, 65, 8, 34, 51, 23, 12];
  const operations = events.filter((event) => event.type === 'algorithm.compare' || event.type === 'algorithm.swap');
  let cursor = 0;
  for (let end = values.length - 1; end > 0; end--) {
    for (let left = 0; left < end; left++) {
      const right = left + 1;
      const before = [values[left], values[right]];
      const greater = before[0] > before[1];
      expect(operations[cursor++]).toMatchObject({
        type: 'algorithm.compare', payload: { leftIndex: left, rightIndex: right, operands: before, greater, values },
      });
      if (greater) {
        [values[left], values[right]] = [values[right], values[left]];
        expect(operations[cursor++]).toMatchObject({
          type: 'algorithm.swap', payload: { leftIndex: left, rightIndex: right, before, after: [...before].reverse(), values },
        });
      }
    }
  }
  expect(cursor).toBe(operations.length);
  expect(values).toEqual([8, 12, 17, 23, 34, 42, 51, 65]);
  await expect(page.getByText('[8, 12, 17, 23, 34, 42, 51, 65]', { exact: true }).last()).toBeVisible();
  const slider = page.getByRole('slider', { name: 'Timeline position' });
  const swap = operations.find((event) => event.type === 'algorithm.swap')!;
  await slider.fill(String(swap.seq));
  await expect(page.locator('.bar-column.swap')).toHaveCount(2);
  await page.getByRole('button', { name: 'Previous step' }).click();
  await expect(slider).toHaveValue(String(swap.seq - 1));
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(slider).toHaveValue(String(swap.seq));
  await page.getByRole('button', { name: 'Go to start' }).click();
  await expect(slider).toHaveValue('0');
  await page.getByRole('combobox', { name: 'Speed' }).selectOption('0.5');
  await page.getByRole('button', { name: 'Play' }).click();
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Pause' }).click();
  const paused = await slider.inputValue();
  await expect.poll(() => slider.inputValue()).toBe(paused);
  await page.getByRole('button', { name: 'Go to end' }).click();
  await expect(slider).toHaveValue(String(events.length - 1));
  expect(await page.evaluate(() => window.workerCount)).toBe(1);
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('edita a entrada, separa stdout/stderr e reinicializa o interpretador', async ({ page }) => {
  const original = await page.getByRole('textbox', { name: 'Python code' }).innerText();
  await edit(page, original.replace(/values = \[[^\]]+\]/, 'values = [0, -8, 0, 2, -1]'));
  await run(page);
  await status(page, 'Run complete');
  await expect(page.locator('.console pre').first()).toHaveText('[-8, -1, 0, 0, 2]');
  await edit(page, 'import sys\nprint("normal")\nprint("aviso", file=sys.stderr)\nprint("values" in globals())');
  await run(page);
  await status(page, 'Run complete');
  expect(await page.evaluate(() => window.workerRequests.at(-1)?.code)).toBe('import sys\nprint("normal")\nprint("aviso", file=sys.stderr)\nprint("values" in globals())');
  const events = await trace(page);
  await expect(page.getByRole('slider')).toHaveValue(String(events.at(-1)!.seq));
  await expect(page.locator('.console pre').first()).toHaveText(/normal\s+False/);
  await expect(page.locator('.console pre').last()).toHaveText('aviso');
  await page.getByRole('button', { name: 'Restore example' }).click();
  await expect(page.getByRole('textbox', { name: 'Python code' })).toContainText('def bubble_sort');
});

test('exibe erros com a localização do programa e o trace da exceção', async ({ page }) => {
  await edit(page, 'def broken(:\n    pass');
  await run(page);
  await status(page, 'Run failed');
  await expect(page.getByRole('alert')).toContainText('SyntaxError');
  await expect(page.getByRole('alert')).toContainText('bubble_sort.py:1');
  await edit(page, 'def broken():\n    return 1 / 0\nbroken()');
  await run(page);
  await expect(page.locator('.run-state')).toHaveText(/Run complete|Run failed/);
  expect(await page.evaluate(() => window.workerRequests.at(-1)?.code)).toBe('def broken():\n    return 1 / 0\nbroken()');
  await status(page, 'Run failed');
  await expect(page.getByRole('alert')).toContainText('ZeroDivisionError');
  await expect(page.getByRole('alert')).toContainText('bubble_sort.py:2');
  expect((await trace(page)).some((event) => event.type === 'execution.exception')).toBe(true);
});

test('limita eventos e saída combinada em bytes', async ({ page }) => {
  await edit(page, 'value = 0\nwhile True:\n    value += 1');
  await run(page);
  await status(page, 'Trace truncated');
  const events = await trace(page);
  expect(events).toHaveLength(limits.events + 1);
  expect(events.at(-1)).toMatchObject({ type: 'execution.truncated', payload: { reason: 'events' } });
  await edit(page, 'print("é" * 10000)');
  await run(page);
  await status(page, 'Trace truncated');
  expect((await trace(page)).at(-1)).toMatchObject({ type: 'execution.truncated', payload: { reason: 'output' } });
  const captured = await page.locator('.console pre').first().textContent();
  expect(Buffer.byteLength(captured ?? '', 'utf8')).toBe(limits.outputBytes);
});

test('interrompe uma operação nativa Python longa manualmente e pelo relógio da UI', async ({ page }) => {
  // sum(range(...)) permanece em código nativo durante a operação.
  await edit(page, 'sum(range(10**10))');
  await run(page);
  await status(page, 'Running Python');
  await page.getByRole('button', { name: 'Stop' }).click();
  await status(page, 'Run cancelled');
  await run(page);
  await status(page, 'Time limit reached');
  await expect(page.getByRole('alert')).toContainText('time limit');
  await edit(page, 'print("recuperado")');
  await run(page);
  await status(page, 'Run complete');
  await expect(page.locator('.console pre').first()).toHaveText('recuperado');
});

test('fatorial registra chamadas e retornos balanceados sem eventos semânticos de lista', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Example' }).selectOption('factorial');
  await run(page);
  await status(page, 'Run complete');
  const events = await trace(page);
  expect(events.filter((e) => e.type === 'execution.call')).toHaveLength(6);
  expect(events.filter((e) => e.type === 'execution.return')).toHaveLength(6);
  expect(events.some((e) => e.type.startsWith('algorithm.'))).toBe(false);
  await expect(page.locator('.console pre').first()).toHaveText('120');
  const deep = events.find((event) => event.scope.length === 6)!;
  await page.getByRole('slider').fill(String(deep.seq));
  await expect(page.getByRole('list', { name: 'Observed stack' }).getByRole('listitem')).toHaveCount(6);
});

test('marca ciclos e tipos opacos, preserva Unicode e omite globais JavaScript do navegador', async ({ page }) => {
  await edit(page, [
    'import js', 'data = []', 'data.append(data)', 'text = "🚀" * 300',
    'opaque = object()', 'print(hasattr(js, "fetch"))',
  ].join('\n'));
  await page.getByRole('textbox', { name: 'Python code' }).press('Control+Enter');
  await status(page, 'Run complete');
  await expect(page.locator('.console pre').first()).toHaveText('False');
  const observed = (await trace(page)).filter((event) => event.type === 'execution.return').at(-1);
  expect(observed?.payload).toMatchObject({
    locals: { data: [{ kind: 'reference' }], text: '🚀'.repeat(300), opaque: { kind: 'unsupported' } },
  });
});
