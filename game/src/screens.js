// Title and map: the mode menu with quantity badges and tutorial strip, and
// the night map (glowing reachable nodes, animated gold paths, boss preview
// side panel). Each screen registers its own hitboxes as it draws.

import { FIELD, FONT, FONT_UI, PALETTE } from './config.js';
import { COUNTS, MODES, TOOLS } from './data.js';
import { rr } from './paint.js';
import { actOf, availableNodes, loopOf, modeOf, nodeById, scoreRun } from './world.js';

const C = PALETTE;

export function createScreens(R) {
  const {
    ctx, text, box, drawIcon, animP, easeOutBack, rise, isHover, displayText,
    drawBackdrop, drawStall, drawGuest, drawPlayerChef, drawCountStrip,
  } = R;

  // ---------------------------------------------------------- screens

  function drawTitle(G, ui, now) {
    drawBackdrop(now, ui.reduceFlicker);
    drawStall(now, ui.reduceFlicker, false);
    drawPlayerChef(150, 210, now, ui.reduceFlicker, false, 0.92);
    const titleGuests = [
      { name: 'River Fisher', typeId: 'fisher', intent: 'seafood', intentLabel: 'Wants seafood', patience: 7, maxPatience: 8 },
      { name: 'Food Blogger', typeId: 'blogger', intent: 'craving', intentLabel: 'Craves Mapo Tofu', patience: 6, maxPatience: 8 },
      { name: 'Excited Kid', typeId: 'kid', intent: 'sweet', intentLabel: 'Wants sweet', patience: 5, maxPatience: 6 },
    ];
    titleGuests.forEach((g, i) => {
      const gx2 = 372 + i * 262;
      ctx.fillStyle = 'rgba(12,16,34,0.90)';
      rr(ctx, gx2 - 6, 188, 252, 230, 14); ctx.fill();
      drawGuest(g, gx2, 194, 240, 218, now, ui.reduceFlicker, i === 1, {});
    });
    ctx.fillStyle = 'rgba(8,10,22,0.92)';
    rr(ctx, 250, 436, 780, 248, 16); ctx.fill();
    ctx.strokeStyle = C.lantern; ctx.lineWidth = 2;
    rr(ctx, 250, 436, 780, 248, 16); ctx.stroke();
    text('Cook to order: build a deck, work the wok, serve the night crowd.', FIELD.width / 2, 450, 22, '#f2ead8', 'center', FONT, false);
    // quantity badges — the numbers up front, like the top-ranked entries
    const badges = [`${COUNTS.cards} CARDS`, `${COUNTS.recipes} RECIPES`, `${COUNTS.tools} RELICS`, `${COUNTS.guests} GUESTS`, `${COUNTS.modes} MODES`, '3 ACTS'];
    ctx.font = `700 15px ${FONT_UI}`;
    const bwTot = badges.reduce((sum, b) => sum + ctx.measureText(b).width + 26, 0) + (badges.length - 1) * 9;
    let bx0 = (FIELD.width - bwTot) / 2;
    for (const b of badges) {
      const wdt = ctx.measureText(b).width + 26;
      ctx.fillStyle = 'rgba(180,83,9,0.92)';
      rr(ctx, bx0, 486, wdt, 30, 15); ctx.fill();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      rr(ctx, bx0, 486, wdt, 30, 15); ctx.stroke();
      text(b, bx0 + wdt / 2, 501, 15, '#fff7ed', 'center', FONT_UI, true, 'middle');
      bx0 += wdt + 9;
    }
    // mode menu: 4 real modes, each card starts that run
    const mw = 178; const mh = 118; const mgap = 14;
    let mx = (FIELD.width - (mw * 4 + mgap * 3)) / 2;
    MODES.forEach((m, mi) => {
      const sel = (ui.mode || 'classic') === m.id;
      const hovM = isHover(`mode:${m.id}`);
      const my = 530 + rise(200 + mi * 80, 30) - (hovM ? 6 : 0);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      rr(ctx, mx + 2, my + 7, mw, mh, 12); ctx.fill();
      ctx.fillStyle = sel ? 'rgba(60,36,10,0.95)' : hovM ? 'rgba(30,40,78,0.95)' : 'rgba(18,24,48,0.92)';
      rr(ctx, mx, my, mw, mh, 12); ctx.fill();
      ctx.strokeStyle = m.color; ctx.lineWidth = sel || hovM ? 4 : 2;
      rr(ctx, mx, my, mw, mh, 12); ctx.stroke();
      ctx.fillStyle = m.color;
      rr(ctx, mx, my, mw, 34, 12); ctx.fill();
      ctx.fillRect(mx, my + 18, mw, 16);
      text(m.name, mx + mw / 2, my + 17, 17, '#141126', 'center', FONT_UI, true, 'middle');
      m.lines.forEach((ln, i) => text(ln, mx + mw / 2, my + 46 + i * 19, 13.5, '#e8e2d0', 'center', FONT_UI, false));
      const best = ui.bestByMode && ui.bestByMode[m.id];
      if (best) text(`Best ${best}`, mx + mw / 2, my + mh - 14, 12, C.gold, 'center', FONT_UI, true, 'middle');
      box(`mode:${m.id}`, mx, 530, mw, mh, m.id);
      mx += mw + mgap;
    });
    text('Click a mode to open the stall · Space = Classic', FIELD.width / 2, 662, 14, C.muted, 'center');
    // three-step tutorial strip fills the frame and teaches the loop
    const steps = ['1  Click ingredients into the wok', '2  COOK — Taste x Heat = PTS', '3  Click the matching guest to serve'];
    steps.forEach((st, si) => {
      const sx = 190 + si * 310;
      ctx.fillStyle = 'rgba(12,16,34,0.85)';
      rr(ctx, sx, 700, 290, 42, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(255,179,71,0.6)'; ctx.lineWidth = 1.5;
      rr(ctx, sx, 700, 290, 42, 12); ctx.stroke();
      text(st, sx + 145, 721, 14.5, '#f2ead8', 'center', FONT_UI, true, 'middle');
    });
    drawCountStrip();
  }

  function drawMap(G, ui, now) {
    drawBackdrop(now, ui.reduceFlicker);
    const run = G.run;
    const map = run.map;
    // heading panel so lantern strings never fight the text
    ctx.fillStyle = 'rgba(8,10,22,0.74)';
    rr(ctx, 24, 64, 724, 82, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,179,71,0.35)'; ctx.lineWidth = 1.6;
    rr(ctx, 24, 64, 724, 82, 14); ctx.stroke();
    displayText(modeOf(G) === 'endless' ? `ACT ${actOf(run.watch)} OF 3 · LOOP ${loopOf(run.watch) + 1} — ENDLESS MAP` : `ACT ${actOf(run.watch)} OF 3 — NIGHT MAP`, 40, 92, 30, { align: 'left', spacing: 1.6 });
    text('Cook to order across 3 acts — choose your next stall; the path always ends at the boss guest.', 40, 112, 16, '#c3c9e4');
    // progress pips
    for (let w = 1; w <= 3; w += 1) {
      ctx.fillStyle = w < run.watch ? C.good : w === run.watch ? C.lantern : '#3a3f52';
      ctx.beginPath(); ctx.arc(792 + (w - 1) * 44, 105, 15, 0, Math.PI * 2); ctx.fill();
      text(String(w), 792 + (w - 1) * 44, 105, 15, '#141126', 'center', FONT_UI, true, 'middle');
    }
    const X0 = 130; const X1 = 1060; const Y0 = 210; const Y1 = 560;
    const pos = (n) => {
      const x = X0 + (n.col / (map.cols - 1)) * (X1 - X0);
      const count = map.byCol[n.col].length;
      const y = count === 1 ? (Y0 + Y1) / 2 : Y0 + (n.row / (count - 1)) * (Y1 - Y0);
      return { x, y };
    };
    const avail = new Set(availableNodes(G).map((n) => n.id));
    // market dressing so the map reads as a place, not a diagram: neighbour
    // stall silhouettes with striped awnings, a drifting crowd, lantern strings
    for (let i = 0; i < 6; i += 1) {
      const sx = 70 + i * 178; const sy = 618;
      ctx.fillStyle = 'rgba(10,12,28,0.72)';
      ctx.fillRect(sx, sy, 128, 64);
      for (let k = 0; k < 4; k += 1) {
        ctx.fillStyle = k % 2 ? 'rgba(140,59,42,0.85)' : 'rgba(232,201,122,0.8)';
        ctx.beginPath();
        ctx.moveTo(sx + k * 32, sy); ctx.lineTo(sx + k * 32 + 32, sy);
        ctx.lineTo(sx + k * 32 + 26, sy - 20); ctx.lineTo(sx + k * 32 + 6, sy - 20);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,190,90,0.55)';
      ctx.fillRect(sx + 14, sy + 16, 100, 34);
      ctx.fillStyle = 'rgba(60,30,10,0.9)';
      for (let k = 0; k < 5; k += 1) ctx.fillRect(sx + 20 + k * 20, sy + 22 + (k % 2) * 12, 12, 8);
    }
    for (let i = 0; i < 22; i += 1) {
      const cxp = 60 + ((i * 173) % 1020);
      const cyp = 640 + ((i * 37) % 44);
      const bob = ui.reduceFlicker ? 0 : Math.sin(now / 700 + i * 1.9) * 2;
      ctx.fillStyle = 'rgba(6,8,18,0.85)';
      ctx.beginPath(); ctx.arc(cxp, cyp + bob, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cxp, cyp + 20 + bob, 11, 14, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(217,164,65,0.5)'; ctx.lineWidth = 1.6;
    for (const [yBase, sag] of [[176, 26], [600, 20]]) {
      ctx.beginPath(); ctx.moveTo(24, yBase);
      ctx.quadraticCurveTo(560, yBase + sag * 2, 1096, yBase); ctx.stroke();
      for (let i = 0; i < 14; i += 1) {
        const t = i / 13;
        const lx = 24 + t * 1072;
        const ly = yBase + Math.sin(t * Math.PI) * sag + 12;
        drawIcon('lantern', lx, ly, 26);
      }
    }
    // midground market filling the map's middle: layered shophouse rows with
    // lit windows, neighbour stall canopies and crowd clusters between the
    // nodes, all dimmed so the glowing path still owns the eye
    for (let row = 0; row < 2; row += 1) {
      const baseY = row === 0 ? 452 : 578;
      const alpha = row === 0 ? 0.55 : 0.8;
      for (let i = 0; i < 7; i += 1) {
        const bw2 = 128 + ((i * 53 + row * 31) % 44);
        const bh2 = 92 + ((i * 71 + row * 47) % 74);
        const bx2 = 36 + i * 152 + (row ? 58 : 0);
        ctx.fillStyle = `rgba(16,20,42,${alpha})`;
        ctx.fillRect(bx2, baseY - bh2, bw2, bh2);
        ctx.fillStyle = `rgba(30,36,68,${alpha})`; // tiled roof cap
        ctx.beginPath();
        ctx.moveTo(bx2 - 8, baseY - bh2); ctx.lineTo(bx2 + bw2 / 2, baseY - bh2 - 26);
        ctx.lineTo(bx2 + bw2 + 8, baseY - bh2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = `rgba(255,179,71,${0.16 * alpha + 0.08})`; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(bx2 - 8, baseY - bh2); ctx.lineTo(bx2 + bw2 / 2, baseY - bh2 - 26); ctx.lineTo(bx2 + bw2 + 8, baseY - bh2); ctx.stroke();
        for (let wy = 0; wy < 3; wy += 1) { // lit windows, hashed on/off
          for (let wx = 0; wx < 3; wx += 1) {
            const lit = ((i * 7 + wx * 3 + wy * 5 + row * 11) % 4) !== 0;
            ctx.fillStyle = lit ? `rgba(255,196,100,${0.5 * alpha})` : `rgba(40,48,84,${alpha})`;
            ctx.fillRect(bx2 + 14 + wx * (bw2 / 3.4), baseY - bh2 + 16 + wy * 30, 17, 21);
            ctx.fillStyle = `rgba(60,30,10,${0.55 * alpha})`;
            ctx.fillRect(bx2 + 14 + wx * (bw2 / 3.4) + 7.5, baseY - bh2 + 16 + wy * 30, 2, 21);
          }
        }
        // striped stall canopy at street level of each shophouse
        const canY = baseY - 34;
        for (let k = 0; k < 5; k += 1) {
          ctx.fillStyle = k % 2 ? `rgba(140,59,42,${0.75 * alpha})` : `rgba(232,201,122,${0.7 * alpha})`;
          ctx.beginPath();
          ctx.moveTo(bx2 + 6 + k * (bw2 / 5.4), canY); ctx.lineTo(bx2 + 6 + (k + 1) * (bw2 / 5.4), canY);
          ctx.lineTo(bx2 + 2 + (k + 1) * (bw2 / 5.4), canY - 17); ctx.lineTo(bx2 + 10 + k * (bw2 / 5.4), canY - 17);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = `rgba(255,190,90,${0.30 * alpha})`; // stall glow under canopy
        ctx.fillRect(bx2 + 10, canY + 2, bw2 - 20, 26);
      }
    }
    // crowd clusters drifting through the middle streets
    for (let i = 0; i < 30; i += 1) {
      const cxp = 56 + ((i * 197) % 1000);
      const cyp = 452 + ((i * 61) % 150);
      const bob = ui.reduceFlicker ? 0 : Math.sin(now / 680 + i * 1.7) * 2.2;
      const sc = 0.8 + (cyp - 452) / 150 * 0.45;
      ctx.fillStyle = 'rgba(7,9,20,0.78)';
      ctx.beginPath(); ctx.arc(cxp, cyp + bob, 8.5 * sc, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cxp, cyp + 17 * sc + bob, 10.5 * sc, 13 * sc, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,190,110,0.20)'; // lantern rim on heads
      ctx.beginPath(); ctx.arc(cxp - 3 * sc, cyp - 3 * sc + bob, 5 * sc, Math.PI * 0.8, Math.PI * 1.6); ctx.fill();
    }
    // two diagonal lantern strings crossing the middle sky
    for (const [sx, sy, ex, ey, sag2] of [[40, 196, 1080, 330, 54], [1080, 210, 60, 372, 62]]) {
      ctx.strokeStyle = 'rgba(217,164,65,0.42)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo((sx + ex) / 2, (sy + ey) / 2 + sag2 * 2, ex, ey); ctx.stroke();
      for (let i = 1; i < 13; i += 1) {
        const tt = i / 13;
        const lx = (1 - tt) * (1 - tt) * sx + 2 * (1 - tt) * tt * ((sx + ex) / 2) + tt * tt * ex;
        const ly = (1 - tt) * (1 - tt) * sy + 2 * (1 - tt) * tt * ((sy + ey) / 2 + sag2 * 2) + tt * tt * ey;
        drawIcon('lantern', lx, ly + 11, 23);
      }
    }
    // edges: travelled = solid green, reachable next = animated gold dashes
    // flowing toward the choice, future = faint
    for (const n of map.nodes) {
      const a = pos(n);
      for (const nid of n.next) {
        const b = pos(nodeById(G, nid));
        const doneEdge = run.completed.has(n.id);
        const liveEdge = avail.has(nid) && (run.currentNodeId === n.id || !run.currentNodeId);
        ctx.lineWidth = liveEdge ? 4.5 : 3;
        ctx.strokeStyle = doneEdge ? 'rgba(74,222,128,0.8)' : liveEdge ? 'rgba(250,204,21,0.95)' : 'rgba(120,130,180,0.4)';
        ctx.setLineDash(liveEdge && !ui.reduceFlicker ? [11, 9] : []);
        ctx.lineDashOffset = liveEdge && !ui.reduceFlicker ? -now / 28 : 0;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    const typeCol = { battle: '#e8590c', market: '#2dd4bf', event: '#a78bfa', rest: '#7dd3fc', boss: '#e11d48' };
    const typeLabel = { battle: 'Battle', market: 'Market', event: 'Event', rest: 'Rest', boss: 'BOSS' };
    const nodeHint = { battle: 'serve the queue', market: 'card · relic · trim', event: 'a choice', rest: 'mend · upgrade', boss: 'boss guest' };
    for (const n of map.nodes) {
      const p = pos(n);
      const done = run.completed.has(n.id);
      const isAvail = avail.has(n.id);
      const isCur = run.currentNodeId === n.id;
      const hov = isAvail && isHover(`node:${n.id}`);
      const baseR = n.type === 'boss' ? 40 : 33;
      const pulse = (isAvail && !ui.reduceFlicker ? 1 + 0.07 * Math.sin(now / 300) : 1) * (hov ? 1.14 : 1);
      const pop = easeOutBack(animP(n.col * 80, 380));
      const R = baseR * pulse * Math.max(0.01, pop);
      // pedestal shadow + available glow halo
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + R + 8, R * 0.95, 9, 0, 0, Math.PI * 2); ctx.fill();
      if (isAvail) {
        const halo = ctx.createRadialGradient(p.x, p.y, R * 0.4, p.x, p.y, R * 2.1);
        halo.addColorStop(0, 'rgba(250,204,21,0.4)');
        halo.addColorStop(1, 'rgba(250,204,21,0)');
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(p.x, p.y, R * 2.1, 0, Math.PI * 2); ctx.fill();
      }
      const nodeGrad = ctx.createRadialGradient(p.x - R * 0.35, p.y - R * 0.4, R * 0.2, p.x, p.y, R * 1.15);
      nodeGrad.addColorStop(0, '#ffffff');
      nodeGrad.addColorStop(0.25, typeCol[n.type]);
      nodeGrad.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = typeCol[n.type];
      ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = nodeGrad;
      ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = done ? 0.45 : 1;
      if (done) { ctx.fillStyle = 'rgba(10,14,28,0.55)'; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = isCur ? '#fff' : isAvail ? '#fde68a' : 'rgba(10,8,20,0.6)';
      ctx.lineWidth = isCur || isAvail ? 4 : 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); ctx.stroke();
      if (n.type === 'boss') { // crown over the boss node
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(p.x - 20, p.y - R - 4); ctx.lineTo(p.x - 20, p.y - R - 20);
        ctx.lineTo(p.x - 7, p.y - R - 9); ctx.lineTo(p.x, p.y - R - 24);
        ctx.lineTo(p.x + 7, p.y - R - 9); ctx.lineTo(p.x + 20, p.y - R - 20);
        ctx.lineTo(p.x + 20, p.y - R - 4); ctx.closePath(); ctx.fill();
      }
      // node glyph (crossed ladles for battle, stall awning for market...)
      ctx.fillStyle = '#fff8ec';
      ctx.strokeStyle = '#fff8ec';
      ctx.lineWidth = 4; ctx.lineCap = 'round';
      const gs = R / 33;
      if (done) {
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.moveTo(p.x - 13 * gs, p.y); ctx.lineTo(p.x - 4 * gs, p.y + 10 * gs); ctx.lineTo(p.x + 14 * gs, p.y - 11 * gs); ctx.stroke();
      } else if (n.type === 'battle') {
        ctx.beginPath(); ctx.moveTo(p.x - 13 * gs, p.y + 13 * gs); ctx.lineTo(p.x + 13 * gs, p.y - 13 * gs); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p.x - 13 * gs, p.y - 13 * gs); ctx.lineTo(p.x + 13 * gs, p.y + 13 * gs); ctx.stroke();
        ctx.fillStyle = '#fff8ec';
        ctx.beginPath(); ctx.arc(p.x + 15 * gs, p.y - 15 * gs, 4.5 * gs, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(p.x - 15 * gs, p.y - 15 * gs, 4.5 * gs, 0, Math.PI * 2); ctx.fill();
      } else if (n.type === 'market') {
        ctx.beginPath(); ctx.moveTo(p.x - 16 * gs, p.y + 2 * gs); ctx.lineTo(p.x, p.y - 15 * gs); ctx.lineTo(p.x + 16 * gs, p.y + 2 * gs); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p.x - 16 * gs, p.y + 2 * gs); ctx.lineTo(p.x - 16 * gs, p.y + 15 * gs); ctx.moveTo(p.x + 16 * gs, p.y + 2 * gs); ctx.lineTo(p.x + 16 * gs, p.y + 15 * gs); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p.x - 8 * gs, p.y + 15 * gs); ctx.lineTo(p.x + 8 * gs, p.y + 15 * gs); ctx.stroke();
      } else if (n.type === 'event') {
        text('!', p.x, p.y, 34 * gs, '#fff8ec', 'center', FONT_UI, true, 'middle');
      } else if (n.type === 'rest') {
        drawIcon('heart', p.x, p.y, 40 * gs);
      } else {
        drawIcon('star', p.x, p.y, 46 * gs);
      }
      // label plate so names read over the rooftops
      ctx.font = `700 15px ${FONT_UI}`;
      const labW = ctx.measureText(typeLabel[n.type]).width + 22;
      ctx.fillStyle = 'rgba(8,10,22,0.82)';
      rr(ctx, p.x - labW / 2, p.y + R + 6, labW, 23, 11); ctx.fill();
      text(typeLabel[n.type], p.x, p.y + R + 17.5, 15, done ? C.good : '#f2ead8', 'center', FONT_UI, true, 'middle');
      if (isAvail) text(nodeHint[n.type], p.x, p.y + R + 38, 12.5, '#fde68a', 'center', FONT_UI, true, 'middle');
      if (isCur) { // you-are-here marker pill
        ctx.fillStyle = '#facc15';
        rr(ctx, p.x - 30, p.y - R - 34, 60, 24, 12); ctx.fill();
        ctx.strokeStyle = '#fff7ed'; ctx.lineWidth = 2;
        rr(ctx, p.x - 30, p.y - R - 34, 60, 24, 12); ctx.stroke();
        text('YOU', p.x, p.y - R - 22, 13, '#7c2d12', 'center', FONT_UI, true, 'middle');
      }
      if (isAvail) box(`node:${n.id}`, p.x - 40, p.y - 40, 80, 80, n.id);
    }
    // side panel: tools + broth
    ctx.fillStyle = 'rgba(12,16,34,0.85)';
    rr(ctx, 1110, 150, 150, 520, 12); ctx.fill();
    ctx.strokeStyle = C.panelEdge; ctx.lineWidth = 2; rr(ctx, 1110, 150, 150, 520, 12); ctx.stroke();
    text('Stall Tools', 1185, 172, 16, '#f2ead8', 'center', FONT_UI, true);
    let ty = 202;
    if (!run.tools.length) { text('None yet.', 1185, ty, 13, C.muted, 'center'); ty += 24; }
    for (const tid of run.tools.slice(0, 8)) {
      const t = TOOLS.find((x) => x.id === tid);
      text(t ? t.name : tid, 1185, ty, 12.5, C.teal, 'center', FONT_UI, true);
      ty += 20;
    }
    if (run.tools.length > 8) { text(`+${run.tools.length - 8} more relics`, 1185, ty, 12, C.muted, 'center', FONT_UI, true); ty += 20; }
    text(`Broth Base +${run.brothBonus}`, 1185, ty + 8, 14, '#ffb347', 'center', FONT_UI, true);
    text(`Deck: ${run.deck.length}`, 1185, ty + 34, 14, C.muted, 'center');
    text(`Codex: ${G.codex.size}/${COUNTS.recipes}`, 1185, ty + 58, 14, C.muted, 'center');
    text(`Score: ${scoreRun(G)}`, 1185, ty + 82, 14, C.gold, 'center', FONT_UI, true);
    drawIcon('chain', 1185, ty + 116, 40);
    text(`Streak ${Math.min(5, run.streak || 0)}/5 lit`, 1185, ty + 146, 12.5, '#fde68a', 'center', FONT_UI, true);
    const legend = [['Battle', '#e8590c'], ['Market', '#2dd4bf'], ['Event', '#a78bfa'], ['Rest', '#7dd3fc'], ['Boss', '#e11d48']];
    legend.forEach(([label, col], i) => {
      const ly = 452 + i * 24;
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(1146, ly, 8, 0, Math.PI * 2); ctx.fill();
      text(label, 1162, ly, 13, '#dfe4f5', 'left', FONT_UI, true, 'middle');
    });
    // boss preview: who waits at the end of this act, and their rule
    const bossNames = ['The Inspector', 'The Rival Chef', 'The Grand Critic'];
    const bossRules = ['Big Mess = -3 Rep', 'Beat a 30+ dish', 'Only 22+ dishes count'];
    const bi = Math.min(2, actOf(run.watch) - 1);
    ctx.fillStyle = 'rgba(90,16,36,0.55)';
    rr(ctx, 1122, 560, 126, 62, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(244,114,182,0.6)'; ctx.lineWidth = 1.6;
    rr(ctx, 1122, 560, 126, 62, 10); ctx.stroke();
    drawIcon('star', 1142, 580, 26);
    text('BOSS AHEAD', 1196, 572, 11, '#fda4af', 'center', FONT_UI, true, 'middle');
    text(bossNames[bi], 1185, 590, 12.5, '#fecdd3', 'center', FONT_UI, true, 'middle');
    text(bossRules[bi], 1185, 608, 11, '#f9a8d4', 'center', FONT_UI, false, 'middle');
    const modeDef2 = MODES.find((m) => m.id === modeOf(G));
    if (modeDef2) {
      text(modeDef2.name, 1185, 640, 14, modeDef2.color, 'center', FONT_UI, true);
    }
    text(`Relics ${run.tools.length}/${COUNTS.tools}`, 1185, 660, 12, C.muted, 'center', FONT_UI, true);
    if (G.msg) {
      ctx.fillStyle = 'rgba(12,16,34,0.85)';
      rr(ctx, 240, 696, 800, 44, 12); ctx.fill();
      let msg = G.msg;
      ctx.font = `16px ${FONT_UI}`;
      while (ctx.measureText(msg).width > 770 && msg.length > 4) msg = msg.slice(0, -2);
      if (msg !== G.msg) msg = msg.slice(0, -1) + '…';
      text(msg, FIELD.width / 2, 718, 16, '#f2ead8', 'center', FONT_UI, false, 'middle');
    }
    drawCountStrip();
  }

  return { drawTitle, drawMap };
}
