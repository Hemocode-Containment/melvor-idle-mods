import { deflateSync } from "node:zlib";
import { SUPPORTED_SAVE_VERSION } from "./parser.ts";

/** Big-endian writer for the v1.3.1 binary save layout that `parser.ts` decodes. */
export class TestBinaryWriter {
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

export interface SyntheticSaveTimes {
  tickTime: number;
  saveTime: number;
}

export interface SyntheticSaveOptions {
  /** Header `saveName`; defaults to `"TestSave"`. */
  saveName?: string;
  /** Body `characterName`; defaults to `"Tester"`. */
  characterName?: string;
  /** Header save version; defaults to `SUPPORTED_SAVE_VERSION`. */
  saveVersion?: number;
  /** Header `tickTime`/`saveTime`; defaults to 1_700_000_000_000 and 1_700_000_005_000. */
  headerTimes?: SyntheticSaveTimes;
  /** Body `tickTime`/`saveTime`; defaults to `headerTimes`. */
  bodyTimes?: SyntheticSaveTimes;
  /** Namespace-table id of the active action; omitted writes the "no action" flag. */
  activeAction?: number;
  /** Namespace-table id of the paused action; omitted writes the "no action" flag. */
  pausedAction?: number;
  /** Header active-training flag; defaults to false. */
  activeTraining?: boolean;
  /** Header training name, written only when `activeTraining` is true; defaults to `"melvorD:Woodcutting"`. */
  activeTrainingName?: string;
  /** Extra bytes appended to the header and covered by its declared size. */
  paddingBytes?: Uint8Array;
  /** Overrides the declared header size, e.g. to simulate a size mismatch. */
  declaredHeaderSizeOverride?: number;
}

/** Namespace-table ids the synthetic header declares, all under `melvorD`. */
export const SYNTHETIC_NAMESPACE_IDS = {
  Standard: 0,
  Normal: 1,
  Mining: 3,
  Copper_Ore: 4,
  GP: 6,
  Melvor: 7,
  Woodcutting: 8,
} as const;

const DEFAULT_TIMES: SyntheticSaveTimes = {
  tickTime: 1_700_000_000_000,
  saveTime: 1_700_000_005_000,
};

function writeOptionalAction(writer: TestBinaryWriter, action: number | undefined): void {
  writer.writeBoolean(action !== undefined);
  if (action !== undefined) writer.writeUint16(action);
}

/**
 * Encodes a minimal parser-compatible v1.3.1 save (magic, header, body) as the base64 of a
 * zlib-deflated buffer. This exercises the parser's binary layout; it is not proof that the
 * game can load the result.
 */
export function buildSyntheticSave(options: SyntheticSaveOptions = {}): string {
  const headerTimes = options.headerTimes ?? DEFAULT_TIMES;
  const bodyTimes = options.bodyTimes ?? headerTimes;
  const activeTraining = options.activeTraining ?? false;

  const header = new TestBinaryWriter();
  header.writeUint32(1);
  header.writeString("melvorD");
  const ids: Array<[string, number]> = [
    ["Standard", SYNTHETIC_NAMESPACE_IDS.Standard],
    ["Normal", SYNTHETIC_NAMESPACE_IDS.Normal],
    ["Mining", SYNTHETIC_NAMESPACE_IDS.Mining],
    ["Copper_Ore", SYNTHETIC_NAMESPACE_IDS.Copper_Ore],
    ["GP", SYNTHETIC_NAMESPACE_IDS.GP],
    ["Melvor", SYNTHETIC_NAMESPACE_IDS.Melvor],
    ["Woodcutting", SYNTHETIC_NAMESPACE_IDS.Woodcutting],
  ];
  header.writeUint32(ids.length);
  for (const [localId, id] of ids) {
    header.writeString(localId);
    header.writeUint16(id);
  }
  header.writeUint32(options.saveVersion ?? SUPPORTED_SAVE_VERSION);
  header.writeString(options.saveName ?? "TestSave");
  header.writeString("melvorD:Standard");
  header.writeUint16(99);
  header.writeFloat64(1234);
  header.writeBoolean(activeTraining);
  if (activeTraining) header.writeString(options.activeTrainingName ?? "melvorD:Woodcutting");
  header.writeFloat64(headerTimes.tickTime);
  header.writeFloat64(headerTimes.saveTime);
  header.writeUint32(1);
  header.writeString("melvorD");
  header.writeBoolean(false);
  header.writeBytes(options.paddingBytes ?? new Uint8Array());
  const headerBytes = header.toUint8Array();

  const body = new TestBinaryWriter();
  body.writeFloat64(bodyTimes.tickTime);
  body.writeFloat64(bodyTimes.saveTime);
  writeOptionalAction(body, options.activeAction);
  writeOptionalAction(body, options.pausedAction);
  body.writeBoolean(false);
  body.writeBoolean(true);
  body.writeUint16(0);
  body.writeString(options.characterName ?? "Tester");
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
  full.writeUint32(options.declaredHeaderSizeOverride ?? headerBytes.byteLength);
  full.writeBytes(headerBytes);
  full.writeUint32(bodyBytes.byteLength);
  full.writeBytes(bodyBytes);
  return deflateSync(full.toUint8Array()).toString("base64");
}
