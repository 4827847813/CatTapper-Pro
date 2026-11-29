import {
  ACHIEVEMENTS,
  ANIMAL_BY_ID,
  ANIMALS,
  BUILDING_BY_ID,
  BUILDINGS,
  CODES,
  COSMETICS,
  EMPIRE,
  EMPIRE_BY_ID,
  LEAGUES,
  LOCATION_BY_ID,
  LOCATIONS,
  RARITY_COST,
  STORY,
  TASKS,
  type Animal,
  type Species,
} from "./catalog.ts";

export type Quality = "low" | "medium" | "high" | "ultra";
export type Lang =
  | "en" | "uk" | "ru" | "es" | "de" | "fr" | "pt" | "it" | "tr" | "zh" | "ja" | "ko" | "ar" | "id" | "hi";

export type Pet = {
  uid: string;
  animalId: string;
  level: number;
  xp: number;
  mood: number;
  bond: number;
  energy: number;
};

export type MergeCell = { species: Species; level: number } | null;

export type Placed = { id: string; x: number; y: number; level: number };

export type Expedition = {
  id: string;
  petUid: string;
  locationId: string;
  endsAt: number;
  claimed: boolean;
};

export type Settings = {
  lang: Lang | "auto";
  quality: Quality | "auto";
  sound: boolean;
  haptics: boolean;
  shake: boolean;
  privacy: "public" | "friends" | "hidden";
  saferChat: boolean;
  allowTelegram: boolean;
};

export type Counters = {
  day: string;
  week: string;
  dayN: Record<string, number>;
  weekN: Record<string, number>;
  life: Record<string, number>;
};

export type Save = {
  v: 1;
  chosen: boolean;
  species: Species;
  coins: number;
  energy: number;
  energyMax: number;
  tapPower: number;
  regen: number;
  crit: number;
  combo: number;
  lastTapAt: number;
  tapsInWindow: number;
  tapWindowStart: number;
  profitPerHour: number;
  lastTick: number;
  totalTaps: number;
  totalEarned: number;
  pets: Pet[];
  secrets: string[];
  merge: MergeCell[];
  mergeSlots: number;
  autoMerge: boolean;
  empire: Record<string, number>;
  citySize: number;
  city: Placed[];
  clock: "day" | "night" | "auto";
  inventory: Record<string, number>;
  cosmetics: string[];
  equipped: string;
  npcFriends: string[];
  upgrades: { power: number; energy: number; regen: number; crit: number };
  tasksClaimed: Record<string, string>;
  achievements: Record<string, boolean>;
  story: number;
  expeditions: Expedition[];
  miniCooldown: Record<string, number>;
  tutorial: number;
  settings: Settings;
  codes: string[];
  dailyBoosts: { date: string; turbo: number; refill: number };
  turboUntil: number;
  passXp: number;
  passClaimed: number;
  suspicious: number;
  lastDaily: string;
  comboMarks: string[];
  counters: Counters;
  mailSentToday: { date: string; n: number };
  level: number;
};

export type Action =
  | { type: "tick" }
  | { type: "choose"; species: Species }
  | { type: "tap"; count: number }
  | { type: "upgrade"; kind: "power" | "energy" | "regen" | "crit" }
  | { type: "turbo" }
  | { type: "refill" }
  | { type: "buyAnimal"; id: string }
  | { type: "feed"; uid: string }
  | { type: "play"; uid: string }
  | { type: "train"; uid: string }
  | { type: "spawn" }
  | { type: "merge"; a: number; b: number }
  | { type: "buySlot" }
  | { type: "buyAuto" }
  | { type: "autoMerge" }
  | { type: "buyEmpire"; id: string }
  | { type: "place"; id: string; x: number; y: number }
  | { type: "upgradeBuilding"; x: number; y: number }
  | { type: "expandCity" }
  | { type: "setClock"; clock: "day" | "night" | "auto" }
  | { type: "buyResource"; kind: string; n: number }
  | { type: "sellResource"; kind: string; n: number }
  | { type: "startExpedition"; uid: string; locationId: string }
  | { type: "claimExpedition"; id: string }
  | { type: "battle"; choices: Array<"strike" | "guard" | "skill">; foe: string }
  | { type: "finishMini"; id: string; score: number; ms: number }
  | { type: "claimTask"; id: string }
  | { type: "claimAchievement"; id: string }
  | { type: "claimDaily" }
  | { type: "markCombo"; id: string }
  | { type: "redeemCode"; code: string }
  | { type: "claimPass" }
  | { type: "settings"; patch: Partial<Settings> }
  | { type: "tutorial" }
  | { type: "npcFriend"; id: string }
  | { type: "equip"; id: string }
  | { type: "grantItem"; kind: string; n: number };

