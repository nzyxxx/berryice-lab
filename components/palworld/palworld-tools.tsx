"use client";

import { fieldClass } from "@/components/lab/control";
import { SiteFooter } from "@/components/lab/site-footer";
import { glassSurfaceClass } from "@/components/uiverse/glass-surface";
import { browsePals } from "@/lib/palworld/search";
import { DATA_VERSION, palLabel, palTable } from "@/lib/palworld/table";
import { useEffect, useMemo, useState } from "react";

import { BaseView } from "./base-view";
import { BreedView } from "./breed-view";
import { BuildView } from "./build-view";
import { CompareView } from "./compare-view";
import { DexView } from "./dex-view";
import { PassiveView } from "./passive-view";
import { Chip, ChipTrack, FilterDeck, PalPortrait, WorkMarks, belowToolTabsBoxClass, belowToolTabsBoxStyle, elementLine, installPalPress, toolTabsTopClass } from "./present";

const TABS = [
  { id: "dex", label: "图鉴" },
  { id: "compare", label: "对比" },
  { id: "breed", label: "配种" },
  { id: "passive", label: "词条" },
  { id: "build", label: "构筑" },
  { id: "base", label: "据点" },
] as const;

type ToolTab = (typeof TABS)[number]["id"];
type PassiveMode = "list" | "detail" | "plan";

export type ToolInitial = {
  tab: string;
  pal: string;
  ids: string;
  target: string;
  trait: string;
  q: string;
  plan: string;
};

function normalizeTab(tab: string): ToolTab {
  if (tab === "work") return "base";
  return TABS.some((item) => item.id === tab) ? (tab as ToolTab) : "dex";
}

