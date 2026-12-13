// Cards and shared UI bits: the printed card face (paper grain, ink edge,
// cost orb, taste/heat tags), buttons with hover lift, the bottom count
// strip that carries the dossier numbers into every screenshot, and the HUD.

import { FIELD, FONT_UI, PALETTE } from './config.js';
import { COUNTS, MODES } from './data.js';
import { rr } from './paint.js';
import { actOf, loopOf, modeLabel, modeOf } from './world.js';

const C = PALETTE;

export function createCards(R) {
  const { ctx, text, box, drawIcon, isHover, makeTextures, inkStroke } = R;
  const S = R.state;

  // ---------------------------------------------------------- cards

  function drawCard(view, x, y, w, h, opts = {}) {
    const { affordable = true, selected = false, dim = false, completes = false, hover = false } = opts;
    ctx.save();
    if (dim) ctx.globalAlpha = 0.55;
    // drop shadow, deeper on hover (the card lifts off the table)
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    rr(ctx, x + 2, y + (hover ? 9 : 5), w, h, 10); ctx.fill();
    const faceGrad = ctx.createLinearGradient(x, y, x, y + h);
    if (view.special) { faceGrad.addColorStop(0, '#3a2a18'); faceGrad.addColorStop(1, '#241a10'); }
    else { faceGrad.addColorStop(0, '#fbf3df'); faceGrad.addColorStop(1, '#eeddc0'); }
    ctx.fillStyle = faceGrad;
    rr(ctx, x, y, w, h, 10); ctx.fill();
    makeTextures();
    if (S.paperPattern) { // printed-card paper grain, clipped to the face
      ctx.save();
      rr(ctx, x, y, w, h, 10); ctx.clip();
      ctx.globalAlpha = view.special ? 0.5 : 0.65;
      ctx.fillStyle = S.paperPattern;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }
    ctx.strokeStyle = completes ? '#2dd4bf' : view.upgraded ? '#f59e0b' : (view.special ? '#b45309' : C.cardEdge);
    ctx.lineWidth = completes || view.upgraded ? 3.5 : 2;
    rr(ctx, x, y, w, h, 10); ctx.stroke();
    inkStroke(x, y, w, h, 10, view.special ? 'rgba(251,191,36,0.5)' : 'rgba(90,60,20,0.55)', 1.7);
    ctx.save(); // printed-card light: bright top edge, shaded foot
    rr(ctx, x, y, w, h, 10); ctx.clip();
    const faceLight = ctx.createLinearGradient(x, y, x, y + h);
    faceLight.addColorStop(0, 'rgba(255,255,255,0.20)');
    faceLight.addColorStop(0.3, 'rgba(255,255,255,0)');
    faceLight.addColorStop(1, 'rgba(90,55,15,0.16)');
    ctx.fillStyle = faceLight;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    // concentric inner frame (outer radius = inner + padding)
    ctx.strokeStyle = view.special ? 'rgba(251,191,36,0.35)' : 'rgba(138,109,59,0.4)';
    ctx.lineWidth = 1.5;
    rr(ctx, x + 4, y + 4, w - 8, h - 8, 7); ctx.stroke();
    if (completes) {
      ctx.save();
      ctx.translate(x + w / 2, y - 2);
      ctx.rotate(-0.04);
      ctx.fillStyle = '#0f766e';
      rr(ctx, -52, -12, 104, 23, 11); ctx.fill();
      ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 2;
      rr(ctx, -52, -12, 104, 23, 11); ctx.stroke();
      text('COMPLETES!', 0, 0, 13, '#ecfdf5', 'center', FONT_UI, true, 'middle');
      ctx.restore();
    }
    // cost orb with flame glyph (red when unaffordable)
    ctx.fillStyle = affordable ? '#e8590c' : '#7f1d1d';
    ctx.beginPath(); ctx.arc(x + 16, y + 16, 12.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = affordable ? '#ffd9a0' : '#fca5a5'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + 16, y + 16, 12.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; // glossy orb highlight
    ctx.beginPath(); ctx.ellipse(x + 11.5, y + 10.5, 4.6, 3.2, -0.6, 0, Math.PI * 2); ctx.fill();
    text(String(view.cost), x + 16, y + 16, 15, '#fff', 'center', FONT_UI, true, 'middle');
    if (view.upgraded) drawIcon('upgrade', x + w - 15, y + 15, 24);
    // art window: tinted by the ingredient's own colour, icon on a lit pedestal
    const artY = y + 32; const artH = h * 0.36;
    ctx.fillStyle = view.special ? '#453016' : '#efe3c8';
    rr(ctx, x + 8, artY, w - 16, artH, 8); ctx.fill();
    const glow = ctx.createRadialGradient(x + w / 2, artY + artH / 2, 4, x + w / 2, artY + artH / 2, w * 0.52);
    glow.addColorStop(0, view.special ? 'rgba(251,191,36,0.4)' : 'rgba(255,214,140,0.75)');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    rr(ctx, x + 8, artY, w - 16, artH, 8); ctx.fill();
    ctx.save(); // recessed art window: inner shadow along the top
    rr(ctx, x + 8, artY, w - 16, artH, 8); ctx.clip();
    const winShade = ctx.createLinearGradient(x, artY, x, artY + artH);
    winShade.addColorStop(0, 'rgba(70,45,15,0.30)');
    winShade.addColorStop(0.35, 'rgba(70,45,15,0)');
    winShade.addColorStop(1, 'rgba(70,45,15,0.14)');
    ctx.fillStyle = winShade;
    ctx.fillRect(x + 8, artY, w - 16, artH);
    ctx.restore();
    ctx.fillStyle = 'rgba(90,60,20,0.28)';
    ctx.beginPath(); ctx.ellipse(x + w / 2, artY + artH - 7, w * 0.3, 6, 0, 0, Math.PI * 2); ctx.fill();
    drawIcon(view.icon, x + w / 2, artY + artH / 2, Math.min(w - 30, h * 0.37));
    // name
    ctx.fillStyle = view.special ? '#ffd9a0' : '#3a2a14';
    text(view.name, x + w / 2, y + 36 + h * 0.36, Math.min(17, w / 8.4), view.special ? '#ffd9a0' : '#3a2a14', 'center', FONT_UI, true);
    if (!view.special && view.tags && view.tags.length) {
      text(view.tags.slice(0, 2).join(' · ').toUpperCase(), x + w / 2, y + h - 44, 10.5, '#8a6d3b', 'center', FONT_UI, true, 'middle');
    }
    // taste/heat tags
    if (!view.special) {
      const ty = y + h - 30;
      ctx.fillStyle = '#2dd4bf';
      rr(ctx, x + 8, ty, (w - 20) / 2, 20, 6); ctx.fill();
      ctx.fillStyle = '#e8590c';
      rr(ctx, x + 12 + (w - 20) / 2, ty, (w - 20) / 2, 20, 6); ctx.fill();
      text(`TASTE ${view.taste}`, x + 8 + (w - 20) / 4, ty + 10, 12.5, '#083f3a', 'center', FONT_UI, true, 'middle');
      text(`HEAT ${view.heat}`, x + 12 + (w - 20) / 2 + (w - 20) / 4, ty + 10, 12.5, '#fff', 'center', FONT_UI, true, 'middle');
    } else {
      const kindLabel = { haggle: 'HAGGLE', haggle2: 'HAGGLE', coupon: 'COUPON', firework: 'FREE!', rush: 'FREE!', draw2: 'DRAW', draw3: 'DRAW', broth2: 'BROTH', sample: 'SAMPLES', tipjar: 'COINS', parade: 'PARADE', patience3: 'PATIENCE' }[view.kind] || 'CALL-OUT';
      text(kindLabel, x + w / 2, y + h - 24, 12, '#ffb347', 'center', FONT_UI, true, 'middle');
    }
    if (selected) {
      ctx.strokeStyle = C.teal; ctx.lineWidth = 3.5;
      rr(ctx, x - 3, y - 3, w + 6, h + 6, 12); ctx.stroke();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------- shared UI bits

  function drawButton(id, label, x, y, w, h, opts = {}) {
    const { primary = false, disabled = false, small = false } = opts;
    const hov = !disabled && id && isHover(id);
    const yy = y - (hov ? 2 : 0);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    rr(ctx, x, y + 3, w, h, 9); ctx.fill();
    ctx.fillStyle = disabled ? '#3a3f52' : primary ? (hov ? '#d97706' : '#b45309') : (hov ? '#2e3860' : '#232a47');
    rr(ctx, x, yy, w, h, 9); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    rr(ctx, x + 2, yy + 2, w - 4, h * 0.42, 7); ctx.fill();
    ctx.strokeStyle = hov ? '#fde68a' : primary ? '#fbbf24' : '#4a5480'; ctx.lineWidth = hov ? 2.5 : 2;
    rr(ctx, x, yy, w, h, 9); ctx.stroke();
    text(label, x + w / 2, yy + h / 2, small ? 14 : 17, disabled ? '#8a90a8' : '#f2ead8', 'center', FONT_UI, true, 'middle');
    if (id) box(id, x, y, w, h);
  }

  // Bottom count strip: the dossier numbers, readable in every screenshot.
  function drawCountStrip() {
    ctx.fillStyle = 'rgba(8,10,22,0.94)';
    ctx.fillRect(0, FIELD.height - 38, FIELD.width, 38);
    ctx.fillStyle = C.lantern;
    ctx.fillRect(0, FIELD.height - 38, FIELD.width, 2);
    const items = [[COUNTS.cards, 'CARDS'], [COUNTS.recipes, 'RECIPES'], [COUNTS.tools, 'RELICS'],
      [COUNTS.guests, 'GUESTS'], [COUNTS.events, 'EVENTS'], [COUNTS.modes, 'MODES'], [3, 'ACTS']];
    const widths = items.map(([n, label]) => {
      ctx.font = `700 21px ${FONT_UI}`;
      const nw = ctx.measureText(String(n)).width;
      ctx.font = `700 14px ${FONT_UI}`;
      return nw + 5 + ctx.measureText(label).width;
    });
    const total = widths.reduce((a, b) => a + b, 0) + (items.length - 1) * 46;
    let x = (FIELD.width - total) / 2;
    items.forEach(([n, label], i) => {
      ctx.font = `700 21px ${FONT_UI}`;
      const nw = ctx.measureText(String(n)).width;
      text(String(n), x, FIELD.height - 19, 21, '#facc15', 'left', FONT_UI, true, 'middle');
      text(label, x + nw + 5, FIELD.height - 18, 14, '#ffd9a0', 'left', FONT_UI, true, 'middle');
      x += widths[i];
      if (i < items.length - 1) {
        ctx.fillStyle = '#ff8a3c';
        ctx.beginPath(); ctx.ellipse(x + 23, FIELD.height - 19, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
        x += 46;
      }
    });
  }

  function drawHud(G, ui) {
    const run = G.run;
    ctx.fillStyle = 'rgba(10,13,26,0.94)';
    ctx.fillRect(0, 0, FIELD.width, 56);
    ctx.fillStyle = C.panelEdge;
    ctx.fillRect(0, 56, FIELD.width, 2);
    // reputation (the player's HP) with heart icon + bar
    drawIcon('heart', 24, 28, 30);
    text(`Rep ${run.rep}/20`, 44, 28, 17, run.rep <= 5 ? '#fca5a5' : '#f2ead8', 'left', FONT_UI, true, 'middle');
    ctx.fillStyle = '#3a2340';
    rr(ctx, 130, 20, 72, 15, 7); ctx.fill();
    ctx.fillStyle = run.rep <= 5 ? C.bad : '#e05a8a';
    if (run.rep > 0) { rr(ctx, 131, 21, Math.max(6, 70 * (run.rep / 20)), 13, 6); ctx.fill(); }
    const coinPulse = Math.max(0, 1 - (S.lastNow - S.coinPulseAt) / 320);
    if (coinPulse > 0) {
      ctx.strokeStyle = `rgba(250,204,21,${coinPulse * 0.8})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(224, 28, 17 + (1 - coinPulse) * 13, 0, Math.PI * 2); ctx.stroke();
    }
    drawIcon('coin', 224, 28, 28 + coinPulse * 9);
    text(`${run.coins}`, 244, 28, 17 + coinPulse * 3, C.gold, 'left', FONT_UI, true, 'middle');
    const endless = modeOf(G) === 'endless';
    text(endless ? `Act ${actOf(run.watch)}/3 · Loop ${loopOf(run.watch) + 1}` : `Act ${actOf(run.watch)}/3`,
      322, 28, 17, C.teal, 'left', FONT_UI, true, 'middle');
    for (let w = 1; w <= 3; w += 1) {
      const act = actOf(run.watch);
      const lit = (endless && loopOf(run.watch) > 0) || w <= act;
      ctx.globalAlpha = lit ? 1 : 0.32;
      drawIcon('lantern', 458 + (w - 1) * 21, 28, 30);
      ctx.globalAlpha = 1;
    }
    // mode pill — always visible, color-coded per mode
    const modeDef = MODES.find((m) => m.id === modeOf(G));
    const pillTxt = modeLabel(G);
    ctx.font = `700 14px ${FONT_UI}`;
    const pillW = ctx.measureText(pillTxt).width + 26;
    ctx.fillStyle = modeDef ? modeDef.color : '#f59e0b';
    rr(ctx, 512, 12, pillW, 32, 16); ctx.fill();
    text(pillTxt, 512 + pillW / 2, 28, 14, '#141126', 'center', FONT_UI, true, 'middle');
    let infoX = 512 + pillW + 16;
    if (G.battle && G.screen === 'battle') {
      const B = G.battle;
      text(`Turn ${B.turn}`, infoX, 28, 15.5, C.muted, 'left', FONT_UI, true, 'middle');
      infoX += 58;
      const flames = Math.max(B.maxEnergy, Math.min(6, B.energy));
      for (let i = 0; i < flames; i += 1) {
        ctx.fillStyle = i < B.energy ? '#ff8a3c' : '#3a3f52';
        ctx.beginPath();
        ctx.moveTo(infoX + i * 19, 39);
        ctx.quadraticCurveTo(infoX + 8 + i * 19, 15, infoX + 16 + i * 19, 39);
        ctx.closePath(); ctx.fill();
      }
      infoX += flames * 19 + 12;
      text(`Draw ${B.drawPile.length} · Disc ${B.discardPile.length}`, infoX, 28, 15, '#ffd9a0', 'left', FONT_UI, true, 'middle');
    } else {
      text(`Deck ${run.deck.length} cards`, infoX, 28, 15, '#ffd9a0', 'left', FONT_UI, true, 'middle');
    }
    let bx = 952;
    const bw = 58;
    drawButton('btn-deck', 'Deck', bx, 10, bw, 36, { small: true }); bx += bw + 6;
    drawButton('btn-codex', 'Codex', bx, 10, bw, 36, { small: true }); bx += bw + 6;
    drawButton('btn-help', 'Help', bx, 10, bw, 36, { small: true }); bx += bw + 6;
    drawButton('btn-music', ui.musicOn ? 'Music' : 'Muted', bx, 10, bw, 36, { small: true }); bx += bw + 6;
    drawButton('btn-flicker', ui.reduceFlicker ? 'Calm FX' : 'FX', bx, 10, bw, 36, { small: true });
  }

  return { drawCard, drawButton, drawCountStrip, drawHud };
}
