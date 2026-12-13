// Juice layer: tiered particle bursts, shockwave rings, popping float text,
// arcing flyers (a hand card clone into the wok, the cooked dish to a guest,
// coins streaming to the HUD counter), mood badges and ribbon banners.
// Pure presentation — nothing here touches game rules, and flyers never block
// input: the logic has already happened, the clone is just catching up.
// Bursts are composed of shaped particles (coins that spin, hearts, stars,
// confetti, steam puffs, spark streaks, soup droplets) instead of plain
// circles, and every effect decays back to rest. Calm FX (prefers-reduced-
// motion or the FX toggle) suppresses bursts and flyers in the shell; floats
// and banners always stay because they carry the score accounting.

import { FONT, FONT_UI } from './config.js';

const TAU = Math.PI * 2;

function easeOutBack(t) {
  const c = 1.70158;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t);

export function createFx() {
  const particles = []; // {x,y,vx,vy,t,life,kind,color,size,rot,vr}
  const rings = []; // {x,y,t,life,color,maxR,width}
  const floats = []; // {x,y,text,color,t,size}
  const flyers = []; // {kind,sx,sy,cx,cy,tx,ty,t,dur,delay,view,w,h,icon,spin,onLand,frozen,trail}
  const badges = []; // {x,y,kind,t,frozen} mood face pops (happy / angry)
  let banner = null; // {text,sub,kind,t,dur} one ribbon at a time; a new one replaces

  function push(kind, x, y, color, spread, speed, life, size, up = 0) {
    if (particles.length > 700) return;
    const a = Math.random() * TAU;
    const v = speed * (0.35 + Math.random() * 0.85);
    particles.push({
      x: x + (Math.random() - 0.5) * spread,
      y: y + (Math.random() - 0.5) * spread * 0.6,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - up,
      t: 0, life: life * (0.7 + Math.random() * 0.6),
      kind, color, size: size * (0.7 + Math.random() * 0.7),
      rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 9,
    });
  }

  // Named bursts, tiered by event weight (small tick / medium serve / large win).
  function burst(kind, x, y, color) {
    if (kind === 'steam') {
      for (let i = 0; i < 16; i += 1) push('steam', x, y, color || '#e8eefc', 90, 26, 1.1, 9, 95);
    } else if (kind === 'coins') {
      for (let i = 0; i < 14; i += 1) push('coin', x, y, '#facc15', 60, 150, 0.95, 8, 150);
      for (let i = 0; i < 6; i += 1) push('spark', x, y, '#fde68a', 40, 210, 0.45, 3);
    } else if (kind === 'hearts') {
      for (let i = 0; i < 9; i += 1) push('heart', x, y, '#fb7185', 90, 55, 1.15, 8, 105);
    } else if (kind === 'stars') {
      for (let i = 0; i < 12; i += 1) push('star', x, y, color || '#fde68a', 70, 170, 0.8, 8, 70);
    } else if (kind === 'confetti') {
      const cols = ['#f87171', '#facc15', '#4ade80', '#38bdf8', '#f472b6', '#ffb347'];
      for (let i = 0; i < 46; i += 1) {
        push('confetti', x + (Math.random() - 0.5) * 620, y - 40, cols[i % cols.length], 10, 60, 1.9, 6, 130);
      }
    } else if (kind === 'puff') {
      for (let i = 0; i < 10; i += 1) push('steam', x, y, color || '#fca5a5', 70, 60, 0.8, 10, 30);
    } else if (kind === 'splash') { // a card lands in the soup: droplets arc up and fall back
      for (let i = 0; i < 16; i += 1) push('drop', x, y, color || '#ffb347', 70, 120, 0.62, 4.2, 230);
      for (let i = 0; i < 7; i += 1) push('steam', x, y - 6, '#ffe9c4', 60, 22, 0.9, 8, 110);
      for (let i = 0; i < 6; i += 1) push('spark', x, y, '#fde68a', 30, 170, 0.4, 3);
    } else { // spark: the small tier (card into wok, UI tick)
      for (let i = 0; i < 10; i += 1) push('spark', x, y, color || '#ffd9a0', 24, 190, 0.5, 3);
    }
  }

  function ring(x, y, color, maxR = 130) {
    rings.push({ x, y, t: 0, life: 0.55, color: color || '#fde68a', maxR });
  }

  function float(x, y, text, color, size = 21) {
    floats.push({ x, y, text, color: color || '#ffd9a0', t: 0, size });
  }

  // An arcing flyer along a quadratic bezier. spec: {kind:'card'|'dish'|'coin',
  // sx,sy,tx,ty, lift (arc height), dur, delay, view/w/h (card clone), icon
  // (dish), spin, frozen + t (screenshot staging), onLand}. Rapid clicks just
  // stack more flyers; each lands independently.
  function fly(spec) {
    if (flyers.length > 28) flyers.shift();
    const lift = spec.lift ?? 190;
    flyers.push({
      kind: spec.kind || 'card',
      sx: spec.sx, sy: spec.sy, tx: spec.tx, ty: spec.ty,
      cx: (spec.sx + spec.tx) / 2 + (spec.bend || 0),
      cy: Math.min(spec.sy, spec.ty) - lift,
      t: spec.t || 0, dur: spec.dur || 0.48, delay: spec.delay || 0,
      view: spec.view || null, w: spec.w || 120, h: spec.h || 150,
      icon: spec.icon || null, spin: spec.spin ?? (spec.tx < spec.sx ? -1 : 1),
      frozen: !!spec.frozen, onLand: spec.onLand || null, landed: false,
    });
  }

  function badge(x, y, kind, frozen = false) {
    badges.push({ x, y, kind, t: frozen ? 0.34 : 0, frozen });
  }

  function showBanner(text, sub, kind = 'good') {
    banner = { text, sub: sub || '', kind, t: 0, dur: 1.7 };
  }

  function drawStar(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawHeart(ctx, r) {
    ctx.beginPath();
    ctx.moveTo(0, r * 1.05);
    ctx.bezierCurveTo(-r * 1.35, r * 0.15, -r * 1.05, -r, -r * 0.45, -r);
    ctx.bezierCurveTo(-r * 0.15, -r, 0, -r * 0.7, 0, -r * 0.5);
    ctx.bezierCurveTo(0, -r * 0.7, r * 0.15, -r, r * 0.45, -r);
    ctx.bezierCurveTo(r * 1.05, -r, r * 1.35, r * 0.15, 0, r * 1.05);
    ctx.fill();
  }

  // The served dish as a physical bowl: lacquered bowl, soup surface with the
  // recipe's lead ingredient bobbing in it, steam curls trailing behind.
  function drawBowl(ctx, icon, painters, scale, wobble) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.rotate(wobble);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 30, 42, 9, 0, 0, TAU); ctx.fill();
    const bowlGrad = ctx.createLinearGradient(0, -6, 0, 30);
    bowlGrad.addColorStop(0, '#b91c1c');
    bowlGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = bowlGrad;
    ctx.beginPath();
    ctx.moveTo(-46, -4);
    ctx.quadraticCurveTo(-40, 28, -14, 30);
    ctx.lineTo(14, 30);
    ctx.quadraticCurveTo(40, 28, 46, -4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-46, -7, 92, 5);
    ctx.fillStyle = '#d97a33';
    ctx.beginPath(); ctx.ellipse(0, -6, 44, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,224,170,0.5)';
    ctx.beginPath(); ctx.ellipse(-14, -9, 18, 4.5, -0.15, 0, TAU); ctx.fill();
    if (icon && painters && painters.icon) painters.icon(icon, 0, -14, 40);
    // chopsticks resting across the rim
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(8, -16); ctx.lineTo(52, -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -11); ctx.lineTo(56, -26); ctx.stroke();
    ctx.restore();
  }

  function drawFlyers(ctx, dt, painters) {
    for (let i = flyers.length - 1; i >= 0; i -= 1) {
      const f = flyers[i];
      if (!f.frozen) {
        if (f.delay > 0) { f.delay -= dt; continue; }
        f.t += dt / f.dur;
      }
      const p = clamp01(f.t);
      if (p >= 1 && !f.frozen) {
        flyers.splice(i, 1);
        if (!f.landed) { f.landed = true; if (f.onLand) f.onLand(); }
        continue;
      }
      const e = f.kind === 'coin' ? p * p * (3 - 2 * p) : easeInOut(p);
      const u = 1 - e;
      const x = u * u * f.sx + 2 * u * e * f.cx + e * e * f.tx;
      const y = u * u * f.sy + 2 * u * e * f.cy + e * e * f.ty;
      // trail: sparks for cards, steam for the dish, glints for coins
      if (!f.frozen && p > 0.04 && p < 0.97) {
        if (f.kind === 'dish') push('steam', x, y + 8, '#ffe9c4', 26, 14, 0.7, 7, 60);
        else if (f.kind === 'coin') push('spark', x, y, '#fde68a', 6, 40, 0.32, 2.4);
        else push('spark', x, y + f.h * 0.2, '#ffd9a0', 30, 60, 0.38, 2.6);
      }
      ctx.save();
      ctx.translate(x, y);
      if (f.kind === 'card') {
        // anticipation swell, then shrink into the wok with a lazy spin
        const swell = 1 + 0.14 * Math.sin(Math.min(1, p * 2.2) * Math.PI);
        const scale = swell * (1 - 0.62 * e);
        ctx.rotate(f.spin * Math.sin(e * Math.PI) * 0.34 + f.spin * e * 0.22);
        ctx.scale(scale, scale);
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath(); ctx.ellipse(4, f.h / 2 + 10, f.w * 0.42, 9, 0, 0, TAU); ctx.fill();
        if (painters && painters.card && f.view) painters.card(f.view, f.w, f.h);
      } else if (f.kind === 'dish') {
        const scale = 0.58 + 0.38 * Math.sin(Math.min(1, p * 1.15) * Math.PI) + 0.16 * e;
        drawBowl(ctx, f.icon, painters, scale, Math.sin(p * 9) * 0.07);
      } else { // coin streaming to the counter, spinning as it goes
        const spin = Math.abs(Math.cos(p * 14 + f.sx));
        ctx.scale(Math.max(0.16, spin), 1);
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, 6.6, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#a16207';
        ctx.font = `700 10px ${FONT_UI}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, 0.5);
      }
      ctx.restore();
    }
  }

  function drawBadges(ctx, dt) {
    for (let i = badges.length - 1; i >= 0; i -= 1) {
      const b = badges[i];
      if (!b.frozen) b.t += dt;
      if (b.t > 1.35 && !b.frozen) { badges.splice(i, 1); continue; }
      const pop = easeOutBack(clamp01(b.t / 0.3));
      const rise = 26 * (1 - Math.exp(-b.t * 2.2));
      const alpha = b.t < 0.95 ? 1 : Math.max(0, 1 - (b.t - 0.95) / 0.4);
      ctx.save();
      ctx.translate(b.x, b.y - rise);
      ctx.scale(Math.max(0.01, pop), Math.max(0.01, pop));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.arc(2, 4, 27, 0, TAU); ctx.fill();
      ctx.fillStyle = b.kind === 'happy' ? '#fff6e0' : '#fee2e2';
      ctx.beginPath(); ctx.arc(0, 0, 27, 0, TAU); ctx.fill();
      ctx.strokeStyle = b.kind === 'happy' ? '#f59e0b' : '#dc2626'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 27, 0, TAU); ctx.stroke();
      if (b.kind === 'happy') {
        ctx.fillStyle = '#e11d48';
        ctx.save(); ctx.translate(-10, -6); drawHeart(ctx, 6.5); ctx.restore();
        ctx.save(); ctx.translate(10, -6); drawHeart(ctx, 6.5); ctx.restore();
        ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 2, 12, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
        ctx.fillStyle = 'rgba(224,90,90,0.55)';
        ctx.beginPath(); ctx.arc(-16, 7, 5.5, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(16, 7, 5.5, 0, TAU); ctx.fill();
      } else {
        ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-16, -13); ctx.lineTo(-4, -6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(16, -13); ctx.lineTo(4, -6); ctx.stroke();
        ctx.fillStyle = '#26202e';
        ctx.beginPath(); ctx.arc(-9, -1, 3.2, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(9, -1, 3.2, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.arc(0, 17, 10, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(ctx, dt) {
    if (!banner) return;
    banner.t += dt;
    if (banner.t > banner.dur) { banner = null; return; }
    const p = banner.t / banner.dur;
    const pop = easeOutBack(clamp01(banner.t / 0.32));
    const alpha = p < 0.78 ? 1 : Math.max(0, 1 - (p - 0.78) / 0.22);
    const lift = p > 0.78 ? (p - 0.78) * 90 : 0;
    const good = banner.kind !== 'bad';
    ctx.save();
    ctx.translate(640, 124 - lift);
    ctx.scale(Math.max(0.01, pop), Math.max(0.01, pop));
    ctx.globalAlpha = alpha;
    ctx.font = `700 30px ${FONT}`;
    const tw = ctx.measureText(banner.text).width;
    const w = Math.max(430, tw + 150);
    const h = banner.sub ? 58 : 46;
    // folded ribbon ends
    ctx.fillStyle = good ? '#7c2d12' : '#450a0a';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * (w / 2 - 6), -h / 2 + 8);
      ctx.lineTo(dir * (w / 2 + 34), -h / 2 + 16);
      ctx.lineTo(dir * (w / 2 + 22), 0);
      ctx.lineTo(dir * (w / 2 + 34), h / 2 - 6);
      ctx.lineTo(dir * (w / 2 - 6), h / 2 - 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.roundRect(-w / 2 + 3, -h / 2 + 6, w, h, 14); ctx.fill();
    const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    if (good) { grad.addColorStop(0, '#b45309'); grad.addColorStop(1, '#92400e'); }
    else { grad.addColorStop(0, '#991b1b'); grad.addColorStop(1, '#7f1d1d'); }
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 14); ctx.fill();
    ctx.strokeStyle = good ? '#facc15' : '#fca5a5'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 14); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,247,237,0.55)'; ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.roundRect(-w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 10); ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 30px ${FONT}`;
    ctx.lineWidth = 6; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(40,18,4,0.85)';
    const ty = banner.sub ? -11 : 1;
    ctx.strokeText(banner.text, 0, ty);
    ctx.fillStyle = good ? '#fde68a' : '#fecdd3';
    ctx.fillText(banner.text, 0, ty);
    if (banner.sub) {
      ctx.font = `700 15.5px ${FONT_UI}`;
      ctx.fillStyle = '#fff7ed';
      ctx.fillText(banner.sub, 0, 17);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function draw(ctx, dt, painters) {
    for (let i = rings.length - 1; i >= 0; i -= 1) {
      const r = rings[i];
      r.t += dt;
      const p = r.t / r.life;
      if (p >= 1) { rings.splice(i, 1); continue; }
      const eased = 1 - (1 - p) * (1 - p);
      ctx.globalAlpha = (1 - p) * 0.75;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 5 * (1 - p) + 1;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, 18 + eased * r.maxR, (18 + eased * r.maxR) * 0.42, 0, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.t += dt;
      if (p.t >= p.life) { particles.splice(i, 1); continue; }
      const drag = p.kind === 'steam' || p.kind === 'heart' ? 0.92 : 0.985;
      p.vx *= drag;
      p.vy = p.vy * drag + (p.kind === 'steam' || p.kind === 'heart' ? -38 : p.kind === 'confetti' ? 150 : 330) * dt;
      if (p.kind === 'confetti') p.vx += Math.sin(p.t * 9 + p.rot) * 60 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const a = Math.max(0, 1 - p.t / p.life);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      if (p.kind === 'steam') {
        ctx.globalAlpha = a * 0.34;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (1 + p.t * 1.5), 0, TAU);
        ctx.fill();
      } else if (p.kind === 'drop') {
        ctx.globalAlpha = Math.min(1, a * 1.7);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.beginPath(); ctx.ellipse(0, 0, p.size * 1.5, p.size * 0.8, 0, 0, TAU); ctx.fill();
      } else if (p.kind === 'coin') {
        const spin = Math.abs(Math.cos(p.t * 11 + p.rot));
        ctx.globalAlpha = Math.min(1, a * 1.6);
        ctx.scale(Math.max(0.14, spin), 1);
        ctx.beginPath(); ctx.arc(0, 0, p.size, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, p.size * 0.68, 0, TAU); ctx.stroke();
      } else if (p.kind === 'heart') {
        ctx.globalAlpha = Math.min(1, a * 1.5);
        ctx.rotate(Math.sin(p.t * 5 + p.rot) * 0.3);
        drawHeart(ctx, p.size);
      } else if (p.kind === 'star') {
        ctx.globalAlpha = Math.min(1, a * 1.6);
        ctx.rotate(p.rot);
        drawStar(ctx, p.size);
      } else if (p.kind === 'confetti') {
        ctx.globalAlpha = Math.min(1, a * 1.8);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.abs(Math.cos(p.t * 7 + p.rot)) * 0.8 + 0.2);
        ctx.fillRect(-p.size * 0.7, -p.size * 0.45, p.size * 1.4, p.size * 0.9);
      } else { // spark streak, aligned to velocity
        ctx.globalAlpha = a;
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.fillRect(-p.size * 2.4, -p.size * 0.42, p.size * 4.8, p.size * 0.84);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    drawFlyers(ctx, dt, painters);
    drawBadges(ctx, dt);
    for (let i = floats.length - 1; i >= 0; i -= 1) {
      const f = floats[i];
      f.t += dt;
      if (f.t > 1.7) { floats.splice(i, 1); continue; }
      const pop = easeOutBack(Math.min(1, f.t / 0.28));
      const rise = 46 * (1 - Math.exp(-f.t * 2.4));
      ctx.save();
      ctx.translate(f.x, f.y - rise);
      ctx.scale(pop, pop);
      ctx.globalAlpha = f.t < 1.15 ? 1 : Math.max(0, 1 - (f.t - 1.15) / 0.55);
      ctx.font = `700 ${f.size}px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(10,8,20,0.88)';
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    drawBanner(ctx, dt);
  }

  return {
    burst, ring, float, fly, badge, showBanner, draw,
    clear() {
      particles.length = 0; rings.length = 0; floats.length = 0;
      flyers.length = 0; badges.length = 0; banner = null;
    },
    get active() { return particles.length + rings.length + floats.length + flyers.length + badges.length; },
  };
}
