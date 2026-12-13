// Every pixel of Stillwater: sky, water, dock, angler, rod, line, fish, HUD, shop and day-end.
// One canvas, no images, no fonts from the network — everything is drawn from this file.
import { W, H, WATER_Y, DOCK_W, SPOTS, TIMES, GEAR, RARITY } from './config.js';
import { clamp, lerp } from './random.js';

const BTN_CAST = { x: 1090, y: 716, w: 150, h: 52 };
const BTN_SHOP = { x: 1162, y: 10, w: 106, h: 36 };
const BTN_START = { x: 490, y: 596, w: 300, h: 62 };
const BTN_NEXT = { x: 490, y: 596, w: 300, h: 62 };
const SPOT_CARDS = SPOTS.map((_, i) => ({ x: 90 + i * 400, y: 296, w: 300, h: 132 }));
const TIME_CARDS = TIMES.map((_, i) => ({ x: 90 + i * 400, y: 466, w: 300, h: 88 }));
const SHOP_PANEL = { x: 260, y: 130, w: 760, h: 540 };
const SHOP_CLOSE = { x: 956, y: 146, w: 48, h: 36 };
const DAY_PANEL = { x: 340, y: 120, w: 600, h: 560 };

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** What a click at canvas coordinates (x, y) means right now. */
export function hitTest(world, x, y) {
  if (world.screen === 'title') {
    for (let i = 0; i < SPOT_CARDS.length; i += 1) if (inRect(x, y, SPOT_CARDS[i])) return { type: 'spot', i };
    for (let i = 0; i < TIME_CARDS.length; i += 1) if (inRect(x, y, TIME_CARDS[i])) return { type: 'time', i };
    if (inRect(x, y, BTN_START)) return { type: 'start' };
    return null;
  }
  if (world.screen === 'dayend') {
    if (inRect(x, y, BTN_NEXT)) return { type: 'nextDay' };
    return null;
  }
  // play screen
  if (world.shopOpen) {
    if (inRect(x, y, SHOP_CLOSE)) return { type: 'closeShop' };
    for (let i = 0; i < GEAR.length; i += 1) {
      const r = { x: SHOP_PANEL.x + 560, y: SHOP_PANEL.y + 118 + i * 96, w: 150, h: 44 };
      if (inRect(x, y, r)) return { type: 'buy', id: GEAR[i].id };
    }
    return { type: 'shop' };
  }
  if (inRect(x, y, BTN_SHOP)) return { type: 'shop' };
  if (world.phase === 'bite') return { type: 'hook' };
  if (world.phase === 'ready' && inRect(x, y, BTN_CAST)) return { type: 'castButton' };
  if (world.phase === 'ready' && y > WATER_Y + 10 && x > DOCK_W) return { type: 'water', x };
  if (world.phase === 'fight') return { type: 'reel' };
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function button(ctx, r, label, enabled, accent) {
  ctx.fillStyle = enabled ? accent : '#5a6470';
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.fillStyle = '#10151c';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
}

function sky(ctx, world) {
  const t = world.timeOfDay;
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, t.sky[0]);
  g.addColorStop(0.6, t.sky[1]);
  g.addColorStop(1, t.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y);
  // Sun or low moon.
  ctx.fillStyle = t.sun;
  ctx.beginPath();
  ctx.arc(world.timeId === 'day' ? 1080 : 180, world.timeId === 'day' ? 90 : 110, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(world.timeId === 'day' ? 1080 : 180, world.timeId === 'day' ? 90 : 110, 58, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + world.time * 6) % (W + 300)) - 150;
    const cy = 50 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 46, cy + 8, 52, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far treeline and hills.
  ctx.fillStyle = '#2e4a38';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, WATER_Y - 34 - Math.sin(x * 0.021 + 1.3) * 18 - Math.sin(x * 0.008) * 12);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

