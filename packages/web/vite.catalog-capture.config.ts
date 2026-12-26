import path from "node:path";
import { defineConfig } from "vite";

// IIFE library build so the capture helper can be pasted into the Melvor Idle page console.
export default defineConfig({
  root: import.meta.dirname,
  resolve: {
    alias: {
      "node:zlib": path.resolve(import.meta.dirname, "src/shims/node-zlib.ts"),
      "node:fs": path.resolve(import.meta.dirname, "src/shims/node-fs.ts"),
      "node:path": path.resolve(import.meta.dirname, "src/shims/node-path.ts"),
    },
    extensions: [".ts", ".js", ".json"],
  },
  build: {
    outDir: "dist-catalog-capture",
    emptyOutDir: true,
    lib: {
      entry: path.resolve(import.meta.dirname, "src/save/catalog-capture.ts"),
      name: "CapeCatalogCapture",
      formats: ["iife"],
      fileName: () => "catalog-capture.js",
    },
  },
});
