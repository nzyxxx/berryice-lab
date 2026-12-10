import assert from "node:assert/strict";
import test from "node:test";

import { breed, closestInPool, pairsFor } from "./breed.ts";
import { COMBOS } from "./data/combos.ts";
import { eggsPerSuccess, inheritanceOdds, uniquePassives } from "./inherit.ts";
import { combatStat, liveStats } from "./stats.ts";
import { createTable, palTable } from "./table.ts";
import type { PalRecord } from "./types.ts";
import { workEfficiency } from "./work.ts";

function fixture(partial: Partial<PalRecord> & Pick<PalRecord, "id" | "rank" | "pool">): PalRecord {
  return {
    name: partial.id,
    nameEn: partial.id,
    unnamed: false,
    dex: partial.dex ?? partial.rank,
    suffix: "",
    elements: [],
    male: 50,
    hp: 70,
    melee: 70,
    shot: 70,
    defense: 70,
    work: {},
    innate: [],
    nocturnal: false,
    size: "M",
    rarity: 1,
    food: 1,
    stomach: 100,
    saddle: false,
    travel: "none",
    partnerTitle: "",
    partnerText: "",
    skills: [],
    ...partial,
  };
}

test("同种相配保持种类，特殊组合压过公式", () => {
  const same = breed(palTable, "SheepBall", "SheepBall");
  assert.equal(same.ok && same.code, "same");
  assert.equal(same.ok && same.children[0]?.id, "SheepBall");

  const special = breed(palTable, "Baphomet", "GhostBeast");
  assert.equal(special.ok && special.code, "special");
  assert.deepEqual(special.ok ? special.children.map((child) => child.id) : [], ["Baphomet_Dark"]);

  const parents = palTable.byId.get("Baphomet");
  const other = palTable.byId.get("GhostBeast");
  assert.ok(parents && other);
  const target = Math.floor((parents.rank + other.rank + 1) / 2);
  const formula = closestInPool(palTable, target);
  assert.notEqual(formula?.pal.id, "Baphomet_Dark");

  const gendered = breed(palTable, "CatMage", "FoxMage");
  assert.equal(gendered.ok && gendered.children.length, 2);
  assert.match(gendered.ok ? gendered.message : "", /性别/);
});

test("普通后代取离目标阶级最近的可普通配种帕鲁，平局取更高阶级", () => {
  const lamb = palTable.byId.get("SheepBall");
  const cattiva = palTable.pals.find((pal) => pal.nameEn === "Cattiva");
  assert.ok(lamb && cattiva);
  const target = Math.floor((lamb.rank + cattiva.rank + 1) / 2);
  const expected = closestInPool(palTable, target);
  const result = breed(palTable, lamb.id, cattiva.id);
  assert.equal(result.ok && result.code, "formula");
  assert.equal(result.ok && result.children[0]?.id, expected?.pal.id);
  assert.equal(result.ok && result.children[0]?.targetRank, target);

  const table = createTable(
    [
      fixture({ id: "near-low", rank: 10, dex: 1, pool: true }),
      fixture({ id: "near-high", rank: 30, dex: 2, pool: true }),
      fixture({ id: "dad", rank: 0, dex: 3, pool: true }),
      fixture({ id: "mom", rank: 40, dex: 4, pool: true }),
      fixture({ id: "excluded", rank: 20, dex: 5, pool: false }),
    ],
    []
  );
  const tie = breed(table, "dad", "mom");
  assert.equal(tie.ok && tie.children[0]?.id, "near-high");
  assert.equal(tie.ok && tie.children[0]?.distance, 10);

  const missing = breed(palTable, "SheepBall", "NotAPal");
  assert.equal(missing.ok, false);
});

test("不在普通池里的帕鲁不会被公式选中，反向能查到特殊组合和同种", () => {
  const jet = palTable.byId.get("JetDragon");
  assert.equal(jet?.pool, false);
  const closest = closestInPool(palTable, jet?.rank ?? 0);
  assert.notEqual(closest?.pal.id, "JetDragon");
  const same = breed(palTable, "JetDragon", "JetDragon");
  assert.equal(same.ok && same.code, "same");

  let blocked = false;
  for (const combo of COMBOS) {
    const left = palTable.byId.get(combo.parents[0]);
    const right = palTable.byId.get(combo.parents[1]);
    if (!left || !right || left.id === right.id) continue;
    const target = Math.floor((left.rank + right.rank + 1) / 2);
    const formula = closestInPool(palTable, target);
    if (!formula || combo.children.includes(formula.pal.id)) continue;
    const result = breed(palTable, left.id, right.id);
    assert.equal(result.ok && result.code, "special");
    assert.equal(result.ok && combo.children.includes(result.children[0]?.id ?? ""), true);
    blocked = true;
    break;
  }
  assert.equal(blocked, true);

  const pairs = pairsFor(palTable, "Baphomet_Dark");
  assert.equal(pairs.ok, true);
  if (pairs.ok) {
    assert.equal(
      pairs.pairs.some((pair) => pair.code === "special" && pair.parents.includes("Baphomet") && pair.parents.includes("GhostBeast")),
      true
    );
    assert.equal(
      pairs.pairs.some((pair) => pair.code === "same" && pair.parents[0] === "Baphomet_Dark"),
      true
    );
  }
});

