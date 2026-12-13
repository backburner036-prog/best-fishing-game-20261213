// Jala Senja — authored data tables: species, spots, gear, quests, weather.
// Every number the HUD, shop, map and album show comes from these tables.

export const RARITIES = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLOR = {
  Common: '#b8c7c9', Uncommon: '#7fd08a', Rare: '#57b6e8', Epic: '#c792ea', Legendary: '#ffc94d',
};

// [id, Indonesian name, English name, rarity, min kg, max kg, base coins, pull pattern, habitat, body colour, belly colour]
const RAW_SPECIES = [
  ['lele', 'Lele', 'Walking Catfish', 'Common', 0.3, 4.5, 18, 'deep', 'river', '#5a6672', '#aeb8ad'],
  ['nila', 'Nila', 'Nile Tilapia', 'Common', 0.2, 2.8, 16, 'steady', 'lake', '#7d8b74', '#d8dcb8'],
  ['mas', 'Ikan Mas', 'Common Carp', 'Common', 0.4, 6.0, 24, 'surge', 'lake', '#c99a3c', '#f2dc9b'],
  ['tawes', 'Tawes', 'Java Barb', 'Common', 0.2, 2.2, 15, 'dart', 'river', '#9db3a8', '#e6efdc'],
  ['bandeng', 'Bandeng', 'Milkfish', 'Common', 0.3, 4.0, 22, 'dart', 'mangrove', '#a9bfc4', '#eef4ef'],
  ['belanak', 'Belanak', 'Grey Mullet', 'Common', 0.2, 3.0, 17, 'steady', 'mangrove', '#8fa5a0', '#e2ead9'],
  ['kembung', 'Kembung', 'Indian Mackerel', 'Common', 0.1, 0.9, 14, 'dart', 'strait', '#4f7d9b', '#dfe9e4'],
  ['layang', 'Layang', 'Scad', 'Common', 0.1, 1.1, 13, 'dart', 'strait', '#6b93a8', '#e8f0e2'],
  ['teri', 'Teri Nasi', 'Anchovy', 'Common', 0.02, 0.2, 8, 'steady', 'lagoon', '#c7d3cf', '#ffffff'],
  ['baronang', 'Baronang', 'Rabbitfish', 'Common', 0.2, 1.8, 20, 'steady', 'reef', '#a8a06b', '#efe6b8'],
  ['ekor-kuning', 'Ekor Kuning', 'Yellowtail Fusilier', 'Common', 0.2, 1.6, 21, 'dart', 'reef', '#5d86b8', '#ffe28a'],
  ['gurame', 'Gurame', 'Giant Gourami', 'Uncommon', 0.6, 8.0, 46, 'surge', 'lake', '#8a6f4d', '#e8d3a8'],
  ['patin', 'Patin', 'Iridescent Shark Catfish', 'Uncommon', 0.8, 14.0, 52, 'deep', 'river', '#77879b', '#e6ecf2'],
  ['gabus', 'Gabus', 'Snakehead', 'Uncommon', 0.4, 5.5, 48, 'burst', 'river', '#5d6b4a', '#cfd6a4'],
  ['sidat', 'Sidat', 'Giant Mottled Eel', 'Uncommon', 0.5, 9.0, 58, 'spiral', 'river', '#6b5a44', '#cbb98f'],
  ['sembilang', 'Sembilang', 'Eeltail Catfish', 'Uncommon', 0.4, 4.2, 40, 'deep', 'mangrove', '#6e6257', '#d9cbb2'],
  ['botana', 'Botana', 'Surgeonfish', 'Uncommon', 0.3, 2.4, 44, 'dart', 'reef', '#3d6fb8', '#ffd94d'],
  ['kakatua', 'Kakatua', 'Parrotfish', 'Uncommon', 0.4, 4.8, 50, 'burst', 'reef', '#3fae8a', '#b8f0d0'],
  ['tongkol', 'Tongkol', 'Mackerel Tuna', 'Uncommon', 0.8, 8.5, 62, 'burst', 'strait', '#46688c', '#dbe7ee'],
  ['cakalang', 'Cakalang', 'Skipjack Tuna', 'Uncommon', 1.0, 11.0, 68, 'burst', 'deep', '#3f6488', '#e2ebf0'],
  ['kakap', 'Kakap Putih', 'Barramundi', 'Rare', 1.2, 18.0, 130, 'surge', 'mangrove', '#9db4b5', '#f4f6e8'],
  ['kerapu', 'Kerapu', 'Coral Grouper', 'Rare', 0.8, 12.0, 145, 'deep', 'reef', '#b85c48', '#f2c49b'],
  ['kuro', 'Kuro', 'Threadfin', 'Rare', 0.6, 7.5, 118, 'dart', 'mangrove', '#b8a86b', '#f6ecc0'],
  ['belida', 'Belida', 'Clown Knifefish', 'Rare', 0.5, 6.5, 125, 'spiral', 'lake', '#aab8c4', '#ffffff'],
  ['tuna', 'Tuna Sirip Kuning', 'Yellowfin Tuna', 'Rare', 3.0, 45.0, 210, 'burst', 'deep', '#2f5d8c', '#ffe28a'],
  ['pari', 'Pari Kembang', 'Spotted Eagle Ray', 'Rare', 2.0, 28.0, 175, 'surge', 'lagoon', '#5d6e8c', '#eef2f8'],
  ['jenaha', 'Jenaha', 'Mangrove Snapper', 'Rare', 0.7, 9.5, 132, 'burst', 'lagoon', '#c47a4a', '#f6d8a8'],
  ['arwana', 'Arwana Super Red', 'Super Red Arowana', 'Epic', 0.8, 6.0, 420, 'spiral', 'river', '#c43d2e', '#ffb08a'],
  ['napoleon', 'Napoleon', 'Humphead Wrasse', 'Epic', 4.0, 38.0, 460, 'surge', 'reef', '#3d8c7a', '#b8e8d8'],
  ['layaran', 'Layaran', 'Indo-Pacific Sailfish', 'Epic', 8.0, 55.0, 520, 'burst', 'deep', '#34548c', '#a8c8f0'],
  ['marlin', 'Marlin Biru', 'Blue Marlin', 'Epic', 20.0, 140.0, 680, 'burst', 'deep', '#274a7d', '#c8dcf2'],
  ['kerapu-sunu', 'Kerapu Sunu', 'Coral Trout', 'Epic', 0.9, 9.0, 395, 'deep', 'reef', '#d84a3d', '#ffd0a8'],
  ['banyu-biru', 'Banyu Biru', 'Banyu Biru, Lake Spirit', 'Legendary', 6.0, 30.0, 1500, 'spiral', 'lake', '#3d7ac4', '#bfe4ff'],
  ['ratna-segara', 'Ratna Segara', 'Ratna Segara, Reef Jewel', 'Legendary', 5.0, 26.0, 1800, 'surge', 'reef', '#c43d8c', '#ffd7ef'],
  ['guntur', 'Guntur Samudra', 'Guntur Samudra, Storm Herald', 'Legendary', 15.0, 80.0, 2200, 'burst', 'strait', '#4a3d8c', '#d8c8ff'],
  ['baruna', 'Baruna', 'BARUNA, Lord of the Dusk Tide', 'Legendary', 25.0, 120.0, 3000, 'legendary', 'deep', '#173a6e', '#ffc94d'],
];

