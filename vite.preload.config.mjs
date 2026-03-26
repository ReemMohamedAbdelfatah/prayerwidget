import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: '.vite/build',
    emptyOutDir: false,
    rollupOptions: {
      input: 'src/preload.cjs',
      output: { format: 'cjs', entryFileNames: 'preload.cjs' }
    },
    target: 'node18'
  }
});
