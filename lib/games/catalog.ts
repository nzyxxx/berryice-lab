/**
 * 公开游戏。有工具页的才把地址放进 tools。
 * 只有攻略、没有工具的，tools 留空，不要链到不存在的页。
 * 测试可以再传入别的 id，那些 id 不会出现在这个清单里。
 */
export const PUBLIC_GAMES = [
  {
    id: "delta",
    title: "三角洲行动",
    blurb: "按游戏整理攻略与技巧，保留来源与适用版本。",
    tools: [
      { href: "/delta-gun", label: "工具总览" },
      { href: "/delta-gun/guns", label: "枪械库" },
      { href: "/delta-gun/community", label: "社区改枪码" },
      { href: "/delta-gun/streamers", label: "主播配装" },
    ],
  },
  {
    id: "palworld",
    title: "幻兽帕鲁",
    blurb: "外出配队、据点用工和词条。",
    tools: [
      { href: "/games/palworld/tools", label: "图鉴检索" },
      { href: "/games/palworld/tools?tab=dex", label: "图鉴" },
      { href: "/games/palworld/tools?tab=compare", label: "对比" },
      { href: "/games/palworld/tools?tab=breed", label: "配种" },
      { href: "/games/palworld/tools?tab=passive", label: "词条库" },
      { href: "/games/palworld/tools?tab=build", label: "构筑" },
      { href: "/games/palworld/tools?tab=base", label: "据点用工" },
    ],
  },
] as const;

export type PublicGame = (typeof PUBLIC_GAMES)[number];

export type GameRef = { id: string; title: string };

export const UNSORTED_GAME_ID = "unsorted";

export function publicGame(id: string): PublicGame | null {
  return PUBLIC_GAMES.find((game) => game.id === id) ?? null;
}
