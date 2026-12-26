import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { SUPPORTED_SAVE_VERSION, parseMelvorSave } from "./parser.ts";

class TestBinaryWriter {
  private buf: number[] = [];

  writeStaticString(str: string): void {
    for (const b of Buffer.from(str, "utf8")) this.buf.push(b);
  }

  writeString(str: string): void {
    const bytes = Buffer.from(str, "utf8");
    this.writeUint32(bytes.byteLength);
    for (const b of bytes) this.buf.push(b);
  }

  writeUint8(val: number): void {
    this.buf.push(val & 0xff);
  }

  writeInt8(val: number): void {
    const b = Buffer.alloc(1);
    b.writeInt8(val, 0);
    this.buf.push(b[0] ?? 0);
  }

  writeUint16(val: number): void {
    const b = Buffer.alloc(2);
    b.writeUInt16BE(val, 0);
    this.buf.push(...b);
  }

  writeInt16(val: number): void {
    const b = Buffer.alloc(2);
    b.writeInt16BE(val, 0);
    this.buf.push(...b);
  }

  writeUint32(val: number): void {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(val >>> 0, 0);
    this.buf.push(...b);
  }

  writeFloat64(val: number): void {
    const b = Buffer.alloc(8);
    b.writeDoubleBE(val, 0);
    this.buf.push(...b);
  }

  writeBoolean(val: boolean): void {
    this.writeUint8(val ? 1 : 0);
  }

  writeBytes(bytes: Uint8Array): void {
    for (const b of bytes) this.buf.push(b);
  }

  writeTimer(): void {
    this.writeUint32(0);
    this.writeUint32(0);
    this.writeBoolean(false);
  }

  writeCharacterBase(nextAttackId: number): void {
    this.writeUint32(100);
    this.writeUint8(0);
    this.writeUint32(0);
    this.writeUint16(nextAttackId);
    this.writeBoolean(false);
    this.writeBoolean(false);
    this.writeTimer();
    this.writeTimer();
    this.writeUint32(0);
    this.writeUint32(0);
    this.writeUint32(0);
    this.writeBoolean(false);
    this.writeUint32(0);
  }

  writeEmptyBank(): void {
    this.writeUint32(0);
    this.writeUint32(1);
    this.writeUint32(0);
    this.writeUint32(0);
    this.writeUint32(0);
    this.writeUint32(0);
    this.writeUint32(0);
  }

  toUint8Array(): Uint8Array {
    return new Uint8Array(this.buf);
  }
}

