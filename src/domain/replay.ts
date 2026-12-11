import { isStructureEvent, type StructureEvent, type TraceEvent, type Value } from './events';

export type ReplayState = {
  locals: Record<string, Value>;
  omitted: boolean;
  scope: string[];
  array?: { name: string; values: Value[] };
  structure?: StructureEvent;
  stdout: string;
  stderr: string;
  comparisons: number;
  swaps: number;
};

const empty: ReplayState = {
  locals: {}, omitted: false, scope: [], stdout: '', stderr: '', comparisons: 0, swaps: 0,
};
const interval = 40;

function apply(state: ReplayState, event: TraceEvent): ReplayState {
  if (isStructureEvent(event)) {
    return {
      ...state, scope: event.scope, locals: event.payload.locals, omitted: event.payload.omitted,
      structure: event,
    };
  }
  switch (event.type) {
    case 'execution.line':
    case 'execution.call':
    case 'execution.return':
    case 'execution.exception': {
      const { locals, omitted } = event.payload;
      const entries = Object.entries(locals);
      const observed = entries.find(([name, value]) => name === 'values' && Array.isArray(value)) ??
        entries.find(([, value]) => Array.isArray(value));
      return {
        ...state, locals, omitted, scope: event.scope,
        array: observed && Array.isArray(observed[1])
          ? { name: observed[0], values: observed[1] } : undefined,
      };
    }
    case 'algorithm.compare':
    case 'algorithm.swap':
      return {
        ...state, scope: event.scope, locals: event.payload.locals, omitted: event.payload.omitted,
        array: { name: event.payload.collectionId, values: event.payload.values },
        structure: undefined,
        comparisons: state.comparisons + Number(event.type === 'algorithm.compare'),
        swaps: state.swaps + Number(event.type === 'algorithm.swap'),
      };
    case 'output.stdout': return { ...state, stdout: state.stdout + event.payload.text };
    case 'output.stderr': return { ...state, stderr: state.stderr + event.payload.text };
    case 'execution.completed': return { ...state, scope: [] };
    default: return state;
  }
}

export function playbackDelay(events: readonly TraceEvent[], index: number, speed: number) {
  const next = events[index + 1];
  return next ? (next.timeMs - events[index].timeMs) / speed : 0;
}

export function createReplay(events: readonly TraceEvent[]) {
  const checkpoints: ReplayState[] = [empty];
  let state = empty;
  events.forEach((event, index) => {
    state = apply(state, event);
    if ((index + 1) % interval === 0) checkpoints.push(state);
  });
  return (index: number) => {
    const count = Math.max(0, Math.min(index + 1, events.length));
    const checkpoint = Math.floor(count / interval);
    let state = checkpoints[checkpoint];
    for (let i = checkpoint * interval; i < count; i++) state = apply(state, events[i]);
    return state;
  };
}

export type TimelineState = { index: number; playing: boolean; speed: number };
export const initialTimeline: TimelineState = { index: 0, playing: false, speed: 1 };
export type TimelineAction =
  | { type: 'start' | 'end' | 'previous' | 'next' | 'tick' | 'toggle'; length: number }
  | { type: 'seek'; index: number; length: number }
  | { type: 'speed'; speed: number }
  | { type: 'reset' }
  | { type: 'pause' };

export function timelineReducer(state: TimelineState, action: TimelineAction): TimelineState {
  if (action.type === 'reset') return { ...initialTimeline, speed: state.speed };
  if (action.type === 'pause') return { ...state, playing: false };
  if (action.type === 'speed') return { ...state, speed: action.speed };
  const end = Math.max(0, action.length - 1);
  switch (action.type) {
    case 'start': return { ...state, index: 0, playing: false };
    case 'end': return { ...state, index: end, playing: false };
    case 'previous': return { ...state, index: Math.max(0, state.index - 1), playing: false };
    case 'next': return { ...state, index: Math.min(end, state.index + 1), playing: false };
    case 'seek': return { ...state, index: Math.max(0, Math.min(end, action.index)), playing: false };
    case 'tick': {
      if (!state.playing) return state;
      const index = Math.min(end, state.index + 1);
      return { ...state, index, playing: index < end };
    }
    case 'toggle':
      if (action.length < 2) return state;
      return { ...state, index: !state.playing && state.index >= end ? 0 : state.index, playing: !state.playing };
  }
}
