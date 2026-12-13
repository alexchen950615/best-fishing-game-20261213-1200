// Stillwater — boot, game loop, and the debug handle the play-test drives.
// ?shot=cast|bite|shop|dayend&seed=N renders one frozen scene for screenshots.
import { W, H } from './config.js';
import { World } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { makeSfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const status = document.getElementById('status');

const world = new World(seed);
const sfx = makeSfx();
attachInput(canvas, world, sfx);

// A handle for automated play-testing: state, and the same methods input calls.
window.__fishing = { world, version: 'stillwater-1.0' };

let lastPhase = world.phase;
function announce() {
  if (!status) return;
  if (world.phase !== lastPhase) {
    lastPhase = world.phase;
    const lines = {
      ready: 'Ready. Click the water to cast.',
      casting: 'Casting.',
      waiting: 'Waiting for a bite.',
      bite: 'Strike now!',
      fight: world.fish ? `Fighting a ${world.fish.species.name}.` : 'Fighting.',
      caught: world.toast ? world.toast.title : 'Caught!',
    };
    status.textContent = lines[world.phase] || '';
  }
}

if (shot) {
  stageShot(shot, world);
  draw(ctx, world);
  announce();
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const before = world.phase;
    world.step(dt);
    if (before !== 'caught' && world.phase === 'caught') sfx.catch();
    draw(ctx, world);
    announce();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
