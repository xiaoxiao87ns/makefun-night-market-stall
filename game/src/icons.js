// Vector icon library: every card, relic, intent and UI glyph is drawn in code here
// (no image files). One entry per icon name; data.js points each of the 70 cards and
// 24 relics at its own glyph so nothing on screen reuses a misleading picture
// (the Iron Wok relic draws a wok, not a lantern). Icons are authored in a
// 100x100 box centred on (x, y) and scaled by `s`.

import { FONT_UI } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Painted card-icon atlas (Track B, same family as cast.webp): 6x4 cells of
// 192px, chroma-keyed from a magenta sheet. Mapped icons draw painted art;
// everything else keeps its procedural glyph as fallback / for tiny UI use.
const CARD_ATLAS = { img: null, ready: false };
if (typeof Image !== 'undefined') {
  const img = new Image();
  img.onload = () => { CARD_ATLAS.ready = true; };
  img.src = new URL('../assets/cards.webp', import.meta.url).href;
  CARD_ATLAS.img = img;
}
const PAINTED = {
  firework: 0, ticket: 1, noodles: 2, egg: 3, mango: 4, scallion: 5,
  crab: 6, chili: 7, shrimp: 8, pork: 9, beef: 9, bacon: 9, tofu: 10,
  tomato: 11, mushroom: 12, corn: 13, rice: 14, chicken: 15, duck: 15,
  fish: 16, honey: 17, lantern: 18, drum: 19, spoon: 20, flame: 21,
  coin: 22, bun: 23, ricecake: 23,
};

