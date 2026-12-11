import { expect, test, type Page } from '@playwright/test';
import { isStructureEvent, type TraceEvent } from '../src/domain/events';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const events: TraceEvent[] = [];
    Object.assign(window, { origamiEvents: events });
    const WorkerClass = window.Worker;
    window.Worker = class extends WorkerClass {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        this.addEventListener('message', ({ data }) => {
          if (data.type === 'trace.batch') events.push(...data.events);
        });
      }
    };
  });
  await page.goto('/');
});

async function execute(page: Page, code: string) {
  await page.getByRole('textbox', { name: 'Python code' }).fill(code);
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('.run-state')).toHaveText('Run complete');
  return (await page.evaluate(() => (window as unknown as { origamiEvents: TraceEvent[] }).origamiEvents)).filter(isStructureEvent);
}

test('stack preserves LIFO, duplicate identity, primitive values and empty/capacity errors', async ({ page }) => {
  const events = await execute(page, [
    'from origami import Stack',
    's = Stack("history")',
    'assert s.is_empty()',
    'try: s.pop()',
    'except IndexError: pass',
    's.push("A"); s.push("B"); s.push("B")',
    'assert s.peek() == "B"',
    'assert s.pop() == "B"',
    'assert s.size() == 2',
    's.push(None)',
    'assert s.pop() is None',
    'try: s.push(object())',
    'except ValueError: pass',
    'for n in range(22): s.push(n)',
    'try: s.push(99)',
    'except OverflowError: pass',
    'assert s.size() == 24',
  ].join('\n'));
  expect(events.find((event) => event.type === 'stack.is_empty')?.payload.result).toBe(true);
  expect(events.find((event) => event.type === 'stack.pop' && event.payload.status === 'empty')?.payload.items).toEqual([]);
  const peak = events.find((event) => event.type === 'stack.peek')!;
  const popped = events.find((event) => event.type === 'stack.pop' && event.payload.status === 'ok')!;
  expect(peak.payload.items.map(({ value }) => value)).toEqual(['A', 'B', 'B']);
  expect(new Set(peak.payload.items.map(({ id }) => id)).size).toBe(3);
  expect(popped.payload.removed?.id).toBe(peak.payload.items[2].id);
  expect(popped.payload.items.map(({ value }) => value)).toEqual(['A', 'B']);
  expect(events.some((event) => event.payload.status === 'invalidValue')).toBe(true);
  expect(events.find((event) => event.payload.status === 'capacity')?.payload.items).toHaveLength(24);
  await page.getByRole('slider').fill(String(peak.seq));
  const group = page.getByRole('group', { name: 'Stack', exact: true });
  await expect(group.getByText('TOP')).toBeVisible();
  await expect(group.locator('.structure-node code').first()).toHaveText('"B"');
});

test('queue preserves FIFO and front/rear across reads, duplicates and empty states', async ({ page }) => {
  const events = await execute(page, [
    'from origami import Queue',
    'q = Queue("tickets")',
    'assert q.is_empty()',
    'try: q.peek()',
    'except IndexError: pass',
    'q.enqueue(1); q.enqueue(2); q.enqueue(1)',
    'assert q.peek() == 1',
    'assert q.dequeue() == 1',
    'assert q.size() == 2',
    'assert q.dequeue() == 2',
    'assert q.dequeue() == 1',
    'try: q.dequeue()',
    'except IndexError: pass',
  ].join('\n'));
  expect(events.filter((event) => event.type === 'queue.dequeue' && event.payload.status === 'ok')
    .map(({ payload }) => payload.result)).toEqual([1, 2, 1]);
  expect(events.filter(({ payload }) => payload.status === 'empty').map(({ type }) => type)).toEqual(['queue.peek', 'queue.dequeue']);
  const peek = events.find((event) => event.type === 'queue.peek' && event.payload.status === 'ok')!;
  await page.getByRole('slider').fill(String(peek.seq));
  const group = page.getByRole('group', { name: 'Queue' });
  await expect(group.getByText('FRONT')).toBeVisible();
  await expect(group.getByText('REAR')).toBeVisible();
  await expect(group.locator('.structure-node')).toHaveCount(3);
});

