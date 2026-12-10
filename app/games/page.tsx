import { glassSurfaceClass } from "@/components/uiverse/glass-surface";
import { CountUp } from "@/components/lab/motion-play";
import { PageContainer } from "@/components/lab/page-container";
import { PageShell } from "@/components/lab/page-shell";
import { guns } from "@/lib/data/guns-catalog";
import { PUBLIC_GAMES, UNSORTED_GAME_ID } from "@/lib/games/catalog";
import { filterGameEntries } from "@/lib/games/knowledge";
import { listGameIndex } from "@/lib/games/store";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "游戏",
  description: "按游戏整理攻略与技巧，保留来源与适用版本。",
};

export default async function GamesPage() {
  await connection();
  let entries: Awaited<ReturnType<typeof listGameIndex>> = [];
  let failed = false;
  try {
    entries = await listGameIndex(undefined, PUBLIC_GAMES);
  } catch (error) {
    console.error("游戏目录没有读出来:", error instanceof Error ? error.message : error);
    failed = true;
  }

  const unsorted = filterGameEntries(entries, UNSORTED_GAME_ID, {});

  return (
    <PageShell backHref="/" backLabel="首页">
      <PageContainer>
        <p className="text-[11px] text-lab-primary">
          <span className="tracking-[0.16em] tabular-nums">01</span>
          <span className="tracking-normal"> / 游戏</span>
        </p>
        <h1 className="mt-3 text-display-section text-balance">游戏</h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-lab-ink-muted">
          按游戏整理攻略与技巧，保留来源与适用版本。
        </p>
        {failed ? <p className="mt-10 text-[15px] text-lab-ink">这一页没有读出来。过一会儿再打开。</p> : null}
        <ul className="mt-12 border-t border-lab-hairline">
          {PUBLIC_GAMES.map((game) => {
            const page = filterGameEntries(entries, game.id, {});
            return (
              <li key={game.id} className="border-b border-lab-hairline py-6">
                <h2 className="text-xl font-medium tracking-normal text-lab-ink">
                  <Link
                    href={`/games/${game.id}`}
                    className="outline-none focus-visible:ring-2 focus-visible:ring-lab-primary"
                  >
                    {game.title}
                  </Link>
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-lab-ink-subtle">{game.blurb}</p>
                {game.id === "delta" && game.tools.length > 0 ? (
                  <div className={glassSurfaceClass("mt-4 rounded-2xl p-4")}>
                    <p className="text-[11px] tracking-normal text-lab-primary">工具</p>
                    <Link
                      href="/delta-gun/community"
                      className="mt-2 inline-flex min-h-11 items-center text-[15px] font-medium tracking-normal text-lab-ink outline-none transition-colors hover:text-lab-primary focus-visible:ring-2 focus-visible:ring-lab-primary"
                    >
                      社区改枪码
                    </Link>
                    <p className="text-xs leading-relaxed text-lab-ink-subtle">
                      筛选、搜索和复制都在原来的改枪页。枪械库{" "}
                      <CountUp value={guns.length} /> 支，按目录现数，不是访客数。
                    </p>
                    <ul className="mt-2 flex flex-wrap gap-x-4">
                      {game.tools
                        .filter((tool) => tool.href !== "/delta-gun/community")
                        .map((tool) => (
                          <li key={tool.href}>
                            <Link
                              href={tool.href}
                              className="inline-flex min-h-11 items-center text-sm text-lab-ink-subtle outline-none hover:text-lab-ink focus-visible:ring-2 focus-visible:ring-lab-primary"
                            >
                              {tool.label}
                            </Link>
                          </li>
                        ))}
                    </ul>
                  </div>
                ) : game.tools.length > 0 ? (
                  <nav aria-label="工具" className={glassSurfaceClass("mt-4 rounded-2xl p-4")}>
                    <p className="text-[11px] tracking-normal text-lab-primary">工具</p>
                    <ul className="mt-2 flex flex-wrap gap-x-4">
                      {game.tools.map((tool) => (
                        <li key={tool.href}>
                          <Link
                            href={tool.href}
                            className="inline-flex min-h-11 items-center text-sm text-lab-ink outline-none hover:text-lab-primary focus-visible:ring-2 focus-visible:ring-lab-primary"
                          >
                            {tool.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </nav>
                ) : null}
                <p className="mt-3 text-sm text-lab-ink-muted">
                  {page.total === 0
                    ? game.tools.length > 0
                      ? "攻略目录还是空的。上面的工具照常开。"
                      : "攻略目录还是空的。"
                    : `公开攻略 ${page.total} 条。`}
                </p>
              </li>
            );
          })}
        </ul>
        {unsorted.total > 0 ? (
          <p className="mt-8 text-sm leading-relaxed text-lab-ink-subtle">
            <Link
              href="/games/unsorted"
              className="inline-flex min-h-11 items-center text-lab-ink outline-none focus-visible:ring-2 focus-visible:ring-lab-primary"
            >
              待整理 {unsorted.total} 条
            </Link>
          </p>
        ) : null}
      </PageContainer>
    </PageShell>
  );
}
