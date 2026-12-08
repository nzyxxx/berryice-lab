import { fieldClass } from "@/components/lab/control";
import { elementLabel } from "@/lib/palworld/table";
import { WORK_JOBS } from "@/lib/palworld/work";
import type { PalRecord } from "@/lib/palworld/types";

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
    <div className="border-t border-lab-hairline pt-6">
      <p className="text-sm font-medium text-lab-ink">{title}</p>
      <p className="mt-2 text-sm leading-relaxed text-lab-ink-subtle">{body}</p>
    </div>
  );
}
