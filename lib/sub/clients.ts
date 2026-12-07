export type SubClientId = "clash" | "stash" | "quanx" | "loon" | "sing-box" | "shadowrocket";

export type SubClientKind = "meta" | "quanx" | "loon" | "sing-box" | "shadowrocket";

export type SubClient = {
  id: SubClientId;
  kind: SubClientKind;
  /** 只按输出种类缓存，不放上游地址。Clash Verge 和 Stash 共用同一份 Meta 配置。 */
  cacheKey: string;
  userAgent: string;
  contentType: string;
  filename: string;
};

const META = {
  kind: "meta" as const,
  cacheKey: "clash-meta",
  userAgent: "ClashMeta/1.0",
  contentType: "text/yaml; charset=utf-8",
};

export const SUB_CLIENTS: Record<SubClientId, SubClient> = {
  clash: { ...META, id: "clash", filename: "clash.yaml" },
  stash: { ...META, id: "stash", filename: "stash.yaml" },
  quanx: {
    id: "quanx",
    kind: "quanx",
    cacheKey: "quanx",
    userAgent: "Quantumult X",
    contentType: "text/plain; charset=utf-8",
    filename: "quantumultx.conf",
  },
  loon: {
    id: "loon",
    kind: "loon",
    cacheKey: "loon",
    userAgent: "Loon/1.0",
    contentType: "text/plain; charset=utf-8",
    filename: "loon.conf",
  },
  "sing-box": {
    id: "sing-box",
    kind: "sing-box",
    cacheKey: "sing-box",
    userAgent: "sing-box/1.11.0",
    contentType: "application/json; charset=utf-8",
    filename: "sing-box.json",
  },
  shadowrocket: {
    id: "shadowrocket",
    kind: "shadowrocket",
    cacheKey: "shadowrocket",
    userAgent: "Shadowrocket/2.2.0",
    contentType: "text/plain; charset=utf-8",
    filename: "shadowrocket.conf",
  },
};

export function resolveClient(param: string): SubClient | null {
  let decoded = "";
  try {
    decoded = decodeURIComponent(param);
  } catch {
    return null;
  }
  if (!Object.prototype.hasOwnProperty.call(SUB_CLIENTS, decoded)) return null;
  return SUB_CLIENTS[decoded as SubClientId];
}
