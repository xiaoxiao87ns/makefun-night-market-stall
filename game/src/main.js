// Boot and shell: the fixed rAF loop, pointer hit-testing against the renderer's hitboxes,
// keyboard actions, overlays (pause/help/codex/deck), sound triggers from world fx events,
// and the ?shot= screenshot mode. All rules live in world.js; this file only presents them.

import { BEST_KEY } from './config.js';
import { createAudio } from './audio.js';
import { ACT_COOK, ACT_CONFIRM, ACT_MUTE, ACT_PAUSE, ACT_RESTART, createInput, handActionIndex } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import {
  chooseEvent, chooseMarket, chooseRest, cookPot, createGame, endTurn, enterNode,
  newRun, playHandCard, removeFromPot, serveGuest, skipMarket,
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
};

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(v) {
  try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* private window: best lasts this visit */ }
}
ui.best = readBest();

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
  for (const name of events) {
    audio.sfx(name);
    // Calm FX: particles off, the floating numbers stay (they carry the accounting)
    const burst = (kind, x, y, color) => { if (!ui.reduceFlicker) renderer.burst(kind, x, y, color); };
    if (name === 'pot') {
      burst('spark', 410, 520, '#ffb347');
    } else if (name === 'cook-good' || name === 'cook-mess' || name === 'sizzle') {
      burst('steam', 410, 520, name === 'cook-mess' ? '#c4b5fd' : '#ffd9a0');
      const d = G.battle && G.battle.lastCook;
      if (d) renderer.float(410, 470, `${d.name}  ${d.taste} x ${d.heat} = ${d.score}`, d.isMess ? '#fca5a5' : '#86efac');
    } else if (name === 'serve') {
      burst('spark', 640, 330, '#facc15');
      renderer.float(640, 300, 'Served!', '#86efac');
    } else if (name === 'coin') {
      burst('spark', 640, 320, '#facc15');
    } else if (name === 'angry') {
      renderer.float(640, 300, 'Stormed off!', '#f87171');
    } else if (name === 'battle-win') {
      burst('spark', 640, 400, '#facc15');
      burst('steam', 410, 520, '#ffd9a0');
    } else if (name === 'callout') {
      renderer.float(640, 300, 'Lanterns raised!', '#7dd3fc');
    }
  }
}

function syncUi() {
  ui.musicOn = audio.musicOn;
  ui.sfxOn = audio.sfxOn;
  if (G.screen !== lastScreen) {
    if ((G.screen === 'win' || G.screen === 'lose') && G.run && G.run.coins > ui.best) {
      ui.best = G.run.coins;
      saveBest(ui.best);
    }
    lastScreen = G.screen;
  }
  if (G.msg !== lastMsg) {
    lastMsg = G.msg;
    status.textContent = G.msg;
  }
}

function startRun() {
  ui.overlay = null;
  newRun(G);
}

function handleAction(id, data) {
  audio.unlock();
  if (ui.overlay) {
    if (id === 'ov-close' || id === 'ov-resume') ui.overlay = null;
    else if (id === 'ov-restart') startRun();
    return;
  }
  if (id === 'start' || id === 'restart-run') { startRun(); return; }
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
  else if (id.startsWith('hand:')) playHandCard(G, data);
  else if (id.startsWith('pot:')) removeFromPot(G, data);
  else if (id.startsWith('guest:')) serveGuest(G, data);
  else if (id === 'cook') cookPot(G);
  else if (id === 'endturn') endTurn(G);
  else if (id.startsWith('offer:') || id.startsWith('offer-card:')) chooseMarket(G, data);
  else if (id === 'market-skip') skipMarket(G);
  else if (id.startsWith('event:')) chooseEvent(G, data);
  else if (id.startsWith('rest:')) chooseRest(G, data);
}

canvas.addEventListener('pointerdown', (event) => {
  audio.unlock();
  const p = renderer.toLogical(event.clientX, event.clientY);
  const boxes = renderer.getHitboxes();
  for (let i = boxes.length - 1; i >= 0; i -= 1) {
    const b = boxes[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      handleAction(b.id, b.data);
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
  if (handIdx >= 0 && G.screen === 'battle') playHandCard(G, handIdx);
  if (actions & ACT_COOK) {
    if (G.screen === 'battle') cookPot(G);
    else if (G.screen === 'title' || G.screen === 'win' || G.screen === 'lose') startRun();
  } else if (actions & ACT_CONFIRM) {
    if (G.screen === 'title' || G.screen === 'win' || G.screen === 'lose') startRun();
  }
}

if (shot) {
  let painted = 0;
  function paint() {
    renderer.draw(G, ui, 1500);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
} else {
  status.textContent = 'Night Market Stall: The Three-Watch Menu. Press Space or click Open the Stall to start.';
  function frame(now) {
    requestAnimationFrame(frame);
    handleKeys();
    drainFx();
    syncUi();
    renderer.draw(G, ui, now);
  }
  requestAnimationFrame(frame);
}
