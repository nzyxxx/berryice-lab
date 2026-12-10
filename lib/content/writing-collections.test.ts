import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import type { WikiNote } from "./wiki-store.ts";
import { writingCollections } from "./writing-collections.ts";
import { PUBLIC_GAMES } from "../games/catalog.ts";
import { libraryWikiNotes, publicWikiNotes } from "../games/knowledge.ts";

function note(slug: string, title: string, bullets: { label: string; value: string }[], summary = "摘要"): WikiNote {
  return {
    slug,
    title,
    summary,
    body: "",
    bullets: bullets.map((bullet) => ({ ...bullet, links: [] })),
    author: null,
    sourceLabel: null,
    sourceHref: null,
    ingestedAt: "2026-11-19 10:00",
    ingestedSort: "2026-11-19 10:00",
  } as WikiNote;
}

const plain = note("fleet", "舰队笔记", [{ label: "作者", value: "BerryIce" }]);
const palA = note(
  "pal-base",
  "据点怎么排",
  [
    { label: "游戏", value: "palworld" },
    { label: "类别", value: "攻略" },
    { label: "状态", value: "公开" },
    { label: "入库", value: "2026-11-19 10:00" },
  ],
  "先放运输。"
);
const palB = note(
  "pal-breed",
  "配种表",
  [
    { label: "游戏", value: "幻兽帕鲁" },
    { label: "类别", value: "攻略" },
    { label: "状态", value: "公开" },
    { label: "更新", value: "2026-11-20 09:00" },
  ],
  "词条对着表看。"
);
const draft = note("pal-draft", "还没写完", [
  { label: "游戏", value: "palworld" },
  { label: "类别", value: "攻略" },
  { label: "状态", value: "草稿" },
]);
const unknown = note("made-up", "不存在的游戏", [
  { label: "游戏", value: "made-up" },
  { label: "类别", value: "攻略" },
  { label: "状态", value: "公开" },
]);

test("知识库列表去掉带游戏字段的公开攻略，草稿两边都不进", () => {
  const notes = [plain, palA, palB, draft, unknown];
  assert.deepEqual(libraryWikiNotes(notes).map((item) => item.slug), ["fleet"]);
  assert.equal(publicWikiNotes(notes).some((item) => item.slug === "pal-draft"), false);
  assert.equal(libraryWikiNotes(notes).some((item) => item.slug === "pal-draft"), false);
  assert.equal(libraryWikiNotes(notes).some((item) => item.slug === "unknown"), false);
});

test("写作按游戏名合成合集，帕鲁两篇公开在一起，草稿和名单外不进", () => {
  const collections = writingCollections({
    notes: [plain, palA, palB, draft, unknown],
    games: PUBLIC_GAMES,
    articles: [],
    journal: [],
  });
  assert.equal(collections[0]?.id, "motion");
  assert.equal(collections[0]?.pieces[0]?.href, "/writing/motion");
  const pal = collections.find((item) => item.id === "palworld");
  assert.equal(pal?.title, "幻兽帕鲁");
  assert.equal(pal?.pieces.length, 2);
  assert.deepEqual(pal?.pieces.map((item) => item.title), ["配种表", "据点怎么排"]);
  assert.equal(pal?.pieces[0]?.kindLabel, "攻略");
  assert.equal(pal?.pieces[0]?.href, "/games/palworld/pal-breed");
  assert.equal(collections.some((item) => item.pieces.some((piece) => piece.title === "还没写完")), false);
  assert.equal(collections.some((item) => item.id === "unsorted"), false);
  assert.equal(collections.some((item) => item.pieces.some((piece) => piece.title === "不存在的游戏")), false);
  assert.equal(collections.some((item) => item.pieces.some((piece) => piece.title === "舰队笔记")), false);
});

test("知识库页和首页计数走同一份非游戏列表，写作页不再写还没有文章", () => {
  const wiki = readFileSync(new URL("../../app/wiki/page.tsx", import.meta.url), "utf8");
  const home = readFileSync(new URL("../../app/page.tsx", import.meta.url), "utf8");
  const writing = readFileSync(new URL("../../app/writing/page.tsx", import.meta.url), "utf8");
  assert.match(wiki, /libraryWikiNotes/);
  assert.doesNotMatch(wiki, /publicWikiNotes\(/);
  assert.match(home, /libraryWikiNotes\(notes\)\.length/);
  assert.match(writing, /force-dynamic/);
  assert.match(writing, /await connection\(\)/);
  assert.match(writing, /writingCollections/);
  assert.doesNotMatch(writing, /还没有文章/);
});
