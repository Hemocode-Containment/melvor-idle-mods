import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { defineConfig, type Plugin } from "vite";

const CATALOG_URL_MODULE_PATH = path.resolve(import.meta.dirname, "src/save/catalog-url.ts");
const CATALOG_ARCHIVE_PATH = path.resolve(import.meta.dirname, "static/catalog.json.gz.b64");

function readMinifiedCatalogJson(): string {
  const b64 = readFileSync(CATALOG_ARCHIVE_PATH, "utf8").replace(/\s+/g, "");
  return gunzipSync(Buffer.from(b64, "base64")).toString("utf8");
}

function minifiedCatalogPlugin(): Plugin {
  let isBuild = false;
  let minifiedSource = "";
  let hashedFileName = "";
  let emitted = false;

  function loadMinified(): { source: string; fileName: string } {
    if (!minifiedSource) {
      minifiedSource = readMinifiedCatalogJson();
      const hash = createHash("sha256").update(minifiedSource).digest("hex").slice(0, 10);
      hashedFileName = `assets/catalog-${hash}.json`;
    }
    return { source: minifiedSource, fileName: hashedFileName };
  }

  return {
    name: "cape-minified-catalog",
    configResolved(config) {
      isBuild = config.command === "build";
    },
    load(id) {
      if (path.resolve(id) !== CATALOG_URL_MODULE_PATH) return null;
      if (isBuild) {
        const { fileName } = loadMinified();
        const baseName = path.posix.basename(fileName);
        return `export const CATALOG_URL = new URL(/* @vite-ignore */ "./${baseName}", import.meta.url).href;`;
      }
      return `export const CATALOG_URL = new URL(/* @vite-ignore */ "/@cape-catalog.json", import.meta.url).href;`;
    },
    configureServer(server) {
      server.middlewares.use("/@cape-catalog.json", (_req, res) => {
        const raw = readMinifiedCatalogJson();
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(raw);
      });
    },
    generateBundle() {
      if (!isBuild || emitted) return;
      emitted = true;
      const { source, fileName } = loadMinified();
      this.emitFile({
        type: "asset",
        fileName,
        source,
      });
    },
  };
}

const nodeAliases = {
  "node:zlib": path.resolve(import.meta.dirname, "src/shims/node-zlib.ts"),
  "node:fs": path.resolve(import.meta.dirname, "src/shims/node-fs.ts"),
  "node:path": path.resolve(import.meta.dirname, "src/shims/node-path.ts"),
};

export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  publicDir: false,
  plugins: [minifiedCatalogPlugin()],
  build: {
    outDir: "dist",
    rollupOptions: {
      output: {
        assetFileNames: "assets/[name]-[hash][extname]",
        chunkFileNames: "assets/[name]-[hash].js",
        entryFileNames: "assets/[name]-[hash].js",
      },
    },
  },
  worker: {
    format: "es",
    rollupOptions: {
      output: {
        assetFileNames: "assets/[name]-[hash][extname]",
        chunkFileNames: "assets/[name]-[hash].js",
        entryFileNames: "assets/[name]-[hash].js",
      },
    },
  },
  resolve: {
    alias: nodeAliases,
    extensions: [".ts", ".js", ".json"],
  },
});