function buildSaveWithHeaderPadding(
  paddingBytes: Uint8Array,
  declaredHeaderSizeOverride?: number
): string {
  const header = new TestBinaryWriter();
  header.writeUint32(1);
  header.writeString("melvorD");
  const ids: Array<[string, number]> = [
    ["Standard", 0],
    ["Normal", 1],
    ["Mining", 3],
    ["Copper_Ore", 4],
    ["GP", 6],
    ["Melvor", 7],
    ["Woodcutting", 8],
  ];
  header.writeUint32(ids.length);
  for (const [k, id] of ids) {
    header.writeString(k);
    header.writeUint16(id);
  }
  header.writeUint32(SUPPORTED_SAVE_VERSION);
  header.writeString("TestSave");
  header.writeString("melvorD:Standard");
  header.writeUint16(99);
  header.writeFloat64(1234);
  header.writeBoolean(false);
  header.writeFloat64(1_700_000_000_000);
  header.writeFloat64(1_700_000_005_000);
  header.writeUint32(1);
  header.writeString("melvorD");
  header.writeBoolean(false);
  header.writeBytes(paddingBytes);
  const headerBytes = header.toUint8Array();

  const body = new TestBinaryWriter();
  body.writeFloat64(1_700_000_000_000);
  body.writeFloat64(1_700_000_005_000);
  body.writeBoolean(false);
  body.writeBoolean(false);
  body.writeBoolean(false);
  body.writeBoolean(true);
  body.writeUint16(0);
  body.writeString("Tester");
  body.writeEmptyBank();

  // Combat player
  body.writeCharacterBase(1);
  body.writeBoolean(false);
  body.writeBoolean(false);
  body.writeBoolean(false);
  body.writeUint32(0);
  body.writeUint16(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeTimer();
  body.writeUint32(0);
  body.writeUint8(1);

  // Combat enemy
  body.writeCharacterBase(1);
  body.writeUint8(0);
  body.writeUint8(0);
  body.writeBoolean(false);
  body.writeBoolean(false);

  // Combat fight, slayer, event
  body.writeBoolean(false);
  body.writeTimer();
  body.writeBoolean(false);
  body.writeUint32(0);
  body.writeBoolean(false);
  body.writeUint32(0);
  body.writeBoolean(false);
  body.writeBoolean(false);
  body.writeUint32(0);
  body.writeBoolean(false);
  body.writeBoolean(false);
  body.writeUint32(0);
  body.writeBoolean(false);
  body.writeBoolean(false);
  body.writeUint32(0);
  body.writeTimer();
  body.writeUint16(7);
  body.writeBoolean(false);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint8(0);

  // Goblin Raid
  body.writeCharacterBase(1);
  body.writeBoolean(false);
  body.writeBoolean(false);
  body.writeBoolean(false);
  body.writeUint32(0);
  body.writeUint16(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeTimer();
  body.writeUint32(0);
  body.writeUint8(1);
  body.writeUint32(0);
  body.writeCharacterBase(1);
  body.writeUint8(0);
  body.writeUint8(0);
  body.writeBoolean(false);
  body.writeBoolean(false);
  body.writeBoolean(false);
  body.writeTimer();
  body.writeBoolean(false);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint8(0);
  body.writeUint8(0);
  body.writeEmptyBank();
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeFloat64(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeBoolean(false);
  for (let i = 0; i < 6; i += 1) body.writeUint32(0);
  body.writeUint8(0);
  body.writeUint8(0);
  body.writeUint8(0);
  body.writeBoolean(false);
  body.writeUint32(0);

  // Minibar, pets, shop, itemCharges, tutorial, potions
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeFloat64(1);
  body.writeUint32(0);
  body.writeBoolean(true);
  body.writeUint32(0);
  body.writeUint32(0);

  // Stats (22 skills + items + monsters + 10 category maps)
  for (let i = 0; i < 34; i += 1) body.writeUint32(0);

  // Settings
  for (let i = 0; i < 49; i += 1) body.writeBoolean(false);
  body.writeUint16(8);
  body.writeUint8(0);
  body.writeUint8(0);
  body.writeUint8(0);
  for (let i = 0; i < 4; i += 1) body.writeBoolean(false);
  body.writeUint8(0);
  body.writeUint8(0);
  for (let i = 0; i < 7; i += 1) body.writeBoolean(false);
  body.writeUint8(0);
  body.writeBoolean(false);
  body.writeInt8(0);
  for (let i = 0; i < 7; i += 1) body.writeBoolean(false);
  body.writeUint16(60);
  for (let i = 0; i < 3; i += 1) body.writeBoolean(false);
  body.writeUint32(0);
  for (let i = 0; i < 8; i += 1) body.writeBoolean(false);
  body.writeUint8(0);
  for (let i = 0; i < 19; i += 1) body.writeBoolean(false);

  // News, version, notifications, skills, mods
  body.writeUint32(0);
  body.writeString("v1.3.1");
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);

  // Completion, keyBindings, birthdayCompletions, clueHuntStep
  body.writeString("melvorD");
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeInt8(0);

  // Currencies, area/stronghold completions, levelCapIncreases, realm
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint32(0);
  body.writeUint16(0);
  body.writeUint16(0);
  body.writeUint16(7);

  const bodyBytes = body.toUint8Array();
  const full = new TestBinaryWriter();
  full.writeStaticString("melvor");
  full.writeUint32(declaredHeaderSizeOverride ?? headerBytes.byteLength);
  full.writeBytes(headerBytes);
  full.writeUint32(bodyBytes.byteLength);
  full.writeBytes(bodyBytes);
  return deflateSync(full.toUint8Array()).toString("base64");
}

describe("parseMelvorSave headerSize mismatch handling", () => {
  it("throws in strict mode on headerSize mismatch", () => {
    const raw = buildSaveWithHeaderPadding(new Uint8Array([0xde, 0xad, 0xbe, 0xef]));
    expect(() => parseMelvorSave(raw)).toThrow(/Header size mismatch/);
  });

  it("resets reader offset to headerEnd in best-effort mode and parses the body cleanly", () => {
    const raw = buildSaveWithHeaderPadding(new Uint8Array([0xde, 0xad, 0xbe, 0xef]));
    const parsed = parseMelvorSave(raw, { bestEffort: true });
    expect(parsed.characterName).toBe("Tester");
    expect(parsed.diagnostics.exactEofMatch).toBe(true);
    expect(parsed.diagnostics.warnings.some((w) => /resetting offset/i.test(w))).toBe(true);
  });

  it("throws RangeError in best-effort mode when declared headerSize exceeds decompressed payload", () => {
    const raw = buildSaveWithHeaderPadding(new Uint8Array(), 999_999);
    expect(() => parseMelvorSave(raw, { bestEffort: true })).toThrow(RangeError);
  });
});
