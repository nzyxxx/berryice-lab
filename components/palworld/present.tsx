"use client";

import { fieldClass } from "@/components/lab/control";
import { glassSurfaceClass } from "@/components/uiverse/glass-surface";
import { palIconSrc } from "@/lib/palworld/content";
import { elementLabel, palLabel, palTable } from "@/lib/palworld/table";
import { WORK_ICON, WORK_JOBS } from "@/lib/palworld/work";
import type { PalRecord } from "@/lib/palworld/types";
import { Check } from "lucide-react";
import { createContext, forwardRef, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const pressEase =
  "pal-press origin-center transition-[transform,scale,box-shadow,background-color,color,border-color,filter] duration-200 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none";

const actionFocus =
  "outline-none focus-visible:ring-2 focus-visible:ring-lab-primary disabled:pointer-events-none disabled:opacity-40";

/** 同级操作：一个实心主按钮，其余同一描边胶囊。按下走 pal-press，不再用 0.98。 */
export const actionClass = {
  primary: `inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-lab-ink px-4 text-sm font-medium text-lab-canvas hover:bg-lab-ink/88 active:bg-[color-mix(in_srgb,var(--lab-ink)_82%,black)] dark:active:bg-[color-mix(in_srgb,var(--lab-ink)_24%,var(--lab-surface-1))] ${pressEase} ${actionFocus}`,
  secondary: `inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-lab-hairline-strong bg-transparent px-4 text-sm font-medium text-lab-ink hover:border-lab-ink/40 hover:bg-lab-surface-2 active:bg-lab-surface-3 ${pressEase} ${actionFocus}`,
} as const;

/** 按下 0.96，松手先到 1.01 再回到 1。减少动效时不缩放。 */
export function installPalPress(root: Document | HTMLElement) {
  let held: HTMLElement[] = [];
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function jump(el: HTMLElement, next: string) {
    const current = getComputedStyle(el).scale;
    el.style.scale = current === "none" || current === "" ? "1" : current;
    void el.offsetWidth;
    el.style.scale = next;
  }

  function group(el: HTMLElement) {
    const nodes = [el];
    if (el.getAttribute("aria-pressed") === "true") {
      const pill = el.closest("[data-chip-track]")?.querySelector<HTMLElement>("[data-chip-pill]");
      if (pill) nodes.push(pill);
    }
    return nodes;
  }

  function settle(node: HTMLElement) {
    const onOver = (event: TransitionEvent) => {
      if (event.propertyName !== "scale") return;
      node.removeEventListener("transitionend", onOver);
      if (node.dataset.press !== "over") return;
      delete node.dataset.press;
      jump(node, "1");
      const clear = (done: TransitionEvent) => {
        if (done.propertyName !== "scale") return;
        node.removeEventListener("transitionend", clear);
        if (node.dataset.press) return;
        node.style.scale = "";
      };
      node.addEventListener("transitionend", clear);
    };
    node.addEventListener("transitionend", onOver);
  }

  function down(event: Event) {
    if (!(event instanceof PointerEvent) || event.button !== 0 || reduced()) return;
    const el = (event.target as Element | null)?.closest?.(".pal-press");
    if (!(el instanceof HTMLElement) || !root.contains(el)) return;
    held.forEach((node) => {
      delete node.dataset.press;
    });
    held = group(el);
    held.forEach((node) => {
      node.dataset.press = "down";
      jump(node, "0.96");
    });
  }

  function up() {
    const nodes = held;
    held = [];
    if (reduced()) {
      nodes.forEach((node) => {
        delete node.dataset.press;
        node.style.scale = "";
      });
      return;
    }
    nodes.forEach((node) => {
      node.dataset.press = "over";
      jump(node, "1.01");
      settle(node);
    });
  }

  root.addEventListener("pointerdown", down);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  return () => {
    root.removeEventListener("pointerdown", down);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
  };
}

const TrackContext = createContext(false);

export function ChipTrack({ className, watch, children }: { className?: string; watch: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const selected = root.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!selected) return;
    const rb = root.getBoundingClientRect();
    const sb = selected.getBoundingClientRect();
    setBox({
      x: Math.round(sb.left - rb.left),
      y: Math.round(sb.top - rb.top),
      w: Math.round(sb.width),
      h: Math.round(sb.height),
    });
  }, [watch]);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const measure = () => {
      const selected = root.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!selected) return;
      const rb = root.getBoundingClientRect();
      const sb = selected.getBoundingClientRect();
      const next = {
        x: Math.round(sb.left - rb.left),
        y: Math.round(sb.top - rb.top),
        w: Math.round(sb.width),
        h: Math.round(sb.height),
      };
      setBox((prev) => (prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h ? prev : next));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <TrackContext.Provider value={box != null}>
      <div ref={ref} data-chip-track="" className={`relative isolate ${className ?? ""}`}>
        {box ? (
          <span
            aria-hidden
            data-chip-pill=""
            className={`pal-press pointer-events-none absolute z-0 origin-center rounded-full bg-lab-ink motion-reduce:scale-100 dark:bg-[color-mix(in_srgb,var(--lab-ink)_40%,var(--lab-surface-1))] transition-[left,top,width,height,transform,scale,background-color] duration-200 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none`}
            style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
          />
        ) : null}
        {children}
      </div>
    </TrackContext.Provider>
  );
}