test('linked list uses observed links, highlights exact instructions and reverses with the timeline', async ({ page }, info) => {
  const events = await execute(page, [
    'from origami import LinkedList',
    'chain = LinkedList("playlist")',
    'note = "é"; chain.append("A"); chain.append("A")',
    'chain.prepend("B")',
    'chain.insert(1, "C")',
    'assert chain.search("A") == 2',
    'assert chain.delete("A")',
    'assert not chain.delete("Z")',
    'assert chain.search("Z") == -1',
    'try: chain.insert(-1, "Z")',
    'except IndexError: pass',
    'assert chain.traverse() == ["B", "C", "A"]',
    'assert chain.delete("B")',
    'assert chain.delete("A")',
    'assert chain.delete("C")',
    'assert chain.traverse() == []',
  ].join('\n'));

  const [first, second] = events.filter(({ type }) => type === 'linked_list.append');
  expect(first.source?.range?.column).toBeLessThan(second.source?.range?.column ?? 0);
  expect(events.find(({ type }) => type === 'linked_list.prepend')?.payload.changes).toContainEqual({
    from: null, before: first.payload.items[0].id, after: expect.any(Number),
  });
  const deleted = events.find(({ type, payload }) => type === 'linked_list.delete' && payload.status === 'ok')!;
  expect(deleted.payload.removed?.id).toBe(first.payload.items[0].id);
  expect(deleted.payload.items[2].id).toBe(second.payload.items[1].id);
  expect(deleted.payload.changes).toEqual([{
    from: deleted.payload.items[1].id, before: first.payload.items[0].id, after: second.payload.items[1].id,
  }]);
  expect(events.filter(({ payload }) => payload.status === 'notFound').map(({ payload }) => payload.result)).toEqual([false, -1]);
  expect(events.some(({ payload }) => payload.status === 'invalidIndex')).toBe(true);
  expect(events.at(-1)?.payload.items).toEqual([]);

  const slider = page.getByRole('slider');
  const source = page.getByRole('region', { name: 'Executed source' });
  const group = page.getByRole('group', { name: 'Linked List' });
  await source.getByRole('combobox', { name: 'Jump to an observed line' }).selectOption('3');
  await expect(slider).toHaveValue(String(first.seq));
  await expect(source.locator('.trace-line')).toContainText('note = "é"');
  await expect(source.locator('.trace-instruction')).toHaveText('chain.append("A")');
  await slider.fill(String(second.seq));
  await expect(group.locator('.structure-node')).toHaveCount(2);
  await expect(source.locator('.trace-instruction')).toHaveText('chain.append("A")');

  await slider.fill(String(deleted.seq));
  await expect(group.locator('.structure-node')).toHaveCount(3);
  await expect(page.getByLabel('Pointer changes')).toContainText('→');
  await expect(source.locator('.trace-instruction')).toHaveText('chain.delete("A")');
  await expect(page.getByRole('heading', { name: 'Variables' }).locator('..')).toContainText('["B", "C", "A"]');
  await page.getByRole('button', { name: 'Previous step' }).click();
  await expect(group.locator('.structure-node')).toHaveCount(4);
  await expect(source.locator('.trace-line')).toContainText('chain.delete("A")');
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(group.locator('.structure-node')).toHaveCount(3);

  for (const width of [1440, 768, 360]) {
    await page.setViewportSize({ width, height: 900 });
    const text = (await source.boundingBox())!;
    const graphic = (await group.boundingBox())!;
    if (width > 640) expect(graphic.x).toBeGreaterThanOrEqual(text.x + text.width);
    else expect(graphic.y).toBeGreaterThan(text.y + text.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(group.getByText('HEAD', { exact: true })).toBeVisible();
    await page.getByRole('region', { name: 'Execution results' }).screenshot({ path: info.outputPath(`structures-${width}.png`) });
  }
});
