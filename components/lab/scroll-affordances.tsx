"use client";

import { cn } from "@/lib/utils";
import { ArrowUp } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * 阅读进度条 + 回到顶部。
 * 进度条直接写 DOM 而不是走 state：滚动时每帧 setState 会让整棵子树重渲染，
 * 只有「是否露出回顶按钮」这种低频布尔值才值得进 state。
 */
export function ScrollAffordances() {
  const path = usePathname() ?? "";
  const palworldTools = path.startsWith("/games/palworld/tools");
  const barRef = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);
  const [atDepth, setAtDepth] = useState(false);
  const [filterClear, setFilterClear] = useState(true);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const y = window.scrollY;

      setScrollable(max > 120);
      setAtDepth(y > 360);

      if (barRef.current) {
        const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        barRef.current.style.transform = `scaleX(${ratio})`;
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  useEffect(() => {
    if (!palworldTools) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const narrow = window.matchMedia("(max-width: 639px)").matches;
      if (!narrow) {
        setFilterClear(true);
        return;
      }
      const zoneTop = window.innerHeight - 72;
      const zoneLeft = window.innerWidth - 72;
      let blocking = false;
      document.querySelectorAll("[data-palworld-filter]").forEach((node) => {
        const rect = node.getBoundingClientRect();
        if (rect.bottom > zoneTop && rect.top < window.innerHeight && rect.right > zoneLeft) blocking = true;
      });
      setFilterClear(!blocking);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      setFilterClear(true);
    };
  }, [palworldTools]);

  const backToTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <>
      <div
        className={cn(
          "pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px]",
          !scrollable && "opacity-0"
        )}
        aria-hidden
      >
        <div
          ref={barRef}
          className="h-full origin-left bg-gradient-to-r from-lab-primary/70 via-lab-primary to-lab-primary/70"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      <button
        type="button"
        onClick={backToTop}
        aria-label="回到顶部"
        tabIndex={scrollable && atDepth && filterClear ? 0 : -1}
        className={cn(
          "fixed bottom-5 right-5 z-[80] inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-full px-3",
          palworldTools && "max-sm:w-11 max-sm:px-0",
          "border border-lab-hairline bg-lab-surface-1 text-lab-ink shadow-[0_10px_24px_-14px_rgba(15,18,24,0.55)]",
          "transition-opacity duration-200",
          "hover:border-lab-primary/45 hover:text-lab-primary",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab-primary",
          scrollable && atDepth && filterClear ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        )}
      >
        <ArrowUp className="size-4" aria-hidden />
        <span className={cn("text-sm tracking-normal", palworldTools && "max-sm:sr-only")}>顶部</span>
      </button>
    </>
  );
}
