import assert from "node:assert/strict";
import test from "node:test";

import { breed } from "./breed.ts";
import { suggestCrew, jobCandidates } from "./crew.ts";
import { flattenPlan, planBreeding, speciesTree } from "./plan.ts";
import { browsePals, browsePassives } from "./search.ts";
import { palTable } from "./table.ts";

test("图鉴检索按名字、属性和工作适性收窄", () => {
  const named = browsePals(palTable.pals, { q: "棉悠悠" });
  assert.equal(named[0]?.id, "SheepBall");
  const english = browsePals(palTable.pals, { q: "lamball" });
  assert.equal(english[0]?.id, "SheepBall");
  const numbered = browsePals(palTable.pals, { q: "1" });
  assert.equal(numbered.some((pal) => pal.id === "SheepBall"), true);
  const fire = browsePals(palTable.pals, { element: "Fire", job: "kindling", minRank: 2 });
  assert.ok(fire.length > 0);
  assert.ok(fire.every((pal) => pal.elements.includes("Fire") && (pal.work.kindling ?? 0) >= 2));
  assert.equal(fire.some((pal) => pal.id === "SheepBall"), false);
});

test("词条库能按效果、正负和有没有数字筛完整张表", () => {
  const all = browsePassives(palTable.passives, {});
  assert.equal(all.length, palTable.passives.length);
  const attack = browsePassives(palTable.passives, { stat: "attack", q: "传说" });
  assert.equal(attack.some((passive) => passive.id === "Legend"), true);
  const unparsed = browsePassives(palTable.passives, { tone: "unparsed" });
  assert.equal(unparsed.some((passive) => passive.id === "Nocturnal"), true);
  assert.ok(unparsed.every((passive) => passive.effects.length === 0));
  const negative = browsePassives(palTable.passives, { tone: "negative" });
  assert.ok(negative.length > 0);
  assert.ok(negative.every((passive) => passive.effects.some((effect) => effect.value < 0) && !passive.effects.some((effect) => effect.value > 0)));
  const missing = browsePassives(palTable.passives, { q: "不存在的词条zzzz" });
  assert.equal(missing.length, 0);
});

test("配种路线能从特殊组合展开，并且每一步真的配出写明的孩子", () => {
  const noct = speciesTree(palTable, "Baphomet_Dark", 4);
  const steps = flattenPlan(noct);
  assert.ok(steps.length >= 1);
  assert.equal(steps.at(-1)?.childId, "Baphomet_Dark");
  assert.equal(steps.at(-1)?.via, "special");
  for (const step of steps) {
    const result = breed(palTable, step.parents[0], step.parents[1]);
    assert.equal(result.ok, true);
    assert.equal(result.ok && result.children.some((child) => child.id === step.childId), true);
  }

  let checked = 0;
  for (const pal of palTable.pals) {
    if (pal.pool) continue;
    const chain = flattenPlan(speciesTree(palTable, pal.id, 4));
    if (chain.length < 2) continue;
    for (const step of chain) {
      const result = breed(palTable, step.parents[0], step.parents[1]);
      assert.equal(result.ok && result.children.some((child) => child.id === step.childId), true);
    }
    checked += 1;
    if (checked >= 8) break;
  }
  assert.ok(checked > 0, "至少有一只不在普通池的帕鲁需要两步以上");
});

test("目标词条会标出天生持有者，四条刚好继承的概率是 10%", () => {
  const plan = planBreeding(palTable, "PinkCat", ["Legend", "Rare", "CraftSpeed_up2", "Noukin"]);
  const legend = plan.passives.find((item) => item.id === "Legend");
  assert.ok(legend);
  assert.equal(legend.carrierIds.includes("JetDragon"), true);
  assert.equal(plan.leftIds.length + plan.rightIds.length, 4);
  assert.ok(Math.abs(plan.odds.exact - 0.1) < 1e-12);
  assert.ok(Math.abs(plan.cakeOdds.exact - 1) < 1e-12);
  assert.equal(plan.steps.at(-1)?.childId, "PinkCat");
  const unknown = planBreeding(palTable, "SheepBall", ["Nocturnal"]);
  assert.deepEqual(unknown.passives[0]?.carrierIds, []);
});

test("据点排班按适性从高到低挑人，每个工种至少一名，而且不重复", () => {
  const kindling = jobCandidates(palTable, "kindling");
  assert.ok(kindling.length > 3);
  for (let i = 1; i < kindling.length; i++) {
    const prev = kindling[i - 1];
    const next = kindling[i];
    assert.ok(prev && next);
    assert.ok(prev.rank > next.rank || (prev.rank === next.rank && prev.power >= next.power));
    assert.ok((palTable.byId.get(next.palId)?.work.kindling ?? 0) >= 1);
  }
  const crew = suggestCrew(palTable, [
    { job: "kindling", minRank: 2 },
    { job: "watering", minRank: 1 },
    { job: "generating", minRank: 1 },
    { job: "handcraft", minRank: 2 },
  ]);
  assert.equal(new Set(crew.slots.map((slot) => slot.palId)).size, crew.slots.length);
  for (const job of ["kindling", "watering", "generating", "handcraft"] as const) {
    const covered = crew.coverage.find((item) => item.job === job);
    assert.equal(covered?.requested, true);
    assert.equal(covered?.ok, true);
  }
});
