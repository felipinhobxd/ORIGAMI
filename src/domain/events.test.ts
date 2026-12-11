import { describe, expect, it } from 'vitest';
import { bytes, clipText, limits, readEvent } from './events';

const runId = 'unit';
const base = { schemaVersion: 1, runId, scope: [], timeMs: 0 };
const started = readEvent({ ...base, seq: 0, type: 'execution.started', payload: {} }, runId)!;
const compared = {
  ...base, seq: 1, type: 'algorithm.compare', timeMs: 1,
  payload: { collectionId: 'values', values: [3, 1], leftIndex: 0, rightIndex: 1,
    operands: [3, 1], greater: true, locals: {}, omitted: false },
};

describe('contrato de eventos', () => {
  it('exige versão, execução, sequência e tempo monotônicos, com terminal único', () => {
    const second = readEvent(compared, runId, started);
    expect(second).toEqual(compared);
    expect(readEvent({ ...compared, seq: 2 }, runId, started)).toBeUndefined();
    expect(readEvent({ ...compared, schemaVersion: 2 }, runId, started)).toBeUndefined();
    expect(readEvent(compared, 'other', started)).toBeUndefined();
    const terminal = readEvent({ ...base, seq: 2, timeMs: 2, type: 'execution.completed', payload: {} }, runId, second)!;
    expect(terminal).toBeDefined();
    expect(readEvent({ ...compared, seq: 3, timeMs: 4 }, runId, terminal)).toBeUndefined();
    expect(readEvent({ ...compared, seq: 2, timeMs: 0.5 }, runId, second)).toBeUndefined();
  });

  it('recusa comparação ou troca incoerente com a lista', () => {
    expect(readEvent({ ...compared, payload: { ...compared.payload, greater: false } }, runId, started)).toBeUndefined();
    const swapped = { ...compared, type: 'algorithm.swap', payload: {
      ...compared.payload, values: [1, 3], before: [3, 1], after: [1, 3], operands: undefined, greater: undefined,
    } };
    expect(readEvent(swapped, runId, started)?.type).toBe('algorithm.swap');
    expect(readEvent({ ...swapped, payload: { ...swapped.payload, rightIndex: 5 } }, runId, started)).toBeUndefined();
  });

  it('limita bytes, profundidade e entradas Unicode', () => {
    const line = { ...base, seq: 1, type: 'execution.line' };
    expect(readEvent({ ...line, payload: { omitted: false, locals: { deep: [[[[5]]]] } } }, runId, started)).toBeUndefined();
    expect(readEvent({ ...line, payload: { omitted: false, locals: { cycle: { kind: 'reference' } } } }, runId, started)).toBeDefined();
    expect(readEvent({ ...line, payload: { omitted: false, locals: { text: '🚀'.repeat(300) } } }, runId, started)).toBeDefined();
    const huge = '🚀'.repeat(limits.eventBytes / 4);
    expect(readEvent({ ...line, type: 'output.stdout', payload: { text: huge } }, runId, started)).toBeUndefined();
    expect(clipText('abc🚀', 6)).toBe('abc');
    expect(bytes('abc🚀')).toBe(7);
  });
});
