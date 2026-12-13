// Screenshot scenes behind ?shot=cast|bite|shop|dayend. Each one plays the real rules
// forward from a fresh world for a fixed seed, steered by a simple autopilot (strike on the
// bite, reel while the line is slack, ease off when it strains), so every frame is what a
// real game looks like and the same seed always gives the same frame.
import { PHASE_BITE, PHASE_CAUGHT, PHASE_FIGHT, PHASE_READY } from './world.js';

const STEP = 1 / 60;

/** Step the world until `done(world)` is true or `maxSeconds` of game time pass. */
function playUntil(world, done, maxSeconds) {
  let t = 0;
  while (t < maxSeconds) {
    if (world.screen === 'dayend') break;
    if (world.phase === PHASE_BITE) world.hook();
    else if (world.phase === PHASE_FIGHT) world.reeling = world.tension < 0.6;
    else if (world.phase === PHASE_READY && !world.shopOpen) world.castAt(620 + (world.catches % 3) * 60);
    else if (world.phase === PHASE_CAUGHT) world.reeling = false;
    world.step(STEP);
    t += STEP;
    if (done(world)) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw.
 * The day clock is held during staging and restored after, so no scene runs out of time.
 */
export function stageShot(name, world) {
  world.startDay();
  world.dayTimeLeft = 10000;
  if (name === 'bite') {
    playUntil(world, (w) => w.catches >= 1, 120);
    playUntil(world, (w) => w.phase === PHASE_BITE, 60);
    world.dayTimeLeft = 118;
    return;
  }
  if (name === 'shop') {
    playUntil(world, (w) => w.catches >= 1, 120);
    world.toast = null;
    world.toastT = 0;
    world.shopOpen = true;
    world.dayTimeLeft = 141;
    return;
  }
  if (name === 'dayend') {
    playUntil(world, (w) => w.catches >= 2, 120);
    world.dayTimeLeft = 0.05;
    playUntil(world, (w) => w.screen === 'dayend', 5);
    return;
  }
  // 'cast' (the cover): two fish already in the log, third fight mid-way, line straining.
  playUntil(world, (w) => w.catches >= 2, 120);
  playUntil(world, (w) => w.phase === PHASE_FIGHT && w.fish && w.fish.distance < 42 && w.tension > 0.5, 60);
  world.dayTimeLeft = 132;
}
