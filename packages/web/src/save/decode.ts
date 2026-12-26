import { parseMelvorSave, type ParsedMelvorSave } from "@melvor-idle-mods/save-parser";

export type ParsedSaveFile = ParsedMelvorSave;

export const MAX_RAW_SAVE_CHARS = 8 * 1024 * 1024;

/**
 * Browser-safe save decode: reuses `@melvor-idle-mods/save-parser` (its `node:zlib`
 * import is aliased to the bounded fflate shim by `vite.config.ts`).
 */
export function decodeSave(rawInput: string): ParsedSaveFile {
  const trimmed = rawInput.trim();
  if (trimmed.length === 0) {
    throw new Error("Save input is empty.");
  }
  if (trimmed.length > MAX_RAW_SAVE_CHARS) {
    throw new Error(
      `Save input is too large (${(trimmed.length / (1024 * 1024)).toFixed(1)} MB; limit is ${Math.round(MAX_RAW_SAVE_CHARS / (1024 * 1024))} MB).`
    );
  }
  try {
    return parseMelvorSave(trimmed);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to decode save: ${message}`);
  }
}
