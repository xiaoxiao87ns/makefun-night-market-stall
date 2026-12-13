// The people: queued guests (intent bubble, WANTS pill, patience accounting,
// payout pill, mood faces) and the player chef avatar. Both breathe, sway
// and blink on their own clocks; appearance is hashed from the guest's name
// so the same guest always looks the same.

import { FONT_UI, PALETTE } from './config.js';
import { INTENTS } from './data.js';
import { rr } from './paint.js';

const C = PALETTE;
const SKIN = ['#f2c9a0', '#e0a878', '#c98a5e', '#a96b42', '#8a5433', '#ffd9b3'];
const CLOTH = ['#b3543f', '#3f7d8c', '#5d7a3a', '#7a4a8c', '#a8842f', '#44559e', '#8c5a2e', '#2f6e5d'];

function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

// Painted cast atlas (Track B HD painted, one style family): 3x3 cells —
// chef, fisher, kid / elder, blogger, inspector / scarf guest, flat-cap
// guest, shopper. Chroma-keyed from a magenta sheet, bottom-centre anchored.
// Procedural figures remain as the fallback until the atlas loads.
const CAST = { img: null, ready: false };
if (typeof Image !== 'undefined') {
  const img = new Image();
  img.onload = () => { CAST.ready = true; };
  img.src = new URL('../assets/cast.webp', import.meta.url).href;
  CAST.img = img;
}
const CAST_BY_TYPE = {
  fisher: 1, captain: 1, kid: 2, elder: 3, grandma: 3, blogger: 4,
  'inspector-guest': 5, nurse: 6, painter: 6, dancer: 6, vendor: 7,
  worker: 7, driver: 7, conductor: 7, student: 8, traveler: 8,
  apprentice: 8, poet: 8, musician: 8, athlete: 8,
};
function castIndex(g, hsh) {
  if (g.boss) return 5;
  if (CAST_BY_TYPE[g.typeId] !== undefined) return CAST_BY_TYPE[g.typeId];
  return [1, 2, 3, 4, 6, 7, 8][hsh % 7];
}

