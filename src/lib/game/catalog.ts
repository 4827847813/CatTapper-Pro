export type Species = "cat" | "dog" | "owl";
export type Rarity =
  | "common"
  | "uncommon"
  | "rare"
  | "epic"
  | "legendary"
  | "mythic"
  | "divine"
  | "secret";
export type Specialty = "income" | "team" | "research";

export type Animal = {
  id: string;
  species: Species;
  name: string;
  rarity: Rarity;
  role: string;
  trait: string;
  specialty: Specialty;
  income: number;
  power: number;
  mind: number;
  heart: number;
  pattern: string;
  accessory: string;
  lore: string;
};

export type EmpireCard = {
  id: string;
  category: string;
  name: string;
  desc: string;
  baseCost: number;
  basePph: number;
  requires: string | null;
};

export type BuildingDef = {
  id: string;
  name: string;
  kind: string;
  pph: number;
  cost: number;
  wood: number;
  stone: number;
  desc: string;
};

export type LocationDef = {
  id: string;
  name: string;
  biome: string;
  seconds: number;
  story: number;
  wood: number;
  stone: number;
  fish: number;
  spark: number;
  xp: number;
  lore: string;
};

export type Achievement = {
  id: string;
  metric: string;
  n: number;
  name: string;
  desc: string;
  reward: number;
};

export type TaskDef = {
  id: string;
  metric: string;
  target: number;
  title: string;
  cadence: "daily" | "weekly";
  reward: number;
};

export type MiniDef = {
  id: string;
  name: string;
  blurb: string;
  how: string;
  seconds: number;
};

export type League = { id: string; name: string; min: number };

const TRAITS = ["friendly", "calm", "energetic", "curious", "brave", "patient", "sly", "proud"] as const;
const PATTERNS = ["solid", "tuxedo", "tabby", "smoke", "spotted", "patched"] as const;
const ACCESSORIES = ["none", "scarf", "bell", "glasses", "cape", "medal", "satchel", "lantern", "ribbon", "collar"] as const;

const CATS = [
  "Millionaire", "Tycoon", "Samurai", "Ninja", "Astronaut", "Cyber", "Barista", "Chef", "Architect", "Banker",
  "DJ", "Painter", "Poet", "Sailor", "Pirate", "Sleuth", "Librarian", "Gardener", "Alchemist", "Knight",
  "Monk", "Night Noble", "Pharaoh", "Viking", "Cowboy", "Pilot", "Diver", "Miner", "Baker", "Tailor",
  "Conductor", "Illusionist", "Inventor", "Photographer", "Editor", "Diplomat", "Magistrate", "Surgeon", "Farmer", "Angler",
  "Blacksmith", "Glassblower", "Cartographer", "Botanist", "Perfumer", "Watchmaker", "Sommelier", "Curator", "Auctioneer", "Investor",
  "Landlord", "Founder", "Trader", "Archivist", "Patron", "Collector", "Novelist", "Sculptor", "Maestro", "Oracle",
];

const DOGS = [
  "Detective", "Explorer", "Automaton", "Knight", "Astronaut", "Royal", "Shepherd", "Racer", "Rescue", "Courier",
  "Firefighter", "Warden", "Guide", "Therapy", "Herder", "Musher", "Tracker", "Sentinel", "Boxer", "Sprinter",
  "Surfer", "Skier", "Diver", "Pilot", "Sailor", "Chef", "Baker", "Farmer", "Scientist", "Medic",
  "Teacher", "Coach", "Referee", "Violinist", "Drummer", "Singer", "Painter", "Sculptor", "Architect", "Engineer",
  "Mechanic", "Lineworker", "Carpenter", "Mason", "Prospector", "Ranger", "Biologist", "Geologist", "Archaeologist", "Historian",
  "Counsel", "Magistrate", "Mayor", "Envoy", "Marshal", "Admiral", "Quartermaster", "Scout", "Bard", "Crown",
];

const OWLS = [
  "Mage", "Professor", "Warrior", "Cosmic", "Gilded", "Ancient", "Librarian", "Astronomer", "Alchemist", "Oracle",
  "Sage", "Bard", "Healer", "Archivist", "Druid", "Runekeeper", "Chronomancer", "Herbalist", "Philosopher", "Mathematician",
  "Linguist", "Diplomat", "Scout", "Sentinel", "Eclipse", "Aurora", "Cartographer", "Warden", "Starwright", "Elder",
];