export const SPECIES = RAW_SPECIES.map(([id, idName, enName, rarity, minKg, maxKg, baseCoins, pattern, habitat, color, belly]) => ({
  id, idName, enName, rarity, minKg, maxKg, baseCoins, pattern, habitat, color, belly,
  strength: { Common: 0.35, Uncommon: 0.55, Rare: 0.8, Epic: 1.1, Legendary: 1.45 }[rarity],
}));
export const speciesById = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

// 8 archipelago spots. pool = habitats that bite here; boat = boat tier needed.
export const SPOTS = [
  { id: 'toba', name: 'Lake Toba Caldera', biome: 'Volcanic lake', pool: ['lake', 'river'], boat: 0, x: 150, y: 300, note: 'Still dawn water over a drowned volcano. Banyu Biru wakes at dusk.' },
  { id: 'mahakam', name: 'Mahakam River Bend', biome: 'Jungle river', pool: ['river', 'lake'], boat: 0, x: 430, y: 250, note: 'Blackwater bends where the Super Red Arowana hunts.' },
  { id: 'seribu', name: 'Seribu Mangrove Maze', biome: 'Mangrove maze', pool: ['mangrove', 'lagoon'], boat: 0, x: 300, y: 430, note: 'Barramundi ambush the root channels on a falling tide.' },
  { id: 'sunda', name: 'Sunda Strait Rip', biome: 'Volcanic strait', pool: ['strait', 'deep'], boat: 1, x: 250, y: 540, note: 'A fast rip between two volcanoes. Storms call Guntur Samudra.' },
  { id: 'banda', name: 'Banda Sea Wall', biome: 'Deep blue wall', pool: ['deep', 'strait'], boat: 1, x: 760, y: 430, note: 'The shelf falls away. Yellowfin and sailfish patrol the edge.' },
  { id: 'raja-ampat', name: 'Raja Ampat Lagoon', biome: 'Karst lagoon', pool: ['reef', 'lagoon'], boat: 1, x: 980, y: 300, note: 'Limestone islets, glass water, a living reef below.' },
  { id: 'wakatobi', name: 'Wakatobi Reef Garden', biome: 'Coral garden', pool: ['reef', 'mangrove'], boat: 2, x: 640, y: 540, note: 'Coral trout and Ratna Segara guard the garden gates.' },
  { id: 'baruna-deep', name: 'Baruna Deep', biome: 'Legendary deep', pool: ['deep', 'reef'], boat: 2, x: 1080, y: 520, note: 'Open ocean beyond the last light. Baruna rises only in the Dusk Tide.' },
];
export const spotPool = (spot) => SPECIES.filter((s) => spot.pool.includes(s.habitat));