export function Chip({
  pressed,
  onClick,
  compact,
  mark = true,
  icon,
  children,
}: {
  pressed?: boolean;
  onClick: () => void;
  compact?: boolean;
  mark?: boolean;
  icon?: ReactNode;
  children: ReactNode;
}) {
  const tracked = useContext(TrackContext);
  const fill = pressed
    ? tracked
      ? "border border-transparent bg-transparent text-lab-canvas active:bg-transparent dark:text-lab-ink"
      : "border border-transparent bg-lab-ink text-lab-canvas shadow-none active:bg-[color-mix(in_srgb,var(--lab-ink)_82%,black)] dark:bg-[color-mix(in_srgb,var(--lab-ink)_40%,var(--lab-surface-1))] dark:text-lab-ink dark:active:bg-[color-mix(in_srgb,var(--lab-ink)_24%,var(--lab-surface-1))]"
    : "border border-lab-hairline bg-transparent text-lab-ink-muted hover:text-lab-ink active:bg-lab-surface-3";
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`relative z-[1] inline-flex min-h-11 items-center overflow-hidden rounded-full text-sm focus-visible:ring-2 focus-visible:ring-lab-primary ${pressEase} ${
        compact ? "w-full min-w-0 justify-center whitespace-nowrap px-0.5 text-[13px] sm:w-auto sm:shrink-0 sm:px-3 sm:text-sm" : "shrink-0 px-3"
      } ${fill}`}
    >
      {mark ? (
        <span
          aria-hidden
          className={`grid shrink-0 place-items-center overflow-hidden transition-[opacity,transform,scale,filter] duration-200 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:scale-100 motion-reduce:blur-none motion-reduce:transition-none ${
            compact
              ? pressed
                ? "mr-0 w-0 scale-75 opacity-0 blur-[2px] sm:mr-2 sm:w-3.5 sm:scale-100 sm:opacity-100 sm:blur-none"
                : "mr-0 w-0 scale-75 opacity-0 blur-[2px]"
              : pressed
                ? "mr-2 w-3.5 scale-100 opacity-100 blur-none"
                : "mr-0 w-0 scale-75 opacity-0 blur-[2px]"
          }`}
        >
          <Check className={compact ? "hidden size-3.5 sm:block" : "size-3.5"} strokeWidth={2.5} />
        </span>
      ) : null}
      {icon ? <span className="mr-2 inline-flex size-4 shrink-0 items-center justify-center">{icon}</span> : null}
      <span className={compact || !mark ? "whitespace-nowrap" : "min-w-0"}>{children}</span>
    </button>
  );
}

export const rowPressClass = `active:bg-[color-mix(in_srgb,var(--lab-ink)_18%,var(--lab-canvas))] ${pressEase}`;

export const rowSelectedClass = "bg-[color-mix(in_srgb,var(--lab-ink)_12%,var(--lab-canvas))]";

export const toolTabsTopClass = "top-[var(--lab-header-bottom)] h-[var(--pal-tool-tabs)]";

export const belowToolTabsTopClass = "top-[calc(var(--lab-header-bottom)+var(--pal-tool-tabs))]";

export const belowToolTabsTopLgClass =
  "lg:top-[calc(var(--lab-header-bottom)+var(--pal-tool-tabs))] lg:h-[calc(100dvh-var(--lab-header-bottom)-var(--pal-tool-tabs))] lg:max-h-[calc(100dvh-var(--lab-header-bottom)-var(--pal-tool-tabs))]";

export const belowToolTabsBoxClass = "sticky overflow-y-auto overscroll-y-contain";

