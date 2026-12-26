import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const distDir = path.resolve(process.cwd(), "packages/web/dist");
const assetsDir = path.join(distDir, "assets");
const indexHtml = path.join(distDir, "index.html");
const unhashedCatalog = path.join(distDir, "catalog.json");
const forbiddenNodeImport = /node:(zlib|fs|path)/;

if (!existsSync(indexHtml)) {
  console.error("Missing packages/web/dist/index.html");
  process.exit(1);
}

if (existsSync(unhashedCatalog)) {
  console.error("Unexpected unhashed packages/web/dist/catalog.json");
  process.exit(1);
}

if (!existsSync(assetsDir)) {
  console.error("Missing packages/web/dist/assets directory");
  process.exit(1);
}

function listFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

const topLevelCatalogs = readdirSync(assetsDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && /^catalog-.*\.json$/.test(entry.name))
  .map((entry) => path.relative(process.cwd(), path.join(assetsDir, entry.name)));

if (topLevelCatalogs.length === 0) {
  console.error("Missing content-hashed catalog asset under packages/web/dist/assets/catalog-*.json");
  process.exit(1);
}

for (const filePath of listFiles(assetsDir)) {
  const content = readFileSync(filePath, "utf8");
  if (forbiddenNodeImport.test(content)) {
    console.error(`Found forbidden node:* import in browser bundle: ${path.relative(process.cwd(), filePath)}`);
    process.exit(1);
  }
}

for (const catalogPath of topLevelCatalogs) {
  console.log(catalogPath);
}
