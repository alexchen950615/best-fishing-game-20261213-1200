// Stillwater — a day on the lake. All tuning, spots, times, species and gear live here.
// Names, art and rules are original: no commercial fishing game is copied.
export const W = 1280;
export const H = 800;
export const WATER_Y = 330;
export const DOCK_W = 210;
export const DAY_SECONDS = 150;
export const BITE_WINDOW = 1.15;

/** Where you fish: each spot has its own water, its own fish and its own bite pace. */
export const SPOTS = [
  { id: 'reed', name: 'Reed Bank', blurb: 'Shallow and weedy — quick bites, smaller fish', biteBase: 2.4, depth: 0.8, bonus: ['perch', 'carp', 'dart'] },
  { id: 'deep', name: 'Deep Pool', blurb: 'Cold dark water — slow bites, heavy fish', biteBase: 4.2, depth: 1.6, bonus: ['catfish', 'koi', 'king'] },
  { id: 'pier', name: 'Old Pier', blurb: 'Shade under the boards — a bit of everything', biteBase: 3.1, depth: 1.1, bonus: ['trout', 'eel', 'dart'] },
];

/** When you fish: dawn and dusk favour the rare ones, midday is steady. */
export const TIMES = [
  { id: 'dawn', name: 'Dawn', sky: ['#ffd9a0', '#ff9e7d', '#7fb2d9'], sun: '#fff3c4', rareBoost: 1.6, biteMul: 0.85 },
  { id: 'day', name: 'Midday', sky: ['#aee3ff', '#5fb2e8', '#2f7fb8'], sun: '#fff8d0', rareBoost: 1.0, biteMul: 1.0 },
  { id: 'dusk', name: 'Dusk', sky: ['#f7b267', '#c96f9b', '#4a3f78'], sun: '#ffb347', rareBoost: 1.5, biteMul: 0.9 },
];

/** The lake's fish. weightKg is the range a catch can weigh; value is coins per kilo. */
export const SPECIES = [
  { id: 'perch', name: 'Sun Perch', minKg: 0.2, maxKg: 0.9, value: 10, rarity: 0, pull: 0.35, stamina: 26, jump: 0.25, color: '#e8b23a', belly: '#f7e3a1', size: 34 },
  { id: 'carp', name: 'Mud Carp', minKg: 0.8, maxKg: 3.4, value: 8, rarity: 0, pull: 0.5, stamina: 34, jump: 0.15, color: '#b08954', belly: '#d9c49a', size: 48 },
  { id: 'dart', name: 'Silver Dart', minKg: 0.3, maxKg: 1.2, value: 18, rarity: 1, pull: 0.6, stamina: 30, jump: 0.5, color: '#c8d6e0', belly: '#ffffff', size: 40 },
  { id: 'trout', name: 'Ember Trout', minKg: 0.6, maxKg: 2.6, value: 22, rarity: 1, pull: 0.65, stamina: 38, jump: 0.55, color: '#d96a4a', belly: '#f2c9a0', size: 46 },
  { id: 'catfish', name: 'Mossback Catfish', minKg: 2.5, maxKg: 9.0, value: 20, rarity: 2, pull: 0.8, stamina: 55, jump: 0.1, color: '#5d6b52', belly: '#b9c4a8', size: 68 },
  { id: 'koi', name: 'Ghost Koi', minKg: 1.2, maxKg: 4.5, value: 40, rarity: 2, pull: 0.55, stamina: 44, jump: 0.45, color: '#f2f2f2', belly: '#ffffff', size: 56 },
  { id: 'eel', name: 'Moon Eel', minKg: 0.9, maxKg: 3.2, value: 34, rarity: 2, pull: 0.9, stamina: 48, jump: 0.35, color: '#3d4a6b', belly: '#8fa3c8', size: 60 },
  { id: 'king', name: 'Old Golden King', minKg: 6.0, maxKg: 14.0, value: 48, rarity: 3, pull: 1.0, stamina: 80, jump: 0.6, color: '#f0c040', belly: '#ffe9a8', size: 92 },
];

export const RARITY = [
  { name: 'Common', color: '#cfe8d4' },
  { name: 'Uncommon', color: '#9fd8ff' },
  { name: 'Rare', color: '#d3a6ff' },
  { name: 'Legendary', color: '#ffd76a' },
];

/** Gear you buy in the shop with the day's coins. Each has 3 levels. */
export const GEAR = [
  { id: 'rod', name: 'Stout Rod', desc: 'Stronger line — holds more tension before it snaps', costs: [40, 90, 180], effect: (lvl) => `line holds ${(1 + lvl * 0.35).toFixed(2)}x` },
  { id: 'reel', name: 'Brass Reel', desc: 'Reels faster — closes the distance on every turn', costs: [35, 80, 160], effect: (lvl) => `reel speed +${lvl * 25}%` },
  { id: 'bait', name: 'Spiced Bait', desc: 'Bites come sooner and the rare ones get curious', costs: [30, 70, 140], effect: (lvl) => `bites ${lvl * 20}% sooner` },
  { id: 'line', name: 'Long Line', desc: 'Cast farther out — deeper water, bigger fish', costs: [25, 60, 120], effect: (lvl) => `cast +${lvl * 90} ft` },
];

/** Castable water: from the end of the dock to the far shore. */
export function castRange(lineLvl) {
  return { min: 280, max: 620 + lineLvl * 90 };
}