function rarityFor(i: number, n: number, secret: boolean): Rarity {
  if (secret) return "secret";
  const t = i / Math.max(1, n - 1);
  if (t < 0.34) return "common";
  if (t < 0.55) return "uncommon";
  if (t < 0.7) return "rare";
  if (t < 0.82) return "epic";
  if (t < 0.91) return "legendary";
  if (t < 0.97) return "mythic";
  return "divine";
}

const RARITY_MULT: Record<Rarity, number> = {
  common: 1,
  uncommon: 1.6,
  rare: 2.4,
  epic: 3.6,
  legendary: 5.5,
  mythic: 8,
  divine: 12,
  secret: 15,
};

function buildSpecies(species: Species, names: string[]): Animal[] {
  return names.map((name, i) => {
    const secret = i === names.length - 1;
    const rarity = rarityFor(i, names.length, secret);
    const specialty: Specialty =
      i % 7 === 0
        ? species === "cat"
          ? "team"
          : species === "dog"
            ? "research"
            : "income"
        : species === "cat"
          ? "income"
          : species === "dog"
            ? "team"
            : "research";
    const mult = RARITY_MULT[rarity];
    const bias = specialty === "income" ? 1.25 : specialty === "team" ? 0.85 : 0.95;
    return {
      id: `${species}-${i}`,
      species,
      name: `${name} ${species === "cat" ? "Cat" : species === "dog" ? "Hound" : "Owl"}`,
      rarity,
      role: name,
      trait: TRAITS[i % TRAITS.length],
      specialty,
      income: Math.round((12 + i * 1.7) * mult * bias),
      power: Math.round((8 + (i % 9) * 3) * (specialty === "team" ? 1.45 : 1) * Math.sqrt(mult)),
      mind: Math.round((8 + (i % 8) * 3) * (specialty === "research" ? 1.5 : 1) * Math.sqrt(mult)),
      heart: Math.round((8 + (i % 7) * 2) * (species === "cat" ? 1.25 : 1)),
      pattern: PATTERNS[i % PATTERNS.length],
      accessory: ACCESSORIES[(i * 3) % ACCESSORIES.length],
      lore:
        species === "cat"
          ? `${name} keeps the books, the brand, and the quiet profit of the hearth.`
          : species === "dog"
            ? `${name} runs the roads, the rescues, and the work a team cannot skip.`
            : `${name} reads the long weather and opens what the others cannot see.`,
    };
  });
}

export const ANIMALS: Animal[] = [
  ...buildSpecies("cat", CATS),
  ...buildSpecies("dog", DOGS),
  ...buildSpecies("owl", OWLS),
];

export const ANIMAL_BY_ID: Record<string, Animal> = Object.fromEntries(ANIMALS.map((a) => [a.id, a]));