function water(ctx, world) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, '#3f8fb5');
  g.addColorStop(0.35, '#2a6d94');
  g.addColorStop(1, '#123a55');
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Surface shimmer.
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const y = WATER_Y + 14 + i * 26;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin(x * 0.02 + world.time * 1.4 + i * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Underwater plants and rocks.
  ctx.strokeStyle = '#1d5c3a';
  ctx.lineWidth = 5;
  for (let i = 0; i < 9; i += 1) {
    const x = 260 + i * 110 + Math.sin(i * 7) * 30;
    const sway = Math.sin(world.time * 0.9 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway, H - 70, x + sway * 1.6, H - 120 - (i % 3) * 22);
    ctx.stroke();
  }
  ctx.fillStyle = '#0e2f45';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.ellipse(320 + i * 210, H - 12, 70 + (i % 2) * 30, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fish shadows.
  for (const sh of world.shadows) {
    const wob = Math.sin(world.time * 2 + sh.wob) * 6;
    ctx.fillStyle = 'rgba(6,20,32,0.35)';
    ctx.beginPath();
    ctx.ellipse(sh.x, sh.y + wob, sh.size, sh.size * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sh.x - sh.size * (sh.speed > 0 ? 1 : -1), sh.y + wob);
    ctx.lineTo(sh.x - sh.size * 1.5 * (sh.speed > 0 ? 1 : -1), sh.y + wob - 8);
    ctx.lineTo(sh.x - sh.size * 1.5 * (sh.speed > 0 ? 1 : -1), sh.y + wob + 8);
    ctx.closePath();
    ctx.fill();
  }
}

function dock(ctx) {
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, WATER_Y - 26, DOCK_W, 26);
  ctx.fillStyle = '#7d5738';
  for (let x = 0; x < DOCK_W; x += 34) ctx.fillRect(x, WATER_Y - 26, 30, 26);
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 2;
  for (let x = 0; x <= DOCK_W; x += 34) {
    ctx.beginPath(); ctx.moveTo(x, WATER_Y - 26); ctx.lineTo(x, WATER_Y); ctx.stroke();
  }
  ctx.fillStyle = '#5a3d26';
  ctx.fillRect(18, WATER_Y, 14, 60);
  ctx.fillRect(176, WATER_Y, 14, 60);
}