export const belowToolTabsBoxStyle = {
  top: "calc(var(--lab-header-bottom) + var(--pal-tool-tabs))",
  height: "calc(100dvh - var(--lab-header-bottom) - var(--pal-tool-tabs))",
} as const;

export function FilterDeck({ children }: { children: ReactNode }) {
  return (
    <div className={glassSurfaceClass("rounded-3xl p-4 sm:p-5")}>
      {children}
    </div>
  );
}

export function FilterGroup({
  label,
  slide,
  watch = "",
  chipsClassName = "flex flex-wrap gap-2",
  children,
}: {
  label: string;
  slide?: boolean;
  watch?: string;
  chipsClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 scroll-mt-[calc(var(--lab-header-bottom)+var(--pal-tool-tabs))]">
      <p className="text-[11px] tracking-[0.18em] text-lab-ink-subtle">{label}</p>
      {slide ? (
        <ChipTrack watch={watch} className={`mt-2 ${chipsClassName}`}>
          {children}
        </ChipTrack>
      ) : (
        <div className={`mt-2 ${chipsClassName}`}>{children}</div>
      )}
    </div>
  );
}

/** 列名在滚动盒外面。这一层本身是滚动容器里的粘性格子，上沿才能吸在工具标签下面。 */
export const ListFrame = forwardRef<HTMLDivElement, { columns: string; header: ReactNode; children: ReactNode; className?: string }>(
  function ListFrame({ columns, header, children, className }, ref) {
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const ul = listRef.current;
    if (!ul) return;
    let lock = false;
    const align = () => {
      if (lock) return;
      const rows = [...ul.children] as HTMLElement[];
      if (!rows.length) return;
      const top = ul.scrollTop;
      const origin = ul.getBoundingClientRect().top;
      let nearest = top;
      let dist = Number.POSITIVE_INFINITY;
      for (const row of rows) {
        const delta = row.getBoundingClientRect().top - origin;
        const candidate = top + delta;
        const d = Math.abs(delta);
        if (d < dist) {
          dist = d;
          nearest = candidate;
        }
      }
      if (Math.abs(top - nearest) <= 1) return;
      lock = true;
      ul.scrollTop = nearest;
      lock = false;
    };
    ul.addEventListener("scroll", align, { passive: true });
    return () => ul.removeEventListener("scroll", align);
  }, []);
  return (
    <div
      ref={ref}
      className={`sticky top-0 z-10 flex h-[calc(100dvh-var(--lab-header-bottom)-var(--pal-tool-tabs))] min-h-0 flex-col self-start overflow-hidden rounded-2xl border border-lab-hairline bg-lab-canvas ${className ?? ""}`}
    >
      <div className={`grid shrink-0 gap-3 border-b border-lab-hairline px-3 py-2 text-[11px] tracking-[0.18em] text-lab-ink-subtle ${columns}`}>{header}</div>
      <ul ref={listRef} className="relative min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto overscroll-y-contain [&>li]:snap-start">
        {children}
      </ul>
    </div>
  );
});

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
  if (pal.elements.length === 0) return "暂无";
  return pal.elements.map(elementLabel).join(" / ");
}

export function palJobs(pal: PalRecord) {
  return WORK_JOBS.filter((job) => (pal.work[job.id] ?? 0) > 0);
}

export function PalPortrait({ id, name, size }: { id: string; name: string; size: 40 | 80 }) {
  const box = size === 40 ? "size-10 rounded-lg" : "size-20 rounded-2xl";
  return <img src={palIconSrc(id)} alt={name} width={size} height={size} className={`${box} shrink-0 object-cover`} />;
}

export function WorkMarks({ pal }: { pal: PalRecord }) {
  const jobs = palJobs(pal);
  if (jobs.length === 0) return <span>没有工作适性</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      {jobs.map((job) => (
        <span key={job.id} className="inline-flex items-center gap-1">
          <img src={WORK_ICON[job.id]} alt="" width={16} height={16} className="size-4 shrink-0" />
          <span>
            {job.label} <span className="tabular-nums">{pal.work[job.id]}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

export function PalInline({ id }: { id: string }) {
  const pal = palTable.byId.get(id);
  if (!pal) return <span>{id}</span>;
  return (
    <span className="inline-flex items-center gap-1 align-middle">
      <PalPortrait id={pal.id} name={pal.name} size={40} />
      <span>{palLabel(pal)}</span>
    </span>
  );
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
