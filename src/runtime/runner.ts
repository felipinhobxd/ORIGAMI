import { bytes, clipText, isTerminal, limits, readEvent, type RunStatus, type TraceEvent } from '../domain/events';
import { requestSchema, responseSchema, type Request } from './protocol';

type RunProblem = 'invalidSource' | 'startupTimeout' | 'workerFailed' | 'invalidTrace' | 'outputLimit';
export type RunResult = { status: RunStatus; events: readonly TraceEvent[]; problem?: RunProblem };
type Options = { timeoutMs?: number; startupMs?: number; maxEvents?: number; maxOutputBytes?: number };

export function startRun(
  code: string, file: string, update: (result: RunResult) => void,
  createWorker = () => new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' }),
  options: Options = {},
) {
  const requestId = crypto.randomUUID();
  const header = { protocolVersion: 1, requestId } as const;
  const run = requestSchema.safeParse({
    ...header, type: 'execution.run', code, file,
    maxEvents: options.maxEvents ?? limits.events, maxOutputBytes: options.maxOutputBytes ?? limits.outputBytes,
  });
  const events: TraceEvent[] = [];
  let worker: Worker | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let phase: 'loading' | 'running' | 'finished' = 'loading';
  let startedAt = performance.now();

  function finish(type: 'failed' | 'timed_out' | 'cancelled' | 'received', message = '', problem?: RunProblem) {
    if (phase === 'finished') return;
    phase = 'finished';
    clearTimeout(timer);
    worker?.terminate();
    if (type !== 'received') {
      const last = events.at(-1);
      const event = readEvent({
        schemaVersion: 1, runId: requestId, seq: events.length,
        timeMs: Math.max(last?.timeMs ?? 0, performance.now() - startedAt),
        scope: last?.scope ?? [], source: last?.source, type: `execution.${type}`,
        payload: type === 'failed' ? { name: 'Runtime', message: clipText(message, 500), traceback: [] } : {},
      }, requestId, last);
      if (event) events.push(event);
    }
    update({ status: events.at(-1)?.type.split('.')[1] as RunStatus ?? 'failed', events, ...(problem && { problem }) });
  }

  const cancel = () => finish('cancelled');
  if (!run.success || run.data.type !== 'execution.run') {
    finish('failed', `Invalid code or parameters. The source limit is ${limits.codeBytes} bytes.`, 'invalidSource');
    return cancel;
  }
  const request = run.data;

  let outputBytes = 0;
  try {
    worker = createWorker();
    update({ status: 'loading', events: [] });
    worker.onmessage = ({ data }: MessageEvent<unknown>) => {
      if (phase === 'finished') return;
      const result = responseSchema.safeParse(data);
      if (!result.success) return finish('failed', 'Invalid worker response.', 'invalidTrace');
      const response = result.data;
      if (response.requestId !== requestId) return;
      if (response.type === 'runtime.failed') return finish('failed', response.message, 'workerFailed');
      if (response.type === 'runtime.ready') {
        if (phase !== 'loading') return finish('failed', 'Duplicate initialization.', 'invalidTrace');
        phase = 'running';
        startedAt = performance.now();
        clearTimeout(timer);
        timer = setTimeout(() => finish('timed_out'), options.timeoutMs ?? limits.timeoutMs);
        update({ status: 'running', events: [] });
        worker?.postMessage(request);
        return;
      }
      if (phase !== 'running' || bytes(JSON.stringify(response.events)) > limits.batchBytes) {
        return finish('failed', 'Invalid event batch.', 'invalidTrace');
      }
      const batch: TraceEvent[] = [];
      for (const raw of response.events) {
        const event = readEvent(raw, requestId, batch.at(-1) ?? events.at(-1));
        if (!event || (!isTerminal(event) && event.seq >= request.maxEvents) ||
            (isTerminal(event) && batch.length !== response.events.length - 1)) {
          return finish('failed', 'Invalid event sequence.', 'invalidTrace');
        }
        if (event.type === 'output.stdout' || event.type === 'output.stderr') {
          outputBytes += bytes(event.payload.text);
          if (outputBytes > request.maxOutputBytes) return finish('failed', 'Output limit exceeded.', 'outputLimit');
        }
        batch.push(event);
      }
      events.push(...batch);
      if (isTerminal(batch[batch.length - 1])) finish('received');
    };
    worker.onerror = () => finish('failed', 'The Python worker failed.', 'workerFailed');
    worker.onmessageerror = () => finish('failed', 'Could not read the worker message.', 'invalidTrace');
    timer = setTimeout(() => finish('failed', 'Pyodide took too long to load.', 'startupTimeout'), options.startupMs ?? limits.startupMs);
    worker.postMessage({ ...header, type: 'runtime.initialize' } satisfies Request);
  } catch {
    finish('failed', 'Could not start the Python worker.', 'workerFailed');
  }
  return cancel;
}