export function createPeople(R) {
  const { ctx, text, drawIcon } = R;
  const S = R.state;

  // ---------------------------------------------------------- guests

  function drawGuest(g, x, y0, w, h, now, reduced, selected, opts = {}) {
    const s = h / 264; // layout is authored at 264 tall (figure = ~24% of frame height)
    const urgent = !g.boss && g.patience <= 1;
    const hsh = hashStr(g.name + g.typeId);
    const phase = (hsh % 17) * 0.83; // every guest breathes on their own clock
    const mood = opts.mood || null; // 'happy' | 'angry' right after a serve
    const bob = reduced ? 0 : Math.sin(now / 620 + phase) * (selected ? 5 : 2.5)
      + (mood === 'happy' && !reduced ? -Math.abs(Math.sin(now / 130)) * 7 * s : 0);
    const shakeX = urgent && !reduced ? Math.sin(now / 45) * 1.6 : 0;
    const y = y0 + bob;
    const cx = x + w / 2 - (w > 380 ? 78 : 34) * s + shakeX; // figure left-of-centre; intent bubble owns the right (boss panel is wider)
    // idle life: a slow sway around the feet plus a breathing scale, so the
    // queue feels alive even when nobody is being served
    ctx.save();
    if (!reduced) {
      // sway + breath as translation (rotation forces a full re-raster of
      // every label each frame in software rendering; drift reads the same)
      const swayX = Math.sin(now / 1500 + phase) * 3.4 * s + (mood === 'angry' ? Math.sin(now / 90) * 2.2 * s : 0);
      const breathY = Math.sin(now / 940 + phase * 1.7) * 1.8 * s;
      ctx.translate(swayX, breathY);
    }
    const INK = 'rgba(46,28,18,0.62)'; // warm hand-inked outline, never pure black
    const skin = SKIN[hsh % SKIN.length];
    const cloth = g.boss ? '#5b2333' : CLOTH[hsh % CLOTH.length];
    const ratio = g.boss ? 1 : g.patience / Math.max(1, g.maxPatience);
    // lantern light pool + layered contact shadow (soft edge, dark core)
    const pool = ctx.createRadialGradient(cx, y + 212 * s, 6, cx, y + 212 * s, 96 * s);
    pool.addColorStop(0, 'rgba(255,170,80,0.20)');
    pool.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.ellipse(cx, y + 212 * s, 96 * s, 20 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(cx + 5 * s, y + 215 * s, 82 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.ellipse(cx, y + 214 * s, 68 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
    if (CAST.ready) {
      const idx = castIndex(g, hsh);
      const dh = 200 * s; const dw = dh;
      const dx = cx - dw / 2 + 6 * s; const dy = y + 216 * s - dh;
      ctx.save();
      if (mood === 'happy' && !reduced) ctx.translate(0, -Math.abs(Math.sin(now / 150)) * 5 * s);
      ctx.drawImage(CAST.img, (idx % 3) * 384, Math.floor(idx / 3) * 384, 384, 384, dx, dy, dw, dh);
      ctx.restore();
      if (urgent) {
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.moveTo(cx + 62 * s, y + 52 * s);
        ctx.quadraticCurveTo(cx + 72 * s, y + 70 * s, cx + 62 * s, y + 76 * s);
        ctx.quadraticCurveTo(cx + 52 * s, y + 70 * s, cx + 62 * s, y + 52 * s);
        ctx.fill();
      }
    } else {
    // neck cylinder with chin shadow: head sits ON the body, not pasted over it
    ctx.fillStyle = skin;
    rr(ctx, cx - 13 * s, y + 118 * s, 26 * s, 26 * s, 8 * s); ctx.fill();
    ctx.fillStyle = 'rgba(90,40,15,0.38)';
    rr(ctx, cx - 13 * s, y + 118 * s, 26 * s, 13 * s, 6 * s); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,180,0.35)';
    ctx.fillRect(cx - 11 * s, y + 124 * s, 6 * s, 18 * s);
    // shoulder masses: rounded deltoids under the sleeves
    for (const sx of [-56, 56]) {
      const shGrad = ctx.createRadialGradient(cx + (sx - 8) * s, y + 140 * s, 4, cx + sx * s, y + 150 * s, 30 * s);
      shGrad.addColorStop(0, 'rgba(255,230,190,0.30)');
      shGrad.addColorStop(0.5, 'rgba(255,230,190,0)');
      shGrad.addColorStop(1, 'rgba(20,8,20,0.38)');
      ctx.fillStyle = cloth;
      ctx.beginPath(); ctx.ellipse(cx + sx * s, y + 152 * s, 24 * s, 20 * s, sx < 0 ? 0.5 : -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shGrad;
      ctx.beginPath(); ctx.ellipse(cx + sx * s, y + 152 * s, 24 * s, 20 * s, sx < 0 ? 0.5 : -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6 * s;
      ctx.beginPath(); ctx.ellipse(cx + sx * s, y + 152 * s, 24 * s, 20 * s, sx < 0 ? 0.5 : -0.5, Math.PI * 0.6, Math.PI * 1.75); ctx.stroke();
    }
    // body: big torso with collar, belt and buttons (readable silhouette at thumbnail size)
    const torsoGrad = ctx.createLinearGradient(cx - 60 * s, y + 130 * s, cx + 60 * s, y + 216 * s);
    torsoGrad.addColorStop(0, cloth);
    torsoGrad.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = cloth;
    rr(ctx, cx - 60 * s, y + 134 * s, 120 * s, 82 * s, 24 * s); ctx.fill();
    ctx.fillStyle = torsoGrad;
    rr(ctx, cx - 60 * s, y + 134 * s, 120 * s, 82 * s, 24 * s); ctx.fill();
    // cloth material: a hashed weave (stripes / dots / hatch) clipped to the
    // torso, a hard cel-shade band on the shadow side, and two fold curves —
    // the difference between a coloured blob and a drawn garment
    ctx.save();
    rr(ctx, cx - 60 * s, y + 134 * s, 120 * s, 82 * s, 24 * s); ctx.clip();
    if (hsh % 3 === 0) {
      ctx.fillStyle = 'rgba(255,246,224,0.10)';
      for (let px = -52; px < 60; px += 17) ctx.fillRect(cx + px * s, y + 134 * s, 7 * s, 82 * s);
    } else if (hsh % 3 === 1) {
      ctx.fillStyle = 'rgba(255,246,224,0.13)';
      for (let py = 146; py < 214; py += 19) {
        for (let px = -46 + ((py / 19) % 2) * 10; px < 58; px += 21) {
          ctx.beginPath(); ctx.arc(cx + px * s, y + py * s, 2.7 * s, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else {
      ctx.strokeStyle = 'rgba(0,0,0,0.13)'; ctx.lineWidth = 3.4 * s;
      for (let px = -120; px < 70; px += 15) {
        ctx.beginPath(); ctx.moveTo(cx + px * s, y + 218 * s); ctx.lineTo(cx + (px + 46) * s, y + 132 * s); ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(24,10,26,0.26)'; // cel shade, lantern is upper-left
    ctx.beginPath();
    ctx.moveTo(cx + 26 * s, y + 132 * s);
    ctx.quadraticCurveTo(cx + 40 * s, y + 176 * s, cx + 30 * s, y + 218 * s);
    ctx.lineTo(cx + 62 * s, y + 218 * s); ctx.lineTo(cx + 62 * s, y + 132 * s);
    ctx.closePath(); ctx.fill();
    const belly = ctx.createRadialGradient(cx - 22 * s, y + 162 * s, 6, cx - 14 * s, y + 178 * s, 58 * s);
    belly.addColorStop(0, 'rgba(255,226,180,0.26)');
    belly.addColorStop(1, 'rgba(255,226,180,0)');
    ctx.fillStyle = belly;
    ctx.beginPath(); ctx.ellipse(cx - 14 * s, y + 178 * s, 46 * s, 38 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(16,6,18,0.30)'; // hem shade grounds the torso
    ctx.fillRect(cx - 62 * s, y + 202 * s, 124 * s, 16 * s);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 40 * s, y + 158 * s); ctx.quadraticCurveTo(cx - 34 * s, y + 184 * s, cx - 42 * s, y + 206 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 44 * s, y + 162 * s); ctx.quadraticCurveTo(cx + 38 * s, y + 186 * s, cx + 46 * s, y + 204 * s); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 3 * s; ctx.lineJoin = 'round';
    rr(ctx, cx - 60 * s, y + 134 * s, 120 * s, 82 * s, 24 * s); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,190,100,0.75)'; ctx.lineWidth = 3.4 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 58 * s, y + 152 * s); ctx.quadraticCurveTo(cx - 61 * s, y + 182 * s, cx - 52 * s, y + 206 * s); ctx.stroke();
    // inner shirt V + collar fold lines
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath();
    ctx.moveTo(cx - 24 * s, y + 134 * s); ctx.lineTo(cx + 24 * s, y + 134 * s); ctx.lineTo(cx, y + 170 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(90,45,20,0.30)'; // chin shadow cast onto the collar
    ctx.beginPath(); ctx.ellipse(cx, y + 139 * s, 21 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 30 * s, y + 136 * s); ctx.lineTo(cx - 2 * s, y + 172 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 30 * s, y + 136 * s); ctx.lineTo(cx + 2 * s, y + 172 * s); ctx.stroke();
    // chest pocket with a folded ticket stub
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    rr(ctx, cx + 30 * s, y + 156 * s, 20 * s, 16 * s, 3 * s); ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(cx + 34 * s, y + 150 * s, 12 * s, 9 * s);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(cx - 60 * s, y + 188 * s, 120 * s, 9 * s);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx - 9 * s, y + 187 * s, 18 * s, 11 * s);
    ctx.fillStyle = 'rgba(255,246,224,0.85)';
    for (const by of [172, 182]) { ctx.beginPath(); ctx.arc(cx, y + by * s, 2.6 * s, 0, Math.PI * 2); ctx.fill(); }
    // arms: ink underpass first so sleeves read as drawn tubes, not lines
    const wave = selected && !reduced ? Math.sin(now / 180) * 8 * s : 0;
    const armSwing = reduced ? 0 : Math.sin(now / 1150 + phase) * 4.5 * s;
    const cheer = mood === 'happy' && !reduced ? Math.sin(now / 150) * 9 * s : 0;
    const armL = [cx - 58 * s, y + 150 * s, cx - 82 * s - armSwing, y + (mood === 'happy' ? 128 : 196) * s - cheer];
    const armR = [cx + 58 * s, y + 150 * s, cx + 84 * s + armSwing, y + (selected || mood === 'happy' ? 118 : 196) * s + wave - cheer];
    ctx.lineCap = 'round';
    for (const [lw, col, dx, dy] of [[26 * s, INK, 0, 0], [20 * s, cloth, 0, 0], [7 * s, 'rgba(255,220,170,0.40)', -4 * s, -4 * s], [8 * s, 'rgba(20,8,20,0.28)', 5 * s, 5 * s]]) {
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(armL[0] + dx, armL[1] + dy); ctx.lineTo(armL[2] + dx, armL[3] + dy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(armR[0] + dx, armR[1] + dy); ctx.lineTo(armR[2] + dx, armR[3] + dy); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(242,234,216,0.85)'; ctx.lineWidth = 7 * s;
    ctx.beginPath(); ctx.moveTo(cx - 76 * s, y + 188 * s); ctx.lineTo(cx - 82 * s, y + 198 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 78 * s, y + (selected ? 126 : 188) * s + wave); ctx.lineTo(cx + 84 * s, y + (selected ? 116 : 198) * s + wave); ctx.stroke();
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(cx - 83 * s, y + 200 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 85 * s, y + (selected ? 114 : 200) * s + wave, 11 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4 * s;
    ctx.beginPath(); ctx.arc(cx - 83 * s, y + 200 * s, 11 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 85 * s, y + (selected ? 114 : 200) * s + wave, 11 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(cx - 88 * s, y + 196 * s); ctx.lineTo(cx - 88 * s, y + 205 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 80 * s, y + (selected ? 110 : 196) * s + wave); ctx.lineTo(cx + 80 * s, y + (selected ? 119 : 205) * s + wave); ctx.stroke();
    // ears, then head with a soft radial shade (light from the lanterns, upper left)
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(cx - 43 * s, y + 100 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 43 * s, y + 100 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath(); ctx.arc(cx - 43 * s, y + 100 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 43 * s, y + 100 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4 * s;
    ctx.beginPath(); ctx.arc(cx - 43 * s, y + 100 * s, 10 * s, Math.PI * 0.55, Math.PI * 1.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 43 * s, y + 100 * s, 10 * s, -Math.PI * 0.5, Math.PI * 0.45); ctx.stroke();
    const faceGrad = ctx.createRadialGradient(cx - 16 * s, y + 76 * s, 8 * s, cx, y + 96 * s, 52 * s);
    faceGrad.addColorStop(0, 'rgba(255,255,255,0.34)');
    faceGrad.addColorStop(0.55, 'rgba(255,255,255,0)');
    faceGrad.addColorStop(1, 'rgba(60,30,10,0.20)');
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(cx, y + 96 * s, 44 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = faceGrad;
    ctx.beginPath(); ctx.arc(cx, y + 96 * s, 44 * s, 0, Math.PI * 2); ctx.fill();
    // cel shade crescent on the shadow side + warm cheek bounce, clipped to
    // the face, then the ink outline and a lantern rim along the lit edge
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, y + 96 * s, 44 * s, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(120,55,25,0.20)';
    ctx.beginPath(); ctx.ellipse(cx + 34 * s, y + 104 * s, 24 * s, 42 * s, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,170,90,0.16)';
    ctx.beginPath(); ctx.ellipse(cx - 30 * s, y + 82 * s, 20 * s, 30 * s, -0.4, 0, Math.PI * 2); ctx.fill();
    // cheek mounds + jaw shade: a round face with planes, not a flat disc
    for (const [mx, ma] of [[-24, 0.20], [24, 0.10]]) {
      const cheek = ctx.createRadialGradient(cx + mx * s, y + 108 * s, 2, cx + mx * s, y + 108 * s, 17 * s);
      cheek.addColorStop(0, `rgba(255,205,160,${ma})`);
      cheek.addColorStop(1, 'rgba(255,205,160,0)');
      ctx.fillStyle = cheek;
      ctx.beginPath(); ctx.arc(cx + mx * s, y + 108 * s, 17 * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(110,50,20,0.22)';
    ctx.beginPath(); ctx.ellipse(cx + 4 * s, y + 136 * s, 30 * s, 12 * s, 0, 0, Math.PI); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2 * s; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.arc(cx, y + 96 * s, 44 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,196,110,0.85)'; ctx.lineWidth = 3.6 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, y + 96 * s, 42.5 * s, Math.PI * 0.95, Math.PI * 1.45); ctx.stroke();
    // nose: a small shaded wedge, not a dot
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.moveTo(cx + 1 * s, y + 96 * s); ctx.lineTo(cx + 6 * s, y + 108 * s); ctx.lineTo(cx - 3 * s, y + 109 * s);
    ctx.closePath(); ctx.fill();
    // hat / hair by type — drawn with a phase lag so it trails the body sway
    ctx.save();
    if (!reduced) ctx.translate(Math.sin(now / 1500 + phase - 0.95) * 3.2 * s, Math.sin(now / 940 + phase * 1.7 - 0.7) * 1.6 * s);
    ctx.fillStyle = '#2e2a4a';
    if (g.typeId === 'blogger') {
      ctx.fillRect(cx - 38 * s, y + 50 * s, 76 * s, 13 * s);
      ctx.beginPath(); ctx.arc(cx, y + 52 * s, 28 * s, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2ead8';
      ctx.fillRect(cx + 30 * s, y + 82 * s, 19 * s, 28 * s); // phone
      ctx.fillStyle = '#9ad7ff';
      ctx.fillRect(cx + 33 * s, y + 85 * s, 13 * s, 20 * s);
    } else if (g.typeId === 'kid') {
      ctx.beginPath(); ctx.arc(cx, y + 62 * s, 36 * s, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(20,16,40,0.65)'; ctx.lineWidth = 2.6 * s; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.arc(cx, y + 62 * s, 36 * s, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,220,180,0.35)'; ctx.lineWidth = 2 * s; ctx.lineCap = 'round';
      for (const dx of [-20, -7, 7, 20]) { // hair strands catching lantern light
        ctx.beginPath(); ctx.moveTo(cx + dx * s, y + 34 * s);
        ctx.quadraticCurveTo(cx + (dx + 4) * s, y + 48 * s, cx + dx * s, y + 60 * s); ctx.stroke();
      }
      ctx.fillStyle = '#f87171';
      ctx.fillRect(cx - 5 * s, y + 28 * s, 10 * s, 22 * s);
    } else if (g.typeId === 'elder' || g.typeId === 'grandma') {
      ctx.fillStyle = '#d8d3c3';
      ctx.beginPath(); ctx.arc(cx, y + 66 * s, 34 * s, Math.PI, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, y + 40 * s, 13 * s, 0, Math.PI * 2); ctx.fill(); // bun
      ctx.fillRect(cx - 34 * s, y + 63 * s, 68 * s, 8 * s);
      ctx.strokeStyle = 'rgba(90,85,70,0.6)'; ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, y + 66 * s, 34 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, y + 40 * s, 13 * s, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
      for (const dx of [-18, -6, 6, 18]) { // combed grey strands
        ctx.beginPath(); ctx.moveTo(cx + dx * 0.4 * s, y + 36 * s);
        ctx.quadraticCurveTo(cx + dx * s, y + 48 * s, cx + (dx + 3) * s, y + 63 * s); ctx.stroke();
      }
    } else if (g.boss) {
      ctx.fillStyle = '#1c1c28';
      ctx.fillRect(cx - 42 * s, y + 46 * s, 84 * s, 16 * s);
      ctx.fillRect(cx - 31 * s, y + 62 * s, 62 * s, 16 * s);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx - 31 * s, y + 72 * s, 62 * s, 5 * s);
    } else if (hsh % 3 === 0) { // flat cap
      ctx.beginPath(); ctx.arc(cx, y + 64 * s, 38 * s, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillRect(cx - 44 * s, y + 60 * s, 88 * s, 9 * s);
      ctx.strokeStyle = 'rgba(20,16,40,0.65)'; ctx.lineWidth = 2.6 * s; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.arc(cx, y + 64 * s, 38 * s, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,220,180,0.30)'; ctx.lineWidth = 2 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 26 * s, y + 40 * s); ctx.quadraticCurveTo(cx, y + 30 * s, cx + 26 * s, y + 40 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, y + 27 * s); ctx.lineTo(cx, y + 60 * s); ctx.stroke(); // cap seam
    } else if (hsh % 3 === 1) { // swept hair
      ctx.beginPath(); ctx.arc(cx - 4 * s, y + 66 * s, 40 * s, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
      ctx.fillRect(cx - 42 * s, y + 62 * s, 80 * s, 8 * s);
      ctx.strokeStyle = 'rgba(20,16,40,0.65)'; ctx.lineWidth = 2.6 * s; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.arc(cx - 4 * s, y + 66 * s, 40 * s, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,220,180,0.32)'; ctx.lineWidth = 2 * s; ctx.lineCap = 'round';
      for (const dy of [0, 8, 16]) { // swept strand lines
        ctx.beginPath(); ctx.moveTo(cx - 34 * s, y + (52 + dy) * s);
        ctx.quadraticCurveTo(cx, y + (34 + dy) * s, cx + 34 * s, y + (50 + dy) * s); ctx.stroke();
      }
    } else { // headscarf knot
      ctx.fillStyle = '#b3543f';
      ctx.beginPath(); ctx.arc(cx, y + 68 * s, 42 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 30 * s, y + 44 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(70,25,15,0.6)'; ctx.lineWidth = 2.6 * s; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.arc(cx, y + 68 * s, 42 * s, Math.PI * 1.07, Math.PI * 1.93); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,230,200,0.4)'; ctx.lineWidth = 2 * s; ctx.lineCap = 'round';
      for (const dx of [-24, -8, 8]) { // scarf folds
        ctx.beginPath(); ctx.moveTo(cx + dx * s, y + 34 * s);
        ctx.quadraticCurveTo(cx + (dx + 6) * s, y + 50 * s, cx + dx * s, y + 64 * s); ctx.stroke();
      }
    }
    ctx.restore();
    // hat/hair cast shadow: a soft band across the forehead sells the volume
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, y + 96 * s, 43 * s, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(70,35,15,0.18)';
    ctx.beginPath(); ctx.ellipse(cx, y + 58 * s, 44 * s, 15 * s, 0, 0, Math.PI); ctx.fill();
    ctx.restore();
    // face by mood: brows, eyes with highlights, and a slow blink so guests feel alive
    const blink = !reduced && ((now / 1000 + (hsh % 13)) % 4.3) < 0.11;
    ctx.strokeStyle = 'rgba(38,32,46,0.75)'; ctx.lineWidth = 3.4 * s; ctx.lineCap = 'round';
    if (mood === 'angry' || (ratio <= 0.28 && !g.boss)) {
      ctx.beginPath(); ctx.moveTo(cx - 23 * s, y + 79 * s); ctx.lineTo(cx - 7 * s, y + 88 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 23 * s, y + 79 * s); ctx.lineTo(cx + 7 * s, y + 88 * s); ctx.stroke();
    } else if (mood === 'happy') {
      ctx.beginPath(); ctx.arc(cx - 14 * s, y + 84 * s, 8 * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 14 * s, y + 84 * s, 8 * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(cx - 14 * s, y + 86 * s, 8 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 14 * s, y + 86 * s, 8 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
    if (mood === 'happy') { // heart eyes: the dish landed exactly right
      ctx.fillStyle = '#e11d48';
      for (const ex of [-14, 14]) {
        ctx.save();
        ctx.translate(cx + ex * s, y + 94 * s);
        ctx.scale(s, s);
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.bezierCurveTo(-8, -1, -6, -7, -2.6, -7);
        ctx.bezierCurveTo(-0.8, -7, 0, -5, 0, -3.6);
        ctx.bezierCurveTo(0, -5, 0.8, -7, 2.6, -7);
        ctx.bezierCurveTo(6, -7, 8, -1, 0, 6);
        ctx.fill();
        ctx.restore();
      }
    } else if (blink) {
      ctx.strokeStyle = '#26202e'; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(cx - 19 * s, y + 94 * s); ctx.lineTo(cx - 9 * s, y + 94 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 9 * s, y + 94 * s); ctx.lineTo(cx + 19 * s, y + 94 * s); ctx.stroke();
    } else {
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath(); ctx.ellipse(cx - 14 * s, y + 94 * s, 6.4 * s, 7.4 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 14 * s, y + 94 * s, 6.4 * s, 7.4 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#26202e';
      // pupils wander the stall, then lock onto you when this guest is the match
      const look = selected ? -1.2 * s : (reduced ? 1.6 * s : Math.sin(now / 2700 + phase * 2.1) * 2.4 * s);
      const lookY = reduced ? 0 : Math.cos(now / 3400 + phase) * 1.1 * s;
      ctx.beginPath(); ctx.arc(cx - 14 * s + look, y + 95 * s + lookY, 3.6 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 14 * s + look, y + 95 * s + lookY, 3.6 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx - 15.2 * s + look, y + 93.4 * s + lookY, 1.3 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 12.8 * s + look, y + 93.4 * s + lookY, 1.3 * s, 0, Math.PI * 2); ctx.fill();
    }
    if (g.typeId === 'elder' || g.typeId === 'grandma' || g.typeId === 'blogger' || g.boss) {
      ctx.strokeStyle = 'rgba(38,32,46,0.8)'; ctx.lineWidth = 2.4 * s;
      ctx.beginPath(); ctx.arc(cx - 14 * s, y + 94 * s, 11 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 14 * s, y + 94 * s, 11 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 3 * s, y + 94 * s); ctx.lineTo(cx + 3 * s, y + 94 * s); ctx.stroke();
    }
    ctx.strokeStyle = '#26202e'; ctx.lineWidth = 3.2 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'happy') ctx.arc(cx, y + 102 * s, 15 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (mood === 'angry') ctx.arc(cx, y + 126 * s, 12 * s, 1.18 * Math.PI, 1.82 * Math.PI);
    else if (ratio > 0.55) ctx.arc(cx, y + 104 * s, 13 * s, 0.25 * Math.PI, 0.75 * Math.PI);
    else if (ratio > 0.28) { ctx.moveTo(cx - 10 * s, y + 112 * s); ctx.lineTo(cx + 10 * s, y + 112 * s); }
    else {
      ctx.arc(cx, y + 124 * s, 11 * s, 1.2 * Math.PI, 1.8 * Math.PI);
    }
    ctx.stroke();
    { // blush always on, soft radial (stronger when happy)
      const blushA = mood === 'happy' ? 0.55 : ratio > 0.55 ? 0.42 : 0.26;
      for (const bx2 of [-27, 27]) {
        const bl = ctx.createRadialGradient(cx + bx2 * s, y + 111 * s, 1, cx + bx2 * s, y + 111 * s, 11 * s);
        bl.addColorStop(0, `rgba(232,96,96,${blushA})`);
        bl.addColorStop(1, 'rgba(232,96,96,0)');
        ctx.fillStyle = bl;
        ctx.beginPath(); ctx.arc(cx + bx2 * s, y + 111 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (urgent) { // sweat drop: this guest leaves next turn
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(cx + 46 * s, y + 66 * s);
      ctx.quadraticCurveTo(cx + 56 * s, y + 84 * s, cx + 46 * s, y + 90 * s);
      ctx.quadraticCurveTo(cx + 36 * s, y + 84 * s, cx + 46 * s, y + 66 * s);
      ctx.fill();
    }
    }
    // intent bubble — big icon, top-right of the guest card
    const bw = (w > 380 ? 148 : 104) * s; const bh = (w > 380 ? 96 : 72) * s;
    const bx = x + w - bw - 10 * s; const by = y + 38 * s;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; // bubble floats above the card
    rr(ctx, bx + 3 * s, by + 5 * s, bw, bh, 16 * s); ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath();
    ctx.moveTo(bx + 14 * s, by + bh - 4 * s);
    ctx.lineTo(bx - 12 * s, by + bh + 16 * s); ctx.lineTo(bx + 34 * s, by + bh - 2 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = selected ? '#f59e0b' : '#c9a86a'; ctx.lineWidth = selected ? 4 : 2.5; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + 16 * s, by + bh - 3 * s);
    ctx.lineTo(bx - 12 * s, by + bh + 16 * s); ctx.lineTo(bx + 32 * s, by + bh - 2 * s);
    ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    rr(ctx, bx, by, bw, bh, 16 * s); ctx.fill();
    const bubGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    bubGrad.addColorStop(0, 'rgba(255,255,255,0.55)');
    bubGrad.addColorStop(0.4, 'rgba(255,255,255,0)');
    bubGrad.addColorStop(1, 'rgba(180,120,40,0.16)');
    ctx.fillStyle = bubGrad;
    rr(ctx, bx, by, bw, bh, 16 * s); ctx.fill();
    ctx.strokeStyle = selected ? '#f59e0b' : '#c9a86a'; ctx.lineWidth = selected ? 4 : 2.5;
    rr(ctx, bx, by, bw, bh, 16 * s); ctx.stroke();
    const intentIcon = g.boss ? 'star' : (INTENTS[g.intent] ? INTENTS[g.intent].icon : 'star');
    drawIcon(intentIcon, bx + bw / 2, by + bh / 2, 62 * s);
    // WANTS pill across the top: the intent in words, craving dish named in full
    const wantsTxt = g.boss ? 'BOSS GUEST'
      : g.intent === 'craving' ? (g.intentLabel || 'Craves a dish').toUpperCase()
      : `WANTS ${(INTENTS[g.intent] ? INTENTS[g.intent].label.replace(/^Wants /, '') : g.intent).toUpperCase()}`;
    let wantsSize = 18.5 * s;
    ctx.font = `700 ${wantsSize}px ${FONT_UI}`;
    while (ctx.measureText(wantsTxt).width > w - 44 * s && wantsSize > 10) {
      wantsSize -= 1; ctx.font = `700 ${wantsSize}px ${FONT_UI}`;
    }
    const ww = ctx.measureText(wantsTxt).width + 30 * s;
    ctx.fillStyle = selected ? '#b45309' : 'rgba(120,53,15,0.92)';
    rr(ctx, x + w / 2 - ww / 2, y + 6 * s, ww, 27 * s, 13.5 * s); ctx.fill();
    ctx.strokeStyle = selected ? '#facc15' : 'rgba(255,179,71,0.55)'; ctx.lineWidth = 2;
    rr(ctx, x + w / 2 - ww / 2, y + 6 * s, ww, 27 * s, 13.5 * s); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    rr(ctx, x + w / 2 - ww / 2 + 3 * s, y + 8 * s, ww - 6 * s, 11 * s, 5.5 * s); ctx.fill();
    text(wantsTxt, x + w / 2, y + 19.5 * s, wantsSize, '#fff7ed', 'center', FONT_UI, true, 'middle');
    // name plate on the torso
    ctx.font = `700 ${18 * s}px ${FONT_UI}`;
    const nameW = ctx.measureText(g.name).width + 24 * s;
    ctx.fillStyle = 'rgba(10,8,20,0.78)';
    rr(ctx, cx - nameW / 2, y + 184 * s, nameW, 25 * s, 12 * s); ctx.fill();
    text(g.name, cx, y + 196.5 * s, 18 * s, '#f2ead8', 'center', FONT_UI, true, 'middle');
    // patience bar with turns-left accounting, pinned to the guest
    if (!g.boss) {
      const pw = w - 24 * s; const py = y + h - 50 * s;
      ctx.fillStyle = 'rgba(10,8,20,0.85)';
      rr(ctx, x + 12 * s, py, pw, 21 * s, 10 * s); ctx.fill();
      const col = ratio > 0.5 ? C.good : ratio > 0.28 ? C.gold : C.bad;
      ctx.fillStyle = col;
      if (g.patience > 0) { rr(ctx, x + 13.5 * s, py + 1.5 * s, Math.max(10 * s, (pw - 3 * s) * ratio), 18 * s, 9 * s); ctx.fill(); }
      // one tick per turn so the remaining turns can be counted, not just read
      ctx.fillStyle = 'rgba(10,8,20,0.4)';
      for (let ti = 1; ti < g.maxPatience; ti += 1) {
        ctx.fillRect(x + 12 * s + (pw * ti) / g.maxPatience, py + 2 * s, 2, 17 * s);
      }
      const patTxt = urgent ? `LEAVES NEXT TURN! ${g.patience}/${g.maxPatience}` : `${g.patience}/${g.maxPatience} · ${g.patience} LEFT`;
      // dark ink on the bright fill (white-on-green failed contrast); the dark
      // track side keeps a soft halo so the tail of the line stays readable
      ctx.font = `700 ${16 * s}px ${FONT_UI}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(255,250,235,0.55)'; ctx.lineWidth = 3;
      ctx.strokeText(patTxt, x + w / 2, py + 10.5 * s);
      text(patTxt, x + w / 2, py + 10.5 * s, 16 * s, '#17240f', 'center', FONT_UI, true, 'middle');
    } else {
      ctx.fillStyle = 'rgba(10,8,20,0.85)';
      rr(ctx, x + 12 * s, y + h - 50 * s, w - 24 * s, 21 * s, 10 * s); ctx.fill();
      text('BOSS — serve by the rule in the top banner', x + w / 2, y + h - 39.5 * s, 13.5 * s, '#fecdd3', 'center', FONT_UI, true, 'middle');
    }
    // payout pill overlapping the card's bottom edge: what serving this guest pays right now
    if (opts.payout !== undefined && opts.payout !== null) {
      const payTxt = opts.preview ? `IF COOKED: ~${opts.payout} COINS` : `PAYS ~${opts.payout} COINS`;
      ctx.font = `700 ${20 * s}px ${FONT_UI}`;
      const payW = ctx.measureText(payTxt).width + 38 * s;
      ctx.fillStyle = opts.match ? '#facc15' : 'rgba(20,16,34,0.92)';
      rr(ctx, x + w / 2 - payW / 2, y + h - 27 * s, payW, 33 * s, 16 * s); ctx.fill();
      ctx.strokeStyle = opts.match ? '#fff7ed' : '#55608c'; ctx.lineWidth = 2.4;
      rr(ctx, x + w / 2 - payW / 2, y + h - 27 * s, payW, 33 * s, 16 * s); ctx.stroke();
      text(payTxt, x + w / 2, y + h - 10.5 * s, 20 * s, opts.match ? '#7c2d12' : '#9aa3c7', 'center', FONT_UI, true, 'middle');
    } else if (opts.intentLine) {
      text(g.intentLabel || '', x + w / 2, y + h - 12 * s, 13.5 * s, '#ffd9a0', 'center', FONT_UI, true, 'middle');
    }
    if (selected) {
      const glow = reduced ? 0.9 : 0.65 + 0.35 * Math.sin(now / 220);
      ctx.strokeStyle = `rgba(250,204,21,${glow})`; ctx.lineWidth = 4;
      rr(ctx, x - 4, y0 - 4, w + 8, h + 8, 16); ctx.stroke();
      ctx.save();
      ctx.translate(x + w - 56 * s, y + h - 70 * s);
      ctx.rotate(-0.07);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      rr(ctx, -48 * s, -11 * s, 96 * s, 28 * s, 14 * s); ctx.fill();
      ctx.fillStyle = '#facc15';
      rr(ctx, -48 * s, -14 * s, 96 * s, 28 * s, 14 * s); ctx.fill();
      ctx.strokeStyle = '#fff7ed'; ctx.lineWidth = 2;
      rr(ctx, -48 * s, -14 * s, 96 * s, 28 * s, 14 * s); ctx.stroke();
      text('MATCH!', 0, 0, 16 * s, '#7c2d12', 'center', FONT_UI, true, 'middle');
      ctx.restore();
    } else if (urgent) {
      ctx.strokeStyle = 'rgba(248,113,113,0.85)'; ctx.lineWidth = 3;
      rr(ctx, x - 3, y0 - 3, w + 6, h + 6, 15); ctx.stroke();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------- player chef (big left-side avatar)

  function drawPlayerChef(x, y, now, reduced, cooking, scale = 1) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(scale, scale); ctx.translate(-x, -y);
    const bob = reduced ? 0 : Math.sin(now / 500) * 3;
    const cy = y + bob;
    // toss/serve flourish: 0..1 progress for ~0.55s after a card or dish flies
    const actionP = reduced ? 1 : Math.min(1, Math.max(0, (now - S.chefActionAt) / 550));
    const toss = actionP < 1 ? Math.sin(actionP * Math.PI) : 0;
    if (!reduced) { // breathing drift, leaning into the toss (translation, not rotation)
      ctx.translate(Math.sin(now / 1600) * 2.4 + toss * 5, Math.sin(now / 980) * 1.4);
    }
    // shadow: warm pool + layered contact shadow, matching the guests
    const chefPool = ctx.createRadialGradient(x, y + 194, 5, x, y + 194, 74);
    chefPool.addColorStop(0, 'rgba(255,170,80,0.18)');
    chefPool.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = chefPool;
    ctx.beginPath(); ctx.ellipse(x, y + 194, 74, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(x + 4, y + 197, 58, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.ellipse(x, y + 196, 48, 10, 0, 0, Math.PI * 2); ctx.fill();
    // body: apron + shirt, ink-outlined with a cel-shade side
    const INK = 'rgba(46,28,18,0.62)';
    if (CAST.ready) {
      const dh = 210; const dw = 210;
      ctx.save();
      if (toss > 0) ctx.translate(toss * 4, -toss * 6);
      ctx.drawImage(CAST.img, 0, 0, 384, 384, x - dw / 2, cy + 200 - dh, dw, dh);
      ctx.restore();
    } else {
    ctx.fillStyle = '#f2c9a0'; // neck + chin shadow
    rr(ctx, x - 10, cy + 72, 20, 20, 6); ctx.fill();
    ctx.fillStyle = 'rgba(90,40,15,0.38)';
    rr(ctx, x - 10, cy + 72, 20, 10, 5); ctx.fill();
    for (const sx of [-42, 42]) { // shoulder masses
      ctx.fillStyle = '#8c3b2a';
      ctx.beginPath(); ctx.ellipse(x + sx, cy + 98, 18, 15, sx < 0 ? 0.5 : -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,230,190,0.22)';
      ctx.beginPath(); ctx.ellipse(x + sx - 5, cy + 92, 10, 7, -0.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#8c3b2a';
    rr(ctx, x - 46, cy + 84, 92, 108, 20); ctx.fill();
    ctx.save();
    rr(ctx, x - 46, cy + 84, 92, 108, 20); ctx.clip();
    ctx.fillStyle = 'rgba(24,10,26,0.28)';
    ctx.beginPath();
    ctx.moveTo(x + 18, cy + 82);
    ctx.quadraticCurveTo(x + 30, cy + 138, x + 22, cy + 194);
    ctx.lineTo(x + 48, cy + 194); ctx.lineTo(x + 48, cy + 82);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.20)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 30, cy + 104); ctx.quadraticCurveTo(x - 25, cy + 140, x - 31, cy + 176); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    rr(ctx, x - 46, cy + 84, 92, 108, 20); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,190,100,0.7)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 44, cy + 102); ctx.quadraticCurveTo(x - 47, cy + 140, x - 40, cy + 178); ctx.stroke();
    ctx.fillStyle = '#f2ead8';
    rr(ctx, x - 34, cy + 92, 68, 86, 14); ctx.fill();
    ctx.save();
    rr(ctx, x - 34, cy + 92, 68, 86, 14); ctx.clip();
    ctx.fillStyle = 'rgba(150,110,60,0.20)'; // apron shadow side + hem shade
    ctx.fillRect(x + 14, cy + 92, 20, 86);
    ctx.fillRect(x - 34, cy + 164, 68, 14);
    const apronLight = ctx.createRadialGradient(x - 14, cy + 118, 4, x - 8, cy + 132, 44);
    apronLight.addColorStop(0, 'rgba(255,255,255,0.38)');
    apronLight.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = apronLight;
    ctx.beginPath(); ctx.ellipse(x - 8, cy + 132, 30, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,85,40,0.35)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (const fx of [-22, 0, 22]) { // apron cloth folds
      ctx.beginPath(); ctx.moveTo(x + fx, cy + 100);
      ctx.quadraticCurveTo(x + fx + 3, cy + 138, x + fx - 2, cy + 172); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 2.5;
    rr(ctx, x - 34, cy + 92, 68, 86, 14); ctx.stroke();
    ctx.fillStyle = '#b3543f';
    ctx.fillRect(x - 34, cy + 128, 68, 8);
    // ladle arm reaching toward the wok: circular stir while cooking, and it
    // flicks up in a toss whenever a card or dish leaves the hand
    ctx.lineCap = 'round';
    const stir = cooking && !reduced ? Math.sin(now / 160) * 7 : 0;
    const stirY = cooking && !reduced ? Math.cos(now / 160) * 5 : 0;
    const handX = x + 66 + stir + toss * 16;
    const handY = cy + 128 + stirY - toss * 44;
    ctx.strokeStyle = INK; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(x + 34, cy + 108); ctx.lineTo(handX, handY); ctx.stroke();
    ctx.strokeStyle = '#f2c9a0'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(x + 34, cy + 108); ctx.lineTo(handX, handY); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,230,200,0.55)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 32, cy + 105); ctx.lineTo(handX - 2, handY - 3); ctx.stroke();
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(handX - 4, handY - 4); ctx.lineTo(handX + 26, handY - 24 - toss * 10); ctx.stroke();
    ctx.fillStyle = '#c9ccd6';
    ctx.beginPath(); ctx.ellipse(handX + 30, handY - 26 - toss * 10, 11, 7, -0.5 - toss * 0.5, 0, Math.PI * 2); ctx.fill();
    // other arm down, swinging gently against the breath
    const armSwing = reduced ? 0 : Math.sin(now / 1250) * 4;
    ctx.strokeStyle = INK; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(x - 36, cy + 108); ctx.lineTo(x - 52 + armSwing, cy + 150 - toss * 18); ctx.stroke();
    ctx.strokeStyle = '#f2c9a0'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(x - 36, cy + 108); ctx.lineTo(x - 52 + armSwing, cy + 150 - toss * 18); ctx.stroke();
    // apron pocket + stitching
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    rr(ctx, x - 18, cy + 140, 36, 26, 5); ctx.stroke();
    ctx.setLineDash([]);
    // ears + head with lantern-side shading
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath(); ctx.arc(x - 33, cy + 56, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 33, cy + 56, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, cy + 52, 34, 0, Math.PI * 2); ctx.fill();
    const chefShade = ctx.createRadialGradient(x - 12, cy + 38, 6, x, cy + 52, 42);
    chefShade.addColorStop(0, 'rgba(255,255,255,0.32)');
    chefShade.addColorStop(1, 'rgba(60,30,10,0.18)');
    ctx.fillStyle = chefShade;
    ctx.beginPath(); ctx.arc(x, cy + 52, 34, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(x, cy + 52, 34, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(120,55,25,0.20)';
    ctx.beginPath(); ctx.ellipse(x + 26, cy + 58, 18, 32, 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,170,90,0.16)';
    ctx.beginPath(); ctx.ellipse(x - 23, cy + 42, 15, 23, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(70,35,15,0.16)'; // hat cast shadow on the forehead
    ctx.beginPath(); ctx.ellipse(x, cy + 24, 34, 11, 0, 0, Math.PI); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.arc(x, cy + 52, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,196,110,0.85)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, cy + 52, 32.5, Math.PI * 0.95, Math.PI * 1.45); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.moveTo(x + 1, cy + 52); ctx.lineTo(x + 5, cy + 61); ctx.lineTo(x - 3, cy + 62);
    ctx.closePath(); ctx.fill();
    // chef hat, squashing a beat behind the body bob
    ctx.save();
    if (!reduced) {
      const squash = 1 + Math.sin(now / 500 - 0.85) * 0.035;
      ctx.translate(x, cy + 30); ctx.scale(2 - squash > 1.04 ? 1.04 : 2 - squash, squash); ctx.translate(-x, -(cy + 30));
    }
    ctx.fillStyle = '#fdf6e3';
    ctx.beginPath(); ctx.ellipse(x - 16, cy + 18, 20, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 16, cy + 18, 20, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, cy + 8, 24, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(170,140,90,0.28)'; // puff undersides in shade
    ctx.beginPath(); ctx.ellipse(x + 18, cy + 24, 17, 9, 0, 0, Math.PI); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x - 14, cy + 26, 15, 8, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,50,0.55)'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.ellipse(x - 16, cy + 18, 20, 16, 0, Math.PI * 0.7, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + 16, cy + 18, 20, 16, 0, Math.PI * 1.1, Math.PI * 2.3); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x, cy + 8, 24, 18, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.fillStyle = '#e8dcc0';
    rr(ctx, x - 28, cy + 24, 56, 12, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(160,130,80,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (const dx of [-18, -6, 6, 18]) {
      ctx.beginPath(); ctx.moveTo(x + dx, cy + 2); ctx.quadraticCurveTo(x + dx * 1.15, cy + 14, x + dx, cy + 25); ctx.stroke();
    }
    ctx.restore();
    // saturated red scarf — the focal accent on the chef, tip fluttering
    ctx.fillStyle = '#e11d48';
    const flutter = reduced ? 0 : Math.sin(now / 290) * 4 + toss * 9;
    ctx.beginPath(); ctx.moveTo(x - 22, cy + 80); ctx.lineTo(x + 22, cy + 80); ctx.lineTo(x + flutter, cy + 104); ctx.closePath(); ctx.fill();
    // face: focused, friendly, blinking
    const chefBlink = !reduced && ((now / 1000) % 3.9) < 0.1;
    if (chefBlink) {
      ctx.strokeStyle = '#26202e'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 16, cy + 52); ctx.lineTo(x - 8, cy + 52); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 8, cy + 52); ctx.lineTo(x + 16, cy + 52); ctx.stroke();
    } else {
      ctx.fillStyle = '#26202e';
      ctx.beginPath(); ctx.arc(x - 12, cy + 52, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 12, cy + 52, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x - 13.2, cy + 50.6, 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 10.8, cy + 50.6, 1.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#26202e'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, cy + 60, 12, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    for (const bx3 of [-20, 20]) { // soft radial blush
      const bl2 = ctx.createRadialGradient(x + bx3, cy + 64, 1, x + bx3, cy + 64, 9);
      bl2.addColorStop(0, 'rgba(232,96,96,0.55)');
      bl2.addColorStop(1, 'rgba(232,96,96,0)');
      ctx.fillStyle = bl2;
      ctx.beginPath(); ctx.arc(x + bx3, cy + 64, 9, 0, Math.PI * 2); ctx.fill();
    }
    }
    // name plate
    ctx.fillStyle = 'rgba(10,8,20,0.8)';
    rr(ctx, x - 54, y + 200, 108, 24, 12); ctx.fill();
    text('YOU — Stall Chef', x, y + 212, 13, '#ffd9a0', 'center', FONT_UI, true, 'middle');
    ctx.restore();
  }

  return { drawGuest, drawPlayerChef };
}
