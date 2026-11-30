import { defineConfig } from "vite";
import { resolve } from "node:path";

/* Brawl (docs/juego-de-pelea.md) se compila aparte en app/dist-brawl para no tocar app/dist, que compilan
   otras sesiones con su propio trabajo a medias: npx vite build --config vite.brawl.config.ts */
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist-brawl",
    emptyOutDir: true,
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      input: { brawl: resolve(import.meta.dirname, "brawl.html") },
      output: { manualChunks: (id: string) => (id.includes("node_modules/phaser") ? "phaser" : undefined) },
    },
  },
});
