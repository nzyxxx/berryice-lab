"use client";

import { dropIconSrc, palDrops, partnerCopy } from "@/lib/palworld/content";
import { combatStat } from "@/lib/palworld/stats";
import { palLabel, palTable } from "@/lib/palworld/table";
import { sizeLabel, travelLabel } from "@/lib/palworld/text";
import { WORK_JOBS } from "@/lib/palworld/work";
import type { PalRecord } from "@/lib/palworld/types";
import type { ReactNode } from "react";

import { EmptyHint, PalPortrait, elementLine } from "./present";

export function CompareView({ ids, onRemove }: { ids: string[]; onRemove: (id: string) => void }) {
  const pals = ids.map((id) => palTable.byId.get(id)).filter((pal): pal is PalRecord => Boolean(pal));
  if (pals.length < 2) {
    return (
      <EmptyHint
        title={pals.length === 0 ? "还没有放进对比的帕鲁。" : "再加一只才能比。"}
        body="到图鉴里点「加入对比」。最多三只，比的是种族和 50 级满个体，不是某一只的词条。"
      />
    );
  }
  const rows = compareRows(pals);
  return (
    <div>
        <p className="max-w-xl text-sm leading-relaxed text-lab-ink-subtle">
        同一种数字里更有用的一格用强调色。阶级越低越稀有，食量越低越省，所以这两行标的是更小的数。
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[36rem] border-t border-lab-hairline text-left text-sm">
          <thead>
            <tr className="border-b border-lab-hairline">
              <th className="sticky left-0 bg-lab-canvas py-3 pr-3 font-normal text-lab-ink-subtle">项目</th>
              {pals.map((pal) => (
                <th key={pal.id} className="min-w-36 py-3 pr-3 font-medium text-lab-ink">
                  <span className="flex items-center gap-2">
                    <PalPortrait id={pal.id} name={pal.name} size={40} />
                    <span>{palLabel(pal)}</span>
                  </span>
                  <button type="button" onClick={() => onRemove(pal.id)} className="mt-1 block min-h-11 text-xs font-normal text-lab-ink-subtle">
                    移出
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-lab-hairline">
                <th className="sticky left-0 bg-lab-canvas py-3 pr-3 font-normal text-lab-ink-subtle">{row.label}</th>
                {row.cells.map((cell, index) => (
                  <td key={pals[index]?.id ?? index} className={`py-3 pr-3 ${cell.best ? "text-lab-primary" : row.label === "掉落" ? "text-lab-ink-subtle" : "text-lab-ink"}`}>
                    {cell.text}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DropNames({ id }: { id: string }) {
  const items = palDrops(id).normal;
  if (items.length === 0) return <span className="text-lab-ink-subtle">没有普通掉落</span>;
  return (
    <span className="flex flex-wrap gap-x-2 gap-y-1">
      {items.map((item) => (
        <span key={`${item.item}-${item.icon}`} className="inline-flex items-center gap-1">
          <img src={dropIconSrc(item.icon)} alt="" width={16} height={16} className="size-4 shrink-0" />
          {item.item}
        </span>
      ))}
    </span>
  );
}

function compareRows(pals: PalRecord[]): { label: string; cells: { text: ReactNode; best: boolean }[] }[] {
  const line = (label: string, read: (pal: PalRecord) => ReactNode, score?: (pal: PalRecord) => number | null) => {
    const scores = score ? pals.map(score) : [];
    const max = scores.reduce<number | null>((best, value) => (value == null ? best : best == null || value > best ? value : best), null);
    const winners = score ? scores.filter((value) => value != null && value === max).length : 0;
    return {
      label,
      cells: pals.map((pal, index) => ({
        text: read(pal),
        best: Boolean(score && winners === 1 && scores[index] != null && scores[index] === max),
      })),
    };
  };
  const at50 = (pal: PalRecord, kind: "hp" | "attack" | "defense", base: number) =>
    combatStat(kind, base, 50, 100, 0, 0, 0);
  return [
    line("属性", elementLine),
    line("阶级", (pal) => String(pal.rank), (pal) => -pal.rank),
    line("普通池", (pal) => (pal.pool ? "能出" : "不能")),
    line("体型", (pal) => sizeLabel(pal.size)),
    line("夜行", (pal) => (pal.nocturnal ? "是" : "否")),
    line("骑乘", (pal) => travelLabel(pal.travel)),
    line("食量", (pal) => String(pal.food), (pal) => -pal.food),
    line("生命种族", (pal) => String(pal.hp), (pal) => pal.hp),
    line("生命 50 级", (pal) => at50(pal, "hp", pal.hp).toLocaleString("zh-CN"), (pal) => at50(pal, "hp", pal.hp)),
    line("攻击种族", (pal) => String(pal.shot), (pal) => pal.shot),
    line("攻击 50 级", (pal) => at50(pal, "attack", pal.shot).toLocaleString("zh-CN"), (pal) => at50(pal, "attack", pal.shot)),
    line("近战 50 级", (pal) => at50(pal, "attack", pal.melee).toLocaleString("zh-CN"), (pal) => at50(pal, "attack", pal.melee)),
    line("防御种族", (pal) => String(pal.defense), (pal) => pal.defense),
    line("防御 50 级", (pal) => at50(pal, "defense", pal.defense).toLocaleString("zh-CN"), (pal) => at50(pal, "defense", pal.defense)),
    ...WORK_JOBS.map((job) =>
      line(
        job.label,
        (pal) => ((pal.work[job.id] ?? 0) > 0 ? String(pal.work[job.id]) : "—"),
        (pal) => pal.work[job.id] ?? 0
      )
    ),
    line("天生词条", (pal) => (pal.innate.length ? pal.innate.map((id) => palTable.passiveById.get(id)?.name ?? id).join("、") : "未写明")),
    line("伙伴技能", (pal) => partnerCopy(pal.id)?.title ?? "没有"),
    line("掉落", (pal) => <DropNames id={pal.id} />),
  ];
}
