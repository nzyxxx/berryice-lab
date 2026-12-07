import { SUB_CACHE_TTL_MS, SUB_RATE_LIMIT, SUB_RATE_WINDOW_MS } from "./limits";

export type RateBuckets = {
  get(key: string): number[] | undefined;
  set(key: string, stamps: number[]): void;
  prune(now: number): void;
};

export type CacheEntry = {
  body: string;
  userinfo: string | null;
  interval: string | null;
  storedAt: number;
};

export type SubRuntime = {
  buckets: RateBuckets;
  cache: Map<string, CacheEntry>;
};

export function createMemoryBuckets(): RateBuckets {
  const map = new Map<string, number[]>();
  return {
    get(key) {
      return map.get(key);
    },
    set(key, stamps) {
      if (!map.has(key) && map.size >= 5000) {
        throw new Error("rate limit store full");
      }
      map.set(key, stamps);
    },
    prune(now) {
      if (map.size < 256) return;
      for (const [key, stamps] of map) {
        const fresh = stamps.filter((stamp) => now - stamp < SUB_RATE_WINDOW_MS && stamp <= now);
        if (fresh.length === 0) map.delete(key);
        else map.set(key, fresh);
      }
    },
  };
}

export function createSubRuntime(): SubRuntime {
  return { buckets: createMemoryBuckets(), cache: new Map() };
}

const sharedRuntime = createSubRuntime();

export function sharedSubRuntime(): SubRuntime {
  return sharedRuntime;
}

export type RateDecision = { ok: true } | { ok: false; retryAfter: number };

/** 存储抛错时拒绝，而不是放行。超限的这一下不写进窗口，窗口到期后能自己恢复。 */
export function takeRateToken(ip: string, now: number, buckets: RateBuckets): RateDecision {
  try {
    buckets.prune(now);
    const key = (ip || "unknown").slice(0, 128) || "unknown";
    const fresh = (buckets.get(key) ?? []).filter((stamp) => stamp <= now && now - stamp < SUB_RATE_WINDOW_MS);
    if (fresh.length >= SUB_RATE_LIMIT) {
      buckets.set(key, fresh);
      const retryAfter = Math.max(1, Math.ceil((fresh[0] + SUB_RATE_WINDOW_MS - now) / 1000));
      return { ok: false, retryAfter };
    }
    fresh.push(now);
    buckets.set(key, fresh);
    return { ok: true };
  } catch {
    return { ok: false, retryAfter: 60 };
  }
}

export function readConvertedCache(cache: Map<string, CacheEntry>, key: string, now: number): CacheEntry | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (!entry.body.trim() || now < entry.storedAt || now - entry.storedAt >= SUB_CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return entry;
}

export function writeConvertedCache(
  cache: Map<string, CacheEntry>,
  key: string,
  entry: Omit<CacheEntry, "storedAt">,
  now: number,
): void {
  if (!entry.body.trim()) return;
  cache.set(key, { ...entry, storedAt: now });
}
