import { defineConfig } from "vite";

export default defineConfig({
  root: ".",
  publicDir: "assets",
  build: {
    outDir: ".vite/renderer/main_window",
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
