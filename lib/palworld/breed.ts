import { comboKey, palLabel, type PalTable } from "./table";
import type { PalRecord } from "./types";

export type BreedCode = "special" | "same" | "formula";

export type BreedChild = {
  id: string;
  code: BreedCode;
  targetRank?: number;
  distance?: number;
};

export type BreedResult =
  | { ok: false; code: "missing"; message: string }
  | { ok: true; code: BreedCode; children: BreedChild[]; message: string };

export type PairHit = {
  parents: [string, string];
  code: BreedCode;
};

function better(pal: PalRecord, distance: number, best: PalRecord, bestDistance: number): boolean {
  if (distance !== bestDistance) return distance < bestDistance;
  if (pal.rank !== best.rank) return pal.rank > best.rank;
  return pal.dex < best.dex;
}

export function closestInPool(table: PalTable, target: number): { pal: PalRecord; distance: number } | null {
  let best: PalRecord | null = null;
  let bestDistance = Infinity;
  for (const pal of table.pool) {
    const distance = Math.abs(pal.rank - target);
    if (!best || better(pal, distance, best, bestDistance)) {
      best = pal;
      bestDistance = distance;
    }
  }
  return best ? { pal: best, distance: bestDistance } : null;
}

function childMessage(table: PalTable, children: BreedChild[]): string {
  const names = children.map((child) => {
    const pal = table.byId.get(child.id);
    return pal ? palLabel(pal) : child.id;
  });
  return names.join("、");
}

export function breed(table: PalTable, leftId: string, rightId: string): BreedResult {
  const left = table.byId.get(leftId);
  const right = table.byId.get(rightId);
  if (!left || !right) {
    return { ok: false, code: "missing", message: "图鉴里没有这只帕鲁，不能配。" };
  }

  const special = table.combos.get(comboKey(left.id, right.id));
  if (special?.length === 1 && special[0] === left.id && left.id === right.id) {
    const excluded = left.pool ? "" : "它不在普通配种池里，只有同种相配才会出这只。";
    return {
      ok: true,
      code: "same",
      children: [{ id: left.id, code: "same", targetRank: left.rank, distance: 0 }],
      message: `同种相配，后代还是${palLabel(left)}。${excluded}`.trim(),
    };
  }
  if (special && special.length > 0) {
    const children = special.map((id) => ({ id, code: "special" as const }));
    const gender = special.length > 1 ? "这一对有两种结果，游戏按父母性别决定是哪一只。表里没有性别条件，两种都列出来。" : "";
    return {
      ok: true,
      code: "special",
      children,
      message: `特殊组合，公式不适用。后代是${childMessage(table, children)}。${gender}`.trim(),
    };
  }

  if (left.id === right.id) {
    const excluded = left.pool ? "" : "它不在普通配种池里，只有同种相配才会出这只。";
    return {
      ok: true,
      code: "same",
      children: [{ id: left.id, code: "same", targetRank: left.rank, distance: 0 }],
      message: `同种相配，后代还是${palLabel(left)}。${excluded}`.trim(),
    };
  }

  const targetRank = Math.floor((left.rank + right.rank + 1) / 2);
  const found = closestInPool(table, targetRank);
  if (!found) {
    return { ok: false, code: "missing", message: "普通配种池是空的，算不出后代。" };
  }
  return {
    ok: true,
    code: "formula",
    children: [{ id: found.pal.id, code: "formula", targetRank, distance: found.distance }],
    message: `目标阶级 ${targetRank}，最近的是${palLabel(found.pal)}（阶级 ${found.pal.rank}，差 ${found.distance}）。`,
  };
}

const reverseCache = new WeakMap<PalTable, Map<string, PairHit[]>>();

function parentOrder(table: PalTable, a: string, b: string): [string, string] {
  const left = table.byId.get(a);
  const right = table.byId.get(b);
  const dexA = left?.dex ?? 0;
  const dexB = right?.dex ?? 0;
  if (dexA !== dexB) return dexA < dexB ? [a, b] : [b, a];
  return a < b ? [a, b] : [b, a];
}

export function pairsFor(table: PalTable, childId: string): { ok: false; message: string } | { ok: true; pairs: PairHit[] } {
  if (!table.byId.has(childId)) return { ok: false, message: "图鉴里没有这只帕鲁。" };
  let index = reverseCache.get(table);
  if (!index) {
    index = new Map();
    const ids = table.pals.map((pal) => pal.id);
    for (let i = 0; i < ids.length; i++) {
      for (let j = i; j < ids.length; j++) {
        const result = breed(table, ids[i], ids[j]);
        if (!result.ok) continue;
        for (const child of result.children) {
          const list = index.get(child.id) ?? [];
          list.push({ parents: parentOrder(table, ids[i], ids[j]), code: result.code });
          index.set(child.id, list);
        }
      }
    }
    reverseCache.set(table, index);
  }
  return { ok: true, pairs: index.get(childId) ?? [] };
}

export type BreedStep = { parents: [string, string]; childId: string; code: BreedCode };

export function routeFor(table: PalTable, targetId: string, passiveId: string): { steps: BreedStep[]; message: string } {
  const target = table.byId.get(targetId);
  if (!target) return { steps: [], message: "图鉴里没有这只目标。" };
  const carriers = table.pals.filter((pal) => pal.innate.includes(passiveId));
  const pairs = pairsFor(table, targetId);
  if (!pairs.ok) return { steps: [], message: pairs.message };
  if (carriers.length === 0) {
    return {
      steps: [],
      message: "数据里没有写明谁天生带着这条。词条跟个体走，不跟种类走。先让亲代个体带上它，再用下面的组合配出目标。",
    };
  }

  const carrierIds = new Set(carriers.map((pal) => pal.id));
  const direct = pairs.pairs.find((pair) => carrierIds.has(pair.parents[0]) || carrierIds.has(pair.parents[1]));
  if (direct) {
    return {
      steps: [{ parents: direct.parents, childId: targetId, code: direct.code }],
      message: "这一对里有天生持有者，配出来的种类就是目标。词条还得那只持有者个体自己带着。",
    };
  }

  const parentIds = new Set(pairs.pairs.flatMap((pair) => pair.parents));
  for (const carrier of carriers) {
    for (const other of table.pals) {
      if (other.id === carrier.id) continue;
      const first = breed(table, carrier.id, other.id);
      if (!first.ok) continue;
      for (const mid of first.children) {
        if (!parentIds.has(mid.id)) continue;
        const second = pairs.pairs.find((pair) => pair.parents.includes(mid.id));
        if (!second) continue;
        return {
          steps: [
            { parents: parentOrder(table, carrier.id, other.id), childId: mid.id, code: first.code },
            { parents: second.parents, childId: targetId, code: second.code },
          ],
          message: "天生持有者不能一步配出目标。下面是两代以内的一条路，词条要沿着这几只个体传下去。",
        };
      }
    }
  }

  const names = carriers.map((pal) => palLabel(pal)).join("、");
  return {
    steps: [],
    message: `天生持有者是${names}。两代以内没有配到目标的路，更长的路线这版不往下搜。`,
  };
}
