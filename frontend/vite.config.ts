import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  // The finished interface becomes part of the Python program, which then needs no Node.js.
  build: { outDir: "../src/wing/web", emptyOutDir: true },
  // While developing, `npm run dev` passes requests on to a running `uv run wing`.
  server: { proxy: { "/api": { target: "http://127.0.0.1:8000", ws: true } } },
  // Otherwise style sheets are empty in tests, and the colors could not be checked.
  test: { css: true },
});
