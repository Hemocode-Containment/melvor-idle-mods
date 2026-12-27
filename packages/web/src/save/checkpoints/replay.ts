import { deflateSync } from "node:zlib";
import { BinaryReader, NamespaceTable, bytesToBase64, parseMelvorSave } from "@melvor-idle-mods/save-parser";
import type { ParsedMelvorSave } from "@melvor-idle-mods/save-parser";
import { decompressSaveString } from "../../../../save-parser/src/parser.ts";
import {
  CHECKPOINT_GAMEMODE_ID,
  CHECKPOINT_NAMESPACES,
  CHECKPOINT_SAVE_VERSION,
  checkpointIdForName,
} from "./recipes.ts";

/**
 * Node-only replay tooling: refreshes a committed checkpoint export so the game sees no
 * offline time when it is imported. Nothing here writes files or touches the browser.
 */

/**
 * Rejects anything that is not an intact, idle vanilla Standard checkpoint character.
 */
export function validateReplayCheckpoint(parsed: ParsedMelvorSave): void {
  const { header, diagnostics } = parsed;
  if (header.saveVersion !== CHECKPOINT_SAVE_VERSION) {
    throw new Error(
      `Unsupported save version: ${header.saveVersion} (every checkpoint uses ${CHECKPOINT_SAVE_VERSION}).`
    );
  }
  if (!diagnostics.exactEofMatch) {
    throw new Error("Save does not end exactly at the parsed body (exactEofMatch is false).");
  }
  if (diagnostics.warnings.length > 0) {
    throw new Error(`Save produced parser warnings: ${diagnostics.warnings.join(" | ")}`);
  }
  const id = checkpointIdForName(header.saveName);
  if (id === undefined) {
    throw new Error(`Unrecognized checkpoint character name: ${JSON.stringify(header.saveName)}.`);
  }
  if (parsed.characterName !== header.saveName) {
    throw new Error(
      `Character name mismatch: header ${JSON.stringify(header.saveName)} vs body ${JSON.stringify(parsed.characterName)}.`
    );
  }
  if (header.activeTraining) {
    const training = header.activeTrainingName ? ` (${header.activeTrainingName})` : "";
    throw new Error(`Character "${header.saveName}" is in active training${training}; a replay checkpoint must be idle.`);
  }
  if (parsed.activeAction !== undefined) {
    throw new Error(`Character "${header.saveName}" has an active action (${parsed.activeAction}); a replay checkpoint must be idle.`);
  }
  if (parsed.pausedAction !== undefined) {
    throw new Error(`Character "${header.saveName}" has a paused action (${parsed.pausedAction}); a replay checkpoint must be idle.`);
  }
  if (header.gameMode !== CHECKPOINT_GAMEMODE_ID || parsed.gameMode !== CHECKPOINT_GAMEMODE_ID) {
    throw new Error(`Checkpoint game mode must be ${CHECKPOINT_GAMEMODE_ID} in both header and body.`);
  }
  const expectedNamespaces = CHECKPOINT_NAMESPACES[id];
  const activeNamespaces = new Set(header.activeNamespaces);
  if (activeNamespaces.size !== expectedNamespaces.length || !expectedNamespaces.every((ns) => activeNamespaces.has(ns))) {
    throw new Error(`Checkpoint active namespaces must match the "${id}" recipe: ${expectedNamespaces.join(", ")}.`);
  }
  // This parser field excludes vanilla entries, which are required in the namespace table.
  if (header.customNamespaces.length > 0) {
    throw new Error("Checkpoint namespace table must not contain custom namespaces.");
  }
  if (header.mods !== undefined) {
    throw new Error("Checkpoint header must not contain a mod profile.");
  }
  if (Object.keys(parsed.mods).length > 0) {
    throw new Error("Checkpoint body must not contain mod data.");
  }
}

/**
 * Returns an in-memory copy of the checkpoint export `raw` whose four timestamps (header and
 * body `tickTime`/`saveTime`) are set to `nowMs`. Every other byte of the inflated save is
 * untouched, and `raw` itself is never modified.
 */
export function refreshCheckpoint(raw: string, nowMs: number): string {
  if (typeof nowMs !== "number" || !Number.isFinite(nowMs) || nowMs <= 0) {
    const got = typeof nowMs === "number" ? String(nowMs) : typeof nowMs;
    throw new Error(`Invalid refresh time: expected a finite positive number of milliseconds, got ${got}.`);
  }
  const parsed = parseMelvorSave(raw);
  validateReplayCheckpoint(parsed);

  // Walk a freshly inflated copy in the parser's own header order to find the timestamps.
  const { decompressed } = decompressSaveString(raw);
  const reader = new BinaryReader(decompressed);
  reader.getStaticString(6); // magic, already verified by the strict parse
  const headerSize = reader.getUint32();
  const headerStart = reader.offset;
  NamespaceTable.readFrom(reader);
  reader.getUint32(); // saveVersion
  reader.getString(); // saveName
  reader.getString(); // gameMode
  reader.getUint16(); // skillLevel
  reader.getFloat64(); // gp
  if (reader.getBoolean()) throw new Error("Cannot refresh an active-training header.");
  const timeOffsets = [
    reader.offset, // header tickTime
    reader.offset + 8, // header saveTime
    headerStart + headerSize + 4, // body tickTime, after the body length
    headerStart + headerSize + 12, // body saveTime
  ];
  const parsedTimes = [parsed.header.tickTime, parsed.header.saveTime, parsed.tickTime, parsed.saveTime];
  const { view } = reader;
  for (const [index, offset] of timeOffsets.entries()) {
    if (view.getFloat64(offset, false) !== parsedTimes[index]) {
      throw new Error(`Byte offset ${offset} does not hold the parsed save time; refusing to rewrite it.`);
    }
  }
  for (const offset of timeOffsets) {
    view.setFloat64(offset, nowMs, false);
  }

  const refreshed = bytesToBase64(deflateSync(decompressed));
  const verified = parseMelvorSave(refreshed);
  validateReplayCheckpoint(verified);
  if ([verified.header.tickTime, verified.header.saveTime, verified.tickTime, verified.saveTime].some((time) => time !== nowMs)) {
    throw new Error("Refreshed timestamps did not survive strict parsing.");
  }
  return refreshed;
}
