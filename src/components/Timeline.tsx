import { ChevronLeft, ChevronRight, FastForward, Pause, Play, Rewind } from 'lucide-react';
import type { Dispatch } from 'react';
import type { TraceEvent } from '../domain/events';
import type { TimelineAction, TimelineState } from '../domain/replay';
import { eventLabel } from '../i18n/catalog';
import { useLanguage } from '../i18n/Language';

export function Timeline({ events, state, dispatch }: {
  events: readonly TraceEvent[]; state: TimelineState; dispatch: Dispatch<TimelineAction>;
}) {
  const { t, number } = useLanguage();
  const length = events.length;
  const end = Math.max(0, length - 1);
  const current = events[state.index];
  const range = length > 1 ? (100 * state.index) / end : 0;
  const currentStep = number.format(length ? state.index + 1 : 0);
  const total = number.format(length);
  return <section className="timeline panel" aria-labelledby="timeline-heading">
    <div className="timeline-top">
      <div>
        <h2 id="timeline-heading">{t('timeline')}</h2>
        <span className="subtle">{current ? eventLabel(current, t) : t('afterRun')}</span>
      </div>
      <output className="step-counter" aria-label={t('currentStep')} dir="ltr">
        <strong>{currentStep}</strong><span>/</span>{total}
      </output>
    </div>
    <input dir="ltr" aria-label={t('position')} aria-valuetext={length ? t('stepOf', { current: currentStep, total }) : t('noEvents')}
      className="scrubber" type="range" min="0" max={end} value={state.index}
      style={{ background: `linear-gradient(to right, var(--timeline-progress) ${range}%, var(--scrubber-bg) ${range}%)` }}
      disabled={length < 2} onChange={(event) => dispatch({ type: 'seek', index: Number(event.target.value), length })} />
    <div className="timeline-bottom">
      <div className="transport" role="group" aria-label={t('playback')} dir="ltr">
        <button aria-label={t('start')} title={t('start')} disabled={!state.index} onClick={() => dispatch({ type: 'start', length })}><Rewind /></button>
        <button aria-label={t('previous')} title={t('previous')} disabled={!state.index} onClick={() => dispatch({ type: 'previous', length })}><ChevronLeft /></button>
        <button className="play" aria-label={t(state.playing ? 'pause' : 'play')} title={t(state.playing ? 'pause' : 'play')}
          disabled={length < 2} onClick={() => dispatch({ type: 'toggle', length })}>{state.playing ? <Pause /> : <Play />}</button>
        <button aria-label={t('next')} title={t('next')} disabled={state.index >= end} onClick={() => dispatch({ type: 'next', length })}><ChevronRight /></button>
        <button aria-label={t('end')} title={t('end')} disabled={state.index >= end} onClick={() => dispatch({ type: 'end', length })}><FastForward /></button>
      </div>
      <label className="speed"><span>{t('speed')}</span>
        <select aria-label={t('speed')} value={state.pace === 'recorded' ? 'recorded' : state.speed} onChange={(event) => {
          const value = event.target.value;
          dispatch(value === 'recorded' ? { type: 'recorded' } : { type: 'speed', speed: Number(value) });
        }}>
          {[0.5, 1, 2, 4].map((speed) => <option key={speed} value={speed}>{number.format(speed)}×</option>)}
          <option value="recorded">{t('recordedTiming')}</option>
        </select>
      </label>
    </div>
  </section>;
}
