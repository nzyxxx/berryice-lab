import type { PalTable } from "./table";
import { WORK_JOBS, workEfficiency, type WorkHardId, type WorkJobId } from "./work";

export type CrewOptions = {
  stars: number;
  souls: number;
  hard: WorkHardId;
  passiveIds: readonly string[];
};

export type JobCandidate = {
  palId: string;
  rank: number;
  power: number;
};

export type CrewSlot = {
  palId: string;
  job: WorkJobId;
  rank: number;
  power: number;
};

export type JobCoverage = {
  job: WorkJobId;
  requested: boolean;
  minRank: number;
  members: { palId: string; rank: number; power: number }[];
  ok: boolean;
};

const DEFAULTS: CrewOptions = { stars: 0, souls: 0, hard: "normal", passiveIds: [] };

export function jobCandidates(table: PalTable, job: WorkJobId, options: CrewOptions = DEFAULTS, minRank = 1): JobCandidate[] {
  const rows: JobCandidate[] = [];
  for (const pal of table.pals) {
    const rank = pal.work[job] ?? 0;
    if (rank < minRank) continue;
    const result = workEfficiency(table, pal, options);
    const row = result.rows.find((item) => item.id === job);
    if (!row?.power) continue;
    rows.push({ palId: pal.id, rank, power: row.power });
  }
  return rows.sort((a, b) => b.rank - a.rank || b.power - a.power || a.palId.localeCompare(b.palId));
}

export function suggestCrew(
  table: PalTable,
  jobs: readonly { job: WorkJobId; minRank: number }[],
  options: CrewOptions = DEFAULTS,
  limit = 12
): { slots: CrewSlot[]; coverage: JobCoverage[] } {
  const requested = jobs.filter((item, index, list) => list.findIndex((other) => other.job === item.job) === index);
  const pools = new Map(requested.map((item) => [item.job, jobCandidates(table, item.job, options, item.minRank)]));
  const scarce = requested.slice().sort((a, b) => (pools.get(a.job)?.length ?? 0) - (pools.get(b.job)?.length ?? 0));
  const used = new Set<string>();
  const slots: CrewSlot[] = [];

  function take(job: WorkJobId): boolean {
    if (slots.length >= limit) return false;
    const next = (pools.get(job) ?? []).find((candidate) => !used.has(candidate.palId));
    if (!next) return false;
    used.add(next.palId);
    slots.push({ palId: next.palId, job, rank: next.rank, power: next.power });
    return true;
  }

  for (const item of scarce) take(item.job);
  let added = true;
  while (slots.length < limit && added) {
    added = false;
    const needBackup = scarce
      .filter((item) => slots.filter((slot) => slot.job === item.job).length < 2)
      .sort((a, b) => slots.filter((slot) => slot.job === a.job).length - slots.filter((slot) => slot.job === b.job).length);
    for (const item of needBackup) {
      if (take(item.job)) {
        added = true;
        break;
      }
    }
  }

  return { slots, coverage: coverCrew(table, slots.map((slot) => slot.palId), requested, options) };
}

export function coverCrew(
  table: PalTable,
  palIds: readonly string[],
  requested: readonly { job: WorkJobId; minRank: number }[],
  options: CrewOptions = DEFAULTS
): JobCoverage[] {
  const ask = new Map(requested.map((item) => [item.job, item.minRank]));
  return WORK_JOBS.map((job) => {
    const minRank = ask.get(job.id) ?? 1;
    const members = palIds.flatMap((palId) => {
      const pal = table.byId.get(palId);
      const rank = pal?.work[job.id] ?? 0;
      if (!pal || rank <= 0) return [];
      const result = workEfficiency(table, pal, options);
      const power = result.rows.find((row) => row.id === job.id)?.power ?? 0;
      return [{ palId, rank, power }];
    });
    members.sort((a, b) => b.rank - a.rank || b.power - a.power);
    const wanted = ask.has(job.id);
    return {
      job: job.id,
      requested: wanted,
      minRank: wanted ? minRank : 1,
      members,
      ok: wanted ? members.some((member) => member.rank >= minRank) : members.length > 0,
    };
  });
}
