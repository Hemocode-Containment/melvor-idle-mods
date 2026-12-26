import { describe, expect, it } from "vitest";
import { zlibSync } from "fflate";
import { inflateSync as browserInflateSync } from "../shims/node-zlib.ts";
import { MAX_RAW_SAVE_CHARS, decodeSave } from "./decode.ts";

describe("decodeSave", () => {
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
