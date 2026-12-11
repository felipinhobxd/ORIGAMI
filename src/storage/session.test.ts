import { describe, expect, it } from 'vitest';
import { limits, readEvent, type TraceEvent } from '../domain/events';
import { initialTimeline } from '../domain/replay';
import { createSession, parseSession, readSessionFile, serializeSession, sessionLimits } from './session';
import type { Workspace } from './files';

const workspace: Workspace = {
  files: [
    { id: 'example:bubble', name: 'bubble_sort.py', code: 'print("olá 🚀")', example: 'bubble' },
    { id: 'draft', name: 'rascunho.py', code: 'value = 42\nprint(value)' },
  ],
  active: 'draft',
};

function events(): TraceEvent[] {
  const base = { schemaVersion: 1, runId: 'session-test', scope: [] } as const;
  const started = readEvent({ ...base, seq: 0, timeMs: 0, type: 'execution.started', payload: {} }, base.runId)!;
  const output = readEvent({ ...base, seq: 1, timeMs: 2, type: 'output.stdout', payload: { text: '42\n' } }, base.runId, started)!;
  const completed = readEvent({ ...base, seq: 2, timeMs: 3, type: 'execution.completed', payload: {} }, base.runId, output)!;
  return [started, output, completed];
}

function completedSession() {
  return createSession(workspace, {
    fileId: 'draft', result: { status: 'completed', events: events() },
    timeline: { ...initialTimeline, index: 1, speed: 2, pace: 'recorded' },
  });
}

describe('session backup', () => {
  it('round-trips files, selection, trace, and timeline without resuming playback', () => {
    const original = completedSession();
    const restored = parseSession(serializeSession(workspace, {
      fileId: 'draft', result: { status: 'completed', events: events() },
      timeline: { ...initialTimeline, index: 1, speed: 2, pace: 'recorded' },
    }));
    expect(restored).toMatchObject({ ...original, exportedAt: expect.any(String) });
    expect(restored?.execution?.timeline).toEqual({ index: 1, speed: 2, pace: 'recorded' });
    expect(restored?.execution?.timeline).not.toHaveProperty('playing');
    expect(parseSession(JSON.stringify(createSession(workspace)))?.execution).toBeUndefined();
  });

  it('rejects unsupported versions, duplicate files, invalid selection, and oversized source', () => {
    const original = completedSession();
    expect(parseSession(JSON.stringify({ ...original, schemaVersion: 2 }))).toBeUndefined();
    expect(parseSession(JSON.stringify({ ...original, format: 'other' }))).toBeUndefined();

    const duplicateId = structuredClone(original);
    duplicateId.workspace.files.push({ ...duplicateId.workspace.files[0], name: 'other.py' });
    expect(parseSession(JSON.stringify(duplicateId))).toBeUndefined();
    const duplicateName = structuredClone(original);
    duplicateName.workspace.files.push({ ...duplicateName.workspace.files[1], id: 'another', name: 'RASCUNHO.py' });
    expect(parseSession(JSON.stringify(duplicateName))).toBeUndefined();

    const selection = structuredClone(original);
    selection.workspace.active = 'missing';
    expect(parseSession(JSON.stringify(selection))).toBeUndefined();
    const noSelection = createSession(workspace);
    noSelection.workspace.active = null;
    expect(parseSession(JSON.stringify(noSelection))).toBeUndefined();
    const source = structuredClone(original);
    source.workspace.files[0].code = 'a'.repeat(limits.codeBytes + 1);
    expect(parseSession(JSON.stringify(source))).toBeUndefined();
    expect(parseSession('{not json')).toBeUndefined();
  });

  it('rejects an incoherent trace, terminal status, or timeline position', () => {
    const sequence = completedSession();
    sequence.execution!.events[0].seq = 4;
    expect(parseSession(JSON.stringify(sequence))).toBeUndefined();

    const missingTerminal = completedSession();
    missingTerminal.execution!.events.pop();
    expect(parseSession(JSON.stringify(missingTerminal))).toBeUndefined();

    const status = completedSession();
    status.execution!.status = 'failed';
    expect(parseSession(JSON.stringify(status))).toBeUndefined();

    const timeline = completedSession();
    timeline.execution!.timeline.index = 99;
    expect(parseSession(JSON.stringify(timeline))).toBeUndefined();

    const detached = completedSession();
    detached.execution!.fileId = 'example:bubble';
    expect(parseSession(JSON.stringify(detached))).toBeUndefined();

    const wrongSource = completedSession();
    wrongSource.execution!.events[0].source = { file: 'other.py', line: 1 };
    expect(parseSession(JSON.stringify(wrongSource))).toBeUndefined();
  });

  it('enforces the combined output limit while validating imported events', () => {
    const session = completedSession();
    const execution = session.execution!;
    const [started, , completed] = execution.events;
    execution.events = [
      started,
      { ...started, seq: 1, timeMs: 1, type: 'output.stdout', payload: { text: 'a'.repeat(5000) } },
      { ...started, seq: 2, timeMs: 2, type: 'output.stdout', payload: { text: 'b'.repeat(5000) } },
      { ...completed, seq: 3, timeMs: 3 },
    ];
    expect(parseSession(JSON.stringify(session))).toBeUndefined();
  });

  it('checks export limits and rejects invalid UTF-8 files', async () => {
    const tooMany = Array.from({ length: sessionLimits.files + 1 }, (_, index) => ({
      id: `file-${index}`, name: `file-${index}.py`, code: '',
    }));
    expect(() => serializeSession({ files: tooMany, active: 'file-0' })).toThrow();
    await expect(readSessionFile(new File([new Uint8Array([0xff])], 'invalid.json'))).rejects.toThrow();
  });
});