const CATEGORIES: [string, string[]][] = [
  ["Business", ["Kiosk", "Stall", "Cafe cart", "Boutique", "Workshop", "Agency", "Firm", "House brand", "Holding", "Conglomerate"]],
  ["Realty", ["Plot", "Cottage", "Townhouse", "Inn", "Block", "Plaza", "Tower", "Estate", "District", "Sky holding"]],
  ["Technology", ["Workbench", "Circuit desk", "Lab bench", "Server nook", "Cloud rack", "Fiber line", "Chip fab", "Quantum desk", "Mesh grid", "Orbital link"]],
  ["Intelligence", ["Notebook model", "Classifier", "Assistant", "Trainer", "Cluster", "Reasoner", "Agent desk", "Foundation", "Council", "Hearth mind"]],
  ["Education", ["Primer", "Tutor", "Classroom", "Library", "Academy", "Scholarship", "Institute", "University", "Archive", "Grand lecture"]],
  ["Production", ["Bench", "Lathe", "Press", "Mill", "Assembly", "Foundry", "Plant", "Complex", "Megafactory", "Orbital yard"]],
  ["Finance", ["Jar", "Ledger", "Till", "Credit desk", "Exchange", "Fund", "Vault", "Clearing", "Reserve", "Sovereign fund"]],
  ["Restaurants", ["Kettle", "Noodle bar", "Bistro", "Bakery", "Tea house", "Grill", "Dining room", "Supper club", "Banquet", "Grand kitchen"]],
  ["Studios", ["Sketchbook", "Pixel desk", "Sound booth", "Indie studio", "Publisher", "Engine", "Live ops", "World team", "Franchise", "Mythic studio"]],
  ["Space", ["Telescope", "Hangar", "Probe", "Launch pad", "Satellite", "Station bay", "Shipyard", "Moon dock", "Ring habitat", "Star gate"]],
  ["Robotics", ["Gear kit", "Arm", "Walker", "Line robot", "Swarm", "Exosuit", "Forge bot", "Companion", "Foundry mind", "Titan frame"]],
  ["Logistics", ["Satchel", "Bicycle", "Van", "Depot", "Rail spur", "Harbor crane", "Air freight", "Night route", "World hub", "Instant lane"]],
  ["Agriculture", ["Herb bed", "Coop", "Orchard", "Mill field", "Greenhouse", "Fishery", "Terrace", "Seed vault", "Biome farm", "Sky pasture"]],
  ["Energy", ["Lantern", "Wheel", "Solar tile", "Turbine", "Battery", "Geothermal", "Grid", "Reactor", "Arc well", "Star lamp"]],
  ["Media", ["Pamphlet", "Press", "Radio", "Studio", "Network", "Archive reel", "Broadcast", "World feed", "Myth channel", "Signal crown"]],
];

export const EMPIRE: EmpireCard[] = [];
{
  let index = 0;
  for (let c = 0; c < CATEGORIES.length; c++) {
    const [category, names] = CATEGORIES[c];
    for (let i = 0; i < names.length; i++) {
      const id = `e-${c}-${i}`;
      const requires = i > 0 ? `e-${c}-${i - 1}` : c === 0 ? null : `e-${c - 1}-2`;
      EMPIRE.push({
        id,
        category,
        name: names[i],
        desc: `${names[i]} in ${category.toLowerCase()}. Level it to raise hourly income. Opens the next step in this branch.`,
        baseCost: Math.round(40 * Math.pow(index + 1, 1.72)),
        basePph: Math.round(6 * Math.pow(index + 1, 1.28)),
        requires,
      });
      index += 1;
    }
  }
}

export const EMPIRE_BY_ID: Record<string, EmpireCard> = Object.fromEntries(EMPIRE.map((c) => [c.id, c]));

