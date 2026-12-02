"use client";

import type { WritingCollection } from "@/lib/content/writing-collections";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useState } from "react";

export function WritingIndex({ collections }: { collections: WritingCollection[] }) {
  const [active, setActive] = useState("all");
  const visible = active === "all" ? collections : collections.filter((collection) => collection.id === active);

  return (
    <>
      <nav aria-label="合集" className="mt-8 flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={active === "all"}
          onClick={() => setActive("all")}
          className={cn(
            "writing-pill inline-flex min-h-11 items-center rounded-full border px-3 text-sm tracking-normal outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-lab-primary",
            active === "all" && "is-current"
          )}
        >
          全部
        </button>
        {collections.map((collection) => (
          <button
            key={collection.id}
            type="button"
            aria-pressed={active === collection.id}
            onClick={() => setActive(collection.id)}
            className={cn(
              "writing-pill inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm tracking-normal outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-lab-primary",
              active === collection.id && "is-current"
            )}
          >
            <span>{collection.title}</span>
            <span className="font-mono text-xs tabular-nums opacity-80">{collection.pieces.length}</span>
          </button>
        ))}
      </nav>
      {visible.map((collection) => (
        <section key={collection.id} id={`writing-${collection.id}`} className="mt-12 scroll-mt-20 border-t border-lab-hairline pt-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-xl font-medium tracking-normal text-lab-ink">{collection.title}</h2>
              <p className="mt-2 max-w-xl text-pretty text-sm leading-6 text-lab-ink-muted">{collection.blurb}</p>
            </div>
            <p className="font-mono text-xs tabular-nums text-lab-ink-subtle">{collection.pieces.length} 篇</p>
          </div>
          <ul className="mt-4 border-t border-lab-hairline">
            {collection.pieces.map((piece) => (
              <li key={piece.id} className="border-b border-lab-hairline">
                <Link
                  href={piece.href}
                  className="index-row block rounded-lg px-2 py-4 outline-none focus-visible:ring-2 focus-visible:ring-lab-primary"
                >
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-lab-ink-subtle">
                    {piece.date ? <span className="font-mono tabular-nums">{piece.date}</span> : null}
                    <span className="tracking-normal">{piece.kindLabel}</span>
                  </p>
                  <span className="mt-1.5 block text-[17px] font-medium leading-snug tracking-normal text-lab-ink">{piece.title}</span>
                  {piece.summary ? (
                    <span className="mt-2 block text-pretty text-sm leading-6 text-lab-ink-muted">{piece.summary}</span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