export type Fx = { text: string; amount?: number; crit?: boolean };
export type Result = { save: Save; error?: string; fx?: Fx };

const OFFLINE_CAP = 8 * 3600;
const PRICES: Record<string, number> = { fish: 8, feed: 12, wood: 6, stone: 7, spark: 30 };

function dayKey(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

function weekKey(now: number): string {
  const d = new Date(now);
  const one = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((now - one.getTime()) / 86400000 + one.getUTCDay() + 1) / 7);
  return `${d.getUTCFullYear()}-W${week}`;
}

function emptyCounters(now: number): Counters {
  return { day: dayKey(now), week: weekKey(now), dayN: {}, weekN: {}, life: {} };
}

export function createSave(now: number): Save {
  return {
    v: 1,
    chosen: false,
    species: "cat",
    coins: 0,
    energy: 800,
    energyMax: 800,
    tapPower: 1,
    regen: 2,
    crit: 0.04,
    combo: 0,
    lastTapAt: 0,
    tapsInWindow: 0,
    tapWindowStart: now,
    profitPerHour: 0,
    lastTick: now,
    totalTaps: 0,
    totalEarned: 0,
    pets: [],
    secrets: [],
    merge: Array.from({ length: 9 }, () => null),
    mergeSlots: 9,
    autoMerge: false,
    empire: {},
    citySize: 4,
    city: [],
    clock: "auto",
    inventory: { fish: 2, feed: 4, wood: 8, stone: 4, spark: 0 },
    cosmetics: [],
    equipped: "",
    npcFriends: [],
    upgrades: { power: 0, energy: 0, regen: 0, crit: 0 },
    tasksClaimed: {},
    achievements: {},
    story: 0,
    expeditions: [],
    miniCooldown: {},
    tutorial: 0,
    settings: {
      lang: "auto",
      quality: "auto",
      sound: true,
      haptics: true,
      shake: true,
      privacy: "friends",
      saferChat: false,
      allowTelegram: false,
    },
    codes: [],
    dailyBoosts: { date: dayKey(now), turbo: 3, refill: 3 },
    turboUntil: 0,
    passXp: 0,
    passClaimed: 0,
    suspicious: 0,
    lastDaily: "",
    comboMarks: [],
    counters: emptyCounters(now),
    mailSentToday: { date: dayKey(now), n: 0 },
    level: 1,
  };
}

function addCount(save: Save, key: string, n: number, now: number) {
  rollCounters(save, now);
  save.counters.life[key] = (save.counters.life[key] ?? 0) + n;
  save.counters.dayN[key] = (save.counters.dayN[key] ?? 0) + n;
  save.counters.weekN[key] = (save.counters.weekN[key] ?? 0) + n;
}

function rollCounters(save: Save, now: number) {
  const d = dayKey(now);
  const w = weekKey(now);
  if (save.counters.day !== d) {
    save.counters.day = d;
    save.counters.dayN = {};
    save.comboMarks = [];
  }
  if (save.counters.week !== w) {
    save.counters.week = w;
    save.counters.weekN = {};
  }
}

function pay(save: Save, cost: number): boolean {
  if (save.coins < cost) return false;
  save.coins -= cost;
  return true;
}

function earn(save: Save, amount: number) {
  const n = Math.max(0, amount);
  save.coins += n;
  save.totalEarned += n;
}

export function upgradeCost(kind: Save["upgrades"] extends infer U ? keyof U : never, level: number): number {
  const base = { power: 25, energy: 30, regen: 45, crit: 160 }[kind];
  const growth = { power: 1.42, energy: 1.4, regen: 1.5, crit: 1.72 }[kind];
  return Math.round(base * Math.pow(growth, level));
}

export function empireLevelCost(cardId: string, nextLevel: number): number {
  const card = EMPIRE_BY_ID[cardId];
  if (!card) return 0;
  return Math.round(card.baseCost * Math.pow(1.62, nextLevel - 1));
}

export function recompute(save: Save) {
  let pph = 0;
  for (const pet of save.pets) {
    const animal = ANIMAL_BY_ID[pet.animalId];
    if (!animal) continue;
    const mood = 0.7 + (pet.mood / 100) * 0.5;
    pph += animal.income * (1 + (pet.level - 1) * 0.18) * mood;
  }
  for (const [id, level] of Object.entries(save.empire)) {
    const card = EMPIRE_BY_ID[id];
    if (card && level > 0) pph += card.basePph * level;
  }
  for (const placed of save.city) {
    const def = BUILDING_BY_ID[placed.id];
    if (def) pph += def.pph * placed.level;
  }
  save.profitPerHour = Math.round(pph);
  save.level = 1 + Math.floor(Math.sqrt(save.totalTaps / 12));
}

