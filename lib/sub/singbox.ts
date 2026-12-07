import { SubFailure } from "./failures";
import { readClashProxies } from "./meta-config";
import { GROUP_AUTO, GROUP_INFO, GROUP_SELECT, REGIONS, nameProxies, regionGroupName, type NamedProxy } from "./names";

const SING_GEO = "https://cdn.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@sing/geo";
const PROBE_URL = "https://www.gstatic.com/generate_204";
const DIRECT = "direct";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asPort(value: unknown): number | null {
  const port = typeof value === "number" ? value : typeof value === "string" && /^\d+$/.test(value) ? Number(value) : Number.NaN;
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return port;
}

function looksLikeHtml(text: string): boolean {
  const head = text.trimStart().slice(0, 256).toLowerCase();
  return head.startsWith("<!doctype") || head.startsWith("<html") || head.startsWith("<head") || head.startsWith("<body");
}

function isSingBoxDocument(value: unknown): boolean {
  if (!isRecord(value) || !Array.isArray(value.outbounds) || value.outbounds.length === 0) return false;
  return value.outbounds.every((item) => isRecord(item) && typeof item.type === "string" && item.type.length > 0);
}

function tlsFrom(proxy: Record<string, unknown>, required: boolean): Record<string, unknown> | undefined {
  const reality = isRecord(proxy["reality-opts"]) ? proxy["reality-opts"] : null;
  const enabled = required || proxy.tls === true || Boolean(reality && asString(reality["public-key"]));
  if (!enabled) return undefined;
  const tls: Record<string, unknown> = { enabled: true };
  const serverName = asString(proxy.sni) || asString(proxy.servername) || asString(proxy.server);
  if (serverName) tls.server_name = serverName;
  if (proxy["skip-cert-verify"] === true) tls.insecure = true;
  if (Array.isArray(proxy.alpn)) {
    const alpn = proxy.alpn.filter((item): item is string => typeof item === "string" && item.length > 0);
    if (alpn.length > 0) tls.alpn = alpn;
  }
  const fingerprint = asString(proxy["client-fingerprint"]);
  if (fingerprint) tls.utls = { enabled: true, fingerprint };
  if (reality && asString(reality["public-key"])) {
    tls.reality = { enabled: true, public_key: asString(reality["public-key"]), short_id: asString(reality["short-id"]) };
  }
  return tls;
}

function transportFrom(proxy: Record<string, unknown>): Record<string, unknown> | undefined {
  const network = asString(proxy.network).toLowerCase();
  if (!network || network === "tcp" || network === "raw") return undefined;
  if (network === "ws") {
    const opts = isRecord(proxy["ws-opts"]) ? proxy["ws-opts"] : {};
    const headers = isRecord(opts.headers) ? opts.headers : {};
    const transport: Record<string, unknown> = { type: "ws" };
    const path = asString(opts.path);
    if (path) transport.path = path;
    const host = asString(headers.Host) || asString(headers.host);
    if (host) transport.headers = { Host: host };
    return transport;
  }
  if (network === "grpc") {
    const opts = isRecord(proxy["grpc-opts"]) ? proxy["grpc-opts"] : {};
    return { type: "grpc", service_name: asString(opts["grpc-service-name"]) };
  }
  if (network === "h2" || network === "http") {
    const opts = isRecord(proxy[network === "h2" ? "h2-opts" : "http-opts"]) ? proxy[network === "h2" ? "h2-opts" : "http-opts"] : {};
    const transport: Record<string, unknown> = { type: "http" };
    const host = opts && isRecord(opts) ? opts.host : undefined;
    const hosts = Array.isArray(host) ? host.filter((item): item is string => typeof item === "string") : asString(host) ? [asString(host)] : [];
    if (hosts.length > 0) transport.host = hosts;
    const path = opts && isRecord(opts) ? asString(opts.path) : "";
    if (path) transport.path = path;
    return transport;
  }
  if (network === "httpupgrade") {
    const opts = isRecord(proxy["http-upgrade-opts"]) ? proxy["http-upgrade-opts"] : {};
    const transport: Record<string, unknown> = { type: "httpupgrade" };
    const path = asString(opts.path);
    const host = asString(opts.host);
    if (path) transport.path = path;
    if (host) transport.host = host;
    return transport;
  }
  return undefined;
}

function withTransport(proxy: Record<string, unknown>, outbound: Record<string, unknown>, tlsRequired: boolean): Record<string, unknown> {
  const tls = tlsFrom(proxy, tlsRequired);
  const transport = transportFrom(proxy);
  if (tls) outbound.tls = tls;
  if (transport) outbound.transport = transport;
  return outbound;
}

