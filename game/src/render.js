// Drawing only: layered hand-drawn canvas art (night-market backdrop, stall cart, wok,
// vector ingredient icons, guests with intent bubbles) plus every screen panel. The renderer
// also returns this frame's clickable hitboxes so the shell never guesses coordinates.

import { FIELD, FONT, FONT_UI, PALETTE } from './config.js';
import { INGREDIENTS, INTENTS, RECIPES, SPECIAL_CARDS, TOOLS } from './data.js';
import { availableNodes, bossRuleText, cardView, dishMatchesIntent, dishPreview, handSize, nodeById, potSlots } from './world.js';

const C = PALETTE;

// Fixed star field (deterministic so screenshots repeat).
const STARS = [];
{
  let s = 1234567;
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  for (let i = 0; i < 90; i += 1) STARS.push({ x: rnd() * FIELD.width, y: rnd() * 300, r: 0.6 + rnd() * 1.6, tw: rnd() * 6.28 });
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const SKIN = ['#f2c9a0', '#e0a878', '#c98a5e', '#a96b42', '#8a5433', '#ffd9b3'];
const CLOTH = ['#b3543f', '#3f7d8c', '#5d7a3a', '#7a4a8c', '#a8842f', '#44559e', '#8c5a2e', '#2f6e5d'];

function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let hitboxes = [];
  const particles = []; // {x,y,vx,vy,t,life,kind,color,size}
  const floats = []; // {x,y,text,color,t}
  let lastNow = 0;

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

  // ---------------------------------------------------------- ingredient icons

  function drawIcon(icon, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    const u = s / 100;
    switch (icon) {
      case 'noodles': {
        ctx.fillStyle = '#274b73';
        ctx.beginPath(); ctx.arc(0, 10 * u, 34 * u, 0, Math.PI); ctx.fill();
        ctx.fillStyle = '#e8c97a';
        ctx.beginPath(); ctx.ellipse(0, 8 * u, 32 * u, 12 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c9a44f'; ctx.lineWidth = 3 * u;
        for (let i = -2; i <= 2; i += 1) { ctx.beginPath(); ctx.moveTo(i * 10 * u, -14 * u); ctx.quadraticCurveTo(i * 14 * u, -2 * u, i * 9 * u, 8 * u); ctx.stroke(); }
        ctx.fillStyle = '#4ade80';
        ctx.beginPath(); ctx.ellipse(14 * u, 2 * u, 7 * u, 3.5 * u, -0.5, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'rice': {
        ctx.fillStyle = '#31517d';
        ctx.beginPath(); ctx.arc(0, 12 * u, 32 * u, 0, Math.PI); ctx.fill();
        ctx.fillStyle = '#fdfaf2';
        ctx.beginPath(); ctx.ellipse(0, 10 * u, 30 * u, 20 * u, 0, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e9e2cf';
        for (let i = -2; i <= 2; i += 1) { ctx.beginPath(); ctx.ellipse(i * 11 * u, 0, 6 * u, 3 * u, 0.4, 0, Math.PI * 2); ctx.fill(); }
        break;
      }
      case 'egg': {
        ctx.fillStyle = '#fff8e7';
        ctx.beginPath(); ctx.ellipse(0, 2 * u, 26 * u, 32 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffb020';
        ctx.beginPath(); ctx.arc(0, 6 * u, 14 * u, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffcf5e';
        ctx.beginPath(); ctx.arc(-4 * u, 1 * u, 5 * u, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'scallion': {
        ctx.strokeStyle = '#3da35d'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
        for (const dx of [-14, 0, 14]) {
          ctx.beginPath(); ctx.moveTo(dx * u, 26 * u);
          ctx.quadraticCurveTo((dx - 6) * u, 0, (dx + 4) * u, -26 * u); ctx.stroke();
        }
        ctx.strokeStyle = '#7ed491'; ctx.lineWidth = 3 * u;
        ctx.beginPath(); ctx.moveTo(0, 26 * u); ctx.lineTo(2 * u, -20 * u); ctx.stroke();
        ctx.fillStyle = '#e8f6d8';
        ctx.beginPath(); ctx.arc(0, 28 * u, 7 * u, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'chili': {
        ctx.fillStyle = '#d92b2b';
        ctx.beginPath();
        ctx.moveTo(-6 * u, -24 * u);
        ctx.quadraticCurveTo(28 * u, -6 * u, 16 * u, 22 * u);
        ctx.quadraticCurveTo(10 * u, 34 * u, -2 * u, 30 * u);
        ctx.quadraticCurveTo(16 * u, 8 * u, 2 * u, -10 * u);
        ctx.quadraticCurveTo(-4 * u, -18 * u, -6 * u, -24 * u);
        ctx.fill();
        ctx.strokeStyle = '#3da35d'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-6 * u, -24 * u); ctx.quadraticCurveTo(-2 * u, -34 * u, 8 * u, -36 * u); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.ellipse(8 * u, 4 * u, 4 * u, 10 * u, 0.5, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'pork': case 'beef': {
        const meat = icon === 'pork' ? '#f19bb4' : '#a84a38';
        const fat = icon === 'pork' ? '#fbe3ea' : '#d98a72';
        ctx.fillStyle = meat;
        ctx.beginPath(); ctx.ellipse(0, 4 * u, 32 * u, 22 * u, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = fat;
        ctx.beginPath(); ctx.ellipse(-6 * u, -2 * u, 20 * u, 9 * u, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(10 * u, 10 * u, 14 * u, 7 * u, -0.4, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'shrimp': {
        ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 11 * u; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, 22 * u, 0.4, Math.PI * 1.55); ctx.stroke();
        ctx.strokeStyle = '#fdba74'; ctx.lineWidth = 4 * u;
        ctx.beginPath(); ctx.arc(0, 0, 22 * u, 0.9, Math.PI * 1.2); ctx.stroke();
        ctx.fillStyle = '#ea580c';
        ctx.beginPath(); ctx.arc(20 * u, -14 * u, 6 * u, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 3 * u;
        ctx.beginPath(); ctx.moveTo(24 * u, -16 * u); ctx.lineTo(38 * u, -28 * u); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(18 * u, -20 * u); ctx.lineTo(26 * u, -36 * u); ctx.stroke();
        break;
      }
      case 'tofu': {
        ctx.fillStyle = '#fdf6e3';
        rr(ctx, -24 * u, -16 * u, 48 * u, 36 * u, 5 * u); ctx.fill();
        ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3.5 * u;
        rr(ctx, -24 * u, -16 * u, 48 * u, 36 * u, 5 * u); ctx.stroke();
        ctx.fillStyle = '#f3e6c8';
        rr(ctx, -24 * u, -16 * u, 48 * u, 10 * u, 5 * u); ctx.fill();
        ctx.fillStyle = '#e5d3a5';
        ctx.beginPath(); ctx.arc(-10 * u, 6 * u, 4 * u, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(9 * u, 10 * u, 3.4 * u, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'tomato': {
        ctx.fillStyle = '#e23b3b';
        ctx.beginPath(); ctx.arc(0, 6 * u, 26 * u, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.ellipse(-9 * u, -4 * u, 7 * u, 11 * u, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3da35d';
        ctx.beginPath(); ctx.ellipse(0, -20 * u, 12 * u, 6 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#2c7a44'; ctx.lineWidth = 4 * u;
        ctx.beginPath(); ctx.moveTo(0, -20 * u); ctx.quadraticCurveTo(6 * u, -28 * u, 12 * u, -30 * u); ctx.stroke();
        break;
      }
      case 'garlic': {
        ctx.fillStyle = '#e2cd96';
        ctx.beginPath();
        ctx.moveTo(0, -30 * u);
        ctx.quadraticCurveTo(24 * u, -8 * u, 20 * u, 16 * u);
        ctx.quadraticCurveTo(16 * u, 30 * u, 0, 30 * u);
        ctx.quadraticCurveTo(-16 * u, 30 * u, -20 * u, 16 * u);
        ctx.quadraticCurveTo(-24 * u, -8 * u, 0, -30 * u);
        ctx.fill();
        ctx.strokeStyle = '#a8894f'; ctx.lineWidth = 3 * u; ctx.stroke();
        ctx.strokeStyle = '#cbb37e'; ctx.lineWidth = 2.5 * u;
        for (const dx of [-11, 0, 11]) { ctx.beginPath(); ctx.moveTo(dx * u, -14 * u); ctx.quadraticCurveTo((dx + 3) * u, 6 * u, dx * u, 26 * u); ctx.stroke(); }
        break;
      }
      case 'cabbage': {
        ctx.fillStyle = '#6fae4e';
        ctx.beginPath(); ctx.arc(0, 4 * u, 27 * u, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#9ccc7a';
        ctx.beginPath(); ctx.arc(-6 * u, -4 * u, 17 * u, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#5d9440'; ctx.lineWidth = 2.5 * u;
        ctx.beginPath(); ctx.arc(0, 2 * u, 20 * u, 0.4, Math.PI * 1.4); ctx.stroke();
        ctx.beginPath(); ctx.arc(2 * u, 4 * u, 12 * u, Math.PI, Math.PI * 1.9); ctx.stroke();
        break;
      }
      case 'mushroom': {
        ctx.fillStyle = '#b06a3b';
        ctx.beginPath(); ctx.arc(0, -4 * u, 30 * u, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fdf3e0';
        ctx.beginPath(); ctx.ellipse(0, -2 * u, 30 * u, 7 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e8d3ae';
        rr(ctx, -9 * u, -2 * u, 18 * u, 26 * u, 6 * u); ctx.fill();
        ctx.fillStyle = '#fdf3e0';
        ctx.beginPath(); ctx.arc(-14 * u, -16 * u, 5 * u, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(10 * u, -20 * u, 4 * u, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'corn': {
        ctx.fillStyle = '#f5c81e';
        ctx.beginPath(); ctx.ellipse(0, 0, 16 * u, 30 * u, 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe066';
        for (let r = -2; r <= 2; r += 1) for (let cI = -1; cI <= 1; cI += 1) {
          ctx.beginPath(); ctx.arc((cI * 9 + r * 2) * u, (r * 11) * u, 3.6 * u, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#5da244';
        ctx.beginPath(); ctx.ellipse(-16 * u, 18 * u, 8 * u, 16 * u, 0.8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(16 * u, 20 * u, 8 * u, 15 * u, -0.8, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'lantern': {
        ctx.fillStyle = '#ff5a3c';
        ctx.beginPath(); ctx.ellipse(0, 0, 20 * u, 26 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2.5 * u;
        for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.moveTo(dx * u, -24 * u); ctx.quadraticCurveTo((dx * 1.4) * u, 0, dx * u, 24 * u); ctx.stroke(); }
        ctx.fillStyle = '#8a2f1d';
        rr(ctx, -10 * u, -32 * u, 20 * u, 8 * u, 2 * u); ctx.fill();
        rr(ctx, -10 * u, 24 * u, 20 * u, 8 * u, 2 * u); ctx.fill();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3 * u;
        ctx.beginPath(); ctx.moveTo(0, 32 * u); ctx.lineTo(0, 42 * u); ctx.stroke();
        break;
      }
      case 'haggle': {
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(-8 * u, 6 * u, 17 * u, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#eab308';
        ctx.beginPath(); ctx.arc(14 * u, -8 * u, 15 * u, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#a16207';
        ctx.font = `700 ${26 * u}px ${FONT_UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('$', -8 * u, 7 * u); ctx.fillText('$', 14 * u, -7 * u);
        break;
      }
      case 'star': {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        for (let i = 0; i < 10; i += 1) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const rad = (i % 2 === 0 ? 30 : 13) * u;
          const px = Math.cos(a) * rad; const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
        break;
      }
      default: {
        ctx.fillStyle = '#9aa3c7';
        ctx.beginPath(); ctx.arc(0, 0, 20 * u, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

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
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(px - 4, py + 1, 8, 3);
    }
  }

  function drawBackdrop(now, reduced) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, C.skyTop);
    grad.addColorStop(0.45, C.skyMid);
    grad.addColorStop(0.75, C.skyLow);
    grad.addColorStop(1, '#241b33');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // moon + stars
    ctx.fillStyle = '#f5efdc';
    ctx.beginPath(); ctx.arc(1140, 78, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.skyTop;
    ctx.beginPath(); ctx.arc(1128, 70, 26, 0, Math.PI * 2); ctx.fill();
    for (const st of STARS) {
      const a = reduced ? 0.7 : 0.45 + 0.35 * Math.sin(now / 900 + st.tw);
      ctx.fillStyle = `rgba(230,235,255,${a})`;
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
    }
    // distant rooftops and neighbor stalls
    ctx.fillStyle = '#131a33';
    ctx.fillRect(0, 300, FIELD.width, 190);
    for (let x = 0; x < FIELD.width; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 300); ctx.lineTo(x + 45, 268); ctx.lineTo(x + 90, 300); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#0e1428';
    for (const sx of [30, 180, 1030, 1150]) {
      ctx.fillRect(sx, 360, 120, 130);
      ctx.fillStyle = '#1c2447';
      ctx.beginPath(); ctx.moveTo(sx - 8, 362); ctx.lineTo(sx + 60, 322); ctx.lineTo(sx + 128, 362); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,190,90,0.5)';
      ctx.fillRect(sx + 18, 400, 26, 34);
      ctx.fillRect(sx + 72, 400, 26, 34);
      ctx.fillStyle = '#0e1428';
    }
    // ground
    ctx.fillStyle = C.ground;
    ctx.fillRect(0, 488, FIELD.width, FIELD.height - 488);
    ctx.strokeStyle = C.groundLine;
    ctx.lineWidth = 2;
    for (let y = 520; y < FIELD.height; y += 44) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FIELD.width, y); ctx.stroke();
    }
    for (let x = 40; x < FIELD.width; x += 110) {
      ctx.beginPath(); ctx.moveTo(x, 488); ctx.lineTo(x - 30, FIELD.height); ctx.stroke();
    }
    drawLanternString(-10, 120, 420, 96, 46, now, reduced);
    drawLanternString(380, 84, 820, 110, 52, now, reduced);
    drawLanternString(800, 96, 1290, 130, 44, now, reduced);
  }

  function drawStall(now, reduced, cooking) {
    // counter
    ctx.fillStyle = C.woodDark;
    rr(ctx, 240, 452, 800, 22, 6); ctx.fill();
    ctx.fillStyle = C.wood;
    for (let x = 248; x < 1040; x += 46) ctx.fillRect(x, 452, 3, 22);
    ctx.fillStyle = C.woodDark;
    ctx.fillRect(270, 474, 26, 110);
    ctx.fillRect(984, 474, 26, 110);
    // canopy posts
    ctx.fillStyle = C.woodDark;
    ctx.fillRect(256, 300, 14, 160);
    ctx.fillRect(1010, 300, 14, 160);
    // striped awning
    const awningCols = ['#b3543f', '#e8dcc0'];
    for (let i = 0; i < 12; i += 1) {
      ctx.fillStyle = awningCols[i % 2];
      ctx.beginPath();
      const x0 = 210 + i * 72;
      ctx.moveTo(x0, 306); ctx.lineTo(x0 + 72, 306); ctx.lineTo(x0 + 58, 262); ctx.lineTo(x0 + 14, 262); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#8c3b2a';
    ctx.fillRect(204, 300, 872, 10);
    // signboard
    ctx.fillStyle = '#3a2410';
    rr(ctx, 390, 112, 500, 56, 10); ctx.fill();
    ctx.strokeStyle = C.lantern; ctx.lineWidth = 3;
    rr(ctx, 390, 112, 500, 56, 10); ctx.stroke();
    text('NIGHT MARKET STALL', FIELD.width / 2, 122, 28, '#ffd9a0', 'center', FONT, true);
    text('The Three-Watch Menu', FIELD.width / 2, 150, 14, '#e8b07a', 'center', FONT);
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
    void cooking;
  }

  function drawWok(x, y, now, reduced, cooking, potCount) {
    // burner stand under the wok
    ctx.fillStyle = '#1d1a26';
    ctx.beginPath();
    ctx.moveTo(x - 78, y + 30); ctx.lineTo(x + 78, y + 30); ctx.lineTo(x + 58, y + 72); ctx.lineTo(x - 58, y + 72);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c2838';
    ctx.fillRect(x - 62, y + 72, 12, 16);
    ctx.fillRect(x + 50, y + 72, 12, 16);
    // flames
    const flameAmp = reduced ? 0.4 : 1;
    for (let i = 0; i < 7; i += 1) {
      const fx0 = x - 66 + i * 22;
      const fh = (26 + 14 * Math.sin(now / 90 + i * 2.1)) * flameAmp * (cooking ? 1.5 : 1);
      ctx.fillStyle = i % 2 ? 'rgba(255,120,40,0.85)' : 'rgba(255,180,60,0.9)';
      ctx.beginPath();
      ctx.moveTo(fx0 - 9, y + 34);
      ctx.quadraticCurveTo(fx0, y + 34 - fh, fx0 + 9, y + 34);
      ctx.closePath(); ctx.fill();
    }
    // wok body
    ctx.fillStyle = C.wok;
    ctx.beginPath(); ctx.ellipse(x, y, 108, 46, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#3a4050';
    ctx.beginPath(); ctx.ellipse(x, y - 6, 108, 40, 0, 0, Math.PI); ctx.fill();
    // soup surface
    const soupCol = cooking ? '#c96a2e' : (potCount > 0 ? '#8a5a30' : '#23262f');
    ctx.fillStyle = soupCol;
    ctx.beginPath(); ctx.ellipse(x, y - 8, 96, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,160,0.25)';
    ctx.beginPath(); ctx.ellipse(x - 24, y - 14, 34, 10, -0.2, 0, Math.PI * 2); ctx.fill();
    // rim + handles
    ctx.strokeStyle = C.wokRim; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y - 8, 100, 36, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(x - 112, y - 4, 12, Math.PI * 0.4, Math.PI * 1.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 112, y - 4, 12, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
    // steam curls
    const puffs = reduced ? 2 : 5;
    for (let i = 0; i < puffs; i += 1) {
      const ph = ((now / 26 + i * 47) % 90) / 90;
      const sx = x - 50 + i * 25 + Math.sin(now / 400 + i) * 6;
      const sy = y - 36 - ph * 70;
      ctx.fillStyle = `rgba(240,244,255,${0.35 * (1 - ph)})`;
      ctx.beginPath(); ctx.arc(sx, sy, 8 + ph * 16, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ---------------------------------------------------------- guests

  function drawGuest(g, x, y, w, h, now, reduced, selected) {
    const hsh = hashStr(g.name + g.typeId);
    const skin = SKIN[hsh % SKIN.length];
    const cloth = g.boss ? '#5b2333' : CLOTH[hsh % CLOTH.length];
    const ratio = g.boss ? 1 : g.patience / Math.max(1, g.maxPatience);
    // body
    ctx.fillStyle = cloth;
    rr(ctx, x + w / 2 - 34, y + 78, 68, h - 78, 18); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    rr(ctx, x + w / 2 - 34, y + 78, 68, 14, 7); ctx.fill();
    // head
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(x + w / 2, y + 52, 27, 0, Math.PI * 2); ctx.fill();
    // hat by type
    ctx.fillStyle = '#2e2a4a';
    if (g.typeId === 'blogger') {
      ctx.fillRect(x + w / 2 - 27, y + 22, 54, 10);
      ctx.beginPath(); ctx.arc(x + w / 2, y + 24, 20, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2ead8';
      ctx.fillRect(x + w / 2 + 20, y + 44, 14, 20); // phone
      ctx.fillStyle = '#9ad7ff';
      ctx.fillRect(x + w / 2 + 22, y + 46, 10, 14);
    } else if (g.typeId === 'kid') {
      ctx.beginPath(); ctx.arc(x + w / 2, y + 30, 26, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f87171';
      ctx.fillRect(x + w / 2 - 4, y + 6, 8, 16);
    } else if (g.typeId === 'elder') {
      ctx.fillStyle = '#d8d3c3';
      ctx.beginPath(); ctx.arc(x + w / 2, y + 34, 24, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillRect(x + w / 2 - 24, y + 32, 48, 6);
    } else if (g.boss) {
      ctx.fillStyle = '#1c1c28';
      ctx.fillRect(x + w / 2 - 30, y + 20, 60, 12);
      ctx.fillRect(x + w / 2 - 22, y + 32, 44, 12);
    } else {
      ctx.beginPath(); ctx.arc(x + w / 2, y + 30, 27, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
      ctx.fillRect(x + w / 2 - 27, y + 28, 54, 5);
    }
    // face by mood
    const cx = x + w / 2;
    ctx.fillStyle = '#26202e';
    ctx.beginPath(); ctx.arc(cx - 10, y + 52, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 10, y + 52, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#26202e'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath();
    if (ratio > 0.55) ctx.arc(cx, y + 60, 9, 0.25 * Math.PI, 0.75 * Math.PI);
    else if (ratio > 0.28) { ctx.moveTo(cx - 7, y + 66); ctx.lineTo(cx + 7, y + 66); }
    else {
      ctx.arc(cx, y + 74, 8, 1.2 * Math.PI, 1.8 * Math.PI);
      ctx.moveTo(cx - 16, y + 42); ctx.lineTo(cx - 5, y + 47);
      ctx.moveTo(cx + 16, y + 42); ctx.lineTo(cx + 5, y + 47);
    }
    ctx.stroke();
    // intent bubble — big, readable at thumbnail size, with a WANTS pill above it
    const bx = x + w - 78; const by = y + 10;
    ctx.fillStyle = 'rgba(20,16,34,0.8)';
    ctx.beginPath();
    ctx.moveTo(bx + 20, by + 38);
    ctx.lineTo(bx - 6, by + 58); ctx.lineTo(bx + 14, by + 34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6e0';
    rr(ctx, bx - 12, by - 14, 88, 58, 16); ctx.fill();
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.5;
    rr(ctx, bx - 12, by - 14, 88, 58, 16); ctx.stroke();
    const intentIcon = g.boss ? 'star' : (INTENTS[g.intent] ? INTENTS[g.intent].icon : 'star');
    drawIcon(intentIcon, bx + 32, by + 15, 46);
    // WANTS pill (the accounting readout: what this guest wants, in words)
    const wantsTxt = g.boss ? 'BOSS' : `WANTS ${g.intent === 'craving' ? 'A DISH' : (INTENTS[g.intent] ? INTENTS[g.intent].label.replace(/^Wants /, '').toUpperCase() : g.intent.toUpperCase())}`;
    ctx.font = `700 13px ${FONT_UI}`;
    const ww = Math.min(w - 12, ctx.measureText(wantsTxt).width + 22);
    ctx.fillStyle = '#b45309';
    rr(ctx, cx - ww / 2, y - 2, ww, 24, 12); ctx.fill();
    text(wantsTxt, cx, y + 10, 13, '#fff', 'center', FONT_UI, true, 'middle');
    // patience bar — thick, with the number inside it (Incoming vs Patience accounting)
    if (!g.boss) {
      const pw = w - 16;
      ctx.fillStyle = 'rgba(10,8,20,0.8)';
      rr(ctx, x + 8, y + h - 22, pw, 16, 8); ctx.fill();
      const col = ratio > 0.5 ? C.good : ratio > 0.28 ? C.gold : C.bad;
      ctx.fillStyle = col;
      if (g.patience > 0) { rr(ctx, x + 9, y + h - 21, Math.max(8, (pw - 2) * ratio), 14, 7); ctx.fill(); }
      // white text with a dark stroke so it reads on both the filled and empty parts of the bar
      ctx.font = `700 12.5px ${FONT_UI}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(10,8,20,0.9)'; ctx.lineWidth = 3.5;
      ctx.strokeText(`PATIENCE ${g.patience}/${g.maxPatience}`, x + w / 2, y + h - 14);
      text(`PATIENCE ${g.patience}/${g.maxPatience}`, x + w / 2, y + h - 14, 12.5, '#ffffff', 'center', FONT_UI, true, 'middle');
    } else {
      ctx.fillStyle = 'rgba(10,8,20,0.8)';
      rr(ctx, x + 8, y + h - 22, w - 16, 16, 8); ctx.fill();
      text('BOSS — serve by the rule below', x + w / 2, y + h - 14, 12.5, '#fecdd3', 'center', FONT_UI, true, 'middle');
    }
    text(g.name, cx, y + h - 58, 16, '#f2ead8', 'center', FONT_UI, true);
    if (selected) {
      ctx.strokeStyle = C.lantern; ctx.lineWidth = 3;
      rr(ctx, x - 3, y - 3, w + 6, h + 6, 14); ctx.stroke();
      // MATCH ribbon on the guest this dish satisfies
      ctx.fillStyle = '#facc15';
      rr(ctx, x + 6, y + 6, 86, 26, 13); ctx.fill();
      text('MATCH!', x + 49, y + 19, 15, '#7c2d12', 'center', FONT_UI, true, 'middle');
    }
    void now; void reduced;
  }

  // ---------------------------------------------------------- player chef (big left-side avatar)

  function drawPlayerChef(x, y, now, reduced, cooking) {
    const bob = reduced ? 0 : Math.sin(now / 500) * 3;
    const cy = y + bob;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 196, 52, 12, 0, 0, Math.PI * 2); ctx.fill();
    // body: apron + shirt
    ctx.fillStyle = '#8c3b2a';
    rr(ctx, x - 46, cy + 84, 92, 108, 20); ctx.fill();
    ctx.fillStyle = '#f2ead8';
    rr(ctx, x - 34, cy + 92, 68, 86, 14); ctx.fill();
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 2.5;
    rr(ctx, x - 34, cy + 92, 68, 86, 14); ctx.stroke();
    ctx.fillStyle = '#b3543f';
    ctx.fillRect(x - 34, cy + 128, 68, 8);
    // ladle arm reaching toward the wok
    ctx.strokeStyle = '#f2c9a0'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 34, cy + 108); ctx.lineTo(x + 66, cy + 128); ctx.stroke();
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x + 62, cy + 124); ctx.lineTo(x + 92, cy + 104); ctx.stroke();
    ctx.fillStyle = '#c9ccd6';
    ctx.beginPath(); ctx.ellipse(x + 96, cy + 102, 11, 7, -0.5, 0, Math.PI * 2); ctx.fill();
    // other arm down
    ctx.strokeStyle = '#f2c9a0'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(x - 36, cy + 108); ctx.lineTo(x - 52, cy + 150); ctx.stroke();
    // head
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath(); ctx.arc(x, cy + 52, 34, 0, Math.PI * 2); ctx.fill();
    // chef hat
    ctx.fillStyle = '#fdf6e3';
    ctx.beginPath(); ctx.ellipse(x - 16, cy + 18, 20, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 16, cy + 18, 20, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, cy + 8, 24, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    rr(ctx, x - 28, cy + 24, 56, 12, 6); ctx.fill();
    // face: focused, friendly
    ctx.fillStyle = '#26202e';
    ctx.beginPath(); ctx.arc(x - 12, cy + 52, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 12, cy + 52, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#26202e'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, cy + 60, 12, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(224,90,90,0.5)';
    ctx.beginPath(); ctx.arc(x - 20, cy + 64, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 20, cy + 64, 6, 0, Math.PI * 2); ctx.fill();
    // name plate
    ctx.fillStyle = 'rgba(10,8,20,0.8)';
    rr(ctx, x - 54, y + 200, 108, 24, 12); ctx.fill();
    text('YOU — Stall Chef', x, y + 212, 13, '#ffd9a0', 'center', FONT_UI, true, 'middle');
    void cooking;
  }

  // ---------------------------------------------------------- cards

  function drawCard(view, x, y, w, h, opts = {}) {
    const { affordable = true, selected = false, dim = false } = opts;
    ctx.save();
    if (dim) ctx.globalAlpha = 0.55;
    ctx.fillStyle = view.special ? '#2b2118' : '#f6ead2';
    rr(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = view.upgraded ? '#f59e0b' : (view.special ? '#b45309' : C.cardEdge);
    ctx.lineWidth = view.upgraded ? 3.5 : 2;
    rr(ctx, x, y, w, h, 10); ctx.stroke();
    // cost flame
    ctx.fillStyle = affordable ? '#e8590c' : '#8a8f9e';
    ctx.beginPath(); ctx.arc(x + 16, y + 16, 12, 0, Math.PI * 2); ctx.fill();
    text(String(view.cost), x + 16, y + 16, 15, '#fff', 'center', FONT_UI, true, 'middle');
    // art area
    ctx.fillStyle = view.special ? '#453016' : '#efe3c8';
    rr(ctx, x + 8, y + 34, w - 16, h * 0.42, 8); ctx.fill();
    drawIcon(view.icon, x + w / 2, y + 34 + (h * 0.42) / 2, Math.min(w - 30, h * 0.4));
    // name
    ctx.fillStyle = view.special ? '#ffd9a0' : '#3a2a14';
    text(view.name, x + w / 2, y + 34 + h * 0.42 + 8, Math.min(16, w / 9), view.special ? '#ffd9a0' : '#3a2a14', 'center', FONT_UI, true);
    // taste/heat tags
    if (!view.special) {
      const ty = y + h - 34;
      ctx.fillStyle = '#2dd4bf';
      rr(ctx, x + 8, ty, (w - 20) / 2, 20, 6); ctx.fill();
      ctx.fillStyle = '#e8590c';
      rr(ctx, x + 12 + (w - 20) / 2, ty, (w - 20) / 2, 20, 6); ctx.fill();
      text(`T${view.taste}`, x + 8 + (w - 20) / 4, ty + 10, 13, '#083f3a', 'center', FONT_UI, true, 'middle');
      text(`H${view.heat}`, x + 12 + (w - 20) / 2 + (w - 20) / 4, ty + 10, 13, '#fff', 'center', FONT_UI, true, 'middle');
    } else {
      text(view.kind.startsWith('haggle') ? 'HAGGLE' : 'CALL-OUT', x + w / 2, y + h - 24, 12, '#ffb347', 'center', FONT_UI, true, 'middle');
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
    ctx.fillStyle = disabled ? '#3a3f52' : primary ? '#b45309' : '#232a47';
    rr(ctx, x, y, w, h, 9); ctx.fill();
    ctx.strokeStyle = primary ? '#fbbf24' : '#4a5480'; ctx.lineWidth = 2;
    rr(ctx, x, y, w, h, 9); ctx.stroke();
    text(label, x + w / 2, y + h / 2, small ? 14 : 17, disabled ? '#8a90a8' : '#f2ead8', 'center', FONT_UI, true, 'middle');
    if (id) box(id, x, y, w, h);
  }

  function drawHud(G, ui) {
    const run = G.run;
    ctx.fillStyle = 'rgba(10,13,26,0.92)';
    ctx.fillRect(0, 0, FIELD.width, 56);
    ctx.fillStyle = C.panelEdge;
    ctx.fillRect(0, 56, FIELD.width, 2);
    // reputation hearts-ish bar
    text(`Reputation ${run.rep}`, 16, 28, 17, '#f2ead8', 'left', FONT_UI, true, 'middle');
    ctx.fillStyle = '#3a2340';
    rr(ctx, 150, 19, 130, 16, 8); ctx.fill();
    ctx.fillStyle = '#e05a8a';
    rr(ctx, 151, 20, Math.max(0, 128 * (run.rep / 20)), 14, 7); ctx.fill();
    text(`Coins ${run.coins}`, 300, 28, 17, C.gold, 'left', FONT_UI, true, 'middle');
    text(`Watch ${run.watch}/3`, 420, 28, 17, C.teal, 'left', FONT_UI, true, 'middle');
    for (let w = 1; w <= 3; w += 1) {
      ctx.fillStyle = w < run.watch ? C.good : w === run.watch ? C.lantern : '#3a3f52';
      ctx.beginPath(); ctx.arc(512 + (w - 1) * 22, 28, 8, 0, Math.PI * 2); ctx.fill();
    }
    if (G.battle) {
      const B = G.battle;
      text(`Turn ${B.turn}`, 568, 28, 16, C.muted, 'left', FONT_UI, true, 'middle');
      // energy flames
      for (let i = 0; i < B.maxEnergy; i += 1) {
        ctx.fillStyle = i < B.energy ? '#ff8a3c' : '#3a3f52';
        ctx.beginPath();
        ctx.moveTo(640 + i * 26, 40);
        ctx.quadraticCurveTo(650 + i * 26, 14, 660 + i * 26, 40);
        ctx.closePath(); ctx.fill();
      }
      text('Heat', 640 + B.maxEnergy * 26 + 4, 28, 14, '#ffb347', 'left', FONT_UI, true, 'middle');
      text(`Deck ${B.drawPile.length}`, 778, 28, 15, C.muted, 'left', FONT_UI, true, 'middle');
      text(`Discard ${B.discardPile.length}`, 848, 28, 15, C.muted, 'left', FONT_UI, true, 'middle');
    }
    let bx = 952;
    const bw = 58;
    drawButton('btn-deck', 'Deck', bx, 10, bw, 36, { small: true }); bx += bw + 6;
    drawButton('btn-codex', 'Codex', bx, 10, bw, 36, { small: true }); bx += bw + 6;
    drawButton('btn-help', 'Help', bx, 10, bw, 36, { small: true }); bx += bw + 6;
    drawButton('btn-music', ui.musicOn ? 'Music' : 'Muted', bx, 10, bw, 36, { small: true }); bx += bw + 6;
    drawButton('btn-flicker', ui.reduceFlicker ? 'Calm FX' : 'FX', bx, 10, bw, 36, { small: true });
  }

  // ---------------------------------------------------------- screens

  function drawTitle(G, ui, now) {
    drawBackdrop(now, ui.reduceFlicker);
    drawStall(now, ui.reduceFlicker, false);
    drawWok(640, 500, now, ui.reduceFlicker, true, 0);
    ctx.fillStyle = 'rgba(8,10,22,0.55)';
    rr(ctx, 290, 540, 700, 190, 16); ctx.fill();
    ctx.strokeStyle = C.lantern; ctx.lineWidth = 2;
    rr(ctx, 290, 540, 700, 190, 16); ctx.stroke();
    text('Build a deck. Work the wok. Serve the night crowd.', FIELD.width / 2, 560, 21, '#f2ead8', 'center', FONT, false);
    // quantity badges — the numbers up front, like the top-ranked entries
    const badges = ['23-CARD DECK', '18 RECIPES', '9 STALL TOOLS', '3 WATCHES', '5-SLOT WOK'];
    ctx.font = `700 15px ${FONT_UI}`;
    const bwTot = badges.reduce((s, b) => s + ctx.measureText(b).width + 28, 0) + (badges.length - 1) * 10;
    let bx0 = (FIELD.width - bwTot) / 2;
    for (const b of badges) {
      const wdt = ctx.measureText(b).width + 28;
      ctx.fillStyle = 'rgba(180,83,9,0.9)';
      rr(ctx, bx0, 592, wdt, 30, 15); ctx.fill();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      rr(ctx, bx0, 592, wdt, 30, 15); ctx.stroke();
      text(b, bx0 + wdt / 2, 607, 15, '#fff7ed', 'center', FONT_UI, true, 'middle');
      bx0 += wdt + 10;
    }
    text('Branching night map, boss guests with special rules, one legendary final critic.', FIELD.width / 2, 634, 16, C.muted, 'center');
    drawButton('start', 'Open the Stall', 520, 658, 240, 52, { primary: true });
    if (ui.best > 0) text(`Best coins: ${ui.best}`, FIELD.width / 2, 722, 15, C.gold, 'center');
    void G;
  }

  function drawMap(G, ui, now) {
    drawBackdrop(now, ui.reduceFlicker);
    const run = G.run;
    const map = run.map;
    text(`Watch ${run.watch} of 3 — Night Map`, 40, 74, 30, '#f2ead8', 'left', FONT, true);
    text('Choose your next stall. The path always ends at the boss guest.', 40, 112, 16, C.muted);
    // progress pips
    for (let w = 1; w <= 3; w += 1) {
      ctx.fillStyle = w < run.watch ? C.good : w === run.watch ? C.lantern : '#3a3f52';
      ctx.beginPath(); ctx.arc(992 + (w - 1) * 44, 150, 15, 0, Math.PI * 2); ctx.fill();
      text(String(w), 992 + (w - 1) * 44, 150, 15, '#141126', 'center', FONT_UI, true, 'middle');
    }
    const X0 = 130; const X1 = 1060; const Y0 = 210; const Y1 = 560;
    const pos = (n) => {
      const x = X0 + (n.col / (map.cols - 1)) * (X1 - X0);
      const count = map.byCol[n.col].length;
      const y = count === 1 ? (Y0 + Y1) / 2 : Y0 + (n.row / (count - 1)) * (Y1 - Y0);
      return { x, y };
    };
    // edges
    ctx.lineWidth = 3;
    for (const n of map.nodes) {
      const a = pos(n);
      for (const nid of n.next) {
        const b = pos(nodeById(G, nid));
        const doneEdge = run.completed.has(n.id);
        ctx.strokeStyle = doneEdge ? 'rgba(74,222,128,0.75)' : 'rgba(120,130,180,0.45)';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    const avail = new Set(availableNodes(G).map((n) => n.id));
    const typeCol = { battle: '#e8590c', market: '#2dd4bf', event: '#a78bfa', rest: '#7dd3fc', boss: '#e11d48' };
    const typeLabel = { battle: 'Battle', market: 'Market', event: 'Event', rest: 'Rest', boss: 'BOSS' };
    for (const n of map.nodes) {
      const p = pos(n);
      const done = run.completed.has(n.id);
      const isAvail = avail.has(n.id);
      const isCur = run.currentNodeId === n.id;
      const pulse = isAvail && !ui.reduceFlicker ? 1 + 0.08 * Math.sin(now / 300) : 1;
      ctx.fillStyle = typeCol[n.type];
      ctx.beginPath(); ctx.arc(p.x, p.y, 27 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = isCur ? '#fff' : 'rgba(10,8,20,0.6)';
      ctx.lineWidth = isCur ? 4 : 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, 27 * pulse, 0, Math.PI * 2); ctx.stroke();
      // node glyph
      ctx.fillStyle = '#fff8ec';
      ctx.strokeStyle = '#fff8ec';
      ctx.lineWidth = 3; ctx.lineCap = 'round';
      if (n.type === 'battle') {
        ctx.beginPath(); ctx.moveTo(p.x - 11, p.y + 11); ctx.lineTo(p.x + 11, p.y - 11); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p.x - 11, p.y - 11); ctx.lineTo(p.x + 11, p.y + 11); ctx.stroke();
      } else if (n.type === 'market') {
        ctx.beginPath(); ctx.moveTo(p.x - 13, p.y + 4); ctx.lineTo(p.x, p.y - 12); ctx.lineTo(p.x + 13, p.y + 4); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p.x - 13, p.y + 4); ctx.lineTo(p.x - 13, p.y + 12); ctx.moveTo(p.x + 13, p.y + 4); ctx.lineTo(p.x + 13, p.y + 12); ctx.stroke();
      } else if (n.type === 'event') {
        text('!', p.x, p.y, 26, '#fff8ec', 'center', FONT_UI, true, 'middle');
      } else if (n.type === 'rest') {
        ctx.beginPath(); ctx.arc(p.x - 3, p.y, 11, 0.6, Math.PI * 1.7); ctx.stroke();
      } else {
        drawIcon('star', p.x, p.y, 34);
      }
      text(typeLabel[n.type], p.x, p.y + 34, 14, done ? C.good : '#f2ead8', 'center', FONT_UI, true);
      if (done) text('done', p.x, p.y + 50, 12, C.good, 'center');
      if (isAvail) box(`node:${n.id}`, p.x - 32, p.y - 32, 64, 64, n.id);
    }
    // side panel: tools + broth
    ctx.fillStyle = 'rgba(12,16,34,0.85)';
    rr(ctx, 1110, 150, 150, 520, 12); ctx.fill();
    ctx.strokeStyle = C.panelEdge; ctx.lineWidth = 2; rr(ctx, 1110, 150, 150, 520, 12); ctx.stroke();
    text('Stall Tools', 1185, 172, 16, '#f2ead8', 'center', FONT_UI, true);
    let ty = 202;
    if (!run.tools.length) { text('None yet.', 1185, ty, 13, C.muted, 'center'); ty += 24; }
    for (const tid of run.tools) {
      const t = TOOLS.find((x) => x.id === tid);
      text(t ? t.name : tid, 1185, ty, 12.5, C.teal, 'center', FONT_UI, true);
      ty += 20;
    }
    text(`Broth Base +${run.brothBonus}`, 1185, ty + 8, 14, '#ffb347', 'center', FONT_UI, true);
    text(`Deck: ${run.deck.length}`, 1185, ty + 34, 14, C.muted, 'center');
    text(`Codex: ${G.codex.size}/18`, 1185, ty + 58, 14, C.muted, 'center');
    if (G.msg) {
      ctx.fillStyle = 'rgba(12,16,34,0.85)';
      rr(ctx, 240, 700, 800, 44, 12); ctx.fill();
      text(G.msg, FIELD.width / 2, 722, 16, '#f2ead8', 'center', FONT_UI, false, 'middle');
    }
  }

  function drawBattle(G, ui, now) {
    const B = G.battle;
    const run = G.run;
    drawBackdrop(now, ui.reduceFlicker);
    drawStall(now, ui.reduceFlicker, !!B.cookedDish);
    // guests — big top-row queue (subject fills the frame, like the top-ranked entries)
    const gw = B.isBoss ? 340 : 262;
    const gh = 188;
    const gy = 262;
    const totalW = gw * B.guests.length + (B.guests.length - 1) * 16;
    let gx = (FIELD.width - totalW) / 2 + 40;
    const matchIdx = B.cookedDish ? B.guests.findIndex((g) => dishMatchesIntent(B.cookedDish, g)) : -1;
    B.guests.forEach((g, i) => {
      const isMatch = i === matchIdx;
      ctx.fillStyle = isMatch ? 'rgba(120,53,15,0.85)' : 'rgba(12,16,34,0.78)';
      rr(ctx, gx - 6, gy - 6, gw + 12, gh + 12, 14); ctx.fill();
      if (isMatch) {
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
        rr(ctx, gx - 9, gy - 9, gw + 18, gh + 18, 16); ctx.stroke();
      }
      drawGuest(g, gx, gy, gw, gh, now, ui.reduceFlicker, isMatch);
      // full intent sentence under the card (craving dishes named in full)
      text(g.intentLabel || '', gx + gw / 2, gy + gh + 4, 13.5, isMatch ? '#fde68a' : '#ffd9a0', 'center', FONT_UI, true);
      box(`guest:${i}`, gx - 6, gy - 6, gw + 12, gh + 40, i);
      gx += gw + 16;
    });
    // COMBO banner when the cooked dish matches someone (state-driven, so it shows in screenshots too)
    if (B.cookedDish && matchIdx >= 0) {
      const pulse = ui.reduceFlicker ? 1 : 1 + 0.03 * Math.sin(now / 200);
      ctx.save();
      ctx.translate(FIELD.width / 2, 202);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = 'rgba(120,53,15,0.92)';
      rr(ctx, -300, -24, 600, 48, 24); ctx.fill();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
      rr(ctx, -300, -24, 600, 48, 24); ctx.stroke();
      const d = B.cookedDish;
      const coinsEst = Math.max(1, Math.floor((2 + Math.floor(d.score / 5)) * 2 * B.haggleMult));
      text(`PERFECT MATCH! ${d.score} PTS — serve for ~${coinsEst} COINS`, 0, 0, 20, '#fde68a', 'center', FONT_UI, true, 'middle');
      ctx.restore();
    } else if (B.cookedDish) {
      ctx.fillStyle = 'rgba(60,12,28,0.9)';
      rr(ctx, 340, 180, 600, 44, 22); ctx.fill();
      text('No guest wants this dish — serve anyway or End Turn', FIELD.width / 2, 202, 16, '#fecdd3', 'center', FONT_UI, true, 'middle');
    } else if (B.pot.length) {
      // live-preview banner: the pot already matches someone — cook it!
      const pv = dishPreview(G);
      if (pv) {
        const fake = { recipeId: pv.recipeId, name: pv.recipeName, taste: pv.taste, heat: pv.heat, score: pv.score, tags: pv.tags, vegetarian: pv.vegetarian, isMess: !pv.isRecipe };
        const mi = B.guests.findIndex((g) => dishMatchesIntent(fake, g));
        if (mi >= 0) {
          ctx.fillStyle = 'rgba(20,60,40,0.92)';
          rr(ctx, 290, 180, 700, 44, 22); ctx.fill();
          ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5;
          rr(ctx, 290, 180, 700, 44, 22); ctx.stroke();
          text(`COOK IT! ${pv.score} PTS matches ${B.guests[mi].name} — press COOK!`, FIELD.width / 2, 202, 17, '#bbf7d0', 'center', FONT_UI, true, 'middle');
        }
      }
    }
    // boss rule banner (single line under the guest queue so it never collides with the wok panel)
    if (B.isBoss) {
      let extra = '';
      if (B.bossKind === 'critic') extra = `  |  Turns left: ${B.turnsLeft}  |  Counted: ${B.servedCount}/${B.quota}`;
      if (B.bossKind === 'rival') extra = `  |  Signature beaten: ${B.rivalBeaten ? 'YES' : 'not yet'}  |  Served: ${B.servedCount}/${B.quota}`;
      ctx.fillStyle = 'rgba(60,12,28,0.9)';
      rr(ctx, 150, 478, 980, 32, 10); ctx.fill();
      ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2; rr(ctx, 150, 478, 980, 32, 10); ctx.stroke();
      text(bossRuleText(B) + extra, FIELD.width / 2, 494, 15, '#fecdd3', 'center', FONT_UI, true, 'middle');
    }
    // player chef: big avatar on the left (20-30% of frame height), the "you" of the scene
    drawPlayerChef(108, 300, now, ui.reduceFlicker, !!B.cookedDish);
    // big Heat energy orbs under the chef (bottom-left, readable at thumbnail size)
    for (let i = 0; i < B.maxEnergy; i += 1) {
      const ex = 62 + i * 44; const ey = 556;
      ctx.fillStyle = i < B.energy ? '#ff8a3c' : '#3a3f52';
      ctx.beginPath(); ctx.arc(ex, ey, 17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = i < B.energy ? '#ffd9a0' : '#55608c'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(ex, ey, 17, 0, Math.PI * 2); ctx.stroke();
      text('H', ex, ey, 16, i < B.energy ? '#7c2d12' : '#8a90a8', 'center', FONT_UI, true, 'middle');
    }
    text(`HEAT ${B.energy}/${B.maxEnergy}`, 108, 582, 15, '#ffb347', 'center', FONT_UI, true);
    // wok + pot slots
    const wokX = 410; const wokY = 544;
    drawWok(wokX, wokY, now, ui.reduceFlicker, !!B.cookedDish, B.pot.length);
    const slots = potSlots(G);
    for (let i = 0; i < slots; i += 1) {
      const a = (i / Math.max(1, slots)) * Math.PI * 2 - Math.PI / 2;
      const sx = wokX + Math.cos(a) * 128;
      const sy = wokY - 16 + Math.sin(a) * 42;
      const card = B.pot[i];
      ctx.fillStyle = card ? 'rgba(246,234,210,0.95)' : 'rgba(27,33,56,0.92)';
      ctx.beginPath(); ctx.arc(sx, sy, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = card ? '#ffb347' : '#55608c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, 26, 0, Math.PI * 2); ctx.stroke();
      if (card) {
        const v = cardView(card);
        drawIcon(v.icon, sx, sy, 38);
        box(`pot:${i}`, sx - 28, sy - 28, 56, 56, i);
      }
    }
    text(`WOK ${B.pot.length}/${slots}`, wokX, wokY + 58, 14, '#ffb347', 'center', FONT_UI, true);
    // BIG score readout printed on the wok soup itself: the Taste x Heat arithmetic,
    // readable in a thumbnail without covering the guests or the pot slots
    {
      let bigTxt = null; let bigCol = '#fde68a';
      if (B.cookedDish) { bigTxt = `${B.cookedDish.score} PTS`; bigCol = B.cookedDish.isMess ? '#fca5a5' : '#86efac'; }
      else if (B.pot.length) {
        const pv = dishPreview(G);
        if (pv) { bigTxt = `${pv.score} PTS`; bigCol = pv.isRecipe ? '#86efac' : '#fca5a5'; }
      }
      if (bigTxt) {
        ctx.font = `700 30px ${FONT_UI}`;
        const bw2 = ctx.measureText(bigTxt).width + 34;
        ctx.fillStyle = 'rgba(10,8,20,0.9)';
        rr(ctx, wokX - bw2 / 2, wokY - 26, bw2, 46, 23); ctx.fill();
        ctx.strokeStyle = bigCol; ctx.lineWidth = 3;
        rr(ctx, wokX - bw2 / 2, wokY - 26, bw2, 46, 23); ctx.stroke();
        text(bigTxt, wokX, wokY - 3, 30, bigCol, 'center', FONT_UI, true, 'middle');
      }
    }
    // dish preview / cooked dish panel (right of wok)
    const px = 610; const py = 496;
    ctx.fillStyle = 'rgba(12,16,34,0.88)';
    rr(ctx, px, py, 400, 104, 12); ctx.fill();
    ctx.strokeStyle = B.cookedDish ? C.good : C.panelEdge; ctx.lineWidth = 2;
    rr(ctx, px, py, 400, 104, 12); ctx.stroke();
    if (B.cookedDish) {
      const d = B.cookedDish;
      text(d.name, px + 200, py + 10, 24, d.isMess ? '#fca5a5' : '#86efac', 'center', FONT, true);
      text(`${d.taste} TASTE x ${d.heat} HEAT = ${d.score} PTS`, px + 200, py + 44, 21, '#fde68a', 'center', FONT_UI, true);
      text(d.isMess ? 'Click a guest to serve the mess (it still becomes Broth Base).' : 'Click a highlighted guest to serve this dish!', px + 200, py + 76, 14.5, C.muted, 'center');
    } else {
      const prev = dishPreview(G);
      if (prev && B.pot.length) {
        text(prev.recipeName, px + 200, py + 10, 23, prev.isRecipe ? '#86efac' : '#fca5a5', 'center', FONT, true);
        text(`LIVE: ${prev.taste} TASTE x ${prev.heat} HEAT = ${prev.score} PTS`, px + 200, py + 44, 20, '#fde68a', 'center', FONT_UI, true);
        text(prev.isRecipe ? 'Press COOK (Space) when the wok looks right.' : 'No recipe yet — COOK makes a Big Mess (+Broth Base).', px + 200, py + 76, 14.5, C.muted, 'center');
      } else {
        text('Click ingredient cards into the wok, then COOK.', px + 200, py + 26, 17, '#f2ead8', 'center', FONT_UI, true);
        text('Exact ingredient sets match the 18 recipes in the Codex.', px + 200, py + 58, 14.5, C.muted, 'center');
      }
    }
    if (run.brothBonus > 0) {
      text(`Broth Base +${run.brothBonus} Taste on next good cook`, px + 200, py + 112, 14, '#ffb347', 'center', FONT_UI, true);
    }
    if (B.haggleMult > 1) {
      text(`Haggle active: x${B.haggleMult} coins on next serve`, px + 200, py + 132, 14, C.gold, 'center', FONT_UI, true);
    }
    // cook / end turn buttons (bottom-right, clear of the discard pile)
    drawButton('cook', 'COOK!', 1036, 496, 164, 56, { primary: true, disabled: !B.pot.length || !!B.cookedDish });
    drawButton('endturn', 'End Turn', 1036, 562, 164, 48, {});
    text('Space = Cook', 1118, 618, 13, C.muted, 'center');
    if (!B.isBoss) text(`Served ${B.servedCount}/${B.quota}`, 1118, 640, 15, '#f2ead8', 'center', FONT_UI, true);
    // tools mini-list top-left (clear of the big chef avatar)
    ctx.fillStyle = 'rgba(12,16,34,0.82)';
    rr(ctx, 16, 150, 210, 118, 12); ctx.fill();
    ctx.strokeStyle = C.panelEdge; rr(ctx, 16, 150, 210, 118, 12); ctx.stroke();
    text('Stall Tools (9)', 121, 164, 15, '#f2ead8', 'center', FONT_UI, true);
    let tyy = 190;
    if (!run.tools.length) text('None yet — visit the Market.', 121, tyy, 12, C.muted, 'center');
    for (const tid of run.tools.slice(0, 4)) {
      const t = TOOLS.find((x) => x.id === tid);
      text(t ? t.name : tid, 26, tyy, 12.5, C.teal, 'left', FONT_UI, true);
      tyy += 19;
    }
    // deck / discard piles, bottom corners with big counts (the deckbuilding readout)
    const pile = (label, count, cx) => {
      ctx.fillStyle = '#f6ead2';
      rr(ctx, cx - 26, 606, 52, 68, 8); ctx.fill();
      ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 2.5;
      rr(ctx, cx - 26, 606, 52, 68, 8); ctx.stroke();
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2;
      rr(ctx, cx - 20, 612, 52, 68, 8); ctx.stroke();
      ctx.fillStyle = 'rgba(10,8,20,0.85)';
      rr(ctx, cx - 34, 678, 68, 26, 8); ctx.fill();
      text(`${label} ${count}`, cx, 691, 14, '#ffd9a0', 'center', FONT_UI, true, 'middle');
    };
    pile('DECK', B.drawPile.length, 44);
    pile('DISCARD', B.discardPile.length, 1236);
    // hand — fanned arc across the bottom (like the top-ranked deckbuilders), hover-lift on the middle card
    const n = B.hand.length;
    const cw = 138; const chh = 176; const gap = 10;
    const total = n * cw + (n - 1) * gap;
    let hx = (FIELD.width - total) / 2;
    const hy = FIELD.height - chh - 12;
    B.hand.forEach((card, i) => {
      const v = cardView(card);
      const afford = B.energy >= v.cost && (v.special || !B.cookedDish);
      const mid = (n - 1) / 2;
      const off = i - mid;
      const ang = off * 0.055; // radians, gentle fan
      const lift = Math.abs(off) * 7; // arc: centre cards sit higher
      ctx.save();
      ctx.translate(hx + cw / 2, hy + chh);
      ctx.rotate(ang);
      ctx.translate(-cw / 2, -chh - lift * 0.4);
      drawCard(v, 0, lift * 0.4, cw, chh, { affordable: afford });
      text(String(i + 1), cw - 12, 13 + lift * 0.4, 13, '#8a6d3b', 'right', FONT_UI, true, 'middle');
      ctx.restore();
      // hitbox stays axis-aligned and slightly generous so the fan never breaks clicking
      box(`hand:${i}`, hx - 4, hy - 14, cw + 8, chh + 18, i);
      hx += cw + gap;
    });
    if (G.msg) {
      ctx.fillStyle = 'rgba(12,16,34,0.88)';
      const my = 64;
      rr(ctx, 190, my, 900, 34, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(255,179,71,0.5)'; ctx.lineWidth = 1.5;
      rr(ctx, 190, my, 900, 34, 10); ctx.stroke();
      text(G.msg, FIELD.width / 2, my + 17, 15, '#f2ead8', 'center', FONT_UI, false, 'middle');
    }
    void handSize;
  }

  function drawMarket(G, ui, now) {
    drawBackdrop(now, ui.reduceFlicker);
    ctx.fillStyle = 'rgba(8,10,22,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const M = G.market;
    text(M.title, FIELD.width / 2, 96, 38, '#ffd9a0', 'center', FONT, true);
    text('Choose ONE reward. Everything is free tonight — the market insists.', FIELD.width / 2, 148, 17, C.muted, 'center');
    const cw = 330; const chh = 420; const gap = 30;
    const total = M.offers.length * cw + (M.offers.length - 1) * gap;
    let x = (FIELD.width - total) / 2;
    const y = 196;
    M.offers.forEach((offer, i) => {
      ctx.fillStyle = '#171d33';
      rr(ctx, x, y, cw, chh, 16); ctx.fill();
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3;
      rr(ctx, x, y, cw, chh, 16); ctx.stroke();
      ctx.fillStyle = '#b45309';
      rr(ctx, x + 18, y + 16, 150, 28, 8); ctx.fill();
      text(offer.tag, x + 93, y + 30, 14, '#fff', 'center', FONT_UI, true, 'middle');
      const icon = offer.kind === 'tool' ? 'lantern'
        : offer.kind === 'add' ? (SPECIAL_CARDS[offer.defId] ? (SPECIAL_CARDS[offer.defId].kind.startsWith('haggle') ? 'haggle' : 'lantern') : INGREDIENTS[offer.defId].icon)
        : offer.kind === 'upgrade' ? 'star' : 'scallion';
      ctx.fillStyle = '#232a47';
      rr(ctx, x + 70, y + 64, cw - 140, 150, 14); ctx.fill();
      drawIcon(icon, x + cw / 2, y + 139, 110);
      wrapText(offer.label, x + cw / 2, y + 238, cw - 40, 24, '#f2ead8', 21, true);
      wrapText(offer.detail, x + cw / 2, y + 300, cw - 44, 19, C.muted, 15.5, false);
      drawButton(`offer:${i}`, 'Take this', x + 70, y + chh - 62, cw - 140, 44, { primary: true });
      box(`offer-card:${i}`, x, y, cw, chh - 70, i);
      x += cw + gap;
    });
    drawButton('market-skip', 'Leave empty-handed', 500, 648, 280, 44, {});
    void now;
  }

  function wrapText(str, cx, y, maxW, lineH, color, size, bold) {
    ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT_UI}`;
    const words = str.split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
      else line = test;
    }
    if (line) lines.push(line);
    lines.forEach((ln, i) => text(ln, cx, y + i * lineH, size, color, 'center', FONT_UI, bold));
    return lines.length;
  }

  function drawEvent(G, ui, now) {
    drawBackdrop(now, ui.reduceFlicker);
    ctx.fillStyle = 'rgba(8,10,22,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const ev = G.eventState.event;
    ctx.fillStyle = '#171d33';
    rr(ctx, 240, 150, 800, 440, 18); ctx.fill();
    ctx.strokeStyle = '#a78bfa'; ctx.lineWidth = 3; rr(ctx, 240, 150, 800, 440, 18); ctx.stroke();
    text(ev.title, FIELD.width / 2, 196, 34, '#ddd6fe', 'center', FONT, true);
    wrapText(ev.text, FIELD.width / 2, 256, 680, 26, '#f2ead8', 18, false);
    ev.choices.forEach((ch, i) => {
      const y = 400 + i * 92;
      ctx.fillStyle = '#232a47';
      rr(ctx, 320, y, 640, 76, 12); ctx.fill();
      ctx.strokeStyle = '#6d5bd0'; ctx.lineWidth = 2; rr(ctx, 320, y, 640, 76, 12); ctx.stroke();
      text(ch.label, FIELD.width / 2, y + 14, 18, '#f2ead8', 'center', FONT_UI, true);
      wrapText(ch.detail, FIELD.width / 2, y + 42, 600, 19, C.muted, 14, false);
      box(`event:${i}`, 320, y, 640, 76, i);
    });
    void now;
  }

  function drawRest(G, ui, now) {
    drawBackdrop(now, ui.reduceFlicker);
    ctx.fillStyle = 'rgba(8,10,22,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('Rest Stop', FIELD.width / 2, 110, 38, '#bae6fd', 'center', FONT, true);
    text('A quiet corner, warm lanterns, time to breathe. Choose one.', FIELD.width / 2, 162, 17, C.muted, 'center');
    const choices = G.restState.choices;
    const cw = 330; const chh = 340; const gap = 30;
    let x = (FIELD.width - (choices.length * cw + (choices.length - 1) * gap)) / 2;
    choices.forEach((ch, i) => {
      ctx.fillStyle = '#171d33';
      rr(ctx, x, 220, cw, chh, 16); ctx.fill();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; rr(ctx, x, 220, cw, chh, 16); ctx.stroke();
      drawIcon(i === 0 ? 'lantern' : i === 1 ? 'star' : 'corn', x + cw / 2, 300, 90);
      wrapText(ch.label, x + cw / 2, 380, cw - 40, 26, '#f2ead8', 22, true);
      wrapText(ch.detail, x + cw / 2, 440, cw - 44, 21, C.muted, 15.5, false);
      drawButton(`rest:${i}`, 'Choose', x + 80, 220 + chh - 62, cw - 160, 44, { primary: true });
      x += cw + gap;
    });
    void now;
  }

  function drawEnd(G, ui, now, won) {
    drawBackdrop(now, ui.reduceFlicker);
    drawStall(now, ui.reduceFlicker, won);
    ctx.fillStyle = 'rgba(8,10,22,0.78)';
    rr(ctx, 290, 170, 700, 470, 18); ctx.fill();
    ctx.strokeStyle = won ? C.gold : '#f87171'; ctx.lineWidth = 3;
    rr(ctx, 290, 170, 700, 470, 18); ctx.stroke();
    const run = G.run;
    text(won ? 'Legendary Stall!' : 'The Night Ends...', FIELD.width / 2, 220, 42, won ? '#fde68a' : '#fca5a5', 'center', FONT, true);
    text(won ? 'The Grand Critic applauds your three-watch menu.' : 'Reputation spent, the crowd drifts home. Tomorrow is another night.', FIELD.width / 2, 278, 17, C.muted, 'center');
    const lines = [
      `Coins earned: ${run.coins}`,
      `Reputation: ${run.rep}`,
      `Dishes served: ${run.stats.served}`,
      `Dishes cooked: ${run.stats.cooked}  (Big Messes: ${run.stats.messes})`,
      `Recipes discovered: ${G.codex.size} / 18`,
      `Best single dish score: ${run.stats.bestDish}`,
      `Deck size: ${run.deck.length}   Tools: ${run.tools.length}`,
    ];
    lines.forEach((ln, i) => text(ln, FIELD.width / 2, 330 + i * 32, 19, '#f2ead8', 'center', FONT_UI, i === 0));
    drawButton('restart-run', 'Open a New Stall', 490, 556, 300, 52, { primary: true });
    void now; void ui;
  }

  // ---------------------------------------------------------- overlays

  function drawOverlay(G, ui, now) {
    ctx.fillStyle = 'rgba(6,8,18,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const ov = ui.overlay;
    if (ov === 'pause') {
      ctx.fillStyle = '#171d33'; rr(ctx, 390, 250, 500, 300, 16); ctx.fill();
      ctx.strokeStyle = C.panelEdge; ctx.lineWidth = 2; rr(ctx, 390, 250, 500, 300, 16); ctx.stroke();
      text('Paused', FIELD.width / 2, 300, 34, '#f2ead8', 'center', FONT, true);
      text('The wok waits. The crowd pretends not to mind.', FIELD.width / 2, 352, 16, C.muted, 'center');
      drawButton('ov-resume', 'Resume', 490, 400, 300, 48, { primary: true });
      drawButton('ov-restart', 'Restart Run', 490, 462, 300, 48, {});
    } else if (ov === 'help') {
      ctx.fillStyle = '#171d33'; rr(ctx, 240, 110, 800, 580, 16); ctx.fill();
      ctx.strokeStyle = C.panelEdge; ctx.lineWidth = 2; rr(ctx, 240, 110, 800, 580, 16); ctx.stroke();
      text('How to Play', FIELD.width / 2, 140, 32, '#f2ead8', 'center', FONT, true);
      const lines = [
        'You run a night-market stall across three watches (acts).',
        'Click an ingredient card to drop it in the wok (1 Heat each).',
        'COOK (or Space): a pot containing a recipe\'s full ingredient',
        'set becomes that dish (18 in the Codex). Score = Taste x Heat.',
        'No match? A Big Mess becomes Broth Base: +Taste on your',
        'next good cook. Leftovers are a feature, not a failure.',
        'Click a guest to serve the dish. Match their intent bubble',
        'for full coins and reputation. Patience drains every turn;',
        'guests who storm off cost reputation. At 0, the run ends.',
        'Call-Out cards restore patience and draw. Haggle cards raise',
        'the next payout but cost patience. Keys 1-7 play hand cards.',
        'Between battles, pick a glowing node on the night map:',
        'Battle, Market, Event or Rest — every watch ends at a boss.',
        'Survive the Inspector, out-cook the Rival Chef, and satisfy',
        'the Grand Critic in Watch 3 to win the night.',
      ];
      lines.forEach((ln, i) => text(ln, FIELD.width / 2, 200 + i * 27, 16.5, '#dfe4f5', 'center'));
      drawButton('ov-close', 'Back to the Stall', 490, 620, 300, 48, { primary: true });
    } else if (ov === 'codex') {
      ctx.fillStyle = '#171d33'; rr(ctx, 140, 80, 1000, 640, 16); ctx.fill();
      ctx.strokeStyle = C.panelEdge; ctx.lineWidth = 2; rr(ctx, 140, 80, 1000, 640, 16); ctx.stroke();
      text(`Recipe Codex — ${G.codex.size}/18 discovered`, FIELD.width / 2, 104, 28, '#f2ead8', 'center', FONT, true);
      const cols = 3; const cw = 310; const chh = 82; const gap = 14;
      RECIPES.forEach((r, idx) => {
        const cx = 165 + (idx % cols) * (cw + gap);
        const cy = 156 + Math.floor(idx / cols) * (chh + gap);
        const found = G.codex.has(r.id);
        ctx.fillStyle = found ? '#1f2a4d' : '#141126';
        rr(ctx, cx, cy, cw, chh, 10); ctx.fill();
        ctx.strokeStyle = found ? '#4ade80' : '#3a3f52'; ctx.lineWidth = 2; rr(ctx, cx, cy, cw, chh, 10); ctx.stroke();
        if (found) {
          text(r.name, cx + 14, cy + 10, 16, '#86efac', 'left', FONT_UI, true);
          const ings = r.ingredients.map((id) => INGREDIENTS[id].name).join(' + ');
          wrapText(ings, cx + cw / 2, cy + 36, cw - 24, 17, C.muted, 13, false);
          text(r.blurb, cx + 14, cy + 60, 12.5, '#9aa3c7', 'left');
        } else {
          text('??? Undiscovered', cx + 14, cy + 12, 16, '#6b7290', 'left', FONT_UI, true);
          text('Cook something new in the wok...', cx + 14, cy + 40, 13, '#565d7d', 'left');
        }
      });
      drawButton('ov-close', 'Close Codex', 490, 660, 300, 44, { primary: true });
    } else if (ov === 'deck') {
      ctx.fillStyle = '#171d33'; rr(ctx, 240, 100, 800, 600, 16); ctx.fill();
      ctx.strokeStyle = C.panelEdge; ctx.lineWidth = 2; rr(ctx, 240, 100, 800, 600, 16); ctx.stroke();
      const deck = G.run ? G.run.deck : [];
      text(`Your Deck (${deck.length} cards)`, FIELD.width / 2, 126, 28, '#f2ead8', 'center', FONT, true);
      const counts = new Map();
      for (const c of deck) {
        const v = cardView(c);
        const key = v.name;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const entries = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
      const cols = 3;
      entries.forEach(([name, cnt], i) => {
        const cx = 290 + (i % cols) * 240;
        const cy = 190 + Math.floor(i / cols) * 44;
        text(`${name}  x${cnt}`, cx, cy, 17, '#dfe4f5', 'left', FONT_UI, false);
      });
      if (G.run && G.run.tools.length) {
        text('Stall Tools:', FIELD.width / 2, 560, 17, C.teal, 'center', FONT_UI, true);
        G.run.tools.forEach((tid, i) => {
          const t = TOOLS.find((x) => x.id === tid);
          text(t ? `${t.name} — ${t.desc}` : tid, FIELD.width / 2, 590 + i * 22, 13.5, C.muted, 'center');
        });
      }
      drawButton('ov-close', 'Close', 490, 640, 300, 44, { primary: true });
    }
    void now;
  }

  // ---------------------------------------------------------- particles

  function spawnBurst(kind, x, y, color) {
    const n = kind === 'steam' ? 14 : 10;
    for (let i = 0; i < n; i += 1) {
      particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 160,
        vy: kind === 'steam' ? -60 - Math.random() * 60 : (Math.random() - 0.5) * 160,
        t: 0, life: 0.7 + Math.random() * 0.5, kind, color: color || '#ffd9a0',
        size: kind === 'steam' ? 5 + Math.random() * 7 : 2.5 + Math.random() * 3,
      });
    }
  }
  function addFloat(x, y, txt, color) { floats.push({ x, y, text: txt, color: color || '#ffd9a0', t: 0 }); }

  function drawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind !== 'steam') p.vy += 220 * dt;
      const a = Math.max(0, 1 - p.t / p.life);
      if (p.t >= p.life) { particles.splice(i, 1); continue; }
      ctx.fillStyle = p.color;
      ctx.globalAlpha = a * (p.kind === 'steam' ? 0.5 : 0.95);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (let i = floats.length - 1; i >= 0; i -= 1) {
      const f = floats[i];
      f.t += dt; f.y -= 34 * dt;
      if (f.t > 1.6) { floats.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.6);
      text(f.text, f.x, f.y, 20, f.color, 'center', FONT_UI, true);
      ctx.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------- frame

  function draw(G, ui, now) {
    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0.016;
    lastNow = now;
    hitboxes = [];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = C.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const screen = G.screen;
    if (screen === 'title') drawTitle(G, ui, now);
    else if (screen === 'map') { drawMap(G, ui, now); drawHud(G, ui); }
    else if (screen === 'battle') { drawBattle(G, ui, now); drawHud(G, ui); }
    else if (screen === 'market') { drawMarket(G, ui, now); drawHud(G, ui); }
    else if (screen === 'event') { drawEvent(G, ui, now); drawHud(G, ui); }
    else if (screen === 'rest') { drawRest(G, ui, now); drawHud(G, ui); }
    else if (screen === 'win') drawEnd(G, ui, now, true);
    else if (screen === 'lose') drawEnd(G, ui, now, false);
    else drawTitle(G, ui, now);
    drawParticles(dt);
    if (ui.overlay) drawOverlay(G, ui, now);
    return hitboxes;
  }

  return {
    draw, toLogical, view,
    getHitboxes: () => hitboxes,
    burst: spawnBurst,
    float: addFloat,
    clearFx() { particles.length = 0; floats.length = 0; },
  };
}
