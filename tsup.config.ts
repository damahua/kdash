import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['bin/kdash.ts'],
  format: ['esm'],
  target: 'node20',
  outDir: 'dist',
  clean: true,
  banner: {
    js: '#!/usr/bin/env node',
  },
  external: ['@kubernetes/client-node', 'react-devtools-core'],
});