function endpoint(tag: string, type: string, proxy: Record<string, unknown>): Record<string, unknown> | null {
  const server = asString(proxy.server);
  const port = asPort(proxy.port);
  if (!server || /[\s/]/.test(server) || port === null) return null;
  return { type, tag, server, server_port: port };
}

function clashProxyToOutbound(proxy: Record<string, unknown>, tag: string): Record<string, unknown> | null {
  const type = asString(proxy.type).toLowerCase();
  if (type === "ss" || type === "shadowsocks") {
    const outbound = endpoint(tag, "shadowsocks", proxy);
    const method = asString(proxy.cipher);
    const password = asString(proxy.password);
    if (!outbound || !method || !password) return null;
    outbound.method = method;
    outbound.password = password;
    if (asString(proxy.plugin) === "obfs") {
      const opts = isRecord(proxy["plugin-opts"]) ? proxy["plugin-opts"] : {};
      const mode = asString(opts.mode) || "http";
      const host = asString(opts.host);
      outbound.plugin = "obfs-local";
      outbound.plugin_opts = host ? `obfs=${mode};obfs-host=${host}` : `obfs=${mode}`;
    }
    return outbound;
  }
  if (type === "vmess") {
    const outbound = endpoint(tag, "vmess", proxy);
    const uuid = asString(proxy.uuid);
    if (!outbound || !uuid) return null;
    outbound.uuid = uuid;
    outbound.security = asString(proxy.cipher) || "auto";
    const alter = typeof proxy.alterId === "number" && Number.isInteger(proxy.alterId) ? proxy.alterId : 0;
    outbound.alter_id = alter >= 0 && alter <= 255 ? alter : 0;
    return withTransport(proxy, outbound, false);
  }
  if (type === "vless") {
    const outbound = endpoint(tag, "vless", proxy);
    const uuid = asString(proxy.uuid);
    if (!outbound || !uuid) return null;
    outbound.uuid = uuid;
    const flow = asString(proxy.flow);
    if (flow) outbound.flow = flow;
    return withTransport(proxy, outbound, false);
  }
  if (type === "trojan") {
    const outbound = endpoint(tag, "trojan", proxy);
    const password = asString(proxy.password);
    if (!outbound || !password) return null;
    outbound.password = password;
    return withTransport(proxy, outbound, true);
  }
  if (type === "hysteria2" || type === "hy2") {
    const outbound = endpoint(tag, "hysteria2", proxy);
    const password = asString(proxy.password);
    if (!outbound || !password) return null;
    outbound.password = password;
    const obfs = asString(proxy.obfs);
    const obfsPassword = asString(proxy["obfs-password"]);
    if (obfs && obfsPassword) outbound.obfs = { type: obfs, password: obfsPassword };
    return withTransport(proxy, outbound, true);
  }
  if (type === "tuic") {
    const outbound = endpoint(tag, "tuic", proxy);
    const uuid = asString(proxy.uuid);
    const password = asString(proxy.password);
    if (!outbound || !uuid || !password) return null;
    outbound.uuid = uuid;
    outbound.password = password;
    const congestion = asString(proxy["congestion-controller"]);
    const relay = asString(proxy["udp-relay-mode"]);
    if (congestion) outbound.congestion_control = congestion;
    if (relay) outbound.udp_relay_mode = relay;
    return withTransport(proxy, outbound, true);
  }
  if (type === "http") {
    const outbound = endpoint(tag, "http", proxy);
    if (!outbound) return null;
    const username = asString(proxy.username);
    const password = asString(proxy.password);
    if (username) outbound.username = username;
    if (password) outbound.password = password;
    return withTransport(proxy, outbound, false);
  }
  if (type === "socks5" || type === "socks") {
    const outbound = endpoint(tag, "socks", proxy);
    if (!outbound) return null;
    outbound.version = "5";
    const username = asString(proxy.username);
    const password = asString(proxy.password);
    if (username) outbound.username = username;
    if (password) outbound.password = password;
    return outbound;
  }
  return null;
}

function remoteSet(tag: string, kind: "geosite" | "geoip", file: string) {
  return {
    tag,
    type: "remote",
    format: "binary",
    url: `${SING_GEO}/${kind}/${file}.srs`,
    download_detour: DIRECT,
    update_interval: "1d",
  };
}

