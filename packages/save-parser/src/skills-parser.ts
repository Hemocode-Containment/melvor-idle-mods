import {
  BinaryReader,
  NamespaceTable,
  extractPrintableStrings,
  readModifierValues,
  readOptional,
  readOptionalNs,
  readTimer,
  setSafeProperty,
} from "./binary-reader.ts";
import type { TimerState } from "./binary-reader.ts";
import { bytesToBase64 } from "./base64.ts";

export interface SkillMasteryData {
  actionMastery: Record<string, number>;
  masteryPool: Record<string, number>;
}

export interface UnparsedChunkData {
  byteLength: number;
  rawBase64: string;
  printableStrings: string[];
}

export interface ParsedSkillEntry {
  skillId: string;
  xp: number;
  unlocked: boolean;
  relics: Record<string, Record<string, number>>;
  levelCap: number;
  abyssalLevelCap: number;
  skillTrees: Record<string, { nodes: Record<string, boolean>; points: number }>;
  abyssalXp: number;
  realm: string;
  mastery?: SkillMasteryData;
  active?: boolean;
  timer?: TimerState;
  skillSpecific?: Record<string, unknown>;
  customSkillData?: UnparsedChunkData;
  excessData?: UnparsedChunkData;
}

const KNOWN_VANILLA_SKILLS = new Set([
  "Attack",
  "Strength",
  "Defence",
  "Hitpoints",
  "Ranged",
  "Prayer",
  "Slayer",
  "Woodcutting",
  "Fishing",
  "Firemaking",
  "Cooking",
  "Mining",
  "Smithing",
  "Thieving",
  "Farming",
  "Fletching",
  "Crafting",
  "Runecrafting",
  "Herblore",
  "Agility",
  "Summoning",
  "Astrology",
  "Magic",
  "Archaeology",
  "Harvesting",
  "Township",
  "Corruption",
  "Cartography",
]);

const SKILLS_WITHOUT_MASTERY = new Set(["Township", "Corruption", "Cartography"]);

function readAstrologyRecipes(reader: BinaryReader, ns: NamespaceTable) {
  return reader.getArray((r) => ({
    recipe: ns.resolveId(r.getUint16()),
    standardModsBought: r.getArray((x) => x.getUint8()),
    uniqueModsBought: r.getArray((x) => x.getUint8()),
    abyssalModsBought: r.getArray((x) => x.getUint8()),
  }));
}

function readFarmingPlots(reader: BinaryReader, ns: NamespaceTable) {
  return reader.getRecord(
    (k) => ns.resolveId(k.getUint16()),
    (r) => ({
      state: r.getUint8(),
      planted: readOptionalNs(r, ns),
      compost: readOptionalNs(r, ns),
      compostLevel: r.getUint8(),
      selected: readOptionalNs(r, ns),
      growthTime: r.getFloat64(),
    })
  );
}

function readTownshipResources(reader: BinaryReader, ns: NamespaceTable) {
  return reader.getRecord(
    (k) => ns.resolveId(k.getUint16()),
    (r) => ({
      quantity: r.getFloat64(),
      cap: r.getUint8(),
    })
  );
}

function readTownshipBiomes(reader: BinaryReader, ns: NamespaceTable) {
  return reader.getRecord(
    (k) => ns.resolveId(k.getUint16()),
    (r) => ({
      buildingsBuilt: r.getRecord(
        (k) => ns.resolveId(k.getUint16()),
        (v) => v.getUint32()
      ),
      buildingEfficiency: r.getRecord(
        (k) => ns.resolveId(k.getUint16()),
        (v) => v.getUint32()
      ),
    })
  );
}

