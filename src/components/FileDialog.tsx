import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../i18n/Language';
import { pythonFileName } from '../domain/fileName';
import type { WorkFile } from '../storage/files';

export function DeleteFileDialog({ file, onClose, onDelete }: {
  file: WorkFile; onClose: () => void; onDelete: () => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState<'ready' | 'deleting' | 'failed'>('ready');

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    cancel.current?.focus();
    return () => element.close();
  }, []);

  return <dialog className="file-dialog" ref={dialog} aria-labelledby="delete-file-title"
    onCancel={(event) => { event.preventDefault(); if (state !== 'deleting') onClose(); }}>
    <h2 id="delete-file-title">{t('deleteFile')}</h2>
    <p>{t('confirmDelete', { name: `\u2068${file.name}\u2069` })}</p>
    {state === 'failed' && <p role="alert">{t('deleteFailed')}</p>}
    <div className="dialog-actions">
      <button ref={cancel} onClick={onClose} disabled={state === 'deleting'}>{t('dismiss')}</button>
      <button className="run-button danger-button" disabled={state === 'deleting'} onClick={async () => {
        setState('deleting');
        if (!(await onDelete())) setState('failed');
      }}>{t('deleteAction')}</button>
    </div>
  </dialog>;
}

export function FileDialog({ file, files, onClose, onSave }: {
  file?: WorkFile; files: WorkFile[]; onClose: () => void; onSave: (name: string) => void;
}) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(file?.name ?? '');
  const [submitted, setSubmitted] = useState(false);
  const name = pythonFileName(value);
  const duplicate = name && files.some((item) => item.id !== file?.id && item.name.toLowerCase() === name.toLowerCase());
  const error = name ? duplicate && t('fileExists') : t('invalidFileName');

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    input.current?.focus();
    input.current?.setSelectionRange(0, file ? file.name.length - 3 : 0);
    return () => element.close();
  }, [file]);

  return <dialog className="file-dialog" ref={dialog} onCancel={(event) => { event.preventDefault(); onClose(); }} aria-labelledby="file-dialog-title">
    <form onSubmit={(event) => {
      event.preventDefault();
      setSubmitted(true);
      if (name && !duplicate) onSave(name);
    }}>
      <h2 id="file-dialog-title">{t(file ? 'renameFile' : 'newFile')}</h2>
      <label>
        {t('fileName')}
        <input ref={input} value={value} dir="auto" placeholder="main.py"
          aria-describedby="file-hint" aria-invalid={Boolean(submitted && error)}
          onChange={(event) => setValue(event.target.value)} />
      </label>
      <p id="file-hint" role={submitted && error ? 'alert' : undefined}>
        {submitted && error ? error : t('fileExtension')}
      </p>
      <div className="dialog-actions">
        <button type="button" onClick={onClose}>{t('dismiss')}</button>
        <button type="submit" className="run-button">{t(file ? 'rename' : 'create')}</button>
      </div>
    </form>
  </dialog>;
}
