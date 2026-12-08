import { pairsFor, type BreedCode, type PairHit } from "./breed";
import { inheritanceOdds, type InheritOdds } from "./inherit";
import type { PalTable } from "./table";

export type SpeciesNode = {
  id: string;
  via: "catch" | "same" | "special" | "formula" | "stop";
  parents: [SpeciesNode, SpeciesNode] | null;
  note: string;
};

export type PlanStep = {
  parents: [string, string];
  childId: string;
  via: SpeciesNode["via"];
  note: string;
};

export type PassiveRoute = {
  id: string;
  carrierIds: string[];
  direct: PairHit | null;
};

export type BreedPlan = {
  tree: SpeciesNode;
  steps: PlanStep[];
  pair: PairHit | null;
  leftIds: string[];
  rightIds: string[];
  passives: PassiveRoute[];
  odds: InheritOdds;
  cakeOdds: InheritOdds;
};

function pairScore(table: PalTable, pair: PairHit): number {
  const ranks = pair.parents.map((id) => table.byId.get(id)?.rank ?? 0);
  return Math.min(...ranks) * 1_000_000 + ranks.reduce((sum, rank) => sum + rank, 0);
}

function bestPair(table: PalTable, pairs: readonly PairHit[]): PairHit | null {
  if (pairs.length === 0) return null;
  return pairs.slice().sort((a, b) => {
    const delta = pairScore(table, b) - pairScore(table, a);
    if (delta !== 0) return delta;
    return `${a.parents[0]}|${a.parents[1]}`.localeCompare(`${b.parents[0]}|${b.parents[1]}`);
  })[0];
}

/** 给目标挑一对稳定的亲代：不在普通池就优先特殊组合，在池里就挑两边都比较常见的普通组合。 */
export function recommendPair(table: PalTable, childId: string): PairHit | null {
  const found = pairsFor(table, childId);
  if (!found.ok) return null;
  const pal = table.byId.get(childId);
  const specials = found.pairs.filter((pair) => pair.code === "special");
  if (pal && !pal.pool) return bestPair(table, specials) ?? found.pairs.find((pair) => pair.code === "same") ?? null;
  const formulas = found.pairs.filter(
    (pair) => pair.code === "formula" && pair.parents.every((id) => table.byId.get(id)?.pool)
  );
  return bestPair(table, formulas) ?? found.pairs.find((pair) => pair.code === "same") ?? null;
}

export function speciesTree(table: PalTable, id: string, depth = 4, seen: ReadonlySet<string> = new Set()): SpeciesNode {
  const pal = table.byId.get(id);
  if (!pal) return { id, via: "stop", parents: null, note: "图鉴里没有这只。" };
  if (seen.has(id)) return { id, via: "stop", parents: null, note: "路线绕回去了，停在这里。" };
  if (depth <= 0) {
    return {
      id,
      via: pal.pool ? "catch" : "stop",
      parents: null,
      note: pal.pool ? "可以直接抓。" : "再往上这版没有展开。",
    };
  }
  const nextSeen = new Set(seen);
  nextSeen.add(id);
  const pair = recommendPair(table, id);
  if (!pair || pair.code === "same") {
    return {
      id,
      via: pal.pool ? "catch" : "same",
      parents: null,
      note: pal.pool ? "在普通池里，可以直接抓。要留住种类就两只互配。" : "不在普通池里，只能同种相配。",
    };
  }
  const parentNode = (parentId: string): SpeciesNode => {
    const parent = table.byId.get(parentId);
    if (!parent) return { id: parentId, via: "stop", parents: null, note: "图鉴里没有这只亲代。" };
    if (parent.pool) return { id: parentId, via: "catch", parents: null, note: "可以直接抓，再拿来当亲代。" };
    return speciesTree(table, parentId, depth - 1, nextSeen);
  };
  const via: SpeciesNode["via"] = pair.code === "special" ? "special" : "formula";
  const note = pal.pool
    ? "也可以直接抓。下面是一条用更常见亲代配出它的路。"
    : pair.code === "special"
      ? "普通组合出不了它，只能走特殊组合。"
      : "按阶级公式配出。";
  return { id, via, parents: [parentNode(pair.parents[0]), parentNode(pair.parents[1])], note };
}

export function flattenPlan(node: SpeciesNode): PlanStep[] {
  if (!node.parents) return [];
  const [left, right] = node.parents;
  return [
    ...flattenPlan(left),
    ...flattenPlan(right),
    { parents: [left.id, right.id], childId: node.id, via: node.via, note: node.note },
  ];
}

export function planBreeding(table: PalTable, targetId: string, passiveIds: readonly string[]): BreedPlan {
  const unique = [...new Set(passiveIds.filter(Boolean))].slice(0, 4);
  const tree = speciesTree(table, targetId, 4);
  const steps = flattenPlan(tree);
  const pair = recommendPair(table, targetId);
  const found = pairsFor(table, targetId);
  const passives = unique.map((id) => {
    const carrierIds = table.pals.filter((pal) => pal.innate.includes(id)).map((pal) => pal.id);
    let direct: PairHit | null = null;
    if (found.ok) {
      for (const carrierId of carrierIds) {
        direct = found.pairs.find((item) => item.parents.includes(carrierId)) ?? null;
        if (direct) break;
      }
    }
    return { id, carrierIds, direct };
  });
  const mid = Math.ceil(unique.length / 2);
  return {
    tree,
    steps,
    pair,
    leftIds: unique.slice(0, mid),
    rightIds: unique.slice(mid),
    passives,
    odds: inheritanceOdds(unique.length, unique.length, false),
    cakeOdds: inheritanceOdds(unique.length, unique.length, true),
  };
}

export function stepCode(via: SpeciesNode["via"]): BreedCode | "catch" | "stop" {
  if (via === "special" || via === "formula" || via === "same") return via;
  return via;
}