function decodeVanillaSkillSpecific(
  skillName: string,
  skill: ParsedSkillEntry,
  reader: BinaryReader,
  ns: NamespaceTable
): void {
  if (
    skillName === "Herblore" ||
    skillName === "Crafting" ||
    skillName === "Runecrafting" ||
    skillName === "Smithing"
  ) {
    skill.skillSpecific = {
      recipe: readOptionalNs(reader, ns),
    };
    return;
  }

  switch (skillName) {
    case "Archaeology": {
      skill.skillSpecific = {
        digsite: readOptionalNs(reader, ns),
        digsites: reader.getRecord(
          (k) => ns.resolveId(k.getUint16()),
          (r) => ({
            maps: r.getArray((m) => ({
              upgradeActions: m.getUint32(),
              charges: m.getUint32(),
              artefactValues: {
                tiny: m.getUint16(),
                small: m.getUint16(),
                medium: m.getUint16(),
                large: m.getUint16(),
              },
              refinements: readModifierValues(m, ns),
            })),
            selectedMap: r.getInt8(),
            selectedTools: r.getArray((t) => ns.resolveId(t.getUint16())),
            selectedUpgrade: r.getUint8(),
          })
        ),
        museum: {
          items: reader.getRecord(
            (k) => ns.resolveId(k.getUint16()),
            (v) => v.getBoolean()
          ),
          donated: reader.getArray((d) => ns.resolveId(d.getUint16())),
        },
        hiddenDigsites: reader.getArray((d) => ns.resolveId(d.getUint16())),
      };
      return;
    }
    case "Agility": {
      skill.skillSpecific = {
        activeObstacle: reader.getInt16(),
        obstacleBuildCount: reader.getRecord(
          (k) => ns.resolveId(k.getUint16()),
          (v) => v.getUint32()
        ),
        courses: reader.getRecord(
          (k) => ns.resolveId(k.getUint16()),
          (r) => ({
            builtObstacles: r.getRecord(
              (k) => k.getUint8(),
              (v) => ns.resolveId(v.getUint16())
            ),
            builtPillars: r.getRecord(
              (k) => k.getUint8(),
              (v) => ns.resolveId(v.getUint16())
            ),
            blueprints: r.getRecord(
              (k) => k.getUint8(),
              (b) => ({
                name: b.getString(),
                obstacles: b.getRecord(
                  (k) => k.getUint8(),
                  (v) => ns.resolveId(v.getUint16())
                ),
                pillars: b.getRecord(
                  (k) => k.getUint8(),
                  (v) => ns.resolveId(v.getUint16())
                ),
              })
            ),
          })
        ),
      };
      return;
    }
    case "Magic": {
      skill.skillSpecific = {
        spell: readOptionalNs(reader, ns),
        conversionItem: readOptionalNs(reader, ns),
        selectedRecipe: readOptionalNs(reader, ns),
      };
      return;
    }
    case "Astrology": {
      skill.skillSpecific = {
        studied: readOptionalNs(reader, ns),
        explored: readOptionalNs(reader, ns),
        actions: readAstrologyRecipes(reader, ns),
        dummyRecipes: readAstrologyRecipes(reader, ns),
      };
      return;
    }
    case "Cartography": {
      const worldMaps = reader.getRecord(
        (k) => ns.resolveId(k.getUint16()),
        (r) => ({
          hexes: r.getRecord(
            (q) => q.getInt16(),
            (inner) =>
              inner.getRecord(
                (row) => row.getInt16(),
                (cell) => cell.getFloat64()
              )
          ),
          position: [r.getInt16(), r.getInt16()] as [number, number],
          filterSettings: {
            markerSettings: r.getArray((m) => m.getBoolean()),
            hiddenFastTravelGroups: r.getArray((g) => ns.resolveId(g.getUint16())),
          },
          pois: r.getRecord(
            (k) => ns.resolveId(k.getUint16()),
            (p) => ({
              discovered: p.getBoolean(),
              fastTravelUnlocked: p.getUint8(),
              discoveryMovesLeft: p.getUint8(),
              surveyOrder: p.getUint16(),
            })
          ),
          bonuses: r.getRecord(
            (k) => ns.resolveId(k.getUint16()),
            (v) => v.getBoolean()
          ),
        })
      );
      const active = reader.getBoolean();
      const actionMode = reader.getUint8();
      const timer = readTimer(reader);
      const activeMapState = readOptional(reader, (r) => ({
        activeMap: ns.resolveId(r.getUint16()),
        surveyQueue: r.getArray((q) => [q.getInt16(), q.getInt16()] as [number, number]),
        autoSurvey: readOptional(r, (a) => [a.getInt16(), a.getInt16()] as [number, number]),
      }));
      const event = readOptionalNs(reader, ns);
      const paperRecipe = readOptionalNs(reader, ns);
      const digSite = readOptionalNs(reader, ns);

      skill.active = active;
      skill.timer = timer;
      skill.skillSpecific = {
        worldMaps,
        actionMode,
        activeMapState,
        event,
        paperRecipe,
        digSite,
      };
      return;
    }
    case "Cooking": {
      skill.skillSpecific = {
        selectedRecipes: reader.getRecord(
          (k) => ns.resolveId(k.getUint16()),
          (v) => ns.resolveId(v.getUint16())
        ),
        passiveCookTimers: reader.getRecord(
          (k) => ns.resolveId(k.getUint16()),
          (v) => readTimer(v)
        ),
        stockpileItems: reader.getRecord(
          (k) => ns.resolveId(k.getUint16()),
          (v) => ({
            item: ns.resolveId(v.getUint16()),
            quantity: v.getInt32(),
          })
        ),
        ...(skill.active ? { activeCategory: ns.resolveId(reader.getUint16()) } : {}),
      };
      return;
    }
    case "Farming": {
      skill.skillSpecific = {
        plots: readFarmingPlots(reader, ns),
        dummyPlots: readFarmingPlots(reader, ns),
        growthTimers: reader.getArray((t) => ({
          ...readTimer(t),
          plots: t.getArray((p) => ns.resolveId(p.getUint16())),
        })),
      };
      return;
    }
    case "Firemaking": {
      skill.skillSpecific = {
        bonfireTimer: readTimer(reader),
        recipe: readOptionalNs(reader, ns),
        bonfireRecipe: readOptionalNs(reader, ns),
        oilTimer: readTimer(reader),
        oiledLogRecipe: readOptionalNs(reader, ns),
        oilRecipe: readOptionalNs(reader, ns),
      };
      return;
    }
    case "Fishing": {
      const secretAreaUnlocked = reader.getBoolean();
      const area = skill.active ? ns.resolveId(reader.getUint16()) : undefined;
      const selectedAreaFish = reader.getRecord(
        (k) => ns.resolveId(k.getUint16()),
        (v) => ns.resolveId(v.getUint16())
      );
      const hiddenAreas = reader.getArray((a) => ns.resolveId(a.getUint16()));
      const contest = readOptional(reader, (r) => ({
        completion: r.getArray((c) => c.getBoolean()),
        mastery: r.getArray((m) => m.getBoolean()),
      }));
      skill.skillSpecific = {
        secretAreaUnlocked,
        ...(area !== undefined ? { area } : {}),
        selectedAreaFish,
        hiddenAreas,
        contest,
      };
      return;
    }
    case "Fletching": {
      skill.skillSpecific = {
        recipe: readOptionalNs(reader, ns),
        altRecipes: reader.getRecord(
          (k) => ns.resolveId(k.getUint16()),
          (v) => ns.resolveId(v.getUint16())
        ),
      };
      return;
    }
    case "Summoning": {
      skill.skillSpecific = {
        recipe: readOptionalNs(reader, ns),
        selectedNonShardCosts: reader.getRecord(
          (k) => ns.resolveId(k.getUint16()),
          (v) => ns.resolveId(v.getUint16())
        ),
        marksUnlocked: reader.getRecord(
          (k) => ns.resolveId(k.getUint16()),
          (v) => v.getUint8()
        ),
      };
      return;
    }
    case "Thieving": {
      const stunTimer = readTimer(reader);
      const area = skill.active ? ns.resolveId(reader.getUint16()) : undefined;
      const npc = skill.active ? ns.resolveId(reader.getUint16()) : undefined;
      const hiddenAreas = reader.getArray((a) => ns.resolveId(a.getUint16()));
      const stunState = reader.getUint8();
      skill.skillSpecific = {
        stunTimer,
        ...(area !== undefined ? { area } : {}),
        ...(npc !== undefined ? { npc } : {}),
        hiddenAreas,
        stunState,
      };
      return;
    }
    case "Township": {
      skill.skillSpecific = {
        townData: {
          worship: ns.resolveId(reader.getUint16()),
          created: reader.getBoolean(),
          seasonTicksRemaining: reader.getInt16(),
          season: readOptionalNs(reader, ns),
          previousSeason: readOptionalNs(reader, ns),
          health: reader.getInt8(),
          souls: reader.getInt32(),
          abyssalWaveTicksRemaining: reader.getInt16(),
        },
        resources: readTownshipResources(reader, ns),
        dummyResources: readTownshipResources(reader, ns),
        biomes: readTownshipBiomes(reader, ns),
        dummyBiomes: readTownshipBiomes(reader, ns),
        legacyTicks: reader.getUint32(),
        totalTicks: reader.getUint32(),
        tasksCompleted: reader.getArray((t) => ns.resolveId(t.getUint16())),
        townshipConverted: reader.getBoolean(),
        casualTasks: {
          completed: reader.getUint32(),
          currentCasualTasks: reader.getRecord(
            (k) => ns.resolveId(k.getUint16()),
            (r) => r.getArray((v) => v.getFloat64())
          ),
          newTaskTimer: readTimer(reader),
        },
        tickTimer: readTimer(reader),
        displayReworkNotification: reader.getBoolean(),
        gpRefunded: reader.getFloat64(),
        abyssalWaveTimer: readTimer(reader),
      };
      return;
    }
    case "Woodcutting": {
      skill.skillSpecific = {
        activeTrees: reader.getArray((t) => ns.resolveId(t.getUint16())),
      };
      return;
    }
    case "Mining": {
      skill.skillSpecific = {
        ...(skill.active ? { selectedRock: ns.resolveId(reader.getUint16()) } : {}),
        rocks: reader.getRecord(
          (k) => ns.resolveId(k.getUint16()),
          (r) => ({
            isRespawning: r.getBoolean(),
            currentHP: r.getUint32(),
            maxHP: r.getUint32(),
          })
        ),
        rockRespawnTimers: reader.getRecord(
          (k) => ns.resolveId(k.getUint16()),
          (r) => readTimer(r)
        ),
        passiveRegenTimer: readTimer(reader),
      };
      return;
    }
    case "Corruption": {
      skill.skillSpecific = {
        corruptionEffects: reader.getRecord(
          (k) => ns.resolveId(k.getUint16()),
          (v) => v.getBoolean()
        ),
        corruptionUnlockedRows: reader.getArray((row) => ns.resolveId(row.getUint16())),
      };
      return;
    }
    case "Harvesting": {
      skill.skillSpecific = {
        ...(skill.active ? { selectedVein: ns.resolveId(reader.getUint16()) } : {}),
        veins: reader.getRecord(
          (k) => ns.resolveId(k.getUint16()),
          (r) => ({
            currentIntensity: r.getUint32(),
            maxIntensity: r.getUint32(),
          })
        ),
        veinDecayTimer: readTimer(reader),
      };
      return;
    }
    default:
      return;
  }
}

