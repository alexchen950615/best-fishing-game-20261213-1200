// Stillwater's state: the day, the cast, the bite, the fight and the shop.
// Pure rules — no drawing here. The renderer reads this object; input calls its methods.
import { DAY_SECONDS, BITE_WINDOW, SPOTS, TIMES, GEAR, castRange } from './config.js';
import { makeRng, clamp } from './random.js';
import { rollFish, biteDelay, stepFight } from './fish.js';

export const PHASE_READY = 'ready';
export const PHASE_CASTING = 'casting';
export const PHASE_WAITING = 'waiting';
export const PHASE_BITE = 'bite';
export const PHASE_FIGHT = 'fight';
export const PHASE_CAUGHT = 'caught';

export class World {
  constructor(seed) {
    this.rng = makeRng(seed);
    this.time = 0;
    this.screen = 'title';
    this.phase = PHASE_READY;
    this.day = 1;
    this.spotId = 'reed';
    this.timeId = 'dawn';
    this.coins = 0;
    this.gear = { rod: 0, reel: 0, bait: 0, line: 0 };
    this.dayTimeLeft = DAY_SECONDS;
    this.log = [];
    this.catches = 0;
    this.dayValue = 0;
    this.bestCatch = null;
    this.bestDay = 0;
    this.bobber = { x: 300, y: 352, tx: 300, progress: 1 };
    this.biteTimer = 0;
    this.biteLeft = 0;
    this.fish = null;
    this.tension = 0;
    this.snapTimer = 0;
    this.reeling = false;
    this.shopOpen = false;
    this.toast = null;
    this.toastT = 0;
    this.misses = 0;
    this.snaps = 0;
    this.casts = 0;
    this.splashes = [];
    // Ambient fish shadows drifting under the water, for life and for the waiting game.
    this.shadows = [];
    for (let i = 0; i < 6; i += 1) {
      this.shadows.push({
        x: 300 + this.rng() * 800, y: 420 + this.rng() * 260,
        speed: (0.12 + this.rng() * 0.25) * (this.rng() < 0.5 ? -1 : 1),
        size: 22 + this.rng() * 40, wob: this.rng() * Math.PI * 2,
      });
    }
  }

  get spot() { return SPOTS.find((s) => s.id === this.spotId); }
  get timeOfDay() { return TIMES.find((t) => t.id === this.timeId); }
  get tensionLimit() { return 1 + this.gear.rod * 0.35; }

  startDay() {
    this.screen = 'play';
    this.phase = PHASE_READY;
    this.dayTimeLeft = DAY_SECONDS;
    this.log = [];
    this.catches = 0;
    this.dayValue = 0;
    this.shopOpen = false;
    this.toast = { title: `Day ${this.day} — ${this.spot.name}, ${this.timeOfDay.name}`, sub: 'Click the water to cast your line.', t: 3 };
    this.toastT = 3;
  }

  castAt(x) {
    if (this.screen !== 'play' || this.phase !== PHASE_READY || this.shopOpen) return false;
    const range = castRange(this.gear.line);
    const tx = clamp(x, range.min, Math.min(range.max, 1180));
    this.bobber.tx = tx;
    this.bobber.progress = 0;
    this.phase = PHASE_CASTING;
    this.casts += 1;
    this.splash('cast', tx);
    return true;
  }

  hook() {
    if (this.screen !== 'play' || this.phase !== PHASE_BITE) return false;
    const range = castRange(this.gear.line);
    const frac = (this.bobber.tx - range.min) / Math.max(1, range.max - range.min);
    this.fish = rollFish(this.rng, this.spotId, this.timeId, this.gear.bait);
    this.fish.distance = 35 + frac * 55 + this.spot.depth * 12;
    this.fish.x = this.bobber.tx;
    this.fish.y = 480;
    this.tension = 0.25;
    this.snapTimer = 0;
    this.phase = PHASE_FIGHT;
    this.splash('hook', this.bobber.tx);
    return true;
  }

  buyGear(id) {
    const def = GEAR.find((g) => g.id === id);
    if (!def) return false;
    const lvl = this.gear[id];
    if (lvl >= 3) return false;
    const cost = def.costs[lvl];
    if (this.coins < cost) return false;
    this.coins -= cost;
    this.gear[id] = lvl + 1;
    return true;
  }

  nextDay() {
    this.bestDay = Math.max(this.bestDay, this.dayValue);
    this.day += 1;
    this.screen = 'title';
    this.phase = PHASE_READY;
    this.fish = null;
    this.shopOpen = false;
  }

  splash(kind, x) {
    this.splashes.push({ kind, x, t: 0, max: kind === 'cast' ? 0.5 : 0.8 });
  }

  showToast(title, sub, t = 2.5) {
    this.toast = { title, sub, t };
    this.toastT = t;
  }

  endDay() {
    this.screen = 'dayend';
    this.phase = PHASE_READY;
    this.fish = null;
    this.shopOpen = false;
  }

