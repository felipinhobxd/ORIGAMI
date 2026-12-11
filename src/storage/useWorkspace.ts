import { useEffect, useRef, useState } from 'react';
import { examples, type Example } from '../examples';
import {
  addFiles, defaultWorkspace, deleteFile, fileFromExample, openWorkspaceDatabase, readWorkspace, rememberSelection, replaceWorkspace, saveFile, selectFile, type WorkFile, type Workspace,
} from './files';

export function useWorkspace() {
  const [workspace, setWorkspace] = useState(defaultWorkspace);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState(false);
  const [pendingWrites, setPendingWrites] = useState(0);
  const database = useRef<IDBDatabase | undefined>(undefined);
  const activeFile = workspace.files.find((file) => file.id === workspace.active);

  useEffect(() => {
    let active = true;
    let opened: IDBDatabase | undefined;
    async function initialize() {
      try {
        opened = await openWorkspaceDatabase();
        if (!active) {
          opened.close();
          return;
        }
        const saved = await readWorkspace(opened);
        if (!active) return;
        database.current = opened;
        setWorkspace(saved);
      } catch {
        if (active) setStorageError(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialize();
    return () => {
      active = false;
      database.current = undefined;
      opened?.close();
    };
  }, []);

  async function trackWrite(write: Promise<void>) {
    setPendingWrites((count) => count + 1);
    try {
      await write;
      return true;
    } catch {
      setStorageError(true);
      return false;
    } finally {
      setPendingWrites((count) => count - 1);
    }
  }

  function upsert(file: WorkFile, activate = false) {
    setWorkspace((current) => ({
      files: current.files.some(({ id }) => id === file.id)
        ? current.files.map((item) => item.id === file.id ? file : item)
        : [...current.files, file],
      active: activate ? file.id : current.active,
    }));
    const db = database.current;
    if (!db) return;
    const exists = workspace.files.some(({ id }) => id === file.id);
    const write = activate
      ? exists ? rememberSelection(db, file.id) : selectFile(db, file)
      : saveFile(db, file);
    void trackWrite(write);
  }

  function importFiles(imported: WorkFile[]) {
    const first = imported[0];
    if (!first) return;
    setWorkspace((current) => ({ files: [...current.files, ...imported], active: first.id }));
    const db = database.current;
    if (db) void trackWrite(addFiles(db, imported, first.id));
  }

  async function restoreWorkspace(next: Workspace) {
    const db = database.current;
    if (db && !(await trackWrite(replaceWorkspace(db, next)))) return false;
    setWorkspace(next);
    return true;
  }

  async function removeFile(file: WorkFile) {
    const fallback = files.find(({ id }) => id !== file.id)?.id ?? null;
    const db = database.current;
    if (db && !(await trackWrite(deleteFile(db, file.id, fallback)))) return false;
    setWorkspace((current) => ({
      files: current.files.filter(({ id }) => id !== file.id),
      active: current.active === file.id ? fallback : current.active,
    }));
    return true;
  }

  function openExample(key: Example) {
    const existing = workspace.files.find((file) => file.example === key);
    if (existing) {
      upsert(existing, true);
      return;
    }
    const original = examples[key].file;
    const used = new Set(workspace.files.map((file) => file.name.toLowerCase()));
    let name = original;
    for (let suffix = 2; used.has(name.toLowerCase()); suffix++) {
      name = `${original.slice(0, -3)}_${suffix}.py`;
    }
    upsert(fileFromExample(key, name), true);
  }

  const files = [...workspace.files].sort((first, second) => first.name.localeCompare(second.name));
  return { activeFile, files, loading, storageError, pendingWrites, upsert, openExample, importFiles, restoreWorkspace, removeFile };
}