const BUILDING_ROWS: [string, string, number, number, number, number, string][] = [
  ["Den", "home", 8, 40, 2, 0, "A first room with a warm floor."],
  ["Cottage", "home", 14, 90, 4, 1, "Two rooms and a stoop."],
  ["Townhouse", "home", 22, 160, 6, 2, "A narrow house on a shared wall."],
  ["Apartments", "home", 36, 280, 8, 4, "Homes stacked for new citizens."],
  ["Terrace", "home", 48, 420, 10, 5, "A row that shares one garden."],
  ["Loft", "home", 40, 360, 6, 6, "Work above, sleep below."],
  ["Manor", "home", 70, 800, 12, 10, "A house with a long table."],
  ["Spire residence", "home", 110, 1600, 14, 16, "Homes in the high quiet."],
  ["General store", "shop", 18, 120, 3, 1, "Dry goods and string."],
  ["Bookshop", "shop", 16, 140, 2, 2, "Paper, maps, and quiet."],
  ["Tailor", "shop", 20, 180, 3, 1, "Coats sized for every species."],
  ["Apothecary", "shop", 24, 220, 2, 3, "Herbs, oils, and bandages."],
  ["Market hall", "shop", 46, 520, 8, 6, "Stalls under one roof."],
  ["Night bazaar", "shop", 64, 900, 8, 8, "Trade after the lamps are lit."],
  ["Kettle cafe", "cafe", 15, 100, 2, 1, "Steam and small tables."],
  ["Garden cafe", "cafe", 22, 180, 3, 2, "Cups under the trees."],
  ["Station cafe", "cafe", 28, 260, 4, 3, "For travelers between routes."],
  ["Roof cafe", "cafe", 36, 400, 4, 5, "Wind, bread, and a view."],
  ["Noodle room", "food", 26, 240, 3, 2, "A fast bowl done properly."],
  ["Supper hall", "food", 40, 480, 6, 4, "Evening service for the block."],
  ["Fish kitchen", "food", 34, 360, 3, 3, "The catch, the same day."],
  ["Banquet house", "food", 72, 1100, 10, 8, "Feasts for clans and wins."],
  ["Teller", "bank", 30, 300, 2, 4, "A counter and a careful book."],
  ["Vault bank", "bank", 55, 760, 4, 10, "Stone, locks, and patience."],
  ["Clearing house", "bank", 80, 1400, 6, 12, "Settles the city's accounts."],
  ["Pocket park", "park", 6, 70, 1, 0, "A bench and two trees."],
  ["Orchard", "park", 12, 150, 2, 0, "Fruit for the neighborhood."],
  ["Pond garden", "park", 14, 180, 2, 2, "Still water, slower days."],
  ["Night garden", "park", 18, 240, 3, 2, "Pale flowers after dusk."],
  ["Crown park", "park", 28, 500, 6, 4, "The city's shared green."],
  ["Sawmill", "factory", 32, 280, 0, 2, "Turns timber into frames."],
  ["Kiln", "factory", 30, 300, 2, 4, "Brick and tile."],
  ["Workshop", "factory", 38, 420, 4, 4, "Tools for the other yards."],
  ["Foundry", "factory", 60, 860, 4, 10, "Metal for rails and docks."],
  ["Assembly", "factory", 74, 1200, 8, 8, "Parts become machines."],
  ["Primer school", "school", 10, 160, 3, 2, "First letters and maps."],
  ["Workshop school", "school", 16, 240, 4, 3, "Learn by making."],
  ["Conservatory", "school", 22, 360, 4, 4, "Music and careful hands."],
  ["Academy", "school", 34, 640, 6, 6, "A full course of study."],
  ["University", "university", 48, 980, 8, 8, "Research with a campus."],
  ["Grand college", "university", 66, 1500, 10, 10, "The city's long memory."],
  ["Field lab", "lab", 20, 260, 2, 3, "Tests close to the ground."],
  ["Observatory", "lab", 26, 420, 3, 6, "A dome for the night."],
  ["Research hall", "lab", 44, 820, 6, 8, "Benches, books, and sparks."],
  ["Deep lab", "lab", 70, 1600, 6, 14, "Work that needs thick walls."],
  ["Clock tower", "tower", 18, 300, 4, 8, "The block shares one time."],
  ["Bell tower", "tower", 16, 280, 4, 7, "Calls the city to gather."],
  ["Offices", "tower", 52, 900, 8, 10, "Ledgers with a view."],
  ["Sky court", "tower", 68, 1400, 8, 14, "Decisions above the roofs."],
  ["Crown spire", "tower", 96, 2200, 10, 18, "The tallest ordinary pride."],
  ["Airfield", "airport", 58, 1200, 8, 10, "A strip and a wind sock."],
  ["Grand terminal", "airport", 90, 2400, 12, 16, "Departures for the far biomes."],
  ["Jetty", "port", 24, 260, 4, 3, "A few boats and a ladder."],
  ["Harbor", "port", 50, 880, 8, 8, "Cranes and a customs desk."],
  ["Dry dock", "port", 62, 1300, 8, 12, "Hulls repaired in the air."],
  ["Launch pad", "space", 80, 2000, 6, 16, "The first vertical road."],
  ["Hangar bay", "space", 88, 2600, 10, 16, "Craft wait out of the weather."],
  ["Star dock", "space", 120, 4000, 12, 20, "A berth aimed past the moon."],
  ["Arc gate", "future", 40, 700, 4, 8, "A door that shortens a walk."],
  ["Bio dome", "future", 36, 760, 6, 6, "Weather under glass."],
  ["Lens tower", "future", 44, 980, 4, 10, "Light gathered and aimed."],
  ["Quiet reactor", "future", 100, 3200, 6, 18, "Heat without a chimney."],
  ["Sky bridge", "future", 30, 640, 6, 8, "Roofs joined for citizens."],
  ["Habitat ring", "future", 110, 4500, 12, 18, "A neighborhood off the ground."],
  ["Mythic spire", "future", 150, 7000, 14, 24, "The city decides to be seen from orbit."],
];

