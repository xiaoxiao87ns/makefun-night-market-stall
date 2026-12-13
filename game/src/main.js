// Boot and shell: the fixed rAF loop, pointer hit-testing against the renderer's hitboxes,
// keyboard actions, overlays (pause/help/codex/deck), sound triggers from world fx events,
// and the ?shot= screenshot mode. All rules live in world.js; this file only presents them.

import { BEST_KEY } from './config.js';
import { createAudio } from './audio.js';
import { ACT_COOK, ACT_CONFIRM, ACT_MUTE, ACT_PAUSE, ACT_RESTART, createInput, handActionIndex } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import {
  cardView, chooseEvent, chooseMarket, chooseRest, cookPot, createGame, endTurn, enterNode,
  modeOf, newRun, playHandCard, removeFromPot, scoreRun, serveGuest, skipMarket,
} from './world.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);

function mulberry(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput();

const ui = {
  overlay: null,
  reduceFlicker: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  musicOn: true,
  sfxOn: true,
  best: 0,
  mode: 'classic',
  bestByMode: {},
  pointer: null, // logical coords, for hover states in the renderer
};

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(v) {
  try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* private window: best lasts this visit */ }
}
ui.best = readBest();
try { ui.bestByMode = JSON.parse(window.localStorage.getItem(BEST_KEY + '.modes') || '{}') || {}; } catch { ui.bestByMode = {}; }
function saveBestByMode() {
  try { window.localStorage.setItem(BEST_KEY + '.modes', JSON.stringify(ui.bestByMode)); } catch { /* private window */ }
}
function dailySeed() {
  const d = new Date();
  const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, '0'); const day = String(d.getDate()).padStart(2, '0');
  return { seed: y * 10000 + Number(m) * 100 + Number(day), label: `${y}-${m}-${day}` };
}

let G;
if (shot) {
  G = stageShot(shot);
} else {
  const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
  G = createGame(mulberry(seed));
}

let lastScreen = G.screen;
let lastMsg = '';

function drainFx() {
  if (!G.fx.length) return;
  const events = G.fx.splice(0, G.fx.length);
  let serveHandled = false; // the serve flight already covers its coin/angry echoes
  for (const name of events) {
    audio.sfx(name);
    // Calm FX: particles and flyers off, the floating numbers stay (they carry the accounting)
    const burst = (kind, x, y, color) => { if (!ui.reduceFlicker) renderer.burst(kind, x, y, color); };
    if (name === 'pot') {
      // the flying card clone splashes on landing; Calm FX keeps a small tick
      if (ui.reduceFlicker) renderer.burst('spark', 372, 486, '#ffb347');
    } else if (name === 'cook-good' || name === 'cook-mess' || name === 'sizzle') {
      if (name === 'cook-good' && !ui.reduceFlicker) { renderer.shake(0.3); renderer.ring(372, 492, '#fde68a', 150); }
      if (name === 'cook-mess' && !ui.reduceFlicker) renderer.shake(0.18);
      burst('steam', 372, 486, name === 'cook-mess' ? '#c4b5fd' : '#ffd9a0');
      if (name === 'cook-good') burst('stars', 372, 470, '#fde68a');
      const d = G.battle && G.battle.lastCook;
      if (d && name !== 'sizzle') {
        if (!ui.reduceFlicker) renderer.cookFx(d); // bowl pops out of the wok
        renderer.float(760, 452, `${d.name}  ${d.taste} x ${d.heat} = ${d.score}`, d.isMess ? '#fca5a5' : '#86efac', 24);
        if (!d.isMess && G.battle.guests.some((g) => g.intent && d.tags && d.tags.includes(g.intent))) audio.sfx('match');
      }
    } else if (name === 'serve') {
      serveHandled = true;
      const info = G.battle && G.battle.lastServe;
      if (info && !ui.reduceFlicker) {
        renderer.serveFx(info); // dish flies to the guest, coins stream home
      } else {
        if (!ui.reduceFlicker) { renderer.shake(0.35); renderer.ring(640, 300, '#86efac', 190); }
        burst('hearts', 640, 300);
        burst('stars', 640, 290, '#fde68a');
        renderer.float(640, 262, info && !info.match ? 'Not their craving' : 'Served!', info && !info.match ? '#fca5a5' : '#86efac', 26);
        if (info) renderer.float(640, 292, `+${info.coins} coins`, '#facc15', 22);
      }
    } else if (name === 'coin') {
      if (!serveHandled) burst('coins', 640, 320); // tip jar etc.; serves stream their own coins
    } else if (name === 'angry') {
      if (serveHandled) { /* the serve banner already announced the storm-off */ }
      else if (!ui.reduceFlicker && G.battle && G.battle.lastStorm) renderer.stormFx(G.battle.lastStorm);
      else {
        burst('puff', 640, 300, '#fca5a5');
        renderer.float(640, 262, 'Stormed off!', '#f87171', 24);
      }
    } else if (name === 'battle-win' || name === 'win') {
      burst('confetti', 640, 330);
      burst('stars', 640, 400, '#facc15');
      if (!ui.reduceFlicker) renderer.ring(640, 400, '#fde68a', 260);
    } else if (name === 'callout') {
      burst('stars', 640, 260, '#7dd3fc');
      renderer.float(640, 300, 'Lanterns raised!', '#7dd3fc');
    } else if (name === 'turn' || name === 'battle-start') {
      audio.sfx('deal');
    } else if (name === 'market-buy') {
      burst('coins', 640, 360);
      burst('stars', 640, 340, '#5eead4');
    }
  }
}

