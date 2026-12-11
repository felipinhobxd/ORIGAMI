import { describe, expect, it } from 'vitest';
import { readEvent, type TraceEvent } from './events';
import { createReplay, playbackDelay } from './replay';

const runId = 'structures';
const envelope = { runId, schemaVersion: 1, scope: ['<module>'] };
const started = readEvent({ ...envelope, timeMs: 0, seq: 0, type: 'execution.started', payload: {} }, runId)!;

function linked(seq: number, items: Array<{ id: number; next: number | null }>, extras = {}) {
  return {
    ...envelope, seq, timeMs: seq * 4,
    type: 'linked_list.insert',
    source: { file: 'linked_list.py', line: 3, range: { column: 0, endLine: 3, endColumn: 12 } },
    payload: {
      label: 'chain', collectionId: 1, status: 'ok', locals: {}, omitted: false, affected: [], changes: [],
      items: items.map((item) => ({ ...item, value: 'duplicate' })), ...extras,
    },
  };
}

describe('structure events', () => {
  it('accepts distinct nodes with duplicate values and validates linked pointers and source ranges', () => {
    const input = linked(1, [{ id: 1, next: 2 }, { id: 2, next: null }], {
      affected: [1], changes: [{ from: 1, before: null, after: 2 }],
    });
    expect(readEvent(input, runId, started)).toMatchObject(input);
    expect(readEvent(linked(1, [{ id: 1, next: null }, { id: 2, next: null }]), runId, started)).toBeUndefined();
    expect(readEvent(linked(1, [{ id: 1, next: 1 }, { id: 1, next: null }]), runId, started)).toBeUndefined();
    expect(readEvent({ ...input, payload: { ...input.payload, affected: [42] } }, runId, started)).toBeUndefined();
    expect(readEvent({ ...input, source: { ...input.source, range: { column: 8, endLine: 3, endColumn: 2 } } }, runId, started)).toBeUndefined();
  });

  it('reconstructs structure state on either side of a checkpoint without modifying events', () => {
    const initial = readEvent(linked(1, [{ id: 1, next: null }]), runId, started)!;
    const lines: TraceEvent[] = Array.from({ length: 43 }, (_, index) => ({
      ...envelope, schemaVersion: 1, seq: index + 2, timeMs: (index + 2) * 4,
      type: 'execution.line', payload: { locals: { step: index }, omitted: false },
    }));
    const updated = readEvent(linked(45, [{ id: 1, next: 2 }, { id: 2, next: null }]), runId, lines.at(-1))!;
    const timeline = Object.freeze([started, initial, ...lines, updated]);
    const before = JSON.stringify(timeline);
    const replay = createReplay(timeline);
    expect(replay(45).structure?.payload.items.map(({ id }) => id)).toEqual([1, 2]);
    expect(replay(40).structure?.payload.items.map(({ id }) => id)).toEqual([1]);
    expect(replay(40).locals.step).toBe(38);
    expect(replay(0).structure).toBeUndefined();
    expect(replay(45).structure).toBe(updated);
    expect(playbackDelay(timeline, 39, 0.5, 'guided')).toBe(330);
    expect(playbackDelay(timeline, 1, 1, 'guided')).toBe(475);
    expect(playbackDelay(timeline, 1, 2, 'guided')).toBe(237.5);
    expect(playbackDelay(timeline, 39, 1, 'recorded')).toBe(4);
    const delayed = [...timeline.slice(0, 2), { ...timeline[2], timeMs: 1004 }];
    expect(playbackDelay(delayed, 1, 1, 'guided')).toBe(1000);
    expect(JSON.stringify(timeline)).toBe(before);
  });
});
