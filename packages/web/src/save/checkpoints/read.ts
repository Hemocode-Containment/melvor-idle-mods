import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseMelvorSave } from "@melvor-idle-mods/save-parser";
import { CHECKPOINT_IDS, CHECKPOINT_NAMES, isCheckpointId } from "./recipes.ts";
import type { CheckpointId } from "./recipes.ts";
import { validateReplayCheckpoint } from "./replay.ts";

/**
 * Node-only reader shared by the replay CLI and tests: returns the content of
 * `fixtures/saves/<id>.txt` relative to the current working directory, unchanged, after
 * verifying it is an idle export of the character that `id` names.
 */
export function readCheckpoint(id: CheckpointId): string {
  if (!isCheckpointId(id)) {
    throw new Error(`Unknown checkpoint ID ${JSON.stringify(id)}; expected one of ${CHECKPOINT_IDS.join(", ")}.`);
  }
  const relativePath = `fixtures/saves/${id}.txt`;
  let raw: string;
  try {
    raw = readFileSync(resolve(process.cwd(), "fixtures/saves", `${id}.txt`), "utf8");
  } catch (err) {
    throw new Error(`Cannot read checkpoint file ${relativePath} (${(err as NodeJS.ErrnoException).code ?? "read failed"}).`);
  }
  const parsed = parseMelvorSave(raw);
  validateReplayCheckpoint(parsed);
  if (parsed.header.saveName !== CHECKPOINT_NAMES[id]) {
    throw new Error(
      `Checkpoint "${id}" must be the "${CHECKPOINT_NAMES[id]}" character, but the save is named "${parsed.header.saveName}".`
    );
  }
  return raw;
}
