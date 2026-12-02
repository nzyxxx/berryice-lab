import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("展柜跟着主题，人物不能拖，玻璃层会在离开视口时停帧", () => {
  const stage = readFileSync(new URL("../../components/preview/home-figure-stage.tsx", import.meta.url), "utf8");
  const glass = readFileSync(new URL("../../components/preview/vitrine-glass.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
  const home = readFileSync(new URL("../../components/preview/media-gallery.tsx", import.meta.url), "utf8");
  assert.match(stage, /01 · XIAOMEI/);
  assert.match(stage, /home-neo-chinese-v1\.webp/);
  assert.match(stage, /draggable=\{false\}/);
  assert.match(stage, /pointer-events-none/);
  assert.doesNotMatch(stage, /useState|useTheme|vitrine-switch|雨夜|晴光/);
  assert.match(css, /\.dark \.vitrine-rain \{\s*opacity: 0\.7;/);
  assert.match(css, /@media \(max-width: 767px\), \(pointer: coarse\)/);
  assert.match(css, /\.vitrine-placard,\s*\.vitrine-rain/);
  assert.match(css, /-webkit-user-drag:\s*none/);
  assert.doesNotMatch(css, /vitrine-switch/);
  assert.match(glass, /webgl2/);
  assert.match(glass, /Math\.min\(1\.5,\s*window\.devicePixelRatio/);
  assert.match(glass, /IntersectionObserver/);
  assert.match(glass, /visibilityState/);
  assert.match(glass, /cancelAnimationFrame/);
  assert.match(glass, /prefers-reduced-motion/);
  assert.doesNotMatch(glass, /three|OrbitControls|home-neo-chinese-v2\.glb/);
  assert.match(home, /<Magnetic/);
  assert.doesNotMatch(stage + glass + home, /idle-candd-24\.webp/);
});
