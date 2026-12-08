"use client";

import { controlClass, fieldClass } from "@/components/lab/control";
import { browsePals } from "@/lib/palworld/search";
import { combatStat } from "@/lib/palworld/stats";
import { elementLabel, palLabel, palTable } from "@/lib/palworld/table";
import { sizeLabel, travelLabel } from "@/lib/palworld/text";
import { WORK_JOBS } from "@/lib/palworld/work";
import type { PalRecord } from "@/lib/palworld/types";
import { useMemo, useState } from "react";

import { EmptyHint, elementLine, workBrief } from "./present";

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

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className={selected ? "max-lg:hidden" : ""}>
        <label className="text-[11px] tracking-[0.18em] text-lab-primary">
          在图鉴里找
          <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="中文、英文或编号" className={`${fieldClass} mt-2`} />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          <FilterSelect label="属性" value={element} onChange={setElement} options={[["", "全部属性"], ...ELEMENTS.map((id) => [id, elementLabel(id)] as [string, string])]} />
          <FilterSelect label="工作" value={job} onChange={setJob} options={[["", "全部工作"], ...WORK_JOBS.map((item) => [item.id, item.label] as [string, string])]} />
          <FilterSelect label="至少" value={String(minRank)} onChange={(value) => setMinRank(Number(value))} options={["1", "2", "3", "4"].map((rank) => [rank, `${rank} 级`])} />
          <FilterSelect
            label="配种"
            value={pool}
            onChange={(value) => setPool(value as "any" | "pool" | "special")}
            options={[
              ["any", "都能看"],
              ["pool", "普通池"],
              ["special", "只能特殊或同种"],
            ]}
          />
          <button
            type="button"
            aria-pressed={nocturnal}
            onClick={() => setNocturnal((value) => !value)}
            className={`inline-flex min-h-11 items-center rounded-full px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-lab-primary ${nocturnal ? "text-lab-primary" : "text-lab-ink-subtle"}`}
          >
            只看夜行
          </button>
        </div>
        <p className="mt-4 text-sm text-lab-ink-subtle">
          {list.length} / {palTable.pals.length} 只
          {filtersOn ? (
            <button
              type="button"
              className="ml-3 inline-flex min-h-11 items-center text-lab-ink-muted underline-offset-2 hover:underline"
              onClick={() => {
                setQ("");
                setElement("");
                setJob("");
                setMinRank(1);
                setNocturnal(false);
                setPool("any");
              }}
            >
              清空筛选
            </button>
          ) : null}
        </p>
        {list.length === 0 ? (
          <EmptyHint title="没有同时满足的帕鲁。" body="去掉一个属性，或把工作适性降到 1 级。编号可以只打 12 这种数字。" />
        ) : (
          <ul className="mt-2 max-h-[70vh] overflow-y-auto border-t border-lab-hairline">
            {list.map((pal) => (
              <li key={pal.id} className="border-b border-lab-hairline">
                <button
                  type="button"
                  onClick={() => onFocus(pal.id)}
                  className="flex min-h-11 w-full items-start justify-between gap-3 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-lab-primary"
                >
                  <span>
                    <span className="block text-sm text-lab-ink">{palLabel(pal)}</span>
                    <span className="mt-1 block text-xs text-lab-ink-subtle">
                      {elementLine(pal)} · {workBrief(pal)}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums text-xs text-lab-ink-subtle">{pal.pool ? `阶级 ${pal.rank}` : "特殊"}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className={!selected ? "hidden lg:block" : ""}>
        {selected ? (
          <DexDetail
            pal={selected}
            onBack={() => onFocus("")}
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
    <article>
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center text-sm text-lab-ink-muted lg:hidden">
        ← 返回列表
      </button>
      <h2 className="text-xl font-medium tracking-normal text-lab-ink">{palLabel(pal)}</h2>
      <p className="mt-2 text-sm text-lab-ink-subtle">
        {pal.unnamed ? "没有对照到中文名。" : pal.nameEn} · {elementLine(pal)} · {sizeLabel(pal.size)} · 稀有度 {pal.rarity}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <Stat label="阶级" value={String(pal.rank)} />
        <Stat label="配种" value={pal.pool ? "普通池能出" : "只能特殊或同种"} />
        <Stat label="雄性" value={`${pal.male}%`} />
        <Stat label="夜行" value={pal.nocturnal ? "是" : "否"} />
        <Stat label="骑乘" value={travelLabel(pal.travel)} />
        <Stat label="鞍具" value={pal.saddle ? "有" : "没有"} />
        <Stat label="食量" value={String(pal.food)} />
        <Stat label="饱食上限" value={String(pal.stomach)} />
      </dl>
      <h3 className="mt-6 text-[11px] tracking-[0.18em] text-lab-primary">种族值 · 50 级满个体、无词条</h3>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <Stat label="生命" value={`${pal.hp} → ${perfect.hp.toLocaleString("zh-CN")}`} />
        <Stat label="攻击" value={`${pal.shot} → ${perfect.attack.toLocaleString("zh-CN")}`} />
        <Stat label="近战" value={`${pal.melee} → ${perfect.melee.toLocaleString("zh-CN")}`} />
        <Stat label="防御" value={`${pal.defense} → ${perfect.defense.toLocaleString("zh-CN")}`} />
      </dl>
      <h3 className="mt-6 text-[11px] tracking-[0.18em] text-lab-primary">工作适性</h3>
      {works.length === 0 ? (
        <p className="mt-2 text-sm text-lab-ink-subtle">这张表里没有工作适性。</p>
      ) : (
        <ul className="mt-2 flex flex-wrap gap-2">
          {works.map((job) => (
            <li key={job.id} className="rounded-full border border-lab-hairline px-3 py-2 text-sm text-lab-ink">
              {job.label} {pal.work[job.id]}
            </li>
          ))}
        </ul>
      )}
      <h3 className="mt-6 text-[11px] tracking-[0.18em] text-lab-primary">天生词条</h3>
      <p className="mt-2 text-sm leading-relaxed text-lab-ink-muted">
        {pal.innate.length > 0
          ? pal.innate.map((id) => palTable.passiveById.get(id)?.name ?? id).join("、")
          : "这只没有写明天生词条。没写不等于游戏里一定没有。"}
      </p>
      <h3 className="mt-6 text-[11px] tracking-[0.18em] text-lab-primary">伙伴技能</h3>
      <p className="mt-2 text-sm leading-relaxed text-lab-ink-muted">
        {pal.partnerTitle || "没有标题"}。{pal.partnerText || "没有说明。"} 技能名和说明是英文客户端原文，这版没有中文对照，不另译。
      </p>
      <h3 className="mt-6 text-[11px] tracking-[0.18em] text-lab-primary">主动技能</h3>
      {pal.skills.length === 0 ? (
        <p className="mt-2 text-sm text-lab-ink-subtle">没有主动技能记录。</p>
      ) : (
        <ul className="mt-2 border-t border-lab-hairline">
          {pal.skills.map((skill) => (
            <li key={`${skill.level}-${skill.name}`} className="flex min-h-11 items-center justify-between gap-3 border-b border-lab-hairline text-sm">
              <span className="text-lab-ink">
                Lv.{skill.level} {skill.name}
              </span>
              <span className="text-lab-ink-subtle">
                {elementLabel(skill.element)} · 威力 {skill.power}
              </span>
            </li>
          ))}
        </ul>
      )}
      <h3 className="mt-6 text-[11px] tracking-[0.18em] text-lab-primary">掉落</h3>
      <p className="mt-2 text-sm leading-relaxed text-lab-ink-muted">
        这版物种表没有掉落物，物品表也没有挂到帕鲁身上。伙伴技能说明里偶尔提到掉什么，那不是掉落表，这里不另列。
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={controlClass.secondary} onClick={() => onCompare(pal.id)}>
          加入对比
        </button>
        <button type="button" className={controlClass.secondary} onClick={() => onBreed(pal.id)}>
          当作配种目标
        </button>
        <button type="button" className={controlClass.quiet} onClick={() => onBuild(pal.id)}>
          去构筑
        </button>
        <button type="button" className={controlClass.quiet} onClick={() => onBase(pal.id)}>
          放进据点
        </button>
      </div>
    </article>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] tracking-[0.18em] text-lab-primary">{label}</dt>
      <dd className="mt-1 text-lab-ink">{value}</dd>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly (readonly [string, string])[];
}) {
  return (
    <label className="text-[11px] text-lab-primary">
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 rounded-full border border-lab-hairline bg-transparent px-3 text-sm text-lab-ink outline-none focus-visible:ring-2 focus-visible:ring-lab-primary"
      >
        {options.map(([id, text]) => (
          <option key={id || "all"} value={id}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