function drawFishShape(ctx, x, y, size, color, belly, dir, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(dir, 1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(0, size * 0.16, size * 0.8, size * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-size * 0.9, 0);
  ctx.lineTo(-size * 1.45, -size * 0.42);
  ctx.lineTo(-size * 1.45, size * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-size * 0.2, -size * 0.36);
  ctx.quadraticCurveTo(0, -size * 0.75, size * 0.25, -size * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#10151c';
  ctx.beginPath();
  ctx.arc(size * 0.62, -size * 0.1, size * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,21,28,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(size * 0.3, 0, size * 0.3, -1.1, 1.1);
  ctx.stroke();
  ctx.restore();
}

function anglerAndRod(ctx, world) {
  const fighting = world.phase === 'fight' && world.fish;
  const rodBase = { x: 168, y: 252 };
  const tipIdle = { x: 330, y: 168 };
  const tip = fighting
    ? { x: lerp(330, world.fish.x * 0.4 + 130, 0.55), y: 138 }
    : tipIdle;
  const bend = fighting ? clamp(world.tension, 0, 1.3) * 26 : 0;
  // Rod: a bent curve from the hands to the tip.
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(rodBase.x, rodBase.y);
  ctx.quadraticCurveTo((rodBase.x + tip.x) / 2, (rodBase.y + tip.y) / 2 + bend, tip.x, tip.y);
  ctx.stroke();
  // Angler silhouette on the dock.
  ctx.fillStyle = '#232a33';
  ctx.beginPath(); ctx.arc(150, 196, 17, 0, Math.PI * 2); ctx.fill(); // head
  ctx.beginPath(); // hat
  ctx.ellipse(150, 182, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); // body
  ctx.moveTo(138, 212); ctx.lineTo(164, 212); ctx.lineTo(170, 268); ctx.lineTo(132, 268); ctx.closePath(); ctx.fill();
  ctx.fillRect(138, 268, 10, 36); // legs
  ctx.fillRect(154, 268, 10, 36);
  ctx.strokeStyle = '#232a33'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(160, 224); ctx.lineTo(rodBase.x, rodBase.y); ctx.stroke(); // arm to rod
  // Line from tip to bobber (or to the fish while fighting).
  const end = fighting ? { x: world.fish.x, y: world.fish.y } : { x: world.bobber.x, y: world.bobber.y };
  ctx.strokeStyle = fighting ? '#ffe9a8' : 'rgba(255,255,255,0.75)';
  ctx.lineWidth = fighting ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = fighting ? -30 - world.tension * 30 : 26;
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();
  return tip;
}

function bobber(ctx, world) {
  const b = world.bobber;
  if (world.phase === 'casting') {
    ctx.fillStyle = '#e23b3b';
    ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const dipping = world.phase === 'bite';
  const y = dipping ? b.y + 10 + Math.sin(world.time * 30) * 3 : b.y + Math.sin(world.time * 2) * 2;
  // Ripple rings.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const r = 12 + ((world.time * 22 + i * 14) % 42);
    ctx.globalAlpha = 0.55 - (r / 42) * 0.5;
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 4, r, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#e23b3b';
  ctx.beginPath(); ctx.arc(b.x, y - 4, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f5f5f5';
  ctx.beginPath(); ctx.arc(b.x, y + 4, 9, 0, Math.PI); ctx.fill();
  if (dipping) {
    const pulse = 1 + Math.sin(world.time * 14) * 0.18;
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold ${Math.round(64 * pulse)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('!', b.x, b.y - 46);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('STRIKE!', b.x, b.y - 96);
  }
}

function splashes(ctx, world) {
  for (const s of world.splashes) {
    const p = s.t / s.max;
    ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - p)})`;
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.5;
      const r = 8 + p * 34;
      ctx.beginPath();
      ctx.moveTo(s.x, WATER_Y + 22);
      ctx.lineTo(s.x + Math.cos(a) * r, WATER_Y + 22 + Math.sin(a) * r * 0.8);
      ctx.stroke();
    }
  }
}

function hud(ctx, world) {
  ctx.fillStyle = 'rgba(10,18,28,0.72)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#f2f6f8';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`DAY ${world.day}  ·  ${world.spot.name}  ·  ${world.timeOfDay.name}`, 18, 29);
  const mins = Math.floor(world.dayTimeLeft / 60);
  const secs = Math.floor(world.dayTimeLeft % 60);
  ctx.textAlign = 'center';
  ctx.fillStyle = world.dayTimeLeft < 30 ? '#ffb347' : '#f2f6f8';
  ctx.fillText(`${mins}:${String(secs).padStart(2, '0')} left`, W / 2, 29);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`Coins ${world.coins}    Caught ${world.catches}`, 1148, 29);
  button(ctx, BTN_SHOP, 'SHOP', true, '#ffd76a');
}

function catchLog(ctx, world) {
  const x = 1002, y = 72, w = 260, h = 218;
  ctx.fillStyle = 'rgba(10,18,28,0.62)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText("TODAY'S CATCH", x + 16, y + 28);
  ctx.fillStyle = '#dfe9ef';
  ctx.font = '16px system-ui, sans-serif';
  if (world.log.length === 0) {
    ctx.fillText('Nothing yet —', x + 16, y + 62);
    ctx.fillText('cast a line!', x + 16, y + 86);
  } else {
    world.log.slice(0, 6).forEach((entry, i) => {
      ctx.fillText(`${entry.name}  ${entry.weightKg.toFixed(1)} kg`, x + 16, y + 60 + i * 24);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd76a';
      ctx.fillText(`+${entry.value}`, x + w - 14, y + 60 + i * 24);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#dfe9ef';
    });
  }
  ctx.fillStyle = '#9fb4c0';
  ctx.fillText(`Day value: ${world.dayValue} coins`, x + 16, y + h - 16);
}

function promptBar(ctx, world) {
  if (world.phase === 'fight' && world.fish) {
    const f = world.fish;
    const label = `Hold to reel — ${f.species.name}, ${f.weightKg.toFixed(1)} kg, ${Math.ceil(f.distance)} ft out`;
    ctx.fillStyle = 'rgba(10,18,28,0.72)';
    roundRect(ctx, 330, 636, 620, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#f2f6f8';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 640, 657);
    // Tension meter.
    const mx = 330, my = 716, mw = 620, mh = 24;
    ctx.fillStyle = 'rgba(10,18,28,0.72)';
    roundRect(ctx, mx - 6, my - 6, mw + 12, mh + 12, 10);
    ctx.fill();
    const g = ctx.createLinearGradient(mx, 0, mx + mw, 0);
    g.addColorStop(0, '#58c96b');
    g.addColorStop(0.6, '#ffd23e');
    g.addColorStop(1, '#e23b3b');
    ctx.fillStyle = '#22303c';
    roundRect(ctx, mx, my, mw, mh, 6);
    ctx.fill();
    const frac = clamp(world.tension / world.tensionLimit, 0, 1);
    ctx.fillStyle = g;
    roundRect(ctx, mx, my, mw * frac, mh, 6);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(mx + mw * 0.8, my - 4); ctx.lineTo(mx + mw * 0.8, my + mh + 4); ctx.stroke();
    ctx.fillStyle = world.tension > world.tensionLimit ? '#ff6b5e' : '#f2f6f8';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LINE TENSION', mx, my - 16);
    if (world.tension > world.tensionLimit) {
      ctx.fillStyle = '#ff6b5e';
      ctx.textAlign = 'right';
      ctx.fillText('EASE OFF — IT WILL SNAP!', mx + mw, my - 16);
    }
    return;
  }
  const prompts = {
    ready: 'Click the water to cast — farther out, deeper fish.  Or press SPACE.',
    casting: '…',
    waiting: 'Waiting… watch the bobber. A bite is coming.',
    bite: 'STRIKE!  Click the water or press SPACE — now!',
    caught: '',
  };
  const text = prompts[world.phase] || '';
  if (!text) return;
  ctx.fillStyle = 'rgba(10,18,28,0.72)';
  roundRect(ctx, 330, 716, 620, 44, 10);
  ctx.fill();
  ctx.fillStyle = world.phase === 'bite' ? '#ffd23e' : '#f2f6f8';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, 739);
}

function toast(ctx, world) {
  if (!world.toast) return;
  const fade = clamp(world.toastT / 0.6, 0, 1);
  ctx.globalAlpha = fade;
  ctx.fillStyle = 'rgba(10,18,28,0.85)';
  roundRect(ctx, 390, 96, 500, 96, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  roundRect(ctx, 390, 96, 500, 96, 14);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(world.toast.title, 640, 136);
  ctx.fillStyle = '#dfe9ef';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(world.toast.sub, 640, 168);
  ctx.globalAlpha = 1;
}

function shopPanel(ctx, world) {
  ctx.fillStyle = 'rgba(6,12,20,0.66)';
  ctx.fillRect(0, 0, W, H);
  const p = SHOP_PANEL;
  ctx.fillStyle = '#12222f';
  roundRect(ctx, p.x, p.y, p.w, p.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  roundRect(ctx, p.x, p.y, p.w, p.h, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Tackle Shop', p.x + 28, p.y + 48);
  ctx.fillStyle = '#f2f6f8';
  ctx.font = '20px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Your coins: ${world.coins}`, p.x + p.w - 90, p.y + 48);
  button(ctx, SHOP_CLOSE, 'X', true, '#ffd76a');
  GEAR.forEach((def, i) => {
    const y = p.y + 96 + i * 96;
    const lvl = world.gear[def.id];
    ctx.fillStyle = '#f2f6f8';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(def.name, p.x + 28, y + 8);
    ctx.fillStyle = '#9fb4c0';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(def.desc, p.x + 28, y + 32);
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(def.effect(lvl), p.x + 28, y + 56);
    for (let l = 0; l < 3; l += 1) {
      ctx.fillStyle = l < lvl ? '#ffd76a' : '#33505f';
      ctx.beginPath(); ctx.arc(p.x + 480 + l * 24, y + 6, 8, 0, Math.PI * 2); ctx.fill();
    }
    const r = { x: p.x + 560, y: y - 16, w: 150, h: 44 };
    if (lvl >= 3) button(ctx, r, 'MAXED', false, '#5a6470');
    else button(ctx, r, `${def.costs[lvl]} coins`, world.coins >= def.costs[lvl], '#ffd76a');
  });
  ctx.fillStyle = '#9fb4c0';
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Gear stays with you all day — the shop pauses the clock.', p.x + 28, p.y + p.h - 20);
}

function dayEndPanel(ctx, world) {
  ctx.fillStyle = 'rgba(6,12,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  const p = DAY_PANEL;
  ctx.fillStyle = '#12222f';
  roundRect(ctx, p.x, p.y, p.w, p.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2;
  roundRect(ctx, p.x, p.y, p.w, p.h, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillText(`Day ${world.day} — what it was worth`, 640, p.y + 52);
  ctx.fillStyle = '#f2f6f8';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`Caught ${world.catches} fish  ·  Day value ${world.dayValue} coins`, 640, p.y + 96);
  ctx.fillText(`Wallet now holds ${world.coins} coins`, 640, p.y + 128);
  if (world.bestCatch) {
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`Best catch: ${world.bestCatch.name}, ${world.bestCatch.weightKg.toFixed(1)} kg`, 640, p.y + 160);
  }
  ctx.fillStyle = '#9fb4c0';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('— THE LOG —', 640, p.y + 200);
  ctx.fillStyle = '#dfe9ef';
  ctx.font = '18px system-ui, sans-serif';
  if (world.log.length === 0) {
    ctx.fillText('No bites today. Try another spot or a better bait.', 640, p.y + 236);
  } else {
    world.log.forEach((entry, i) => {
      ctx.textAlign = 'left';
      ctx.fillText(`${entry.name} — ${entry.weightKg.toFixed(1)} kg · ${entry.rarity}`, 400, p.y + 236 + i * 30);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd76a';
      ctx.fillText(`+${entry.value}`, 880, p.y + 236 + i * 30);
      ctx.fillStyle = '#dfe9ef';
    });
  }
  button(ctx, BTN_NEXT, 'Next Day →', true, '#ffd76a');
}

function titleScreen(ctx, world) {
  ctx.fillStyle = 'rgba(6,12,20,0.35)';
  ctx.fillRect(0, 0, W, 240);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('STILLWATER', W / 2, 108);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('A day on the lake — cast, wait, strike, and land the big one.', W / 2, 148);
  ctx.fillStyle = '#dfe9ef';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Cast with a click  ·  Strike on the splash  ·  Hold to reel, ease off when the line strains  ·  Sell the catch, buy better gear', W / 2, 196);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('WHERE TO FISH', 90, 282);
  SPOT_CARDS.forEach((r, i) => {
    const s = SPOTS[i];
    const sel = world.spotId === s.id;
    ctx.fillStyle = sel ? 'rgba(255,215,106,0.92)' : 'rgba(10,18,28,0.78)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    if (sel) { ctx.strokeStyle = '#fff8e6'; ctx.lineWidth = 3; roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke(); }
    ctx.fillStyle = sel ? '#10151c' : '#f2f6f8';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(s.name, r.x + 18, r.y + 36);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = sel ? '#3a3220' : '#b9cbd6';
    ctx.fillText(s.blurb, r.x + 18, r.y + 66);
    ctx.fillText(`Bites: ${s.biteBase < 3 ? 'fast' : s.biteBase < 3.6 ? 'steady' : 'slow'}  ·  Depth ${s.depth}x`, r.x + 18, r.y + 94);
  });

  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('WHEN TO FISH', 90, 452);
  TIME_CARDS.forEach((r, i) => {
    const t = TIMES[i];
    const sel = world.timeId === t.id;
    ctx.fillStyle = sel ? 'rgba(255,215,106,0.92)' : 'rgba(10,18,28,0.78)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    if (sel) { ctx.strokeStyle = '#fff8e6'; ctx.lineWidth = 3; roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke(); }
    ctx.fillStyle = sel ? '#10151c' : '#f2f6f8';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(t.name, r.x + 18, r.y + 34);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = sel ? '#3a3220' : '#b9cbd6';
    ctx.fillText(t.rareBoost > 1 ? 'Rare fish stir' : 'Steady fishing', r.x + 18, r.y + 60);
  });

  button(ctx, BTN_START, `Start Day ${world.day} →`, true, '#ffd76a');
  ctx.fillStyle = '#dfe9ef';
  ctx.font = '17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.bestDay > 0 ? `Best day so far: ${world.bestDay} coins  ·  Wallet: ${world.coins} coins` : 'Your first day on the lake — good luck.', W / 2, 700);
}

/** Draw the whole frame. */
export function draw(ctx, world) {
  sky(ctx, world);
  water(ctx, world);
  dock(ctx);
  splashes(ctx, world);
  // The fish on the line, drawn before the rod so the line crosses over it.
  if (world.fish && (world.phase === 'fight' || world.phase === 'bite')) {
    const f = world.fish;
    const above = f.jumpT >= 0 ? Math.sin(f.jumpT * Math.PI) : 0;
    const fy = world.phase === 'bite' ? 400 : f.y - above * 130;
    const alpha = world.phase === 'bite' ? 0.45 : 1;
    ctx.globalAlpha = alpha;
    drawFishShape(ctx, f.x, fy, f.species.size * (0.7 + f.sizeFrac * 0.5), f.species.color, f.species.belly, f.dir, above > 0 ? -0.5 : 0);
    ctx.globalAlpha = 1;
  }
  anglerAndRod(ctx, world);
  if (world.screen !== 'title' && world.phase !== 'fight') bobber(ctx, world);
  if (world.phase === 'fight') {
    // The bobber is dragged under while fighting; the line ends at the fish.
  }
  if (world.screen === 'title') {
    titleScreen(ctx, world);
  } else if (world.screen === 'play') {
    hud(ctx, world);
    catchLog(ctx, world);
    if (world.phase === 'ready') button(ctx, BTN_CAST, 'CAST', true, '#ffd76a');
    promptBar(ctx, world);
    if (!world.shopOpen) toast(ctx, world);
    if (world.shopOpen) shopPanel(ctx, world);
  } else if (world.screen === 'dayend') {
    hud(ctx, world);
    dayEndPanel(ctx, world);
  }
}
