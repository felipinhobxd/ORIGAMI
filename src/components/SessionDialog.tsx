import { useEffect, useRef, useState } from 'react';
import { Download, FileJson, Upload, X } from 'lucide-react';
import { useLanguage } from '../i18n/Language';
import { readSessionFile, type Session } from '../storage/session';

export function SessionDialog({ fileCount, eventCount, onExport, onImport, onClose }: {
  fileCount: number;
  eventCount: number;
  onExport: () => string;
  onImport: (session: Session) => Promise<boolean>;
  onClose: () => void;
}) {
  const { t, number } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef(0);
  const [selected, setSelected] = useState<{ file: File; session: Session }>();
  const [reading, setReading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exported, setExported] = useState(false);
  const [error, setError] = useState<'sessionInvalid' | 'sessionExportFailed' | 'sessionImportFailed'>();

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => {
      request.current++;
      element.close();
    };
  }, []);

  function exportBackup() {
    setError(undefined);
    setExported(false);
    try {
      const text = onExport();
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `origami-session-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setExported(true);
    } catch {
      setError('sessionExportFailed');
    }
  }

  async function chooseFile(file: File) {
    const current = ++request.current;
    setSelected(undefined);
    setError(undefined);
    setReading(true);
    try {
      const session = await readSessionFile(file);
      if (current === request.current) setSelected({ file, session });
    } catch {
      if (current === request.current) setError('sessionInvalid');
    } finally {
      if (current === request.current) setReading(false);
    }
  }

  function sizeLabel(size: number) {
    const mib = size / (1024 * 1024);
    if (mib >= 1) return `${number.format(Number(mib.toFixed(1)))} MiB`;
    return `${number.format(Math.max(1, Math.round(size / 1024)))} KiB`;
  }

  return <dialog ref={dialog} className="file-dialog session-dialog" aria-labelledby="session-title"
    aria-describedby="session-intro" onCancel={(event) => {
      event.preventDefault();
      if (!importing) onClose();
    }}>
    <div className="session-heading">
      <h2 id="session-title">{t('sessionTitle')}</h2>
      <button type="button" className="icon-button" disabled={importing} aria-label={t('close')} onClick={onClose}><X size={16} /></button>
    </div>
    <p id="session-intro">{t('sessionIntro')}</p>

    <section className="session-section" aria-labelledby="export-session-heading">
      <h3 id="export-session-heading">{t('exportSession')}</h3>
      <p>{t('sessionContents', { files: number.format(fileCount), events: number.format(eventCount) })}</p>
      <p className="session-privacy">{t('sessionPrivacy')}</p>
      <div>
        <button type="button" className="run-button" disabled={importing} onClick={exportBackup}>
          <Download size={15} />{t('downloadSession')}
        </button>
      </div>
      {exported && <p role="status">{t('sessionExported')}</p>}
      {error === 'sessionExportFailed' && <p role="alert">{t(error)}</p>}
    </section>

    <section className="session-section" aria-labelledby="import-session-heading">
      <h3 id="import-session-heading">{t('importSession')}</h3>
      <label className="session-file-label">
        <FileJson size={16} aria-hidden="true" />
        <span>{t('sessionFile')}</span>
        <input type="file" accept=".json,application/json" disabled={reading || importing} onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void chooseFile(file);
        }} />
      </label>
      {reading && <p role="status">{t('sessionReading')}</p>}
      {selected && <div className="session-preview">
        <dl>
          <div><dt>{t('sessionFileName')}</dt><dd><bdi>{selected.file.name}</bdi></dd></div>
          <div><dt>{t('sessionSize')}</dt><dd>{sizeLabel(selected.file.size)}</dd></div>
          <div><dt>{t('sessionFiles')}</dt><dd>{number.format(selected.session.workspace.files.length)}</dd></div>
          <div><dt>{t('sessionEvents')}</dt><dd>{number.format(selected.session.execution?.events.length ?? 0)}</dd></div>
        </dl>
        <p>{t('sessionReplaceWarning')}</p>
        <button type="button" className="run-button danger-button" disabled={importing} onClick={async () => {
          setImporting(true);
          setError(undefined);
          const restored = await onImport(selected.session);
          if (restored) {
            onClose();
            return;
          }
          setError('sessionImportFailed');
          setImporting(false);
        }}>
          <Upload size={15} />{t(importing ? 'importingSession' : 'replaceSession')}
        </button>
      </div>}
      {error && error !== 'sessionExportFailed' && <p role="alert">{t(error)}</p>}
    </section>
  </dialog>;
}
