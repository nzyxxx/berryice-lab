/** 日志里的地址只留到 /24 或 IPv6 前三段，避免整段客户端地址进日志。 */
export function redactIp(ip: string): string {
  const value = ip.trim().slice(0, 128);
  if (!value || value === "local") return "local";
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.\d{1,3}$/.exec(value);
  if (v4) return `${v4[1]}.${v4[2]}.${v4[3]}.0`;
  if (value.includes(":")) {
    const groups = value.split(":");
    return `${groups.slice(0, 3).join(":")}::`;
  }
  return "redacted";
}

export function clientAddress(request: Request): string {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 128);
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last.slice(0, 128);
  }
  return "local";
}

export type SubLogEvent = {
  client: string;
  status: number;
  ip: string;
  result: string;
};

function logToken(value: string, max: number): string {
  const clean = value.replace(/[^\w.-]/g, "").slice(0, max);
  return clean || "unknown";
}

/** 日志行只有客户端、状态、打码地址和枚举结果。再扫一遍已知机密，防止调用方把地址塞进字段。 */
export function formatSubLog(event: SubLogEvent, secrets: readonly string[] = []): string {
  const status = Number.isInteger(event.status) ? event.status : 0;
  const line = `sub client=${logToken(event.client, 32)} status=${status} ip=${redactIp(event.ip)} result=${logToken(event.result, 32)}`;
  return scrubSecrets(line, secrets);
}

export function scrubSecrets(text: string, secrets: readonly string[]): string {
  let out = text;
  for (const secret of secrets) {
    if (secret.length < 8) continue;
    out = out.split(secret).join("[redacted]");
  }
  return out.replace(/([?&](?:token|access_token|auth)=)[^&\s]+/gi, "$1[redacted]");
}

function configuredSecrets(): string[] {
  const secrets: string[] = [];
  const upstream = process.env.SUB_UPSTREAM_URL?.trim() ?? "";
  const access = process.env.SUB_ACCESS_TOKEN?.trim() ?? "";
  if (upstream) secrets.push(upstream);
  if (access) secrets.push(access);
  if (!upstream) return secrets;
  try {
    const url = new URL(upstream);
    if (url.hostname) secrets.push(url.hostname);
    if (url.username) secrets.push(url.username);
    if (url.password) secrets.push(url.password);
    for (const value of url.searchParams.values()) {
      if (value) secrets.push(value);
    }
  } catch {
    // 配错的地址按整段原文打码，不再拆。
  }
  return secrets;
}

export function logSub(event: SubLogEvent): void {
  console.info(formatSubLog(event, configuredSecrets()));
}
