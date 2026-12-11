import { lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Activity, ArrowDown, ArrowUpRight, Braces, ChartNoAxesColumnIncreasing, CircleAlert, Code2, FileCode2, FileJson, FolderOpen, LayoutGrid, LoaderCircle, Pencil, Play, Plus, RotateCcw, Square, Terminal, Trash2, Upload } from 'lucide-react';
import { DeleteFileDialog, FileDialog } from './components/FileDialog';
import { Console, Inspector } from './components/Inspector';
import { Timeline } from './components/Timeline';
import { Visualizer } from './components/Visualizer';
import { ExecutionSource } from './components/ExecutionSource';
import { StructureVisualizer } from './components/StructureVisualizer';
import { VisualizerLibrary } from './components/VisualizerLibrary';
import { SessionDialog } from './components/SessionDialog';
import type { CodeEditorHandle } from './components/CodeEditor';
import { limits, type RunStatus } from './domain/events';
import { createReplay, initialTimeline, playbackDelay, timelineReducer } from './domain/replay';
import { structureKind } from './domain/structures';
import { examples, type Example } from './examples';
import { startRun, type RunResult } from './runtime/runner';
import { LanguagePicker, useLanguage } from './i18n/Language';
import { ThemeToggle } from './theme/Theme';
import { useWorkspace } from './storage/useWorkspace';
import type { WorkFile } from './storage/files';
import { readPythonFiles } from './storage/importPython';
import { serializeSession, type Session } from './storage/session';

const CodeEditor = lazy(() => import('./components/CodeEditor').then((module) => ({ default: module.CodeEditor })));

