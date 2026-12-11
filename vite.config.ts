import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  worker: { format: 'es' },
  build: { rolldownOptions: { input: { lab: 'index.html', runtime: 'runtime.html' } } },
  test: { include: ['src/**/*.test.ts'] },
});
