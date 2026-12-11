import { Braces, Layers3, ScanLine } from 'lucide-react';
import type { TraceEvent } from '../domain/events';
import type { ReplayState } from '../domain/replay';
import { eventLabels } from '../i18n/catalog';
import { useLanguage } from '../i18n/Language';
import { formatValue } from './Visualizer';

export function Inspector({ state, event }: { state: ReplayState; event?: TraceEvent }) {
  const { t, number } = useLanguage();
  const entries = Object.entries(state.locals);
  return <aside className="panel inspector" aria-labelledby="inspector-heading">
    <div className="panel-head">
      <span className="panel-title"><ScanLine /><h2 id="inspector-heading">{t('inspector')}</h2></span>
    </div>
    <div className="inspector-body">
      <section className="inspect-section">
        <h3>{t('event')}</h3>
        {event ? <div className="event-detail">
          <strong>{t(eventLabels[event.type])}</strong>
          <code dir="ltr">{event.type}</code>
          {event.source && <code dir="ltr">{event.source.file}:{event.source.line}</code>}
          {event.type === 'algorithm.compare' && <code dir="ltr">{event.payload.operands.join(' > ')} → {event.payload.greater ? 'True' : 'False'}</code>}
          {event.type === 'algorithm.swap' && <code dir="ltr">[{event.payload.before.join(', ')}] → [{event.payload.after.join(', ')}]</code>}
          {event.type === 'execution.exception' && <code dir="auto">{event.payload.exception.name} · {event.payload.exception.message}</code>}
          {event.type === 'execution.failed' && event.payload.message &&
            <code dir="auto">{event.payload.name} · {event.payload.message}</code>}
          {event.type === 'execution.failed' && event.payload.traceback.length > 1 &&
            <ol className="frames" aria-label={t('traceback')}>
              {event.payload.traceback.map((source, index) => <li key={index}><code dir="ltr">{source.file}:{source.line}</code></li>)}
            </ol>}
        </div> : <div className="inspect-empty"><ScanLine /> {t('selectStep')}</div>}
      </section>
      <section className="inspect-section">
        <h3>{t('variables')} <span>{number.format(entries.length)}</span></h3>
        {entries.length ? <dl className="variables">
          {entries.map(([name, value]) => <div key={name}><dt><bdi>{name}</bdi></dt><dd dir="auto">{formatValue(value, t)}</dd></div>)}
        </dl> : <div className="inspect-empty"><Braces /> {t('noVariables')}</div>}
        {state.omitted && <p className="subtle">{t('partial')}</p>}
      </section>
      <section className="inspect-section">
        <h3>{t('stack')}</h3>
        {state.scope.length ? <ol className="frames">
          {state.scope.map((name, index) => <li key={index}><Layers3 size={13} /><code dir="ltr">{name}</code></li>)}
        </ol> : <div className="inspect-empty"><Layers3 /> {t('noCalls')}</div>}
      </section>
    </div>
  </aside>;
}

export function Console({ stdout, stderr }: Pick<ReplayState, 'stdout' | 'stderr'>) {
  const { t } = useLanguage();
  return <div className="console-body">
    <section><h3>stdout</h3><pre dir="auto">{stdout || t('noStdout')}</pre></section>
    <section className={stderr ? 'stderr' : ''}><h3>stderr</h3><pre dir="auto">{stderr || t('noStderr')}</pre></section>
  </div>;
}
