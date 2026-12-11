import { limits } from '../domain/events';
import { pythonFileName } from '../domain/fileName';
import type { WorkFile } from './files';

export async function readPythonFiles(selected: File[], existing: WorkFile[]) {
  const usedNames = new Set(existing.map(({ name }) => name.toLowerCase()));
  const imported: WorkFile[] = [];
  const skipped: string[] = [];

  for (const file of selected) {
    const original = /\.py$/i.test(file.name) && pythonFileName(file.name);
    if (!original || file.size > limits.codeBytes) {
      skipped.push(file.name);
      continue;
    }

    try {
      const code = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      if (code.includes('\0')) {
        skipped.push(file.name);
        continue;
      }
      const stem = Array.from(original.slice(0, -3));
      let name = original;
      for (let index = 2; usedNames.has(name.toLowerCase()); index++) {
        const suffix = `_${index}`;
        name = stem.slice(0, 60 - suffix.length).join('') + suffix + '.py';
      }
      usedNames.add(name.toLowerCase());
      imported.push({ id: crypto.randomUUID(), name, code });
    } catch {
      skipped.push(file.name);
    }
  }

  return { imported, skipped };
}