function tick(save: Save, now: number) {
  let dt = (now - save.lastTick) / 1000;
  if (!Number.isFinite(dt) || dt < 0) dt = 0;
  if (dt > OFFLINE_CAP) dt = OFFLINE_CAP;
  if (dt > 0) {
    const gained = save.profitPerHour * (dt / 3600);
    if (gained > 0) earn(save, gained);
    save.energy = Math.min(save.energyMax, save.energy + save.regen * dt);
    const moodLoss = dt / 600;
    if (moodLoss > 0) {
      for (const pet of save.pets) {
        pet.mood = Math.max(25, pet.mood - moodLoss);
        pet.energy = Math.min(100, pet.energy + dt / 30);
      }
    }
  }
  save.lastTick = now;
  const date = dayKey(now);
  if (save.dailyBoosts.date !== date) save.dailyBoosts = { date, turbo: 3, refill: 3 };
  if (save.mailSentToday.date !== date) save.mailSentToday = { date, n: 0 };
  rollCounters(save, now);
  const have = new Set(save.pets.map((p) => p.animalId));
  if (save.story >= 6 && save.totalTaps >= 80 && save.pets.length >= 3) {
    for (const species of ["cat", "dog", "owl"] as Species[]) {
      const secret = ANIMALS.find((a) => a.species === species && a.rarity === "secret");
      if (secret && !have.has(secret.id) && !save.secrets.includes(secret.id)) {
        save.secrets.push(secret.id);
        save.pets.push({
          uid: `sec-${species}`,
          animalId: secret.id,
          level: 1,
          xp: 0,
          mood: 80,
          bond: 10,
          energy: 100,
        });
        addCount(save, "secrets", 1, now);
        addCount(save, "pets", 1, now);
      }
    }
  }
}

function storyReady(save: Save): boolean {
  const step = save.story;
  if (step >= STORY.length) return false;
  if (step === 0) return save.totalTaps >= 15;
  if (step === 1) return (save.counters.life.feeds ?? 0) >= 1;
  if (step === 2) return (save.counters.life.merges ?? 0) >= 1;
  if (step === 3) return Object.keys(save.empire).length >= 1;
  if (step === 4) return save.city.length >= 1;
  if (step === 5) return save.npcFriends.length >= 1;
  if (step === 6) return (save.counters.life.expeditions ?? 0) >= 1;
  if (step === 7) return save.level >= 3;
  return false;
}

function metricValue(save: Save, metric: string): number {
  if (metric === "taps") return save.totalTaps;
  if (metric === "earned") return save.totalEarned;
  if (metric === "pets") return save.pets.length;
  if (metric === "empire") return Object.values(save.empire).reduce((s, n) => s + n, 0);
  if (metric === "buildings") return save.city.length;
  if (metric === "level") return save.level;
  if (metric === "pph") return save.profitPerHour;
  if (metric === "collection") return new Set(save.pets.map((p) => p.animalId)).size;
  if (metric === "story") return save.story;
  if (metric === "pass") return passLevel(save);
  if (metric === "referrals") return save.counters.life.referrals ?? 0;
  if (metric === "clan") return save.counters.life.clan ?? 0;
  return save.counters.life[metric] ?? 0;
}

export function passLevel(save: Save): number {
  return Math.min(30, Math.floor(save.passXp / 80));
}

export function airdropScore(save: Save, referrals: number): number {
  const empireLevels = Object.values(save.empire).reduce((s, n) => s + n, 0);
  const ach = Object.values(save.achievements).filter(Boolean).length;
  return Math.round(
    save.totalTaps * 0.02 +
      save.totalEarned * 0.001 +
      save.pets.length * 25 +
      empireLevels * 10 +
      save.city.length * 15 +
      ach * 20 +
      referrals * 50 +
      passLevel(save) * 10 +
      Math.min(save.profitPerHour, 100000) * 0.01,
  );
}

export function leagueFor(pph: number) {
  let cur = LEAGUES[0];
  for (const league of LEAGUES) if (pph >= league.min) cur = league;
  return cur;
}

export function teamPower(save: Save): number {
  let power = 4;
  const species = new Set<Species>();
  for (const pet of save.pets) {
    const animal = ANIMAL_BY_ID[pet.animalId];
    if (!animal) continue;
    species.add(animal.species);
    const mood = 0.55 + pet.mood / 220;
    power += (animal.power * 0.7 + animal.heart * 0.3) * pet.level * mood;
  }
  if (species.size === 3) power *= 1.15;
  return power;
}

