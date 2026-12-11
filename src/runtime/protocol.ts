import { z } from 'zod';
import { bytes, limits } from '../domain/events';
import { pythonFileNamePattern } from '../domain/fileName';

const header = {
  protocolVersion: z.literal(1),
  requestId: z.string().min(1).max(64),
};
export const requestSchema = z.discriminatedUnion('type', [
  z.object({ ...header, type: z.literal('runtime.initialize') }),
  z.object({ ...header, type: z.literal('execution.run'),
    code: z.string().max(limits.codeBytes).refine((code) => bytes(code) <= limits.codeBytes),
    file: z.string().regex(pythonFileNamePattern),
    maxEvents: z.int().min(2).max(limits.events),
    maxOutputBytes: z.int().min(1).max(limits.outputBytes),
  }),
]);
export type Request = z.infer<typeof requestSchema>;

export const responseSchema = z.discriminatedUnion('type', [
  z.object({ ...header, type: z.literal('runtime.ready') }),
  z.object({ ...header, type: z.literal('runtime.failed'), message: z.string().max(512) }),
  z.object({ ...header, type: z.literal('trace.batch'), events: z.array(z.unknown()).min(1).max(limits.batchEvents) }),
]);
export type Response = z.infer<typeof responseSchema>;
