import { Layers3, ListOrdered } from 'lucide-react';
import type { TraceEvent, Value } from '../domain/events';
import type { ReplayState } from '../domain/replay';
import type { Translate } from '../i18n/catalog';
import { useLanguage } from '../i18n/Language';

export function formatValue(value: Value, t: Translate): string {
  if (value === null) return 'None';
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) return '[' + value.map((item) => formatValue(item, t)).join(', ') + ']';
  switch (value.kind) {
    case 'truncated': return t('limitedValue');
    case 'reference': return t('referenceValue');
    case 'unsupported': return t('unsupportedValue');
    case 'dict': return '{' + value.entries.map(([key, val]) => formatValue(key, t) + ': ' + formatValue(val, t)).join(', ') + '}';
  }
}

export function Visualizer({ state, event, recursive }: {
  state: ReplayState; event?: TraceEvent; recursive: boolean;
}) {
  const { t, number } = useLanguage();
  const array = state.array;
  const semantic = event?.type === 'algorithm.compare' || event?.type === 'algorithm.swap' ? event : undefined;
  const numeric = array?.values.every((value) => typeof value === 'number') ?? false;
  const numbers = numeric ? array!.values as number[] : [];
  const magnitude = Math.max(1, ...numbers.map(Math.abs));
  const hasNegative = numbers.some((value) => value < 0);

  return <div className="stage-body">
    <div className="stage-meta">
      <span className="mono"><span className="signal" /><bdi>{array ? array.name : t(recursive ? 'calls' : 'list')}</bdi></span>
      {array && <span className="mono">{t('count', { count: number.format(array.values.length) })}</span>}
    </div>
    {array?.values.length ? <div className="array-scroll" dir="ltr">
      {numeric ? <div className={`bars ${hasNegative ? 'signed' : ''}`} role="group" aria-label={t('namedList', { name: array.name })} style={{ minWidth: numbers.length * 34 }}>
        <svg className="chart-defs" aria-hidden="true">
          <defs><linearGradient id="bar-gradient" x2="0%" y2="100%">
            <stop stopColor="var(--bar-start)" /><stop offset="100%" stopColor="var(--bar-end)" />
          </linearGradient></defs>
        </svg>
        {numbers.map((value, index) => {
          const active = semantic && [semantic.payload.leftIndex, semantic.payload.rightIndex].includes(index);
          return <div className={`bar-column ${active ? semantic.type.split('.')[1] : ''}`} key={index} role="img"
            aria-label={[t('indexValue', { index: number.format(index), value }), active && t(semantic.type === 'algorithm.swap' ? 'swap' : 'compare')].filter(Boolean).join(' · ')}>
            <div className="bar-track">
              <div className={`bar-fill ${value < 0 ? 'negative' : ''}`}
                style={{ height: `${Math.max(2, Math.abs(value) / magnitude * (hasNegative ? 46 : 86))}%` }}>
                <svg width="100%" height="100%" aria-hidden="true"><rect width="100%" height="100%" /></svg>
                <span title={String(value)}>{String(value).length > 7 ? value.toExponential(1) : value}</span>
              </div>
            </div>
            <span className="bar-index">{index}</span>
          </div>;
        })}
      </div> : <ol className="value-tiles" aria-label={t('namedList', { name: array.name })}>
        {array.values.map((value, index) => <li key={index}><small>{index}</small><code dir="auto">{formatValue(value, t)}</code></li>)}
      </ol>}
    </div> : recursive && state.scope.length ? <ol className="call-visual" aria-label={t('observedStack')}>
      {state.scope.map((name, index) => <li key={index}><Layers3 size={15} /><code dir="ltr">{name}</code></li>)}
    </ol> : <div className="stage-empty">
      <span className="empty-icon">{recursive ? <Layers3 size={25} /> : <ListOrdered size={26} />}</span>
      <strong>{t(array ? 'emptyList' : 'noList')}</strong>
      <span>{array ? <bdi>{array.name}</bdi> : t('otherSteps')}</span>
    </div>}
    <div className="stage-footer">
      <span><i /> {t('observedList')}</span>
      <span><i className="compare" /> {t('compare')}</span>
      <span><i className="swap" /> {t('swap')}</span>
    </div>
  </div>;
}
