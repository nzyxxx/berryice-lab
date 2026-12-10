/** 1.0.5 的 BP_PalGameSetting：继承条数和随机追加都是权重 4,3,2,1。 */
export const INHERIT_WEIGHT = [0, 0.4, 0.3, 0.2, 0.1] as const;
const RANDOM_NONE = 0.4;

export function binom(n: number, k: number): number {
  if (k < 0 || n < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  let result = 1;
  for (let i = 1; i <= k; i++) result = (result * (n - k + i)) / i;
  return result;
}

export type InheritOdds = {
  /** 正好继承这些、没有多带的亲代词条、也没有随机词条。 */
  exact: number;
  /** 想要的都在，允许多带亲代词条和随机词条。 */
  contains: number;
  /** 下标是继承到的亲代词条数量，不含之后追加的随机词条。 */
  parentCounts: number[];
};

function parentCounts(poolSize: number): number[] {
  const counts = [0, 0, 0, 0, 0];
  if (poolSize <= 0) {
    counts[0] = 1;
    return counts;
  }
  for (let roll = 1; roll <= 4; roll++) {
    counts[Math.min(roll, poolSize)] += INHERIT_WEIGHT[roll];
  }
  return counts;
}

function exactNormal(poolSize: number, desired: number): number {
  if (desired < 0 || desired > 4 || desired > poolSize) return 0;
  if (desired === 0) return poolSize === 0 ? RANDOM_NONE : 0;
  let inherit = 0;
  for (let roll = 1; roll <= 4; roll++) {
    if (Math.min(roll, poolSize) !== desired) continue;
    inherit += INHERIT_WEIGHT[roll] / binom(poolSize, desired);
  }
  return desired === 4 ? inherit : inherit * RANDOM_NONE;
}

function containsNormal(poolSize: number, desired: number): number {
  if (desired <= 0) return 1;
  if (desired > poolSize || desired > 4) return 0;
  let chance = 0;
  for (let roll = 1; roll <= 4; roll++) {
    const take = Math.min(roll, poolSize);
    if (take < desired) continue;
    chance += INHERIT_WEIGHT[roll] * (binom(poolSize - desired, take - desired) / binom(poolSize, take));
  }
  return chance;
}

function exactCake(poolSize: number, desired: number): number {
  if (poolSize >= 4) return desired === 4 ? 1 / binom(poolSize, 4) : 0;
  return 0;
}

function containsCake(poolSize: number, desired: number): number {
  if (desired <= 0) return 1;
  if (desired > poolSize) return 0;
  if (poolSize < 4) return 1;
  if (desired > 4) return 0;
  return binom(poolSize - desired, 4 - desired) / binom(poolSize, 4);
}

export function uniquePassives(left: readonly string[], right: readonly string[]): string[] {
  const seen = new Set<string>();
  const pool: string[] = [];
  for (const id of [...left, ...right]) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    pool.push(id);
  }
  return pool;
}

export function inheritanceOdds(poolSize: number, desired: number, cake: boolean): InheritOdds {
  return {
    exact: cake ? exactCake(poolSize, desired) : exactNormal(poolSize, desired),
    contains: cake ? containsCake(poolSize, desired) : containsNormal(poolSize, desired),
    parentCounts: cake ? cakeCounts(poolSize) : parentCounts(poolSize),
  };
}

function cakeCounts(poolSize: number): number[] {
  const counts = [0, 0, 0, 0, 0];
  if (poolSize >= 4) counts[4] = 1;
  else counts[poolSize] = 1;
  return counts;
}

export function percentLabel(chance: number): string {
  if (!Number.isFinite(chance) || chance <= 0) return "0%";
  if (chance >= 1) return "100%";
  const pct = Math.round(chance * 10000) / 100;
  return `${pct}%`;
}

export function eggsPerSuccess(chance: number): number | null {
  if (!Number.isFinite(chance) || chance <= 0) return null;
  return 1 / chance;
}
