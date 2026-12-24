import { defineConfig } from "vite";
import { resolve } from "node:path";

/* La Hueste de los Dados (docs/hueste.md) se compila aparte en app/dist-hueste para no tocar app/dist, que compilan
   otras sesiones con su propio trabajo a medias: npx vite build --config vite.hueste.config.ts */
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist-hueste",
    emptyOutDir: true,
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      input: { hueste: resolve(import.meta.dirname, "hueste.html") },
      output: { manualChunks: (id: string) => (id.includes("node_modules/phaser") ? "phaser" : undefined) },
    },
  },
});
