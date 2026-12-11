import { z } from 'zod';
import { bytes, isTerminal, limits, readEvent, type TraceEvent } from '../domain/events';
import { pythonFileNamePattern } from '../domain/fileName';
import { examples, type Example } from '../examples';
import type { TimelineState } from '../domain/replay';
import type { RunResult } from '../runtime/runner';
import type { Workspace } from './files';

export const sessionLimits = { bytes: 32 * 1024 * 1024, files: 100 } as const;
const statuses = ['completed', 'failed', 'timed_out', 'cancelled', 'truncated'] as const;
const problems = ['invalidSource', 'startupTimeout', 'workerFailed', 'invalidTrace', 'outputLimit'] as const;
const exampleIds = Object.keys(examples) as [Example, ...Example[]];

const fileSchema = z.strictObject({
  id: z.string().min(1).max(80),
  name: z.string().regex(pythonFileNamePattern),
  code: z.string().max(limits.codeBytes * 2)
    .refine((code) => bytes(code) <= limits.codeBytes && !code.includes('\0')),
  example: z.enum(exampleIds).optional(),
});
const timelineSchema = z.strictObject({
  index: z.int().nonnegative().max(limits.events),
  speed: z.union([z.literal(0.5), z.literal(1), z.literal(2), z.literal(4)]),
  pace: z.enum(['guided', 'recorded']),
});
const executionSchema = z.strictObject({
  fileId: z.string().min(1).max(80),
  status: z.enum(statuses),
  problem: z.enum(problems).optional(),
  events: z.array(z.unknown()).min(1).max(limits.events + 1),
  timeline: timelineSchema,
});
const sessionSchema = z.strictObject({
  format: z.literal('origami-session'),
  schemaVersion: z.literal(1),
  exportedAt: z.string().datetime(),
  workspace: z.strictObject({
    files: z.array(fileSchema).max(sessionLimits.files),
    active: z.string().min(1).max(80).nullable(),
  }),
  execution: executionSchema.optional(),
});

export type SessionExecution = {
  fileId: string;
  status: typeof statuses[number];
  problem?: RunResult['problem'];
  events: TraceEvent[];
  timeline: Omit<TimelineState, 'playing'>;
};
export type Session = {
  format: 'origami-session';
  schemaVersion: 1;
  exportedAt: string;
  workspace: Workspace;
  execution?: SessionExecution;
};

export function createSession(workspace: Workspace, current?: {
  fileId: string; result: RunResult; timeline: TimelineState;
}): Session {
  const session: Session = {
    format: 'origami-session', schemaVersion: 1, exportedAt: new Date().toISOString(),
    workspace: {
      files: workspace.files.map((file) => ({ ...file })),
      active: workspace.active,
    },
  };
  if (!current?.result.events.length) return session;
  const terminal = current.result.events.at(-1);
  const status = terminal?.type.startsWith('execution.') ? terminal.type.slice('execution.'.length) : '';
  if (!terminal || !isTerminal(terminal) || !statuses.includes(status as typeof statuses[number]) ||
      current.result.status !== status) {
    throw new Error('Only a finished, valid execution can be exported.');
  }
  session.execution = {
    fileId: current.fileId,
    status: current.result.status as typeof statuses[number],
    ...(current.result.problem && { problem: current.result.problem }),
    events: [...current.result.events],
    timeline: {
      index: current.timeline.index,
      speed: current.timeline.speed,
      pace: current.timeline.pace,
    },
  };
  return session;
}

export function serializeSession(workspace: Workspace, current?: {
  fileId: string; result: RunResult; timeline: TimelineState;
}) {
  const text = JSON.stringify(createSession(workspace, current));
  if (bytes(text) > sessionLimits.bytes || !parseSession(text)) {
    throw new Error('The session does not satisfy the export limits.');
  }
  return text;
}

export function parseSession(text: string): Session | undefined {
  if (!text || bytes(text) > sessionLimits.bytes) return;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return;
  }
  const parsed = sessionSchema.safeParse(raw);
  if (!parsed.success) return;
  const { workspace, execution } = parsed.data;
  const ids = new Set<string>();
  const names = new Set<string>();
  for (const file of workspace.files) {
    const name = file.name.toLowerCase();
    if (ids.has(file.id) || names.has(name)) return;
    ids.add(file.id);
    names.add(name);
  }
  if (workspace.active !== null && !ids.has(workspace.active)) return;
  if (workspace.files.length ? workspace.active === null : workspace.active !== null) return;

  const session: Session = {
    format: 'origami-session', schemaVersion: 1, exportedAt: parsed.data.exportedAt,
    workspace: { files: workspace.files, active: workspace.active },
  };
  if (!execution) return session;
  if (execution.fileId !== workspace.active) return;
  const activeFile = workspace.files.find(({ id }) => id === workspace.active);
  if (!activeFile) return;

  const first = z.object({ runId: z.string().min(1).max(64) }).safeParse(execution.events[0]);
  if (!first.success) return;
  const events: TraceEvent[] = [];
  let output = 0;
  for (const rawEvent of execution.events) {
    const event = readEvent(rawEvent, first.data.runId, events.at(-1));
    if (!event) return;
    const error = event.type === 'execution.failed' ? event.payload
      : event.type === 'execution.exception' ? event.payload.exception : undefined;
    if ((event.source && event.source.file !== activeFile.name) ||
        error?.traceback.some((source) => source.file !== activeFile.name)) return;
    if (event.type === 'output.stdout' || event.type === 'output.stderr') {
      output += bytes(event.payload.text);
      if (output > limits.outputBytes) return;
    }
    events.push(event);
  }
  const terminal = events.at(-1);
  if (!terminal || !isTerminal(terminal) || terminal.type !== `execution.${execution.status}` ||
      execution.timeline.index >= events.length) return;
  session.execution = {
    fileId: execution.fileId,
    status: execution.status,
    ...(execution.problem && { problem: execution.problem }),
    events,
    timeline: execution.timeline,
  };
  return session;
}

export async function readSessionFile(file: File): Promise<Session> {
  if (!file.size || file.size > sessionLimits.bytes) throw new Error('Invalid session file size.');
  const buffer = await file.arrayBuffer();
  const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  const session = parseSession(text);
  if (!session) throw new Error('Invalid session file.');
  return session;
}
