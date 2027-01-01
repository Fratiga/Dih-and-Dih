import { defineConfig } from "vite";
import { resolve } from "node:path";

/* Compila solo el tablero de La Fractura (dist/fractura/tablero.js) sin vaciar dist ni recompilar las otras
   páginas, que llevan otras sesiones. El trozo de Phaser sale igual que con vite.config.ts (mismo nombre).
   Uso: npx vite build --config vite.fractura.config.ts */
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: false,
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      input: { "fractura-tablero": resolve(__dirname, "src/fractura/tablero.ts") },
      output: {
        entryFileNames: () => "fractura/tablero.js",
        manualChunks: (id: string) => (id.includes("node_modules/phaser") ? "phaser" : undefined),
      },
    },
  },
});
