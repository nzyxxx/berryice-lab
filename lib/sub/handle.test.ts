import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";

import { parse } from "yaml";

import robots from "../../app/robots.ts";
import { headerNav, moduleLinks } from "../site-config.ts";
import { handleSubscription, createSubRuntime } from "./handle.ts";
import { SUB_CACHE_TTL_MS, SUB_RATE_LIMIT, SUB_RATE_WINDOW_MS, SUB_UPSTREAM_MAX_BYTES, SUB_UPSTREAM_TIMEOUT_MS } from "./limits.ts";
import { formatSubLog, logSub } from "./redact.ts";
import { readConvertedCache, writeConvertedCache } from "./runtime.ts";
import { renderSingBox } from "./singbox.ts";
import type { UpstreamFetcher, UpstreamInit } from "./upstream.ts";

const UPSTREAM = "https://canary-upstream.example/feed?token=CANARY-UPSTREAM-TOKEN-9f3a";
const ACCESS = "CANARY-ACCESS-TOKEN-9f3a";
const HTML = readFileSync(new URL("./fixtures/error.html", import.meta.url), "utf8");
const CLASH = readFileSync(new URL("./fixtures/clash.yaml", import.meta.url), "utf8");
const QX = readFileSync(new URL("./fixtures/quantumultx.conf", import.meta.url), "utf8");
const LOON = readFileSync(new URL("./fixtures/loon.conf", import.meta.url), "utf8");
const ROCKET = readFileSync(new URL("./fixtures/shadowrocket.txt", import.meta.url), "utf8");
const SINGBOX = readFileSync(new URL("./fixtures/singbox.json", import.meta.url), "utf8");

const REAL_NAMES = [
  "🇭🇰 香港 01",
  "🇭🇰 HK-02",
  "🇭🇰 香港 01 2",
  "🇯🇵 日本东京 01",
  "🇯🇵 JP-Osaka-02",
  "🇸🇬 新加坡-01",
  "🇸🇬 SG 02",
  "🇺🇸 US West 01",
  "🇹🇼 台湾 01",
  "自定义 01",
];
const INFO_NAMES = ["剩余流量:100.5 GB", "距离下次重置:3 天", "套餐到期:2026-12-01"];

function assertClean(value: string) {
  assert.equal(value.includes("canary-upstream.example"), false);
  assert.equal(value.includes("CANARY-UPSTREAM-TOKEN-9f3a"), false);
  assert.equal(value.includes(ACCESS), false);
  assert.equal(value.includes(UPSTREAM), false);
}

function headerText(headers: Headers): string {
  return [...headers.entries()].map(([key, value]) => `${key}: ${value}`).join("\n");
}

function subRequest(client: string, token = ACCESS, ip = "203.0.113.45", extraHeaders?: HeadersInit): Request {
  return new Request(`https://berryice.cn/sub/${client}?token=${encodeURIComponent(token)}`, {
    headers: { "x-real-ip": ip, ...extraHeaders },
  });
}

function okBody(body: string, headers?: Record<string, string>): Response {
  return new Response(body, { status: 200, headers });
}

function scripted(handler: (url: string, init: UpstreamInit) => Response | Promise<Response>) {
  const calls: { url: string; init: UpstreamInit }[] = [];
  const fetchImpl: UpstreamFetcher = async (url, init) => {
    calls.push({ url, init });
    return handler(url, init);
  };
  return { fetchImpl, calls };
}

async function withEnv<T>(fn: () => Promise<T>): Promise<T> {
  const previousUrl = process.env.SUB_UPSTREAM_URL;
  const previousToken = process.env.SUB_ACCESS_TOKEN;
  process.env.SUB_UPSTREAM_URL = UPSTREAM;
  process.env.SUB_ACCESS_TOKEN = ACCESS;
  try {
    return await fn();
  } finally {
    if (previousUrl === undefined) delete process.env.SUB_UPSTREAM_URL;
    else process.env.SUB_UPSTREAM_URL = previousUrl;
    if (previousToken === undefined) delete process.env.SUB_ACCESS_TOKEN;
    else process.env.SUB_ACCESS_TOKEN = previousToken;
  }
}

