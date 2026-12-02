import { PageContainer } from "@/components/lab/page-container";
import { PageShell } from "@/components/lab/page-shell";
import { WritingIndex } from "@/components/writing/writing-index";
import { writingCollections } from "@/lib/content/writing-collections";
import { listWikiNotes } from "@/lib/content/wiki-store";
import { articles, notes } from "@/lib/content/writing";
import { PUBLIC_GAMES } from "@/lib/games/catalog";
import type { Metadata } from "next";
import { connection } from "next/server";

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
        <WritingIndex collections={collections} />
      </PageContainer>
    </PageShell>
  );
}