function syncUi() {
  ui.musicOn = audio.musicOn;
  ui.sfxOn = audio.sfxOn;
  audio.setIntensity(G.screen === 'battle' ? 1 : 0);
  if (G.screen !== lastScreen) {
    if ((G.screen === 'win' || G.screen === 'lose') && G.run) {
      const score = scoreRun(G);
      if (score > ui.best) { ui.best = score; saveBest(ui.best); }
      const mode = modeOf(G);
      if (score > (ui.bestByMode[mode] || 0)) { ui.bestByMode[mode] = score; saveBestByMode(); }
    }
    lastScreen = G.screen;
  }
  if (G.msg !== lastMsg) {
    lastMsg = G.msg;
    status.textContent = G.msg;
  }
}

function startRun(mode) {
  ui.overlay = null;
  const m = mode || ui.mode || 'classic';
  ui.mode = m;
  if (m === 'daily') {
    const { seed, label } = dailySeed();
    G.rng = mulberry(seed);
    newRun(G, { mode: m, seedLabel: label });
  } else {
    if (!mode && G.run) { /* restart keeps the current run's mode and rng stream */ }
    else G.rng = mulberry(Math.floor(Math.random() * 4294967296));
    newRun(G, { mode: m, seedLabel: '' });
  }
}

// Play a hand card and launch its clone along an arc (into the wok, or over
// the guests for specials). The rules resolve instantly; the flight is
// catch-up theatre and never blocks the next click.
function playCardAt(index, rect) {
  const card = G.battle && G.battle.hand[index];
  const view = card ? cardView(card) : null;
  const ok = playHandCard(G, index);
  if (ok && view && !ui.reduceFlicker) renderer.flyCard(view, rect || renderer.handRect(index));
  return ok;
}

