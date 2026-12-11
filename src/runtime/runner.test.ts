import { afterEach, describe, expect, it, vi } from 'vitest';
import { limits } from '../domain/events';
import { startRun } from './runner';
import type { Request } from './protocol';

class WorkerDouble {
  onmessage?: (message: { data: unknown }) => void;
  onerror?: () => void;
  postMessage = vi.fn<(request: Request) => void>();
  terminate = vi.fn();
  send(data: object) {
    const requestId = this.postMessage.mock.calls[0][0].requestId;
    this.onmessage?.({ data: { protocolVersion: 1, requestId, ...data } });
  }
}

afterEach(() => { vi.useRealTimers(); });

describe('runner', () => {
  it('não inicia Python antes de ready e encerra o worker no timeout de execução', () => {
    vi.useFakeTimers();
    const worker = new WorkerDouble();
    const update = vi.fn();
    startRun('while True: pass', 'main.py', update, () => worker as unknown as Worker, { timeoutMs: 50 });
    expect(worker.postMessage.mock.calls.map(([message]) => message.type)).toEqual(['runtime.initialize']);
    worker.send({ type: 'runtime.ready', requestId: 'stale' });
    expect(update).toHaveBeenLastCalledWith({ status: 'loading', events: [] });
    worker.send({ type: 'runtime.ready' });
    expect(worker.postMessage.mock.calls[1][0].type).toBe('execution.run');
    vi.advanceTimersByTime(50);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenLastCalledWith({ status: 'timed_out', events: [expect.objectContaining({ type: 'execution.timed_out' })] });
  });

  it('cancela a inicialização e ignora mensagens posteriores', () => {
    const worker = new WorkerDouble();
    const update = vi.fn();
    const cancel = startRun('print(1)', 'main.py', update, () => worker as unknown as Worker);
    cancel();
    worker.send({ type: 'runtime.ready' });
    expect(worker.terminate).toHaveBeenCalledTimes(1);
    expect(worker.postMessage).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenLastCalledWith({ status: 'cancelled', events: [expect.objectContaining({ type: 'execution.cancelled' })] });
  });

  it('fecha o worker se a inicialização não responder', () => {
    vi.useFakeTimers();
    const worker = new WorkerDouble();
    const update = vi.fn();
    startRun('print(1)', 'main.py', update, () => worker as unknown as Worker, { startupMs: 50 });
    vi.advanceTimersByTime(50);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenLastCalledWith({
      status: 'failed', problem: 'startupTimeout', events: [expect.objectContaining({
        type: 'execution.failed', payload: expect.objectContaining({ message: 'Pyodide took too long to load.' }),
      })],
    });
  });

  it('limita o tamanho da fonte antes de criar o worker', () => {
    const buildWorker = vi.fn();
    const update = vi.fn();
    startRun('é'.repeat(limits.codeBytes), 'main.py', update, buildWorker);
    expect(buildWorker).not.toHaveBeenCalled();
    expect(update).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'failed' }));
  });

  it('preserva eventos válidos e registra falha diante de um lote inválido', () => {
    const worker = new WorkerDouble();
    const update = vi.fn();
    startRun('print(1)', 'main.py', update, () => worker as unknown as Worker);
    worker.send({ type: 'runtime.ready' });
    const runId = worker.postMessage.mock.calls[0][0].requestId;
    const started = { schemaVersion: 1, runId, seq: 0, timeMs: 0, scope: [], type: 'execution.started', payload: {} };
    worker.send({ type: 'trace.batch', events: [started] });
    worker.send({ type: 'trace.batch', events: [{ ...started, seq: 3 }] });
    expect(update).toHaveBeenLastCalledWith({
      status: 'failed', problem: 'invalidTrace', events: [started, expect.objectContaining({ seq: 1, type: 'execution.failed' })],
    });
  });
});
