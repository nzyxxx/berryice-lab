"use client";

import { controlClass, fieldClass } from "@/components/lab/control";
import { breed, pairsFor, routeFor, type BreedResult, type BreedStep } from "@/lib/palworld/breed";
import { eggsPerSuccess, inheritanceOdds, percentLabel, uniquePassives } from "@/lib/palworld/inherit";
import { LEVEL_CAP, liveStats } from "@/lib/palworld/stats";
import { palLabel, palTable } from "@/lib/palworld/table";
import type { PalRecord } from "@/lib/palworld/types";
import { WORK_HARD, WORK_JOBS, workEfficiency, type WorkHardId } from "@/lib/palworld/work";
import { useMemo, useState, type ReactNode } from "react";

import { PalField, PassiveField } from "./fields";

const TABS = [
  { id: "breed", label: "配种" },
  { id: "passive", label: "词条" },
  { id: "build", label: "构筑" },
  { id: "work", label: "工作" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function isTab(value: string): value is TabId {
  return TABS.some((tab) => tab.id === value);
}

function amount(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? rounded.toLocaleString("zh-CN") : rounded.toFixed(1);
}

function eggText(chance: number): string {
  const eggs = eggsPerSuccess(chance);
  if (eggs == null) return "这个条件下是 0。随机词条补不进指定的那一套。";
  return `大约 ${amount(eggs)} 颗蛋里有 1 颗。`;
}

function findPal(id: string): PalRecord | null {
  return palTable.byId.get(id) ?? null;
}

export function PalworldTools({ initialTab }: { initialTab: string }) {
  const [tab, setTab] = useState<TabId>(isTab(initialTab) ? initialTab : "breed");
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [parentFilter, setParentFilter] = useState("");
  const [leftPassives, setLeftPassives] = useState<string[]>([]);
  const [rightPassives, setRightPassives] = useState<string[]>([]);
  const [desired, setDesired] = useState<string[]>([]);
  const [cake, setCake] = useState(false);
  const [routeTarget, setRouteTarget] = useState("");
  const [focusId, setFocusId] = useState("");
  const [level, setLevel] = useState(50);
  const [iv, setIv] = useState({ hp: 100, attack: 100, defense: 100 });
  const [souls, setSouls] = useState({ hp: 0, attack: 0, defense: 0 });
  const [stars, setStars] = useState(0);
  const [buildPassives, setBuildPassives] = useState<string[]>([]);
  const [workStars, setWorkStars] = useState(0);
  const [workSouls, setWorkSouls] = useState(0);
  const [hard, setHard] = useState<WorkHardId>("normal");
  const [workPassives, setWorkPassives] = useState<string[]>([]);

  function selectTab(next: TabId) {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url);
  }

  function openPal(next: TabId, id: string) {
    if (next === "build" || next === "work") setFocusId(id);
    if (next === "breed") setTargetId(id);
    if (next === "passive") setRouteTarget(id);
    selectTab(next);
  }

  return (
    <>
      <p className="text-[11px] text-lab-primary">
        <span className="tracking-normal">工具 / 幻兽帕鲁</span>
      </p>
      <h1 className="mt-3 text-display-section text-balance">帕鲁工具</h1>
      <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-lab-ink-muted">
        配种、词条、属性和工作用同一份 1.0.5 数据。缺的会写在结果里，不会当成 0。
      </p>
      <p className="mt-2 text-sm text-lab-ink-subtle">数据版本 {palTable.pals.length} 只图鉴 · Palworld 1.0.5 · 2026-12-02</p>

      <div role="tablist" aria-label="帕鲁工具" className="mt-8 flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => selectTab(item.id)}
            className={`inline-flex min-h-11 items-center rounded-full px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-lab-primary ${
              tab === item.id ? "text-lab-primary" : "text-lab-ink-subtle hover:text-lab-ink"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-8" role="tabpanel">
        {tab === "breed" ? (
          <BreedPanel
            leftId={leftId}
            rightId={rightId}
            targetId={targetId}
            parentFilter={parentFilter}
            onLeft={setLeftId}
            onRight={setRightId}
            onTarget={setTargetId}
            onFilter={setParentFilter}
            onOpen={openPal}
          />
        ) : null}
        {tab === "passive" ? (
          <PassivePanel
            leftPassives={leftPassives}
            rightPassives={rightPassives}
            desired={desired}
            cake={cake}
            routeTarget={routeTarget}
            onLeft={setLeftPassives}
            onRight={setRightPassives}
            onDesired={setDesired}
            onCake={setCake}
            onTarget={setRouteTarget}
            onOpen={openPal}
          />
        ) : null}
        {tab === "build" ? (
          <BuildPanel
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
            onOpen={openPal}
          />
        ) : null}
        {tab === "work" ? (
          <WorkPanel
            palId={focusId}
            stars={workStars}
            souls={workSouls}
            hard={hard}
            passives={workPassives}
            onPal={setFocusId}
            onStars={setWorkStars}
            onSouls={setWorkSouls}
            onHard={setHard}
            onPassives={setWorkPassives}
            onOpen={openPal}
          />
        ) : null}
      </div>
      <DataNotes />
    </>
  );
}

function BreedPanel({
  leftId,
  rightId,
  targetId,
  parentFilter,
  onLeft,
  onRight,
  onTarget,
  onFilter,
  onOpen,
}: {
  leftId: string;
  rightId: string;
  targetId: string;
  parentFilter: string;
  onLeft: (id: string) => void;
  onRight: (id: string) => void;
  onTarget: (id: string) => void;
  onFilter: (value: string) => void;
  onOpen: (tab: TabId, id: string) => void;
}) {
  const forward = leftId && rightId ? breed(palTable, leftId, rightId) : null;
  const reverse = targetId ? pairsFor(palTable, targetId) : null;
  const shown =
    reverse?.ok
      ? reverse.pairs.filter((pair) => {
          const q = parentFilter.trim().toLowerCase();
          if (!q) return pair.code !== "formula";
          return pair.parents.some((id) => {
            const pal = findPal(id);
            return pal ? `${pal.name} ${pal.nameEn} ${pal.dex}`.toLowerCase().includes(q) : false;
          });
        })
      : [];
  const formulaCount = reverse?.ok ? reverse.pairs.filter((pair) => pair.code === "formula").length : 0;

  return (
    <div className="grid gap-10">
      <section>
        <h2 className="text-xl font-medium tracking-normal text-lab-ink">正查</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-lab-ink-subtle">
          先对特殊组合，再看是不是同种。都不是时，目标阶级是父母阶级加一再除以 2，向下去整，普通池里离它最近的就是后代。平局取更高阶级。
        </p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <PalField label="亲代甲" pals={palTable.pals} value={leftId} onChange={onLeft} />
          <PalField label="亲代乙" pals={palTable.pals} value={rightId} onChange={onRight} />
        </div>
        <Result>
          {forward ? <BreedOutcome result={forward} onOpen={onOpen} /> : <p>选两只亲代。</p>}
          <p className="text-lab-ink-subtle">需要一雄一雌。性别比例写在帕鲁下面，除了会出两种结果的那一对，性别不改变后代种类。</p>
        </Result>
      </section>
      <section className="border-t border-lab-hairline pt-8">
        <h2 className="text-xl font-medium tracking-normal text-lab-ink">反查</h2>
        <div className="mt-6 max-w-xl">
          <PalField label="想要的后代" pals={palTable.pals} value={targetId} onChange={onTarget} />
        </div>
        {reverse?.ok ? (
          <>
            <label className="mt-6 block max-w-xl text-[11px] tracking-[0.18em] text-lab-primary">
              其中一只亲代
              <input
                value={parentFilter}
                onChange={(event) => onFilter(event.target.value)}
                placeholder="留空只看特殊组合和同种"
                className={`${fieldClass} mt-2`}
              />
            </label>
            <p className="mt-4 text-sm text-lab-ink-muted">
              普通组合 {formulaCount.toLocaleString("zh-CN")} 对。{parentFilter.trim() ? `筛出 ${shown.length} 对。` : "填一只亲代后再列普通组合。"}
            </p>
            <ul className="mt-2 border-t border-lab-hairline">
              {shown.slice(0, 12).map((pair) => (
                <li key={`${pair.code}-${pair.parents.join("-")}`} className="border-b border-lab-hairline py-3 text-sm text-lab-ink">
                  <span className="text-lab-ink-subtle">{pair.code === "special" ? "特殊" : pair.code === "same" ? "同种" : "普通"}</span>
                  <span className="mx-2">{pair.parents.map((id) => palName(id)).join(" × ")}</span>
                </li>
              ))}
            </ul>
            {shown.length === 0 ? <p className="mt-4 text-sm text-lab-ink-muted">没有对上的组合。</p> : null}
          </>
        ) : (
          <Result>{reverse ? reverse.message : "选一只后代。"}</Result>
        )}
      </section>
    </div>
  );
}

function BreedOutcome({ result, onOpen }: { result: BreedResult; onOpen: (tab: TabId, id: string) => void }) {
  if (!result.ok) return <p>{result.message}</p>;
  return (
    <>
      <p>{result.message}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {result.children.map((child) => {
          const pal = findPal(child.id);
          if (!pal) return <li key={child.id}>后代 {child.id} 不在图鉴里。</li>;
          return (
            <li key={child.id} className="flex flex-wrap gap-2">
              <button type="button" onClick={() => onOpen("build", pal.id)} className={controlClass.secondary}>
                去构筑 {palLabel(pal)}
              </button>
              <button type="button" onClick={() => onOpen("work", pal.id)} className={controlClass.quiet}>
                看工作
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function PassivePanel(props: {
  leftPassives: string[];
  rightPassives: string[];
  desired: string[];
  cake: boolean;
  routeTarget: string;
  onLeft: (ids: string[]) => void;
  onRight: (ids: string[]) => void;
  onDesired: (ids: string[]) => void;
  onCake: (value: boolean) => void;
  onTarget: (id: string) => void;
  onOpen: (tab: TabId, id: string) => void;
}) {
  const pool = uniquePassives(props.leftPassives, props.rightPassives);
  const wanted = props.desired.filter((id) => pool.includes(id));
  const missing = props.desired.filter((id) => !pool.includes(id));
  const odds = inheritanceOdds(pool.length, wanted.length, props.cake);
  const routeKey = `${props.routeTarget}:${wanted.join("|")}`;
  const routes = useMemo(() => {
    const [target, list] = routeKey.split(":");
    const ids = list ? list.split("|").filter(Boolean) : [];
    if (!target || ids.length === 0) return [];
    return ids.map((id) => ({ id, route: routeFor(palTable, target, id) }));
  }, [routeKey]);

  return (
    <div>
      <p className="max-w-xl text-sm leading-relaxed text-lab-ink-subtle">
        父母的词条先合并、相同的只留一条。再抽继承几条，权重是 40%、30%、20%、10%，对应 1 到 4 条。没抽满 4 条时，还有 40% 不追加随机词条。特制蛋糕改成尽量拿满 4 条亲代词条。
      </p>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <PassiveField label="亲代甲" passives={palTable.passives} value={props.leftPassives} onChange={props.onLeft} />
        <PassiveField label="亲代乙" passives={palTable.passives} value={props.rightPassives} onChange={props.onRight} />
      </div>
      <div className="mt-6 max-w-xl">
        <PassiveField label="想留下的" passives={palTable.passives} value={props.desired} onChange={props.onDesired} />
      </div>
      <label className="mt-4 inline-flex min-h-11 items-center gap-3 text-sm text-lab-ink">
        <input type="checkbox" checked={props.cake} onChange={(event) => props.onCake(event.target.checked)} className="size-4 accent-lab-primary" />
        用特制蛋糕
      </label>
      <Result>
        {pool.length === 0 ? <p>先给亲代加词条。父母都没有时，孩子不会从亲代继承，只有约 40% 连随机词条也没有。</p> : null}
        {pool.length > 0 ? (
          <p>
            亲代池 {pool.length} 条：{pool.map((id) => palTable.passiveById.get(id)?.name ?? id).join("、")}。
            同一条两边都有，也不会更容易抽中。
          </p>
        ) : null}
        {missing.length > 0 ? <p>这几条不在父母身上，继承不到：{missing.map((id) => palTable.passiveById.get(id)?.name ?? id).join("、")}。</p> : null}
        {wanted.length > 0 ? (
          <>
            <p>
              正好是这 {wanted.length} 条、没有多带、也没有随机词条：{percentLabel(odds.exact)}。{eggText(odds.exact)}
            </p>
            <p>至少带上这些、允许多余词条：{percentLabel(odds.contains)}。</p>
          </>
        ) : null}
        {pool.length > 0 ? (
          <p className="tabular-nums text-lab-ink-subtle">
            亲代词条条数：
            {odds.parentCounts.map((chance, count) => ` ${count} 条 ${percentLabel(chance)}`).join("，")}
          </p>
        ) : null}
        {props.cake && pool.length < 4 ? <p>蛋糕会把空位拿去补随机词条，所以凑不齐 4 条亲代词条时，不会得到「只有亲代这些」。</p> : null}
      </Result>
      <section className="mt-10 border-t border-lab-hairline pt-8">
        <h2 className="text-xl font-medium tracking-normal text-lab-ink">配进哪一只</h2>
        <div className="mt-6 max-w-xl">
          <PalField label="目标帕鲁" pals={palTable.pals} value={props.routeTarget} onChange={props.onTarget} />
        </div>
        {routes.map((item) => (
          <div key={item.id} className="mt-6 border-t border-lab-hairline pt-4">
            <p className="text-sm text-lab-ink">{palTable.passiveById.get(item.id)?.name ?? item.id}</p>
            <p className="mt-2 text-sm leading-relaxed text-lab-ink-muted">{item.route.message}</p>
            <RouteSteps steps={item.route.steps} onOpen={props.onOpen} />
          </div>
        ))}
        {props.routeTarget && wanted.length === 0 ? <p className="mt-4 text-sm text-lab-ink-subtle">先在上面选定要留下的词条。</p> : null}
      </section>
    </div>
  );
}

function RouteSteps({ steps, onOpen }: { steps: BreedStep[]; onOpen: (tab: TabId, id: string) => void }) {
  if (steps.length === 0) return null;
  return (
    <ol className="mt-3 grid gap-3">
      {steps.map((step, index) => (
        <li key={`${step.childId}-${index}`} className="text-sm text-lab-ink">
          <span className="tabular-nums text-lab-ink-subtle">{index + 1}. </span>
          {step.parents.map((id) => palName(id)).join(" × ")} → {palName(step.childId)}
          <button type="button" onClick={() => onOpen("breed", step.childId)} className={`${controlClass.quiet} ml-2`}>
            去配种页
          </button>
        </li>
      ))}
    </ol>
  );
}

function BuildPanel(props: {
  palId: string;
  level: number;
  iv: { hp: number; attack: number; defense: number };
  souls: { hp: number; attack: number; defense: number };
  stars: number;
  passives: string[];
  onPal: (id: string) => void;
  onLevel: (value: number) => void;
  onIv: (value: { hp: number; attack: number; defense: number }) => void;
  onSouls: (value: { hp: number; attack: number; defense: number }) => void;
  onStars: (value: number) => void;
  onPassives: (ids: string[]) => void;
  onOpen: (tab: TabId, id: string) => void;
}) {
  const pal = findPal(props.palId);
  const stats = pal
    ? liveStats(palTable, pal, {
        level: props.level,
        iv: props.iv,
        stars: props.stars,
        souls: props.souls,
        passiveIds: props.passives,
      })
    : null;
  const works = pal ? WORK_JOBS.filter((job) => (pal.work[job.id] ?? 0) > 0) : [];

  return (
    <div>
      <p className="max-w-xl text-sm leading-relaxed text-lab-ink-subtle">
        生命、攻击、防御按公开的整段公式：个体 0–100 每点 +0.3%，浓缩每星 +5%，帕鲁魂每级 +3%，词条百分比相加。不算信赖、觉醒、食物和饥饿。游戏用 32 位小数，这里的整数可能和面板差 1。
      </p>
      <div className="mt-6 max-w-xl">
        <PalField label="帕鲁" pals={palTable.pals} value={props.palId} onChange={props.onPal} />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <NumberField label="等级" value={props.level} min={1} max={LEVEL_CAP} onChange={props.onLevel} />
        <NumberField label="浓缩星" value={props.stars} min={0} max={4} onChange={props.onStars} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <NumberField label="生命个体" value={props.iv.hp} min={0} max={100} onChange={(hp) => props.onIv({ ...props.iv, hp })} />
        <NumberField label="攻击个体" value={props.iv.attack} min={0} max={100} onChange={(attack) => props.onIv({ ...props.iv, attack })} />
        <NumberField label="防御个体" value={props.iv.defense} min={0} max={100} onChange={(defense) => props.onIv({ ...props.iv, defense })} />
        <NumberField label="生命魂" value={props.souls.hp} min={0} max={20} onChange={(hp) => props.onSouls({ ...props.souls, hp })} />
        <NumberField label="攻击魂" value={props.souls.attack} min={0} max={20} onChange={(attack) => props.onSouls({ ...props.souls, attack })} />
        <NumberField label="防御魂" value={props.souls.defense} min={0} max={20} onChange={(defense) => props.onSouls({ ...props.souls, defense })} />
      </div>
      <div className="mt-6 max-w-xl">
        <PassiveField label="词条" passives={palTable.passives} value={props.passives} onChange={props.onPassives} />
      </div>
      <Result>
        {!pal || !stats ? <p>选一只帕鲁。</p> : null}
        {pal && stats ? (
          <>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
              {stats.lines.map((line) => (
                <div key={line.key}>
                  <dt className="text-[11px] tracking-[0.18em] text-lab-primary">{line.label}</dt>
                  <dd className="mt-1 text-2xl font-medium tabular-nums text-lab-ink">{line.value.toLocaleString("zh-CN")}</dd>
                </div>
              ))}
            </dl>
            <p className="text-lab-ink-subtle">攻击词条加在攻击上。近战用近战基础值，这些词条不加。</p>
            {works.length > 0 ? (
              <div>
                工作适性：{works.map((job) => `${job.label} ${pal.work[job.id]}`).join("、")}。
                <button type="button" onClick={() => props.onOpen("work", pal.id)} className={`${controlClass.quiet} ml-1`}>
                  去算速度
                </button>
              </div>
            ) : (
              <p>这张表里没有工作适性。</p>
            )}
            {pal.innate.length > 0 ? <p>天生词条：{pal.innate.map((id) => palTable.passiveById.get(id)?.name ?? id).join("、")}。</p> : null}
            {stats.extras.map((line) => (
              <p key={line}>{line}</p>
            ))}
            {stats.warnings.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </>
        ) : null}
      </Result>
    </div>
  );
}

function WorkPanel(props: {
  palId: string;
  stars: number;
  souls: number;
  hard: WorkHardId;
  passives: string[];
  onPal: (id: string) => void;
  onStars: (value: number) => void;
  onSouls: (value: number) => void;
  onHard: (value: WorkHardId) => void;
  onPassives: (ids: string[]) => void;
  onOpen: (tab: TabId, id: string) => void;
}) {
  const pal = findPal(props.palId);
  const result = pal
    ? workEfficiency(palTable, pal, {
        stars: props.stars,
        souls: props.souls,
        hard: props.hard,
        passiveIds: props.passives,
      })
    : null;

  return (
    <div>
      <p className="max-w-xl text-sm leading-relaxed text-lab-ink-subtle">
        面板上的工作速度按基础 70 乘词条和强化。作业速度再用适性等级去查游戏表，只在同一种工作里比较。个体值不加工作速度。速度表来自 2026-09-25 的设定，和 1.0.5 的帕鲁名单不是同一次提取。
      </p>
      <div className="mt-6 max-w-xl">
        <PalField label="帕鲁" pals={palTable.pals} value={props.palId} onChange={props.onPal} />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <NumberField label="浓缩星" value={props.stars} min={0} max={4} onChange={props.onStars} />
        <NumberField label="工作速度强化" value={props.souls} min={0} max={20} onChange={props.onSouls} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="据点工作强度">
        {WORK_HARD.map((mode) => (
          <button
            key={mode.id}
            type="button"
            aria-pressed={props.hard === mode.id}
            onClick={() => props.onHard(mode.id)}
            className={`inline-flex min-h-11 items-center rounded-full px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-lab-primary ${
              props.hard === mode.id ? "text-lab-primary" : "text-lab-ink-subtle hover:text-lab-ink"
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>
      <div className="mt-6 max-w-xl">
        <PassiveField label="词条" passives={palTable.passives} value={props.passives} onChange={props.onPassives} />
      </div>
      <Result>
        {!result ? <p>选一只帕鲁。</p> : null}
        {pal && result ? (
          <>
            <div>
              工作速度 {amount(result.shownSpeed)}。据点强度只乘下面的作业速度，不改上面这个数。
              <button type="button" onClick={() => props.onOpen("build", pal.id)} className={`${controlClass.quiet} ml-1`}>
                去看属性
              </button>
            </div>
            <ul className="border-t border-lab-hairline">
              {result.rows.map((row) => (
                <li key={row.id} className="flex min-h-11 items-center justify-between gap-3 border-b border-lab-hairline text-sm">
                  <span className="text-lab-ink">{row.label}</span>
                  {row.available && row.power != null ? (
                    <span className="tabular-nums text-lab-ink-muted">
                      适性 {row.baseRank}
                      {props.stars > 0 ? `→${row.rank}` : ""} · {amount(row.power)}
                      {row.capped ? " · 按 10 级" : ""}
                    </span>
                  ) : (
                    <span className="text-lab-ink-subtle">没有这项适性</span>
                  )}
                </li>
              ))}
            </ul>
            {result.warnings.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </>
        ) : null}
      </Result>
    </div>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="text-[11px] tracking-[0.18em] text-lab-primary">
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(event.target.value === "" ? min : Number(event.target.value))}
        className={`${fieldClass} mt-2 tabular-nums`}
      />
    </label>
  );
}

function Result({ children }: { children: ReactNode }) {
  return <div className="mt-6 grid gap-3 border-t border-lab-hairline pt-6 text-sm leading-relaxed text-lab-ink">{children}</div>;
}

function palName(id: string): string {
  const pal = findPal(id);
  if (!pal) return `${id}（不在图鉴里）`;
  return pal.unnamed ? pal.nameEn : pal.name;
}

function DataNotes() {
  return (
    <details className="mt-12 border-t border-lab-hairline pt-6 text-sm leading-relaxed text-lab-ink-subtle">
      <summary className="inline-flex min-h-11 cursor-pointer items-center text-lab-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-lab-primary">
        数据从哪来，缺了什么
      </summary>
      <div className="mt-3 grid max-w-xl gap-3">
        <p>
          帕鲁、特殊组合和词条效果来自 PalSphere 对 Palworld 1.0.5 客户端表的整理，提取于 2026-12-02。个人站点按他们的非商用署名使用。中文帕鲁名按内部 id 对照 KeaPin
          的计算器，词条中文名按游戏简体字符串。作业速度表来自 GGarnize 对 BP_PalGameSetting 的提取，Steam 构建 25247047，2026-09-25。
        </p>
        <p>普通配种池不含特殊组合的后代。同种相配仍是这只。空涡龙这种有一条「自己配自己」的组合，结果还是它自己。</p>
        <p>双亲不在图鉴里的特殊组合没收，主要是联动怪物和未命名行。Astralym 没有中文名。一部分词条的效果栏是空的，只在说明文字里写了数字时才计入，并在结果里标明。</p>
        <p>神树苗床的生命加成在原文里是省略号，不改生命。吸血鬼没有百分比。有一对双亲会出两种后代，表里没有性别条件，两种都列出来。变异、信赖、觉醒和浮点舍入都没算。天生词条只列了数据里写明的 17 只。</p>
        <p>幻兽帕鲁 © Pocketpair。</p>
      </div>
    </details>
  );
}