export function drawIcon(ctx, icon, x, y, s) {
  if (CARD_ATLAS.ready && PAINTED[icon] !== undefined && s >= 30) {
    const idx = PAINTED[icon];
    const d = s * 1.18;
    ctx.save();
    ctx.shadowColor = 'rgba(60,30,5,0.35)';
    ctx.shadowBlur = Math.max(2, s * 0.06);
    ctx.shadowOffsetY = Math.max(1, s * 0.04);
    ctx.drawImage(CARD_ATLAS.img, (idx % 6) * 192, Math.floor(idx / 6) * 192, 192, 192,
      x - d / 2, y - d / 2, d, d);
    ctx.restore();
    return;
  }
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
    case 'leaf': case 'seaweed': {
      ctx.fillStyle = icon === 'leaf' ? '#22c55e' : '#0d9488';
      for (const a of [-0.6, 0, 0.6]) {
        ctx.save(); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(0, -14 * u, 11 * u, 24 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = '#14532d'; ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.moveTo(0, 30 * u); ctx.lineTo(0, -30 * u); ctx.stroke();
      break;
    }
    case 'sprout': {
      ctx.strokeStyle = '#65a30d'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
      for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(dx * u, 28 * u); ctx.quadraticCurveTo(dx * u, 0, (dx * 1.4) * u, -16 * u); ctx.stroke(); }
      ctx.fillStyle = '#a3e635';
      for (const dx of [-20, 0, 20]) { ctx.beginPath(); ctx.ellipse(dx * u, -20 * u, 10 * u, 6 * u, dx / 40, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'root': case 'pumpkin': {
      ctx.fillStyle = icon === 'pumpkin' ? '#f97316' : '#d6a856';
      ctx.beginPath(); ctx.ellipse(0, 6 * u, 28 * u, 24 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = icon === 'pumpkin' ? '#c2410c' : '#a87c3a'; ctx.lineWidth = 3 * u;
      for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.ellipse(dx * u, 6 * u, 10 * u, 23 * u, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.strokeStyle = '#3da35d'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -16 * u); ctx.quadraticCurveTo(4 * u, -28 * u, 12 * u, -30 * u); ctx.stroke();
      break;
    }
    case 'eggplant': {
      ctx.fillStyle = '#7c3aed';
      ctx.beginPath(); ctx.ellipse(2 * u, 8 * u, 18 * u, 28 * u, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath(); ctx.ellipse(-6 * u, -2 * u, 5 * u, 12 * u, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3da35d';
      ctx.beginPath(); ctx.ellipse(-8 * u, -20 * u, 13 * u, 8 * u, 0.4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'pepper': case 'onion': {
      ctx.fillStyle = icon === 'pepper' ? '#22c55e' : '#c084fc';
      ctx.beginPath(); ctx.ellipse(0, 8 * u, 24 * u, 26 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = icon === 'pepper' ? '#15803d' : '#9333ea'; ctx.lineWidth = 3 * u;
      for (const dx of [-12, 12]) { ctx.beginPath(); ctx.ellipse(dx * u, 8 * u, 10 * u, 24 * u, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.strokeStyle = '#2c7a44'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -16 * u); ctx.quadraticCurveTo(2 * u, -28 * u, 10 * u, -32 * u); ctx.stroke();
      break;
    }
    case 'spice': {
      ctx.fillStyle = '#991b1b';
      ctx.beginPath(); ctx.arc(0, 14 * u, 24 * u, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.ellipse(0, 12 * u, 24 * u, 8 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7f1d1d';
      for (const [dx, dy] of [[-12, 8], [0, 4], [12, 8], [-6, 13], [7, 13]]) { ctx.beginPath(); ctx.arc(dx * u, dy * u, 4.5 * u, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath(); ctx.arc(0, -8 * u, 5 * u, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'bottle': case 'honey': {
      ctx.fillStyle = icon === 'honey' ? '#f59e0b' : '#713f12';
      rr(ctx, -15 * u, -8 * u, 30 * u, 40 * u, 8 * u); ctx.fill();
      ctx.fillRect(-7 * u, -24 * u, 14 * u, 18 * u);
      ctx.fillStyle = '#b91c1c'; rr(ctx, -9 * u, -32 * u, 18 * u, 10 * u, 3 * u); ctx.fill();
      ctx.fillStyle = '#fef3c7'; rr(ctx, -11 * u, 4 * u, 22 * u, 16 * u, 3 * u); ctx.fill();
      break;
    }
    case 'sugar': case 'cake': case 'bun': {
      ctx.fillStyle = icon === 'sugar' ? '#fef3c7' : '#fff7ed';
      ctx.beginPath(); ctx.ellipse(0, 10 * u, 30 * u, 20 * u, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillRect(-30 * u, 8 * u, 60 * u, 8 * u);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.ellipse(0, -4 * u, 16 * u, 7 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3da35d';
      ctx.beginPath(); ctx.ellipse(10 * u, -12 * u, 8 * u, 4 * u, -0.5, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'nut': {
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.ellipse(-10 * u, 6 * u, 14 * u, 22 * u, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(14 * u, 10 * u, 13 * u, 20 * u, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.5 * u;
      ctx.beginPath(); ctx.moveTo(-16 * u, -8 * u); ctx.lineTo(-4 * u, 20 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8 * u, -4 * u); ctx.lineTo(20 * u, 22 * u); ctx.stroke();
      break;
    }
    case 'meat': {
      ctx.fillStyle = '#be123c';
      ctx.beginPath(); ctx.ellipse(-4 * u, 0, 30 * u, 20 * u, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fda4af';
      ctx.beginPath(); ctx.ellipse(-10 * u, -5 * u, 17 * u, 8 * u, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 7 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(16 * u, 12 * u); ctx.lineTo(30 * u, 26 * u); ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath(); ctx.arc(32 * u, 24 * u, 7 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(26 * u, 32 * u, 7 * u, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'fish': {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.ellipse(-4 * u, 0, 30 * u, 16 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(22 * u, 0); ctx.lineTo(38 * u, -16 * u); ctx.lineTo(38 * u, 16 * u); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0c4a6e';
      ctx.beginPath(); ctx.arc(-20 * u, -3 * u, 4 * u, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.arc(-8 * u, 0, 12 * u, -1, 1); ctx.stroke();
      break;
    }
    case 'squid': {
      ctx.fillStyle = '#f0abfc';
      ctx.beginPath(); ctx.moveTo(0, -32 * u); ctx.quadraticCurveTo(24 * u, -6 * u, 16 * u, 14 * u);
      ctx.lineTo(-16 * u, 14 * u); ctx.quadraticCurveTo(-24 * u, -6 * u, 0, -32 * u); ctx.fill();
      ctx.strokeStyle = '#d946ef'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
      for (const dx of [-14, -5, 5, 14]) { ctx.beginPath(); ctx.moveTo(dx * u, 14 * u); ctx.quadraticCurveTo((dx * 1.3) * u, 26 * u, dx * u, 34 * u); ctx.stroke(); }
      ctx.fillStyle = '#701a75';
      ctx.beginPath(); ctx.arc(-7 * u, 2 * u, 3.5 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(7 * u, 2 * u, 3.5 * u, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'crab': case 'shell': {
      ctx.fillStyle = icon === 'crab' ? '#dc2626' : '#a8a29e';
      ctx.beginPath(); ctx.ellipse(0, 6 * u, 26 * u, 18 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = icon === 'crab' ? '#991b1b' : '#78716c'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
      for (const sd of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(sd * 22 * u, 0); ctx.lineTo(sd * 36 * u, -14 * u); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sd * 24 * u, 12 * u); ctx.lineTo(sd * 38 * u, 18 * u); ctx.stroke();
        ctx.fillStyle = icon === 'crab' ? '#ef4444' : '#d6d3d1';
        ctx.beginPath(); ctx.arc(sd * 36 * u, -18 * u, 9 * u, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#1c1917';
      ctx.beginPath(); ctx.arc(-8 * u, -2 * u, 3.5 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(8 * u, -2 * u, 3.5 * u, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'spoon': {
      ctx.strokeStyle = '#c9ccd6'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(14 * u, 30 * u); ctx.lineTo(-8 * u, -8 * u); ctx.stroke();
      ctx.fillStyle = '#e5e7eb';
      ctx.beginPath(); ctx.ellipse(-14 * u, -16 * u, 13 * u, 17 * u, 0.6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'ticket': {
      ctx.fillStyle = '#facc15';
      rr(ctx, -32 * u, -16 * u, 64 * u, 32 * u, 6 * u); ctx.fill();
      ctx.strokeStyle = '#a16207'; ctx.lineWidth = 3 * u; ctx.setLineDash([5 * u, 5 * u]);
      ctx.beginPath(); ctx.moveTo(10 * u, -16 * u); ctx.lineTo(10 * u, 16 * u); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#713f12';
      ctx.font = `700 ${20 * u}px ${FONT_UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('%', -12 * u, 1 * u);
      break;
    }
    case 'flame': {
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.moveTo(0, -34 * u);
      ctx.quadraticCurveTo(24 * u, -4 * u, 16 * u, 18 * u);
      ctx.quadraticCurveTo(10 * u, 32 * u, 0, 32 * u);
      ctx.quadraticCurveTo(-18 * u, 28 * u, -16 * u, 6 * u);
      ctx.quadraticCurveTo(-14 * u, -12 * u, 0, -34 * u); ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.ellipse(0, 14 * u, 9 * u, 14 * u, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    // ---- relic glyphs: one unmistakable object per stall tool (20 relics) ----
    case 'wok': {
      ctx.fillStyle = '#22252f';
      ctx.beginPath(); ctx.ellipse(0, -2 * u, 38 * u, 24 * u, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#d97a33';
      ctx.beginPath(); ctx.ellipse(0, -4 * u, 33 * u, 10 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#9aa3b5'; ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.ellipse(0, -4 * u, 36 * u, 11 * u, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#4b515e'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(34 * u, -6 * u); ctx.lineTo(46 * u, -12 * u); ctx.stroke();
      ctx.fillStyle = '#f97316';
      for (const dx of [-20, 0, 20]) {
        ctx.beginPath(); ctx.moveTo((dx - 7) * u, 30 * u);
        ctx.quadraticCurveTo(dx * u, 8 * u, (dx + 7) * u, 30 * u); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.ellipse(0, 24 * u, 8 * u, 7 * u, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'stove': {
      ctx.fillStyle = '#3a2a20'; rr(ctx, -30 * u, -6 * u, 60 * u, 38 * u, 8 * u); ctx.fill();
      ctx.fillStyle = '#1c1410'; rr(ctx, -20 * u, 2 * u, 40 * u, 22 * u, 10 * u); ctx.fill();
      ctx.fillStyle = '#f97316';
      for (const dx of [-13, 0, 13]) {
        ctx.beginPath(); ctx.moveTo((dx - 7) * u, 22 * u);
        ctx.quadraticCurveTo(dx * u, -2 * u, (dx + 7) * u, 22 * u); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.ellipse(0, 16 * u, 9 * u, 8 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#57534e'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-34 * u, -12 * u); ctx.lineTo(34 * u, -12 * u); ctx.stroke();
      ctx.fillStyle = '#292524';
      for (const dx of [-16, 0, 16]) { ctx.beginPath(); ctx.arc(dx * u, -18 * u, 7 * u, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'jar': {
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath(); ctx.ellipse(0, 8 * u, 26 * u, 26 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#991b1b';
      ctx.beginPath(); ctx.ellipse(-7 * u, 0, 14 * u, 18 * u, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.ellipse(0, -14 * u, 20 * u, 8 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#450a0a';
      for (const [dx, dy] of [[-10, -16], [2, -19], [12, -14]]) { ctx.beginPath(); ctx.arc(dx * u, dy * u, 4 * u, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#fde68a'; rr(ctx, -13 * u, 2 * u, 26 * u, 18 * u, 4 * u); ctx.fill();
      drawIcon(ctx, 'chili', 0, 11 * u, 34 * u);
      break;
    }
    case 'ladle': {
      ctx.strokeStyle = '#b45309'; ctx.lineWidth = 7 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(30 * u, -30 * u); ctx.lineTo(-6 * u, 8 * u); ctx.stroke();
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.arc(-14 * u, 16 * u, 20 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.ellipse(-14 * u, 12 * u, 15 * u, 10 * u, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(-20 * u, 8 * u, 6 * u, 4 * u, -0.5, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'menu': {
      ctx.fillStyle = '#6b4423'; rr(ctx, -26 * u, -34 * u, 52 * u, 62 * u, 6 * u); ctx.fill();
      ctx.fillStyle = '#f6ead2'; rr(ctx, -20 * u, -28 * u, 40 * u, 50 * u, 4 * u); ctx.fill();
      ctx.strokeStyle = '#b45309'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath(); ctx.moveTo(-13 * u, (-16 + i * 11) * u); ctx.lineTo((i % 2 ? 6 : 13) * u, (-16 + i * 11) * u); ctx.stroke();
      }
      ctx.strokeStyle = '#4a2d15'; ctx.lineWidth = 6 * u;
      ctx.beginPath(); ctx.moveTo(-18 * u, 28 * u); ctx.lineTo(-26 * u, 42 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(18 * u, 28 * u); ctx.lineTo(26 * u, 42 * u); ctx.stroke();
      break;
    }
    case 'stool': {
      ctx.fillStyle = '#b45309';
      ctx.beginPath(); ctx.ellipse(0, -12 * u, 30 * u, 11 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.beginPath(); ctx.ellipse(0, -8 * u, 30 * u, 10 * u, 0, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 7 * u; ctx.lineCap = 'round';
      for (const dx of [-20, 20]) {
        ctx.beginPath(); ctx.moveTo(dx * u, -4 * u); ctx.lineTo((dx * 1.25) * u, 34 * u); ctx.stroke();
      }
      ctx.lineWidth = 5 * u;
      ctx.beginPath(); ctx.moveTo(-23 * u, 20 * u); ctx.lineTo(23 * u, 20 * u); ctx.stroke();
      break;
    }
    case 'bell': {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.moveTo(0, -30 * u);
      ctx.quadraticCurveTo(24 * u, -16 * u, 22 * u, 12 * u);
      ctx.lineTo(28 * u, 24 * u); ctx.lineTo(-28 * u, 24 * u); ctx.lineTo(-22 * u, 12 * u);
      ctx.quadraticCurveTo(-24 * u, -16 * u, 0, -30 * u); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(-10 * u, -6 * u, 6 * u, 14 * u, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b45309'; rr(ctx, -30 * u, 22 * u, 60 * u, 8 * u, 4 * u); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 38 * u, 7 * u, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#92400e'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -30 * u); ctx.lineTo(0, -40 * u); ctx.stroke();
      break;
    }
    case 'cat': {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.ellipse(0, 16 * u, 24 * u, 20 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -14 * u, 20 * u, 0, Math.PI * 2); ctx.fill();
      for (const sd of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(sd * 16 * u, -26 * u); ctx.lineTo(sd * 20 * u, -42 * u); ctx.lineTo(sd * 5 * u, -32 * u); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fda4af';
        ctx.beginPath(); ctx.moveTo(sd * 14 * u, -29 * u); ctx.lineTo(sd * 17 * u, -38 * u); ctx.lineTo(sd * 8 * u, -31 * u); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f8fafc';
      }
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.ellipse(-12 * u, -24 * u, 8 * u, 6 * u, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 3 * u; ctx.lineCap = 'round';
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sd * 8 * u, -14 * u, 4.5 * u, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
      ctx.fillStyle = '#f472b6';
      ctx.beginPath(); ctx.moveTo(-3 * u, -6 * u); ctx.lineTo(3 * u, -6 * u); ctx.lineTo(0, -2 * u); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 6 * u;
      ctx.beginPath(); ctx.arc(0, 2 * u, 15 * u, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke();
      drawIcon(ctx, 'bell', 0, 20 * u, 30 * u);
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 10 * u;
      ctx.beginPath(); ctx.moveTo(20 * u, 8 * u); ctx.quadraticCurveTo(36 * u, -6 * u, 30 * u, -22 * u); ctx.stroke();
      break;
    }
    case 'steamer': {
      for (let i = 0; i < 3; i += 1) {
        const yy = (18 - i * 17) * u;
        ctx.fillStyle = i % 2 ? '#c9a86a' : '#d9bc82';
        rr(ctx, -32 * u, yy - 9 * u, 64 * u, 17 * u, 8 * u); ctx.fill();
        ctx.strokeStyle = '#a8842f'; ctx.lineWidth = 2.5 * u;
        rr(ctx, -32 * u, yy - 9 * u, 64 * u, 17 * u, 8 * u); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-32 * u, yy); ctx.lineTo(32 * u, yy); ctx.stroke();
      }
      ctx.fillStyle = '#e8d3ae';
      ctx.beginPath(); ctx.ellipse(0, -24 * u, 26 * u, 9 * u, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(240,244,255,0.75)';
      for (const dx of [-14, 4, 18]) { ctx.beginPath(); ctx.arc(dx * u, -38 * u, 5 * u, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'chopsticks': {
      ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-26 * u, 34 * u); ctx.lineTo(24 * u, -34 * u); ctx.stroke();
      ctx.strokeStyle = '#14b8a6';
      ctx.beginPath(); ctx.moveTo(-8 * u, 36 * u); ctx.lineTo(38 * u, -26 * u); ctx.stroke();
      ctx.strokeStyle = '#e8c97a'; ctx.lineWidth = 4 * u;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath(); ctx.arc((8 + i * 4) * u, (-12 + i * 7) * u, 9 * u, 0.2, Math.PI * 1.5); ctx.stroke();
      }
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(26 * u, -32 * u, 5 * u, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'envelope': {
      ctx.fillStyle = '#dc2626'; rr(ctx, -20 * u, -36 * u, 40 * u, 72 * u, 6 * u); ctx.fill();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3 * u;
      rr(ctx, -15 * u, -31 * u, 30 * u, 62 * u, 4 * u); ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(0, -8 * u, 13 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#991b1b';
      ctx.font = `700 ${17 * u}px ${FONT_UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('$', 0, -7 * u);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.ellipse(0, 16 * u, 10 * u, 6 * u, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'teapot': {
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath(); ctx.ellipse(0, 10 * u, 30 * u, 24 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.ellipse(0, 10 * u, 30 * u, 24 * u, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-26 * u, 2 * u); ctx.quadraticCurveTo(-44 * u, -4 * u, -40 * u, -18 * u); ctx.stroke();
      ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(32 * u, 8 * u, 13 * u, -1.1, 1.1); ctx.stroke();
      ctx.fillStyle = '#0284c7';
      ctx.beginPath(); ctx.ellipse(0, -13 * u, 15 * u, 6 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -20 * u, 5 * u, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5 * u;
      ctx.beginPath(); ctx.arc(0, 12 * u, 16 * u, 0.3, Math.PI - 0.3); ctx.stroke();
      break;
    }
    case 'scale': {
      ctx.strokeStyle = '#b45309'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -34 * u); ctx.lineTo(0, 26 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-34 * u, -26 * u); ctx.lineTo(34 * u, -26 * u); ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(0, -34 * u, 6 * u, 0, Math.PI * 2); ctx.fill();
      for (const sd of [-1, 1]) {
        ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.5 * u;
        ctx.beginPath(); ctx.moveTo(sd * 32 * u, -26 * u); ctx.lineTo(sd * 20 * u, 2 * u); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sd * 32 * u, -26 * u); ctx.lineTo(sd * 44 * u, 2 * u); ctx.stroke();
        ctx.fillStyle = '#d97706';
        ctx.beginPath(); ctx.arc(sd * 32 * u, 2 * u, 15 * u, 0, Math.PI); ctx.fill();
      }
      ctx.fillStyle = '#92400e'; rr(ctx, -18 * u, 26 * u, 36 * u, 8 * u, 4 * u); ctx.fill();
      break;
    }
    case 'umbrella': {
      ctx.fillStyle = '#f472b6';
      ctx.beginPath(); ctx.arc(0, 2 * u, 38 * u, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath(); ctx.moveTo(0, -36 * u); ctx.lineTo(-19 * u, 2 * u); ctx.lineTo(19 * u, 2 * u); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#be185d'; ctx.lineWidth = 2.5 * u;
      for (const dx of [-38, -19, 0, 19, 38]) {
        ctx.beginPath(); ctx.moveTo(0, -36 * u); ctx.lineTo(dx * u, 2 * u); ctx.stroke();
      }
      ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -36 * u); ctx.lineTo(0, 30 * u); ctx.stroke();
      ctx.beginPath(); ctx.arc(7 * u, 30 * u, 7 * u, Math.PI, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'apron': {
      ctx.fillStyle = '#f2ead8';
      ctx.beginPath();
      ctx.moveTo(-16 * u, -34 * u); ctx.lineTo(16 * u, -34 * u); ctx.lineTo(24 * u, -6 * u);
      ctx.lineTo(28 * u, 36 * u); ctx.lineTo(-28 * u, 36 * u); ctx.lineTo(-24 * u, -6 * u);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b3543f'; ctx.lineWidth = 3 * u; ctx.stroke();
      ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 5 * u;
      ctx.beginPath(); ctx.moveTo(-24 * u, -6 * u); ctx.lineTo(24 * u, -6 * u); ctx.stroke();
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2.5 * u;
      rr(ctx, -14 * u, 12 * u, 28 * u, 18 * u, 4 * u); ctx.stroke();
      drawIcon(ctx, 'lantern', 0, -20 * u, 26 * u);
      break;
    }
    case 'mortar': {
      ctx.fillStyle = '#78716c';
      ctx.beginPath(); ctx.arc(0, -4 * u, 32 * u, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#57534e';
      ctx.beginPath(); ctx.ellipse(0, -4 * u, 32 * u, 10 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a8a29e';
      ctx.beginPath(); ctx.ellipse(0, -5 * u, 25 * u, 7 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dc2626';
      for (const [dx, dy] of [[-13, -6], [0, -9], [13, -6]]) { ctx.beginPath(); ctx.arc(dx * u, dy * u, 4.5 * u, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = '#44403c'; ctx.lineWidth = 11 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(8 * u, -10 * u); ctx.lineTo(34 * u, -36 * u); ctx.stroke();
      ctx.fillStyle = '#57534e'; rr(ctx, -20 * u, 26 * u, 40 * u, 9 * u, 4 * u); ctx.fill();
      break;
    }
    case 'mooncake': {
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.arc(0, 0, 30 * u, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#92400e'; ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.arc(0, 0, 30 * u, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.arc(0, 0, 20 * u, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 25 * u, Math.sin(a) * 25 * u, 3.4 * u, 0, Math.PI * 2);
        ctx.fillStyle = '#b45309'; ctx.fill();
      }
      drawIcon(ctx, 'star', 0, 0, 30 * u);
      break;
    }
    // ---- UI / reward glyphs ----
    case 'coin': {
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(0, 0, 26 * u, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a16207'; ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.arc(0, 0, 26 * u, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2.5 * u;
      ctx.beginPath(); ctx.arc(0, 0, 18 * u, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#a16207';
      ctx.font = `700 ${30 * u}px ${FONT_UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('$', 0, 1 * u);
      break;
    }
    case 'heart': {
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(0, 30 * u);
      ctx.bezierCurveTo(-38 * u, 4 * u, -30 * u, -28 * u, -13 * u, -28 * u);
      ctx.bezierCurveTo(-4 * u, -28 * u, 0, -20 * u, 0, -14 * u);
      ctx.bezierCurveTo(0, -20 * u, 4 * u, -28 * u, 13 * u, -28 * u);
      ctx.bezierCurveTo(30 * u, -28 * u, 38 * u, 4 * u, 0, 30 * u);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(-14 * u, -12 * u, 7 * u, 10 * u, 0.5, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'upgrade': {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.moveTo(0, -36 * u); ctx.lineTo(26 * u, -8 * u); ctx.lineTo(12 * u, -8 * u);
      ctx.lineTo(12 * u, 30 * u); ctx.lineTo(-12 * u, 30 * u); ctx.lineTo(-12 * u, -8 * u);
      ctx.lineTo(-26 * u, -8 * u); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#166534'; ctx.lineWidth = 3.5 * u; ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(0, 14 * u, 6 * u, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'scissors': {
      ctx.strokeStyle = '#c9ccd6'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-24 * u, 22 * u); ctx.lineTo(26 * u, -30 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(24 * u, 22 * u); ctx.lineTo(-26 * u, -30 * u); ctx.stroke();
      ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 5 * u;
      ctx.beginPath(); ctx.arc(-27 * u, 30 * u, 10 * u, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(27 * u, 30 * u, 10 * u, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(0, -4 * u, 5 * u, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'firework': {
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.strokeStyle = i % 2 ? '#fb7185' : '#facc15';
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 10 * u, Math.sin(a) * 10 * u - 8 * u);
        ctx.lineTo(Math.cos(a) * 34 * u, Math.sin(a) * 34 * u - 8 * u);
        ctx.stroke();
        ctx.fillStyle = i % 2 ? '#fde68a' : '#fda4af';
        ctx.beginPath(); ctx.arc(Math.cos(a) * 38 * u, Math.sin(a) * 38 * u - 8 * u, 4 * u, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fff7ed';
      ctx.beginPath(); ctx.arc(0, -8 * u, 7 * u, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.moveTo(-4 * u, 22 * u); ctx.quadraticCurveTo(2 * u, 32 * u, -2 * u, 42 * u); ctx.stroke();
      break;
    }
    case 'drum': {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.ellipse(0, 6 * u, 32 * u, 28 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath(); ctx.ellipse(0, -14 * u, 30 * u, 12 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#991b1b'; ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.ellipse(0, -14 * u, 30 * u, 12 * u, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#facc15';
      for (let i = -2; i <= 2; i += 1) { ctx.beginPath(); ctx.arc(i * 13 * u, 14 * u, 3.5 * u, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = '#92400e'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-36 * u, -36 * u); ctx.lineTo(-10 * u, -16 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(36 * u, -36 * u); ctx.lineTo(10 * u, -16 * u); ctx.stroke();
      ctx.fillStyle = '#b45309';
      ctx.beginPath(); ctx.arc(-38 * u, -38 * u, 6 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(38 * u, -38 * u, 6 * u, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'flag': {
      ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-22 * u, 40 * u); ctx.lineTo(-22 * u, -40 * u); ctx.stroke();
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(-22 * u, -40 * u); ctx.quadraticCurveTo(6 * u, -30 * u, 36 * u, -38 * u);
      ctx.quadraticCurveTo(8 * u, -18 * u, -22 * u, -12 * u); ctx.closePath(); ctx.fill();
      drawIcon(ctx, 'lantern', 4 * u, -26 * u, 26 * u);
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(-22 * u, -42 * u, 5 * u, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'tray': {
      ctx.fillStyle = '#9aa3b5';
      ctx.beginPath(); ctx.ellipse(0, 22 * u, 38 * u, 10 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9ccd6';
      ctx.beginPath(); ctx.ellipse(0, 18 * u, 38 * u, 10 * u, 0, 0, Math.PI * 2); ctx.fill();
      drawIcon(ctx, 'bun', -16 * u, 2 * u, 44 * u);
      drawIcon(ctx, 'bun', 16 * u, 0, 40 * u);
      ctx.fillStyle = '#f472b6';
      ctx.beginPath(); ctx.arc(0, -16 * u, 5 * u, 0, Math.PI * 2); ctx.fill();
      break;
    }
    // ---- ingredient variants: look-alikes get their own silhouette/colour ----
    case 'bokchoy': {
      ctx.fillStyle = '#e8f6d8';
      ctx.beginPath(); ctx.ellipse(0, 18 * u, 15 * u, 18 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3da35d';
      for (const a of [-0.7, -0.25, 0.25, 0.7]) {
        ctx.save(); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(0, -16 * u, 11 * u, 22 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = '#e8f6d8'; ctx.lineWidth = 3.5 * u;
      ctx.beginPath(); ctx.moveTo(0, 30 * u); ctx.lineTo(0, -8 * u); ctx.stroke();
      break;
    }
    case 'spinach': {
      ctx.fillStyle = '#15803d';
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
        ctx.save(); ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(0, -14 * u, 9 * u, 24 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = '#86efac'; ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.moveTo(0, 32 * u); ctx.lineTo(0, -24 * u); ctx.stroke();
      break;
    }
    case 'lotus': case 'potato': case 'sweetpot': {
      const body = icon === 'lotus' ? '#fbcfe8' : icon === 'potato' ? '#d6a856' : '#c2410c';
      const line = icon === 'lotus' ? '#db2777' : icon === 'potato' ? '#a87c3a' : '#7c2d12';
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(0, 6 * u, 30 * u, 23 * u, icon === 'sweetpot' ? -0.5 : 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = line; ctx.lineWidth = 3 * u;
      if (icon === 'lotus') {
        for (const [dx, dy] of [[-14, 0], [0, -6], [14, 0], [-7, 12], [8, 12]]) {
          ctx.beginPath(); ctx.arc(dx * u, dy * u, 5 * u, 0, Math.PI * 2); ctx.stroke();
        }
      } else {
        for (const [dx, dy] of [[-14, 2], [4, -6], [16, 10], [-4, 14]]) {
          ctx.beginPath(); ctx.arc(dx * u, dy * u, 3 * u, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.strokeStyle = '#3da35d'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -14 * u); ctx.quadraticCurveTo(4 * u, -26 * u, 12 * u, -30 * u); ctx.stroke();
      break;
    }
    case 'oil': case 'soy': case 'vinegar': {
      const glass = icon === 'oil' ? '#b45309' : icon === 'soy' ? '#451a03' : '#292524';
      const cap = icon === 'oil' ? '#facc15' : icon === 'soy' ? '#dc2626' : '#78716c';
      ctx.fillStyle = glass;
      rr(ctx, -15 * u, -8 * u, 30 * u, 42 * u, 8 * u); ctx.fill();
      ctx.fillRect(-7 * u, -24 * u, 14 * u, 18 * u);
      ctx.fillStyle = cap; rr(ctx, -9 * u, -33 * u, 18 * u, 11 * u, 3 * u); ctx.fill();
      ctx.fillStyle = '#fef3c7'; rr(ctx, -11 * u, 4 * u, 22 * u, 18 * u, 3 * u); ctx.fill();
      ctx.fillStyle = glass;
      ctx.font = `700 ${13 * u}px ${FONT_UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(icon === 'oil' ? 'OIL' : icon === 'soy' ? 'SOY' : 'VIN', 0, 13 * u);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      rr(ctx, -12 * u, -4 * u, 5 * u, 34 * u, 2.5 * u); ctx.fill();
      break;
    }
    case 'chicken': case 'duck': case 'lamb': case 'sausage': case 'bacon': {
      if (icon === 'lamb') {
        ctx.strokeStyle = '#92400e'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
        for (const dx of [-16, 14]) {
          ctx.beginPath(); ctx.moveTo(dx * u, 40 * u); ctx.lineTo(dx * u, -40 * u); ctx.stroke();
          for (let i = 0; i < 3; i += 1) {
            ctx.fillStyle = i % 2 ? '#9f1239' : '#be123c';
            rr(ctx, (dx - 11) * u, (-34 + i * 22) * u, 22 * u, 18 * u, 6 * u); ctx.fill();
            ctx.fillStyle = '#fda4af';
            rr(ctx, (dx - 11) * u, (-34 + i * 22) * u, 22 * u, 6 * u, 3 * u); ctx.fill();
          }
        }
      } else if (icon === 'sausage') {
        ctx.strokeStyle = '#be123c'; ctx.lineWidth = 17 * u; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 2 * u, 24 * u, 0.3, Math.PI * 1.75); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 5 * u;
        ctx.beginPath(); ctx.arc(0, 2 * u, 24 * u, 0.7, Math.PI * 1.3); ctx.stroke();
        ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 3.5 * u;
        for (const a of [0.9, 1.8, 2.7, 3.6, 4.5]) {
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 16 * u, 2 * u + Math.sin(a) * 16 * u);
          ctx.lineTo(Math.cos(a) * 32 * u, 2 * u + Math.sin(a) * 32 * u);
          ctx.stroke();
        }
      } else if (icon === 'bacon') {
        for (const dx of [-17, 15]) {
          ctx.fillStyle = '#e11d48';
          ctx.beginPath();
          ctx.moveTo((dx - 10) * u, -36 * u);
          ctx.quadraticCurveTo((dx + 8) * u, -12 * u, (dx - 8) * u, 10 * u);
          ctx.quadraticCurveTo((dx + 6) * u, 26 * u, (dx - 4) * u, 38 * u);
          ctx.lineTo((dx + 12) * u, 38 * u);
          ctx.quadraticCurveTo((dx + 18) * u, 10 * u, (dx + 8) * u, -36 * u);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#fda4af'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(dx * u, -32 * u);
          ctx.quadraticCurveTo((dx + 8) * u, -6 * u, dx * u, 16 * u); ctx.stroke();
        }
      } else {
        const skinCol = icon === 'duck' ? '#b45309' : '#f59e0b';
        ctx.fillStyle = skinCol;
        ctx.beginPath(); ctx.ellipse(-4 * u, 2 * u, 30 * u, 22 * u, -0.35, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.ellipse(-14 * u, -6 * u, 15 * u, 8 * u, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 8 * u; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(16 * u, 14 * u); ctx.lineTo(30 * u, 28 * u); ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.arc(33 * u, 26 * u, 7 * u, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(27 * u, 34 * u, 7 * u, 0, Math.PI * 2); ctx.fill();
        if (icon === 'duck') {
          ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3 * u;
          for (let i = 0; i < 3; i += 1) {
            ctx.beginPath(); ctx.moveTo((-22 + i * 12) * u, (-8 + i * 4) * u); ctx.lineTo((-12 + i * 12) * u, (2 + i * 4) * u); ctx.stroke();
          }
        }
      }
      break;
    }
    case 'clam': case 'oyster': {
      const shell = icon === 'clam' ? '#d6d3d1' : '#94a3b8';
      const ridge = icon === 'clam' ? '#a8a29e' : '#64748b';
      ctx.fillStyle = shell;
      ctx.beginPath(); ctx.moveTo(0, 30 * u);
      ctx.quadraticCurveTo(-38 * u, 8 * u, -30 * u, -22 * u);
      ctx.quadraticCurveTo(0, -38 * u, 30 * u, -22 * u);
      ctx.quadraticCurveTo(38 * u, 8 * u, 0, 30 * u); ctx.fill();
      ctx.strokeStyle = ridge; ctx.lineWidth = 3 * u;
      for (const dx of [-20, -10, 0, 10, 20]) {
        ctx.beginPath(); ctx.moveTo(0, 28 * u); ctx.quadraticCurveTo((dx * 1.2) * u, 0, dx * u, -26 * u); ctx.stroke();
      }
      if (icon === 'oyster') {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(0, 2 * u, 8 * u, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath(); ctx.arc(-3 * u, -1 * u, 3 * u, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'ricecake': case 'flatbread': {
      if (icon === 'ricecake') {
        ctx.fillStyle = '#fef9c3';
        for (const [dx, dy, rot] of [[-14, 12, 0.3], [14, 12, -0.3], [0, -12, 0]]) {
          ctx.save(); ctx.translate(dx * u, dy * u); ctx.rotate(rot);
          rr(ctx, -17 * u, -11 * u, 34 * u, 22 * u, 10 * u); ctx.fill();
          ctx.strokeStyle = '#e7c46a'; ctx.lineWidth = 2.5 * u;
          rr(ctx, -17 * u, -11 * u, 34 * u, 22 * u, 10 * u); ctx.stroke();
          ctx.restore();
        }
      } else {
        ctx.fillStyle = '#eab308';
        ctx.beginPath(); ctx.ellipse(0, 2 * u, 34 * u, 26 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath(); ctx.ellipse(-6 * u, -4 * u, 22 * u, 15 * u, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b45309';
        for (const [dx, dy] of [[-16, 6], [2, -10], [16, 8], [-2, 14]]) {
          ctx.beginPath(); ctx.arc(dx * u, dy * u, 4 * u, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#3da35d';
        for (const [dx, dy] of [[-10, -8], [12, -2], [0, 6]]) {
          ctx.beginPath(); ctx.ellipse(dx * u, dy * u, 5 * u, 2.5 * u, 0.6, 0, Math.PI * 2); ctx.fill();
        }
      }
      break;
    }

    case 'taro': {
      ctx.fillStyle = '#8b6cc9';
      ctx.beginPath(); ctx.ellipse(0, 8 * u, 26 * u, 30 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath(); ctx.ellipse(0, 2 * u, 18 * u, 22 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7c5cbf';
      for (const [dx, dy] of [[-8, -8], [6, 2], [-2, 14], [10, -14]]) { ctx.beginPath(); ctx.arc(dx * u, dy * u, 3 * u, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = '#3da35d'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -20 * u); ctx.quadraticCurveTo(4 * u, -32 * u, 14 * u, -36 * u); ctx.stroke();
      break;
    }
    case 'mango': {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.ellipse(0, 6 * u, 28 * u, 32 * u, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.ellipse(-8 * u, -2 * u, 16 * u, 22 * u, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.ellipse(14 * u, 20 * u, 12 * u, 16 * u, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3da35d'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(6 * u, -24 * u); ctx.quadraticCurveTo(14 * u, -34 * u, 24 * u, -34 * u); ctx.stroke();
      break;
    }
    case 'coconut': {
      ctx.fillStyle = '#6b4423';
      ctx.beginPath(); ctx.arc(0, 4 * u, 32 * u, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#fff7ed';
      ctx.beginPath(); ctx.ellipse(0, 4 * u, 32 * u, 10 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.ellipse(0, 4 * u, 22 * u, 6 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(8 * u, 0); ctx.lineTo(24 * u, -30 * u); ctx.stroke();
      break;
    }
    case 'mint': {
      ctx.strokeStyle = '#059669'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 34 * u); ctx.lineTo(0, -20 * u); ctx.stroke();
      for (const [dx, dy, rot] of [[-16, -14, -0.8], [16, -14, 0.8], [-18, 6, -1], [18, 6, 1], [0, -26, 0]]) {
        ctx.fillStyle = '#34d399';
        ctx.beginPath(); ctx.ellipse(dx * u, dy * u, 16 * u, 8 * u, rot, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#047857'; ctx.lineWidth = 2 * u;
        ctx.beginPath(); ctx.moveTo((dx - 12 * Math.cos(rot)) * u, (dy - 12 * Math.sin(rot)) * u);
        ctx.lineTo((dx + 12 * Math.cos(rot)) * u, (dy + 12 * Math.sin(rot)) * u); ctx.stroke();
      }
      break;
    }
    case 'saltedegg': {
      ctx.fillStyle = '#fff7ed';
      ctx.beginPath(); ctx.ellipse(0, 6 * u, 34 * u, 26 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(0, 4 * u, 18 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fdba74';
      for (const [dx, dy] of [[-8, -4], [6, 8], [10, -8]]) { ctx.beginPath(); ctx.arc(dx * u, dy * u, 4 * u, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = '#d6a856'; ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.ellipse(0, 6 * u, 34 * u, 26 * u, 0, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'driedshrimp': {
      for (const [dx, dy, rot] of [[-14, -8, -0.5], [14, -12, 0.4], [0, 14, 0]]) {
        ctx.save(); ctx.translate(dx * u, dy * u); ctx.rotate(rot);
        ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 9 * u; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, 16 * u, Math.PI * 0.15, Math.PI * 1.25); ctx.stroke();
        ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 3 * u;
        for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.moveTo((-10 + i * 9) * u, -12 * u); ctx.lineTo((-6 + i * 9) * u, 2 * u); ctx.stroke(); }
        ctx.restore();
      }
      break;
    }
    case 'chain': {
      ctx.strokeStyle = '#a16207'; ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.moveTo(-36 * u, -26 * u); ctx.quadraticCurveTo(0, -8 * u, 36 * u, -26 * u); ctx.stroke();
      for (const [dx, dy, col] of [[-26, -6, '#ef4444'], [0, 2, '#f59e0b'], [26, -6, '#ef4444']]) {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(dx * u, dy * u, 13 * u, 17 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath(); ctx.ellipse(dx * u, dy * u, 6 * u, 10 * u, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = 2.5 * u;
        ctx.beginPath(); ctx.moveTo(dx * u, (dy + 17) * u); ctx.lineTo(dx * u, (dy + 28) * u); ctx.stroke();
      }
      break;
    }
    case 'kettle': {
      ctx.fillStyle = '#0f766e';
      ctx.beginPath(); ctx.ellipse(0, 12 * u, 30 * u, 24 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#14b8a6';
      ctx.beginPath(); ctx.ellipse(-8 * u, 4 * u, 16 * u, 14 * u, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 8 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(24 * u, 2 * u); ctx.quadraticCurveTo(40 * u, -8 * u, 38 * u, -20 * u); ctx.stroke();
      ctx.strokeStyle = '#134e4a'; ctx.lineWidth = 5 * u;
      ctx.beginPath(); ctx.arc(0, -12 * u, 18 * u, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(0, -14 * u, 6 * u, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'abacus': {
      ctx.strokeStyle = '#92400e'; ctx.lineWidth = 5 * u;
      rr(ctx, -34 * u, -26 * u, 68 * u, 52 * u, 6 * u); ctx.stroke();
      for (let r = 0; r < 3; r += 1) {
        const y = (-13 + r * 13) * u;
        ctx.strokeStyle = '#d6a856'; ctx.lineWidth = 2.5 * u;
        ctx.beginPath(); ctx.moveTo(-32 * u, y); ctx.lineTo(32 * u, y); ctx.stroke();
        for (let i = 0; i < 4; i += 1) {
          ctx.fillStyle = i === r ? '#f472b6' : '#fef3c7';
          ctx.beginPath(); ctx.ellipse((-22 + i * 15 + r * 3) * u, y, 6 * u, 5 * u, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
      break;
    }
    case 'pepperstring': {
      ctx.strokeStyle = '#a16207'; ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.moveTo(0, -38 * u); ctx.lineTo(0, 34 * u); ctx.stroke();
      for (let i = 0; i < 4; i += 1) {
        const y = -24 + i * 17; const sd = i % 2 ? 1 : -1;
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.ellipse(sd * 13 * u, y * u, 9 * u, 15 * u, sd * 0.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3da35d';
        ctx.beginPath(); ctx.ellipse(sd * 6 * u, (y - 12) * u, 6 * u, 3.5 * u, sd * 0.6, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    default: {
      ctx.fillStyle = '#9aa3c7';
      ctx.beginPath(); ctx.arc(0, 0, 20 * u, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
