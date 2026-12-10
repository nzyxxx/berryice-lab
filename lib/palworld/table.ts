import { COMBOS } from "./data/combos";
import { PALS } from "./data/pals";
import { PASSIVES } from "./data/passives";
import type { ComboRecord, PalRecord, PassiveRecord } from "./types";

/**
 * 幻兽帕鲁 1.0.5。种族、配种组合、词条来自 PalSphere 对客户端表的整理（2026-12-02）。
 * 中文名按内部 id 对照：帕鲁名来自 KeaPin/PalworldBreedingCalculator（MIT），
 * 词条名来自游戏简体字符串。作业速度表在 work.ts，来源另注。
 * 帕鲁与名称 © Pocketpair。这里没有图片和文案页。
 */
export const DATA_VERSION = {
  game: "1.0.5",
  extractedAt: "2026-12-02",
  source: "PalSphere 客户端表",
  sourceUrl: "https://github.com/palsphere/palsphere-data",
} as const;

export type PalTable = {
  pals: readonly PalRecord[];
  byId: ReadonlyMap<string, PalRecord>;
  pool: readonly PalRecord[];
  combos: ReadonlyMap<string, readonly string[]>;
  passives: readonly PassiveRecord[];
  passiveById: ReadonlyMap<string, PassiveRecord>;
};

export function comboKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function createTable(
  pals: readonly PalRecord[],
  combos: readonly ComboRecord[],
  passives: readonly PassiveRecord[] = PASSIVES
): PalTable {
  const byId = new Map(pals.map((pal) => [pal.id, pal]));
  const comboMap = new Map<string, readonly string[]>();
  for (const combo of combos) {
    comboMap.set(comboKey(combo.parents[0], combo.parents[1]), combo.children);
  }
  return {
    pals,
    byId,
    pool: pals.filter((pal) => pal.pool).slice().sort((a, b) => a.rank - b.rank || a.dex - b.dex),
    combos: comboMap,
    passives,
    passiveById: new Map(passives.map((passive) => [passive.id, passive])),
  };
}

export const palTable = createTable(PALS, COMBOS, PASSIVES);

export const ELEMENT_LABEL: Record<string, string> = {
  Normal: "无",
  Fire: "火",
  Water: "水",
  Leaf: "草",
  Electricity: "雷",
  Ice: "冰",
  Earth: "地",
  Dark: "暗",
  Dragon: "龙",
};

export function elementLabel(id: string): string {
  return ELEMENT_LABEL[id] ?? id;
}

export function palLabel(pal: PalRecord): string {
  const dex = `#${pal.dex}${pal.suffix}`;
  return pal.unnamed ? `${dex} ${pal.nameEn}` : `${dex} ${pal.name}`;
}
