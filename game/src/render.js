// Renderer core: owns the canvas, the shared drawing state and the frame
// loop, and wires the drawing modules together. The art itself lives in
// focused modules, each a factory over the shared context R:
//   paint.js    paper/ink textures, display lettering, ribbons
//   stage.js    backdrop, stall cart, wok
//   people.js   guests and the player chef
//   cards.js    card faces, buttons, count strip, HUD
//   battle.js   the battle screen
//   screens.js  title and night map
//   panels.js   market/event/rest/settlement/overlays
//   flight.js   card/dish/coin flight triggers (fx.js animates them)
// The renderer returns this frame's clickable hitboxes so the shell never
// guesses coordinates. All rules live in world.js; this only presents them.

import { FIELD, FONT_UI, PALETTE } from './config.js';
import { drawIcon as drawIconRaw } from './icons.js';
import { createFx } from './fx.js';
import { createPaint } from './paint.js';
import { createStage } from './stage.js';
import { createPeople } from './people.js';
import { createCards } from './cards.js';
import { createBattle } from './battle.js';
import { createScreens } from './screens.js';
import { createPanels } from './panels.js';
import { createFlight } from './flight.js';

const C = PALETTE;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let hitboxes = [];
  let prevBoxes = [];
  // Mutable drawing state shared across modules (clocks, pulses, caches).
  const state = {
    lastNow: 0,
    trauma: 0, // screen-shake energy, decays per frame
    hoverId: null, // hitbox id under the pointer (from last frame's boxes)
    screenKey: null,
    screenT0: 0, // when the current screen entered (drives entrance easing)
    firstFrame: true,
    wokSquashAt: -1e9, // a card just landed in the soup
    coinPulseAt: -1e9, // a flown coin just reached the HUD counter
    chefActionAt: -1e9, // chef toss/serve flourish start (ms, renderer clock)
    paperPattern: null,
    washCanvas: null,
    backdropCanvas: null,
  };
  const S = state;

  // Entrance easing: progress 0..1 for an element that arrives `delay` ms after
  // the screen, over `dur` ms. The very first frame counts as long-settled so
  // screenshot staging renders the finished composition, not a mid-flight one.
  function animP(delay = 0, dur = 420) {
    const t = (S.lastNow - S.screenT0 - delay) / dur;
    return t <= 0 ? 0 : t >= 1 ? 1 : t;
  }
  function easeOutCubic(t) { return 1 - (1 - t) * (1 - t) * (1 - t); }
  function easeOutBack(t) {
    const c = 1.70158; const u = t - 1;
    return 1 + (c + 1) * u * u * u + c * u * u;
  }
  const rise = (delay, dist = 26) => (1 - easeOutCubic(animP(delay))) * dist;
  const isHover = (id) => S.hoverId === id;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function toLogical(cx, cy) {
    const rect = canvas.getBoundingClientRect();
    const px = (cx - rect.left) * (canvas.width / rect.width);
    const py = (cy - rect.top) * (canvas.height / rect.height);
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  function text(str, x, y, size, color, align = 'left', font = FONT_UI, bold = false, baseline = 'top') {
    ctx.font = `${bold ? '700 ' : ''}${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(str, x, y);
  }

  function box(id, x, y, w, h, data) { hitboxes.push({ id, x, y, w, h, data }); }

  const drawIcon = (icon, x, y, s) => drawIconRaw(ctx, icon, x, y, s);

  // Shared context handed to every drawing module. Modules destructure the
  // helpers and earlier modules' functions at creation, so wiring order is
  // dependency order: paint -> stage -> people -> cards -> battle/screens/
  // panels -> flight.
  const R = {
    ctx, state, text, box, drawIcon, animP, easeOutCubic, easeOutBack, rise, isHover,
    fx: createFx(),
    moodFx: [], // {slot, kind, until} guest face override after a serve
  };
  Object.assign(R, createPaint(R));
  Object.assign(R, createStage(R));
  Object.assign(R, createPeople(R));
  Object.assign(R, createCards(R));
  Object.assign(R, createBattle(R));
  Object.assign(R, createScreens(R));
  Object.assign(R, createPanels(R));
  Object.assign(R, createFlight(R));
  const { fx, moodFx } = R;

  function draw(G, ui, now) {
    const dt = S.lastNow ? Math.min(0.05, (now - S.lastNow) / 1000) : 0.016;
    S.lastNow = now;
    prevBoxes = hitboxes;
    hitboxes = [];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = C.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    S.trauma = Math.max(0, S.trauma - dt * 2.4);
    const shakeAmp = S.trauma * S.trauma * 14;
    const shX = shakeAmp ? Math.sin(now / 31) * shakeAmp : 0;
    const shY = shakeAmp ? Math.cos(now / 27) * shakeAmp * 0.7 : 0;
    const shR = shakeAmp ? Math.sin(now / 43) * S.trauma * S.trauma * 0.006 : 0;
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x + shX * view.scale, view.y + shY * view.scale);
    if (shR) { ctx.translate(FIELD.width / 2, FIELD.height / 2); ctx.rotate(shR); ctx.translate(-FIELD.width / 2, -FIELD.height / 2); }
    const screen = G.screen;
    // hover: hit-test the pointer against last frame's boxes (one frame of lag
    // is invisible and avoids a layout feedback loop)
    S.hoverId = null;
    if (ui.pointer && !ui.overlay) {
      for (let i = prevBoxes.length - 1; i >= 0; i -= 1) {
        const b = prevBoxes[i];
        if (ui.pointer.x >= b.x && ui.pointer.x <= b.x + b.w && ui.pointer.y >= b.y && ui.pointer.y <= b.y + b.h) {
          S.hoverId = b.id;
          break;
        }
      }
    }
    const key = screen + (G.battle ? `:${G.battle.turn}:${G.battle.servedCount}` : '');
    if (key !== S.screenKey) {
      S.screenKey = key;
      S.screenT0 = S.firstFrame ? now - 60000 : now;
    }
    S.firstFrame = false;
    if (screen === 'title') R.drawTitle(G, ui, now);
    else if (screen === 'map') { R.drawMap(G, ui, now); R.drawHud(G, ui); }
    else if (screen === 'battle') { R.drawBattle(G, ui, now); R.drawHud(G, ui); }
    else if (screen === 'market') { R.drawMarket(G, ui, now); R.drawHud(G, ui); }
    else if (screen === 'event') { R.drawEvent(G, ui, now); R.drawHud(G, ui); }
    else if (screen === 'rest') { R.drawRest(G, ui, now); R.drawHud(G, ui); }
    else if (screen === 'win') R.drawEnd(G, ui, now, true);
    else if (screen === 'lose') R.drawEnd(G, ui, now, false);
    else R.drawTitle(G, ui, now);
    // (paper grain is baked into the backdrop wash + card faces; see paint.js)
    fx.draw(ctx, dt, {
      card: (view2, w, h) => R.drawCard(view2, -w / 2, -h / 2, w, h, {}),
      icon: drawIcon,
    });
    if (ui.overlay) R.drawOverlay(G, ui, now);
    return hitboxes;
  }

  return {
    draw, toLogical, view,
    getHitboxes: () => hitboxes,
    burst: (kind, x, y, color) => fx.burst(kind, x, y, color),
    ring: (x, y, color, maxR) => fx.ring(x, y, color, maxR),
    shake(amount) { S.trauma = Math.min(1, S.trauma + amount); },
    float: (x, y, txt, color, size) => fx.float(x, y, txt, color, size),
    flyCard: R.flyCard, cookFx: R.cookFx, serveFx: R.serveFx, stormFx: R.stormFx, stageFx: R.stageFx,
    handRect(i) {
      const b = hitboxes.find((hb) => hb.id === `hand:${i}`);
      return b ? { x: b.x, y: b.y, w: b.w, h: b.h } : null;
    },
    clearFx() { fx.clear(); moodFx.length = 0; },
  };
}
