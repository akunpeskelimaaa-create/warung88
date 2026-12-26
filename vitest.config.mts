import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    // shortcut: belum ada test sampai Fase 2; hapus passWithNoTests saat test pertama dibuat
    passWithNoTests: true,
  },
});