export const BUILDINGS: BuildingDef[] = BUILDING_ROWS.map((row, i) => ({
  id: `b-${i}`,
  name: row[0],
  kind: row[1],
  pph: row[2],
  cost: row[3],
  wood: row[4],
  stone: row[5],
  desc: row[6],
}));

export const BUILDING_BY_ID: Record<string, BuildingDef> = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));

const LOCATION_ROWS: [string, string, number, number, number, number, number, number, number, string][] = [
  ["Mosswood", "forest", 20, 0, 2, 0, 1, 0, 8, "Wet bark and a path you already trust."],
  ["Cedar ridge", "forest", 30, 0, 3, 1, 0, 0, 10, "Wind in high trees."],
  ["Quiet marsh", "forest", 40, 1, 1, 1, 2, 0, 12, "Reeds, frogs, and slow boots."],
  ["High pines", "forest", 50, 1, 4, 1, 0, 1, 14, "A cold smell of resin."],
  ["Chalk cliffs", "mountain", 45, 1, 1, 3, 0, 0, 14, "White stone over a grey sea."],
  ["Dune sea", "desert", 50, 1, 0, 2, 0, 1, 16, "Heat, tracks, and a buried jar."],
  ["Glass canyon", "desert", 70, 2, 0, 3, 0, 2, 18, "Sand fused into pale blades."],
  ["Salt flats", "desert", 60, 2, 0, 2, 1, 1, 16, "A horizon with no excuse."],
  ["Tide shelves", "ocean", 40, 1, 1, 1, 3, 0, 14, "Pools left by the tide."],
  ["Kelp road", "ocean", 70, 2, 0, 1, 4, 1, 18, "A current the boats already know."],
  ["Gull islands", "island", 55, 2, 2, 1, 3, 0, 16, "Nests, sheds, and a bell."],
  ["Sunken stairs", "ocean", 80, 3, 1, 2, 2, 2, 20, "Steps that continue underwater."],
  ["Old viaduct", "ruins", 50, 2, 2, 3, 0, 1, 16, "A road that forgot its city."],
  ["Lantern city", "ruins", 75, 3, 2, 2, 1, 2, 20, "Lamps still lit in empty streets."],
  ["Pale temple", "ruins", 90, 4, 1, 3, 0, 3, 24, "A floor that counts your steps."],
  ["Ice stair", "arctic", 70, 3, 1, 3, 1, 1, 20, "A climb that answers in echoes."],
  ["White harbor", "arctic", 80, 3, 2, 2, 3, 1, 22, "Ships locked in a bright quiet."],
  ["Ash fields", "volcano", 85, 4, 0, 4, 0, 2, 22, "Warm ground and grey snow."],
  ["Cinder caldera", "volcano", 110, 5, 0, 4, 0, 4, 28, "The rim of a sleeping kiln."],
  ["Relay station", "space", 90, 4, 1, 2, 0, 4, 26, "A dish pointed at nothing named yet."],
  ["Moon orchard", "space", 120, 5, 2, 2, 0, 5, 30, "Trees under a black sky."],
  ["Night archive", "fantasy", 100, 5, 1, 1, 0, 6, 30, "Shelves that rearrange when unread."],
  ["Second shore", "fantasy", 120, 6, 2, 2, 2, 4, 32, "A beach on the wrong side of a door."],
  ["Hollow world", "fantasy", 140, 6, 2, 3, 1, 6, 36, "Caverns with their own weather."],
  ["Hearth star", "space", 180, 7, 2, 3, 1, 8, 48, "The far light the city was built to reach."],
];

export const LOCATIONS: LocationDef[] = LOCATION_ROWS.map((row, i) => ({
  id: `loc-${i}`,
  name: row[0],
  biome: row[1],
  seconds: row[2],
  story: row[3],
  wood: row[4],
  stone: row[5],
  fish: row[6],
  spark: row[7],
  xp: row[8],
  lore: row[9],
}));

export const LOCATION_BY_ID: Record<string, LocationDef> = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));

