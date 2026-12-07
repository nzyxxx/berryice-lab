const USERINFO_PART = /^(?:upload|download|total|expire)=\d{1,20}$/i;

export function isSafeUserInfo(value: string): boolean {
  const parts = value.split(";").map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0 || parts.length > 4) return false;
  const keys = new Set<string>();
  for (const part of parts) {
    if (!USERINFO_PART.test(part)) return false;
    const key = part.slice(0, part.indexOf("=")).toLowerCase();
    if (keys.has(key)) return false;
    keys.add(key);
  }
  return true;
}

function mentionsHost(value: string, upstreamUrl: string): boolean {
  try {
    const host = new URL(upstreamUrl).hostname.toLowerCase();
    return Boolean(host) && value.toLowerCase().includes(host);
  } catch {
    return true;
  }
}

export function pickUpstreamHints(
  headers: Headers,
  upstreamUrl: string,
): { userinfo: string | null; interval: string | null } {
  const rawInfo = headers.get("subscription-userinfo");
  const rawInterval = headers.get("profile-update-interval");
  const userinfo =
    rawInfo && isSafeUserInfo(rawInfo) && !mentionsHost(rawInfo, upstreamUrl) ? rawInfo.trim() : null;
  const interval = rawInterval && /^\d{1,5}$/.test(rawInterval.trim()) ? rawInterval.trim() : null;
  return { userinfo, interval };
}

function contentDisposition(filename: string): string {
  const safe = filename.replace(/[^\w.-]/g, "") || "profile.txt";
  return `attachment; filename="${safe}"`;
}

/** 只留下订阅客户端要的两枚头。其余上游头（含 Set-Cookie、Server、Via）一律不转发。 */
export function subscriptionHeaders(options: {
  contentType: string;
  filename: string;
  userinfo: string | null;
  interval: string | null;
}): Headers {
  const headers = new Headers();
  headers.set("content-type", options.contentType);
  headers.set("cache-control", "private, no-store");
  headers.set("x-robots-tag", "noindex, nofollow, noarchive");
  headers.set("referrer-policy", "no-referrer");
  headers.set("content-disposition", contentDisposition(options.filename));
  if (options.userinfo) headers.set("subscription-userinfo", options.userinfo);
  if (options.interval) headers.set("profile-update-interval", options.interval);
  return headers;
}
