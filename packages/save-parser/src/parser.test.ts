import { describe, expect, it } from "vitest";
import { parseMelvorSave } from "./parser.ts";
import { buildSyntheticSave } from "./test-save-builder.ts";

describe("parseMelvorSave headerSize mismatch handling", () => {
  it("throws in strict mode on headerSize mismatch", () => {
    const raw = buildSyntheticSave({ paddingBytes: new Uint8Array([0xde, 0xad, 0xbe, 0xef]) });
    expect(() => parseMelvorSave(raw)).toThrow(/Header size mismatch/);
  });

  it("resets reader offset to headerEnd in best-effort mode and parses the body cleanly", () => {
    const raw = buildSyntheticSave({ paddingBytes: new Uint8Array([0xde, 0xad, 0xbe, 0xef]) });
    const parsed = parseMelvorSave(raw, { bestEffort: true });
    expect(parsed.characterName).toBe("Tester");
    expect(parsed.diagnostics.exactEofMatch).toBe(true);
    expect(parsed.diagnostics.warnings.some((w) => /resetting offset/i.test(w))).toBe(true);
  });

  it("throws RangeError in best-effort mode when declared headerSize exceeds decompressed payload", () => {
    const raw = buildSyntheticSave({ declaredHeaderSizeOverride: 999_999 });
    expect(() => parseMelvorSave(raw, { bestEffort: true })).toThrow(RangeError);
  });
});
