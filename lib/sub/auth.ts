import { createHash, timingSafeEqual } from "node:crypto";

/**
 * 只认查询参数 `token`，并且必须等于 SUB_ACCESS_TOKEN。
 * 没配置口令时一律拒绝。先哈希再比较，避免按长度提前返回。
 */
export function accessGranted(provided: string, expected: string | undefined): boolean {
  if (!expected) return false;
  const left = createHash("sha256").update(provided).digest();
  const right = createHash("sha256").update(expected).digest();
  return timingSafeEqual(left, right);
}

export function readAccessToken(request: Request): string {
  try {
    return new URL(request.url).searchParams.get("token") ?? "";
  } catch {
    return "";
  }
}

/** 上游必须是 https，并且不能指回本机。地址本身只存在环境变量里。 */
export function isAllowedUpstream(raw: string): boolean {
  if (!raw || raw.length > 2048) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return false;
  if (host === "0.0.0.0" || host === "::1" || host === "::") return false;
  if (/^127\./.test(host) || /^169\.254\./.test(host)) return false;
  return true;
}

export function readUpstreamUrl(): string | null {
  const raw = process.env.SUB_UPSTREAM_URL?.trim() ?? "";
  return isAllowedUpstream(raw) ? raw : null;
}