// 18 gear: 6 rods, 6 baits, 3 boats, 3 accessories.
export const GEAR = [
  { id: 'rod-bamboo', kind: 'Rod', name: 'Bamboo Rod', price: 0, effect: 'Reel power 1.0, honest and springy', power: 1.0, forgive: 0 },
  { id: 'rod-rattan', kind: 'Rod', name: 'Rattan Weaver Rod', price: 180, effect: 'Reel power 1.2, wider green zone', power: 1.2, forgive: 6 },
  { id: 'rod-teak', kind: 'Rod', name: 'Teak Deep Rod', price: 450, effect: 'Reel power 1.45, tames Rare fish', power: 1.45, forgive: 10 },
  { id: 'rod-ironwood', kind: 'Rod', name: 'Ironwood Ulin Rod', price: 950, effect: 'Reel power 1.7, line rarely snaps', power: 1.7, forgive: 16 },
  { id: 'rod-batik', kind: 'Rod', name: 'Mega Mendung Rod', price: 1800, effect: 'Reel power 2.0, dusk fish bite sooner', power: 2.0, forgive: 22 },
  { id: 'rod-baruna', kind: 'Rod', name: 'Baruna Bone Rod', price: 3500, effect: 'Reel power 2.4, built for the legendary', power: 2.4, forgive: 30 },
  { id: 'bait-rice', kind: 'Bait', name: 'Rice Bran Balls', price: 0, effect: 'Bites come at a steady pace', attract: 1.0, rare: 0 },
  { id: 'bait-shrimp', kind: 'Bait', name: 'River Shrimp', price: 90, effect: 'Bites 25% sooner', attract: 1.25, rare: 0.02 },
  { id: 'bait-crab', kind: 'Bait', name: 'Mangrove Crab', price: 240, effect: 'Bites sooner, Rare chance up', attract: 1.4, rare: 0.05 },
  { id: 'bait-squid', kind: 'Bait', name: 'Night Squid', price: 520, effect: 'Epic fish notice this bait', attract: 1.55, rare: 0.09 },
  { id: 'bait-gold', kind: 'Bait', name: 'Golden Anchovy', price: 1100, effect: 'Legendary shadows circle closer', attract: 1.7, rare: 0.14 },
  { id: 'bait-senja', kind: 'Bait', name: 'Senja Bloom Lure', price: 2200, effect: 'Glows only in the Dusk Tide', attract: 1.9, rare: 0.2 },
  { id: 'boat-canoe', kind: 'Boat', name: 'Dugout Canoe', price: 0, effect: 'Reaches lake, river and mangrove spots', tier: 0 },
  { id: 'boat-tanja', kind: 'Boat', name: 'Tanja Sail Perahu', price: 700, effect: 'Unlocks strait, deep wall and lagoon spots', tier: 1 },
  { id: 'boat-pinis', kind: 'Boat', name: 'Pinisi Ocean Schooner', price: 2000, effect: 'Unlocks every spot, including Baruna Deep', tier: 2 },
  { id: 'acc-hat', kind: 'Accessory', name: 'Woven Caping Hat', price: 120, effect: 'Hook window lasts longer', hook: 0.35 },
  { id: 'acc-lantern', kind: 'Accessory', name: 'Brass Storm Lantern', price: 380, effect: 'Night bites come sooner', hook: 0.2, night: 0.5 },
  { id: 'acc-amulet', kind: 'Accessory', name: 'Gunungan Amulet', price: 900, effect: 'Prices +15% at market', hook: 0.25, priceBonus: 0.15 },
];
export const gearById = Object.fromEntries(GEAR.map((g) => [g.id, g]));