function captureUnparsedChunk(bytes: Uint8Array): UnparsedChunkData {
  return {
    byteLength: bytes.byteLength,
    rawBase64: bytesToBase64(bytes),
    printableStrings: extractPrintableStrings(bytes),
  };
}

export function readSkillsSection(
  reader: BinaryReader,
  ns: NamespaceTable,
  warnings: string[],
  bestEffort = false
): Record<string, ParsedSkillEntry> {
  const count = reader.getUint32();
  const skills: Record<string, ParsedSkillEntry> = {};

  for (let i = 0; i < count; i += 1) {
    const rawSkillId = reader.getUint16();
    const skillId = ns.resolveId(rawSkillId);
    const localSkillName = ns.getLocalId(rawSkillId);
    const byteSize = reader.getUint32();
    const endOffset = reader.offset + byteSize;

    reader.context = `skills[${skillId}]`;

    const skill: ParsedSkillEntry = {
      skillId,
      xp: reader.getFloat64(),
      unlocked: reader.getBoolean(),
      relics: reader.getRecord(
        (k) => ns.resolveId(k.getUint16()),
        (r) =>
          r.getRecord(
            (k) => ns.resolveId(k.getUint16()),
            (v) => v.getUint8()
          )
      ),
      levelCap: reader.getInt16(),
      abyssalLevelCap: reader.getInt16(),
      skillTrees: reader.getRecord(
        (k) => ns.resolveId(k.getUint16()),
        (r) => ({
          nodes: r.getRecord(
            (k) => ns.resolveId(k.getUint16()),
            (v) => v.getBoolean()
          ),
          points: r.getUint8(),
        })
      ),
      abyssalXp: reader.getFloat64(),
      realm: ns.resolveId(reader.getUint16()),
    };

    if (reader.offset < endOffset) {
      const isKnownVanilla =
        localSkillName !== undefined && KNOWN_VANILLA_SKILLS.has(localSkillName);

      if (!isKnownVanilla) {
        const remaining = endOffset - reader.offset;
        const extraBytes = reader.getFixedLengthBytes(remaining);
        skill.customSkillData = captureUnparsedChunk(extraBytes);
        warnings.push(
          `Custom/unknown skill "${skillId}" had ${remaining} unparsed byte(s); preserved as customSkillData.`
        );
      } else {
        if (!SKILLS_WITHOUT_MASTERY.has(localSkillName)) {
          skill.mastery = {
            actionMastery: reader.getRecord(
              (k) => ns.resolveId(k.getUint16()),
              (v) => v.getFloat64()
            ),
            masteryPool: reader.getRecord(
              (k) => ns.resolveId(k.getUint16()),
              (v) => v.getFloat64()
            ),
          };
          if (localSkillName !== "Farming") {
            skill.active = reader.getBoolean();
            skill.timer = readTimer(reader);
          }
        }

        decodeVanillaSkillSpecific(localSkillName, skill, reader, ns);

        if (reader.offset > endOffset) {
          const msg = `Skill "${skillId}" overran its chunk endOffset (${reader.offset} > ${endOffset})`;
          if (!bestEffort) {
            throw new RangeError(msg);
          }
          warnings.push(`${msg}; resetting offset to ${endOffset} in best-effort mode.`);
          reader.offset = endOffset;
        } else if (reader.offset < endOffset) {
          const remaining = endOffset - reader.offset;
          const extraBytes = reader.getFixedLengthBytes(remaining);
          skill.excessData = captureUnparsedChunk(extraBytes);
          warnings.push(
            `Skill "${skillId}" had ${remaining} excess trailing byte(s); preserved as excessData.`
          );
        }
      }
    }

    setSafeProperty(skills, skillId, skill);
  }

  return skills;
}