export function PalworldTools({ initial }: { initial: ToolInitial }) {
  const [tab, setTab] = useState<ToolTab>(normalizeTab(initial.tab));
  const [focusId, setFocusId] = useState(initial.pal);
  const [compareIds, setCompareIds] = useState(() => initial.ids.split(",").map((id) => id.trim()).filter((id) => palTable.byId.has(id)).slice(0, 3));
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");
  const [targetId, setTargetId] = useState(initial.target);
  const [desired, setDesired] = useState<string[]>([]);
  const [cake, setCake] = useState(false);
  const [passiveMode, setPassiveMode] = useState<PassiveMode>(initial.plan === "1" ? "plan" : initial.trait ? "detail" : "list");
  const [traitId, setTraitId] = useState(initial.trait);
  const [query, setQuery] = useState(initial.q);
  const [level, setLevel] = useState(50);
  const [iv, setIv] = useState({ hp: 100, attack: 100, defense: 100 });
  const [souls, setSouls] = useState({ hp: 0, attack: 0, defense: 0 });
  const [stars, setStars] = useState(0);
  const [buildPassives, setBuildPassives] = useState<string[]>([]);
  const hits = useMemo(() => (query.trim() ? browsePals(palTable.pals, { q: query }).slice(0, 8) : []), [query]);

  function remember(next: ToolTab, extra?: { pal?: string; trait?: string }) {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    const pal = extra?.pal ?? focusId;
    const trait = extra?.trait ?? traitId;
    if (pal) url.searchParams.set("pal", pal);
    else url.searchParams.delete("pal");
    if (trait) url.searchParams.set("trait", trait);
    else url.searchParams.delete("trait");
    if (targetId) url.searchParams.set("target", targetId);
    if (compareIds.length) url.searchParams.set("ids", compareIds.join(","));
    window.history.replaceState(null, "", url);
  }

  function openPal(id: string, next: ToolTab = "dex") {
    setFocusId(id);
    setQuery("");
    remember(next, { pal: id });
  }

  function addCompare(id: string) {
    setCompareIds((current) => (current.includes(id) ? current : [...current, id].slice(-3)));
    setFocusId(id);
    remember("compare", { pal: id });
  }

  const dexOpen = tab === "dex" && Boolean(focusId);

  useEffect(() => installPalPress(document), []);

  return (
    <>
      <div className={dexOpen ? "max-lg:hidden" : ""}>
      <p className="text-[11px] tracking-[0.18em] text-lab-primary">工具 / 幻兽帕鲁</p>
      <h1
        className="mt-2 scroll-mt-[var(--lab-header-bottom)] text-display-section text-balance tracking-tight"
        style={{ textBoxTrim: "none" }}
      >
        先查到那一只
      </h1>
      <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-lab-ink-muted">
        图鉴用来核对种族、工作和配种阶级。确认要留，再去对比、配种、构筑或据点。
      </p>
      <div className="mt-3.5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-lab-hairline bg-lab-hairline sm:grid-cols-4">
        <Kpi label="图鉴" value={`${palTable.pals.length} 只`} />
        <Kpi label="词条" value={`${palTable.passives.length} 条`} />
        <Kpi label="数据" value={DATA_VERSION.game} />
        <Kpi label="当前" value={focusId ? (palTable.byId.get(focusId)?.name ?? "未选") : "未选"} />
      </div>
      <div className={tab === "dex" ? "hidden" : "mt-10"}>
        <FilterDeck>
          <label className="block text-[11px] tracking-[0.18em] text-lab-ink-subtle">
            检索
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="棉悠悠、Anubis、12"
              className={`${fieldClass} mt-2`}
            />
          </label>
          {hits.length > 0 ? (
            <ul className="mt-3 border-t border-white/20 dark:border-white/10">
              {hits.map((pal) => (
                <li key={pal.id}>
                  <button
                    type="button"
                    onClick={() => openPal(pal.id, "dex")}
                    className="flex min-h-11 w-full items-center gap-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-lab-primary"
                  >
                    <PalPortrait id={pal.id} name={pal.name} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium tracking-normal text-lab-ink">{palLabel(pal)}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-lab-ink-subtle">
                        <span>{elementLine(pal)}</span>
                        <WorkMarks pal={pal} />
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : query.trim() ? (
            <p className="mt-3 text-sm text-lab-ink-subtle">图鉴里没有这个名字或编号。试试中文、英文，或只打数字。</p>
          ) : null}
        </FilterDeck>
      </div>
      </div>
      <div className={dexOpen ? "h-0 max-lg:-mt-10 lg:h-4" : "h-4"} aria-hidden />
      <div aria-label="帕鲁工具" className={glassSurfaceClass(`sticky z-40 ${toolTabsTopClass}`)}>
        <ChipTrack watch={tab} className="grid h-full grid-cols-6 items-center gap-1 px-1 sm:flex sm:flex-nowrap sm:gap-2 sm:px-2">
          {TABS.map((item) => (
            <Chip key={item.id} compact pressed={tab === item.id} onClick={() => remember(item.id)}>
              {item.label}
            </Chip>
          ))}
        </ChipTrack>
      </div>

      <div className={`mt-3.5 ${belowToolTabsBoxClass}`} style={belowToolTabsBoxStyle} role="tabpanel">
        {tab === "dex" ? (
          <DexView
            focusId={focusId}
            initialQuery={initial.q}
            onFocus={setFocusId}
            onCompare={addCompare}
            onBreed={(id) => {
              setTargetId(id);
              setFocusId(id);
              remember("breed", { pal: id });
            }}
            onBuild={(id) => openPal(id, "build")}
            onBase={(id) => openPal(id, "base")}
          />
        ) : null}
        {tab === "compare" ? <CompareView ids={compareIds} onRemove={(id) => setCompareIds((current) => current.filter((item) => item !== id))} /> : null}
        {tab === "breed" ? (
          <BreedView
            leftId={leftId}
            rightId={rightId}
            targetId={targetId}
            desired={desired}
            onLeft={setLeftId}
            onRight={setRightId}
            onTarget={setTargetId}
            onDesired={setDesired}
            onOpenPal={(id) => openPal(id, "dex")}
          />
        ) : null}
        {tab === "passive" ? (
          <PassiveView
            mode={passiveMode}
            traitId={traitId}
            desired={desired}
            targetId={targetId}
            cake={cake}
            onMode={setPassiveMode}
            onTrait={setTraitId}
            onDesired={setDesired}
            onTarget={setTargetId}
            onCake={setCake}
            onBreed={() => remember("breed")}
          />
        ) : null}
        {tab === "build" ? (
          <BuildView
            palId={focusId}
            level={level}
            iv={iv}
            souls={souls}
            stars={stars}
            passives={buildPassives}
            onPal={setFocusId}
            onLevel={setLevel}
            onIv={setIv}
            onSouls={setSouls}
            onStars={setStars}
            onPassives={setBuildPassives}
            onDex={(id) => openPal(id, "dex")}
            onWork={(id) => openPal(id, "base")}
          />
        ) : null}
        {tab === "base" ? <BaseView focusId={focusId} onFocus={setFocusId} /> : null}
        <details className="mt-10 border-t border-lab-hairline pt-6 text-sm leading-relaxed text-lab-ink-subtle">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-lab-ink-muted">数据从哪来，缺了什么</summary>
          <div className="mt-2 grid max-w-xl gap-3">
            <p>
              帕鲁、特殊组合、词条、伙伴技能和主动技能来自 PalSphere 对 Palworld {DATA_VERSION.game} 客户端表的整理，提取于 {DATA_VERSION.extractedAt}。中文帕鲁名和词条名按内部 id 对照游戏简体字符串。作业速度表来自 2026-09-25 的 BP_PalGameSetting。中文技能名、伙伴技能、掉落和帕鲁图标来自 paldb.cc 的简体中文页。
            </p>
            <p>没有词条互斥表。神树苗床的生命加成原文是省略号。吸血鬼没有百分比。有一对双亲会出两种后代，表里没有性别条件。天生词条来自 paldb.cc 的简体中文页。</p>
          </div>
        </details>
        <SiteFooter className="mx-0 mt-10 max-w-none px-0" />
        <button
          type="button"
          onClick={() => {
            const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            const behavior = reduce ? "auto" : "smooth";
            window.scrollTo({ top: 0, behavior });
            document.querySelector<HTMLElement>('[role="tabpanel"]')?.scrollTo({ top: 0, behavior });
          }}
          className="mt-8 inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-lab-hairline text-sm text-lab-ink sm:hidden"
        >
          回到顶部
        </button>
      </div>
    </>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-lab-surface-1 px-4 py-3">
      <dt className="text-[11px] tracking-[0.18em] text-lab-ink-subtle">{label}</dt>
      <dd className="mt-1 text-[15px] font-medium tabular-nums tracking-normal text-lab-ink">{value}</dd>
    </div>
  );
}
