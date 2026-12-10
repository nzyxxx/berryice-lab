"use client";

import { fieldClass } from "@/components/lab/control";
import { browsePals } from "@/lib/palworld/search";
import { combatStat } from "@/lib/palworld/stats";
import { dropIconSrc, innateLine, palDrops, partnerCopy, skillLabel, type DropLine } from "@/lib/palworld/content";
import { elementLabel, palLabel, palTable } from "@/lib/palworld/table";
import { WORK_ICON } from "@/lib/palworld/work";
import { sizeLabel, travelLabel } from "@/lib/palworld/text";
import { WORK_JOBS } from "@/lib/palworld/work";
import type { PalRecord } from "@/lib/palworld/types";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { Chip, DetailPanel, EmptyHint, FilterDeck, FilterGroup, ListFrame, PalPortrait, ResultMeter, WorkMarks, actionClass, elementLine, rowPressClass, rowSelectedClass } from "./present";

const ELEMENTS = ["Normal", "Fire", "Water", "Leaf", "Electricity", "Ice", "Earth", "Dark", "Dragon"] as const;

export function DexView({
  focusId,
  initialQuery,
  onFocus,
  onCompare,
  onBreed,
  onBuild,
  onBase,
}: {
  focusId: string;
  initialQuery: string;
  onFocus: (id: string) => void;
  onCompare: (id: string) => void;
  onBreed: (id: string) => void;
  onBuild: (id: string) => void;
  onBase: (id: string) => void;
}) {
  const [q, setQ] = useState(initialQuery);
  const [element, setElement] = useState("");
  const [job, setJob] = useState("");
  const [minRank, setMinRank] = useState(1);
  const [nocturnal, setNocturnal] = useState(false);
  const [pool, setPool] = useState<"any" | "pool" | "special">("any");
  const list = useMemo(
    () => browsePals(palTable.pals, { q, element, job, minRank, nocturnal, pool }),
    [q, element, job, minRank, nocturnal, pool]
  );
  const selected = palTable.byId.get(focusId) ?? null;
  const filtersOn = Boolean(q || element || job || nocturnal || pool !== "any");
  const listRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const listScroll = useRef(0);
  const [move, setMove] = useState<SharedMove | null>(null);

  useLayoutEffect(() => {
    if (!move) return;
    const panel = document.querySelector<HTMLElement>('[role="tabpanel"]');
    if (move.dir === "open") {
      window.scrollTo(0, 0);
      if (panel) panel.scrollTop = 0;
    } else {
      pinSharedRow(listRef.current, move.id, listScroll.current);
    }
    const scope = move.dir === "open" ? detailRef.current : listRef.current;
    const host = move.dir === "open" ? detailRef.current : document.body;
    const avatar = scope?.querySelector<HTMLElement>(`[data-shared-avatar="${CSS.escape(move.id)}"]`);
    const img = avatar?.querySelector("img");
    if (!avatar || !img || !host) {
      setMove(null);
      return;
    }
    avatar.style.visibility = "hidden";
    const slot = boxOf(img);
    const from = flightStart(
      move.from,
      slot,
      move.dir === "open" && detailRef.current ? openSafe(detailRef.current, slot) : listRef.current ? closeSafe(listRef.current, avatar, slot) : null,
    );
    const fly = flyAvatar(host, img, from, slot);
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      avatar.style.visibility = "";
      fly.remove();
      setMove(null);
    };
    const timer = window.setTimeout(finish, 420);
    fly.addEventListener("transitionend", finish);
    return () => {
      window.clearTimeout(timer);
      fly.removeEventListener("transitionend", finish);
      fly.remove();
      avatar.style.visibility = "";
    };
  }, [move]);

  useEffect(() => {
    const scroller = detailRef.current;
    if (!scroller) return;
    let lock = false;
    const align = () => {
      if (lock) return;
      const origin = scroller.getBoundingClientRect().top;
      const blocks = [...scroller.querySelectorAll("h2, h3")];
      let best: Element | null = null;
      let dist = 48;
      for (const block of blocks) {
        const d = Math.abs(block.getBoundingClientRect().top - origin);
        if (d < dist) {
          dist = d;
          best = block;
        }
      }
      if (!best) return;
      const delta = best.getBoundingClientRect().top - origin;
      if (Math.abs(delta) <= 1) return;
      lock = true;
      scroller.scrollTop += delta;
      lock = false;
    };
    scroller.addEventListener("scroll", align, { passive: true });
    return () => scroller.removeEventListener("scroll", align);
  }, [focusId]);

  function openFromRow(id: string, row: HTMLElement) {
    const mobile = window.matchMedia("(max-width: 1023px)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!mobile || reduce) {
      onFocus(id);
      return;
    }
    const img = row.querySelector<HTMLImageElement>("[data-shared-avatar] img");
    const ul = row.closest("ul");
    if (ul) listScroll.current = ul.scrollTop;
    if (!img) {
      onFocus(id);
      return;
    }
    setMove({
      id,
      dir: "open",
      from: boxOf(img),
    });
    onFocus(id);
  }

  function closeToList() {
    const mobile = window.matchMedia("(max-width: 1023px)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!mobile || reduce || !selected) {
      onFocus("");
      return;
    }
    const img = detailRef.current?.querySelector<HTMLImageElement>("[data-shared-avatar] img");
    if (!img) {
      onFocus("");
      return;
    }
    setMove({
      id: selected.id,
      dir: "close",
      from: boxOf(img),
    });
    onFocus("");
  }

  return (
    <>
    <div className={selected ? "max-lg:hidden" : ""}>
        <FilterDeck>
          <label className="block text-[11px] tracking-[0.18em] text-lab-ink-subtle">
            在图鉴里找
            <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="中文、英文或编号" className={`${fieldClass} mt-2`} />
          </label>
          <div className="mt-3.5 grid gap-3.5">
            <FilterGroup label="属性" slide watch={element} chipsClassName="grid grid-cols-5 gap-1.5 [&_button]:w-full [&_button]:whitespace-nowrap [&_button]:px-1">
              <Chip mark={false} pressed={element === ""} onClick={() => setElement("")}>
                全部
              </Chip>
              {ELEMENTS.map((id) => (
                <Chip mark={false} key={id} pressed={element === id} onClick={() => setElement(id)}>
                  {elementLabel(id)}
                </Chip>
              ))}
            </FilterGroup>
            <FilterGroup label="工作" slide watch={job}>
              <Chip pressed={job === ""} onClick={() => setJob("")}>
                全部
              </Chip>
              {WORK_JOBS.map((item) => (
                <Chip
                  key={item.id}
                  pressed={job === item.id}
                  onClick={() => setJob(item.id)}
                  icon={<img src={WORK_ICON[item.id]} alt="" width={16} height={16} className="size-4" />}
                >
                  {item.label}
                </Chip>
              ))}
            </FilterGroup>
            <FilterGroup label="至少适性">
              {["1", "2", "3", "4"].map((rank) => (
                <Chip key={rank} pressed={String(minRank) === rank} onClick={() => setMinRank(Number(rank))}>
                  {rank} 级
                </Chip>
              ))}
            </FilterGroup>
            <FilterGroup label="配种与夜行">
              <Chip pressed={pool === "any"} onClick={() => setPool("any")}>
                都能看
              </Chip>
              <Chip pressed={pool === "pool"} onClick={() => setPool("pool")}>
                普通池
              </Chip>
              <Chip pressed={pool === "special"} onClick={() => setPool("special")}>
                只能特殊或同种
              </Chip>
              <Chip pressed={nocturnal} onClick={() => setNocturnal((value) => !value)}>
                夜行 · {nocturnal ? "开" : "关"}
              </Chip>
            </FilterGroup>
          </div>
          <ResultMeter
            shown={list.length}
            total={palTable.pals.length}
            unit="只"
            onClear={
              filtersOn
                ? () => {
                    setQ("");
                    setElement("");
                    setJob("");
                    setMinRank(1);
                    setNocturnal(false);
                    setPool("any");
                  }
                : undefined
            }
          />
        </FilterDeck>
    </div>
    <div className={`${selected ? "lg:mt-10" : "mt-10"} grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]`}>
        {list.length === 0 ? (
          <div className={selected ? "max-lg:hidden" : ""}>
            <EmptyHint title="没有同时满足的帕鲁。" body="去掉一个属性，或把工作适性降回 1 级。编号可以只打 12 这种数字。" />
          </div>
        ) : (
          <ListFrame
            ref={listRef}
            className={selected ? "max-lg:hidden" : ""}
            columns="grid-cols-[minmax(0,1fr)_4.5rem] sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_4.5rem]"
            header={
              <>
                <span>帕鲁</span>
                <span className="hidden sm:block">工作</span>
                <span className="text-right">阶级</span>
              </>
            }
          >
              {list.map((pal) => (
                <li key={pal.id} className="border-b border-lab-hairline last:border-b-0">
                  <button
                    type="button"
                    aria-current={focusId === pal.id ? "true" : undefined}
                    onClick={(event) => openFromRow(pal.id, event.currentTarget)}
                    className={`grid min-h-11 w-full grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-3 px-3 py-2 text-left outline-none hover:bg-lab-surface-1 focus-visible:ring-2 focus-visible:ring-lab-primary sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_4.5rem] ${rowPressClass} ${
                      focusId === pal.id ? rowSelectedClass : ""
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span data-shared-avatar={pal.id} className="inline-flex">
                        <PalPortrait id={pal.id} name={pal.name} size={40} />
                      </span>
                      <span className="min-w-0">
                        <span data-shared-name={pal.id} className="block text-[15px] font-medium tracking-normal text-lab-ink">
                          {palLabel(pal)}
                        </span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-lab-ink-subtle sm:hidden">
                          <span>{elementLine(pal)}</span>
                          <WorkMarks pal={pal} />
                        </span>
                        <span className="mt-0.5 hidden text-xs text-lab-ink-subtle sm:block">{elementLine(pal)}</span>
                      </span>
                    </span>
                    <span className="hidden text-xs text-lab-ink-muted sm:block">
                      <WorkMarks pal={pal} />
                    </span>
                    <span className="text-right text-sm tabular-nums text-lab-ink">{pal.pool ? pal.rank : "特殊"}</span>
                  </button>
                </li>
              ))}
          </ListFrame>
        )}
      <div ref={detailRef} className={`${selected ? "" : "hidden lg:block"} snap-y snap-proximity lg:sticky lg:top-0 lg:z-10 lg:h-[calc(100dvh-var(--lab-header-bottom)-var(--pal-tool-tabs))] lg:max-h-[calc(100dvh-var(--lab-header-bottom)-var(--pal-tool-tabs))] lg:self-start lg:overflow-y-auto`}>
        {selected ? (
          <DexDetail
            pal={selected}
            onBack={closeToList}
            onCompare={onCompare}
            onBreed={onBreed}
            onBuild={onBuild}
            onBase={onBase}
          />
        ) : (
          <EmptyHint title="点一只看详情。" body="左边可以按火、生火、夜行来收。详情里能直接送去对比、配种、构筑和据点。" />
        )}
      </div>
    </div>
    </>
  );
}

function DexDetail({
  pal,
  onBack,
  onCompare,
  onBreed,
  onBuild,
  onBase,
}: {
  pal: PalRecord;
  onBack: () => void;
  onCompare: (id: string) => void;
  onBreed: (id: string) => void;
  onBuild: (id: string) => void;
  onBase: (id: string) => void;
}) {
  const perfect = {
    hp: combatStat("hp", pal.hp, 50, 100, 0, 0, 0),
    attack: combatStat("attack", pal.shot, 50, 100, 0, 0, 0),
    melee: combatStat("attack", pal.melee, 50, 100, 0, 0, 0),
    defense: combatStat("defense", pal.defense, 50, 100, 0, 0, 0),
  };
  const works = WORK_JOBS.filter((job) => (pal.work[job.id] ?? 0) > 0);
  return (
    <>
    <button type="button" onClick={onBack} className="relative z-50 inline-flex min-h-11 items-center bg-lab-canvas text-sm text-lab-ink-muted lg:hidden">
      ← 返回列表
    </button>
    <DetailPanel>
      <div className="flex items-start gap-1.5">
        <span data-shared-avatar={pal.id} className="inline-flex">
          <PalPortrait id={pal.id} name={pal.name} size={80} />
        </span>
        <div className="min-w-0">
          <h2 data-shared-name={pal.id} className="text-xl font-medium tracking-normal text-lab-ink">
            {palLabel(pal)}
          </h2>
          <p className="mt-2 text-sm text-lab-ink-subtle">
            {pal.nameEn} · {elementLine(pal)} · {sizeLabel(pal.size)} · 稀有度 {pal.rarity}
          </p>
        </div>
      </div>
      <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <Stat label="阶级" value={String(pal.rank)} />
        <Stat label="配种" value={pal.pool ? "普通池能出" : "只能特殊或同种"} />
        <Stat label="雄性" value={`${pal.male}%`} />
        <Stat label="夜行" value={pal.nocturnal ? "是" : "否"} />
        <Stat label="骑乘" value={travelLabel(pal.travel)} />
        <Stat label="鞍具" value={pal.saddle ? "有" : "没有"} />
        <Stat label="食量" value={String(pal.food)} />
        <Stat label="饱食上限" value={String(pal.stomach)} />
      </dl>
      <h3 className="mt-10 text-[11px] tracking-[0.18em] text-lab-primary">种族值 · 50 级满个体、无词条</h3>
      <dl className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <Stat label="生命" value={`${pal.hp} → ${perfect.hp.toLocaleString("zh-CN")}`} />
        <Stat label="攻击" value={`${pal.shot} → ${perfect.attack.toLocaleString("zh-CN")}`} />
        <Stat label="近战" value={`${pal.melee} → ${perfect.melee.toLocaleString("zh-CN")}`} />
        <Stat label="防御" value={`${pal.defense} → ${perfect.defense.toLocaleString("zh-CN")}`} />
      </dl>
      <h3 className="mt-10 text-[11px] tracking-[0.18em] text-lab-primary">工作适性</h3>
      {works.length === 0 ? (
        <p className="mt-2 text-sm text-lab-ink-subtle">没有工作适性。</p>
      ) : (
        <ul className="mt-3.5 flex flex-wrap gap-2">
          {works.map((job) => (
            <li key={job.id} className="inline-flex items-center gap-1.5 rounded-full border border-lab-hairline px-3 py-2 text-sm text-lab-ink">
              <img src={WORK_ICON[job.id]} alt="" width={16} height={16} className="size-4" />
              {job.label} {pal.work[job.id]}
            </li>
          ))}
        </ul>
      )}
      <h3 className="mt-10 text-[11px] tracking-[0.18em] text-lab-primary">天生词条</h3>
      <p className="mt-2 text-sm leading-relaxed text-lab-ink-muted">{innateLine(pal.id)}</p>
      <h3 className="mt-10 text-[11px] tracking-[0.18em] text-lab-primary">伙伴技能</h3>
      <PartnerBlock id={pal.id} />
      <h3 className="mt-10 text-[11px] tracking-[0.18em] text-lab-primary">主动技能</h3>
      {pal.skills.length === 0 ? (
        <p className="mt-2 text-sm text-lab-ink-subtle">暂时没有主动技能。</p>
      ) : (
        <ul className="mt-3.5 border-t border-lab-hairline">
          {pal.skills.map((skill) => (
            <li key={`${skill.level}-${skill.name}`} className="flex min-h-11 items-center justify-between gap-3 border-b border-lab-hairline text-sm">
              <span className="text-lab-ink">
                等级 {skill.level} {skillLabel(skill.name)}
              </span>
              <span className="text-lab-ink-subtle">
                {skill.element === "Normal" ? "无属性" : elementLabel(skill.element)} · 威力 {skill.power}
              </span>
            </li>
          ))}
        </ul>
      )}
      <h3 className="mt-10 text-[11px] tracking-[0.18em] text-lab-primary">掉落</h3>
      <DropBlock id={pal.id} />
      <div className="mt-10 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <button type="button" className={`${actionClass.primary} w-full sm:w-auto`} onClick={() => onCompare(pal.id)}>
          加入对比
        </button>
        <button type="button" className={`${actionClass.secondary} w-full sm:w-auto`} onClick={() => onBreed(pal.id)}>
          当作配种目标
        </button>
        <button type="button" className={`${actionClass.secondary} w-full sm:w-auto`} onClick={() => onBuild(pal.id)}>
          去构筑
        </button>
        <button type="button" className={`${actionClass.secondary} w-full sm:w-auto`} onClick={() => onBase(pal.id)}>
          放进据点
        </button>
      </div>
    </DetailPanel>
    </>
  );
}

function PartnerBlock({ id }: { id: string }) {
  const copy = partnerCopy(id);
  if (!copy) return <p className="mt-2 text-sm text-lab-ink-subtle">没有伙伴技能记录。</p>;
  const title = copy.title.trim();
  const named = title !== "" && title !== "-";
  return (
    <p className="mt-2 text-sm leading-relaxed text-lab-ink-muted">
      {named ? <span className="text-lab-ink">{title}</span> : null}
      {named ? "。" : null}
      {copy.desc}
    </p>
  );
}

function DropBlock({ id }: { id: string }) {
  const drops = palDrops(id);
  return (
    <div className="mt-3.5 grid gap-3.5">
      <DropGroup title="普通掉落" items={drops.normal} />
      <DropGroup title="头目掉落" items={drops.alpha} />
    </div>
  );
}

function DropGroup({ title, items }: { title: string; items: DropLine[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className="text-sm text-lab-ink">{title}</h4>
      <ul className="mt-3.5 grid grid-cols-[2rem_max-content_3.5rem_4.5rem] justify-start gap-x-1.5 border-t border-lab-hairline">
        {items.map((item) => (
          <li key={`${title}-${item.item}-${item.icon}`} className="col-span-4 grid min-h-11 grid-cols-subgrid items-center border-b border-lab-hairline text-sm">
            <img src={dropIconSrc(item.icon)} alt="" width={32} height={32} className="size-8 shrink-0 rounded-md" />
            <span className="text-lab-ink">{item.item}</span>
            <span className="text-right tabular-nums text-lab-ink-subtle">{item.qty}</span>
            <span className="text-right tabular-nums text-lab-ink-subtle">{item.prob}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type SharedBox = { x: number; y: number; w: number; h: number };

type SharedMove = {
  id: string;
  dir: "open" | "close";
  from: SharedBox;
};

function boxOf(el: HTMLElement): SharedBox {
  const rect = el.getBoundingClientRect();
  return { x: rect.left, y: rect.top, w: rect.width, h: rect.height };
}

type FlightSafe = { top: number; left: number; right: number; bottom: number };

function flightStart(from: SharedBox, slot: SharedBox, safe: FlightSafe | null): SharedBox {
  if (!safe || safe.right - safe.left < slot.w || safe.bottom - safe.top < slot.h) {
    return { x: slot.x, y: slot.y, w: slot.w, h: slot.h };
  }
  const inside =
    from.x >= safe.left - 0.5 &&
    from.y >= safe.top - 0.5 &&
    from.x + from.w <= safe.right + 0.5 &&
    from.y + from.h <= safe.bottom + 0.5;
  if (inside) return from;
  const size = Math.min(from.w, from.h, safe.right - safe.left, safe.bottom - safe.top);
  let x = slot.x;
  let y = slot.y;
  if (x + size > safe.right) x = safe.right - size;
  if (y + size > safe.bottom) y = safe.bottom - size;
  if (x < safe.left) x = safe.left;
  if (y < safe.top) y = safe.top;
  return { x, y, w: size, h: size };
}

function openSafe(scope: HTMLElement, slot: SharedBox): FlightSafe | null {
  const card = scope.querySelector("article");
  if (!card) return null;
  const box = card.getBoundingClientRect();
  const back = [...scope.querySelectorAll("button")].find((el) => (el.textContent || "").includes("返回列表"));
  const backBottom = back?.getBoundingClientRect().bottom ?? box.top;
  return {
    top: Math.max(box.top + Math.max(slot.y - box.top, 0), backBottom),
    left: box.left + Math.max(slot.x - box.left, 0),
    right: box.right - 8,
    bottom: box.bottom - 8,
  };
}

function closeSafe(list: HTMLElement, avatar: HTMLElement, slot: SharedBox): FlightSafe {
  const tabs = document.querySelector('[aria-label="帕鲁工具"]');
  const frame = list.getBoundingClientRect();
  const hero = document.querySelector("h1")?.parentElement?.getBoundingClientRect().bottom ?? 0;
  const row = avatar.closest("li");
  const nextTop = row?.nextElementSibling?.getBoundingClientRect().top ?? frame.bottom;
  const wu = row ? [...row.querySelectorAll("span")].find((el) => el.textContent.trim() === "无") : null;
  const wuLeft = wu?.getBoundingClientRect().left;
  return {
    top: Math.max(tabs?.getBoundingClientRect().bottom ?? frame.top, frame.top, hero),
    left: Math.min(slot.x, 8),
    right: wuLeft != null ? wuLeft - 2 : slot.x + slot.w,
    bottom: Math.min(nextTop - 1, frame.bottom),
  };
}

function pinSharedRow(list: HTMLElement | null, id: string, scrollTop: number) {
  const ul = list?.querySelector("ul");
  const avatar = list?.querySelector<HTMLElement>(`[data-shared-avatar="${CSS.escape(id)}"]`);
  const row = avatar?.closest("li");
  if (ul && row) {
    ul.scrollTop += row.getBoundingClientRect().top - ul.getBoundingClientRect().top;
  } else if (ul) {
    ul.scrollTop = scrollTop;
  }
  const frame = ul?.parentElement;
  if (!frame) return;
  const tabs = document.querySelector<HTMLElement>('[aria-label="帕鲁工具"]');
  const panel = document.querySelector<HTMLElement>('[role="tabpanel"]');
  const limit = tabs?.getBoundingClientRect().bottom ?? 0;
  const delta = frame.getBoundingClientRect().top - limit;
  if (panel && Math.abs(delta) > 1) panel.scrollTop += delta;
}

function fixedOrigin(root: HTMLElement) {
  const probe = document.createElement("div");
  probe.style.position = "fixed";
  probe.style.left = "0";
  probe.style.top = "0";
  probe.style.width = "0";
  probe.style.height = "0";
  probe.style.pointerEvents = "none";
  root.appendChild(probe);
  const rect = probe.getBoundingClientRect();
  probe.remove();
  return { x: rect.left, y: rect.top };
}

function flyAvatar(root: HTMLElement, img: HTMLImageElement, from: SharedBox, to: SharedBox) {
  const origin = fixedOrigin(root);
  const toL = to.x - origin.x;
  const toT = to.y - origin.y;
  const fromCx = from.x - origin.x + from.w / 2;
  const fromCy = from.y - origin.y + from.h / 2;
  const toCx = toL + to.w / 2;
  const toCy = toT + to.h / 2;
  const fly = document.createElement("img");
  fly.src = img.currentSrc || img.src;
  fly.alt = "";
  fly.width = Math.round(to.w);
  fly.height = Math.round(to.h);
  fly.style.position = "fixed";
  fly.style.left = `${toL}px`;
  fly.style.top = `${toT}px`;
  fly.style.width = `${to.w}px`;
  fly.style.height = `${to.h}px`;
  fly.style.objectFit = "cover";
  fly.style.borderRadius = `${to.w * 0.2}px`;
  fly.style.margin = "0";
  fly.style.zIndex = "10";
  fly.style.pointerEvents = "none";
  fly.style.transformOrigin = "center center";
  fly.style.transition = "none";
  const startScale = to.w === 0 ? 1 : from.w / to.w;
  fly.style.transform = `translate(${fromCx - toCx}px, ${fromCy - toCy}px) scale(${startScale})`;
  root.appendChild(fly);
  requestAnimationFrame(() => {
    fly.style.transition = "transform 250ms cubic-bezier(.16, 1, .3, 1)";
    fly.style.transform = "translate(0px, 0px) scale(1)";
  });
  return fly;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] tracking-[0.18em] text-lab-primary">{label}</dt>
      <dd className="mt-1.5 text-lab-ink">{value}</dd>
    </div>
  );
}

