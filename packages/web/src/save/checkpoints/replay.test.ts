import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { bytesToBase64, parseMelvorSave } from "@melvor-idle-mods/save-parser";
import type { ParsedMelvorSave } from "@melvor-idle-mods/save-parser";
import { decompressSaveString } from "../../../../save-parser/src/parser.ts";
import { SYNTHETIC_NAMESPACE_IDS, buildSyntheticSave } from "../../../../save-parser/src/test-save-builder.ts";
import type { SyntheticSaveOptions } from "../../../../save-parser/src/test-save-builder.ts";
import type { CheckpointId } from "./recipes.ts";
import { readCheckpoint } from "./read.ts";
import { refreshCheckpoint, validateReplayCheckpoint } from "./replay.ts";

const NOW = 1_800_000_000_000;
const CHECKPOINTS = [
  ["fresh", "Cape Fresh"],
  ["economy", "Cape Economy"],
  ["combat", "Cape Combat"],
] as const;
const HEADER_TIMES = { tickTime: 1_700_000_000_000, saveTime: 1_700_000_005_000 };
const BODY_TIMES = { tickTime: 1_700_000_010_000, saveTime: 1_700_000_015_000 };
const FIXTURE_DIR = resolve(process.cwd(), "fixtures", "saves");
/**
 * Fixed inflated-byte offsets for the four timestamps in each tracked checkpoint export.
 * Literal per-character positions keep byte assertions independent of replay.ts and parser offsets.
 */
const REAL_TIME_OFFSETS: Record<CheckpointId, readonly number[]> = {
  fresh: [8468, 8476, 8633, 8641],
  economy: [8578, 8586, 8743, 8751],
  combat: [11152, 11160, 11317, 11325],
};

function buildCheckpointSave(name: string, overrides: SyntheticSaveOptions = {}): string {
  return buildSyntheticSave({
    saveName: name,
    characterName: name,
    headerTimes: HEADER_TIMES,
    bodyTimes: BODY_TIMES,
    ...overrides,
  });
}

/** Creates a temp directory holding `fixtures/saves/<fileName>` and runs `run` from inside it. */
function withFixtureDir(files: Record<string, string>, run: (dir: string) => void): void {
  const dir = mkdtempSync(join(tmpdir(), "cape-replay-"));
  const previousCwd = process.cwd();
  try {
    const savesDir = join(dir, "fixtures", "saves");
    mkdirSync(savesDir, { recursive: true });
    for (const [fileName, content] of Object.entries(files)) {
      writeFileSync(join(savesDir, fileName), content);
    }
    process.chdir(dir);
    run(dir);
  } finally {
    process.chdir(previousCwd);
    rmSync(dir, { recursive: true, force: true });
  }
}


