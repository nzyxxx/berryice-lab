import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("展柜默认跟着主题，点过之后才固定雨夜或晴光", () => {
  const stage = readFileSync(new URL("../../components/preview/home-figure-stage.tsx", import.meta.url), "utf8");
  assert.match(stage, /useTheme/);
  assert.match(stage, /picked \?\? \(theme === "dark" \? "rain" : "clear"\)/);
  assert.match(stage, /data-mode=\{mode\}/);
  assert.match(stage, /aria-pressed=\{mode === "rain"\}/);
  assert.match(stage, /aria-pressed=\{mode === "clear"\}/);
  assert.match(stage, /雨夜/);
  assert.match(stage, /晴光/);
  assert.match(stage, /01 · XIAOMEI/);
  assert.match(stage, /home-neo-chinese-v1\.webp/);
  assert.doesNotMatch(stage, /three|WebGL|OrbitControls|home-neo-chinese-v2\.glb|idle-candd-24\.webp/);
});
