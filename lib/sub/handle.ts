import { accessGranted, readAccessToken, readUpstreamUrl } from "./auth";
import { resolveClient, type SubClient } from "./clients";
import { SubFailure, failureStatus } from "./failures";
import { pickUpstreamHints, subscriptionHeaders } from "./headers";
import { renderClashMeta } from "./meta-config";
import { clientAddress, logSub, type SubLogEvent } from "./redact";
import { renderSingBox } from "./singbox";
import { renderTextProfile } from "./text-profile";
import { fetchUpstream, type UpstreamFetcher } from "./upstream";
import { createSubRuntime, readConvertedCache, sharedSubRuntime, takeRateToken, writeConvertedCache, type SubRuntime } from "./runtime";

export type SubHandlerDeps = {
  fetch?: UpstreamFetcher;
  runtime?: SubRuntime;
  now?: () => number;
  timeoutMs?: number;
  maxBytes?: number;
  logger?: (event: SubLogEvent) => void;
};

function plain(body: string, status: number, extra?: Headers): Response {
  const headers = extra ?? new Headers();
  if (!headers.has("content-type")) headers.set("content-type", "text/plain; charset=utf-8");
  headers.set("cache-control", "private, no-store");
  headers.set("x-robots-tag", "noindex, nofollow, noarchive");
  return new Response(body, { status, headers });
}

function renderClient(client: SubClient, body: string): string {
  switch (client.kind) {
    case "meta":
      return renderClashMeta(body);
    case "sing-box":
      return renderSingBox(body);
    case "quanx":
    case "loon":
    case "shadowrocket":
      return renderTextProfile(body, client.kind);
    default:
      throw new SubFailure("invalid");
  }
}

/**
 * 私有订阅转换。上游地址和访问口令只来自环境变量。
 * 日志只有客户端种类、状态码、打码 IP 和枚举结果。
 */
export async function handleSubscription(request: Request, clientParam: string, deps: SubHandlerDeps = {}): Promise<Response> {
  const client = resolveClient(clientParam);
  const runtime = deps.runtime ?? sharedSubRuntime();
  const now = deps.now?.() ?? Date.now();
  const ip = clientAddress(request);
  const logger = deps.logger ?? logSub;
  const log = (status: number, result: string) => logger({ client: client?.id ?? "unknown", status, ip, result });

  const decision = takeRateToken(ip, now, runtime.buckets);
  if (!decision.ok) {
    log(429, "rate-limit");
    const headers = new Headers();
    headers.set("retry-after", String(decision.retryAfter));
    return plain("rate limit exceeded", 429, headers);
  }
  if (!client) {
    log(404, "not-found");
    return plain("not found", 404);
  }
  if (!accessGranted(readAccessToken(request), process.env.SUB_ACCESS_TOKEN)) {
    log(401, "unauthorized");
    return plain("unauthorized", 401);
  }

  const upstream = readUpstreamUrl();
  if (!upstream) {
    log(502, "unconfigured");
    return plain("bad gateway", 502);
  }

  const cached = readConvertedCache(runtime.cache, client.cacheKey, now);
  if (cached) {
    log(200, "cache");
    return new Response(cached.body, {
      status: 200,
      headers: subscriptionHeaders({
        contentType: client.contentType,
        filename: client.filename,
        userinfo: cached.userinfo,
        interval: cached.interval,
      }),
    });
  }

  try {
    const fetched = await fetchUpstream(upstream, client.userAgent, {
      fetch: deps.fetch,
      timeoutMs: deps.timeoutMs,
      maxBytes: deps.maxBytes,
    });
    const body = renderClient(client, fetched.body);
    const hints = pickUpstreamHints(fetched.headers, upstream);
    writeConvertedCache(runtime.cache, client.cacheKey, { body, ...hints }, now);
    log(200, "ok");
    return new Response(body, {
      status: 200,
      headers: subscriptionHeaders({
        contentType: client.contentType,
        filename: client.filename,
        userinfo: hints.userinfo,
        interval: hints.interval,
      }),
    });
  } catch (error) {
    const reason = error instanceof SubFailure ? error.reason : "invalid";
    const status = failureStatus(reason);
    log(status, reason);
    return plain(status === 504 ? "gateway timeout" : "bad gateway", status);
  }
}

export { createSubRuntime };