describe("refreshCheckpoint", () => {
  it.each(CHECKPOINTS)("rewrites only the four time fields of the real %s export and reparses strictly", (id) => {
    const raw = readCheckpoint(id);
    const original = parseMelvorSave(raw);
    const before = decompressSaveString(raw).decompressed;
    const refreshed = refreshCheckpoint(raw, NOW);
    const after = decompressSaveString(refreshed).decompressed;

    expect(after.byteLength).toBe(before.byteLength);
    const timeOffsets = REAL_TIME_OFFSETS[id];
    const beforeView = new DataView(before.buffer, before.byteOffset, before.byteLength);
    const expectedTimes = [original.header.tickTime, original.header.saveTime, original.tickTime, original.saveTime];
    for (const [index, offset] of timeOffsets.entries()) {
      expect(beforeView.getFloat64(offset, false), `${id} time offset ${offset}`).toBe(expectedTimes[index]);
    }
    const untouched: number[] = [];
    for (let i = 0; i < before.byteLength; i += 1) {
      const isTimeByte = timeOffsets.some((start) => i >= start && i < start + 8);
      if (!isTimeByte && after[i] !== before[i]) untouched.push(i);
    }
    expect(untouched).toEqual([]);
    const view = new DataView(after.buffer, after.byteOffset, after.byteLength);
    for (const offset of timeOffsets) {
      expect(view.getFloat64(offset, false)).toBe(NOW);
    }
    expect(refreshed).not.toBe(raw);

    const reparsed = parseMelvorSave(refreshed);
    expect(reparsed.diagnostics.exactEofMatch).toBe(true);
    expect(reparsed.diagnostics.warnings).toEqual([]);
    // `diagnostics.compressedChars` tracks the new base64 length, so compare everything else.
    const { diagnostics: _reparsedDiagnostics, ...reparsedRest } = reparsed;
    const { diagnostics: _originalDiagnostics, ...originalRest } = original;
    expect(reparsedRest).toEqual({
      ...originalRest,
      tickTime: NOW,
      saveTime: NOW,
      header: { ...originalRest.header, tickTime: NOW, saveTime: NOW },
    });
  });

  it.each(CHECKPOINTS)("%s: repeated refresh of the real export is stable and leaves the file untouched", (id) => {
    const raw = readCheckpoint(id);
    const once = refreshCheckpoint(raw, NOW);
    expect(refreshCheckpoint(once, NOW)).toBe(once);
    expect(() => validateReplayCheckpoint(parseMelvorSave(once))).not.toThrow();
    expect(readFileSync(join(FIXTURE_DIR, `${id}.txt`), "utf8")).toBe(raw);
  });

  const BAD_TIMES: Array<[string, unknown]> = [
    ["NaN", Number.NaN],
    ["Infinity", Number.POSITIVE_INFINITY],
    ["-Infinity", Number.NEGATIVE_INFINITY],
    ["zero", 0],
    ["a negative number", -5],
    ["a string", "1800000000000"],
    ["undefined", undefined],
  ];
  it.each(BAD_TIMES)("rejects %s as the refresh time", (_label, nowMs) => {
    const raw = buildCheckpointSave("Cape Fresh");
    expect(() => refreshCheckpoint(raw, nowMs as number)).toThrow(/Invalid refresh time/);
  });

  const MALFORMED_SAVES: Array<[string, string]> = [
    ["an empty input", ""],
    ["a whitespace-only input", "  \n"],
    ["non-save text", "not a save"],
    ["non-zlib bytes", bytesToBase64(new Uint8Array([1, 2, 3]))],
    ["a wrong magic", deflateSync(new Uint8Array([0, 1, 2, 3])).toString("base64")],
    ["an unsupported save version", buildCheckpointSave("Cape Fresh", { saveVersion: 130 })],
    ["a header size mismatch", buildCheckpointSave("Cape Fresh", { declaredHeaderSizeOverride: 999_999 })],
  ];
  it.each(MALFORMED_SAVES)("rejects %s without echoing the save", (_label, raw) => {
    let message = "";
    try {
      refreshCheckpoint(raw, NOW);
    } catch (err) {
      message = err instanceof Error ? err.message : String(err);
    }
    expect(message).not.toBe("");
    if (raw !== "") expect(message).not.toContain(raw);
  });

  const NON_IDLE_SAVES: Array<[string, SyntheticSaveOptions, RegExp]> = [
    [
      "active action",
      { activeAction: SYNTHETIC_NAMESPACE_IDS.Woodcutting },
      /has an active action \(melvorD:Woodcutting\)/,
    ],
    [
      "paused action",
      { pausedAction: SYNTHETIC_NAMESPACE_IDS.Woodcutting },
      /has a paused action \(melvorD:Woodcutting\)/,
    ],
    ["active training", { activeTraining: true }, /is in active training/],
    [
      "unrecognized character name",
      { saveName: "TestSave", characterName: "TestSave" },
      /Unrecognized checkpoint character name: "TestSave"/,
    ],
    [
      "header/body name mismatch",
      { characterName: "Cape Economy" },
      /Character name mismatch: header "Cape Fresh" vs body "Cape Economy"/,
    ],
  ];
  it.each(NON_IDLE_SAVES)("rejects an export with: %s", (_label, overrides, expected) => {
    expect(() => refreshCheckpoint(buildCheckpointSave("Cape Fresh", overrides), NOW)).toThrow(expected);
  });

  it("rejects a same-name Standard export with only the demo namespace active", () => {
    expect(() => refreshCheckpoint(buildCheckpointSave("Cape Fresh"), NOW)).toThrow(/active namespaces/);
  });
});

