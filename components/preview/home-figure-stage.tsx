"use client";

import { spotLeave, spotMove } from "@/components/lab/motion-play";
import { useTheme } from "@/components/lab/theme-provider";
import { useState, type PointerEvent } from "react";

const STILL = "/characters/xiaomei/home-neo-chinese-v1.webp";

type Climate = "rain" | "clear";

function trackGlass(event: PointerEvent<HTMLDivElement>) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  spotMove(event);
}

/**
 * 首页左侧展柜。默认跟着站点主题：深色是雨夜，浅色是晴光。
 * 点过之后以这次选择为准，直到再点另一个。
 */
export function HomeFigureStage() {
  const { theme } = useTheme();
  const [picked, setPicked] = useState<Climate | null>(null);
  const mode: Climate = picked ?? (theme === "dark" ? "rain" : "clear");

  return (
    <div
      className="vitrine"
      data-mode={mode}
      data-lit="false"
      onPointerMove={trackGlass}
      onPointerLeave={spotLeave}
      onPointerCancel={spotLeave}
    >
      <p className="vitrine-placard">01 · XIAOMEI</p>
      <span className="vitrine-rain" aria-hidden />
      <span className="vitrine-motes" aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={STILL}
        alt="小莓"
        width={1920}
        height={2560}
        decoding="async"
        fetchPriority="high"
        className="portrait-still relative z-[1] h-auto max-h-64 w-auto min-w-0 max-w-full object-contain sm:max-h-72 lg:max-h-[52vh] lg:w-full lg:max-w-full"
      />
      <span className="vitrine-plinth" aria-hidden />
      <div className="vitrine-switch" role="group" aria-label="展柜光线">
        <button type="button" aria-pressed={mode === "rain"} onClick={() => setPicked("rain")}>
          雨夜
        </button>
        <button type="button" aria-pressed={mode === "clear"} onClick={() => setPicked("clear")}>
          晴光
        </button>
      </div>
    </div>
  );
}
