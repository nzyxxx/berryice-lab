"use client";

import { controlClass, fieldClass } from "@/components/lab/control";
import { breed, pairsFor } from "@/lib/palworld/breed";
import { planBreeding } from "@/lib/palworld/plan";
import { palLabel, palTable } from "@/lib/palworld/table";
import { useState } from "react";

import { PalField, PassiveField } from "./fields";
import { EmptyHint, PalInline } from "./present";

export function BreedView({
  leftId,
  rightId,
  targetId,
  desired,
  onLeft,
  onRight,
  onTarget,
  onDesired,
  onOpenPal,
}: {
  leftId: string;
  rightId: string;
  targetId: string;
  desired: string[];
  onLeft: (id: string) => void;
  onRight: (id: string) => void;
  onTarget: (id: string) => void;
  onDesired: (ids: string[]) => void;
  onOpenPal: (id: string) => void;
}) {
  const plan = targetId ? planBreeding(palTable, targetId, desired) : null;
  const forward = leftId && rightId ? breed(palTable, leftId, rightId) : null;
  const [parentFilter, setParentFilter] = useState("");
  const reverse = targetId ? pairsFor(palTable, targetId) : null;
  const shown = reverse?.ok
    ? reverse.pairs.filter((pair) => {
        const q = parentFilter.trim().toLowerCase();
        if (!q) return pair.code !== "formula";
        return pair.parents.some((id) => {
          const pal = palTable.byId.get(id);
          return pal ? `${pal.name} ${pal.nameEn} ${pal.dex}`.toLowerCase().includes(q) : false;
        });
      })
    : [];

  return (
    <div className="grid gap-10">
      <section>
        <h2 className="text-xl font-medium tracking-normal text-lab-ink">目标路线</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-lab-ink-subtle">
          先定要的那一只和词条。普通池里的可以直接抓，下面仍给一条用更常见亲代配出来的路。不在池里的会把特殊组合往上展开。
        </p>
        <div className="mt-6 max-w-xl">
          <PalField label="目标帕鲁" pals={palTable.pals} value={targetId} onChange={onTarget} />
        </div>
        <div className="mt-6 max-w-xl">
          <PassiveField label="想留下的词条" passives={palTable.passives} value={desired} onChange={onDesired} />
        </div>
        {!plan ? <EmptyHint title="还没选目标。" body="从图鉴点「当作配种目标」，或在这里搜名字。词条可以先去词条库点开再拿过来。" /> : null}
        {plan ? (
          <div className="mt-6 grid gap-3 text-sm leading-relaxed text-lab-ink">
            <p>{plan.tree.note}</p>
            {plan.steps.length === 0 ? <p>这一只不用往上配。同种互配就能留下种类。</p> : null}
            {plan.steps.length > 0 ? (
              <ol className="border-t border-lab-hairline">
                {plan.steps.map((step, index) => (
                  <li key={`${step.childId}-${index}`} className="flex flex-wrap items-center gap-2 border-b border-lab-hairline py-3">
                    <span className="tabular-nums text-lab-ink-subtle">{index + 1}.</span>
                    <PalInline id={step.parents[0]} />
                    <span>×</span>
                    <PalInline id={step.parents[1]} />
                    <span>→</span>
                    <PalInline id={step.childId} />
                    <span className="text-lab-ink-subtle">{step.via === "special" ? "特殊" : "普通"}</span>
                    <button type="button" className={`${controlClass.quiet} ml-1`} onClick={() => onOpenPal(step.childId)}>
                      看图鉴
                    </button>
                  </li>
                ))}
              </ol>
            ) : null}
            {desired.length > 0 ? (
              <>
                <p>
                  最后一对如果左边带{labelPassives(plan.leftIds)}、右边带{labelPassives(plan.rightIds)}，刚好这 {desired.length} 条且没有随机词条的概率是{" "}
                  {(plan.odds.exact * 100).toFixed(2).replace(/\.00$/, "")}%。特制蛋糕则是 {(plan.cakeOdds.exact * 100).toFixed(2).replace(/\.00$/, "")}%。
                </p>
                {plan.passives.map((item) => {
                  const passive = palTable.passiveById.get(item.id);
                  const carriers = item.carrierIds.map(nameOf).join("、");
                  return (
                    <p key={item.id}>
                      {passive?.name ?? item.id}
                      {passive && passive.effects.length === 0 ? "（没有百分比，仍可继承）" : ""}：
                      {item.carrierIds.length === 0
                        ? "数据没写谁天生带着，得先在别的个体上刷到。"
                        : `天生持有者 ${carriers}。`}
                      {item.direct ? ` 也可以直接用 ${nameOf(item.direct.parents[0])} × ${nameOf(item.direct.parents[1])} 配出目标。` : " 持有者不能一步配出目标时，先把词条配到上面那对亲代的个体上。"}
                    </p>
                  );
                })}
              </>
            ) : (
              <p className="text-lab-ink-subtle">还没选词条。去词条库点开一条，再选「拿去配种」。</p>
            )}
          </div>
        ) : null}
      </section>
      <section className="border-t border-lab-hairline pt-8">
        <h2 className="text-xl font-medium tracking-normal text-lab-ink">核对一对</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <PalField label="亲代甲" pals={palTable.pals} value={leftId} onChange={onLeft} />
          <PalField label="亲代乙" pals={palTable.pals} value={rightId} onChange={onRight} />
        </div>
        <div className="mt-4 text-sm leading-relaxed text-lab-ink">
          {forward ? (
            <>
              <p>{forward.ok ? forward.message : forward.message}</p>
              {forward.ok
                ? forward.children.map((child) => (
                    <button key={child.id} type="button" className={`${controlClass.quiet} mt-2 inline-flex items-center gap-2`} onClick={() => onOpenPal(child.id)}>
                      看 <PalInline id={child.id} />
                    </button>
                  ))
                : null}
            </>
          ) : (
            <p className="text-lab-ink-subtle">选两只，核对后代。需要一雄一雌。除了会出两种的那一对，性别不改变种类。</p>
          )}
        </div>
        {reverse?.ok ? (
          <>
            <label className="mt-6 block max-w-xl text-[11px] tracking-[0.18em] text-lab-primary">
              反查里限定一只亲代
              <input value={parentFilter} onChange={(event) => setParentFilter(event.target.value)} placeholder="留空只看特殊和同种" className={`${fieldClass} mt-2`} />
            </label>
            <p className="mt-3 text-sm text-lab-ink-muted">
              普通组合 {reverse.pairs.filter((pair) => pair.code === "formula").length.toLocaleString("zh-CN")} 对。
            </p>
            <ul className="mt-2 border-t border-lab-hairline">
              {shown.slice(0, 12).map((pair) => (
                <li key={`${pair.code}-${pair.parents.join("-")}`} className="border-b border-lab-hairline py-3 text-sm text-lab-ink">
                  <span className="text-lab-ink-subtle">{pair.code === "special" ? "特殊" : pair.code === "same" ? "同种" : "普通"}</span>
                  <span className="ml-2 inline-flex flex-wrap items-center gap-2">
                    <PalInline id={pair.parents[0]} />
                    <span>×</span>
                    <PalInline id={pair.parents[1]} />
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
    </div>
  );
}

function nameOf(id: string): string {
  const pal = palTable.byId.get(id);
  if (!pal) return id;
  return pal.unnamed ? pal.nameEn : palLabel(pal);
}

function labelPassives(ids: string[]): string {
  if (ids.length === 0) return "不限";
  return ids.map((id) => palTable.passiveById.get(id)?.name ?? id).join("、");
}
