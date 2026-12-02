import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { homeNoteLine } from "./home-note.ts";

test("homepage summary stops on a whole clause, not mid-phrase", () => {
  const summary =
    "作者把 Grok Bot 当成设备与 IM 之间的中间件，后面还有入库说明和 Webhook 细节。";
  const line = homeNoteLine(summary);
  assert.equal(line, "作者把 Grok Bot 当成设备与 IM 之间的中间件");
  assert.equal(line.includes("…"), false);
  assert.equal(line.includes("Webhook"), false);
  assert.equal(line.includes("入库"), false);
});

test("a short sentence stays whole", () => {
  assert.equal(homeNoteLine("枪械、改枪码和主播。后面不读。"), "枪械、改枪码和主播");
});

test("the homepage does not explain the build to visitors", () => {
  const source = readFileSync(new URL("../../components/preview/media-gallery.tsx", import.meta.url), "utf8");
  const stage = readFileSync(new URL("../../components/preview/home-figure-stage.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(source, /不是新画的封面|三套动画|原图还没|笔记 ·|还没有文章/);
  assert.match(source, /最新动态/);
  assert.doesNotMatch(source, /<Tilt>/);
  assert.match(stage, /home-neo-chinese-v1\.webp/);
  assert.doesNotMatch(stage, /three|canvas|OrbitControls|拖动旋转|home-neo-chinese-v2\.glb/);
  assert.doesNotMatch(stage, /<Tilt>/);
  assert.match(source, /\/dafeiyu\?character=xiaomei/);
  assert.match(source, /<Magnetic/);
  assert.match(stage, /draggable=\{false\}/);
  assert.match(stage, /pointer-events-none/);
  assert.doesNotMatch(source + stage, /awm\.webp/);
  assert.doesNotMatch(source + stage, /idle-candd-24\.webp/);
  assert.match(stage, /object-contain/);
  assert.match(stage, /max-h-64/);
  assert.match(stage, /lg:max-h-\[52vh\]/);
  assert.doesNotMatch(stage, /h-44|object-fill|scale-y-/);
});
