import dropsJson from "./data/drops.json";
import innateZhJson from "./data/innate-zh.json";
import partnerZhJson from "./data/partner-zh.json";
import skillZhJson from "./data/skill-zh.json";

export type DropLine = {
  item: string;
  qty: string;
  prob: string;
  icon: string;
};

export type PalDrops = {
  normal: DropLine[];
  alpha: DropLine[];
};

const skillZh = skillZhJson as Record<string, string>;
const partnerZh = partnerZhJson as Record<string, { title: string; desc: string }>;
const drops = dropsJson as Record<string, PalDrops>;
const innateZh = innateZhJson as Record<string, { id: string; name: string }[]>;

const emptyDrops: PalDrops = { normal: [], alpha: [] };

export function skillLabel(name: string): string {
  return skillZh[name] ?? name;
}

export function partnerCopy(id: string): { title: string; desc: string } | null {
  return partnerZh[id] ?? null;
}

export function partnerLine(id: string): string {
  const copy = partnerCopy(id);
  if (!copy) return "暂无";
  const title = copy.title.trim();
  if (title !== "" && title !== "-") return title;
  const desc = copy.desc.trim();
  return desc || "暂无";
}

export function palDrops(id: string): PalDrops {
  return drops[id] ?? emptyDrops;
}

export function innateLine(id: string): string {
  const list = innateZh[id] ?? [];
  if (list.length === 0) return "没有天生词条。";
  return list.map((item) => item.name).join("、");
}

export function palIconSrc(id: string): string {
  return `/palworld/icons/T_${id}_icon_normal.webp`;
}

export function dropIconSrc(file: string): string {
  return `/palworld/drop-icons/${file}`;
}