function handleAction(id, data, rect) {
  audio.unlock();
  if (ui.overlay) {
    if (id === 'ov-close' || id === 'ov-resume') ui.overlay = null;
    else if (id === 'ov-restart') startRun();
    return;
  }
  if (id === 'start' || id === 'restart-run') { startRun(ui.mode); return; }
  if (id.startsWith('mode:')) { startRun(data); return; }
  if (id === 'to-title') { G.screen = 'title'; G.run = null; G.battle = null; return; }
  if (id === 'btn-deck') { ui.overlay = 'deck'; return; }
  if (id === 'btn-codex') { ui.overlay = 'codex'; return; }
  if (id === 'btn-help') { ui.overlay = 'help'; return; }
  if (id === 'btn-music') {
    const on = !audio.musicOn;
    audio.setMusic(on); audio.setSfx(on);
    return;
  }
  if (id === 'btn-flicker') { ui.reduceFlicker = !ui.reduceFlicker; return; }
  if (!G.run) return;
  if (id.startsWith('node:')) enterNode(G, data);
  else if (id.startsWith('hand:')) playCardAt(data, rect);
  else if (id.startsWith('pot:')) removeFromPot(G, data);
  else if (id.startsWith('guest:')) serveGuest(G, data);
  else if (id === 'cook') cookPot(G);
  else if (id === 'endturn') endTurn(G);
  else if (id.startsWith('offer:') || id.startsWith('offer-card:')) chooseMarket(G, data);
  else if (id === 'market-skip') skipMarket(G);
  else if (id.startsWith('event:')) chooseEvent(G, data);
  else if (id.startsWith('rest:')) chooseRest(G, data);
}

let lastHoverId = null;
canvas.addEventListener('pointermove', (event) => {
  ui.pointer = renderer.toLogical(event.clientX, event.clientY);
  const boxes = renderer.getHitboxes();
  let id = null;
  for (let i = boxes.length - 1; i >= 0; i -= 1) {
    const b = boxes[i];
    if (ui.pointer.x >= b.x && ui.pointer.x <= b.x + b.w && ui.pointer.y >= b.y && ui.pointer.y <= b.y + b.h) { id = b.id; break; }
  }
  canvas.style.cursor = id ? 'pointer' : 'default';
  if (id && id !== lastHoverId && !shot) audio.sfx('hover');
  lastHoverId = id;
});
canvas.addEventListener('pointerleave', () => { ui.pointer = null; lastHoverId = null; });

canvas.addEventListener('pointerdown', (event) => {
  audio.unlock();
  const p = renderer.toLogical(event.clientX, event.clientY);
  const boxes = renderer.getHitboxes();
  for (let i = boxes.length - 1; i >= 0; i -= 1) {
    const b = boxes[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (!b.id.startsWith('hand:') && !b.id.startsWith('guest:')) audio.sfx('click');
      handleAction(b.id, b.data, { x: b.x, y: b.y, w: b.w, h: b.h });
      return;
    }
  }
});

function handleKeys() {
  const actions = input.takeActions();
  if (!actions) return;
  audio.unlock();
  if (actions & ACT_MUTE) {
    const on = !audio.musicOn;
    audio.setMusic(on); audio.setSfx(on);
  }
  if (actions & ACT_PAUSE) {
    if (ui.overlay === 'pause') ui.overlay = null;
    else if (ui.overlay) ui.overlay = null;
    else if (G.screen === 'battle' || G.screen === 'map') ui.overlay = 'pause';
  }
  if (actions & ACT_RESTART) {
    if (G.run && G.screen !== 'title') startRun();
  }
  if (ui.overlay) return;
  const handIdx = handActionIndex(actions);
  if (handIdx >= 0 && G.screen === 'battle') playCardAt(handIdx, renderer.handRect(handIdx));
  if (actions & ACT_COOK) {
    if (G.screen === 'battle') cookPot(G);
    else if (G.screen === 'title' || G.screen === 'win' || G.screen === 'lose') startRun();
  } else if (actions & ACT_CONFIRM) {
    if (G.screen === 'title' || G.screen === 'win' || G.screen === 'lose') startRun();
  }
}

if (shot) {
  if (G.stageFx) renderer.stageFx(G.stageFx); // frozen mid-flight cover moment
  let painted = 0;
  function paint() {
    renderer.draw(G, ui, 1500);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
} else {
  status.textContent = 'Night Market Stall — cook to order: 70 cards, 44 recipes, 24 relics, 20 guests, 3 acts. Click a mode card — Classic, Daily, Endless or Challenge — to start.';
  function frame(now) {
    requestAnimationFrame(frame);
    handleKeys();
    drainFx();
    syncUi();
    renderer.draw(G, ui, now);
  }
  requestAnimationFrame(frame);
}
