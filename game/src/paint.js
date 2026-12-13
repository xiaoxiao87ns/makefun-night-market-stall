// Paper, ink and display lettering: the procedural textures and painted-sign
// treatments that give the flat vector art a printed, hand-made feel.
// Zero image files; everything is rendered once to offscreen canvases and
// cached, so screenshots repeat pixel for pixel.

import { FIELD, FONT } from './config.js';

// Rounded-rect path, shared by every drawing module.
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createPaint(R) {
  const { ctx } = R;
  const S = R.state;

  // ---------------------------------------------------------- paper, ink, display type
  // Deterministic procedural textures, rendered once to offscreen canvases:
  // a paper-grain tile (fibres + speckles) repeated as a pattern, and a
  // full-frame watercolour wash (soft pigment blotches) laid over the sky.
  // No image files, no network — the same pixels every load, so screenshots
  // repeat. Grain alpha stays low so JPEG screenshots stay under their cap.
  function makeTextures() {
    if (S.paperPattern || typeof document === 'undefined') return;
    let seed = 987654321;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const tile = document.createElement('canvas');
    tile.width = 256; tile.height = 256;
    const t = tile.getContext('2d');
    for (let i = 0; i < 2600; i += 1) { // speckles, light and dark
      t.fillStyle = rnd() > 0.5 ? 'rgba(255,246,224,0.16)' : 'rgba(10,8,20,0.16)';
      t.fillRect(rnd() * 256, rnd() * 256, 1.4, 1.4);
    }
    t.lineCap = 'round';
    for (let i = 0; i < 340; i += 1) { // paper fibres
      const x = rnd() * 256; const y = rnd() * 256; const a = rnd() * Math.PI;
      const len = 4 + rnd() * 9;
      t.strokeStyle = rnd() > 0.45 ? 'rgba(255,240,210,0.10)' : 'rgba(20,16,34,0.10)';
      t.lineWidth = 1;
      t.beginPath(); t.moveTo(x, y); t.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); t.stroke();
    }
    S.paperPattern = ctx.createPattern(tile, 'repeat');
    S.washCanvas = document.createElement('canvas');
    S.washCanvas.width = FIELD.width; S.washCanvas.height = FIELD.height;
    const w = S.washCanvas.getContext('2d');
    const pigments = ['45,212,191', '255,150,60', '167,139,250', '56,130,246', '244,114,182'];
    for (let i = 0; i < 46; i += 1) { // watercolour blotches, denser near lantern height
      const x = rnd() * FIELD.width;
      const y = 40 + Math.pow(rnd(), 1.4) * 520;
      const r = 60 + rnd() * 190;
      const g = w.createRadialGradient(x, y, 4, x, y, r);
      const col = pigments[i % pigments.length];
      g.addColorStop(0, `rgba(${col},${0.05 + rnd() * 0.06})`);
      g.addColorStop(0.75, `rgba(${col},${0.02 + rnd() * 0.03})`);
      g.addColorStop(1, `rgba(${col},0)`);
      w.fillStyle = g;
      w.beginPath(); w.ellipse(x, y, r, r * (0.45 + rnd() * 0.4), rnd() * 0.8 - 0.4, 0, Math.PI * 2); w.fill();
    }
    // paper grain baked into the wash layer (a per-frame full-screen grain
    // pass costs too much in software rendering; cards carry their own grain)
    w.globalAlpha = 0.85;
    w.fillStyle = S.paperPattern;
    w.fillRect(0, 0, FIELD.width, FIELD.height);
    w.globalAlpha = 1;
    // pigment pooling: darker ink rims where washes dried
    for (let i = 0; i < 26; i += 1) {
      const x = rnd() * FIELD.width; const y = rnd() * 560; const r = 30 + rnd() * 90;
      w.strokeStyle = `rgba(8,10,26,${0.05 + rnd() * 0.05})`;
      w.lineWidth = 2 + rnd() * 4;
      w.beginPath(); w.ellipse(x, y, r, r * 0.55, rnd() * 0.6 - 0.3, rnd() * 3, rnd() * 3 + 2.4); w.stroke();
    }
  }

  // A hand-inked edge: the rounded-rect path with deterministic jitter, stroked
  // twice (a firm pass and a faint offset pass) so panels look penned, not ruled.
  // Jitter is seeded by the rect itself, so it never shimmers between frames.
  const inkCache = new Map();
  function inkStroke(x, y, w, h, r, color, width = 2.2) {
    // Cached offscreen per rect: stroking ~60 jittered segments twice per
    // panel per frame is pure waste when the rect only translates.
    const key = [Math.round(x), Math.round(y), Math.round(w), Math.round(h), r, color, width].join('|');
    let entry = inkCache.get(key);
    if (!entry) {
      const pad = 6;
      const c = document.createElement('canvas');
      c.width = Math.ceil(w) + pad * 2;
      c.height = Math.ceil(h) + pad * 2;
      const g = c.getContext('2d');
      let seed = (Math.round(x * 7 + y * 13 + w * 3 + h) & 0x7fffffff) || 1;
      const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff - 0.5; };
      const pts = [];
      const seg = (x0, y0, x1, y1, n) => {
        for (let i = 0; i < n; i += 1) {
          const t = i / n;
          pts.push([x0 + (x1 - x0) * t + rnd() * 2.2, y0 + (y1 - y0) * t + rnd() * 2.2]);
        }
      };
      const arc = (ccx, ccy, a0) => {
        for (let i = 0; i <= 4; i += 1) {
          const a = a0 + (i / 4) * (Math.PI / 2);
          pts.push([ccx + Math.cos(a) * r + rnd() * 1.8, ccy + Math.sin(a) * r + rnd() * 1.8]);
        }
      };
      seg(pad + r, pad, pad + w - r, pad, Math.max(3, w / 90));
      arc(pad + w - r, pad + r, -Math.PI / 2);
      seg(pad + w, pad + r, pad + w, pad + h - r, Math.max(3, h / 90));
      arc(pad + w - r, pad + h - r, 0);
      seg(pad + w - r, pad + h, pad + r, pad + h, Math.max(3, w / 90));
      arc(pad + r, pad + h - r, Math.PI / 2);
      seg(pad, pad + h - r, pad, pad + r, Math.max(3, h / 90));
      arc(pad + r, pad + r, Math.PI);
      for (const [alpha, lw, off] of [[0.85, width, 0], [0.3, width * 0.7, 1.4]]) {
        g.save();
        g.globalAlpha = alpha;
        g.strokeStyle = color;
        g.lineWidth = lw;
        g.lineJoin = 'round';
        g.beginPath();
        pts.forEach(([px, py], i) => {
          if (i === 0) g.moveTo(px + off, py + off); else g.lineTo(px + off, py + off);
        });
        g.closePath();
        g.stroke();
        g.restore();
      }
      entry = { canvas: c, pad };
      if (inkCache.size > 64) inkCache.clear();
      inkCache.set(key, entry);
    }
    ctx.drawImage(entry.canvas, x - entry.pad, y - entry.pad);
  }

  // The stall's display lettering, built from the offline serif stack: wide
  // letterspacing, a thick dark outline, a gold gradient fill, a top highlight
  // and a soft drop shadow — a painted sign, not a web font. x is the centre
  // unless align is 'left'. Returns the drawn width.
  const displayCache = new Map();
  function displayText(str, x, y, size, opts = {}) {
    const { align = 'center', spacing = size * 0.14, top = '#ffe9b0', bottom = '#f59e0b', outline = 'rgba(43,20,4,0.92)' } = opts;
    const key = [str, size, spacing.toFixed(2), top, bottom, outline].join('|');
    let entry = displayCache.get(key);
    if (!entry) {
      // Rendered once to an offscreen canvas: per-char outline+gradient+
      // highlight strokes every frame are the priciest text on the screen.
      const meas = document.createElement('canvas').getContext('2d');
      meas.font = `700 ${size}px ${FONT}`;
      const chars = [...str];
      const widths = chars.map((ch) => meas.measureText(ch).width);
      const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
      const pad = Math.ceil(size * 0.32);
      const c = document.createElement('canvas');
      c.width = Math.ceil(total) + pad * 2;
      c.height = Math.ceil(size * 1.9);
      const g = c.getContext('2d');
      g.font = `700 ${size}px ${FONT}`;
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      g.lineJoin = 'round';
      const cy = c.height / 2;
      const grad = g.createLinearGradient(0, cy - size * 0.55, 0, cy + size * 0.55);
      grad.addColorStop(0, top);
      grad.addColorStop(0.55, bottom);
      grad.addColorStop(1, '#b45309');
      let cx = pad;
      chars.forEach((ch, i) => {
        g.fillStyle = 'rgba(6,4,14,0.55)';
        g.fillText(ch, cx + size * 0.045, cy + size * 0.07);
        g.strokeStyle = outline;
        g.lineWidth = Math.max(3, size * 0.17);
        g.strokeText(ch, cx, cy);
        g.fillStyle = grad;
        g.fillText(ch, cx, cy);
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.fillText(ch, cx, cy - size * 0.035);
        cx += widths[i] + spacing;
      });
      entry = { canvas: c, total, pad };
      if (displayCache.size > 24) displayCache.clear();
      displayCache.set(key, entry);
    }
    const startX = align === 'left' ? x : align === 'right' ? x - entry.total : x - entry.total / 2;
    ctx.drawImage(entry.canvas, startX - entry.pad, y - entry.canvas.height / 2);
    return entry.total;
  }
  // A stitched ribbon plate behind display lettering (folded ends, dashed seam).
  function ribbon(cx, cy, w, h, fill = 'rgba(58,36,16,0.94)', edge = '#ffb347') {
    ctx.save();
    ctx.fillStyle = 'rgba(30,16,6,0.9)';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * (w / 2 - 4), cy - h / 2 + 7);
      ctx.lineTo(cx + dir * (w / 2 + 30), cy - h / 2 + 14);
      ctx.lineTo(cx + dir * (w / 2 + 19), cy);
      ctx.lineTo(cx + dir * (w / 2 + 30), cy + h / 2 - 5);
      ctx.lineTo(cx + dir * (w / 2 - 4), cy + h / 2 - 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    rr(ctx, cx - w / 2 + 3, cy - h / 2 + 6, w, h, 13); ctx.fill();
    ctx.fillStyle = fill;
    rr(ctx, cx - w / 2, cy - h / 2, w, h, 13); ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 2.4;
    rr(ctx, cx - w / 2, cy - h / 2, w, h, 13); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,217,160,0.5)'; ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    rr(ctx, cx - w / 2 + 6, cy - h / 2 + 6, w - 12, h - 12, 9); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  return { makeTextures, inkStroke, displayText, ribbon };
}
