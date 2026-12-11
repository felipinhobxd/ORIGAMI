import { copyFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const source = dirname(require.resolve('pyodide'));
const target = new URL('../public/pyodide/', import.meta.url);
await mkdir(target, { recursive: true });
const assets = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'pyodide-lock.json', 'python_stdlib.zip'];
await Promise.all(assets.map((file) => copyFile(join(source, file), new URL(file, target))));