function clashToSingBox(text: string): Record<string, unknown> {
  const named = nameProxies(readClashProxies(text));
  const built: { named: NamedProxy; outbound: Record<string, unknown> }[] = [];
  for (const item of named) {
    const outbound = clashProxyToOutbound(item.source, item.name);
    if (outbound) built.push({ named: item, outbound });
  }
  const real = built.filter((item) => !item.named.info);
  const info = built.filter((item) => item.named.info);
  if (real.length === 0) throw new SubFailure("invalid");

  const realTags = real.map((item) => item.named.name);
  const regionOutbounds: Record<string, unknown>[] = [];
  const seen = new Set<string>();
  for (const item of real) {
    const regionId = item.named.regionId;
    if (!regionId || seen.has(regionId)) continue;
    const members = real.filter((candidate) => candidate.named.regionId === regionId);
    if (members.length < 2) continue;
    const region = REGIONS.find((entry) => entry.id === regionId);
    if (!region) continue;
    seen.add(regionId);
    regionOutbounds.push({
      type: "urltest",
      tag: regionGroupName(region),
      outbounds: members.map((member) => member.named.name),
      url: PROBE_URL,
      interval: "5m",
      tolerance: 50,
      interrupt_exist_connections: true,
    });
  }

  const selectorOutbounds = [GROUP_AUTO, ...regionOutbounds.map((group) => String(group.tag)), ...realTags, DIRECT];
  const outbounds: Record<string, unknown>[] = [
    { type: "selector", tag: GROUP_SELECT, outbounds: selectorOutbounds, default: GROUP_AUTO, interrupt_exist_connections: true },
    { type: "urltest", tag: GROUP_AUTO, outbounds: realTags, url: PROBE_URL, interval: "5m", tolerance: 50, interrupt_exist_connections: true },
    ...regionOutbounds,
    ...real.map((item) => item.outbound),
    ...info.map((item) => item.outbound),
  ];
  if (info.length > 0) {
    outbounds.push({ type: "selector", tag: GROUP_INFO, outbounds: info.map((item) => item.named.name) });
  }
  outbounds.push({ type: "direct", tag: DIRECT }, { type: "block", tag: "block" });

  const ai = ["geosite-openai", "geosite-anthropic", "geosite-cursor", "geosite-ai"];
  const streaming = ["geosite-netflix", "geosite-youtube", "geosite-disney", "geosite-spotify"];
  return {
    log: { level: "warn", timestamp: true },
    dns: {
      servers: [
        { type: "udp", tag: "dns-direct", server: "223.5.5.5" },
        { type: "tls", tag: "dns-proxy", server: "1.1.1.1", server_port: 853, detour: GROUP_SELECT },
      ],
      rules: [{ rule_set: "geosite-cn", server: "dns-direct" }],
      final: "dns-proxy",
      strategy: "ipv4_only",
    },
    inbounds: [
      { type: "mixed", tag: "mixed-in", listen: "127.0.0.1", listen_port: 2080 },
      { type: "tun", tag: "tun-in", address: ["172.19.0.1/30"], auto_route: true, strict_route: true },
    ],
    outbounds,
    route: {
      rules: [
        { action: "sniff" },
        { protocol: "dns", action: "hijack-dns" },
        { ip_is_private: true, outbound: DIRECT },
        { rule_set: ["geosite-private", "geoip-private"], outbound: DIRECT },
        { rule_set: ai, outbound: GROUP_SELECT },
        { rule_set: streaming, outbound: GROUP_SELECT },
        { rule_set: "geosite-gfw", outbound: GROUP_SELECT },
        { rule_set: ["geosite-cn", "geoip-cn"], outbound: DIRECT },
      ],
      rule_set: [
        remoteSet("geosite-private", "geosite", "private"),
        remoteSet("geoip-private", "geoip", "private"),
        remoteSet("geosite-openai", "geosite", "openai"),
        remoteSet("geosite-anthropic", "geosite", "anthropic"),
        remoteSet("geosite-cursor", "geosite", "cursor"),
        remoteSet("geosite-ai", "geosite", "category-ai-!cn"),
        remoteSet("geosite-netflix", "geosite", "netflix"),
        remoteSet("geosite-youtube", "geosite", "youtube"),
        remoteSet("geosite-disney", "geosite", "disney"),
        remoteSet("geosite-spotify", "geosite", "spotify"),
        remoteSet("geosite-gfw", "geosite", "gfw"),
        remoteSet("geosite-cn", "geosite", "cn"),
        remoteSet("geoip-cn", "geoip", "cn"),
      ],
      final: GROUP_SELECT,
      auto_detect_interface: true,
    },
  };
}

export function renderSingBox(text: string): string {
  const trimmed = text.trim();
  if (!trimmed || looksLikeHtml(trimmed)) throw new SubFailure("invalid");
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new SubFailure("invalid");
    }
    if (!isSingBoxDocument(parsed)) throw new SubFailure("invalid");
    return trimmed;
  }
  return `${JSON.stringify(clashToSingBox(trimmed), null, 2)}\n`;
}
