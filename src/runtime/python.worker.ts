import type { PyodideInterface } from 'pyodide';
import { bytes, clipText, limits } from '../domain/events';
import instrumentation from './instrumentation.py?raw';
import structures from './structures.py?raw';
import { requestSchema, type Response } from './protocol';

const port = self as unknown as {
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  postMessage: (response: Response) => void;
};
let runtime: PyodideInterface | undefined;
let runId: string | undefined;
let used = false;
type WithoutEnvelope<T> = T extends Response ? Omit<T, 'protocolVersion' | 'requestId'> : never;

port.onmessage = async ({ data }) => {
  const parsed = requestSchema.safeParse(data);
  if (!parsed.success) return;
  const request = parsed.data;
  const send = (message: WithoutEnvelope<Response>) =>
    port.postMessage({ ...message, protocolVersion: 1, requestId: request.requestId });
  try {
    if (request.type === 'runtime.initialize') {
      if (runId) return;
      runId = request.requestId;
      const indexURL = new URL(import.meta.env.BASE_URL + 'pyodide/', self.location.origin).href;
      const moduleUrl = new URL('pyodide.mjs', indexURL).href;
      const { loadPyodide } = await import(/* @vite-ignore */ moduleUrl) as typeof import('pyodide');
      runtime = await loadPyodide({ indexURL, packageBaseUrl: indexURL, jsglobals: Object.create(null) });
      send({ type: 'runtime.ready' });
      return;
    }
    if (!runtime || runId !== request.requestId || used) return;
    used = true;
    let batch: unknown[] = [];
    let size = 2;
    function flush() {
      if (batch.length) send({ type: 'trace.batch', events: batch });
      batch = [];
      size = 2;
    }
    runtime.globals.set('origami_record', (raw: string) => {
      const eventSize = bytes(raw) + 1;
      if (size + eventSize > limits.batchBytes) flush();
      batch.push(JSON.parse(raw));
      size += eventSize;
      if (batch.length >= limits.batchEvents || raw.includes('"seq":0,')) flush();
    });
    runtime.globals.set('origami_config', JSON.stringify({ ...request, limits, code: undefined }));
    runtime.globals.set('origami_code', request.code);
    runtime.globals.set('origami_structures', structures);
    try {
      runtime.runPython(instrumentation);
    } finally {
      flush();
    }
  } catch (error) {
    send({ type: 'runtime.failed', message: clipText(
      error instanceof Error ? error.message : 'The Python runtime failed.', 480,
    ) });
  }
};
