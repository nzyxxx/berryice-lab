import { passiveSummary } from "./text";
import type { PalRecord, PassiveRecord } from "./types";

export type PassiveTone = "all" | "positive" | "negative" | "mixed" | "unparsed";

export type PassiveBrowse = {
  q?: string;
  stat?: string;
  rank?: number | "all";
  tone?: PassiveTone;
};

export function browsePassives(passives: readonly PassiveRecord[], query: PassiveBrowse): PassiveRecord[] {
  const q = query.q?.trim().toLowerCase() ?? "";
  return passives
    .filter((passive) => {
      if (q) {
        const hay = [passive.name, passive.nameEn, passive.id, ...passive.aliases, passiveSummary(passive)].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (query.stat && query.stat !== "all") {
        const matched = passive.effects.some((effect) =>
          query.stat === "other" ? !["attack", "defense", "hp", "work", "move", "element"].includes(effect.stat) : effect.stat === query.stat
        );
        if (!matched) return false;
      }
      if (typeof query.rank === "number" && passive.rank !== query.rank) return false;
      const positive = passive.effects.some((effect) => effect.value > 0);
      const negative = passive.effects.some((effect) => effect.value < 0);
      if (query.tone === "positive" && !(positive && !negative)) return false;
      if (query.tone === "negative" && !(negative && !positive)) return false;
      if (query.tone === "mixed" && !(positive && negative)) return false;
      if (query.tone === "unparsed" && passive.effects.length > 0) return false;
      return true;
    })
    .sort((a, b) => b.rank - a.rank || a.name.localeCompare(b.name, "zh"));
}

export type BrowseQuery = {
  q?: string;
  element?: string;
  job?: string;
  minRank?: number;
  nocturnal?: boolean;
  pool?: "any" | "pool" | "special";
  size?: string;
};

function score(pal: PalRecord, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const dex = `${pal.dex}${pal.suffix}`.toLowerCase();
  const fields = [pal.name, pal.nameEn, pal.id, dex, `#${dex}`];
  if (fields.some((field) => field.toLowerCase() === q) || dex === q.replace(/^#/, "")) return 0;
  if (fields.some((field) => field.toLowerCase().startsWith(q))) return 1;
  if (fields.some((field) => field.toLowerCase().includes(q))) return 2;
  return 99;
}

export function matchesQuery(pal: PalRecord, query: string): boolean {
  return score(pal, query) < 99;
}

export function browsePals(pals: readonly PalRecord[], query: BrowseQuery): PalRecord[] {
  const minRank = query.minRank && query.minRank > 0 ? query.minRank : 1;
  const filtered = pals.filter((pal) => {
    if (query.element && !pal.elements.includes(query.element)) return false;
    if (query.job && (pal.work[query.job] ?? 0) < minRank) return false;
    if (query.nocturnal && !pal.nocturnal) return false;
    if (query.pool === "pool" && !pal.pool) return false;
    if (query.pool === "special" && pal.pool) return false;
    if (query.size && pal.size !== query.size) return false;
    if (query.q && !matchesQuery(pal, query.q)) return false;
    return true;
  });
  if (query.q?.trim()) {
    return filtered.slice().sort((a, b) => score(a, query.q ?? "") - score(b, query.q ?? "") || a.dex - b.dex || a.id.localeCompare(b.id));
  }
  return filtered.slice().sort((a, b) => a.dex - b.dex || a.suffix.localeCompare(b.suffix) || a.id.localeCompare(b.id));
}
