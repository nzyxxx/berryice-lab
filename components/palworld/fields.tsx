"use client";

import { fieldClass } from "@/components/lab/control";
import { elementLabel, palLabel } from "@/lib/palworld/table";
import type { PalRecord, PassiveRecord } from "@/lib/palworld/types";
import { useMemo, useState } from "react";

function palScore(pal: PalRecord, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 99;
  const dex = `${pal.dex}${pal.suffix}`.toLowerCase();
  const fields = [pal.name, pal.nameEn, pal.id, dex];
  if (fields.some((field) => field.toLowerCase() === q) || dex === q.replace(/^#/, "")) return 0;
  if (fields.some((field) => field.toLowerCase().startsWith(q))) return 1;
  if (fields.some((field) => field.toLowerCase().includes(q))) return 2;
  return 99;
}

export function PalField({
  label,
  pals,
  value,
  onChange,
}: {
  label: string;
  pals: readonly PalRecord[];
  value: string;
  onChange: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const selected = pals.find((pal) => pal.id === value) ?? null;
  const matches = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return pals
      .map((pal) => ({ pal, score: palScore(pal, q) }))
      .filter((item) => item.score < 99)
      .sort((a, b) => a.score - b.score || a.pal.dex - b.pal.dex)
      .slice(0, 8)
      .map((item) => item.pal);
  }, [pals, query]);

  return (
    <div>
      <label className="text-[11px] tracking-[0.18em] text-lab-primary">
        {label}
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="中文名、英文名或编号"
          className={`${fieldClass} mt-2`}
          autoComplete="off"
        />
      </label>
      {matches.length > 0 ? (
        <ul className="mt-2 border-t border-lab-hairline">
          {matches.map((pal) => (
            <li key={pal.id} className="border-b border-lab-hairline">
              <button
                type="button"
                onClick={() => {
                  onChange(pal.id);
                  setQuery("");
                }}
                className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm text-lab-ink outline-none hover:text-lab-primary focus-visible:ring-2 focus-visible:ring-lab-primary"
              >
                <span>{palLabel(pal)}</span>
                <span className="text-lab-ink-subtle">{pal.nameEn}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {selected ? (
        <p className="mt-3 text-sm leading-relaxed text-lab-ink-muted">
          <span className="text-lab-ink">{palLabel(selected)}</span>
          {selected.unnamed ? "，没有对照到中文名。" : `，${selected.nameEn}。`}
          {selected.elements.length > 0 ? ` ${selected.elements.map(elementLabel).join(" / ")}。` : " 属性这张表是空的。"}
          {` 阶级 ${selected.rank}，雄性约 ${selected.male}%。`}
          {selected.pool ? " 可以出在普通配种结果里。" : " 不在普通配种池里。"}
        </p>
      ) : (
        <p className="mt-3 text-sm text-lab-ink-subtle">还没选。</p>
      )}
    </div>
  );
}

function passiveScore(passive: PassiveRecord, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 99;
  const fields = [passive.name, passive.nameEn, passive.id, ...passive.aliases];
  if (fields.some((field) => field.toLowerCase() === q)) return 0;
  if (fields.some((field) => field.toLowerCase().includes(q))) return 1;
  return 99;
}

export function PassiveField({
  label,
  passives,
  value,
  onChange,
  max = 4,
}: {
  label: string;
  passives: readonly PassiveRecord[];
  value: readonly string[];
  onChange: (ids: string[]) => void;
  max?: number;
}) {
  const [query, setQuery] = useState("");
  const selected = value.map((id) => passives.find((passive) => passive.id === id)).filter((passive) => passive != null);
  const matches = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return passives
      .filter((passive) => !value.includes(passive.id))
      .map((passive) => ({ passive, score: passiveScore(passive, q) }))
      .filter((item) => item.score < 99)
      .sort((a, b) => a.score - b.score || b.passive.rank - a.passive.rank)
      .slice(0, 8)
      .map((item) => item.passive);
  }, [passives, query, value]);

  function add(id: string) {
    if (value.includes(id) || value.length >= max) return;
    onChange([...value, id]);
    setQuery("");
  }

  return (
    <div>
      <label className="text-[11px] tracking-[0.18em] text-lab-primary">
        {label}
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="词条名"
          disabled={value.length >= max}
          className={`${fieldClass} mt-2`}
          autoComplete="off"
        />
      </label>
      {value.length >= max ? <p className="mt-2 text-sm text-lab-ink-subtle">已经 {max} 条。</p> : null}
      {matches.length > 0 ? (
        <ul className="mt-2 border-t border-lab-hairline">
          {matches.map((passive) => (
            <li key={passive.id} className="border-b border-lab-hairline">
              <button
                type="button"
                onClick={() => add(passive.id)}
                className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm text-lab-ink outline-none hover:text-lab-primary focus-visible:ring-2 focus-visible:ring-lab-primary"
              >
                <span>
                  {passive.name}
                  {passive.unnamed ? "（没有中文名）" : ""}
                </span>
                <span className="tabular-nums text-lab-ink-subtle">阶级 {passive.rank}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {selected.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {selected.map((passive) => (
            <li key={passive.id}>
              <button
                type="button"
                onClick={() => onChange(value.filter((id) => id !== passive.id))}
                className="inline-flex min-h-11 items-center rounded-full border border-lab-hairline px-3 text-sm text-lab-ink outline-none hover:text-lab-primary focus-visible:ring-2 focus-visible:ring-lab-primary"
              >
                {passive.name}
                <span className="ml-2 text-lab-ink-subtle">去掉</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