export const LEAGUES: League[] = [
  { id: "stray", name: "Stray", min: 0 },
  { id: "hearth", name: "Hearth", min: 80 },
  { id: "prowler", name: "Prowler", min: 250 },
  { id: "hunter", name: "Hunter", min: 700 },
  { id: "alpha", name: "Alpha", min: 1800 },
  { id: "noble", name: "Noble", min: 4500 },
  { id: "baron", name: "Baron", min: 12000 },
  { id: "viscount", name: "Viscount", min: 30000 },
  { id: "count", name: "Count", min: 80000 },
  { id: "duke", name: "Duke", min: 200000 },
  { id: "prince", name: "Prince", min: 500000 },
  { id: "sovereign", name: "Sovereign", min: 1200000 },
];

export const MINIGAMES: MiniDef[] = [
  { id: "runner", name: "Cat Runner", blurb: "Jump the street.", how: "Tap to jump. Score is distance.", seconds: 30 },
  { id: "racing", name: "Dog Racing", blurb: "Hit the lane on time.", how: "Tap when the marker sits in the gate.", seconds: 25 },
  { id: "flight", name: "Owl Flight", blurb: "Stay between the trunks.", how: "Tap to rise. Release to fall.", seconds: 30 },
  { id: "minimerge", name: "Animal Merge", blurb: "A small board, a short clock.", how: "Tap two matching tiles to merge them.", seconds: 30 },
  { id: "fishing", name: "Cat Fishing", blurb: "Five casts.", how: "Tap while the bead is in the band.", seconds: 25 },
  { id: "memory", name: "Animal Memory", blurb: "Pairs, facedown.", how: "Flip two cards. Fewer moves score higher.", seconds: 40 },
  { id: "puzzle", name: "Cat Puzzle", blurb: "Slide the tiles home.", how: "Tap a tile beside the gap.", seconds: 50 },
  { id: "adventure", name: "Dog Adventure", blurb: "A short trail of choices.", how: "Pick the safer path at each fork.", seconds: 40 },
  { id: "academy", name: "Owl Academy", blurb: "Questions from the city.", how: "Answer five. Wrong ones cost the score.", seconds: 40 },
  { id: "football", name: "Animal Football", blurb: "Place the shot.", how: "Tap while the bar crosses the goal.", seconds: 25 },
  { id: "basketball", name: "Animal Basketball", blurb: "Release at the top.", how: "Tap as the ball reaches the mark.", seconds: 25 },
  { id: "space", name: "Space Explorer", blurb: "Drift and don't hit.", how: "Drag to move. Survive.", seconds: 25 },
  { id: "defense", name: "City Defense", blurb: "Tap the incoming marks.", how: "Clear marks before they land.", seconds: 25 },
  { id: "treasure", name: "Treasure Hunt", blurb: "Three caches in the grid.", how: "Open tiles. Fewer misses score higher.", seconds: 30 },
  { id: "farm", name: "Animal Farm", blurb: "Harvest on time.", how: "Tap a plot when it is ready, not early or late.", seconds: 25 },
  { id: "jump", name: "Cat Jump", blurb: "Bounce up the stacks.", how: "Tap to hop to the next ledge.", seconds: 30 },
  { id: "quiz", name: "Animal Quiz", blurb: "A second paper.", how: "Five different questions.", seconds: 40 },
  { id: "detective", name: "Dog Detective", blurb: "Three clues, one keeper.", how: "Read, then choose.", seconds: 40 },
  { id: "tower", name: "Animal Tower", blurb: "Drop the blocks true.", how: "Tap to drop. Alignment is the score.", seconds: 30 },
  { id: "boss", name: "Boss Battle", blurb: "A window, then a hit.", how: "Tap in the bright window. Misses cost you.", seconds: 30 },
];

type Pack = [string, string, number[]];

