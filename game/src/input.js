// Mouse and keyboard: clicks become casts, strikes and shop buys; holding reels the line in.
import { hitTest } from './render.js';
import { PHASE_BITE, PHASE_FIGHT } from './world.js';
import { SPOTS, TIMES } from './config.js';

export function attachInput(canvas, world, sfx) {
  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function act(action, event) {
    if (!action) return;
    switch (action.type) {
      case 'spot':
        world.spotId = SPOTS[action.i].id;
        sfx.blip();
        break;
      case 'time':
        world.timeId = TIMES[action.i].id;
        sfx.blip();
        break;
      case 'start':
        world.startDay();
        sfx.cast();
        break;
      case 'castButton': {
        const range = { min: 280, max: 620 + world.gear.line * 90 };
        world.castAt(range.min + (range.max - range.min) * 0.55);
        sfx.cast();
        break;
      }
      case 'water':
        world.castAt(action.x);
        sfx.cast();
        break;
      case 'hook':
        if (world.hook()) sfx.hook();
        break;
      case 'reel':
        world.reeling = true;
        break;
      case 'shop':
        world.shopOpen = !world.shopOpen;
        sfx.blip();
        break;
      case 'closeShop':
        world.shopOpen = false;
        sfx.blip();
        break;
      case 'buy':
        if (world.buyGear(action.id)) sfx.buy();
        else sfx.deny();
        break;
      case 'nextDay':
        world.nextDay();
        sfx.blip();
        break;
      default:
        break;
    }
  }

  canvas.addEventListener('mousedown', (event) => {
    const p = toCanvas(event);
    const action = hitTest(world, p.x, p.y);
    if (action && action.type === 'reel') {
      world.reeling = true;
      return;
    }
    act(action, event);
  });
  window.addEventListener('mouseup', () => {
    world.reeling = false;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Space') {
      event.preventDefault();
      if (world.screen === 'title') { world.startDay(); sfx.cast(); }
      else if (world.screen === 'dayend') world.nextDay();
      else if (world.phase === PHASE_BITE) { if (world.hook()) sfx.hook(); }
      else if (world.phase === PHASE_FIGHT) world.reeling = true;
      else if (world.phase === 'ready') {
        const range = { min: 280, max: 620 + world.gear.line * 90 };
        world.castAt(range.min + (range.max - range.min) * 0.55);
        sfx.cast();
      }
    } else if (event.key === 's' || event.key === 'S') {
      if (world.screen === 'play') world.shopOpen = !world.shopOpen;
    } else if (event.key === 'r' || event.key === 'R') {
      if (world.screen === 'play' && world.phase !== PHASE_FIGHT) world.startDay();
    } else if (event.key === 'Escape') {
      world.shopOpen = false;
    } else if (event.key >= '1' && event.key <= '3') {
      if (world.screen === 'title') world.spotId = SPOTS[Number(event.key) - 1].id;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') world.reeling = false;
  });
}
