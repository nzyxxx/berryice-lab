"use client";

import { spotLeave, spotMove } from "@/components/lab/motion-play";
import { VitrineGlass } from "@/components/preview/vitrine-glass";
import type { PointerEvent } from "react";

const STILL = "/characters/xiaomei/home-neo-chinese-v1.webp";

function trackGlass(event: PointerEvent<HTMLDivElement>) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  spotMove(event);
}

/**
 * 首页左侧展柜。深浅色由页面上的主题类决定，不另设开关。
 */
export function HomeFigureStage() {
  return (
    <div
      className="vitrine"
      data-lit="false"
      onPointerMove={trackGlass}
      onPointerLeave={spotLeave}
      onPointerCancel={spotLeave}
    >
      <VitrineGlass />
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
        draggable={false}
        fetchPriority="high"
        className="portrait-still pointer-events-none relative z-[1] h-auto max-h-64 w-auto min-w-0 max-w-full select-none object-contain sm:max-h-72 lg:max-h-[52vh] lg:w-full lg:max-w-full"
      />
      <span className="vitrine-plinth" aria-hidden />
    </div>
  );
}
