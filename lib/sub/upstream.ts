import { SubFailure } from "./failures";
import { SUB_UPSTREAM_MAX_BYTES, SUB_UPSTREAM_TIMEOUT_MS } from "./limits";

export type UpstreamInit = {
  method: "GET";
  redirect: "follow";
  cache: "no-store";
  credentials: "omit";
  headers: { "user-agent": string; accept: string };
  signal: AbortSignal;
};

export type UpstreamFetcher = (url: string, init: UpstreamInit) => Promise<Response>;

export type UpstreamResult = {
  body: string;
  headers: Headers;
};

function isTimeout(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("name" in error)) return false;
  const name = String(error.name);
  return name === "AbortError" || name === "TimeoutError";
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

async function readLimited(response: Response, maxBytes: number): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) {
    const text = await response.text();
    if (Buffer.byteLength(text) > maxBytes) throw new SubFailure("oversize");
    return text.replace(/^\uFEFF/, "");
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new SubFailure("oversize");
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof SubFailure) throw error;
    if (isTimeout(error)) throw new SubFailure("timeout");
    throw new SubFailure("network");
  }

  const text = new TextDecoder("utf-8", { fatal: false }).decode(concatBytes(chunks));
  return text.replace(/^\uFEFF/, "");
}

async function defaultFetch(url: string, init: UpstreamInit): Promise<Response> {
  return fetch(url, init);
}

export async function fetchUpstream(
  url: string,
  userAgent: string,
  options: { fetch?: UpstreamFetcher; timeoutMs?: number; maxBytes?: number } = {},
): Promise<UpstreamResult> {
  const timeoutMs = options.timeoutMs ?? SUB_UPSTREAM_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? SUB_UPSTREAM_MAX_BYTES;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await (options.fetch ?? defaultFetch)(url, {
      method: "GET",
      redirect: "follow",
      cache: "no-store",
      credentials: "omit",
      headers: { "user-agent": userAgent, accept: "*/*" },
      signal: controller.signal,
    });
    if (response.url && !response.url.startsWith("https:")) {
      await response.body?.cancel().catch(() => undefined);
      throw new SubFailure("status");
    }
    // Some panels (V2Board-style) mislabel Clash/URI payloads as text/html.
    // Reject real HTML from the body in renderers; do not trust Content-Type alone.
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      throw new SubFailure("status");
    }
    const declared = Number(response.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > maxBytes) {
      await response.body?.cancel().catch(() => undefined);
      throw new SubFailure("oversize");
    }
    const body = await readLimited(response, maxBytes);
    if (!body.trim()) throw new SubFailure("invalid");
    return { body, headers: response.headers };
  } catch (error) {
    if (error instanceof SubFailure) throw error;
    if (isTimeout(error)) throw new SubFailure("timeout");
    throw new SubFailure("network");
  } finally {
    clearTimeout(timer);
  }
}