const ACH_PACKS: Pack[] = [
  ["taps", "Taps", [10, 25, 50, 100, 200, 400, 800, 1500, 3000, 6000, 12000, 25000, 50000, 100000]],
  ["earned", "Earned", [100, 500, 2000, 8000, 25000, 80000, 200000, 500000, 1000000, 2500000, 6000000, 15000000]],
  ["pets", "Companions", [1, 2, 3, 5, 8, 12, 18, 25, 35, 50]],
  ["empire", "Investments", [1, 2, 3, 5, 8, 12, 18, 25, 35, 50]],
  ["buildings", "Buildings", [1, 2, 3, 5, 8, 12, 16, 24]],
  ["merges", "Merges", [1, 3, 6, 12, 20, 35, 50, 80, 120, 200]],
  ["story", "Chapters", [1, 2, 3, 4, 5, 6, 7, 8]],
  ["expeditions", "Scouts", [1, 2, 4, 7, 12, 18, 25, 40]],
  ["friends", "Friends", [1, 2, 3, 5, 8, 12, 16, 24]],
  ["minigames", "Games played", [1, 3, 6, 12, 20, 35, 50, 80]],
  ["mail", "Parcels sent", [1, 2, 4, 8, 15, 30]],
  ["wins", "Bouts won", [1, 2, 4, 8, 15, 25, 40, 60]],
  ["level", "Keeper level", [2, 3, 4, 5, 7, 9, 12, 15, 18, 22]],
  ["pph", "Income", [50, 150, 400, 1000, 2500, 7000, 20000, 60000, 150000, 400000]],
  ["crits", "Critical taps", [1, 5, 15, 30, 60, 120, 250, 500]],
  ["collection", "Collection", [3, 8, 15, 25, 40, 60, 80, 100, 120, 150]],
  ["feeds", "Meals", [1, 5, 12, 25, 50, 100]],
  ["trains", "Training", [1, 5, 12, 25, 50, 100]],
  ["pass", "Pass", [2, 5, 10, 15, 20, 30]],
  ["days", "Days claimed", [1, 2, 3, 5, 7, 14, 21, 30]],
  ["power", "Tap training", [1, 3, 6, 10, 15, 20]],
  ["turbo", "Turbo", [1, 3, 8, 20, 40]],
  ["referrals", "Referrals", [1, 2, 5, 10, 25]],
  ["clan", "Clan", [1, 2, 3]],
  ["secrets", "Secrets", [1, 2, 3]],
  ["cosmetics", "Wardrobe", [1, 2, 3, 4]],
];

export const ACHIEVEMENTS: Achievement[] = ACH_PACKS.flatMap(([metric, label, values]) =>
  values.map((n, i) => ({
    id: `${metric}-${n}`,
    metric,
    n,
    name: `${label} ${i + 1}`,
    desc: `Reach ${n.toLocaleString("en-US")} ${label.toLowerCase()}.`,
    reward: Math.round(12 + Math.log10(n + 9) * 36 + i * 4),
  })),
);

const TASK_TIERS: [string, string, number[], "daily" | "weekly"][] = [
  ["taps", "Tap", [40, 90, 160, 300, 600, 1200], "daily"],
  ["merges", "Merge", [1, 2, 4, 8], "daily"],
  ["feeds", "Feed", [1, 2, 3, 5], "daily"],
  ["trains", "Train", [1, 2, 3], "daily"],
  ["builds", "Build or improve", [1, 2], "daily"],
  ["empire", "Invest", [1, 2, 3], "daily"],
  ["expeditions", "Scout", [1, 2], "daily"],
  ["minigames", "Play a game", [1, 2, 3], "daily"],
  ["wins", "Win a bout", [1, 2], "weekly"],
  ["mail", "Send a parcel", [1, 2], "weekly"],
  ["friends", "Add a friend", [1], "weekly"],
  ["earned", "Earn coins", [200, 800, 2500, 8000], "daily"],
  ["story", "Advance the story", [1], "weekly"],
  ["crits", "Land a critical tap", [1, 3, 8], "weekly"],
  ["power", "Upgrade tap power", [1, 2, 4], "weekly"],
  ["taps", "A long day of taps", [2000, 5000], "weekly"],
  ["merges", "A deep merge day", [12, 24], "weekly"],
  ["builds", "Raise more of the city", [3, 6], "weekly"],
  ["empire", "Deepen the firm", [4, 8], "weekly"],
  ["minigames", "Play often", [5, 8], "weekly"],
  ["expeditions", "Scout again", [3, 5], "weekly"],
];

