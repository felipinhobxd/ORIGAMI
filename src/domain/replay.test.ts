import { describe, expect, it } from 'vitest';
import { createReplay, initialTimeline, timelineReducer } from './replay';
import type { TraceEvent } from './events';

describe('linha do tempo', () => {
  it('transporta, pausa, percorre ambas as direções e volta ao início ao reproduzir do fim', () => {
    const length = 5;
    let state = timelineReducer(initialTimeline, { type: 'previous', length });
    expect(state.index).toBe(0);
    state = timelineReducer(state, { type: 'next', length });
    expect(state.index).toBe(1);
    state = timelineReducer(state, { type: 'end', length });
    expect(state.index).toBe(4);
    state = timelineReducer(state, { type: 'toggle', length });
    expect(state).toMatchObject({ index: 0, playing: true });
    state = timelineReducer(state, { type: 'tick', length });
    expect(state.index).toBe(1);
    state = timelineReducer(state, { type: 'toggle', length });
    expect(timelineReducer(state, { type: 'tick', length })).toBe(state);
    state = timelineReducer(state, { type: 'seek', length, index: 3 });
    expect(timelineReducer(state, { type: 'previous', length }).index).toBe(2);
    state = timelineReducer(state, { type: 'speed', speed: 4 });
    expect(timelineReducer(state, { type: 'start', length })).toEqual({ index: 0, playing: false, speed: 4, pace: 'guided' });
    const recorded = timelineReducer(state, { type: 'recorded' });
    expect(timelineReducer(recorded, { type: 'reset' }).pace).toBe('recorded');
    expect(timelineReducer(recorded, { type: 'speed', speed: 0.5 }).pace).toBe('guided');
  });

  it('reconstrói lista, variáveis e saída nos dois sentidos passando por checkpoints', () => {
    const base = { schemaVersion: 1, runId: 'test', scope: ['<module>'] } as const;
    const events: TraceEvent[] = Array.from({ length: 105 }, (_, seq) => ({
      ...base, scope: [...base.scope], seq, timeMs: seq, type: 'execution.line',
      payload: { locals: { values: [seq] }, omitted: false },
    }));
    events.push({ ...base, scope: [], seq: 105, timeMs: 105, type: 'output.stdout', payload: { text: 'ok' } });
    const replay = createReplay(events);
    expect(replay(105)).toMatchObject({ stdout: 'ok', array: { values: [104] } });
    expect(replay(40)).toMatchObject({ stdout: '', array: { values: [40] }, locals: { values: [40] } });
    expect(replay(89).locals.values).toEqual([89]);
    expect(replay(39).locals.values).toEqual([39]);
    expect(replay(0).locals.values).toEqual([0]);
  });
});