describe("validateReplayCheckpoint", () => {
  it.each(CHECKPOINTS)("accepts the freshly parsed real %s fixture", (id) => {
    expect(() => validateReplayCheckpoint(parseMelvorSave(readCheckpoint(id)))).not.toThrow();
  });

  const FIELD_CHANGES: Array<[string, (save: ParsedMelvorSave) => void, RegExp]> = [
    ["activeAction", (save) => void (save.activeAction = "melvorD:Woodcutting"), /active action/],
    ["pausedAction", (save) => void (save.pausedAction = "melvorD:Woodcutting"), /paused action/],
    ["header.activeTraining", (save) => void (save.header.activeTraining = true), /active training/],
    ["header.saveName", (save) => void (save.header.saveName = "Nobody"), /Unrecognized checkpoint character name/],
    ["characterName", (save) => void (save.characterName = "Nobody"), /Character name mismatch/],
    ["header.saveVersion", (save) => void (save.header.saveVersion = 130), /Unsupported save version: 130/],
    ["header.gameMode", (save) => void (save.header.gameMode = "melvorD:Adventure"), /game mode.*melvorD:Standard/],
    ["gameMode", (save) => void (save.gameMode = "melvorD:Adventure"), /game mode.*melvorD:Standard/],
    ["a missing active namespace", (save) => void save.header.activeNamespaces.pop(), /active namespaces/],
    [
      "an unexpected active namespace without a count change",
      (save) => void (save.header.activeNamespaces[0] = "ExampleMod"),
      /active namespaces/,
    ],
    ["header.customNamespaces", (save) => void save.header.customNamespaces.push("ExampleMod"), /custom namespaces/],
    [
      "header.mods",
      (save) => void (save.header.mods = { profileId: "example", profileName: "Empty profile", mods: [] }),
      /mod profile/,
    ],
    [
      "mods",
      (save) => void (save.mods["123"] = { modId: 123, settings: {}, storage: {}, settingSections: [], storageKeys: [] }),
      /mod data/,
    ],
    ["diagnostics.exactEofMatch", (save) => void (save.diagnostics.exactEofMatch = false), /exactEofMatch/],
    [
      "diagnostics.warnings",
      (save) => void save.diagnostics.warnings.push("Top-level EOF mismatch"),
      /parser warnings/,
    ],
  ];
  type RealFieldChange = [CheckpointId, string, (save: ParsedMelvorSave) => void, RegExp];
  const REAL_FIELD_CHANGES: RealFieldChange[] = CHECKPOINTS.flatMap(([id]) =>
    FIELD_CHANGES.map(([field, change, expected]): RealFieldChange => [id, field, change, expected])
  );
  it.each(REAL_FIELD_CHANGES)("the real %s fixture rejects a change to %s", (id, _field, change, expected) => {
    const parsed = parseMelvorSave(readCheckpoint(id));
    expect(() => validateReplayCheckpoint(parsed)).not.toThrow();
    change(parsed);
    expect(() => validateReplayCheckpoint(parsed)).toThrow(expected);
  });
});