export const TASKS: TaskDef[] = [];
for (const [metric, title, targets, cadence] of TASK_TIERS) {
  for (const target of targets) {
    TASKS.push({
      id: `${cadence}-${metric}-${target}`,
      metric,
      target,
      title: `${title}: ${target}`,
      cadence,
      reward: cadence === "daily" ? 30 + target : 80 + target,
    });
  }
}
for (const game of MINIGAMES) {
  TASKS.push({
    id: `weekly-play-${game.id}`,
    metric: `mini:${game.id}`,
    target: 1,
    title: `Play ${game.name}`,
    cadence: "weekly",
    reward: 70,
  });
}
for (const loc of LOCATIONS) {
  TASKS.push({
    id: `weekly-visit-${loc.id}`,
    metric: `visit:${loc.id}`,
    target: 1,
    title: `Scout ${loc.name}`,
    cadence: "weekly",
    reward: 60 + loc.story * 10,
  });
}

export const CODES: Record<string, number> = {
  MEOW: 250,
  NIGHT: 400,
  OWL: 350,
  HEARTH: 500,
};

export const COSMETICS: { id: string; name: string; cost: number; desc: string }[] = [
  { id: "scarf", name: "Hearth scarf", cost: 200, desc: "A knit worn by the starter pets." },
  { id: "bow", name: "Paper bow", cost: 350, desc: "Tied once, never ironic." },
  { id: "monocle", name: "Desk monocle", cost: 700, desc: "For reading ledgers and clues." },
  { id: "cape", name: "Short cape", cost: 1200, desc: "Weight in the shoulders, not the walk." },
];

export const CITIZENS: { id: string; name: string; species: Species; role: string; line: string }[] = [
  { id: "c-mira", name: "Mira", species: "cat", role: "Cafe keeper", line: "The kettle is on. Sit, then tell me the number." },
  { id: "c-bram", name: "Bram", species: "dog", role: "Harbor scout", line: "Tide's honest. People usually aren't. I'll still go with you." },
  { id: "c-ilio", name: "Ilio", species: "owl", role: "Night archivist", line: "I filed the storm. You may borrow the summary." },
  { id: "c-ness", name: "Ness", species: "dog", role: "Rescue lead", line: "Bring feed, not speeches." },
  { id: "c-silo", name: "Silo", species: "cat", role: "Market clerk", line: "Wood in the morning, stone after lunch." },
  { id: "c-veda", name: "Veda", species: "owl", role: "Route scholar", line: "The short path is rarely the first one drawn." },
  { id: "c-juno", name: "Juno", species: "dog", role: "Courier", line: "If it fits in a parcel, I will take it." },
  { id: "c-pico", name: "Pico", species: "cat", role: "Studio cat", line: "Ship the small game. Polish the tap." },
  { id: "c-orin", name: "Orin", species: "owl", role: "Starwright", line: "We are not late. The star is patient." },
  { id: "c-hollis", name: "Hollis", species: "dog", role: "Clan marshal", line: "Roles first. Shouting never stacked a wall." },
  { id: "c-anouk", name: "Anouk", species: "cat", role: "Bank teller", line: "I will count it twice and still be kind." },
  { id: "c-reed", name: "Reed", species: "owl", role: "Temple warden", line: "Walk the pale floor slowly." },
];

export const STORY: { title: string; body: string; need: string }[] = [
  { title: "A room and a name", body: "You wake with one animal and a coin that is only a coin. The city is a plot of dirt. Tap to prove the day has started.", need: "Tap 15 times." },
  { title: "The second bowl", body: "Hunger here is a mood, not a verdict. Feed your companion. Nobody vanishes if you are late.", need: "Feed a pet once." },
  { title: "Two into one", body: "Mira slides two identical animals together. They become one, taller. The board is yours.", need: "Merge once." },
  { title: "A stall", body: "Silo will not extend credit to a keeper with no stall. Buy the first business card.", need: "Own one empire card." },
  { title: "A roof", body: "Ilio marks the plot. A den is enough. The skyline can wait.", need: "Place one building." },
  { title: "Someone at the gate", body: "Citizens are not trophies. Add one, and read what they actually say.", need: "Add a citizen friend." },
  { title: "Out past the lamps", body: "Veda has a short route that fits before supper. Send a scout.", need: "Finish one expedition." },
  { title: "The long account", body: "Anouk closes the book. Points are a record of play, not a promise of money. Keep the hearth anyway.", need: "Reach keeper level 3." },
];

export const RARITY_COST: Record<Rarity, number> = {
  common: 80,
  uncommon: 260,
  rare: 900,
  epic: 2800,
  legendary: 9000,
  mythic: 28000,
  divine: 90000,
  secret: 0,
};
