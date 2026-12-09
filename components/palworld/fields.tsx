"use client";

import { fieldClass } from "@/components/lab/control";
import { elementLabel, palLabel } from "@/lib/palworld/table";
import { PalPortrait, rowPressClass } from "./present";
import type { PalRecord, PassiveRecord } from "@/lib/palworld/types";
import { useId, useMemo, useState } from "react";

function palScore(pal: PalRecord, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 99;
  const dex = `${pal.dex}${pal.suffix}`.toLowerCase();
  const fields = [pal.name, pal.nameEn, pal.id, dex, `#${dex}`];
  if (fields.some((field) => field.toLowerCase() === q) || dex === q.replace(/^#/, "")) return 0;
  if (fields.some((field) => field.toLowerCase().startsWith(q))) return 1;
  if (fields.some((field) => field.toLowerCase().includes(q))) return 2;
  return 99;
}

function passiveScore(passive: PassiveRecord, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 99;
  const fields = [passive.name, passive.nameEn, passive.id, ...passive.aliases];
  if (fields.some((field) => field.toLowerCase() === q)) return 0;
  if (fields.some((field) => field.toLowerCase().includes(q))) return 1;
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
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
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

  function choose(id: string) {
    onChange(id);
    setQuery("");
    setOpen(false);
  }

  return (
    <div>
      <p className="text-[11px] tracking-[0.18em] text-lab-ink-subtle">{label}</p>
      <div className="mt-2 flex items-start gap-1.5">
        {selected ? <PalPortrait id={selected.id} name={selected.name} size={40} /> : null}
        <div className="min-w-0 flex-1">
        <div className="relative">
        <input
          role="combobox"
          aria-expanded={open && query.trim().length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          value={open ? query : selected ? palLabel(selected) : query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => {
            setQuery("");
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setActive((index) => Math.min(matches.length - 1, index + 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => Math.max(0, index - 1));
            } else if (event.key === "Enter" && matches[active]) {
              event.preventDefault();
              choose(matches[active].id);
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={selected ? palLabel(selected) : "中文名、英文名或编号"}
          className={`${fieldClass} ${selected ? "pr-16" : ""}`}
          autoComplete="off"
        />
        {selected ? (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setQuery("");
              setOpen(false);
            }}
            className="absolute inset-y-0 right-1 inline-flex min-h-11 items-center px-3 text-sm text-lab-ink-muted hover:text-lab-ink"
          >
            清除
          </button>
        ) : null}
      </div>
      {selected ? (
        <p className="mt-2 text-sm leading-relaxed text-lab-ink-muted">
          {selected.unnamed ? "没有对照到中文名。" : `${selected.nameEn}。`}
          {selected.elements.length > 0 ? ` ${selected.elements.map(elementLabel).join(" / ")}。` : " 属性这张表是空的。"}
          {` 阶级 ${selected.rank}，雄性约 ${selected.male}%。`}
          {selected.pool ? " 可以出在普通配种结果里。" : " 不在普通配种池里。"}
        </p>
      ) : null}
        </div>
      </div>
      {open && query.trim() ? (
        matches.length > 0 ? (
          <ul id={listId} role="listbox" className="mt-2 overflow-hidden rounded-2xl border border-lab-hairline bg-lab-surface-1">
            {matches.map((pal, index) => (
              <li key={pal.id} role="option" aria-selected={index === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(pal.id)}
                  className={`flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-lab-primary ${rowPressClass} ${
                    index === active ? "bg-lab-primary/20 shadow-[inset_3px_0_0_var(--lab-primary)]" : ""
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <PalPortrait id={pal.id} name={pal.name} size={40} />
                    <span className="min-w-0">
                    <span className="block truncate text-[15px] font-medium tracking-normal text-lab-ink">{palLabel(pal)}</span>
                    <span className="block truncate text-xs text-lab-ink-subtle">
                      {pal.nameEn} · {pal.elements.map(elementLabel).join(" / ") || "暂无"}
                    </span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 rounded-2xl border border-dashed border-lab-hairline px-3 py-3 text-sm text-lab-ink-subtle">
            没有这只。换个中文名、英文名或编号。
          </p>
        )
      ) : null}
    </div>
  );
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
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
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
    setOpen(false);
  }

  return (
    <div>
      <p className="text-[11px] tracking-[0.18em] text-lab-ink-subtle">{label}</p>
      {selected.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-2">
          {selected.map((passive) => (
            <li key={passive.id}>
              <button
                type="button"
                onClick={() => onChange(value.filter((id) => id !== passive.id))}
                className="inline-flex min-h-11 items-center rounded-full border border-transparent bg-lab-ink px-3 text-sm text-lab-canvas dark:bg-[color-mix(in_srgb,var(--lab-ink)_40%,var(--lab-surface-1))] dark:text-lab-ink"
              >
                {passive.name}
                <span className="ml-2 text-lab-ink-subtle">清除</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-lab-ink-subtle">还没选。最多 {max} 条。</p>
      )}
      <label className="mt-2 block text-[11px] tracking-[0.18em] text-lab-ink-subtle">
        搜索词条
        <input
          role="combobox"
          aria-expanded={open && query.trim().length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          value={query}
          disabled={value.length >= max}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setActive((index) => Math.min(matches.length - 1, index + 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => Math.max(0, index - 1));
            } else if (event.key === "Enter" && matches[active]) {
              event.preventDefault();
              add(matches[active].id);
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={value.length >= max ? `已经 ${max} 条` : "中文名或英文名"}
          className={`${fieldClass} mt-2`}
          autoComplete="off"
        />
      </label>
      {open && query.trim() && value.length < max ? (
        matches.length > 0 ? (
          <ul id={listId} role="listbox" className="mt-2 overflow-hidden rounded-2xl border border-lab-hairline bg-lab-surface-1">
            {matches.map((passive, index) => (
              <li key={passive.id} role="option" aria-selected={index === active}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={() => add(passive.id)}
                  className={`flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-lab-primary ${rowPressClass} ${
                    index === active ? "bg-lab-primary/20 shadow-[inset_3px_0_0_var(--lab-primary)]" : ""
                  }`}
                >
                  <span className="min-w-0 truncate text-[15px] font-medium tracking-normal text-lab-ink">
                    {passive.name}
                    {passive.unnamed ? "（没有中文名）" : ""}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-lab-ink-subtle">阶级 {passive.rank}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 rounded-2xl border border-dashed border-lab-hairline px-3 py-3 text-sm text-lab-ink-subtle">没有这条词条。</p>
        )
      ) : null}
    </div>
  );
}
