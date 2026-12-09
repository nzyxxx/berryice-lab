"use client";

import { controlClass, fieldClass } from "@/components/lab/control";
import { eggsPerSuccess, inheritanceOdds, percentLabel, uniquePassives } from "@/lib/palworld/inherit";
import { browsePassives, type PassiveTone } from "@/lib/palworld/search";
import { palTable } from "@/lib/palworld/table";
import { passiveSummary } from "@/lib/palworld/text";
import type { PassiveRecord } from "@/lib/palworld/types";
import { useMemo, useState } from "react";

import { PalField } from "./fields";
import { Chip, DetailPanel, EmptyHint, FilterDeck, FilterGroup, ResultMeter, rankClearanceClass, rowPressClass } from "./present";

const RANKS = [-3, -2, -1, 1, 2, 3, 4, 5];
const STATS: [string, string][] = [
  ["all", "全部效果"],
  ["attack", "攻击"],
  ["defense", "防御"],
  ["hp", "生命"],
  ["work", "工作速度"],
  ["move", "移动"],
  ["element", "属性伤害"],
  ["other", "饱食、理智等"],
];
const TONES: [PassiveTone, string][] = [
  ["all", "全部"],
  ["positive", "纯增益"],
  ["negative", "纯减益"],
  ["mixed", "有取舍"],
  ["unparsed", "没有数字"],
];

