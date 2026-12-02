import type { Article, Note } from "@/lib/content/writing";
import type { WikiNote } from "@/lib/content/wiki-store";
import { UNSORTED_GAME_ID } from "@/lib/games/catalog";
import { gameKindLabel, publicWikiNotes, readGameEntry } from "@/lib/games/knowledge";

export type WritingPiece = {
  id: string;
  title: string;
  summary: string;
  date: string | null;
  kindLabel: string;
  href: string;
};

export type WritingCollection = {
  id: string;
  title: string;
  blurb: string;
  pieces: WritingPiece[];
};

const MOTION: WritingCollection = {
  id: "motion",
  title: "设计与动效",
  blurb: "这个站把视频里的十六种动效用在哪里，以及哪些只在这一页演示。",
  pieces: [
    {
      id: "motion-note",
      title: "动效笔记",
      summary: "把一段六分钟的动效课用到这个站上。",
      date: null,
      kindLabel: "笔记",
      href: "/writing/motion",
    },
  ],
};

function dateLabel(value: string | null): string | null {
  if (!value) return null;
  const match = value.match(/\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : null;
}

function byDate(left: WritingPiece, right: WritingPiece): number {
  const a = left.date ?? "";
  const b = right.date ?? "";
  if (a !== b) return b.localeCompare(a);
  return left.title.localeCompare(right.title, "zh");
}

/**
 * 公开攻略按游戏名合成合集。草稿、未归类和名单外的游戏不进写作页。
 * 动效笔记始终在最前，所以写作页不会空着。
 */
export function writingCollections(input: {
  notes: readonly WikiNote[];
  games: readonly { id: string; title: string; blurb?: string }[];
  articles: readonly Article[];
  journal: readonly Note[];
}): WritingCollection[] {
  const groups = new Map<string, WritingCollection>();
  for (const note of publicWikiNotes(input.notes)) {
    const entry = readGameEntry(note, input.games);
    if (!entry || entry.visibility !== "public") continue;
    if (entry.unresolvedGame || entry.gameId === UNSORTED_GAME_ID) continue;
    const game = input.games.find((item) => item.id === entry.gameId);
    if (!game) continue;
    const current = groups.get(game.id) ?? {
      id: game.id,
      title: game.title,
      blurb: game.blurb || "公开攻略。",
      pieces: [],
    };
    current.pieces.push({
      id: entry.slug,
      title: entry.title,
      summary: entry.summary,
      date: dateLabel(entry.updatedAt ?? entry.ingestedAt),
      kindLabel: gameKindLabel(entry.kind),
      href: `/games/${game.id}/${encodeURIComponent(entry.slug)}`,
    });
    groups.set(game.id, current);
  }

  const games = [...groups.values()]
    .map((collection) => ({ ...collection, pieces: [...collection.pieces].sort(byDate) }))
    .sort((left, right) => left.title.localeCompare(right.title, "zh"));

  const collections: WritingCollection[] = [MOTION, ...games];

  if (input.articles.length > 0) {
    collections.push({
      id: "longform",
      title: "长文",
      blurb: "写完并给出地址的长文。",
      pieces: input.articles.map((article) => ({
        id: article.id,
        title: article.title,
        summary: article.summary,
        date: dateLabel(article.publishedAt),
        kindLabel: "长文",
        href: article.href,
      })),
    });
  }

  if (input.journal.length > 0) {
    collections.push({
      id: "journal",
      title: "随记",
      blurb: "短一些的记录。",
      pieces: input.journal.map((note) => ({
        id: note.id,
        title: note.content,
        summary: note.source ?? "",
        date: dateLabel(note.createdAt),
        kindLabel: "随记",
        href: "/writing",
      })),
    });
  }

  return collections;
}
