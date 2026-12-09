import { fieldClass } from "@/components/lab/control";
import { glassSurfaceClass } from "@/components/uiverse/glass-surface";
import { elementLabel } from "@/lib/palworld/table";
import { WORK_JOBS } from "@/lib/palworld/work";
import type { PalRecord } from "@/lib/palworld/types";
import type { ReactNode } from "react";

const pressEase =
  "transition-[transform,background-color,color,box-shadow] duration-200 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none motion-reduce:active:scale-100";

export function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex min-h-11 shrink-0 origin-center items-center rounded-full px-3 text-sm outline-none active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-lab-primary ${pressEase} ${
        pressed
          ? "border border-transparent bg-lab-ink text-lab-canvas shadow-none dark:bg-[color-mix(in_srgb,var(--lab-ink)_40%,var(--lab-surface-1))] dark:text-lab-ink"
          : "border border-lab-hairline bg-transparent text-lab-ink-muted hover:text-lab-ink"
      }`}
    >
      {children}
    </button>
  );
}

export const rowPressClass = `origin-center active:scale-[0.98] active:bg-lab-surface-3 ${pressEase}`;

/** 手机回顶圆在视口右缘往里 64px，页面已有 24px。卡片再收 48px，圆就落在卡片外面。 */
export const listCardClass = "mt-4 max-sm:mr-12 rounded-2xl border border-lab-hairline";

export function FilterDeck({ children }: { children: ReactNode }) {
  return (
    <div data-palworld-filter="" className={glassSurfaceClass("rounded-3xl p-4 sm:p-5")}>
      {children}
    </div>
  );
}

export function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] tracking-[0.18em] text-lab-ink-subtle">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function ResultMeter({
  shown,
  total,
  unit,
  onClear,
}: {
  shown: number;
  total: number;
  unit: string;
  onClear?: () => void;
}) {
  return (
    <div className="mt-4">
    <div className="flex min-h-11 items-center justify-between gap-3 border-t border-white/20 pt-3 dark:border-white/10">
      <p className="text-sm tabular-nums text-lab-ink">
        {shown.toLocaleString("zh-CN")}
        <span className="text-lab-ink-subtle"> / {total.toLocaleString("zh-CN")} {unit}</span>
      </p>
      {onClear ? (
        <button type="button" onClick={onClear} className="inline-flex min-h-11 items-center text-sm text-lab-ink-muted hover:text-lab-ink">
          清除条件
        </button>
      ) : (
        <span className="text-xs text-lab-ink-subtle">未筛选</span>
      )}
    </div>
    <div className="mt-2 h-1 overflow-hidden rounded-full bg-lab-surface-3" aria-hidden>
      <div
        className="h-full rounded-full bg-lab-primary/80 transition-[width] duration-200 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none"
        style={{ width: `${total > 0 ? (shown / total) * 100 : 0}%` }}
      />
    </div>
    </div>
  );
}

export function DetailPanel({ children }: { children: ReactNode }) {
  return <article className={glassSurfaceClass("rounded-3xl p-5 sm:p-6")}>{children}</article>;
}

export function elementLine(pal: PalRecord): string {
  if (pal.elements.length === 0) return "属性未收录";
  return pal.elements.map(elementLabel).join(" / ");
}

export function workBrief(pal: PalRecord): string {
  const jobs = WORK_JOBS.filter((job) => (pal.work[job.id] ?? 0) > 0).sort(
    (a, b) => (pal.work[b.id] ?? 0) - (pal.work[a.id] ?? 0)
  );
  if (jobs.length === 0) return "没有工作适性";
  const head = jobs.slice(0, 3).map((job) => `${job.label}${pal.work[job.id]}`).join(" ");
  return jobs.length > 3 ? `${head} +${jobs.length - 3}` : head;
}

export function NumberField({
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

export function EmptyHint({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-lab-hairline px-4 py-6">
      <p className="text-[15px] font-medium tracking-normal text-lab-ink">{title}</p>
      <p className="mt-2 text-sm leading-relaxed text-lab-ink-subtle">{body}</p>
    </div>
  );
}
