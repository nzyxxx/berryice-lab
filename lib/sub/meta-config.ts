import { parseDocument, stringify } from "yaml";

import { SubFailure } from "./failures";
import {
  GROUP_AUTO,
  GROUP_DIRECT,
  GROUP_FALLBACK,
  GROUP_INFO,
  GROUP_SELECT,
  REGIONS,
  nameProxies,
  regionGroupName,
  type NamedProxy,
} from "./names";

const META_GEO = "https://cdn.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo";
const PROBE_URL = "https://www.gstatic.com/generate_204";

type RuleProvider = {
  type: "http";
  behavior: "domain" | "ipcidr";
  format: "yaml";
  url: string;
  path: string;
  interval: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function readClashProxies(text: string): Record<string, unknown>[] {
  let data: unknown;
  try {
    const doc = parseDocument(text, { logLevel: "silent", version: "1.1" });
    if (doc.errors.length > 0) throw new SubFailure("invalid");
    data = doc.toJS({ maxAliasCount: 50 });
  } catch (error) {
    if (error instanceof SubFailure) throw error;
    throw new SubFailure("invalid");
  }
  if (!isRecord(data) || !Array.isArray(data.proxies)) throw new SubFailure("invalid");
  const proxies = data.proxies.filter(
    (item): item is Record<string, unknown> => isRecord(item) && typeof item.name === "string" && typeof item.type === "string",
  );
  if (proxies.length === 0) throw new SubFailure("invalid");
  return proxies;
}

function domainSet(name: string, file: string): RuleProvider {
  return {
    type: "http",
    behavior: "domain",
    format: "yaml",
    url: `${META_GEO}/geosite/${file}.yaml`,
    path: `./ruleset/${name}.yaml`,
    interval: 86400,
  };
}

function ipSet(name: string, file: string): RuleProvider {
  return {
    type: "http",
    behavior: "ipcidr",
    format: "yaml",
    url: `${META_GEO}/geoip/${file}.yaml`,
    path: `./ruleset/${name}.yaml`,
    interval: 86400,
  };
}

function selectGroup(name: string, proxies: string[]) {
  return { name, type: "select", proxies };
}

function urlTestGroup(name: string, proxies: string[]) {
  return { name, type: "url-test", proxies, url: PROBE_URL, interval: 300, tolerance: 50, lazy: true };
}

function fallbackGroup(name: string, proxies: string[]) {
  return { name, type: "fallback", proxies, url: PROBE_URL, interval: 300, lazy: true };
}

function regionGroups(real: NamedProxy[]) {
  const groups: ReturnType<typeof urlTestGroup>[] = [];
  const seen = new Set<string>();
  for (const item of real) {
    if (!item.regionId || seen.has(item.regionId)) continue;
    const members = real.filter((candidate) => candidate.regionId === item.regionId);
    if (members.length < 2) continue;
    const region = REGIONS.find((entry) => entry.id === item.regionId);
    if (!region) continue;
    seen.add(item.regionId);
    groups.push(urlTestGroup(regionGroupName(region), members.map((member) => member.name)));
  }
  return groups;
}

function metaDocument(named: NamedProxy[]) {
  const real = named.filter((item) => !item.info);
  const info = named.filter((item) => item.info);
  if (real.length === 0) throw new SubFailure("invalid");
  const realNames = real.map((item) => item.name);
  const regions = regionGroups(real);
  const groups = [
    selectGroup(GROUP_SELECT, [GROUP_AUTO, GROUP_FALLBACK, ...regions.map((group) => group.name), ...realNames, GROUP_DIRECT]),
    urlTestGroup(GROUP_AUTO, realNames),
    fallbackGroup(GROUP_FALLBACK, realNames),
    ...regions,
  ];
  if (info.length > 0) groups.push(selectGroup(GROUP_INFO, info.map((item) => item.name)));

  return {
    "mixed-port": 7890,
    "allow-lan": false,
    "bind-address": "127.0.0.1",
    mode: "rule",
    "log-level": "warning",
    ipv6: false,
    "unified-delay": true,
    "tcp-concurrent": true,
    "global-client-fingerprint": "chrome",
    "geodata-mode": true,
    "geo-auto-update": true,
    "geo-update-interval": 24,
    "geox-url": {
      geoip: "https://cdn.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geoip.dat",
      geosite: "https://cdn.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geosite.dat",
      mmdb: "https://cdn.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/country.mmdb",
    },
    profile: { "store-selected": true, "store-fake-ip": true },
    dns: {
      enable: true,
      listen: "127.0.0.1:1053",
      ipv6: false,
      "enhanced-mode": "fake-ip",
      "fake-ip-range": "198.18.0.1/16",
      "fake-ip-filter-mode": "blacklist",
      "prefer-h3": false,
      "respect-rules": true,
      "use-hosts": true,
      "use-system-hosts": true,
      "fake-ip-filter": ["*.lan", "*.local", "*.localhost", "+.local", "localhost.ptlogin2.qq.com", "+.stun.*.*", "+.stun.*.*.*"],
      "default-nameserver": ["223.5.5.5", "119.29.29.29"],
      "proxy-server-nameserver": ["223.5.5.5", "119.29.29.29"],
      nameserver: ["https://dns.alidns.com/dns-query", "https://doh.pub/dns-query"],
      fallback: ["https://1.1.1.1/dns-query", "https://dns.google/dns-query"],
      "fallback-filter": { geoip: true, "geoip-code": "CN", geosite: ["gfw"], ipcidr: ["240.0.0.0/4"] },
    },
    sniffer: {
      enable: true,
      "force-dns-mapping": true,
      "parse-pure-ip": true,
      sniff: {
        HTTP: { ports: [80, "8080-8880"], "override-destination": true },
        TLS: { ports: [443, 8443] },
        QUIC: { ports: [443] },
      },
      "skip-domain": ["+.push.apple.com"],
    },
    proxies: named.map((item) => ({ ...item.source, name: item.name })),
    "proxy-groups": groups,
    "rule-providers": {
      private: domainSet("private", "private"),
      openai: domainSet("openai", "openai"),
      anthropic: domainSet("anthropic", "anthropic"),
      cursor: domainSet("cursor", "cursor"),
      ai: domainSet("ai", "category-ai-!cn"),
      netflix: domainSet("netflix", "netflix"),
      youtube: domainSet("youtube", "youtube"),
      disney: domainSet("disney", "disney"),
      spotify: domainSet("spotify", "spotify"),
      gfw: domainSet("gfw", "gfw"),
      cn: domainSet("cn", "cn"),
      "geoip-cn": ipSet("geoip-cn", "cn"),
    },
    rules: [
      "DOMAIN,localhost,DIRECT",
      "DOMAIN-SUFFIX,localhost,DIRECT",
      "DOMAIN-SUFFIX,local,DIRECT",
      "DOMAIN-SUFFIX,lan,DIRECT",
      "IP-CIDR,0.0.0.0/8,DIRECT,no-resolve",
      "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
      "IP-CIDR,100.64.0.0/10,DIRECT,no-resolve",
      "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
      "IP-CIDR,169.254.0.0/16,DIRECT,no-resolve",
      "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
      "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
      "IP-CIDR,224.0.0.0/4,DIRECT,no-resolve",
      "IP-CIDR6,::1/128,DIRECT,no-resolve",
      "IP-CIDR6,fc00::/7,DIRECT,no-resolve",
      "IP-CIDR6,fe80::/10,DIRECT,no-resolve",
      "RULE-SET,private,DIRECT",
      "RULE-SET,openai,🚀 节点选择",
      "RULE-SET,anthropic,🚀 节点选择",
      "RULE-SET,cursor,🚀 节点选择",
      "RULE-SET,ai,🚀 节点选择",
      "RULE-SET,netflix,🚀 节点选择",
      "RULE-SET,youtube,🚀 节点选择",
      "RULE-SET,disney,🚀 节点选择",
      "RULE-SET,spotify,🚀 节点选择",
      "RULE-SET,gfw,🚀 节点选择",
      "RULE-SET,cn,DIRECT",
      "RULE-SET,geoip-cn,DIRECT",
      "GEOIP,CN,DIRECT,no-resolve",
      "MATCH,🚀 节点选择",
    ],
  };
}

export function renderClashMeta(text: string): string {
  const named = nameProxies(readClashProxies(text));
  const yaml = stringify(metaDocument(named), { lineWidth: 0, logLevel: "silent" });
  if (!yaml.trim()) throw new SubFailure("invalid");
  return yaml;
}
