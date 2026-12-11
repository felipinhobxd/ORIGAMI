import { ArrowRight, Layers3 } from 'lucide-react';
import { type StructureEvent, type TraceEvent } from '../domain/events';
import { structureKind } from '../domain/structures';
import { eventLabel, type Message } from '../i18n/catalog';
import { useLanguage } from '../i18n/Language';
import { formatValue } from './Visualizer';

const notices = {
  empty: 'structureEmpty', notFound: 'structureNotFound', invalidIndex: 'structureInvalidIndex',
  invalidValue: 'structureInvalidValue', capacity: 'structureCapacity',
} satisfies Record<Exclude<StructureEvent['payload']['status'], 'ok'>, Message>;

const nodeName = (id: number | null) => id === null ? 'NULL' : '#' + id;

export function StructureVisualizer({ observed, current }: { observed: StructureEvent; current?: TraceEvent }) {
  const { t, number } = useLanguage();
  const kind = structureKind(observed.type);
  const { collectionId, label, items } = observed.payload;
  const active = current === observed ? observed.payload : undefined;
  const linked = kind === 'linked_list';
  const stack = kind === 'stack';
  const nodes = stack ? [...items].reverse() : items;
  const changes = new Set(active?.changes.map(({ from }) => from));
  const insertion = ['push', 'enqueue', 'append', 'prepend', 'insert'].includes(observed.type.split('.')[1]);
  const matched = observed.type === 'linked_list.search' && typeof active?.result === 'number'
    ? items[active.result]?.id : undefined;
  const arrow = (from: number | null) => <ArrowRight key={changes.has(from) ? observed.seq : 'steady'}
    className={changes.has(from) ? 'pointer-arrow rewired' : 'pointer-arrow'} aria-hidden="true" size={19} />;

  return <div className="stage-body structure-stage">
    <div className="stage-meta">
      <span className="mono"><Layers3 size={14} /><bdi>{label}</bdi></span>
      <span className="mono">{t('count', { count: number.format(items.length) })}</span>
    </div>
    <div className={`structure-scroll ${stack ? 'structure-vertical' : ''}`} dir="ltr" tabIndex={0}
      role="group" aria-label={t(kind)} data-collection={collectionId}>
      {nodes.length || linked ? <ol className="structure-nodes">
        {linked && <li className="structure-marker"><span>HEAD</span>{arrow(null)}</li>}
        {nodes.map((node, index) => {
          const highlighted = active?.affected.includes(node.id);
          const effect = highlighted ? insertion ? 'inserted' : 'queried' : '';
          const pointers = linked ? [] : stack ? (index === 0 ? ['TOP'] : []) :
            [index === 0 ? 'FRONT' : '', index === nodes.length - 1 ? 'REAR' : ''].filter(Boolean);
          return <li key={node.id} className="structure-segment">
            <div className={`structure-node ${node.id === matched ? 'matched' : ''}`} data-item-id={node.id}>
              <span className="structure-endpoints">{pointers.join(' / ')}</span>
              <code key={highlighted ? observed.seq : 'idle'} className={effect} dir="auto">{formatValue(node.value, t)}</code>
              {linked && <small>{nodeName(node.id)}</small>}
            </div>
            {linked && arrow(node.id)}
          </li>;
        })}
        {linked && <li className="structure-marker">NULL</li>}
      </ol> : <div className="structure-empty">
        <span className="structure-marker">{stack ? 'TOP → NULL' : 'FRONT / REAR → NULL'}</span>
        <span>{t('structureEmpty')}</span>
      </div>}
    </div>
    <div className="structure-operation">
      {active && <div className="structure-summary">
        <strong>{eventLabel(observed, t)}</strong>
        {active.argument !== undefined && <code dir="auto">{formatValue(active.argument, t)}</code>}
        {active.status !== 'ok' && <span>{t(notices[active.status])}</span>}
        {active.result !== undefined && <span>{t('structureResult')} <code dir="ltr">{formatValue(active.result, t)}</code></span>}
        {active.removed && <span className="structure-removed" key={observed.seq}>
          {t('structureRemoved')} <code dir="auto">{formatValue(active.removed.value, t)}</code>
          {linked && <> <code>{nodeName(active.removed.id)}</code></>}
        </span>}
      </div>}
      {!!active?.changes.length && <div className="structure-links">
        <strong>{t('structureLinks')}</strong>
        <ul aria-label={t('structureLinks')} dir="ltr">
          {active.changes.map(({ from, before, after }) =>
            <li key={from ?? 'head'}>{from === null ? 'HEAD' : nodeName(from)} · {nodeName(before)} → {nodeName(after)}</li>)}
        </ul>
      </div>}
    </div>
  </div>;
}
