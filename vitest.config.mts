import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // "server-only" falla fuera de Next; en los tests no hace falta.
      "server-only": fileURLToPath(new URL("./src/tests/vacio.ts", import.meta.url)),
    },
  },
});