const initialRun: RunResult = { status: 'idle', events: [] };
const reasons = { events: 'eventsLimit', output: 'outputLimit', payload: 'payloadLimit' } as const;
export default function App() {
  const { t, number } = useLanguage();
  const { activeFile, files, loading, storageError, pendingWrites, upsert, openExample, importFiles, restoreWorkspace, removeFile } = useWorkspace();
  const code = activeFile?.code ?? '';
  const file = activeFile?.name;
  const example = activeFile?.example;
  const [result, setResult] = useState(initialRun);
  const [runStatus, setRunStatus] = useState<RunStatus>('idle');
  const [fileDialog, setFileDialog] = useState<'create' | 'rename' | 'delete' | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] = useState<{ count: number; skipped: string[] }>();
  const [createdFile, setCreatedFile] = useState<string>();
  const [timeline, dispatch] = useReducer(timelineReducer, initialTimeline);
  const cancel = useRef<(() => void) | undefined>(undefined);
  const editorApi = useRef<CodeEditorHandle | undefined>(undefined);
  const executing = useRef(false);
  const picker = useRef<HTMLInputElement>(null);
  const libraryButton = useRef<HTMLButtonElement>(null);
  const sessionButton = useRef<HTMLButtonElement>(null);
  const resultsPanel = useRef<HTMLElement>(null);
  const newFileButton = useRef<HTMLButtonElement>(null);
  const focusAfterDelete = useRef(false);
  const mounted = useRef(true);
  const busy = runStatus === 'loading' || runStatus === 'running';
  const locked = loading || busy || importing;
  const showResults = result.status !== 'idle';
  const replay = useMemo(() => createReplay(result.events), [result.events]);
  const state = replay(timeline.index);
  const event = result.events[timeline.index];
  const terminal = result.events.at(-1);

  useEffect(() => { document.title = `ORIGAMI — ${t('lab')}`; }, [t]);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; cancel.current?.(); };
  }, []);
  useEffect(() => { executing.current = busy; }, [busy]);
  useEffect(() => {
    if (!focusAfterDelete.current || fileDialog) return;
    focusAfterDelete.current = false;
    newFileButton.current?.focus({ preventScroll: true });
  }, [fileDialog, activeFile]);
  useEffect(() => {
    if (!timeline.playing) return;
    const timer = window.setTimeout(() => dispatch({ type: 'tick', length: result.events.length }),
      playbackDelay(result.events, timeline.index, timeline.speed, timeline.pace));
    return () => window.clearTimeout(timer);
  }, [timeline.playing, timeline.index, timeline.speed, timeline.pace, result.events]);

  const run = useCallback(() => {
    if (locked || executing.current || !file) return;
    const source = editorApi.current?.readCode() ?? code;
    executing.current = true;
    if (activeFile && source !== code) upsert({ ...activeFile, code: source });
    dispatch({ type: 'pause' });
    cancel.current = startRun(source, file, (next) => {
      if (!mounted.current) return;
      setRunStatus(next.status);
      if (next.status === 'loading' || next.status === 'running') return;
      setResult(next);
      // Show the result immediately. Playback can restart from the first event.
      if (next.events.length) dispatch({ type: 'end', length: next.events.length });
    });
  }, [locked, code, file]);

  function clearResults() {
    setResult(initialRun);
    setRunStatus('idle');
    dispatch({ type: 'reset' });
  }

  function changeCode(next: string) {
    if (locked || executing.current || !activeFile) return;
    upsert({ ...activeFile, code: next });
    clearResults();
  }

  function openFile(next: WorkFile) {
    if (next.id === activeFile?.id) return;
    upsert(next, true);
    setCreatedFile(undefined);
    clearResults();
  }

  function chooseExample(next: Example) {
    const alreadyOpen = files.find((item) => item.example === next);
    if (alreadyOpen && alreadyOpen.id === activeFile?.id) return;
    openExample(next);
    setCreatedFile(undefined);
    clearResults();
  }

  function closeLibrary() {
    setLibraryOpen(false);
    requestAnimationFrame(() => libraryButton.current?.focus({ preventScroll: true }));
  }

  function closeSession() {
    setSessionOpen(false);
    requestAnimationFrame(() => sessionButton.current?.focus({ preventScroll: true }));
  }

  function exportSession() {
    const workspace = { files, active: activeFile?.id ?? null };
    return serializeSession(workspace, activeFile && result.events.length
      ? { fileId: activeFile.id, result, timeline }
      : undefined);
  }

  async function importSession(session: Session) {
    if (!(await restoreWorkspace(session.workspace))) return false;
    setCreatedFile(undefined);
    setImportReport(undefined);
    dispatch({ type: 'reset' });
    if (!session.execution) {
      setResult(initialRun);
      setRunStatus('idle');
      return true;
    }
    const execution = session.execution;
    const restored: RunResult = {
      status: execution.status,
      events: execution.events,
      ...(execution.problem && { problem: execution.problem }),
    };
    setResult(restored);
    setRunStatus(execution.status);
    dispatch({ type: 'speed', speed: execution.timeline.speed });
    if (execution.timeline.pace === 'recorded') dispatch({ type: 'recorded' });
    dispatch({ type: 'seek', index: execution.timeline.index, length: execution.events.length });
    return true;
  }

  function commitFileName(name: string) {
    if (fileDialog === 'rename') {
      if (activeFile && name !== file) {
        upsert({ ...activeFile, name });
        clearResults();
      }
    } else {
      const newFile = { id: crypto.randomUUID(), name, code: `# ${t('welcomeFile')}\n\n` };
      upsert(newFile, true);
      setCreatedFile(newFile.id);
      clearResults();
    }
    setFileDialog(null);
  }

  async function importFromDevice(selected: File[]) {
    if (locked || !selected.length) return;
    setImporting(true);
    try {
      const { imported, skipped } = await readPythonFiles(selected, files);
      if (imported.length) {
        importFiles(imported);
        setCreatedFile(undefined);
        clearResults();
      }
      setImportReport({ count: imported.length, skipped });
    } finally {
      setImporting(false);
    }
  }

  async function confirmDelete() {
    if (!activeFile || !(await removeFile(activeFile))) return false;
    setCreatedFile(undefined);
    clearResults();
    // Restore focus only after the modal has unmounted and released its focus trap.
    focusAfterDelete.current = true;
    setFileDialog(null);
    return true;
  }

  const source = event?.source ?? (event === terminal && terminal?.type === 'execution.completed'
    ? result.events.at(-2)?.source : undefined);
  const issue = result.problem
    ? t(result.problem, { limit: number.format(limits.codeBytes) })
    : terminal?.type === 'execution.failed'
    ? `${terminal.payload.name}${terminal.payload.message ? ' · ' + terminal.payload.message : ''}`
    : terminal?.type === 'execution.truncated' ? t(reasons[terminal.payload.reason])
    : result.status === 'timed_out' ? t('timeoutDetail')
    : result.status === 'cancelled' ? t('cancelDetail') : '';

  return <div className="app">
    <header className="topbar">
      <div className="top-inner">
        <div className="wordmark"><img src={import.meta.env.BASE_URL + 'origami.svg'} alt="" width="32" height="32" /><span>ORIGAMI</span></div>
        <span className="header-label">{t('lab')}</span>
        <span className="local"><span className="signal" /> {t('local')}</span>
        <LanguagePicker />
        <ThemeToggle />
      </div>
    </header>
    <main>
      <div className="intro">
        <div>
          <p className="eyebrow"><Activity size={14} /> {t('pythonLab')}</p>
          <h1>{t('headline')}<span aria-hidden="true">.</span></h1>
          <p className="intro-copy">{t('intro')}</p>
        </div>
      </div>
      {storageError && <div className="notice" role="alert"><CircleAlert size={17} /><span>{t('storageError')}</span></div>}
      <div className="editor-workspace">
        <aside className="panel file-panel" aria-labelledby="files-heading">
          <div className="panel-head">
            <span className="panel-title"><FolderOpen /><h2 id="files-heading">{t('files')}</h2></span>
            <button ref={newFileButton} className="new-file" disabled={locked} onClick={() => setFileDialog('create')}><Plus size={15} />{t('newFile')}</button>
          </div>
          <ul className="file-list">
            {files.map((item) => <li key={item.id}>
              <button type="button" disabled={locked} aria-current={item.id === activeFile?.id ? 'true' : undefined}
                onClick={() => openFile(item)} title={item.name}><FileCode2 size={15} /><bdi>{item.name}</bdi></button>
            </li>)}
          </ul>
          <div className="example-picker">
            <input ref={picker} type="file" accept=".py" multiple hidden onChange={(event) => {
              const selected = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = '';
              void importFromDevice(selected);
            }} />
            <button ref={libraryButton} className="new-file library-button" disabled={locked}
              onClick={() => setLibraryOpen(true)} aria-haspopup="dialog">
              <LayoutGrid size={15} />{t('visualizerLibrary')}
            </button>
            <button ref={sessionButton} className="new-file session-button" disabled={locked || pendingWrites > 0}
              onClick={() => setSessionOpen(true)} aria-haspopup="dialog">
              <FileJson size={15} />{t('session')}
            </button>
            <button className="new-file import-button" disabled={locked} onClick={() => picker.current?.click()}>
              <Upload size={15} />{t(importing ? 'importingFiles' : 'importFiles')}
            </button>
            <select value="" aria-label={t('example')} disabled={locked}
              onChange={(event) => chooseExample(event.target.value as Example)}>
              <option value="" disabled>{t('examples')}</option>
              {(Object.keys(examples) as Example[]).map((key) => <option key={key} value={key}>{t(key)}</option>)}
            </select>
          </div>
          {importReport && <div className="import-report" role="status">
            {importReport.count > 0 && <p>{t('importedFiles', { count: number.format(importReport.count) })}</p>}
            {importReport.skipped.length > 0 && <p>{t('skippedFiles', { names: importReport.skipped.join(', ') })}</p>}
          </div>}
        </aside>
        <section className="panel editor" aria-label={t('editor')}>
          <div className="panel-head">
            <span className="panel-title"><Code2 /><h2>{t('editor')}</h2></span>
            <div className="run-area">
              <span className={`run-state ${runStatus}`} role="status">
                {busy ? <LoaderCircle size={15} className="spinner" /> : <span className="signal" />}
                {loading ? t('executingFile') : t(runStatus)}
              </span>
              <button className="run-button" disabled={loading || importing || !activeFile} onClick={busy ? () => cancel.current?.() : run}
                title={busy ? t('stop') : `${t('run')} (Ctrl/⌘ + Enter)`}>
                {busy ? <Square size={15} /> : <Play size={16} fill="currentColor" />}
                {t(busy ? 'stop' : 'run')}
              </button>
            </div>
          </div>
          <div className="progress-slot">{busy && <div className="run-progress" role="progressbar" aria-label={t(runStatus)} />}</div>
          {activeFile && <div className="file-tab">
            <Braces size={14} /><bdi title={file}>{file}</bdi>
            <button className="icon-button" disabled={locked} title={t('renameFile')} aria-label={t('renameFile')}
              onClick={() => setFileDialog('rename')}><Pencil size={14} /></button>
            {example && <button className="icon-button" disabled={locked || code === examples[example].code}
              title={t('restore')} aria-label={t('restore')} onClick={() => changeCode(examples[example].code)}><RotateCcw size={14} /></button>}
            <button className="icon-button delete-file" disabled={locked} title={t('deleteFile')} aria-label={t('deleteFile')}
              onClick={() => setFileDialog('delete')}><Trash2 size={14} /></button>
            {!loading && !storageError && <span className="save-state" role="status">{t(pendingWrites ? 'savingFile' : 'savedFile')}</span>}
            {showResults && <button className="results-jump" onClick={() => {
              resultsPanel.current?.focus({ preventScroll: true });
              resultsPanel.current?.scrollIntoView({ block: 'start' });
            }}>{t('viewResults')} <ArrowDown size={13} /></button>}
          </div>}
          <Suspense fallback={<div className="editor-loading" role="status">{t('loadingEditor')}</div>}>
            {!loading && activeFile && <CodeEditor key={activeFile.id} code={code} source={source} locked={busy || importing} onChange={changeCode} onRun={run}
              handle={editorApi} focusOnOpen={createdFile === activeFile.id} />}
            {!loading && !activeFile && <p className="empty-editor">{t('emptyEditor')}</p>}
          </Suspense>
        </section>
      </div>
      {showResults && <section ref={resultsPanel} id="execution-results" className="execution-results" aria-labelledby="results-heading" tabIndex={-1}>
        <h2 id="results-heading">{t('results')}</h2>
        {issue && <div className="notice" role="alert"><CircleAlert size={17} /><span>{issue}
          {terminal?.source && <> · <bdi><code>{terminal.source.file}:{terminal.source.line}</code></bdi></>}</span></div>}
        <div className="results-grid">
          <ExecutionSource code={code} source={source} events={result.events}
            onSeek={(index) => dispatch({ type: 'seek', index, length: result.events.length })} />
          <section className="panel stage" aria-labelledby="stage-heading">
            <div className="panel-head">
              <span className="panel-title"><ChartNoAxesColumnIncreasing /><h2 id="stage-heading">{t('visualization')}</h2></span>
              {state.structure && <span className="panel-tag">{t(structureKind(state.structure.type))}</span>}
              {!state.structure && (state.array || state.scope.length > 1) && <span className="panel-tag">{t(state.array ? 'arrayState' : 'callStack')}</span>}
            </div>
            {state.structure
              ? <StructureVisualizer observed={state.structure} current={event} />
              : <Visualizer state={state} event={event} recursive={!state.array && (example === 'factorial' || state.scope.length > 1)} />}
          </section>
          <Timeline events={result.events} state={timeline} dispatch={dispatch} />
          <Inspector state={state} event={event} />
          <section className="panel console" aria-labelledby="console-heading">
            <div className="panel-head">
              <span className="panel-title"><Terminal /><h2 id="console-heading">{t('console')}</h2></span>
            </div>
            <Console stdout={state.stdout} stderr={state.stderr} />
          </section>
        </div>
      </section>}
      {(fileDialog === 'create' || fileDialog === 'rename') && <FileDialog file={fileDialog === 'rename' ? activeFile : undefined} files={files}
        onClose={() => setFileDialog(null)} onSave={commitFileName} />}
      {fileDialog === 'delete' && activeFile && <DeleteFileDialog file={activeFile} onClose={() => setFileDialog(null)} onDelete={confirmDelete} />}
      {libraryOpen && <VisualizerLibrary onClose={closeLibrary} onChoose={(next) => {
        chooseExample(next);
        closeLibrary();
      }} />}
      {sessionOpen && <SessionDialog fileCount={files.length} eventCount={result.events.length}
        onExport={exportSession} onImport={importSession} onClose={closeSession} />}
      <footer>
        <span>ORIGAMI</span>
        <a href={import.meta.env.BASE_URL + 'runtime.html'}>{t('about')} <ArrowUpRight size={13} /></a>
      </footer>
    </main>
  </div>;
}
