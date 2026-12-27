import path from "node:path";
import { defineConfig } from "vite";

// IIFE library build so the checkpoint generator can be pasted into the Melvor Idle page console.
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
    outDir: "dist-checkpoints",
    emptyOutDir: true,
    lib: {
      entry: path.resolve(import.meta.dirname, "src/save/checkpoints/generate.ts"),
      name: "CapeCheckpoints",
      formats: ["iife"],
      fileName: () => "checkpoints.js",
    },
  },
});
