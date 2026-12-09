import { WORK_TABLE } from "./data/work";
import { PASSIVE_CAP } from "./stats";
import type { PalTable } from "./table";
import type { PalRecord } from "./types";

/** 公开机制里的工作速度基础值。个体值不加这项。 */
export const WORK_SPEED_BASE = 70;
export const WORK_RANK_CAP = 10;

export const WORK_JOBS = [
  { id: "kindling", label: "生火" },
  { id: "watering", label: "浇水" },
  { id: "planting", label: "播种" },
  { id: "generating", label: "发电" },
  { id: "handcraft", label: "手工作业" },
  { id: "gathering", label: "采集" },
  { id: "logging", label: "伐木" },
  { id: "mining", label: "采矿" },
  { id: "medicine", label: "制药" },
  { id: "cooling", label: "冷却" },
  { id: "transport", label: "搬运" },
  { id: "farming", label: "牧场" },
] as const;

/** 文件名沿用攻略包里的 palwork 图标，前缀和适性 id 不是同一套拼写。 */
export const WORK_ICON: Record<(typeof WORK_JOBS)[number]["id"], string> = {
  kindling: "/palworld/guides-20261119/kindling_生火__T_icon_palwork_00.webp",
  watering: "/palworld/guides-20261119/watering_浇水__T_icon_palwork_01.webp",
  planting: "/palworld/guides-20261119/planting_播种__T_icon_palwork_02.webp",
  generating: "/palworld/guides-20261119/generating-electricity_发电__T_icon_palwork_03.webp",
  handcraft: "/palworld/guides-20261119/handiwork_手工作业__T_icon_palwork_04.webp",
  gathering: "/palworld/guides-20261119/gathering_采集__T_icon_palwork_05.webp",
  logging: "/palworld/guides-20261119/lumbering_伐木__T_icon_palwork_06.webp",
  mining: "/palworld/guides-20261119/mining_采矿__T_icon_palwork_07.webp",
  medicine: "/palworld/guides-20261119/medicine-production_制药__T_icon_palwork_08.webp",
  cooling: "/palworld/guides-20261119/cooling_冷却__T_icon_palwork_10.webp",
  transport: "/palworld/guides-20261119/transporting_搬运__T_icon_palwork_11.webp",
  farming: "/palworld/guides-20261119/farming_牧场__T_icon_palwork_12.webp",
};

export type WorkJobId = (typeof WORK_JOBS)[number]["id"];

export const WORK_HARD = [
  { id: "easy", label: "轻松", rate: 0.7 },
  { id: "normal", label: "普通", rate: 1 },
  { id: "hard", label: "困难", rate: 1.25 },
  { id: "veryHard", label: "残酷", rate: 1.5 },
] as const;

export type WorkHardId = (typeof WORK_HARD)[number]["id"];

export type WorkRow = {
  id: WorkJobId;
  label: string;
  baseRank: number;
  rank: number;
  available: boolean;
  power: number | null;
  capped: boolean;
};

export type WorkResult = {
  shownSpeed: number;
  rows: WorkRow[];
  warnings: string[];
};

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

export function workPassivePercent(table: PalTable, passiveIds: readonly string[]): { percent: number; warnings: string[] } {
  const warnings: string[] = [];
  const seen = new Set<string>();
  let percent = 0;
  let used = 0;
  for (const id of passiveIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    used += 1;
    if (used > PASSIVE_CAP) {
      warnings.push("一只帕鲁最多 4 条不同词条，多出来的没算。");
      break;
    }
    const passive = table.passiveById.get(id);
    if (!passive) {
      warnings.push("有一条词条不在这张表里，跳过了。");
      continue;
    }
    const self = passive.effects.filter((effect) => effect.stat === "work" && effect.target === "self");
    const trainer = passive.effects.filter((effect) => effect.stat === "work" && effect.target === "trainer");
    if (self.length === 0 && trainer.length === 0) {
      warnings.push(`${passive.name}不加帕鲁的工作速度。${passive.note ?? ""}`.trim());
    }
    for (const effect of self) percent += effect.value;
    if (trainer.length > 0) warnings.push(`${passive.name}加的是玩家工作速度，不加在帕鲁身上。`);
    if (passive.filled && self.length > 0) warnings.push(`${passive.name}的工作速度数字是从说明文字核对的。`);
  }
  return { percent, warnings };
}

export function workEfficiency(
  table: PalTable,
  pal: PalRecord,
  input: { stars: number; souls: number; hard: WorkHardId; passiveIds: readonly string[] }
): WorkResult {
  const stars = clamp(input.stars, 0, 4);
  const souls = clamp(input.souls, 0, 20);
  const hard = WORK_HARD.find((mode) => mode.id === input.hard) ?? WORK_HARD[1];
  const { percent, warnings } = workPassivePercent(table, input.passiveIds);
  if (input.stars !== stars) warnings.push("浓缩星按 0–4 收进了。");
  if (input.souls !== souls) warnings.push("工作速度强化按 0–20 收进了。");

  const selfRate = Math.max(0.1, 1 + percent / 100);
  const shownSpeed = WORK_SPEED_BASE * selfRate * (1 + 0.03 * souls);
  const jobRate = selfRate * (1 + 0.03 * souls) * hard.rate;

  const rows: WorkRow[] = WORK_JOBS.map((job) => {
    const baseRank = pal.work[job.id] ?? 0;
    const rank = baseRank + stars;
    if (baseRank === 0 && stars === 0) {
      return { id: job.id, label: job.label, baseRank, rank, available: false, power: null, capped: false };
    }
    const tableRank = Math.min(rank, WORK_RANK_CAP);
    const speeds = WORK_TABLE[job.id];
    const power = speeds ? speeds[tableRank] * jobRate : null;
    return {
      id: job.id,
      label: job.label,
      baseRank,
      rank,
      available: power != null,
      power,
      capped: rank > WORK_RANK_CAP,
    };
  });

  if (stars > 0) warnings.push("浓缩按 1.0 的公开规则，每星给全部工作适性 +1，不改工作速度这条属性。");
  if (rows.some((row) => row.capped)) warnings.push("速度表只到 10 级，再高的星级按 10 级算。");

  return { shownSpeed, rows, warnings };
}
