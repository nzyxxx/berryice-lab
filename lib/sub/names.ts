export const GROUP_SELECT = "🚀 节点选择";
export const GROUP_AUTO = "♻️ 自动选择";
export const GROUP_FALLBACK = "✈️ 故障转移";
export const GROUP_INFO = "📊 订阅信息";
export const GROUP_DIRECT = "DIRECT";

const INFO_KEYWORDS = ["剩余流量", "距离下次", "套餐到期", "到期", "流量", "重置"];

export type Region = {
  id: string;
  emoji: string;
  label: string;
  patterns: RegExp[];
};

function code(letters: string): RegExp {
  return new RegExp(`(?:^|[^A-Za-z])${letters}(?=$|[^A-Za-z])`, "i");
}

export const REGIONS: Region[] = [
  { id: "tw", emoji: "🇹🇼", label: "台湾", patterns: [/台湾/, /台灣/, /台北/, /臺北/, /高雄/, /taiwan/i, code("TW")] },
  { id: "hk", emoji: "🇭🇰", label: "香港", patterns: [/香港/, /hong\s*kong/i, code("HK")] },
  { id: "mo", emoji: "🇲🇴", label: "澳门", patterns: [/澳门/, /澳門/, /macau/i, /macao/i, code("MO")] },
  { id: "jp", emoji: "🇯🇵", label: "日本", patterns: [/日本/, /东京/, /東京/, /大阪/, /japan/i, /tokyo/i, /osaka/i, code("JP")] },
  { id: "sg", emoji: "🇸🇬", label: "新加坡", patterns: [/新加坡/, /狮城/, /singapore/i, code("SG")] },
  { id: "us", emoji: "🇺🇸", label: "美国", patterns: [/美国/, /美國/, /洛杉矶/, /洛杉磯/, /硅谷/, /西雅图/, /united\s*states/i, code("USA"), code("US")] },
  { id: "kr", emoji: "🇰🇷", label: "韩国", patterns: [/韩国/, /韓國/, /首尔/, /首爾/, /korea/i, /seoul/i, code("KR")] },
  { id: "uk", emoji: "🇬🇧", label: "英国", patterns: [/英国/, /英國/, /伦敦/, /倫敦/, /united\s*kingdom/i, /london/i, code("UK"), code("GB")] },
  { id: "de", emoji: "🇩🇪", label: "德国", patterns: [/德国/, /德國/, /法兰克福/, /germany/i, /frankfurt/i, code("DE")] },
  { id: "fr", emoji: "🇫🇷", label: "法国", patterns: [/法国/, /法國/, /巴黎/, /france/i, /paris/i, code("FR")] },
  { id: "nl", emoji: "🇳🇱", label: "荷兰", patterns: [/荷兰/, /荷蘭/, /阿姆斯特丹/, /netherlands/i, /amsterdam/i, code("NL")] },
  { id: "ca", emoji: "🇨🇦", label: "加拿大", patterns: [/加拿大/, /canada/i, /toronto/i, code("CA")] },
  { id: "au", emoji: "🇦🇺", label: "澳大利亚", patterns: [/澳大利亚/, /澳洲/, /australia/i, /sydney/i, code("AU")] },
  { id: "id", emoji: "🇮🇩", label: "印尼", patterns: [/印度尼西亚/, /印尼/, /indonesia/i, code("ID")] },
  { id: "in", emoji: "🇮🇳", label: "印度", patterns: [/印度(?!尼)/, /india/i, /mumbai/i, code("IN")] },
  { id: "my", emoji: "🇲🇾", label: "马来西亚", patterns: [/马来西亚/, /馬來西亞/, /malaysia/i, code("MY")] },
  { id: "th", emoji: "🇹🇭", label: "泰国", patterns: [/泰国/, /泰國/, /thailand/i, /bangkok/i, code("TH")] },
  { id: "vn", emoji: "🇻🇳", label: "越南", patterns: [/越南/, /vietnam/i, code("VN")] },
  { id: "ph", emoji: "🇵🇭", label: "菲律宾", patterns: [/菲律宾/, /菲律賓/, /philippines/i, code("PH")] },
  { id: "ru", emoji: "🇷🇺", label: "俄罗斯", patterns: [/俄罗斯/, /俄羅斯/, /russia/i, /moscow/i, code("RU")] },
  { id: "tr", emoji: "🇹🇷", label: "土耳其", patterns: [/土耳其/, /turkey/i, /istanbul/i, code("TR")] },
  { id: "br", emoji: "🇧🇷", label: "巴西", patterns: [/巴西/, /brazil/i, code("BR")] },
  { id: "ar", emoji: "🇦🇷", label: "阿根廷", patterns: [/阿根廷/, /argentina/i, code("AR")] },
  { id: "ae", emoji: "🇦🇪", label: "阿联酋", patterns: [/阿联酋/, /阿聯酋/, /迪拜/, /dubai/i, code("UAE"), code("AE")] },
  { id: "za", emoji: "🇿🇦", label: "南非", patterns: [/南非/, /south\s*africa/i, code("ZA")] },
  { id: "ua", emoji: "🇺🇦", label: "乌克兰", patterns: [/乌克兰/, /烏克蘭/, /ukraine/i, code("UA")] },
  { id: "it", emoji: "🇮🇹", label: "意大利", patterns: [/意大利/, /italy/i, /milan/i, code("IT")] },
  { id: "es", emoji: "🇪🇸", label: "西班牙", patterns: [/西班牙/, /spain/i, /madrid/i, code("ES")] },
  { id: "ch", emoji: "🇨🇭", label: "瑞士", patterns: [/瑞士/, /switzerland/i, /zurich/i, code("CH")] },
  { id: "se", emoji: "🇸🇪", label: "瑞典", patterns: [/瑞典/, /sweden/i, /stockholm/i, code("SE")] },
  { id: "no", emoji: "🇳🇴", label: "挪威", patterns: [/挪威/, /norway/i, /oslo/i, code("NO")] },
  { id: "fi", emoji: "🇫🇮", label: "芬兰", patterns: [/芬兰/, /芬蘭/, /finland/i, code("FI")] },
  { id: "pl", emoji: "🇵🇱", label: "波兰", patterns: [/波兰/, /波蘭/, /poland/i, code("PL")] },
  { id: "ie", emoji: "🇮🇪", label: "爱尔兰", patterns: [/爱尔兰/, /愛爾蘭/, /ireland/i, code("IE")] },
  { id: "il", emoji: "🇮🇱", label: "以色列", patterns: [/以色列/, /israel/i, code("IL")] },
  { id: "mx", emoji: "🇲🇽", label: "墨西哥", patterns: [/墨西哥/, /mexico/i, code("MX")] },
  { id: "nz", emoji: "🇳🇿", label: "新西兰", patterns: [/新西兰/, /新西蘭/, /new\s*zealand/i, code("NZ")] },
];

