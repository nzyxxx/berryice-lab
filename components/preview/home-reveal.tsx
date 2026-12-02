"use client";

import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * 栏目和动态的单次淡入。
 *
 * 不写 motion 的 `initial`：它会把 `opacity: 0` 写进 SSR，首屏会空一拍。
 * 透明度从 0.42 起、上移 8px、320ms ease-out，写在 `.home-reveal`。
 * `useReducedMotion` 为 true 时清掉位移；服务端返回 null，不改首屏标记。
 */
export function HomeReveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || !reduce) return;
    node.style.animation = "none";
    node.style.translate = "none";
  }, [reduce]);

  return (
    <LazyMotion features={domAnimation} strict>
      <m.div ref={ref} className={className ? `home-reveal ${className}` : "home-reveal"} initial={false}>
        {children}
      </m.div>
    </LazyMotion>
  );
}
