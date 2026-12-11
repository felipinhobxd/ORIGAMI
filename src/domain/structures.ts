import { z } from 'zod';

export const stackEvents = ['stack.create', 'stack.push', 'stack.pop', 'stack.peek', 'stack.size', 'stack.is_empty'] as const;
export const queueEvents = ['queue.create', 'queue.enqueue', 'queue.dequeue', 'queue.peek', 'queue.size', 'queue.is_empty'] as const;
export const linkedListEvents = [
  'linked_list.create', 'linked_list.append', 'linked_list.prepend', 'linked_list.insert',
  'linked_list.delete', 'linked_list.search', 'linked_list.traverse',
] as const;
export const structureEvents = [...stackEvents, ...queueEvents, ...linkedListEvents] as const;
export const structureCapacity = 24;
export const structureValueBytes = 192;

const id = z.int().positive();
const itemValue = z.union([z.null(), z.boolean(), z.number(), z.string().max(structureValueBytes)]);
const item = z.object({ id, value: itemValue, next: id.nullable().optional() });
const pointer = z.object({ from: id.nullable(), before: id.nullable(), after: id.nullable() });
export const structureState = z.object({
  collectionId: id,
  label: z.string().min(1).max(96),
  status: z.enum(['ok', 'empty', 'notFound', 'invalidIndex', 'invalidValue', 'capacity']),
  items: z.array(item).max(structureCapacity),
  affected: z.array(id).max(structureCapacity),
  changes: z.array(pointer).max(structureCapacity + 1),
  removed: item.extend({ index: z.int().nonnegative().max(structureCapacity - 1) }).optional(),
  index: z.int().optional(),
  argument: itemValue.optional(),
  result: itemValue.optional(),
});

export type StructureItem = z.infer<typeof item>;
export type StructureState = z.infer<typeof structureState>;
export type StructureType = typeof structureEvents[number];
export type StructureKind = 'stack' | 'queue' | 'linked_list';

export function structureKind(type: StructureType): StructureKind {
  if (type.startsWith('stack.')) return 'stack';
  if (type.startsWith('queue.')) return 'queue';
  return 'linked_list';
}

export function validStructure(type: StructureType, payload: StructureState) {
  const { items, affected, changes, removed } = payload;
  const live = new Set(items.map(({ id }) => id));
  if (live.size !== items.length || (removed && (live.has(removed.id) || removed.index > items.length)) ||
      new Set(affected).size !== affected.length ||
      affected.some((id) => !live.has(id) && id !== removed?.id)) return false;

  if (structureKind(type) !== 'linked_list') {
    return changes.length === 0 && items.every((item) => item.next === undefined) && removed?.next === undefined;
  }

  if (items.some((item, index) => item.next !== (items[index + 1]?.id ?? null)) ||
      (removed && removed.next === undefined)) return false;
  const targets = new Map<number | null, number | null>([[null, items[0]?.id ?? null]]);
  for (const node of items) targets.set(node.id, node.next ?? null);
  return new Set(changes.map(({ from }) => from)).size === changes.length &&
    changes.every(({ from, before, after }) => before !== after && targets.get(from) === after);
}
