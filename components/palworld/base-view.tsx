"use client";

import { controlClass } from "@/components/lab/control";
import { coverCrew, jobCandidates, suggestCrew } from "@/lib/palworld/crew";
import { palTable } from "@/lib/palworld/table";
import { WORK_HARD, WORK_ICON, WORK_JOBS, workEfficiency, type WorkHardId, type WorkJobId } from "@/lib/palworld/work";
import { useMemo, useState } from "react";

import { PalField } from "./fields";
import { EmptyHint, NumberField, PalInline, WorkMarks } from "./present";

export function BaseView({
  focusId,
  onFocus,
}: {
  focusId: string;
  onFocus: (id: string) => void;
}) {
  const [jobs, setJobs] = useState<WorkJobId[]>(["kindling", "watering", "handcraft", "transport"]);
  const [minRank, setMinRank] = useState(1);
  const [stars, setStars] = useState(0);
  const [souls, setSouls] = useState(0);
  const [hard, setHard] = useState<WorkHardId>("normal");
  const [crew, setCrew] = useState<string[]>([]);
  const options = useMemo(() => ({ stars, souls, hard, passiveIds: [] as string[] }), [stars, souls, hard]);
  const requested = jobs.map((job) => ({ job, minRank }));
  const coverage = coverCrew(palTable, crew, requested, options);
  const focus = palTable.byId.get(focusId) ?? null;
  const focusWork = focus ? workEfficiency(palTable, focus, options) : null;

  function toggle(job: WorkJobId) {
    setJobs((current) => (current.includes(job) ? current.filter((item) => item !== job) : [...current, job]));
  }

  function fill() {
    const result = suggestCrew(palTable, requested, options, 12);
    setCrew(result.slots.map((slot) => slot.palId));
  }

  return (
    <div>
      <p className="max-w-xl text-sm leading-relaxed text-lab-ink-subtle">
        先勾要覆盖的工作，再排一班。每人只占一个名额。速度按基础 70 和适性表，个体值不加。浓缩每星给全部适性 +1，这是 1.0 的公开规则。
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {WORK_JOBS.map((job) => (
          <button
            key={job.id}
            type="button"
            aria-pressed={jobs.includes(job.id)}
            onClick={() => toggle(job.id)}
            className={`inline-flex min-h-11 items-center rounded-full px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-lab-primary ${jobs.includes(job.id) ? "text-lab-primary" : "text-lab-ink-subtle"}`}
          >
            {job.label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <NumberField label="至少适性" value={minRank} min={1} max={4} onChange={setMinRank} />
        <NumberField label="浓缩星" value={stars} min={0} max={4} onChange={setStars} />
        <NumberField label="工作速度强化" value={souls} min={0} max={20} onChange={setSouls} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {WORK_HARD.map((mode) => (
          <button
            key={mode.id}
            type="button"
            aria-pressed={hard === mode.id}
            onClick={() => setHard(mode.id)}
            className={`inline-flex min-h-11 items-center rounded-full px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-lab-primary ${hard === mode.id ? "text-lab-primary" : "text-lab-ink-subtle"}`}
          >
            {mode.label}
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={controlClass.primary} onClick={fill} disabled={jobs.length === 0}>
          排出一班
        </button>
        <button type="button" className={controlClass.quiet} onClick={() => setCrew([])}>
          清空班子
        </button>
      </div>
      {jobs.length === 0 ? <EmptyHint title="还没选工作。" body="生火、浇水、手工和搬运是据点最常先补的四项。点上面的名字再排班。" /> : null}
      <section className="mt-8">
        <h2 className="text-[11px] tracking-[0.18em] text-lab-primary">这一班 · {crew.length} 只</h2>
        {crew.length === 0 ? <p className="mt-2 text-sm text-lab-ink-subtle">还没有人。排出一班，或从下面的候选人里加。</p> : null}
        <ul className="mt-2 border-t border-lab-hairline">
          {crew.map((id) => {
            const pal = palTable.byId.get(id);
            return (
              <li key={id} className="flex min-h-11 items-center justify-between gap-3 border-b border-lab-hairline text-sm">
                <button type="button" className="flex min-w-0 items-center gap-2 text-left text-lab-ink" onClick={() => onFocus(id)}>
                  <PalInline id={id} />
                  {pal ? <WorkMarks pal={pal} /> : null}
                </button>
                <button type="button" className="min-h-11 text-lab-ink-subtle" onClick={() => setCrew((current) => current.filter((item) => item !== id))}>
                  移出
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="mt-8 grid gap-6">
        {jobs.map((job) => {
          const meta = WORK_JOBS.find((item) => item.id === job);
          const covered = coverage.find((item) => item.job === job);
          const picks = jobCandidates(palTable, job, options, minRank).slice(0, 4);
          return (
            <div key={job} className="border-t border-lab-hairline pt-4">
              <h3 className="text-sm font-medium text-lab-ink">
                {meta?.label} · {covered?.ok ? "班子里有人够级" : "还缺"}
              </h3>
              <p className="mt-1 text-xs text-lab-ink-subtle">
                {covered?.members.length
                  ? `在班：${covered.members.map((member) => `${nameOf(member.palId)} ${member.rank} 级`).join("、")}`
                  : "班子里还没人会这个。"}
              </p>
              <ul className="mt-2">
                {picks.map((pick) => (
                  <li key={pick.palId} className="flex min-h-11 items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2 text-lab-ink">
                      <PalInline id={pick.palId} />
                      <span className="text-lab-ink-subtle">适性 {pick.rank} · {trim(pick.power)}</span>
                    </span>
                    <button
                      type="button"
                      className={controlClass.quiet}
                      onClick={() => setCrew((current) => (current.includes(pick.palId) || current.length >= 15 ? current : [...current, pick.palId]))}
                    >
                      {crew.includes(pick.palId) ? "已在班" : "加入"}
                    </button>
                  </li>
                ))}
                {picks.length === 0 ? <li className="text-sm text-lab-ink-subtle">没有达到 {minRank} 级的帕鲁。</li> : null}
              </ul>
            </div>
          );
        })}
      </section>
      <section className="mt-8 border-t border-lab-hairline pt-6">
        <h2 className="text-[11px] tracking-[0.18em] text-lab-primary">当前这只的速度</h2>
        <div className="mt-4 max-w-xl">
          <PalField label="从图鉴带过来" pals={palTable.pals} value={focusId} onChange={onFocus} />
        </div>
        {focus && focusWork ? (
          <ul className="mt-3 border-t border-lab-hairline">
            {focusWork.rows
              .filter((row) => row.available)
              .map((row) => (
                <li key={row.id} className="flex min-h-11 items-center justify-between border-b border-lab-hairline text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <img src={WORK_ICON[row.id]} alt="" width={16} height={16} className="size-4" />
                    {row.label}
                  </span>
                  <span className="tabular-nums text-lab-ink-muted">
                    适性 {row.rank} · {row.power == null ? "—" : trim(row.power)}
                  </span>
                </li>
              ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-lab-ink-subtle">选一只，看它在当前星级和强度下各项作业速度。</p>
        )}
        {focusWork?.warnings.slice(0, 2).map((line) => (
          <p key={line} className="mt-2 text-sm text-lab-ink-muted">
            {line}
          </p>
        ))}
      </section>
    </div>
  );
}

function nameOf(id: string): string {
  return palTable.byId.get(id)?.name ?? id;
}

function trim(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
