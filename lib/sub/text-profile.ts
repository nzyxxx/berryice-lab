import { SubFailure } from "./failures";

const SCHEME = /(?:vmess|vless|ss|ssr|trojan|hysteria2?|hy2|tuic|socks|wireguard):\/\//i;

function looksLikeHtml(text: string): boolean {
  const head = text.trimStart().slice(0, 256).toLowerCase();
  return head.startsWith("<!doctype") || head.startsWith("<html") || head.startsWith("<head") || head.startsWith("<body");
}

function decodeBase64Text(text: string): string | null {
  const compact = text.trim().replace(/\s+/g, "");
  if (compact.length < 16 || compact.length % 4 !== 0) return null;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(compact)) return null;
  try {
    const decoded = Buffer.from(compact, "base64").toString("utf8");
    if (!decoded || decoded.includes("\u0000")) return null;
    let printable = 0;
    for (const char of decoded) {
      const code = char.codePointAt(0) ?? 0;
      if (char === "\n" || char === "\r" || char === "\t" || (code >= 32 && code <= 126) || code > 127) printable += 1;
    }
    if (printable / decoded.length < 0.9) return null;
    return decoded;
  } catch {
    return null;
  }
}

function looksLikeClashYaml(text: string): boolean {
  return /^(?:proxies|proxy-groups|mixed-port):/m.test(text);
}

function looksLikeQuantumultX(text: string): boolean {
  if (/\[server_local\]|\[server_remote\]|\[policy\]/i.test(text)) return true;
  if (/^(?:shadowsocks|vmess|vless|trojan|http|socks5)\s*=/im.test(text)) return true;
  const decoded = decodeBase64Text(text);
  if (!decoded) return false;
  return /\[server_local\]|\[server_remote\]|\[policy\]/i.test(decoded) || SCHEME.test(decoded);
}

function looksLikeLoon(text: string): boolean {
  if (/\[Proxy\]/i.test(text)) return true;
  if (/^[^\n=]+\s*=\s*(?:shadowsocks|vmess|vless|trojan|http|socks5|hysteria2|wireguard)\s*,/im.test(text)) return true;
  const decoded = decodeBase64Text(text);
  return Boolean(decoded && (/\[Proxy\]/i.test(decoded) || SCHEME.test(decoded)));
}

function looksLikeShadowrocket(text: string): boolean {
  if (SCHEME.test(text) || /^STATUS=/im.test(text)) return true;
  const decoded = decodeBase64Text(text);
  return Boolean(decoded && (SCHEME.test(decoded) || /^STATUS=/im.test(decoded)));
}

export function renderTextProfile(text: string, kind: "quanx" | "loon" | "shadowrocket"): string {
  const normalized = text.replace(/^\uFEFF/, "");
  if (!normalized.trim() || looksLikeHtml(normalized) || looksLikeClashYaml(normalized)) throw new SubFailure("invalid");
  const accepted =
    kind === "quanx" ? looksLikeQuantumultX(normalized) : kind === "loon" ? looksLikeLoon(normalized) : looksLikeShadowrocket(normalized);
  if (!accepted) throw new SubFailure("invalid");
  return normalized;
}
