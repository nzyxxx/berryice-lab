import type { PassiveEffect, PassiveRecord } from "./types";

const STAT_LABEL: Record<PassiveEffect["stat"], string> = {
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

export function effectText(effect: PassiveEffect): string {
  const sign = effect.value > 0 ? "+" : "";
  const who = effect.target === "trainer" ? "（给玩家）" : "";
  if (effect.stat === "element") return `${effect.element ?? "属性"}属性伤害 ${sign}${effect.value}%${who}`;
  return `${STAT_LABEL[effect.stat]} ${sign}${effect.value}%${who}`;
}

export function passiveSummary(passive: PassiveRecord): string {
  if (passive.effects.length === 0) return passive.note || "这张表没有可计算的数值。";
  return passive.effects.map(effectText).join(" · ");
}

export const SIZE_LABEL: Record<string, string> = {
  XS: "特小",
  S: "小",
  M: "中",
  L: "大",
  XL: "特大",
};

export const TRAVEL_LABEL: Record<string, string> = {
  none: "不能骑",
  ground: "地面骑乘",
  water: "水上骑乘",
  flying: "飞行骑乘",
};

export function sizeLabel(size: string): string {
  return SIZE_LABEL[size] ?? (size || "体型未知");
}

export function travelLabel(travel: string): string {
  return TRAVEL_LABEL[travel] ?? travel;
}