export function PassiveView({
  mode,
  traitId,
  desired,
  targetId,
  cake,
  onMode,
  onTrait,
  onDesired,
  onTarget,
  onCake,
  onBreed,
}: {
  mode: "list" | "detail" | "plan";
  traitId: string;
  desired: string[];
  targetId: string;
  cake: boolean;
  onMode: (mode: "list" | "detail" | "plan") => void;
  onTrait: (id: string) => void;
  onDesired: (ids: string[]) => void;
  onTarget: (id: string) => void;
  onCake: (value: boolean) => void;
  onBreed: () => void;
}) {
  const [q, setQ] = useState("");
  const [stat, setStat] = useState("all");
  const [rank, setRank] = useState<number | "all">("all");
  const [tone, setTone] = useState<PassiveTone>("all");
  const list = useMemo(() => browsePassives(palTable.passives, { q, stat, rank, tone }), [q, stat, rank, tone]);
  const trait = palTable.passiveById.get(traitId) ?? null;

  if (mode === "detail" && trait) {
    return (
      <PassiveDetail
        passive={trait}
        onBack={() => onMode("list")}
        onPlan={() => {
          onDesired(uniquePassives(desired, [trait.id]).slice(0, 4));
          onMode("plan");
        }}
        onBreed={() => {
          onDesired(uniquePassives(desired, [trait.id]).slice(0, 4));
          onBreed();
        }}
      />
    );
  }

  if (mode === "plan") {
    return (
      <PassivePlan
        desired={desired}
        targetId={targetId}
        cake={cake}
        onDesired={onDesired}
        onTarget={onTarget}
        onCake={onCake}
        onBack={() => onMode(trait ? "detail" : "list")}
        onList={() => onMode("list")}
        onBreed={onBreed}
      />
    );
  }

  const filtered = Boolean(q || stat !== "all" || rank !== "all" || tone !== "all");
  return (
    <div>
      <FilterDeck>
        <p className="text-sm leading-relaxed text-lab-ink-muted">先翻完整张表，再点开一条。没有互斥数据。一只最多 4 条。没有百分比的会标明。</p>
        <label className="mt-4 block text-[11px] tracking-[0.18em] text-lab-ink-subtle">
          搜词条
          <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="传说、工作速度、Lucky" className={`${fieldClass} mt-2`} />
        </label>
        <div className="mt-4 grid gap-4">
          <FilterGroup label="效果">
            {STATS.map(([id, label]) => (
              <Chip key={id} pressed={stat === id} onClick={() => setStat(id)}>
                {label}
              </Chip>
            ))}
          </FilterGroup>
          <FilterGroup label="阶级">
            <Chip pressed={rank === "all"} onClick={() => setRank("all")}>
              全部
            </Chip>
            {RANKS.map((item) => (
              <Chip key={item} pressed={rank === item} onClick={() => setRank(item)}>
                {item}
              </Chip>
            ))}
          </FilterGroup>
          <FilterGroup label="正负">
            {TONES.map(([id, label]) => (
              <Chip key={id} pressed={tone === id} onClick={() => setTone(id)}>
                {label}
              </Chip>
            ))}
          </FilterGroup>
        </div>
        <ResultMeter
          shown={list.length}
          total={palTable.passives.length}
          unit="条"
          onClear={
            filtered
              ? () => {
                  setQ("");
                  setStat("all");
                  setRank("all");
                  setTone("all");
                }
              : undefined
          }
        />
      </FilterDeck>
      {list.length === 0 ? (
        <div className="mt-4">
          <EmptyHint title="没有这样的词条。" body="换个效果，或点「没有数字」，看说明还在、百分比没解析出来的条目。" />
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-lab-hairline">
          <div className={`sticky top-[57px] z-10 grid grid-cols-[minmax(0,1fr)_4.5rem] gap-3 rounded-t-2xl border-b border-lab-hairline bg-lab-canvas text-[11px] tracking-[0.18em] text-lab-ink-subtle shadow-[0_2px_0_var(--lab-canvas),0_3px_0_var(--lab-hairline)] ${rankClearanceClass}`}>
            <span>词条</span>
            <span className="text-right">阶级</span>
          </div>
          <ul>
            {list.map((passive) => (
              <li key={passive.id} className="border-b border-lab-hairline last:border-b-0">
                <button
                  type="button"
                  onClick={() => {
                    onTrait(passive.id);
                    onMode("detail");
                  }}
                  className={`grid min-h-11 w-full grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-3 text-left outline-none hover:bg-lab-surface-1 focus-visible:ring-2 focus-visible:ring-lab-primary ${rankClearanceClass} ${rowPressClass}`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-medium tracking-normal text-lab-ink">
                      {passive.name}
                      {passive.unnamed ? "（没有中文名）" : ""}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-lab-ink-subtle">{passiveSummary(passive)}</span>
                  </span>
                  <span className="text-right text-sm tabular-nums text-lab-ink">{passive.rank}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function PassiveDetail({
  passive,
  onBack,
  onPlan,
  onBreed,
}: {
  passive: PassiveRecord;
  onBack: () => void;
  onPlan: () => void;
  onBreed: () => void;
}) {
  return (
    <DetailPanel>
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center text-sm text-lab-ink-muted">
        ← 返回词条列表
      </button>
      <h2 className="text-xl font-medium tracking-normal text-lab-ink">{passive.name}</h2>
      <p className="mt-2 text-sm text-lab-ink-subtle">
        {passive.nameEn} · 阶级 {passive.rank}
        {passive.unnamed ? " · 没有中文名" : ""}
      </p>
      {passive.effects.length === 0 ? (
        <p className="mt-4 text-sm leading-relaxed text-lab-ink">
          没有解析出百分比，不能拿去算攻击、防御或工作速度。{passive.note ? passive.note : "说明里也没有可核对的数字。"}
          继承规划仍然可以选它，只是构筑页不会因此改数字。
        </p>
      ) : (
        <ul className="mt-4 border-t border-lab-hairline">
          {passive.effects.map((effect, index) => (
            <li key={`${effect.stat}-${index}`} className="border-b border-lab-hairline py-3 text-sm text-lab-ink">
              {passiveSummary({ ...passive, effects: [effect] })}
            </li>
          ))}
        </ul>
      )}
      {passive.filled ? <p className="mt-3 text-sm text-lab-ink-muted">数字是从 1.0.5 的说明文字核对的，效果栏本身是空的。</p> : null}
      {passive.note && passive.effects.length > 0 ? <p className="mt-3 text-sm text-lab-ink-muted">{passive.note}</p> : null}
      <p className="mt-3 text-sm text-lab-ink-subtle">这张表没有词条互斥。相同的一条在父母两边都有，也不会更容易抽中。</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={controlClass.primary} onClick={onPlan}>
          用这条规划
        </button>
        <button type="button" className={controlClass.secondary} onClick={onBreed}>
          拿去配种
        </button>
      </div>
    </DetailPanel>
  );
}

function PassivePlan({
  desired,
  targetId,
  cake,
  onDesired,
  onTarget,
  onCake,
  onBack,
  onList,
  onBreed,
}: {
  desired: string[];
  targetId: string;
  cake: boolean;
  onDesired: (ids: string[]) => void;
  onTarget: (id: string) => void;
  onCake: (value: boolean) => void;
  onBack: () => void;
  onList: () => void;
  onBreed: () => void;
}) {
  const pool = uniquePassives(desired, []);
  const odds = inheritanceOdds(pool.length, pool.length, cake);
  const eggs = eggsPerSuccess(odds.exact);
  return (
    <div>
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center text-sm text-lab-ink-muted">
        ← 返回
      </button>
      <h2 className="text-xl font-medium tracking-normal text-lab-ink">继承规划</h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-lab-ink-subtle">
        这些词条来自列表。要再加一条，回列表点开它。概率按父母身上刚好只有这些、没有多余词条来算。
      </p>
      {pool.length === 0 ? (
        <EmptyHint title="还没有词条。" body="回列表点开一条，再选「用这条规划」。没有数字的词条也能继承，只是不算进属性。" />
      ) : (
        <ul className="mt-4 flex flex-wrap gap-2">
          {pool.map((id) => {
            const passive = palTable.passiveById.get(id);
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onDesired(pool.filter((item) => item !== id))}
                  className="inline-flex min-h-11 items-center rounded-full border border-lab-hairline px-3 text-sm text-lab-ink"
                >
                  {passive?.name ?? id}
                  <span className="ml-2 text-lab-ink-subtle">去掉</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-6 max-w-xl">
        <PalField label="要配到哪一只" pals={palTable.pals} value={targetId} onChange={onTarget} />
      </div>
      <label className="mt-4 inline-flex min-h-11 items-center gap-3 text-sm text-lab-ink">
        <input type="checkbox" checked={cake} onChange={(event) => onCake(event.target.checked)} className="size-4 accent-lab-primary" />
        用特制蛋糕
      </label>
      {pool.length > 0 ? (
        <div className="mt-4 grid gap-2 text-sm leading-relaxed text-lab-ink">
          <p>
            正好继承这 {pool.length} 条、没有随机词条：{percentLabel(odds.exact)}。
            {eggs == null ? "这个条件下是 0。" : `大约 ${trimNumber(eggs)} 颗蛋里有 1 颗。`}
          </p>
          <p>至少带上这些：{percentLabel(odds.contains)}。</p>
          {pool.some((id) => (palTable.passiveById.get(id)?.effects.length ?? 0) === 0) ? (
            <p className="text-lab-ink-muted">其中有没有百分比的词条。继承照算，构筑和工作速度不会用它改数字。</p>
          ) : null}
        </div>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={controlClass.primary} onClick={onBreed} disabled={pool.length === 0}>
          去配种看路线
        </button>
        <button type="button" className={controlClass.quiet} onClick={onList}>
          回列表再加一条
        </button>
      </div>
    </div>
  );
}

function trimNumber(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