function findPet(save: Save, uid: string): Pet | undefined {
  return save.pets.find((p) => p.uid === uid);
}

export function applyAction(input: Save, action: Action, now: number, rng: () => number): Result {
  const save = structuredClone(input);
  if (save.v !== 1) return { save: input, error: "Save version mismatch." };
  tick(save, now);
  let fx: Fx | undefined;
  let error: string | undefined;

  const fail = (message: string): Result => {
    recompute(save);
    return { save, error: message };
  };

  switch (action.type) {
    case "tick":
      break;
    case "choose": {
      if (save.chosen) return fail("Already chosen.");
      if (action.species !== "cat" && action.species !== "dog" && action.species !== "owl") return fail("Unknown species.");
      save.chosen = true;
      save.species = action.species;
      const starter = ANIMALS.find((a) => a.species === action.species && a.rarity === "common");
      if (starter) {
        save.pets.push({ uid: `pet-${starter.id}`, animalId: starter.id, level: 1, xp: 0, mood: 80, bond: 8, energy: 100 });
        addCount(save, "pets", 1, now);
      }
      save.merge[0] = { species: action.species, level: 1 };
      fx = { text: "The hearth is yours." };
      break;
    }
    case "tap": {
      const count = Math.max(1, Math.min(8, Math.floor(action.count) || 1));
      if (now - save.tapWindowStart > 1000) {
        save.tapWindowStart = now;
        save.tapsInWindow = 0;
      }
      if (save.tapsInWindow + count > 18) {
        save.suspicious += 1;
        return fail("Too fast.");
      }
      const turbo = now < save.turboUntil;
      const cost = turbo ? 0.5 : 1;
      let spent = 0;
      let gained = 0;
      let crits = 0;
      for (let i = 0; i < count; i++) {
        if (save.energy < cost) break;
        save.energy -= cost;
        spent += 1;
        save.combo = now - save.lastTapAt < 900 ? Math.min(40, save.combo + 1) : 1;
        save.lastTapAt = now;
        const mult = 1 + Math.min(10, save.combo) * 0.05;
        const isCrit = rng() < save.crit;
        const gain = save.tapPower * mult * (isCrit ? 8 : 1) * (turbo ? 2 : 1);
        gained += gain;
        if (isCrit) crits += 1;
      }
      if (spent === 0) return fail("No energy.");
      save.tapsInWindow += spent;
      save.totalTaps += spent;
      earn(save, gained);
      save.passXp += spent;
      addCount(save, "taps", spent, now);
      if (crits) addCount(save, "crits", crits, now);
      fx = { text: crits ? "Critical" : `+${Math.round(gained)}`, amount: gained, crit: crits > 0 };
      break;
    }
    case "upgrade": {
      const level = save.upgrades[action.kind];
      if (action.kind === "crit" && save.crit >= 0.3) return fail("Critical chance is capped.");
      const cost = upgradeCost(action.kind, level);
      if (!pay(save, cost)) return fail("Not enough coins.");
      save.upgrades[action.kind] = level + 1;
      if (action.kind === "power") save.tapPower += 1;
      if (action.kind === "energy") save.energyMax += 150;
      if (action.kind === "regen") save.regen = Math.round((save.regen + 0.45) * 100) / 100;
      if (action.kind === "crit") save.crit = Math.min(0.3, Math.round((save.crit + 0.015) * 1000) / 1000);
      addCount(save, action.kind === "power" ? "power" : action.kind, 1, now);
      fx = { text: "Upgraded" };
      break;
    }
    case "turbo": {
      if (save.dailyBoosts.turbo <= 0) return fail("No free turbo left today.");
      save.dailyBoosts.turbo -= 1;
      save.turboUntil = now + 20000;
      addCount(save, "turbo", 1, now);
      fx = { text: "Turbo" };
      break;
    }
    case "refill": {
      if (save.dailyBoosts.refill <= 0) return fail("No free refill left today.");
      save.dailyBoosts.refill -= 1;
      save.energy = save.energyMax;
      fx = { text: "Energy restored" };
      break;
    }
    case "buyAnimal": {
      const animal = ANIMAL_BY_ID[action.id];
      if (!animal) return fail("Unknown animal.");
      if (animal.rarity === "secret") return fail("Secrets are found, not bought.");
      if (save.pets.some((p) => p.animalId === animal.id)) return fail("Already in the collection.");
      const cost = RARITY_COST[animal.rarity];
      if (!pay(save, cost)) return fail("Not enough coins.");
      save.pets.push({
        uid: `pet-${animal.id}-${save.pets.length}`,
        animalId: animal.id,
        level: 1,
        xp: 0,
        mood: 70,
        bond: 4,
        energy: 100,
      });
      addCount(save, "pets", 1, now);
      fx = { text: animal.name };
      break;
    }
    case "feed": {
      const pet = findPet(save, action.uid);
      if (!pet) return fail("No such pet.");
      if ((save.inventory.feed ?? 0) < 1) return fail("No feed.");
      save.inventory.feed -= 1;
      pet.mood = Math.min(100, pet.mood + 22);
      pet.bond = Math.min(100, pet.bond + 3);
      addCount(save, "feeds", 1, now);
      fx = { text: "Fed" };
      break;
    }
    case "play": {
      const pet = findPet(save, action.uid);
      if (!pet) return fail("No such pet.");
      if (pet.energy < 8) return fail("Pet is resting.");
      pet.energy -= 8;
      pet.mood = Math.min(100, pet.mood + 12);
      pet.bond = Math.min(100, pet.bond + 5);
      pet.xp += 4;
      fx = { text: "Played" };
      break;
    }
    case "train": {
      const pet = findPet(save, action.uid);
      if (!pet) return fail("No such pet.");
      if (pet.energy < 12) return fail("Pet is resting.");
      pet.energy -= 12;
      pet.mood = Math.max(25, pet.mood - 4);
      pet.xp += 18;
      const need = pet.level * 40;
      if (pet.xp >= need && pet.level < 20) {
        pet.xp -= need;
        pet.level += 1;
      }
      addCount(save, "trains", 1, now);
      fx = { text: "Trained" };
      break;
    }
    case "spawn": {
      const empty = save.merge.findIndex((cell) => cell === null);
      if (empty < 0) return fail("Board is full.");
      const cost = 10 + save.merge.filter((cell) => cell && cell.level === 1).length * 8;
      if (!pay(save, cost)) return fail("Not enough coins.");
      save.merge[empty] = { species: save.species, level: 1 };
      fx = { text: "Spawned" };
      break;
    }
    case "merge": {
      if (action.a === action.b) return fail("Pick two cells.");
      const left = save.merge[action.a];
      const right = save.merge[action.b];
      if (!left || !right) return fail("Empty cell.");
      if (left.species !== right.species || left.level !== right.level) return fail("They don't match.");
      if (left.level >= 100) return fail("Max merge level.");
      save.merge[action.a] = { species: left.species, level: left.level + 1 };
      save.merge[action.b] = null;
      const bonus = Math.round(4 * Math.pow(1.35, left.level));
      earn(save, bonus);
      addCount(save, "merges", 1, now);
      fx = { text: `Merged ${left.level + 1}`, amount: bonus };
      break;
    }
    case "buySlot": {
      if (save.mergeSlots >= 25) return fail("Board is fully open.");
      const cost = 80 * (save.mergeSlots - 8);
      if (!pay(save, cost)) return fail("Not enough coins.");
      save.mergeSlots += 1;
      save.merge.push(null);
      fx = { text: "Slot opened" };
      break;
    }
    case "buyAuto": {
      if (save.autoMerge) return fail("Already owned.");
      if (!pay(save, 2500)) return fail("Not enough coins.");
      save.autoMerge = true;
      fx = { text: "Auto merge unlocked" };
      break;
    }
    case "autoMerge": {
      if (!save.autoMerge) return fail("Locked.");
      const index = new Map<string, number>();
      let merged = false;
      for (let i = 0; i < save.merge.length; i++) {
        const cell = save.merge[i];
        if (!cell || cell.level >= 100) continue;
        const key = `${cell.species}:${cell.level}`;
        const prev = index.get(key);
        if (prev === undefined) {
          index.set(key, i);
          continue;
        }
        save.merge[prev] = { species: cell.species, level: cell.level + 1 };
        save.merge[i] = null;
        earn(save, Math.round(4 * Math.pow(1.35, cell.level)));
        addCount(save, "merges", 1, now);
        merged = true;
        break;
      }
      if (!merged) return fail("No pair.");
      fx = { text: "Auto merged" };
      break;
    }
    case "buyEmpire": {
      const card = EMPIRE_BY_ID[action.id];
      if (!card) return fail("Unknown card.");
      const level = save.empire[card.id] ?? 0;
      if (level >= 10) return fail("Max level.");
      if (card.requires && (save.empire[card.requires] ?? 0) < 1) return fail("Locked by the tree.");
      const cost = empireLevelCost(card.id, level + 1);
      if (!pay(save, cost)) return fail("Not enough coins.");
      save.empire[card.id] = level + 1;
      addCount(save, "empire", 1, now);
      fx = { text: card.name };
      break;
    }
    case "place": {
      const def = BUILDING_BY_ID[action.id];
      if (!def) return fail("Unknown building.");
      if (action.x < 0 || action.y < 0 || action.x >= save.citySize || action.y >= save.citySize) return fail("Outside the plot.");
      if (save.city.some((b) => b.x === action.x && b.y === action.y)) return fail("Occupied.");
      if ((save.inventory.wood ?? 0) < def.wood || (save.inventory.stone ?? 0) < def.stone) return fail("Need materials.");
      if (!pay(save, def.cost)) return fail("Not enough coins.");
      save.inventory.wood -= def.wood;
      save.inventory.stone -= def.stone;
      save.city.push({ id: def.id, x: action.x, y: action.y, level: 1 });
      addCount(save, "builds", 1, now);
      fx = { text: def.name };
      break;
    }
    case "upgradeBuilding": {
      const placed = save.city.find((b) => b.x === action.x && b.y === action.y);
      if (!placed) return fail("Empty plot.");
      if (placed.level >= 5) return fail("Max floor.");
      const def = BUILDING_BY_ID[placed.id];
      if (!def) return fail("Unknown building.");
      const wood = def.wood * placed.level;
      const stone = def.stone * placed.level;
      const cost = Math.round(def.cost * placed.level * 1.4);
      if ((save.inventory.wood ?? 0) < wood || (save.inventory.stone ?? 0) < stone) return fail("Need materials.");
      if (!pay(save, cost)) return fail("Not enough coins.");
      save.inventory.wood -= wood;
      save.inventory.stone -= stone;
      placed.level += 1;
      addCount(save, "builds", 1, now);
      fx = { text: "Raised" };
      break;
    }
    case "expandCity": {
      if (save.citySize >= 8) return fail("The map is fully open.");
      const cost = 400 * (save.citySize - 3) ** 2;
      if (!pay(save, cost)) return fail("Not enough coins.");
      save.citySize += 1;
      fx = { text: "Plot expanded" };
      break;
    }
    case "setClock":
      save.clock = action.clock;
      break;
    case "buyResource": {
      const price = PRICES[action.kind];
      const n = Math.max(1, Math.min(20, Math.floor(action.n) || 1));
      if (!price) return fail("Unknown good.");
      if (!pay(save, price * n)) return fail("Not enough coins.");
      save.inventory[action.kind] = (save.inventory[action.kind] ?? 0) + n;
      fx = { text: "Bought" };
      break;
    }
    case "sellResource": {
      const price = PRICES[action.kind];
      const n = Math.max(1, Math.min(20, Math.floor(action.n) || 1));
      if (!price) return fail("Unknown good.");
      if ((save.inventory[action.kind] ?? 0) < n) return fail("Not enough goods.");
      save.inventory[action.kind] -= n;
      earn(save, Math.round(price * 0.6 * n));
      fx = { text: "Sold" };
      break;
    }
    case "startExpedition": {
      const pet = findPet(save, action.uid);
      const loc = LOCATION_BY_ID[action.locationId];
      if (!pet || !loc) return fail("Cannot scout.");
      if (save.story < loc.story) return fail("Story has not opened this place.");
      if (save.expeditions.some((e) => e.petUid === pet.uid && !e.claimed)) return fail("Already out.");
      if (pet.energy < 15) return fail("Pet is resting.");
      pet.energy -= 15;
      save.expeditions.push({
        id: `ex-${now}-${pet.uid}`,
        petUid: pet.uid,
        locationId: loc.id,
        endsAt: now + loc.seconds * 1000,
        claimed: false,
      });
      fx = { text: loc.name };
      break;
    }
    case "claimExpedition": {
      const trip = save.expeditions.find((e) => e.id === action.id);
      if (!trip || trip.claimed) return fail("Nothing to collect.");
      if (now < trip.endsAt) return fail("Still out.");
      const loc = LOCATION_BY_ID[trip.locationId];
      trip.claimed = true;
      if (loc) {
        save.inventory.wood = (save.inventory.wood ?? 0) + loc.wood;
        save.inventory.stone = (save.inventory.stone ?? 0) + loc.stone;
        save.inventory.fish = (save.inventory.fish ?? 0) + loc.fish;
        save.inventory.spark = (save.inventory.spark ?? 0) + loc.spark;
        const pet = findPet(save, trip.petUid);
        if (pet) {
          pet.xp += loc.xp;
          pet.bond = Math.min(100, pet.bond + 2);
        }
        addCount(save, `visit:${loc.id}`, 1, now);
      }
      addCount(save, "expeditions", 1, now);
      save.expeditions = save.expeditions.filter((e) => !e.claimed || e.endsAt > now - 86400000);
      fx = { text: "Scout returned" };
      break;
    }
    case "battle": {
      const choices = action.choices.slice(0, 5);
      if (choices.length < 3) return fail("Choose three commands.");
      if ((save.miniCooldown.battle ?? 0) > now) return fail("The arena is resting.");
      save.miniCooldown.battle = now + 15000;
      const power = teamPower(save);
      let seed = 0;
      for (const ch of action.foe) seed += ch.charCodeAt(0);
      const foe = power * (0.82 + (seed % 28) / 100);
      let hp = 40 + power;
      let ehp = 40 + foe;
      const mind = save.pets.reduce((s, p) => s + (ANIMAL_BY_ID[p.animalId]?.mind ?? 0), 0);
      for (const choice of choices) {
        if (choice === "strike") {
          ehp -= power * 0.42;
          hp -= foe * 0.34;
        } else if (choice === "guard") {
          hp -= foe * 0.12;
          ehp -= power * 0.16;
        } else {
          ehp -= power * 0.25 + mind * 0.08;
          hp -= foe * 0.2;
        }
      }
      const win = ehp <= hp;
      const reward = Math.round(win ? 30 + power * 0.8 : 8);
      earn(save, reward);
      if (win) addCount(save, "wins", 1, now);
      save.passXp += win ? 12 : 4;
      fx = { text: win ? "Bout won" : "Bout lost", amount: reward };
      break;
    }
    case "finishMini": {
      const def = action.id;
      const known = ["runner", "racing", "flight", "minimerge", "fishing", "memory", "puzzle", "adventure", "academy", "football", "basketball", "space", "defense", "treasure", "farm", "jump", "quiz", "detective", "tower", "boss"];
      if (!known.includes(def)) return fail("Unknown game.");
      const readyAt = save.miniCooldown[def] ?? 0;
      if (now < readyAt) return fail("Cooling down.");
      const ms = Math.max(1000, Math.min(90000, Math.floor(action.ms) || 1000));
      const score = Math.max(0, Math.min(5000, Math.floor(action.score) || 0));
      const perSec = score / (ms / 1000);
      if (perSec > 80) {
        save.suspicious += 1;
        return fail("Score rejected.");
      }
      const reward = Math.min(120, Math.round(score * 0.35));
      earn(save, reward);
      save.miniCooldown[def] = now + 20000;
      addCount(save, "minigames", 1, now);
      addCount(save, `mini:${def}`, 1, now);
      save.passXp += 6;
      fx = { text: `+${reward}`, amount: reward };
      break;
    }
    case "claimTask": {
      const task = TASKS.find((t) => t.id === action.id);
      if (!task) return fail("Unknown task.");
      const stamp = task.cadence === "daily" ? save.counters.day : save.counters.week;
      if (save.tasksClaimed[task.id] === stamp) return fail("Already claimed.");
      const have = task.cadence === "daily" ? (save.counters.dayN[task.metric] ?? 0) : (save.counters.weekN[task.metric] ?? 0);
      if (have < task.target) return fail("Not finished.");
      save.tasksClaimed[task.id] = stamp;
      earn(save, task.reward);
      save.passXp += task.cadence === "daily" ? 10 : 24;
      fx = { text: `+${task.reward}`, amount: task.reward };
      break;
    }
    case "claimAchievement": {
      const ach = ACHIEVEMENTS.find((a) => a.id === action.id);
      if (!ach) return fail("Unknown achievement.");
      if (save.achievements[ach.id]) return fail("Already claimed.");
      if (metricValue(save, ach.metric) < ach.n) return fail("Not finished.");
      save.achievements[ach.id] = true;
      earn(save, ach.reward);
      fx = { text: ach.name, amount: ach.reward };
      break;
    }
    case "claimDaily": {
      const date = dayKey(now);
      if (save.lastDaily === date) return fail("Already claimed today.");
      save.lastDaily = date;
      const reward = 40 + save.level * 5;
      earn(save, reward);
      save.inventory.feed = (save.inventory.feed ?? 0) + 1;
      addCount(save, "days", 1, now);
      fx = { text: `Daily +${reward}`, amount: reward };
      break;
    }
    case "markCombo": {
      const ids = dailyCombo(now);
      if (!ids.includes(action.id)) return fail("Not in today's combo.");
      if ((save.empire[action.id] ?? 0) < 1) return fail("You do not own this card.");
      if (!save.comboMarks.includes(action.id)) save.comboMarks.push(action.id);
      if (ids.every((id) => save.comboMarks.includes(id)) && !save.counters.dayN.comboPaid) {
        earn(save, 150);
        addCount(save, "comboPaid", 1, now);
        fx = { text: "Combo +150", amount: 150 };
      } else fx = { text: "Marked" };
      break;
    }
    case "redeemCode": {
      const code = action.code.trim().toUpperCase();
      const reward = CODES[code];
      if (!reward) return fail("Unknown code.");
      if (save.codes.includes(code)) return fail("Already used.");
      save.codes.push(code);
      earn(save, reward);
      fx = { text: `Code +${reward}`, amount: reward };
      break;
    }
    case "claimPass": {
      const level = passLevel(save);
      if (save.passClaimed >= level) return fail("Nothing to claim.");
      const reward = 25 + save.passClaimed * 8;
      save.passClaimed += 1;
      earn(save, reward);
      if (save.passClaimed === 5) save.inventory.feed += 3;
      if (save.passClaimed === 10 && !save.cosmetics.includes("scarf")) save.cosmetics.push("scarf");
      fx = { text: `Pass +${reward}`, amount: reward };
      break;
    }
    case "settings":
      save.settings = { ...save.settings, ...action.patch };
      break;
    case "tutorial":
      save.tutorial = Math.min(5, save.tutorial + 1);
      break;
    case "npcFriend": {
      if (save.npcFriends.includes(action.id)) return fail("Already added.");
      if (!action.id.startsWith("c-")) return fail("Unknown citizen.");
      save.npcFriends.push(action.id);
      addCount(save, "friends", 1, now);
      fx = { text: "Friend added" };
      break;
    }
    case "equip": {
      if (action.id && !save.cosmetics.includes(action.id) && !COSMETICS.some((c) => c.id === action.id && c.cost === 0)) {
        const item = COSMETICS.find((c) => c.id === action.id);
        if (!item) return fail("Unknown item.");
        if (!save.cosmetics.includes(item.id)) {
          if (!pay(save, item.cost)) return fail("Not enough coins.");
          save.cosmetics.push(item.id);
          addCount(save, "cosmetics", 1, now);
        }
      }
      save.equipped = action.id;
      fx = { text: "Equipped" };
      break;
    }
    case "grantItem": {
      const kind = action.kind;
      if (!["fish", "feed", "wood", "stone", "spark"].includes(kind)) return fail("Cannot gift that.");
      const n = Math.max(1, Math.min(5, Math.floor(action.n) || 1));
      save.inventory[kind] = (save.inventory[kind] ?? 0) + n;
      fx = { text: "Parcel received" };
      break;
    }
    default:
      return fail("Unknown action.");
  }

  if (storyReady(save)) {
    save.story += 1;
    earn(save, 25 + save.story * 10);
    addCount(save, "story", 1, now);
    fx = fx ?? { text: "Chapter advanced" };
  }
  recompute(save);
  return { save, error, fx };
}

