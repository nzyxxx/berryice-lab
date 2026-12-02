import { PageContainer } from "@/components/lab/page-container";
import { PageShell } from "@/components/lab/page-shell";
import { writingCollections } from "@/lib/content/writing-collections";
import { listWikiNotes } from "@/lib/content/wiki-store";
import { articles, notes } from "@/lib/content/writing";
import { PUBLIC_GAMES } from "@/lib/games/catalog";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "写作",
  description: "按合集读公开攻略和笔记。",
};

export default async function WritingPage() {
  await connection();
  const collections = writingCollections({
    notes: await listWikiNotes(),
    games: PUBLIC_GAMES,
    articles,
    journal: notes,
  });

  return (
    <PageShell>
      <PageContainer>
        <header id="writing">
          <h1 className="text-display-section text-balance">写作</h1>
          <p className="mt-3 max-w-xl text-pretty text-[15px] leading-7 text-lab-ink-muted">
            公开攻略和笔记按合集分开。点进正文仍走原来的地址。
          </p>
        </header>
        <nav aria-label="合集" className="mt-8 flex flex-wrap gap-2">
          <a
            href="#writing"
            className="inline-flex min-h-11 items-center rounded-full border border-lab-hairline px-3 text-sm tracking-normal text-lab-ink outline-none transition-colors duration-200 hover:border-lab-primary/50 focus-visible:ring-2 focus-visible:ring-lab-primary"
          >
            全部
          </a>
          {collections.map((collection) => (
            <a
              key={collection.id}
              href={`#writing-${collection.id}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-lab-hairline px-3 text-sm tracking-normal text-lab-ink outline-none transition-colors duration-200 hover:border-lab-primary/50 focus-visible:ring-2 focus-visible:ring-lab-primary"
            >
              <span>{collection.title}</span>
              <span className="font-mono text-xs tabular-nums text-lab-ink-subtle">{collection.pieces.length}</span>
            </a>
          ))}
        </nav>
        {collections.map((collection) => (
          <section key={collection.id} id={`writing-${collection.id}`} className="mt-12 scroll-mt-20 border-t border-lab-hairline pt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-medium tracking-normal text-lab-ink">{collection.title}</h2>
                <p className="mt-2 max-w-xl text-pretty text-sm leading-6 text-lab-ink-muted">{collection.blurb}</p>
              </div>
              <p className="font-mono text-xs tabular-nums text-lab-ink-subtle">{collection.pieces.length} 篇</p>
            </div>
            <ul className="mt-4 border-t border-lab-hairline">
              {collection.pieces.map((piece) => (
                <li key={piece.id} className="border-b border-lab-hairline">
                  <Link
                    href={piece.href}
                    className="index-row block rounded-lg px-2 py-4 outline-none focus-visible:ring-2 focus-visible:ring-lab-primary"
                  >
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-lab-ink-subtle">
                      {piece.date ? <span className="font-mono tabular-nums">{piece.date}</span> : null}
                      <span className="tracking-normal">{piece.kindLabel}</span>
                    </p>
                    <span className="mt-1.5 block text-[17px] font-medium leading-snug tracking-normal text-lab-ink">{piece.title}</span>
                    {piece.summary ? (
                      <span className="mt-2 block text-pretty text-sm leading-6 text-lab-ink-muted">{piece.summary}</span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </PageContainer>
    </PageShell>
  );
}
