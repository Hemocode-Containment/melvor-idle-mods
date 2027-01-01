import { describe, expect, it } from "vitest";
import { parseMelvorSave } from "./parser.ts";
import { masteryXpToLevel, xpToLevel, xpToVirtualLevel } from "./game-math.ts";
import { buildSyntheticSave } from "./test-save-builder.ts";

describe("XP level conversion", () => {
  it.each([[10, 1_154], [99, 13_034_431]])("requires XP strictly above the level %i threshold", (level, threshold) => {
    for (const convert of [xpToLevel, masteryXpToLevel, xpToVirtualLevel]) {
      expect(convert(threshold - 0.5)).toBe(level - 1);
      expect(convert(threshold)).toBe(level - 1);
      expect(convert(threshold + 0.25)).toBe(level);
      expect(convert(threshold + 1)).toBe(level);
    }
  });

  it("retains virtual levels beyond the base cap", () => {
    expect(xpToVirtualLevel(104_273_167)).toBe(119);
    expect(xpToVirtualLevel(104_273_167.25)).toBe(120);
    expect(xpToLevel(104_273_167.25)).toBe(99);
  });
});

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
