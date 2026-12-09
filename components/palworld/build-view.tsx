"use client";

import { controlClass } from "@/components/lab/control";
import { LEVEL_CAP, liveStats } from "@/lib/palworld/stats";
import { palLabel, palTable } from "@/lib/palworld/table";
import { WORK_JOBS } from "@/lib/palworld/work";

import { PalField, PassiveField } from "./fields";
import { EmptyHint, NumberField, PalPortrait, WorkMarks, elementLine } from "./present";

export function BuildView({
  palId,
  level,
  iv,
  souls,
  stars,
  passives,
  onPal,
  onLevel,
  onIv,
  onSouls,
  onStars,
  onPassives,
  onDex,
  onWork,
}: {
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
  onDex: (id: string) => void;
  onWork: (id: string) => void;
}) {
  const pal = palTable.byId.get(palId) ?? null;
  const stats = pal
    ? liveStats(palTable, pal, { level, iv, stars, souls, passiveIds: passives })
    : null;
  return (
    <div>
      <p className="max-w-xl text-sm leading-relaxed text-lab-ink-subtle">
        跟图鉴选的是同一只。生命、攻击、防御按公开公式：个体每点 +0.3%，浓缩每星 +5%，魂每级 +3%，词条百分比相加。不算信赖、觉醒、食物和饥饿，面板可能差 1。
      </p>
      <div className="mt-6 max-w-xl">
        <PalField label="帕鲁" pals={palTable.pals} value={palId} onChange={onPal} />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <NumberField label="等级" value={level} min={1} max={LEVEL_CAP} onChange={onLevel} />
        <NumberField label="浓缩星" value={stars} min={0} max={4} onChange={onStars} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <NumberField label="生命个体" value={iv.hp} min={0} max={100} onChange={(hp) => onIv({ ...iv, hp })} />
        <NumberField label="攻击个体" value={iv.attack} min={0} max={100} onChange={(attack) => onIv({ ...iv, attack })} />
        <NumberField label="防御个体" value={iv.defense} min={0} max={100} onChange={(defense) => onIv({ ...iv, defense })} />
        <NumberField label="生命魂" value={souls.hp} min={0} max={20} onChange={(hp) => onSouls({ ...souls, hp })} />
        <NumberField label="攻击魂" value={souls.attack} min={0} max={20} onChange={(attack) => onSouls({ ...souls, attack })} />
        <NumberField label="防御魂" value={souls.defense} min={0} max={20} onChange={(defense) => onSouls({ ...souls, defense })} />
      </div>
      <div className="mt-6 max-w-xl">
        <PassiveField label="词条" passives={palTable.passives} value={passives} onChange={onPassives} />
      </div>
      {!pal || !stats ? <EmptyHint title="还没选帕鲁。" body="先在图鉴里点一只，或在上面搜名字。没有百分比的词条不会改这四个数。" /> : null}
      {pal && stats ? (
        <div className="mt-6 grid gap-3 border-t border-lab-hairline pt-6 text-sm leading-relaxed text-lab-ink">
          <div className="flex items-start gap-3">
            <PalPortrait id={pal.id} name={pal.name} size={40} />
            <div className="min-w-0">
              <p>
                {palLabel(pal)} · {elementLine(pal)}
              </p>
              <div className="mt-1 text-lab-ink-muted">
                <WorkMarks pal={pal} />
              </div>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.lines.map((line) => (
              <div key={line.key}>
                <dt className="text-[11px] tracking-[0.18em] text-lab-primary">{line.label}</dt>
                <dd className="mt-1 text-2xl font-medium tabular-nums">{line.value.toLocaleString("zh-CN")}</dd>
              </div>
            ))}
          </dl>
          <p className="text-lab-ink-subtle">攻击词条加在攻击上。近战用另一条基础值，这些词条不加。</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={controlClass.secondary} onClick={() => onDex(pal.id)}>
              回图鉴
            </button>
            <button type="button" className={controlClass.quiet} onClick={() => onWork(pal.id)}>
              看据点速度
            </button>
          </div>
          {stats.extras.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {stats.warnings.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p className="text-lab-ink-subtle">工作适性：{WORK_JOBS.filter((job) => (pal.work[job.id] ?? 0) > 0).map((job) => `${job.label}${pal.work[job.id]}`).join("、") || "没有"}。</p>
        </div>
      ) : null}
    </div>
  );
}
