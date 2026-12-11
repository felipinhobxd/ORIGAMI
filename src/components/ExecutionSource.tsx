import { lazy, Suspense, useMemo } from 'react';
import { Code2 } from 'lucide-react';
import { isStructureEvent, type TraceEvent, type TraceSource } from '../domain/events';
import { useLanguage } from '../i18n/Language';

const CodeEditor = lazy(() => import('./CodeEditor').then((module) => ({ default: module.CodeEditor })));

export function ExecutionSource({ code, source, events, onSeek }: {
  code: string; source?: TraceSource; events: readonly TraceEvent[]; onSeek: (index: number) => void;
}) {
  const { t, number } = useLanguage();
  const observedLines = useMemo(() => {
    const lines = new Map<number, { index: number; semantic: boolean }>();
    events.forEach((event, index) => {
      if (!event.source) return;
      const semantic = isStructureEvent(event) || event.type === 'algorithm.compare' || event.type === 'algorithm.swap';
      const prior = lines.get(event.source.line);
      if (!prior || (!prior.semantic && semantic)) lines.set(event.source.line, { index, semantic });
    });
    return [...lines.entries()].sort(([first], [second]) => first - second);
  }, [events]);

  return <section className="panel execution-source" aria-labelledby="execution-source-heading">
    <div className="panel-head">
      <span className="panel-title"><Code2 /><h2 id="execution-source-heading">{t('executionSource')}</h2></span>
      <select value={source?.line ?? ''} aria-label={t('jumpToLine')} disabled={!observedLines.length}
        onChange={(event) => {
          const match = observedLines.find(([line]) => line === Number(event.target.value));
          if (match) onSeek(match[1].index);
        }}>
        <option value="" disabled>{t('jumpToLine')}</option>
        {observedLines.map(([line]) => <option key={line} value={line}>{t('sourceLine', { line: number.format(line) })}</option>)}
      </select>
    </div>
    <Suspense fallback={<div className="editor-loading">{t('loadingEditor')}</div>}>
      <CodeEditor code={code} source={source} locked readOnly revealSource label={t('executionSource')} />
    </Suspense>
  </section>;
}