  step(dt) {
    this.time += dt;
    for (const s of this.splashes) s.t += dt;
    this.splashes = this.splashes.filter((s) => s.t < s.max);
    for (const sh of this.shadows) {
      sh.x += sh.speed * dt * 60;
      if (sh.x < 260) { sh.x = 260; sh.speed = Math.abs(sh.speed); }
      if (sh.x > 1220) { sh.x = 1220; sh.speed = -Math.abs(sh.speed); }
    }
    if (this.toastT > 0) {
      this.toastT -= dt;
      if (this.toastT <= 0) this.toast = null;
    }
    if (this.screen !== 'play') return;

    // The day clock runs while you fish (the shop pauses it — time to think).
    if (!this.shopOpen && this.phase !== PHASE_CAUGHT) {
      this.dayTimeLeft -= dt;
      if (this.dayTimeLeft <= 0) {
        this.dayTimeLeft = 0;
        this.endDay();
        return;
      }
    }

    if (this.phase === PHASE_CASTING) {
      this.bobber.progress += dt / 0.6;
      const p = Math.min(1, this.bobber.progress);
      this.bobber.x = 240 + (this.bobber.tx - 240) * p;
      this.bobber.y = 352 - Math.sin(p * Math.PI) * 90;
      if (p >= 1) {
        this.bobber.y = 352;
        this.phase = PHASE_WAITING;
        this.biteTimer = biteDelay(this.rng, this.spotId, this.timeId, this.gear.bait);
        this.splash('land', this.bobber.tx);
      }
    } else if (this.phase === PHASE_WAITING) {
      this.biteTimer -= dt;
      // A shadow noses up to the bobber just before the bite.
      if (this.biteTimer < 0.9 && this.biteTimer > 0) {
        const sh = this.shadows[0];
        sh.x += (this.bobber.tx - sh.x) * dt * 2;
        sh.y += (380 - sh.y) * dt * 2;
      }
      if (this.biteTimer <= 0) {
        this.phase = PHASE_BITE;
        this.biteLeft = BITE_WINDOW;
        this.fish = rollFish(this.rng, this.spotId, this.timeId, this.gear.bait);
        this.fish.x = this.bobber.tx;
        this.fish.y = 400;
      }
    } else if (this.phase === PHASE_BITE) {
      this.biteLeft -= dt;
      if (this.biteLeft <= 0) {
        // Too slow — the fish steals the bait and leaves.
        this.misses += 1;
        this.fish = null;
        this.phase = PHASE_WAITING;
        this.biteTimer = biteDelay(this.rng, this.spotId, this.timeId, this.gear.bait);
        this.showToast('It got away…', 'Watch the bobber — strike the moment it plunges.', 2);
      }
    } else if (this.phase === PHASE_FIGHT && this.fish) {
      const result = stepFight(this.fish, this, dt, this.reeling);
      // The fish swims under the bobber, lunging side to side.
      this.fish.x += Math.sin(this.time * 2.2) * 22 * dt + (this.reeling ? -6 * dt : 10 * dt);
      this.fish.x = clamp(this.fish.x, 280, 1200);
      this.fish.y = 430 + Math.sin(this.time * 1.7) * 40 + (this.fish.jumpT >= 0 ? -Math.sin(this.fish.jumpT * Math.PI) * 130 : 0);
      if (this.fish.jumpT >= 0 && this.fish.jumpT < 0.1) this.splash('jump', this.fish.x);
      if (result === 'caught') this.landCatch();
      else if (result === 'snapped') {
        this.snaps += 1;
        this.fish = null;
        this.tension = 0;
        this.phase = PHASE_READY;
        this.showToast('Snap! The line broke.', 'Ease off the reel when the line screams — let it run, then reel.', 2.5);
      } else if (result === 'escaped') {
        this.fish = null;
        this.tension = 0;
        this.phase = PHASE_READY;
        this.showToast('It slipped the hook.', 'Keep the line tight — slack lets them shake free.', 2.5);
      }
    } else if (this.phase === PHASE_CAUGHT) {
      if (this.toastT <= 0) this.phase = PHASE_READY;
    }
  }

  landCatch() {
    const fish = this.fish;
    this.coins += fish.value;
    this.catches += 1;
    this.dayValue += fish.value;
    this.log.unshift({
      name: fish.species.name, weightKg: fish.weightKg, value: fish.value,
      rarity: fish.rarity.name, day: this.day,
    });
    if (this.log.length > 8) this.log.length = 8;
    if (!this.bestCatch || fish.weightKg > this.bestCatch.weightKg) this.bestCatch = { name: fish.species.name, weightKg: fish.weightKg };
    this.splash('catch', fish.x);
    this.fish = null;
    this.tension = 0;
    this.phase = PHASE_CAUGHT;
    const f = fish;
    this.showToast(
      `Caught a ${f.species.name}!`,
      `${f.weightKg.toFixed(1)} kg · ${f.rarity.name} · worth ${f.value} coins — ${this.catches} caught today.`,
      2.8,
    );
  }
}