test("词条继承概率：父母去重，四条全中且不带随机是 10%，蛋糕把五选四变成 20%", () => {
  assert.deepEqual(uniquePassives(["Legend", "Rare"], ["Legend", "Artisan"]), ["Legend", "Rare", "Artisan"]);
  const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} vs ${expected}`);
  near(inheritanceOdds(4, 4, false).exact, 0.1);
  near(inheritanceOdds(2, 2, false).exact, 0.24);
  near(inheritanceOdds(3, 3, false).exact, 0.12);
  near(inheritanceOdds(1, 1, false).exact, 0.4);
  near(inheritanceOdds(5, 4, false).exact, 0.02);
  near(inheritanceOdds(5, 4, true).exact, 0.2);
  near(inheritanceOdds(6, 4, true).exact, 1 / 15);
  assert.equal(inheritanceOdds(4, 4, true).contains, 1);
  assert.equal(inheritanceOdds(2, 2, true).contains, 1);
  assert.equal(inheritanceOdds(2, 2, true).exact, 0);
  assert.equal(eggsPerSuccess(0.1), 10);
  const none = inheritanceOdds(0, 0, false);
  assert.equal(none.exact, 0.4);
  assert.equal(none.parentCounts[0], 1);
});

test("棉悠悠 80 级属性对得上公开区间，词条加在攻击和防御上，不加近战", () => {
  assert.equal(combatStat("hp", 70, 80, 0, 0, 0, 0), 3700);
  assert.equal(combatStat("hp", 70, 80, 100, 0, 0, 0), 4540);
  assert.equal(combatStat("attack", 70, 80, 0, 0, 0, 0), 520);
  assert.equal(combatStat("attack", 70, 80, 100, 0, 0, 0), 646);
  assert.equal(combatStat("defense", 70, 80, 0, 0, 0, 0), 470);
  assert.equal(combatStat("defense", 70, 80, 100, 0, 0, 0), 596);

  const lamb = palTable.byId.get("SheepBall");
  assert.ok(lamb);
  const plain = liveStats(palTable, lamb, {
    level: 80,
    iv: { hp: 0, attack: 0, defense: 0 },
    stars: 0,
    souls: { hp: 0, attack: 0, defense: 0 },
    passiveIds: [],
  });
  assert.deepEqual(
    plain.lines.map((line) => line.value),
    [3700, 520, 520, 470]
  );

  const legend = liveStats(palTable, lamb, {
    level: 80,
    iv: { hp: 100, attack: 100, defense: 100 },
    stars: 0,
    souls: { hp: 0, attack: 0, defense: 0 },
    passiveIds: ["Legend", "Legend", "Noukin", "Rare", "CraftSpeed_up2"],
  });
  const attack = legend.lines.find((line) => line.key === "attack")?.value;
  const melee = legend.lines.find((line) => line.key === "melee")?.value;
  const defense = legend.lines.find((line) => line.key === "defense")?.value;
  assert.equal(attack, combatStat("attack", 70, 80, 100, 0, 0, 20 + 30 + 15));
  assert.equal(melee, combatStat("attack", 70, 80, 100, 0, 0, 0));
  assert.equal(defense, combatStat("defense", 70, 80, 100, 0, 0, 20));
  assert.ok(legend.warnings.some((warning) => warning.includes("4")));

  const capped = liveStats(palTable, lamb, {
    level: 0,
    iv: { hp: -5, attack: 140, defense: 50 },
    stars: 9,
    souls: { hp: 0, attack: 0, defense: 0 },
    passiveIds: [],
  });
  assert.equal(capped.lines[0]?.value, combatStat("hp", 70, 1, 0, 4, 0, 0));
  assert.ok(capped.warnings.length > 0);
});

test("工作速度按 70 和词条相加，适性等级查表，浓缩加等级不加这 70", () => {
  const lamb = palTable.byId.get("SheepBall");
  assert.ok(lamb);
  const result = workEfficiency(palTable, lamb, {
    stars: 0,
    souls: 0,
    hard: "normal",
    passiveIds: ["CraftSpeed_up2", "PAL_CorporateSlave", "CraftSpeed_up1", "Rare"],
  });
  assert.equal(result.shownSpeed, 70 * 2.15);
  const hand = result.rows.find((row) => row.id === "handcraft");
  const kindling = result.rows.find((row) => row.id === "kindling");
  assert.equal(hand?.power, 50 * 2.15);
  assert.equal(kindling?.available, false);

  const starred = workEfficiency(palTable, lamb, {
    stars: 1,
    souls: 0,
    hard: "veryHard",
    passiveIds: ["CraftSpeed_up2"],
  });
  const starredHand = starred.rows.find((row) => row.id === "handcraft");
  const starredFire = starred.rows.find((row) => row.id === "kindling");
  assert.equal(starredHand?.rank, 2);
  assert.equal(starredHand?.power, 80 * 1.5 * 1.5);
  assert.equal(starredFire?.available, true);
  assert.equal(starredFire?.rank, 1);

  const trainer = workEfficiency(palTable, lamb, {
    stars: 0,
    souls: 10,
    hard: "hard",
    passiveIds: ["TrainerWorkSpeed_UP_1"],
  });
  assert.equal(trainer.shownSpeed, 70 * 1.3);
  assert.ok(trainer.warnings.some((warning) => warning.includes("玩家")));
});