describe("readCheckpoint", () => {
  it.each(CHECKPOINTS)("returns the actual %s export unchanged", (id) => {
    const content = readFileSync(join(FIXTURE_DIR, `${id}.txt`), "utf8");
    expect(readCheckpoint(id)).toBe(content);
  });

  const UNKNOWN_IDS: Array<[string, unknown]> = [
    ["a path-like string", "/fresh"],
    ["an empty string", ""],
    ["a different case", "FRESH"],
    ["a traversal attempt", "../fresh"],
    ["a file name", "fresh.txt"],
    ["undefined", undefined],
  ];
  it.each(UNKNOWN_IDS)("rejects %s as a checkpoint ID", (_label, id) => {
    withFixtureDir({ "fresh.txt": buildCheckpointSave("Cape Fresh") }, () => {
      expect(() => readCheckpoint(id as CheckpointId)).toThrow(/Unknown checkpoint ID/);
    });
  });

  it("rejects a missing export", () => {
    withFixtureDir({}, () => {
      expect(() => readCheckpoint("fresh")).toThrow(
        /Cannot read checkpoint file fixtures\/saves\/fresh\.txt \(ENOENT\)/
      );
    });
  });

  const BAD_EXPORTS: Array<[string, string, RegExp]> = [
    ["an empty", "", /Save input is empty/],
    ["a malformed", "not a save", /Failed to (decode Base64|zlib-inflate)/],
    [
      "a non-idle",
      buildCheckpointSave("Cape Fresh", { activeAction: SYNTHETIC_NAMESPACE_IDS.Woodcutting }),
      /active action/,
    ],
    ["a same-name export missing recipe namespaces", buildCheckpointSave("Cape Fresh"), /active namespaces/],
  ];
  it.each(BAD_EXPORTS)("rejects %s export", (_label, content, expected) => {
    withFixtureDir({ "fresh.txt": content }, () => {
      expect(() => readCheckpoint("fresh")).toThrow(expected);
    });
  });

  it("rejects an export whose character does not match the requested ID", () => {
    withFixtureDir({ "economy.txt": readCheckpoint("fresh") }, () => {
      expect(() => readCheckpoint("economy")).toThrow(
        /Checkpoint "economy" must be the "Cape Economy" character, but the save is named "Cape Fresh"/
      );
    });
  });
});

describe("replay-checkpoint.mjs", () => {
  const cliPath = fileURLToPath(new URL("../../../scripts/replay-checkpoint.mjs", import.meta.url));
  const runCli = (args: string[], cwd: string) =>
    spawnSync(process.execPath, [cliPath, ...args], { cwd, encoding: "utf8" });

  it.each(CHECKPOINTS)("prints a refreshed real %s export followed by a newline", (id, name) => {
    const content = readFileSync(join(FIXTURE_DIR, `${id}.txt`), "utf8");
    withFixtureDir({ [`${id}.txt`]: content }, (dir) => {
      const before = Date.now();
      const result = runCli([id], dir);
      const after = Date.now();
      expect(result.stderr).toBe("");
      expect(result.status).toBe(0);
      expect(result.stdout.endsWith("\n")).toBe(true);
      const parsed = parseMelvorSave(result.stdout);
      expect(parsed.header.saveName).toBe(name);
      for (const time of [parsed.header.tickTime, parsed.header.saveTime, parsed.tickTime, parsed.saveTime]) {
        expect(time).toBeGreaterThanOrEqual(before);
        expect(time).toBeLessThanOrEqual(after);
      }
    });
  });

  const BAD_ARGS: Array<[string, string[]]> = [
    ["no arguments", []],
    ["two arguments", ["fresh", "economy"]],
    ["--help", ["--help"]],
    ["--version", ["--version"]],
    ["an empty string", [""]],
    ["a path-like string", ["/fresh"]],
  ];
  it.each(BAD_ARGS)("exits nonzero with empty stdout given %s", (_label, args) => {
    withFixtureDir({ "fresh.txt": `${buildCheckpointSave("Cape Fresh")}\n` }, (dir) => {
      const result = runCli(args, dir);
      expect(result.status).not.toBe(0);
      expect(result.stdout).toBe("");
      expect(result.stderr).not.toBe("");
    });
  });

  it("reports a missing export on stderr and writes nothing", () => {
    withFixtureDir({}, (dir) => {
      const result = runCli(["fresh"], dir);
      expect(result.status).toBe(1);
      expect(result.stdout).toBe("");
      expect(result.stderr).toMatch(/Cannot read checkpoint file fixtures\/saves\/fresh\.txt \(ENOENT\)/);
      expect(readdirSync(dir)).toEqual(["fixtures"]);
      expect(readdirSync(join(dir, "fixtures", "saves"))).toEqual([]);
    });
  });
});
