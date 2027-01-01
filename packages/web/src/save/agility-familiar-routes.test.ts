import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { buildCurrentMethods } from "../../../estimator-core/src/current-methods.ts";
import { xpForLevel } from "../../../estimator-core/src/rates.ts";
import { createSkillcapeAdviceSession } from "../../../estimator-core/src/skillcape-routes.ts";
import { DEFAULT_ESTIMATOR_CONFIG } from "../../../estimator-core/src/types.ts";
import type { CapeCatalogV2 } from "./catalog-capture.ts";
import { decodeSave } from "./decode.ts";
import { buildSnapshotFromSave } from "./game-adapter.ts";

const catalog = JSON.parse(gunzipSync(Buffer.from(readFileSync(
  resolve("packages/web/static/catalog.json.gz.b64"), "utf8",
).replace(/\s+/g, ""), "base64")).toString("utf8")) as CapeCatalogV2;
const cfg = DEFAULT_ESTIMATOR_CONFIG;
const id = "melvorD:Agility";

// The original paired controls and observations are in .agents/references/agility-familiars.md.
describe("Agility Crow and Monkey carried routes", () => {
  it.each([
    ["agility-crow-monkey", "melvorD:Standard", ["melvorF:CargoNet", "melvorF:RopeJump"], 47, 11],
    ["agility-hardcore-crow-monkey", "melvorF:Hardcore", ["melvorF:CargoNet", "melvorF:PitJump"], 30, 7.15],
  ])("recommends and earns the ordered %s course without spending tablets", (fixture, mode, expectedCourse, earnedGp, seconds) => {
    const runs = [0, 1, 100].map((count) => {
      const parsed = decodeSave(readFileSync(resolve(`fixtures/saves/${fixture}-${count}.txt`), "utf8"));
      expect(parsed.diagnostics.exactEofMatch).toBe(true);
      const snapshot = buildSnapshotFromSave(parsed, catalog);
      expect(snapshot.gamemodeId).toBe(mode);
      expect(snapshot.activeSummoningSynergyKey).toBe(count ? "melvorF:Crow|melvorF:Monkey" : undefined);
      const threshold = xpForLevel(99);
      for (const skill of Object.values(snapshot.skills)) {
        skill.level = skill.virtualLevel = 99;
        skill.xp = threshold + 1;
      }
      const agility = snapshot.skills[id]!;
      agility.level = agility.virtualLevel = 98;
      agility.xp = threshold - 20;
      const methods = buildCurrentMethods(snapshot, cfg);
      const course = methods.forSkill(id).find(method => method.agilityObstacles)!.agilityObstacles!;
      // The Hardcore control runs Pit Jump from saved slot 1, not its usual construction category 2.
      expect(course.map(method => Object.keys(method.masteryByAction!)[0])).toEqual(expectedCourse);
      const work = createSkillcapeAdviceSession(snapshot, methods, cfg, { comparison: { rows: [] } },
        { unlocks: [] }).capeProgress();
      let result = work.next();
      while (!result.done) result = work.next();
      return { result: result.value, gp: snapshot.gp };
    });
    const control = runs[0]!;
    expect(control.result.blocker).toBeUndefined();
    expect(control.result.next).toMatchObject({ action: "Agility: Cargo Net", quantity: 1, inputs: [] });
    expect(control.result.remainingGp! - control.gp).toBe(earnedGp);
    expect(control.result.skillsHours).toBeCloseTo(seconds / 3600, 12);
    for (const run of runs.slice(1)) {
      expect(run.result.next).toEqual(control.result.next);
      expect(run.result.blocker).toBeUndefined();
      expect(run.result.skillsHours).toBeCloseTo(control.result.skillsHours!, 12);
      expect(run.result.remainingGp! - run.gp).toBe(control.result.remainingGp! - control.gp);
    }
  });
});
