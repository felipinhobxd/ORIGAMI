import { z } from 'zod';
import { pythonFileNamePattern } from './fileName';
import { structureCapacity, structureEvents, structureState, structureValueBytes, validStructure } from './structures';

export const limits = {
  codeBytes: 16_384, startupMs: 30_000, timeoutMs: 2500,
  events: 2200, eventBytes: 12_288, batchEvents: 16, batchBytes: 65_536,
  outputBytes: 8192, depth: 3, items: 24, snapshotBytes: 4096, scopes: 12,
  structureCapacity, structureValueBytes,
} as const;

export type Value = null | boolean | number | string | Value[] |
  { kind: 'unsupported' | 'truncated' | 'reference' } |
  { kind: 'dict'; entries: [Value, Value][] };

const marker = z.object({ kind: z.enum(['unsupported', 'truncated', 'reference']) });
const unicodeText = (max: number) => z.string().max(max * 2).refine((text) => Array.from(text).length <= max);
const scalar = z.union([z.null(), z.boolean(), z.number(), unicodeText(512), marker]);
function valueAt(depth: number): z.ZodType<Value> {
  if (depth === 0) return scalar;
  const child = valueAt(depth - 1);
  return z.union([scalar, z.array(child).max(limits.items),
    z.object({ kind: z.literal('dict'), entries: z.array(z.tuple([child, child])).max(limits.items) })]);
}

const source = z.object({
  file: z.string().regex(pythonFileNamePattern),
  line: z.int().positive(),
  range: z.object({ column: z.int().nonnegative(), endLine: z.int().positive(), endColumn: z.int().nonnegative() }).optional(),
}).refine(({ line, range }) => !range || range.endLine > line ||
  (range.endLine === line && range.endColumn > range.column));
const location = {
  source: source.optional(),
  scope: z.array(unicodeText(120)).max(limits.scopes),
};
const envelope = {
  schemaVersion: z.literal(1),
  runId: z.string().min(1).max(64),
  seq: z.int().nonnegative().max(limits.events),
  timeMs: z.number().nonnegative(),
  ...location,
};
const locals = z.record(unicodeText(120), valueAt(limits.depth))
  .refine((values) => Object.keys(values).length <= limits.items);
const observation = z.object({ locals, omitted: z.boolean() });
const error = z.object({
  name: unicodeText(120),
  message: unicodeText(512),
  traceback: z.array(source).max(limits.scopes),
});
const generic = observation.extend({ exception: error.optional() });
const list = z.array(z.number()).max(limits.items);
const operation = observation.extend({
  collectionId: unicodeText(120).refine((id) => id.length > 0),
  leftIndex: z.int().nonnegative(),
  rightIndex: z.int().nonnegative(),
  values: list,
});
const pair = z.tuple([z.number(), z.number()]);

const eventSchema = z.discriminatedUnion('type', [
  z.object({ ...envelope, type: z.literal('execution.started'), payload: z.object({}) }),
  z.object({ ...envelope, type: z.enum(['execution.call', 'execution.line', 'execution.return']), payload: observation }),
  z.object({ ...envelope, type: z.literal('execution.exception'), payload: generic.required({ exception: true }) }),
  z.object({ ...envelope, type: z.literal('algorithm.compare'), payload: operation.extend({
    operands: pair, greater: z.boolean(),
  }) }),
  z.object({ ...envelope, type: z.literal('algorithm.swap'), payload: operation.extend({
    before: pair, after: pair,
  }) }),
  z.object({ ...envelope, type: z.enum(structureEvents), payload: observation.extend(structureState.shape) })
    .superRefine(({ type, payload }, context) => {
      if (!validStructure(type, payload)) {
        context.addIssue({ code: 'custom', message: 'Invalid structure state or pointer transition.' });
      }
    }),
  z.object({ ...envelope, type: z.enum(['output.stdout', 'output.stderr']), payload: z.object({ text: z.string().max(limits.outputBytes) }) }),
  z.object({ ...envelope, type: z.enum(['execution.completed', 'execution.cancelled', 'execution.timed_out']), payload: z.object({}) }),
  z.object({ ...envelope, type: z.literal('execution.truncated'), payload: z.object({ reason: z.enum(['events', 'output', 'payload']) }) }),
  z.object({ ...envelope, type: z.literal('execution.failed'), payload: error }),
]).superRefine((event, context) => {
  const { type, payload } = event;
  if (type !== 'algorithm.compare' && type !== 'algorithm.swap') return;
  const { values, leftIndex, rightIndex } = payload;
  const left = values[leftIndex];
  const right = values[rightIndex];
  if (left === undefined || right === undefined || leftIndex === rightIndex ||
      (type === 'algorithm.compare'
        ? left !== payload.operands[0] || right !== payload.operands[1] || payload.greater !== (left > right)
        : left !== payload.after[0] || right !== payload.after[1] ||
          payload.before[0] !== right || payload.before[1] !== left)) {
    context.addIssue({ code: 'custom', message: 'Operation does not match the list state.' });
  }
});

export type TraceEvent = z.infer<typeof eventSchema>;
export type TraceSource = z.infer<typeof source>;
export type StructureEvent = Extract<TraceEvent, { type: typeof structureEvents[number] }>;
export function isStructureEvent<T extends { type: string; payload: unknown }>(event: T): event is T & StructureEvent {
  return structureEventTypes.has(event.type);
}
const structureEventTypes = new Set<string>(structureEvents);
export type TerminalEvent = Extract<TraceEvent, { type: `execution.${'completed' | 'cancelled' | 'timed_out' | 'failed' | 'truncated'}` }>;
export type RunStatus = 'idle' | 'loading' | 'running' | 'completed' | 'failed' | 'timed_out' | 'cancelled' | 'truncated';

const terminalTypes = new Set<string>([
  'execution.completed', 'execution.cancelled', 'execution.timed_out', 'execution.failed', 'execution.truncated',
]);
export const isTerminal = (event: TraceEvent): event is TerminalEvent => terminalTypes.has(event.type);
const encoder = new TextEncoder();
export const bytes = (value: string) => encoder.encode(value).byteLength;

export function readEvent(raw: unknown, runId: string, previous?: TraceEvent): TraceEvent | undefined {
  const result = eventSchema.safeParse(raw);
  if (!result.success) return;
  const event = result.data;
  if (bytes(JSON.stringify(event)) > limits.eventBytes || event.runId !== runId ||
      event.seq !== (previous ? previous.seq + 1 : 0) || event.timeMs < (previous?.timeMs ?? 0) ||
      (previous && (isTerminal(previous) || event.type === 'execution.started')) ||
      (!previous && event.type !== 'execution.started' && !isTerminal(event)) ||
      (!isTerminal(event) && event.seq >= limits.events)) return;
  return event;
}

export function clipText(value: string, maxBytes: number): string {
  let length = 0;
  let end = 0;
  for (const character of value) {
    length += bytes(character);
    if (length > maxBytes) break;
    end += character.length;
  }
  return value.slice(0, end);
}
