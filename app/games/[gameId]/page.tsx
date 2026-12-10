import { GameEntryList, GameSearch } from "@/components/games/game-space";
import { glassSurfaceClass } from "@/components/uiverse/glass-surface";
import { PageContainer } from "@/components/lab/page-container";
import { PageShell } from "@/components/lab/page-shell";
import { PUBLIC_GAMES, UNSORTED_GAME_ID, publicGame } from "@/lib/games/catalog";
import { filterGameEntries, type GameQuery } from "@/lib/games/knowledge";
import { listGameIndex } from "@/lib/games/store";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ gameId: string }>;
  searchParams: Promise<{ q?: string | string[]; kind?: string | string[]; page?: string | string[] }>;
};

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

async function load(params: PageProps["params"]) {
  const { gameId } = await params;
  if (gameId === UNSORTED_GAME_ID) {
    return {
      id: UNSORTED_GAME_ID,
      title: "待整理",
      blurb: "按游戏整理攻略与技巧，保留来源与适用版本。",
      tools: [] as { href: string; label: string }[],
    };
  }
  return publicGame(gameId);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const game = await load(params);
  if (!game) notFound();
  return { title: game.title, description: game.blurb };
}

export default async function GameSpacePage({ params, searchParams }: PageProps) {
  const game = await load(params);
  if (!game) notFound();
  await connection();
  const raw = await searchParams;
  const query: GameQuery = {
    q: first(raw.q),
    kind: first(raw.kind),
    page: Number(first(raw.page) || "1"),
  };

  let failed = false;
  let result = filterGameEntries([], game.id, query);
  try {
    const entries = await listGameIndex(undefined, PUBLIC_GAMES);
    result = filterGameEntries(entries, game.id, query);
  } catch (error) {
    console.error("游戏条目没有读出来:", error instanceof Error ? error.message : error);
    failed = true;
  }

  const empty = result.unknownKind
    ? "没有这个类别。"
    : query.q || query.kind
      ? "没有对上的条目。"
      : "还没有攻略。";

  return (
    <PageShell backHref="/games" backLabel="游戏">
      <PageContainer>
        <p className="text-[11px] text-lab-primary">
          <span className="tracking-[0.16em] tabular-nums">02</span>
          <span className="tracking-normal"> / {game.title}</span>
        </p>
        <h1 className="mt-3 text-display-section text-balance">{game.title}</h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-lab-ink-muted">{game.blurb}</p>
        {game.id === "delta" && game.tools.length > 0 ? (
          <nav aria-label="工具" className={glassSurfaceClass("mt-6 rounded-2xl p-4")}>
            <p className="text-[11px] tracking-normal text-lab-primary">工具</p>
            <Link
              href="/delta-gun/community"
              className="mt-2 inline-flex min-h-11 items-center text-[15px] font-medium tracking-normal text-lab-ink outline-none hover:text-lab-primary focus-visible:ring-2 focus-visible:ring-lab-primary"
            >
              社区改枪码
            </Link>
            <ul className="mt-1 flex flex-wrap gap-x-4">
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
          </nav>
        ) : game.tools.length > 0 ? (
          <nav aria-label="工具" className={glassSurfaceClass("mt-6 rounded-2xl p-4")}>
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
        <GameSearch gameId={game.id} query={query} />
        {failed ? (
          <p className="mt-10 text-[15px] text-lab-ink">这一页没有读出来。过一会儿再打开。</p>
        ) : (
          <GameEntryList
            gameId={game.id}
            entries={result.entries}
            query={query}
            page={result.page}
            pages={result.pages}
            empty={empty}
          />
        )}
      </PageContainer>
    </PageShell>
  );
}