const FLAG_RE = /\p{Regional_Indicator}{2}/gu;
const VERBOSE_PHRASE = /(?:流媒体解锁|游戏加速|游戏专线|高倍率|低延迟|高级专线|流媒体|专线|官网|订阅地址)/gu;
const VERBOSE_PAREN = /[（(][^（）()]{0,80}(?:流量|到期|重置|倍率|解锁|专线|官网|订阅|延迟)[^（）()]*[)）]/gu;

export function regionGroupName(region: Region): string {
  return `${region.emoji} ${region.label}`;
}

export function normalizedNodeName(raw: string): string {
  return raw.normalize("NFKC").replace(FLAG_RE, " ").replace(/\s+/g, " ").trim();
}

export function isInfoNode(name: string): boolean {
  const text = normalizedNodeName(name);
  return INFO_KEYWORDS.some((keyword) => text.includes(keyword));
}

export function cleanNodeName(raw: string): string {
  let name = normalizedNodeName(raw);
  name = name.replace(/\s*[|｜][\s\S]*$/u, "");
  name = name.replace(VERBOSE_PAREN, " ");
  name = name.replace(VERBOSE_PHRASE, " ");
  name = name.replace(/(?:^|\s)\d+(?:\.\d+)?\s*[xX](?=\s|$)/g, " ");
  name = name.replace(/\s{2,}/g, " ").trim();
  name = name.replace(/[\s\-|｜·•]+$/u, "").trim();
  if (!name) {
    const fallback = normalizedNodeName(raw).replace(/\s*[|｜][\s\S]*$/u, "").trim();
    name = fallback.slice(0, 32) || "节点";
  }
  return name.slice(0, 48);
}

export function detectRegion(raw: string): Region | null {
  const text = normalizedNodeName(raw);
  let best: { region: Region; index: number } | null = null;
  for (const region of REGIONS) {
    let regionIndex: number | null = null;
    for (const pattern of region.patterns) {
      const match = pattern.exec(text);
      if (!match || match.index < 0) continue;
      if (regionIndex === null || match.index < regionIndex) regionIndex = match.index;
    }
    if (regionIndex === null) continue;
    if (!best || regionIndex < best.index) best = { region, index: regionIndex };
  }
  return best?.region ?? null;
}

export type NamedProxy = {
  source: Record<string, unknown>;
  name: string;
  regionId: string | null;
  info: boolean;
};

function uniqueName(base: string, used: Set<string>): string {
  const seed = base.trim() || "节点";
  if (!used.has(seed)) {
    used.add(seed);
    return seed;
  }
  let index = 2;
  while (used.has(`${seed} ${index}`)) index += 1;
  const name = `${seed} ${index}`;
  used.add(name);
  return name;
}

export function nameProxies(proxies: Record<string, unknown>[]): NamedProxy[] {
  const prelim = proxies.map((source) => {
    const rawName = typeof source.name === "string" ? source.name : "";
    const info = isInfoNode(rawName);
    const region = info ? null : detectRegion(rawName);
    const base = info
      ? normalizedNodeName(rawName).slice(0, 80) || "订阅信息"
      : `${region ? `${region.emoji} ` : ""}${cleanNodeName(rawName)}`;
    return { source, base: base.trim(), region, info };
  });

  const counts = new Map<string, number>();
  for (const item of prelim) {
    if (item.info || !item.region) continue;
    counts.set(item.region.id, (counts.get(item.region.id) ?? 0) + 1);
  }

  const used = new Set<string>([GROUP_SELECT, GROUP_AUTO, GROUP_FALLBACK, GROUP_INFO, GROUP_DIRECT, "REJECT", "GLOBAL", "direct", "block"]);
  for (const region of REGIONS) {
    if ((counts.get(region.id) ?? 0) >= 2) used.add(regionGroupName(region));
  }

  return prelim.map((item) => ({
    source: item.source,
    name: uniqueName(item.info ? item.base.slice(0, 80) : item.base, used),
    regionId: item.region?.id ?? null,
    info: item.info,
  }));
}
