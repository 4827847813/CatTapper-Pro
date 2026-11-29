import assert from "node:assert/strict";
import test from "node:test";
import { ACHIEVEMENTS, ANIMALS, BUILDINGS, EMPIRE, LEAGUES, LOCATIONS, MINIGAMES, TASKS } from "./catalog.ts";
import { airdropScore, applyAction, createSave } from "./economy.ts";

test("catalog scale", () => {
  assert.equal(ANIMALS.filter((a) => a.species === "cat").length, 60);
  assert.equal(ANIMALS.filter((a) => a.species === "dog").length, 60);
  assert.equal(ANIMALS.filter((a) => a.species === "owl").length, 30);
  assert.equal(new Set(ANIMALS.map((a) => a.id)).size, 150);
  assert.equal(EMPIRE.length, 150);
  assert.equal(BUILDINGS.length, 65);
  assert.equal(LOCATIONS.length, 25);
  assert.equal(LEAGUES.length, 12);
  assert.equal(MINIGAMES.length, 20);
  assert.ok(ACHIEVEMENTS.length >= 200);
  assert.ok(TASKS.length >= 100);
});

test("taps spend energy and pay coins", () => {
  let save = createSave(1_000_000);
  save = applyAction(save, { type: "choose", species: "cat" }, 1_000_000, () => 0.9).save;
  const before = save.coins;
  const energy = save.energy;
  const result = applyAction(save, { type: "tap", count: 1 }, 1_000_500, () => 0.99);
  assert.equal(result.error, undefined);
  assert.ok(result.save.coins > before);
  assert.ok(result.save.energy < energy);
});

test("offline income is capped and ignores a rewound clock", () => {
  let save = createSave(0);
  save = applyAction(save, { type: "choose", species: "owl" }, 0, () => 0.5).save;
  save.profitPerHour = 1000;
  save.lastTick = 0;
  const capped = applyAction(save, { type: "tick" }, 100 * 3600 * 1000, () => 0.5);
  assert.ok(capped.save.coins < 9000);
  const rewound = applyAction(capped.save, { type: "tick" }, 0, () => 0.5);
  assert.ok(rewound.save.coins <= capped.save.coins + 1);
});

test("merge requires a match and gifts do not mint airdrop inputs", () => {
  let save = createSave(5_000);
  save = applyAction(save, { type: "choose", species: "dog" }, 5_000, () => 0.5).save;
  save.merge[1] = { species: "dog", level: 1 };
  save.coins = 0;
  save.totalEarned = 0;
  const merged = applyAction(save, { type: "merge", a: 0, b: 1 }, 5_000, () => 0.5);
  assert.equal(merged.error, undefined);
  assert.equal(merged.save.merge[0]?.level, 2);
  const before = airdropScore(merged.save, 0);
  const gifted = applyAction(merged.save, { type: "grantItem", kind: "fish", n: 3 }, 5_000, () => 0.5);
  assert.equal(airdropScore(gifted.save, 0), before);
  assert.equal(gifted.save.inventory.fish, (merged.save.inventory.fish ?? 0) + 3);
});

test("a burst inside the same second is refused", () => {
  let save = createSave(9_000);
  save = applyAction(save, { type: "choose", species: "cat" }, 9_000, () => 0.5).save;
  save.energy = 100;
  save.tapsInWindow = 18;
  save.tapWindowStart = 9_100;
  save.lastTick = 9_100;
  save.profitPerHour = 0;
  const before = save.coins;
  const burst = applyAction(save, { type: "tap", count: 1 }, 9_100, () => 0.5);
  assert.equal(burst.save.totalTaps, save.totalTaps);
  assert.ok(Math.abs(burst.save.coins - before) < 0.001);
  assert.ok(burst.error);
});
