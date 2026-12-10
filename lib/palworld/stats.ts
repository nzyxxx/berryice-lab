import type { PalTable } from "./table";
import type { PalRecord, PassiveEffect } from "./types";

export const LEVEL_CAP = 80;
export const STAR_CAP = 4;
export const SOUL_CAP = 20;
export const PASSIVE_CAP = 4;
export const IV_CAP = 100;

export type StatKey = "hp" | "attack" | "defense";

export type StatInput = {
  level: number;
  iv: Record<StatKey, number>;
  stars: number;
  souls: Record<StatKey, number>;
  passiveIds: readonly string[];
};

export type StatLine = { key: StatKey | "melee"; label: string; value: number };

export type StatResult = {
  lines: StatLine[];
  extras: string[];
  warnings: string[];
};

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

export function combatStat(
  kind: StatKey,
  base: number,
  level: number,
  iv: number,
  stars: number,
  souls: number,
  passivePercent: number
): number {
  const talent = 1 + 0.003 * iv;
  const scaled = base * talent;
  const grown =
    kind === "hp"
      ? (scaled + 10) * 0.5 * level + 500
      : scaled * 0.075 * level + (kind === "attack" ? 100 : 50);
  let value = Math.floor(grown);
  value = Math.floor(value * (1 + 0.05 * stars));
  value = Math.floor(value * (1 + 0.03 * souls));
  const rate = Math.max(0.1, 1 + passivePercent / 100);
  return Math.floor(value * rate);
}

function effectLine(effect: PassiveEffect): string {
  const sign = effect.value > 0 ? "+" : "";
  const who = effect.target === "trainer" ? "（给玩家）" : "";
  if (effect.stat === "element") return `${effect.element ?? "属性"}属性伤害 ${sign}${effect.value}%${who}`;
  const label: Record<PassiveEffect["stat"], string> = {
    attack: "攻击",
    defense: "防御",
    hp: "生命",
    work: "工作速度",
    move: "移动速度",
    element: "属性伤害",
    satiety: "饱食下降",
    san: "理智下降",
    stamina: "耐力",
    cooldown: "技能冷却",
    breed: "配种速度",
  };
  return `${label[effect.stat]} ${sign}${effect.value}%${who}`;
}

export function liveStats(table: PalTable, pal: PalRecord, input: StatInput): StatResult {
  const level = clamp(input.level, 1, LEVEL_CAP);
  const stars = clamp(input.stars, 0, STAR_CAP);
  const warnings: string[] = [];
  if (input.level !== level) warnings.push(`等级按 1–${LEVEL_CAP} 收进了 ${level}。`);
  if (input.stars !== stars) warnings.push(`浓缩星按 0–${STAR_CAP} 收进了 ${stars}。`);

  const seen = new Set<string>();
  const chosen: string[] = [];
  for (const id of input.passiveIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    chosen.push(id);
    if (chosen.length === PASSIVE_CAP) break;
  }
  if (input.passiveIds.length > chosen.length) warnings.push("一只帕鲁最多 4 条不同词条，多出来的没算。");

  const percents: Record<StatKey, number> = { hp: 0, attack: 0, defense: 0 };
  const extras: string[] = [];
  for (const id of chosen) {
    const passive = table.passiveById.get(id);
    if (!passive) {
      warnings.push("有一条词条不在这张表里，跳过了。");
      continue;
    }
    if (passive.effects.length === 0) {
      warnings.push(`${passive.name}没有可计入生命、攻击、防御的数值。${passive.note ?? ""}`.trim());
    }
    for (const effect of passive.effects) {
      if (effect.target === "self" && (effect.stat === "hp" || effect.stat === "attack" || effect.stat === "defense")) {
        percents[effect.stat] += effect.value;
      } else {
        extras.push(`${passive.name}：${effectLine(effect)}`);
      }
    }
    if (passive.filled) extras.push(`${passive.name}：数字从 1.0.5 的说明文字核对，效果栏本身是空的。`);
    if (passive.note) extras.push(`${passive.name}：${passive.note}`);
  }

  const iv = {
    hp: clamp(input.iv.hp, 0, IV_CAP),
    attack: clamp(input.iv.attack, 0, IV_CAP),
    defense: clamp(input.iv.defense, 0, IV_CAP),
  };
  const souls = {
    hp: clamp(input.souls.hp, 0, SOUL_CAP),
    attack: clamp(input.souls.attack, 0, SOUL_CAP),
    defense: clamp(input.souls.defense, 0, SOUL_CAP),
  };

  const lines: StatLine[] = [
    { key: "hp", label: "生命", value: combatStat("hp", pal.hp, level, iv.hp, stars, souls.hp, percents.hp) },
    {
      key: "attack",
      label: "攻击",
      value: combatStat("attack", pal.shot, level, iv.attack, stars, souls.attack, percents.attack),
    },
    {
      key: "melee",
      label: "近战",
      value: combatStat("attack", pal.melee, level, iv.attack, stars, souls.attack, 0),
    },
    {
      key: "defense",
      label: "防御",
      value: combatStat("defense", pal.defense, level, iv.defense, stars, souls.defense, percents.defense),
    },
  ];

  return { lines, extras, warnings };
}
