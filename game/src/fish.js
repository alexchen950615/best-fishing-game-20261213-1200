// The fish: which species bites, how heavy it is, and how it fights on the line.
import { SPECIES, RARITY, SPOTS, TIMES } from './config.js';
import { pickWeighted } from './random.js';

/** Weight of a species when it bites at this spot and time of day. */
export function speciesWeight(species, spot, time, baitLvl) {
  let w = species.rarity === 0 ? 10 : species.rarity === 1 ? 5 : species.rarity === 2 ? 2.2 : 0.7;
  if (spot.bonus.includes(species.id)) w *= 1.9;
  if (species.rarity >= 2) w *= time.rareBoost;
  w *= 1 + baitLvl * 0.25;
  return w;
}

/** Roll the fish that takes the bait. */
export function rollFish(rng, spotId, timeId, baitLvl) {
  const spot = SPOTS.find((s) => s.id === spotId);
  const time = TIMES.find((t) => t.id === timeId);
  const species = pickWeighted(rng, SPECIES, (sp) => speciesWeight(sp, spot, time, baitLvl));
  const weightKg = species.minKg + rng() * (species.maxKg - species.minKg);
  return makeFish(species, weightKg, rng);
}

export function makeFish(species, weightKg, rng) {
  const sizeFrac = (weightKg - species.minKg) / Math.max(0.01, species.maxKg - species.minKg);
  return {
    species,
    weightKg,
    value: Math.max(1, Math.round(weightKg * species.value)),
    rarity: RARITY[species.rarity],
    // Fight state: distance in feet from the angler, stamina 0..1, tension is on the world.
    distance: 60,
    stamina: 1,
    pullPhase: rng() * Math.PI * 2,
    pullFreq: 1.1 + species.pull * 1.4,
    jumpTimer: 2 + rng() * 3,
    jumpT: -1,
    sizeFrac,
    // Where the fish is drawn under the water (x wanders, y by depth).
    x: 640,
    y: 470,
    dir: rng() < 0.5 ? -1 : 1,
  };
}

/** How long until the next bite, in seconds. */
export function biteDelay(rng, spotId, timeId, baitLvl) {
  const spot = SPOTS.find((s) => s.id === spotId);
  const time = TIMES.find((t) => t.id === timeId);
  const base = spot.biteBase * time.biteMul * (1 - baitLvl * 0.2);
  return base * (0.6 + rng() * 0.8);
}

/**
 * One step of the fight. `reeling` is true while the player holds the reel.
 * Returns 'fighting' | 'caught' | 'snapped'. Tension lives on the world.
 */
export function stepFight(fish, world, dt, reeling) {
  const sp = fish.species;
  fish.pullPhase += dt * fish.pullFreq * (0.6 + fish.stamina * 0.6);
  const run = 0.55 + 0.45 * Math.sin(fish.pullPhase);
  const pull = sp.pull * run * (0.35 + fish.stamina * 0.65);

  // The fish surges: tension climbs hardest while it runs and you reel against it.
  let tensionDelta = pull * 0.16 * dt;
  if (reeling) tensionDelta += (0.22 + pull * 0.25) * dt;
  else tensionDelta -= 0.55 * dt;
  world.tension += tensionDelta;

  // Reeling closes the distance; a running fish takes some back.
  if (reeling) {
    const reelSpeed = 26 * (1 + world.gear.reel * 0.25) * (1 - pull * 0.45);
    fish.distance -= Math.max(4, reelSpeed) * dt;
    fish.stamina = Math.max(0, fish.stamina - dt * (0.10 + pull * 0.10));
  } else {
    fish.distance += (2 + pull * 7) * dt;
    fish.stamina = Math.min(1, fish.stamina + dt * 0.05);
  }

  // Jumps: the fish bursts out of the water and the line spikes.
  fish.jumpTimer -= dt;
  if (fish.jumpTimer <= 0 && fish.jumpT < 0) {
    fish.jumpT = 0;
    fish.jumpTimer = 3 + world.rng() * 4;
  }
  if (fish.jumpT >= 0) {
    fish.jumpT += dt / 0.7;
    if (fish.jumpT >= 1) fish.jumpT = -1;
    else world.tension += 0.12 * dt;
  }

  // The line snaps if it stays over the limit.
  const limit = 1 + world.gear.rod * 0.35;
  if (world.tension > limit) {
    world.snapTimer += dt;
    if (world.snapTimer > 0.6) return 'snapped';
  } else {
    world.snapTimer = Math.max(0, world.snapTimer - dt * 2);
  }
  world.tension = Math.max(0, Math.min(1.35, world.tension));

  if (fish.distance <= 2) return 'caught';
  if (fish.distance > 130) return 'escaped';
  return 'fighting';
}
