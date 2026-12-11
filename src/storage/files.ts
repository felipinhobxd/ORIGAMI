import { z } from 'zod';
import { examples, type Example } from '../examples';
import { pythonFileNamePattern } from '../domain/fileName';

const databaseName = 'origami-workspace';
const filesStore = 'files';
const preferencesStore = 'preferences';

const fileSchema = z.object({
  id: z.string().min(1),
  name: z.string().regex(pythonFileNamePattern),
  code: z.string(),
  example: z.string().optional().refine((value) => value === undefined || Object.hasOwn(examples, value)),
});

export type WorkFile = { id: string; name: string; code: string; example?: Example };
export type Workspace = { files: WorkFile[]; active: string | null };

export function fileFromExample(key: Example, name: string = examples[key].file): WorkFile {
  return { id: `example:${key}`, name, code: examples[key].code, example: key };
}

export function defaultWorkspace(): Workspace {
  const file = fileFromExample('bubble');
  return { files: [file], active: file.id };
}

export function openWorkspaceDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(filesStore, { keyPath: 'id' });
      request.result.createObjectStore(preferencesStore);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Workspace storage is blocked.'));
  });
}

export async function readWorkspace(db: IDBDatabase): Promise<Workspace> {
  const transaction = db.transaction([filesStore, preferencesStore], 'readonly');
  const filesRequest = transaction.objectStore(filesStore).getAll();
  const activeRequest = transaction.objectStore(preferencesStore).get('active');
  await transactionDone(transaction);
  const files = (filesRequest.result as unknown[]).flatMap((data) => {
    const parsed = fileSchema.safeParse(data);
    return parsed.success ? [parsed.data as WorkFile] : [];
  });
  if (!files.length && activeRequest.result === undefined) {
    const fresh = defaultWorkspace();
    await selectFile(db, fresh.files[0]);
    return fresh;
  }
  const active = files.find(({ id }) => id === activeRequest.result)?.id ?? files[0]?.id ?? null;
  return { files, active };
}

export function saveFile(db: IDBDatabase, file: WorkFile) {
  const transaction = db.transaction(filesStore, 'readwrite');
  const store = transaction.objectStore(filesStore);
  const existing = store.getKey(file.id);
  existing.onsuccess = () => {
    if (existing.result === undefined) transaction.abort();
    else store.put(file);
  };
  return transactionDone(transaction);
}

export function selectFile(db: IDBDatabase, file: WorkFile) {
  return addFiles(db, [file], file.id);
}

export function addFiles(db: IDBDatabase, files: WorkFile[], active: string) {
  const transaction = db.transaction([filesStore, preferencesStore], 'readwrite');
  const store = transaction.objectStore(filesStore);
  for (const file of files) store.put(file);
  transaction.objectStore(preferencesStore).put(active, 'active');
  return transactionDone(transaction);
}

export function replaceWorkspace(db: IDBDatabase, workspace: Workspace) {
  const transaction = db.transaction([filesStore, preferencesStore], 'readwrite');
  const store = transaction.objectStore(filesStore);
  store.clear();
  for (const file of workspace.files) store.put(file);
  transaction.objectStore(preferencesStore).put(workspace.active, 'active');
  return transactionDone(transaction);
}

export function deleteFile(db: IDBDatabase, id: string, fallback: string | null) {
  const transaction = db.transaction([filesStore, preferencesStore], 'readwrite');
  transaction.objectStore(filesStore).delete(id);
  const preferences = transaction.objectStore(preferencesStore);
  const active = preferences.get('active');
  active.onsuccess = () => {
    if (active.result === id || active.result === undefined) preferences.put(fallback, 'active');
  };
  return transactionDone(transaction);
}

export function rememberSelection(db: IDBDatabase, id: string) {
  const transaction = db.transaction(preferencesStore, 'readwrite');
  transaction.objectStore(preferencesStore).put(id, 'active');
  return transactionDone(transaction);
}

function transactionDone(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}