describe("private subscription converter", { concurrency: false }, () => {
  test("published limits stay at the private-endpoint contract", () => {
    assert.equal(SUB_RATE_LIMIT, 15);
    assert.equal(SUB_RATE_WINDOW_MS, 60_000);
    assert.equal(SUB_CACHE_TTL_MS, 600_000);
    assert.equal(SUB_UPSTREAM_TIMEOUT_MS, 12_000);
    assert.equal(SUB_UPSTREAM_MAX_BYTES, 2 * 1024 * 1024);
    assert.equal(path.basename(fileURLToPath(import.meta.url)), "handle.test.ts");
  });

  test("clash and stash share one post-processed meta profile", async () => {
    await withEnv(async () => {
      const runtime = createSubRuntime();
      const upstream = scripted(() =>
        okBody(CLASH, {
          "subscription-userinfo": "upload=1; download=2; total=3; expire=4",
          "profile-update-interval": "24",
          "set-cookie": "sid=CANARY-ACCESS-TOKEN-9f3a",
          server: "canary-upstream.example",
          via: "1.1 canary-upstream.example",
          "x-powered-by": "canary-upstream.example",
          "x-upstream-host": "canary-upstream.example",
          "content-disposition": "attachment; filename=canary-upstream.example.yaml",
        }),
      );
      const clash = await handleSubscription(subRequest("clash"), "clash", {
        fetch: upstream.fetchImpl,
        runtime,
        now: () => 1_000,
      });
      const clashBody = await clash.text();
      const stash = await handleSubscription(subRequest("stash", ACCESS, "198.51.100.20"), "stash", {
        fetch: upstream.fetchImpl,
        runtime,
        now: () => 1_000,
      });
      const stashBody = await stash.text();

      assert.equal(clash.status, 200);
      assert.equal(stash.status, 200);
      assert.equal(clashBody, stashBody);
      assert.equal(upstream.calls.length, 1);
      assert.equal(upstream.calls[0]?.url, UPSTREAM);
      assert.equal(upstream.calls[0]?.init.headers["user-agent"], "ClashMeta/1.0");
      assert.equal(JSON.stringify(upstream.calls[0]?.init.headers).includes(ACCESS), false);
      assert.equal(clash.headers.get("content-type"), "text/yaml; charset=utf-8");
      assert.equal(stash.headers.get("content-disposition"), 'attachment; filename="stash.yaml"');
      assert.equal(clash.headers.get("content-disposition"), 'attachment; filename="clash.yaml"');
      assert.equal(clash.headers.get("subscription-userinfo"), "upload=1; download=2; total=3; expire=4");
      assert.equal(clash.headers.get("profile-update-interval"), "24");
      assert.equal(clash.headers.get("cache-control"), "private, no-store");
      assert.match(clash.headers.get("x-robots-tag") ?? "", /noindex/);
      assert.equal(clash.headers.get("set-cookie"), null);
      assert.equal(clash.headers.get("server"), null);
      assert.equal(clash.headers.get("via"), null);
      assert.equal(clash.headers.get("x-powered-by"), null);
      assert.equal(clash.headers.get("x-upstream-host"), null);
      assertClean(clashBody);
      assertClean(headerText(clash.headers));

      const doc = parse(clashBody, { logLevel: "silent" }) as {
        "allow-lan": boolean;
        proxies: { name: string; server: string; password?: string }[];
        "proxy-groups": { name: string; type: string; proxies: string[] }[];
        rules: string[];
        dns: { enable: boolean; "enhanced-mode": string; "fake-ip-range": string };
        "rule-providers": Record<string, { url: string; behavior: string }>;
        "external-controller"?: string;
        secret?: string;
      };
      assert.equal(doc["allow-lan"], false);
      assert.equal(doc["external-controller"], undefined);
      assert.equal(doc.secret, undefined);
      assert.equal(clashBody.includes("fixture-controller-secret"), false);
      assert.equal(clashBody.includes("高级专线"), false);
      assert.equal(clashBody.includes("流媒体解锁"), false);
      assert.equal(clashBody.includes("redir-host"), false);
      assert.equal(doc.dns.enable, true);
      assert.equal(doc.dns["enhanced-mode"], "fake-ip");
      assert.equal(doc.dns["fake-ip-range"], "198.18.0.1/16");
      assert.deepEqual(doc.proxies.map((proxy) => proxy.name), [...REAL_NAMES, ...INFO_NAMES]);
      assert.equal(doc.proxies[0]?.server, "hk1.example");
      assert.equal(doc.proxies[0]?.password, "fixture-password");
      assert.equal(new Set(doc.proxies.map((proxy) => proxy.name)).size, doc.proxies.length);

      const groups = Object.fromEntries(doc["proxy-groups"].map((group) => [group.name, group]));
      assert.equal(groups["♻️ 自动选择"]?.type, "url-test");
      assert.deepEqual(groups["♻️ 自动选择"]?.proxies, REAL_NAMES);
      assert.equal(groups["✈️ 故障转移"]?.type, "fallback");
      assert.deepEqual(groups["✈️ 故障转移"]?.proxies, REAL_NAMES);
      assert.deepEqual(groups["🇭🇰 香港"]?.proxies, REAL_NAMES.slice(0, 3));
      assert.deepEqual(groups["🇯🇵 日本"]?.proxies, REAL_NAMES.slice(3, 5));
      assert.deepEqual(groups["🇸🇬 新加坡"]?.proxies, REAL_NAMES.slice(5, 7));
      assert.equal(groups["🇺🇸 美国"], undefined);
      assert.equal(groups["🇹🇼 台湾"], undefined);
      assert.deepEqual(groups["📊 订阅信息"]?.proxies, INFO_NAMES);
      assert.equal(groups["📊 订阅信息"]?.type, "select");
      for (const infoName of INFO_NAMES) {
        assert.equal(groups["🚀 节点选择"]?.proxies.includes(infoName), false);
        assert.equal(groups["♻️ 自动选择"]?.proxies.includes(infoName), false);
        assert.equal(groups["✈️ 故障转移"]?.proxies.includes(infoName), false);
      }
      assert.equal(groups["🚀 节点选择"]?.proxies[0], "♻️ 自动选择");
      assert.equal(groups["🚀 节点选择"]?.proxies.at(-1), "DIRECT");
      assert.equal(doc.rules.at(-1), "MATCH,🚀 节点选择");
      assert.ok(doc.rules.includes("GEOIP,CN,DIRECT,no-resolve"));
      assert.ok(doc.rules.includes("IP-CIDR,192.168.0.0/16,DIRECT,no-resolve"));
      assert.ok(doc.rules.includes("IP-CIDR,127.0.0.0/8,DIRECT,no-resolve"));
      assert.ok(doc.rules.includes("DOMAIN,localhost,DIRECT"));
      assert.ok(doc.rules.includes("RULE-SET,private,DIRECT"));
      assert.ok(doc.rules.includes("RULE-SET,openai,🚀 节点选择"));
      assert.ok(doc.rules.includes("RULE-SET,netflix,🚀 节点选择"));
      assert.ok(doc.rules.includes("RULE-SET,gfw,🚀 节点选择"));
      assert.ok(doc.rules.includes("RULE-SET,cn,DIRECT"));
      assert.equal(doc["rule-providers"].ai?.url, "https://cdn.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/category-ai-!cn.yaml");
      assert.equal(doc["rule-providers"].gfw?.behavior, "domain");
      assert.equal(doc["rule-providers"]["geoip-cn"]?.behavior, "ipcidr");
    });
  });

  test("region codes are flagged and ordinary words are not", async () => {
    await withEnv(async () => {
      const yaml = [
        "proxies:",
        "  - {name: TW-1, type: ss, server: a.example, port: 1, cipher: aes-256-gcm, password: fixture-password}",
        "  - {name: US-1, type: ss, server: a.example, port: 1, cipher: aes-256-gcm, password: fixture-password}",
        "  - {name: SG-1, type: ss, server: a.example, port: 1, cipher: aes-256-gcm, password: fixture-password}",
        "  - {name: JP-1, type: ss, server: a.example, port: 1, cipher: aes-256-gcm, password: fixture-password}",
        "  - {name: HK01, type: ss, server: a.example, port: 1, cipher: aes-256-gcm, password: fixture-password}",
        "  - {name: NODE 01, type: ss, server: a.example, port: 1, cipher: aes-256-gcm, password: fixture-password}",
        "  - {name: INFO 01, type: ss, server: a.example, port: 1, cipher: aes-256-gcm, password: fixture-password}",
        "  - {name: AUTO 01, type: ss, server: a.example, port: 1, cipher: aes-256-gcm, password: fixture-password}",
        "  - {name: CACHE 01, type: ss, server: a.example, port: 1, cipher: aes-256-gcm, password: fixture-password}",
      ].join("\n");
      const runtime = createSubRuntime();
      const upstream = scripted(() => okBody(yaml));
      const response = await handleSubscription(subRequest("clash"), "clash", { fetch: upstream.fetchImpl, runtime });
      const doc = parse(await response.text(), { logLevel: "silent" }) as { proxies: { name: string }[] };
      assert.deepEqual(
        doc.proxies.map((proxy) => proxy.name),
        ["🇹🇼 TW-1", "🇺🇸 US-1", "🇸🇬 SG-1", "🇯🇵 JP-1", "🇭🇰 HK01", "NODE 01", "INFO 01", "AUTO 01", "CACHE 01"],
      );
    });
  });

  test("sing-box passes through json, converts clash yaml, and rejects html", async () => {
    await withEnv(async () => {
      const runtime = createSubRuntime();
      const upstream = scripted(() => okBody(SINGBOX));
      const passed = await handleSubscription(subRequest("sing-box"), "sing-box", { fetch: upstream.fetchImpl, runtime });
      const passedBody = await passed.text();
      assert.equal(passed.status, 200);
      assert.equal(passed.headers.get("content-type"), "application/json; charset=utf-8");
      assert.equal(upstream.calls[0]?.init.headers["user-agent"], "sing-box/1.11.0");
      assert.match(passedBody, /fixture-proxy/);
      assert.equal(passedBody.includes("🚀 节点选择"), false);
      assertClean(passedBody);

      const convertedRuntime = createSubRuntime();
      const convertedFetch = scripted(() => okBody(CLASH));
      const converted = await handleSubscription(subRequest("sing-box"), "sing-box", {
        fetch: convertedFetch.fetchImpl,
        runtime: convertedRuntime,
      });
      const config = JSON.parse(await converted.text()) as {
        outbounds: { type: string; tag: string; outbounds?: string[]; tls?: { enabled?: boolean; server_name?: string } }[];
        route: { final: string; rules: { ip_is_private?: boolean; outbound?: string; rule_set?: string | string[] }[] };
      };
      assert.equal(converted.status, 200);
      const auto = config.outbounds.find((item) => item.tag === "♻️ 自动选择");
      assert.equal(auto?.type, "urltest");
      assert.deepEqual(auto?.outbounds, REAL_NAMES);
      assert.equal(config.outbounds.some((item) => item.type === "vmess" && item.tag === "🇯🇵 日本东京 01"), true);
      const trojan = config.outbounds.find((item) => item.tag === "🇸🇬 新加坡-01");
      assert.equal(trojan?.type, "trojan");
      assert.equal(trojan?.tls?.enabled, true);
      assert.equal(trojan?.tls?.server_name, "sg1.example");
      const info = config.outbounds.find((item) => item.tag === "📊 订阅信息");
      assert.deepEqual(info?.outbounds, INFO_NAMES);
      assert.equal(auto?.outbounds?.some((tag) => INFO_NAMES.includes(tag)), false);
      assert.equal(config.route.final, "🚀 节点选择");
      assert.equal(config.route.rules.some((rule) => rule.ip_is_private === true && rule.outbound === "direct"), true);
      assert.equal(config.route.rules.some((rule) => rule.rule_set === "geosite-gfw" && rule.outbound === "🚀 节点选择"), true);
      assert.equal(
        config.route.rules.some((rule) => Array.isArray(rule.rule_set) && rule.rule_set.includes("geosite-cn") && rule.outbound === "direct"),
        true,
      );

      const html = await handleSubscription(subRequest("sing-box"), "sing-box", {
        fetch: scripted(() => okBody(HTML)).fetchImpl,
        runtime: createSubRuntime(),
      });
      const htmlBody = await html.text();
      assert.equal(html.status, 502);
      assert.equal(htmlBody, "bad gateway");
      assertClean(htmlBody);

      const mislabeled = await handleSubscription(subRequest("clash"), "clash", {
        fetch: scripted(() => okBody(CLASH, { "content-type": "text/html; charset=UTF-8" })).fetchImpl,
        runtime: createSubRuntime(),
      });
      assert.equal(mislabeled.status, 200);
      assert.equal(mislabeled.headers.get("content-type"), "text/yaml; charset=utf-8");
      const mislabeledBody = await mislabeled.text();
      assert.match(mislabeledBody, /proxies:/);
      assertClean(mislabeledBody);

      const errorJson = await handleSubscription(subRequest("sing-box"), "sing-box", {
        fetch: scripted(() => okBody(`{"error":"CANARY-UPSTREAM-TOKEN-9f3a"}`)).fetchImpl,
        runtime: createSubRuntime(),
      });
      const errorBody = await errorJson.text();
      assert.equal(errorJson.status, 502);
      assert.equal(errorBody, "bad gateway");
      assertClean(errorBody);
    });
  });

  test("sing-box maps vless reality without dropping the node", () => {
    const yaml = [
      "proxies:",
      "  - name: US 01",
      "    type: vless",
      "    server: us.example",
      "    port: 443",
      "    uuid: 22222222-2222-2222-2222-222222222222",
      "    flow: xtls-rprx-vision",
      "    tls: true",
      "    servername: us.example",
      "    client-fingerprint: chrome",
      "    network: ws",
      "    ws-opts:",
      "      path: /fixture",
      "      headers:",
      "        Host: us.example",
      "    reality-opts:",
      "      public-key: fixture-public-key",
      "      short-id: abcd",
    ].join("\n");
    const config = JSON.parse(renderSingBox(yaml)) as {
      outbounds: { type?: string; tag?: string; flow?: string; tls?: { reality?: { public_key?: string } }; transport?: { type?: string; path?: string } }[];
    };
    const node = config.outbounds.find((item) => item.tag === "🇺🇸 US 01");
    assert.equal(node?.type, "vless");
    assert.equal(node?.flow, "xtls-rprx-vision");
    assert.equal(node?.tls?.reality?.public_key, "fixture-public-key");
    assert.equal(node?.transport?.type, "ws");
    assert.equal(node?.transport?.path, "/fixture");
  });

  test("quantumult x, loon, and shadowrocket pass through their own configs", async () => {
    await withEnv(async () => {
      const cases = [
        { client: "quanx", body: QX, type: "text/plain; charset=utf-8", agent: "Quantumult X" },
        { client: "loon", body: LOON, type: "text/plain; charset=utf-8", agent: "Loon/1.0" },
        { client: "shadowrocket", body: ROCKET, type: "text/plain; charset=utf-8", agent: "Shadowrocket/2.2.0" },
      ];
      for (const item of cases) {
        const runtime = createSubRuntime();
        const upstream = scripted(() =>
          okBody(item.body, { "subscription-userinfo": "upload=9; download=8; total=7; expire=6" }),
        );
        const response = await handleSubscription(subRequest(item.client), item.client, { fetch: upstream.fetchImpl, runtime });
        assert.equal(response.status, 200);
        assert.equal(await response.text(), item.body);
        assert.equal(response.headers.get("content-type"), item.type);
        assert.equal(response.headers.get("subscription-userinfo"), "upload=9; download=8; total=7; expire=6");
        assert.equal(upstream.calls[0]?.init.headers["user-agent"], item.agent);
      }

      const encoded = Buffer.from(ROCKET, "utf8").toString("base64");
      const rocket = await handleSubscription(subRequest("shadowrocket"), "shadowrocket", {
        fetch: scripted(() => okBody(encoded)).fetchImpl,
        runtime: createSubRuntime(),
      });
      assert.equal(rocket.status, 200);
      assert.equal(await rocket.text(), encoded);

      const rejected = await handleSubscription(subRequest("quanx"), "quanx", {
        fetch: scripted(() => okBody(CLASH)).fetchImpl,
        runtime: createSubRuntime(),
      });
      assert.equal(rejected.status, 502);
      assert.equal(await rejected.text(), "bad gateway");

      const html = await handleSubscription(subRequest("loon"), "loon", {
        fetch: scripted(() => okBody(HTML)).fetchImpl,
        runtime: createSubRuntime(),
      });
      assert.equal(html.status, 502);
      assertClean(await html.text());
    });
  });

  test("access token is required and is not the upstream secret", async () => {
    await withEnv(async () => {
      const fetchImpl: UpstreamFetcher = async () => {
        throw new Error(`should not fetch ${UPSTREAM}`);
      };
      const missing = await handleSubscription(new Request("https://berryice.cn/sub/clash"), "clash", {
        fetch: fetchImpl,
        runtime: createSubRuntime(),
      });
      const wrong = await handleSubscription(subRequest("clash", "nope"), "clash", {
        fetch: fetchImpl,
        runtime: createSubRuntime(),
      });
      const headerOnly = await handleSubscription(
        new Request("https://berryice.cn/sub/clash", { headers: { authorization: `Bearer ${ACCESS}` } }),
        "clash",
        { fetch: fetchImpl, runtime: createSubRuntime() },
      );
      assert.equal(missing.status, 401);
      assert.equal(wrong.status, 401);
      assert.equal(headerOnly.status, 401);
      assert.equal(await missing.text(), "unauthorized");
      assert.equal(await wrong.text(), "unauthorized");
      assertClean(await headerOnly.text());

      delete process.env.SUB_ACCESS_TOKEN;
      const closed = await handleSubscription(subRequest("clash", ACCESS), "clash", {
        fetch: fetchImpl,
        runtime: createSubRuntime(),
      });
      assert.equal(closed.status, 401);
      process.env.SUB_ACCESS_TOKEN = ACCESS;

      process.env.SUB_UPSTREAM_URL = "http://canary-upstream.example/feed?token=CANARY-UPSTREAM-TOKEN-9f3a";
      const insecure = await handleSubscription(subRequest("clash"), "clash", {
        fetch: fetchImpl,
        runtime: createSubRuntime(),
      });
      const insecureBody = await insecure.text();
      assert.equal(insecure.status, 502);
      assert.equal(insecureBody, "bad gateway");
      assertClean(insecureBody);
    });
  });

  test("rate limit is per IP and fails closed when storage throws", async () => {
    await withEnv(async () => {
      const runtime = createSubRuntime();
      let fetches = 0;
      const fetchImpl: UpstreamFetcher = async () => {
        fetches += 1;
        return okBody(QX);
      };
      const now = { value: 5_000 };
      for (let attempt = 0; attempt < SUB_RATE_LIMIT; attempt += 1) {
        const response = await handleSubscription(subRequest("quanx"), "quanx", {
          fetch: fetchImpl,
          runtime,
          now: () => now.value,
        });
        assert.equal(response.status, 200);
      }
      const blocked = await handleSubscription(subRequest("quanx", ACCESS, "203.0.113.45"), "quanx", {
        fetch: fetchImpl,
        runtime,
        now: () => now.value,
      });
      assert.equal(blocked.status, 429);
      assert.equal(await blocked.text(), "rate limit exceeded");
      assert.equal(blocked.headers.get("retry-after"), "60");
      const other = await handleSubscription(subRequest("quanx", ACCESS, "198.51.100.8"), "quanx", {
        fetch: fetchImpl,
        runtime,
        now: () => now.value,
      });
      assert.equal(other.status, 200);
      assert.equal(fetches, 1);

      now.value += SUB_RATE_WINDOW_MS;
      const later = await handleSubscription(subRequest("quanx"), "quanx", {
        fetch: fetchImpl,
        runtime,
        now: () => now.value,
      });
      assert.equal(later.status, 200);

      const broken = createSubRuntime();
      broken.buckets = {
        get() {
          throw new Error(`store down ${UPSTREAM} ${ACCESS}`);
        },
        set() {
          throw new Error(`store down ${UPSTREAM} ${ACCESS}`);
        },
        prune() {
          throw new Error(`store down ${UPSTREAM} ${ACCESS}`);
        },
      };
      const lines: string[] = [];
      const closed = await handleSubscription(subRequest("quanx"), "quanx", {
        fetch: fetchImpl,
        runtime: broken,
        logger: (event) => lines.push(formatSubLog(event, [UPSTREAM, ACCESS, "canary-upstream.example"])),
      });
      assert.equal(closed.status, 429);
      assertClean(await closed.text());
      assert.equal(lines.length, 1);
      assertClean(lines.join("\n"));
    });
  });

  test("converted bodies cache for ten minutes and errors do not", async () => {
    await withEnv(async () => {
      const runtime = createSubRuntime();
      let fetches = 0;
      const fetchImpl: UpstreamFetcher = async () => {
        fetches += 1;
        return okBody(LOON);
      };
      const first = await handleSubscription(subRequest("loon"), "loon", { fetch: fetchImpl, runtime, now: () => 10 });
      const second = await handleSubscription(subRequest("loon"), "loon", {
        fetch: fetchImpl,
        runtime,
        now: () => 10 + SUB_CACHE_TTL_MS - 1,
      });
      assert.equal(first.status, 200);
      assert.equal(second.status, 200);
      assert.equal(fetches, 1);
      const expired = await handleSubscription(subRequest("loon"), "loon", {
        fetch: fetchImpl,
        runtime,
        now: () => 10 + SUB_CACHE_TTL_MS,
      });
      assert.equal(expired.status, 200);
      assert.equal(fetches, 2);

      const failing = createSubRuntime();
      let failures = 0;
      const failFetch: UpstreamFetcher = async () => {
        failures += 1;
        return new Response(`CANARY-UPSTREAM-TOKEN-9f3a ${UPSTREAM}`, { status: 500 });
      };
      const bad = await handleSubscription(subRequest("loon"), "loon", { fetch: failFetch, runtime: failing, now: () => 1 });
      const again = await handleSubscription(subRequest("loon"), "loon", { fetch: failFetch, runtime: failing, now: () => 2 });
      assert.equal(bad.status, 502);
      assert.equal(again.status, 502);
      assert.equal(await bad.text(), "bad gateway");
      assert.equal(failures, 2);
      assertClean(await again.text());

      writeConvertedCache(runtime.cache, "empty", { body: "  ", userinfo: null, interval: null }, 0);
      assert.equal(readConvertedCache(runtime.cache, "empty", 0), null);
    });
  });

  test("timeout, oversize, and unexpected bodies stay generic", async () => {
    await withEnv(async () => {
      const hanging: UpstreamFetcher = (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener("abort", () => {
            const error = new Error(`aborted ${UPSTREAM}`);
            error.name = "AbortError";
            reject(error);
          });
        });
      const timed = await handleSubscription(subRequest("shadowrocket"), "shadowrocket", {
        fetch: hanging,
        runtime: createSubRuntime(),
        timeoutMs: 30,
      });
      assert.equal(timed.status, 504);
      assert.equal(await timed.text(), "gateway timeout");
      assertClean(headerText(timed.headers));

      const oversized = await handleSubscription(subRequest("shadowrocket"), "shadowrocket", {
        fetch: async () => okBody("x".repeat(80)),
        runtime: createSubRuntime(),
        maxBytes: 32,
      });
      assert.equal(oversized.status, 502);
      assert.equal(await oversized.text(), "bad gateway");

      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new Uint8Array(40));
          controller.close();
        },
      });
      const streamed = await handleSubscription(subRequest("shadowrocket"), "shadowrocket", {
        fetch: async () => new Response(stream),
        runtime: createSubRuntime(),
        maxBytes: 16,
      });
      assert.equal(streamed.status, 502);

      const broken = await handleSubscription(subRequest("clash"), "clash", {
        fetch: async () => {
          throw new Error(`connect ${UPSTREAM} authorization ${ACCESS}`);
        },
        runtime: createSubRuntime(),
      });
      const brokenBody = await broken.text();
      assert.equal(broken.status, 502);
      assert.equal(brokenBody, "bad gateway");
      assertClean(brokenBody);

      const userinfo = await handleSubscription(subRequest("quanx"), "quanx", {
        fetch: async () =>
          okBody(QX, { "subscription-userinfo": "upload=1; note=canary-upstream.example", "profile-update-interval": "24h" }),
        runtime: createSubRuntime(),
      });
      assert.equal(userinfo.status, 200);
      assert.equal(userinfo.headers.get("subscription-userinfo"), null);
      assert.equal(userinfo.headers.get("profile-update-interval"), null);
    });
  });

  test("logs keep client, status, and a redacted IP, never the upstream or token", async () => {
    await withEnv(async () => {
      const lines: string[] = [];
      const response = await handleSubscription(subRequest("clash"), "clash", {
        fetch: async () => {
          throw new Error(`socket ${UPSTREAM} bearer ${ACCESS}`);
        },
        runtime: createSubRuntime(),
        logger: (event) => {
          assert.equal(event.client, "clash");
          assert.equal(event.status, 502);
          assert.equal(event.ip, "203.0.113.45");
          assert.equal(event.result, "network");
          lines.push(formatSubLog(event, [UPSTREAM, ACCESS, "canary-upstream.example", "CANARY-UPSTREAM-TOKEN-9f3a"]));
        },
      });
      assert.equal(response.status, 502);
      const joined = lines.join("\n");
      assert.match(joined, /client=clash/);
      assert.match(joined, /result=network/);
      assert.match(joined, /ip=203\.0\.113\.0/);
      assert.equal(joined.includes("203.0.113.45"), false);
      assertClean(joined);

      const poisoned = formatSubLog(
        { client: UPSTREAM, status: 500, ip: "2001:db8:abcd:12::5", result: ACCESS },
        [UPSTREAM, ACCESS, "canary-upstream.example", "CANARY-UPSTREAM-TOKEN-9f3a"],
      );
      assertClean(poisoned);
      assert.match(poisoned, /ip=2001:db8:abcd::/);

      const captured: string[] = [];
      const original = console.info;
      console.info = (...args: unknown[]) => {
        captured.push(args.map((arg) => String(arg)).join(" "));
      };
      try {
        logSub({ client: `clash ${UPSTREAM}`, status: 200, ip: "203.0.113.45", result: "ok" });
      } finally {
        console.info = original;
      }
      assert.equal(captured.length, 1);
      assertClean(captured[0] ?? "");
      assert.match(captured[0] ?? "", /client=clash/);
      assert.match(captured[0] ?? "", /ip=203\.0\.113\.0/);
    });
  });

  test("subscription routes stay out of navigation and robots", () => {
    const rules = Array.isArray(robots().rules) ? robots().rules : [robots().rules];
    assert.equal(
      rules.some((rule) => {
        const disallow = Array.isArray(rule.disallow) ? rule.disallow : rule.disallow ? [rule.disallow] : [];
        return disallow.includes("/sub/");
      }),
      true,
    );
    assert.equal([...headerNav, ...moduleLinks].some((item) => item.href.includes("/sub")), false);
  });

  test("unknown clients are not found and do not fetch", async () => {
    await withEnv(async () => {
      let fetches = 0;
      const response = await handleSubscription(subRequest("surge"), "surge", {
        fetch: async () => {
          fetches += 1;
          return okBody(QX);
        },
        runtime: createSubRuntime(),
      });
      assert.equal(response.status, 404);
      assert.equal(await response.text(), "not found");
      assert.equal(fetches, 0);
    });
  });
});
