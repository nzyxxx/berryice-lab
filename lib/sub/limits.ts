/** 私有订阅接口的边界。改这些数字要同时改测试。 */
export const SUB_RATE_LIMIT = 15;
export const SUB_RATE_WINDOW_MS = 60_000;
export const SUB_CACHE_TTL_MS = 10 * 60_000;
export const SUB_UPSTREAM_TIMEOUT_MS = 12_000;
export const SUB_UPSTREAM_MAX_BYTES = 2 * 1024 * 1024;
