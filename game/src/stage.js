// The stage itself: night-market backdrop (pre-rendered static layer plus
// twinkling stars, crowd silhouettes and lantern strings), the stall cart
// with its signboard, and the wok with fire, soup and steam.

import { FIELD, FONT_UI, PALETTE } from './config.js';
import { COUNTS } from './data.js';
import { rr } from './paint.js';

const C = PALETTE;

// Fixed star field (deterministic so screenshots repeat).
const STARS = [];
{
  let s = 1234567;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 90; i += 1) STARS.push({ x: rnd() * FIELD.width, y: rnd() * 300, r: 0.6 + rnd() * 1.6, tw: rnd() * 6.28 });
}

export function createStage(R) {
  const { ctx, text, drawIcon, makeTextures, inkStroke, displayText, ribbon } = R;
  const S = R.state;

  // ---------------------------------------------------------- backdrop & stall

  function drawLanternString(x1, y1, x2, y2, sag, now, reduced) {
    ctx.strokeStyle = 'rgba(20,16,30,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, y1 + sag, x2, y2);
    ctx.stroke();
    const n = 6;
    for (let i = 1; i < n; i += 1) {
      const t = i / n;
      const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
      const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (y1 + sag) + t * t * y2;
      const flick = reduced ? 0.85 : 0.75 + 0.25 * Math.sin(now / 300 + i * 1.7 + x1);
      const grad = ctx.createRadialGradient(px, py + 10, 2, px, py + 10, 30);
      grad.addColorStop(0, `rgba(255,190,90,${0.5 * flick})`);
      grad.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(px, py + 10, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i % 2 ? '#ff8a3c' : '#ffb347';
      ctx.beginPath(); ctx.ellipse(px, py + 12, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(124,45,18,0.55)'; ctx.lineWidth = 1.1; // paper ribs
      for (const rx of [-4.5, 0, 4.5]) {
        ctx.beginPath(); ctx.ellipse(px + rx * 0.4, py + 12, Math.max(1.2, 8 - Math.abs(rx) * 1.1), 10, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,246,220,0.75)'; // lit core
      ctx.beginPath(); ctx.ellipse(px - 2, py + 10, 3, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(px - 4, py + 1, 8, 3);
      ctx.fillRect(px - 3, py + 21, 6, 2.5);
    }
  }

  // The static backdrop (sky, watercolour wash + paper grain, moon, rooftops,
  // ground, vignette) is pre-rendered once; per frame only the twinkling
  // stars, drifting crowd, ground glints and lantern strings are redrawn.
  // That keeps the printed texture without paying full-screen fills per frame.
  function makeBackdrop() {
    if (S.backdropCanvas || typeof document === 'undefined') return;
    makeTextures();
    S.backdropCanvas = document.createElement('canvas');
    S.backdropCanvas.width = FIELD.width;
    S.backdropCanvas.height = FIELD.height;
    const g = S.backdropCanvas.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, C.skyTop);
    grad.addColorStop(0.45, C.skyMid);
    grad.addColorStop(0.75, C.skyLow);
    grad.addColorStop(1, '#241b33');
    g.fillStyle = grad;
    g.fillRect(0, 0, FIELD.width, FIELD.height);
    if (S.washCanvas) g.drawImage(S.washCanvas, 0, 0); // watercolour pigment + paper grain
    const moonGlow = g.createRadialGradient(1092, 104, 8, 1092, 104, 78);
    moonGlow.addColorStop(0, 'rgba(245,239,220,0.35)');
    moonGlow.addColorStop(1, 'rgba(245,239,220,0)');
    g.fillStyle = moonGlow;
    g.beginPath(); g.arc(1092, 104, 78, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f5efdc';
    g.beginPath();
    g.arc(1092, 104, 27, Math.PI * 0.32, Math.PI * 1.68);
    g.quadraticCurveTo(1072, 104, 1092 + 27 * Math.cos(Math.PI * 0.32), 104 + 27 * Math.sin(Math.PI * 0.32));
    g.closePath(); g.fill();
    // distant rooftops and neighbor stalls
    g.fillStyle = '#131a33';
    g.fillRect(0, 300, FIELD.width, 190);
    for (let x = 0; x < FIELD.width; x += 90) {
      g.beginPath();
      g.moveTo(x, 300); g.lineTo(x + 45, 268); g.lineTo(x + 90, 300); g.closePath(); g.fill();
    }
    g.fillStyle = '#0e1428';
    for (const sx of [30, 180, 1030, 1150]) {
      g.fillRect(sx, 360, 120, 130);
      g.fillStyle = '#1c2447';
      g.beginPath(); g.moveTo(sx - 8, 362); g.lineTo(sx + 60, 322); g.lineTo(sx + 128, 362); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,190,90,0.5)';
      g.fillRect(sx + 18, 400, 26, 34);
      g.fillRect(sx + 72, 400, 26, 34);
      g.fillStyle = '#0e1428';
    }
    // ground with paving lines
    g.fillStyle = C.ground;
    g.fillRect(0, 488, FIELD.width, FIELD.height - 488);
    g.strokeStyle = C.groundLine;
    g.lineWidth = 2;
    for (let y = 520; y < FIELD.height; y += 44) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(FIELD.width, y); g.stroke();
    }
    for (let x = 40; x < FIELD.width; x += 110) {
      g.beginPath(); g.moveTo(x, 488); g.lineTo(x - 30, FIELD.height); g.stroke();
    }
    // vignette: corners fall off so the centre subject owns the eye
    const vig = g.createRadialGradient(640, 390, 420, 640, 390, 860);
    vig.addColorStop(0, 'rgba(4,6,16,0)');
    vig.addColorStop(1, 'rgba(4,6,16,0.42)');
    g.fillStyle = vig;
    g.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawBackdrop(now, reduced) {
    makeBackdrop();
    if (S.backdropCanvas) ctx.drawImage(S.backdropCanvas, 0, 0);
    for (const st of STARS) {
      const a = reduced ? 0.7 : 0.45 + 0.35 * Math.sin(now / 900 + st.tw);
      ctx.fillStyle = `rgba(230,235,255,${a})`;
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
    }
    // crowd silhouettes drifting between the neighbour stalls (midground depth)
    ctx.fillStyle = 'rgba(8,10,24,0.55)';
    for (let i = 0; i < 9; i += 1) {
      const drift = reduced ? 0 : Math.sin(now / 2400 + i * 1.9) * 14;
      const cxp = 70 + i * 142 + drift;
      const cyp = 470 + (i % 3) * 7;
      ctx.beginPath(); ctx.arc(cxp, cyp - 26, 11, 0, Math.PI * 2); ctx.fill();
      rr(ctx, cxp - 13, cyp - 16, 26, 34, 10); ctx.fill();
    }
    // lantern glints on the wet ground
    for (let i = 0; i < 14; i += 1) {
      const gx2 = 60 + ((i * 173) % 1160);
      const gy2 = 540 + ((i * 67) % 210);
      const tw = reduced ? 0.5 : 0.35 + 0.3 * Math.sin(now / 700 + i * 2.3);
      ctx.fillStyle = `rgba(255,179,71,${tw * 0.35})`;
      ctx.beginPath(); ctx.ellipse(gx2, gy2, 26 + (i % 4) * 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    drawLanternString(-10, 120, 420, 96, 46, now, reduced);
    drawLanternString(380, 84, 820, 110, 52, now, reduced);
    drawLanternString(800, 96, 1290, 130, 44, now, reduced);
  }

  function drawStall(now, reduced, cooking) {
    // counter with wood grain: plank seams, grain streaks, worn top edge
    ctx.fillStyle = C.woodDark;
    rr(ctx, 240, 452, 800, 22, 6); ctx.fill();
    ctx.fillStyle = C.wood;
    for (let x = 248; x < 1040; x += 46) ctx.fillRect(x, 452, 3, 22);
    ctx.strokeStyle = 'rgba(30,16,6,0.35)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    for (let i = 0; i < 22; i += 1) {
      const gx3 = 258 + ((i * 149) % 760); const gy3 = 457 + ((i * 7) % 12);
      ctx.beginPath(); ctx.moveTo(gx3, gy3);
      ctx.quadraticCurveTo(gx3 + 16, gy3 + 2, gx3 + 34, gy3); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,200,130,0.35)';
    ctx.fillRect(242, 452, 796, 3);
    ctx.fillStyle = C.woodDark;
    ctx.fillRect(270, 474, 26, 110);
    ctx.fillRect(984, 474, 26, 110);
    // canopy posts, shaded on the shadow side with a lit edge
    for (const postX of [256, 1010]) {
      ctx.fillStyle = C.woodDark;
      ctx.fillRect(postX, 300, 14, 160);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(postX + 9, 300, 5, 160);
      ctx.fillStyle = 'rgba(255,200,130,0.30)';
      ctx.fillRect(postX, 300, 3, 160);
      ctx.strokeStyle = 'rgba(30,16,6,0.4)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(postX + 6, 312); ctx.lineTo(postX + 5, 448); ctx.stroke();
    }
    // striped awning: per-stripe shade, seam lines, scalloped valance
    const awningCols = ['#b3543f', '#e8dcc0'];
    for (let i = 0; i < 12; i += 1) {
      const x0 = 210 + i * 72;
      ctx.fillStyle = awningCols[i % 2];
      ctx.beginPath();
      ctx.moveTo(x0, 306); ctx.lineTo(x0 + 72, 306); ctx.lineTo(x0 + 58, 262); ctx.lineTo(x0 + 14, 262); ctx.closePath(); ctx.fill();
      const stripeShade = ctx.createLinearGradient(x0, 262, x0 + 72, 306);
      stripeShade.addColorStop(0, 'rgba(255,240,210,0.20)');
      stripeShade.addColorStop(0.55, 'rgba(255,240,210,0)');
      stripeShade.addColorStop(1, 'rgba(40,14,20,0.30)');
      ctx.fillStyle = stripeShade;
      ctx.beginPath();
      ctx.moveTo(x0, 306); ctx.lineTo(x0 + 72, 306); ctx.lineTo(x0 + 58, 262); ctx.lineTo(x0 + 14, 262); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(60,26,16,0.45)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x0, 306); ctx.lineTo(x0 + 14, 262); ctx.stroke();
    }
    ctx.fillStyle = '#8c3b2a';
    ctx.fillRect(204, 300, 872, 10);
    for (let i = 0; i < 24; i += 1) { // scalloped cloth edge (shallow valance)
      ctx.fillStyle = awningCols[Math.floor(i / 2) % 2];
      ctx.beginPath(); ctx.ellipse(222 + i * 36, 309, 18, 9, 0, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = 'rgba(60,26,16,0.4)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(222 + i * 36, 309, 18, 9, 0, 0.15, Math.PI - 0.15); ctx.stroke();
    }
    // signboard: stitched ribbon + painted display lettering
    ribbon(FIELD.width / 2, 138, 760, 86);
    inkStroke(260, 95, 760, 86, 13, 'rgba(255,179,71,0.75)', 2.4);
    displayText('NIGHT MARKET STALL', FIELD.width / 2, 124, 41);
    text(`COOK TO ORDER · ${COUNTS.cards} CARDS · ${COUNTS.recipes} RECIPES · ${COUNTS.tools} RELICS · 3 ACTS`,
      FIELD.width / 2, 160, 16.5, '#ffd9a0', 'center', FONT_UI, true, 'middle');
    // hanging lanterns from awning
    for (const lx of [300, 980]) {
      const sway = reduced ? 0 : Math.sin(now / 700 + lx) * 3;
      ctx.strokeStyle = '#2a1c0e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx, 306); ctx.lineTo(lx + sway, 330); ctx.stroke();
      const g = ctx.createRadialGradient(lx + sway, 344, 3, lx + sway, 344, 42);
      g.addColorStop(0, 'rgba(255,190,90,0.55)'); g.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx + sway, 344, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff8a3c';
      ctx.beginPath(); ctx.ellipse(lx + sway, 344, 13, 16, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawWok(x, y, now, reduced, cooking, potCount, potIcons = []) {
    // firelight pool under the wok
    const pool = ctx.createRadialGradient(x, y + 46, 10, x, y + 46, 190);
    pool.addColorStop(0, cooking ? 'rgba(255,140,50,0.34)' : 'rgba(255,140,50,0.16)');
    pool.addColorStop(1, 'rgba(255,140,50,0)');
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.ellipse(x, y + 46, 190, 74, 0, 0, Math.PI * 2); ctx.fill();
    // burner stand
    ctx.fillStyle = '#1d1a26';
    ctx.beginPath();
    ctx.moveTo(x - 70, y + 38); ctx.lineTo(x + 70, y + 38); ctx.lineTo(x + 52, y + 74); ctx.lineTo(x - 52, y + 74);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c2838';
    ctx.fillRect(x - 56, y + 74, 12, 14);
    ctx.fillRect(x + 44, y + 74, 12, 14);
    // flames under the iron
    const flameAmp = reduced ? 0.4 : 1;
    for (let i = 0; i < 7; i += 1) {
      const fx0 = x - 60 + i * 20;
      const fh = (30 + 15 * Math.sin(now / 90 + i * 2.1)) * flameAmp * (cooking ? 1.45 : 1);
      ctx.fillStyle = i % 2 ? 'rgba(255,120,40,0.9)' : 'rgba(255,180,60,0.95)';
      ctx.beginPath();
      ctx.moveTo(fx0 - 9, y + 44);
      ctx.quadraticCurveTo(fx0, y + 44 - fh, fx0 + 9, y + 44);
      ctx.closePath(); ctx.fill();
      // blue gas core at the root of each flame
      ctx.fillStyle = 'rgba(96,165,250,0.85)';
      ctx.beginPath();
      ctx.moveTo(fx0 - 4, y + 44);
      ctx.quadraticCurveTo(fx0, y + 44 - fh * 0.42, fx0 + 4, y + 44);
      ctx.closePath(); ctx.fill();
    }
    // iron body: deep crescent under the soup line
    ctx.fillStyle = '#22252f';
    ctx.beginPath(); ctx.ellipse(x, y - 4, 106, 52, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#31363f';
    ctx.beginPath(); ctx.ellipse(x, y - 8, 106, 44, 0, 0, Math.PI); ctx.fill();
    // soup surface
    const soupCol = cooking ? '#d97a33' : (potCount > 0 ? '#9a6530' : '#262a33');
    ctx.fillStyle = soupCol;
    ctx.beginPath(); ctx.ellipse(x, y - 10, 94, 31, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,224,170,0.35)';
    ctx.beginPath(); ctx.ellipse(x - 28, y - 17, 36, 9, -0.18, 0, Math.PI * 2); ctx.fill();
    if (cooking || potCount > 0) {
      // bubbling surface: bubbles swell and pop on staggered phases
      for (let i = 0; i < 9; i += 1) {
        const bx2 = x - 62 + ((i * 41) % 124);
        const by2 = y - 20 + ((i * 17) % 20);
        const ph = reduced ? 0.5 : ((now / 620 + i * 0.37) % 1);
        const br = 2 + Math.sin(ph * Math.PI) * 4.2;
        ctx.fillStyle = `rgba(255,240,200,${0.25 + 0.4 * Math.sin(ph * Math.PI)})`;
        ctx.beginPath(); ctx.arc(bx2, by2, br, 0, Math.PI * 2); ctx.fill();
      }
      // chilli flecks + scallion rings floating in the broth
      ctx.fillStyle = 'rgba(220,38,38,0.8)';
      for (const [dx, dy] of [[-38, -14], [16, -22], [52, -8], [-6, -4]]) {
        ctx.beginPath(); ctx.ellipse(x + dx, y + dy, 5, 2.4, 0.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(74,222,128,0.85)'; ctx.lineWidth = 2;
      for (const [dx, dy] of [[-56, -8], [34, -16], [2, -18]]) {
        ctx.beginPath(); ctx.arc(x + dx, y + dy, 3.4, 0, Math.PI * 2); ctx.stroke();
      }
      // the actual ingredients bobbing in the soup (what you put in, you see)
      potIcons.slice(0, 5).forEach((icon, i) => {
        const a = (i / Math.max(1, potIcons.length)) * Math.PI * 2 + 0.7;
        const bobY = reduced ? 0 : Math.sin(now / 420 + i * 1.8) * 2.4;
        drawIcon(icon, x + Math.cos(a) * 46, y - 13 + Math.sin(a) * 11 + bobY, 34);
      });
    }
    // brushed-iron arcs on the belly + oil sheen swirls on the soup
    ctx.strokeStyle = 'rgba(200,210,230,0.16)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (const [ry, rw] of [[16, 78], [28, 62], [38, 42]]) {
      ctx.beginPath(); ctx.ellipse(x, y - 6, rw, ry, 0, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
    }
    if (cooking || potCount > 0) {
      ctx.strokeStyle = 'rgba(255,226,160,0.4)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(x - 18, y - 12, 40, 11, -0.12, Math.PI * 0.9, Math.PI * 1.75); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x + 26, y - 8, 30, 8, 0.1, Math.PI * 1.05, Math.PI * 1.9); ctx.stroke();
    }
    // rim + handles
    ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y - 10, 99, 33, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,205,140,0.65)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(x, y - 10, 99, 33, 0, Math.PI * 1.08, Math.PI * 1.52); ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = '#4b515e';
    ctx.beginPath(); ctx.arc(x - 110, y - 6, 12, Math.PI * 0.4, Math.PI * 1.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 110, y - 6, 12, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
    // steam curls
    const puffs = reduced ? 2 : 5;
    for (let i = 0; i < puffs; i += 1) {
      const ph = ((now / 26 + i * 47) % 90) / 90;
      const sx = x - 50 + i * 25 + Math.sin(now / 400 + i) * 6;
      const sy = y - 40 - ph * 64;
      ctx.fillStyle = `rgba(240,244,255,${0.22 * (1 - ph)})`;
      ctx.beginPath(); ctx.arc(sx, sy, 6 + ph * 11, 0, Math.PI * 2); ctx.fill();
    }
  }

  return { drawBackdrop, drawStall, drawWok };
}
