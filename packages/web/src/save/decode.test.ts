import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { zlibSync } from "fflate";
import { inflateSync as browserInflateSync } from "../shims/node-zlib.ts";
import { MAX_RAW_SAVE_CHARS, decodeSave } from "./decode.ts";

// Vitest runs from the repo root under happy-dom (import.meta.url is not a file: URL).
const EXAMPLE_SAVE_PATH = resolve(process.cwd(), "example_save.txt");

describe("decodeSave", () => {
  // example_save.txt is a local (untracked) fixture; skip in CI or when absent.
  it.skipIf(process.env.CI === "true" || !existsSync(EXAMPLE_SAVE_PATH))(
    "decodes the example save string into a parsed save",
    () => {
    const raw = readFileSync(EXAMPLE_SAVE_PATH, "utf8");
    const parsed = decodeSave(raw);

    expect(parsed.header.saveVersion).toBe(131);
    expect(parsed.characterName.length).toBeGreaterThan(0);
    expect(Object.keys(parsed.skills).length).toBeGreaterThan(0);
    expect(Object.keys(parsed.bank.tabs[0] ?? {}).length).toBeGreaterThanOrEqual(0);
    expect(parsed.gameMode.length).toBeGreaterThan(0);
  });

  it("throws a clear error for empty, invalid, or oversized input", () => {
    expect(() => decodeSave("   ")).toThrow(/empty/i);
    expect(() => decodeSave("not-a-valid-save")).toThrow(/decode save/i);
    expect(() => decodeSave("A".repeat(MAX_RAW_SAVE_CHARS + 1))).toThrow(/too large/i);
  });

  it("browser zlib shim accepts zlib-wrapped payloads like Node inflateSync", () => {
    const payload = new TextEncoder().encode("melvor browser save payload");
    const compressed = zlibSync(payload);
    expect(new TextDecoder().decode(browserInflateSync(compressed))).toBe("melvor browser save payload");
  });

  it("browser zlib shim aborts oversized decompression payloads (zip-bomb guard)", () => {
    const bigZeroes = new Uint8Array(2 * 1024 * 1024);
    const compressed = zlibSync(bigZeroes);
    expect(compressed.byteLength).toBeLessThan(10_000);
    expect(() => browserInflateSync(compressed, 128 * 1024)).toThrow(/safety limit/i);
  });
});
