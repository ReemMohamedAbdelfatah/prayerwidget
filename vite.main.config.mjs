import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    outDir: '.vite/build',
    emptyOutDir: false,
    rollupOptions: {
      input: 'src/main.js',
      output: { format: 'cjs', entryFileNames: 'main.js' }
    },
    target: 'node18'
  }
});