export function dailyCombo(now: number): string[] {
  const day = Math.floor(now / 86400000);
  const pool = EMPIRE.slice(0, 24);
  const ids: string[] = [];
  let x = (day * 17 + 3) % 2147483647;
  while (ids.length < 3) {
    x = (x * 1103515245 + 12345) % 2147483647;
    const id = pool[x % pool.length].id;
    if (!ids.includes(id)) ids.push(id);
  }
  return ids;
}

export function boardTasks(now: number) {
  const day = Math.floor(now / 86400000);
  const pick = (cadence: "daily" | "weekly", n: number, salt: number) => {
    const copy = TASKS.filter((t) => t.cadence === cadence);
    let x = (day + salt) * 9301 + 49297;
    const out = [];
    while (out.length < n && copy.length) {
      x = (x * 9301 + 49297) % 233280;
      out.push(copy.splice(x % copy.length, 1)[0]);
    }
    return out;
  };
  return [...pick("daily", 6, 1), ...pick("weekly", 4, 9)];
}

export function formatNum(n: number): string {
  const v = Math.floor(Math.abs(n));
  const sign = n < 0 ? "-" : "";
  if (v < 1000) return sign + v.toString();
  if (v < 1_000_000) return sign + (v / 1000).toFixed(v < 10000 ? 2 : 1).replace(/\.0+$/, "") + "K";
  if (v < 1_000_000_000) return sign + (v / 1_000_000).toFixed(2).replace(/\.?0+$/, "") + "M";
  return sign + (v / 1_000_000_000).toFixed(2).replace(/\.?0+$/, "") + "B";
}

export function animalOf(id: string): Animal | undefined {
  return ANIMAL_BY_ID[id];
}

export function buildingDef(id: string) {
  return BUILDING_BY_ID[id];
}

export function locationDef(id: string) {
  return LOCATION_BY_ID[id];
}

export const RESOURCE_PRICE = PRICES;
export { BUILDINGS, LOCATIONS, EMPIRE };