// 24 quests / medals. metric reads a counter from game state.
export const QUESTS = [
  ['first-cast', 'First Cast', 'Catch your first fish', 'caught', 1, 30],
  ['ten-fish', 'Ten Before Breakfast', 'Catch 10 fish in total', 'caught', 10, 90],
  ['fifty-fish', 'Basket Filler', 'Catch 50 fish in total', 'caught', 50, 300],
  ['hundred-fish', 'Century of Scales', 'Catch 100 fish in total', 'caught', 100, 700],
  ['album-8', 'Album Opener', 'Record 8 different species', 'speciesSeen', 8, 120],
  ['album-18', 'Half the Archipelago', 'Record 18 different species', 'speciesSeen', 18, 350],
  ['album-36', 'Complete Album', 'Record all 36 species', 'speciesSeen', 36, 2000],
  ['rare-1', 'First Rare', 'Catch a Rare fish', 'rareCaught', 1, 100],
  ['epic-1', 'Epic Encounter', 'Catch an Epic fish', 'epicCaught', 1, 300],
  ['legend-1', 'Legend Touched', 'Catch any Legendary fish', 'legendCaught', 1, 1000],
  ['baruna', 'Lord of the Dusk Tide', 'Catch BARUNA himself', 'barunaCaught', 1, 3000],
  ['dusk-5', 'Dusk Hunter', 'Catch 5 fish during the Dusk Tide', 'duskCaught', 5, 250],
  ['dusk-15', 'Senja Devotee', 'Catch 15 fish during the Dusk Tide', 'duskCaught', 15, 650],
  ['rich-day', 'Golden Day', 'Earn 1,000 coins in one day', 'bestDayWorth', 1000, 400],
  ['rival-1', 'Beat the Rival', 'Out-earn the daily rival once', 'rivalWins', 1, 200],
  ['rival-5', 'Rival of Rivals', 'Out-earn the daily rival 5 times', 'rivalWins', 5, 800],
  ['spots-4', 'Four Shores', 'Fish at 4 different spots', 'spotsFished', 4, 180],
  ['spots-8', 'Every Shore', 'Fish at all 8 spots', 'spotsFished', 8, 600],
  ['heavy-10', 'Ten Kilo Club', 'Land a fish of 10 kg or more', 'heaviestKg', 10, 220],
  ['heavy-50', 'Half a Quintal', 'Land a fish of 50 kg or more', 'heaviestKg', 50, 900],
  ['storm-1', 'Storm Fisher', 'Catch a fish in a storm', 'stormCaught', 1, 260],
  ['night-5', 'Lantern Watch', 'Catch 5 fish at night', 'nightCaught', 5, 240],
  ['gear-6', 'Well Equipped', 'Own 6 pieces of gear', 'gearOwned', 6, 200],
  ['gear-18', 'Full Kit of the Archipelago', 'Own all 18 pieces of gear', 'gearOwned', 18, 1500],
].map(([id, name, desc, metric, target, reward]) => ({ id, name, desc, metric, target, reward }));

export const PHASES = [
  { id: 'dawn', name: 'Dawn', sky: ['#2e4a7d', '#e88a5a', '#ffd9a0'], sun: 0.16 },
  { id: 'day', name: 'Day', sky: ['#2f7fc4', '#7ec8e8', '#dff4f2'], sun: 0.5 },
  { id: 'dusk', name: 'DUSK TIDE', sky: ['#2a2356', '#c94a6e', '#ff9a4d'], sun: 0.84 },
  { id: 'night', name: 'Night', sky: ['#0b1030', '#1d2a52', '#33507a'], sun: 1.05 },
];
export const WEATHERS = [
  { id: 'clear', name: 'Clear', bite: 1.0, rare: 0 },
  { id: 'cloudy', name: 'Cloudy', bite: 1.15, rare: 0.02 },
  { id: 'rain', name: 'Rain', bite: 1.3, rare: 0.04 },
  { id: 'storm', name: 'Storm', bite: 0.85, rare: 0.1 },
];
export const RIVALS = [
  'Pak Wiryo of Toba', 'Sari the Swift', 'Old Man Darma', 'Nia Netweaver',
  'Captain Bimo', 'Rara of the Reefs', 'Joko Two-Rods', 'Mbah Seno',
];
export const PULL_LABEL = {
  steady: 'steady pull', dart: 'quick darts', burst: 'violent bursts', surge: 'long surges',
  deep: 'dives deep', spiral: 'spirals and rolls', legendary: 'LEGENDARY runs',
};
