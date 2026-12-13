// The battle screen: mechanism banner, combo banner, player panel, the big
// guest queue with per-guest payout accounting, wok with orbiting pot slots,
// the Taste x Heat forecast panel, deck/discard piles and the fanned hand.

import { FIELD, FONT, FONT_UI, PALETTE } from './config.js';
import { COUNTS, INGREDIENTS, RECIPES, TOOLS } from './data.js';
import { rr } from './paint.js';
import {
  bossRuleText, cardView, dishMatchesIntent, dishPreview, estimateServeCoins, potSlots,
} from './world.js';

const C = PALETTE;

export function createBattle(R) {
  const {
    ctx, text, box, drawIcon, rise, isHover, inkStroke, displayText,
    drawBackdrop, drawWok, drawGuest, drawPlayerChef, drawCard, drawButton, drawCountStrip,
  } = R;
  const S = R.state;
  const moodFx = R.moodFx;

  function drawBattle(G, ui, now) {
    const B = G.battle;
    const run = G.run;
    drawBackdrop(now, ui.reduceFlicker);
    // awning only (no signboard here): the mechanism banner below carries title + rule
    ctx.fillStyle = C.woodDark;
    ctx.fillRect(230, 148, 14, 280);
    ctx.fillRect(1036, 148, 14, 280);
    const awningCols = ['#b3543f', '#e8dcc0'];
    for (let i = 0; i < 12; i += 1) {
      const x0 = 200 + i * 74;
      ctx.fillStyle = awningCols[i % 2];
      ctx.beginPath();
      ctx.moveTo(x0, 152); ctx.lineTo(x0 + 74, 152); ctx.lineTo(x0 + 60, 112); ctx.lineTo(x0 + 14, 112); ctx.closePath(); ctx.fill();
      const stripeShade = ctx.createLinearGradient(x0, 112, x0 + 74, 152);
      stripeShade.addColorStop(0, 'rgba(255,240,210,0.20)');
      stripeShade.addColorStop(0.55, 'rgba(255,240,210,0)');
      stripeShade.addColorStop(1, 'rgba(40,14,20,0.30)');
      ctx.fillStyle = stripeShade;
      ctx.beginPath();
      ctx.moveTo(x0, 152); ctx.lineTo(x0 + 74, 152); ctx.lineTo(x0 + 60, 112); ctx.lineTo(x0 + 14, 112); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(60,26,16,0.45)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x0, 152); ctx.lineTo(x0 + 14, 112); ctx.stroke();
    }
    ctx.fillStyle = '#8c3b2a';
    ctx.fillRect(194, 146, 892, 9);
    for (let i = 0; i < 24; i += 1) { // scalloped cloth edge, matching the stall
      ctx.fillStyle = awningCols[Math.floor(i / 2) % 2];
      ctx.beginPath(); ctx.ellipse(212 + i * 37, 154, 18.5, 9, 0, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = 'rgba(60,26,16,0.4)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(212 + i * 37, 154, 18.5, 9, 0, 0.15, Math.PI - 0.15); ctx.stroke();
    }
    // ---- top mechanism banner: title + the one-sentence rule (boss rule takes the slot)
    ctx.fillStyle = 'rgba(58,36,16,0.94)';
    rr(ctx, 14, 62, 1252, 38, 12); ctx.fill();
    ctx.strokeStyle = C.lantern; ctx.lineWidth = 2;
    rr(ctx, 14, 62, 1252, 38, 12); ctx.stroke();
    inkStroke(14, 62, 1252, 38, 12, 'rgba(255,179,71,0.6)', 1.8);
    displayText('NIGHT MARKET STALL', 30, 82, 19, { align: 'left', spacing: 2.2 });
    if (B.isBoss) {
      let extra = '';
      if (B.bossKind === 'critic') extra = `  |  Turns left: ${B.turnsLeft}  |  Counted: ${B.servedCount}/${B.quota}`;
      if (B.bossKind === 'rival') extra = `  |  Signature beaten: ${B.rivalBeaten ? 'YES' : 'not yet'}  |  Served: ${B.servedCount}/${B.quota}`;
      text(bossRuleText(B) + extra, 806, 81, 14.5, '#fecdd3', 'center', FONT_UI, true, 'middle');
    } else {
      text('COOK TO ORDER — match each craving before patience runs out', 688, 81, 18, '#fff7ed', 'center', FONT_UI, true, 'middle');
      text('Taste x Heat = PTS', 1248, 81, 15.5, C.teal, 'right', FONT_UI, true, 'middle');
    }
    // dish state shared by guest payouts + forecast panel (cooked dish or live pot preview)
    const preview = !B.cookedDish && B.pot.length ? dishPreview(G) : null;
    const dishNow = B.cookedDish || (preview
      ? { recipeId: preview.recipeId, name: preview.recipeName, taste: preview.taste, heat: preview.heat, score: preview.score, tags: preview.tags, vegetarian: preview.vegetarian, isMess: !preview.isRecipe }
      : null);
    const matchIdx = dishNow ? B.guests.findIndex((g) => dishMatchesIntent(dishNow, g)) : -1;
    // ---- combo / climax banner between mechanism strip and guests
    if (B.cookedDish && matchIdx >= 0 && !B.cookedDish.isMess) {
      const pulse = ui.reduceFlicker ? 1 : 1 + 0.03 * Math.sin(now / 200);
      ctx.save();
      ctx.translate(FIELD.width / 2, 124);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = 'rgba(120,53,15,0.96)';
      rr(ctx, -430, -25, 860, 50, 25); ctx.fill();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5;
      rr(ctx, -430, -25, 860, 50, 25); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,247,237,0.5)'; ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 5]);
      rr(ctx, -422, -18, 844, 36, 18); ctx.stroke();
      ctx.setLineDash([]);
      const d = B.cookedDish;
      const coinsEst = estimateServeCoins(G, d, B.guests[matchIdx]).coins;
      drawIcon('star', -392, 0, 34);
      drawIcon('star', 392, 0, 34);
      text(`PERFECT MATCH!  ${d.score} PTS`, -84, 0, 33, '#fde68a', 'center', FONT_UI, true, 'middle');
      text(`serve ~${coinsEst} coins`, 240, 0, 20, '#fff7ed', 'center', FONT_UI, true, 'middle');
      ctx.restore();
    } else if (B.cookedDish) {
      ctx.fillStyle = 'rgba(60,12,28,0.92)';
      rr(ctx, 290, 104, 700, 40, 20); ctx.fill();
      ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2.5; rr(ctx, 290, 104, 700, 40, 20); ctx.stroke();
      text(B.cookedDish.isMess
        ? `BIG MESS ${B.cookedDish.score} PTS — serve it, leftovers become Broth Base`
        : 'No guest wants this dish — serve anyway or End Turn', FIELD.width / 2, 124, 16, '#fecdd3', 'center', FONT_UI, true, 'middle');
    } else if (preview && matchIdx >= 0) {
      ctx.fillStyle = 'rgba(20,60,40,0.94)';
      rr(ctx, 300, 104, 680, 40, 20); ctx.fill();
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5;
      rr(ctx, 300, 104, 680, 40, 20); ctx.stroke();
      text(`COOK IT! ${preview.score} PTS matches ${B.guests[matchIdx].name} — press COOK!`, FIELD.width / 2, 124, 17, '#bbf7d0', 'center', FONT_UI, true, 'middle');
    }
    // ---- player panel (left, small): chef, rep, heat, quota, relics
    ctx.fillStyle = 'rgba(12,16,34,0.86)';
    rr(ctx, 14, 150, 186, 264, 14); ctx.fill();
    ctx.strokeStyle = C.panelEdge; ctx.lineWidth = 2;
    rr(ctx, 14, 150, 186, 264, 14); ctx.stroke();
    drawPlayerChef(107, 156, now, ui.reduceFlicker, !!B.cookedDish, 0.56);
    // heat orbs
    const orbN = Math.max(B.maxEnergy, Math.min(6, B.energy));
    for (let i = 0; i < orbN; i += 1) {
      const ex = 107 - (orbN - 1) * 17 + i * 34; const ey = 298;
      ctx.fillStyle = i < B.energy ? '#ff8a3c' : '#3a3f52';
      ctx.beginPath(); ctx.arc(ex, ey, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = i < B.energy ? '#ffd9a0' : '#55608c'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(ex, ey, 14, 0, Math.PI * 2); ctx.stroke();
      text('H', ex, ey, 14, i < B.energy ? '#7c2d12' : '#8a90a8', 'center', FONT_UI, true, 'middle');
    }
    text(`HEAT ${B.energy}/${B.maxEnergy}`, 107, 318, 13.5, '#ffb347', 'center', FONT_UI, true, 'middle');
    text(B.isBoss ? `Served ${B.servedCount}/${B.quota}` : `GOAL: serve ${B.quota} · done ${B.servedCount}`,
      107, 338, 13.5, '#f2ead8', 'center', FONT_UI, true, 'middle');
    // quota pips: filled bowls for served, hollow for remaining
    for (let qi = 0; qi < Math.min(8, B.quota); qi += 1) {
      const qx = 107 - (Math.min(8, B.quota) - 1) * 11 + qi * 22;
      ctx.fillStyle = qi < B.servedCount ? '#4ade80' : 'rgba(85,96,140,0.45)';
      ctx.beginPath(); ctx.arc(qx, 353, 8, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = qi < B.servedCount ? '#bbf7d0' : '#7c86ad'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(qx, 353, 8, 0, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(qx - 8, 353); ctx.lineTo(qx + 8, 353); ctx.stroke();
    }
    text(`Relics ${run.tools.length}/${COUNTS.tools}`, 107, 372, 13, C.teal, 'center', FONT_UI, true, 'middle');
    // relic icons in a row (each relic has its own glyph now)
    run.tools.slice(0, 5).forEach((tid, ri) => {
      const tool = TOOLS.find((x) => x.id === tid);
      const rx = 107 - (Math.min(5, run.tools.length) - 1) * 17 + ri * 34;
      ctx.fillStyle = 'rgba(35,42,71,0.9)';
      ctx.beginPath(); ctx.arc(rx, 394, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(45,212,191,0.55)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(rx, 394, 15, 0, Math.PI * 2); ctx.stroke();
      drawIcon(tool && tool.icon ? tool.icon : 'lantern', rx, 394, 26);
    });
    if (run.tools.length > 5) text(`+${run.tools.length - 5} more`, 107, 410, 10.5, C.muted, 'center', FONT_UI, false, 'middle');
    // ---- Lantern Streak: the combo as a physical chain of five lanterns.
    // Matched serves light one (+10% matched coins each, +20% with the Grand
    // Lantern Chain relic); a mismatch or a storm-off snuffs the whole chain.
    {
      const streak = Math.min(5, run.streak || 0);
      const per = run.tools.includes('grand-lantern-chain') ? 20 : 10;
      ctx.fillStyle = streak ? 'rgba(69,26,3,0.92)' : 'rgba(12,16,34,0.86)';
      rr(ctx, 14, 424, 186, 116, 14); ctx.fill();
      ctx.strokeStyle = streak ? '#facc15' : C.panelEdge; ctx.lineWidth = streak ? 2.5 : 2;
      rr(ctx, 14, 424, 186, 116, 14); ctx.stroke();
      text('LANTERN STREAK', 107, 444, 14.5, streak ? '#fde68a' : C.muted, 'center', FONT_UI, true, 'middle');
      ctx.strokeStyle = 'rgba(217,164,65,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(30, 462); ctx.quadraticCurveTo(107, 474, 184, 462); ctx.stroke();
      for (let i = 0; i < 5; i += 1) {
        const lx = 42 + i * 32.5; const ly = 484 + Math.sin((i / 4) * Math.PI) * 5;
        const lit = i < streak;
        const glow = lit && !ui.reduceFlicker ? 0.75 + 0.25 * Math.sin(now / 260 + i * 1.3) : 1;
        if (lit) {
          const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 26);
          halo.addColorStop(0, `rgba(250,204,21,${0.5 * glow})`);
          halo.addColorStop(1, 'rgba(250,204,21,0)');
          ctx.fillStyle = halo;
          ctx.beginPath(); ctx.arc(lx, ly, 26, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = lit ? (i % 2 ? '#f59e0b' : '#ef4444') : '#2a3050';
        ctx.beginPath(); ctx.ellipse(lx, ly, 12, 15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = lit ? '#fde68a' : '#55608c'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(lx, ly, 12, 15, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = lit ? '#fff7d6' : '#454e73';
        ctx.beginPath(); ctx.ellipse(lx, ly, 5.5, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(lx, ly + 15); ctx.lineTo(lx, ly + 23); ctx.stroke();
      }
      text(streak ? `${streak}/5 lit · matched coins +${streak * per}%` : 'Match serves to light the chain',
        107, 526, 12.5, streak ? '#fde68a' : C.muted, 'center', FONT_UI, true, 'middle');
    }
    // ---- guests: 2-3 big figures mid-right, accounting pinned to each guest
    const gw = B.isBoss ? 440 : 330;
    const gh = 264;
    const gy = 150;
    const totalW = gw * B.guests.length + (B.guests.length - 1) * 14;
    let gx = B.isBoss ? 723 - gw / 2 : 214;
    B.guests.forEach((g, i) => {
      const isMatch = !!B.cookedDish && i === matchIdx;
      const willMatch = i === matchIdx;
      const enterY = rise(i * 90, 34);
      const gyy = gy + enterY;
      const hov = isHover(`guest:${i}`);
      ctx.fillStyle = willMatch ? 'rgba(120,53,15,0.88)' : hov ? 'rgba(24,32,62,0.88)' : 'rgba(12,16,34,0.80)';
      rr(ctx, gx, gyy, gw, gh, 16); ctx.fill();
      ctx.strokeStyle = willMatch ? 'rgba(250,204,21,0.75)' : hov ? 'rgba(253,230,138,0.9)' : 'rgba(84,96,140,0.65)';
      ctx.lineWidth = hov ? 3 : 2;
      rr(ctx, gx, gyy, gw, gh, 16); ctx.stroke();
      inkStroke(gx, gyy, gw, gh, 16, willMatch ? 'rgba(250,204,21,0.55)' : 'rgba(160,170,220,0.4)', 1.7);
      let payout = null; let payMatch = false;
      if (dishNow && !g.boss) {
        const est = estimateServeCoins(G, dishNow, g);
        payout = est.coins; payMatch = est.match;
      }
      const moodEntry = moodFx.find((m) => m.slot === i && now < m.until);
      drawGuest(g, gx, gyy, gw, gh, now, ui.reduceFlicker, isMatch,
        { payout, match: payMatch, preview: !B.cookedDish, intentLine: !dishNow, mood: moodEntry ? moodEntry.kind : null });
      box(`guest:${i}`, gx, gy, gw, gh + 8, i);
      gx += gw + 14;
    });
    // ---- wok (left of forecast) with pot slots orbiting the soup
    const wokX = 372; const wokY = 494;
    const wokIcons = B.pot.length ? B.pot.map((c) => cardView(c).icon)
      : (B.cookedDish && B.cookedDish.recipeId
        ? (RECIPES.find((r) => r.id === B.cookedDish.recipeId) || { ingredients: [] }).ingredients.map((id) => INGREDIENTS[id].icon)
        : []);
    const squashP = Math.max(0, 1 - (now - S.wokSquashAt) / 300);
    ctx.save();
    if (squashP > 0 && !ui.reduceFlicker) {
      const sq = Math.sin(squashP * Math.PI);
      ctx.translate(wokX, wokY + 40);
      ctx.scale(1 + sq * 0.045, 1 - sq * 0.07);
      ctx.translate(-wokX, -(wokY + 40));
    }
    drawWok(wokX, wokY, now, ui.reduceFlicker, !!B.cookedDish, B.pot.length, wokIcons);
    ctx.restore();
    const slots = potSlots(G);
    for (let i = 0; i < slots; i += 1) {
      const a = (i / Math.max(1, slots)) * Math.PI * 2 - Math.PI / 2;
      const sx = wokX + Math.cos(a) * 120;
      const sy = wokY - 12 + Math.sin(a) * 31;
      const card = B.pot[i];
      ctx.fillStyle = card ? 'rgba(246,234,210,0.97)' : 'rgba(27,33,56,0.55)';
      ctx.beginPath(); ctx.arc(sx, sy, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = card ? '#ffb347' : 'rgba(85,96,140,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, 22, 0, Math.PI * 2); ctx.stroke();
      if (card) {
        const v = cardView(card);
        drawIcon(v.icon, sx, sy, 36);
        box(`pot:${i}`, sx - 24, sy - 24, 48, 48, i);
      }
    }
    text(`WOK ${B.pot.length}/${slots}`, wokX, wokY + 62, 14, '#ffb347', 'center', FONT_UI, true, 'middle');
    // ---- forecast / accounting panel: equation + best payout, one glance
    const px = 528; const py = 428; const pw2 = 462; const ph = 128;
    ctx.fillStyle = 'rgba(12,16,34,0.90)';
    rr(ctx, px, py, pw2, ph, 14); ctx.fill();
    ctx.strokeStyle = B.cookedDish ? C.good : preview ? '#f59e0b' : C.panelEdge; ctx.lineWidth = 2.5;
    rr(ctx, px, py, pw2, ph, 14); ctx.stroke();
    inkStroke(px, py, pw2, ph, 14, 'rgba(255,217,160,0.45)', 1.7);
    const bestServe = dishNow && B.guests.length
      ? B.guests.map((g) => ({ g, est: estimateServeCoins(G, dishNow, g) }))
        .sort((a, b) => (b.est.match - a.est.match) || (b.est.coins - a.est.coins))[0]
      : null;
    if (dishNow) {
      text(dishNow.name, px + pw2 / 2, py + 4, 28, dishNow.isMess ? '#fca5a5' : '#86efac', 'center', FONT, true);
      // the arithmetic as three chips: [TASTE] x [HEAT] = [PTS], countable at a glance
      const chip = (cx2, label, value, fill, ink) => {
        ctx.fillStyle = fill;
        rr(ctx, cx2 - 64, py + 37, 128, 37, 10); ctx.fill();
        text(`${value} ${label}`, cx2, py + 56, 22, ink, 'center', FONT_UI, true, 'middle');
      };
      chip(px + pw2 / 2 - 148, 'TASTE', dishNow.taste, '#134e4a', '#5eead4');
      text('x', px + pw2 / 2 - 74, py + 56, 22, C.muted, 'center', FONT_UI, true, 'middle');
      chip(px + pw2 / 2, 'HEAT', dishNow.heat, '#7c2d12', '#fdba74');
      text('=', px + pw2 / 2 + 74, py + 56, 22, C.muted, 'center', FONT_UI, true, 'middle');
      chip(px + pw2 / 2 + 148, 'PTS', dishNow.score, '#713f12', '#fde68a');
      // dish tags: why it matches (or not) the guests above
      const relTags = ['seafood', 'noodle', 'spicy', 'sweet', 'hearty'];
      const tagTxt = dishNow.isMess ? 'BIG MESS — no recipe'
        : [...(dishNow.tags || [])].filter((t) => relTags.includes(t)).map((t) => t.toUpperCase()).join(' · ')
          + (dishNow.vegetarian ? ' · VEGETARIAN' : '');
      text(tagTxt, px + pw2 / 2, py + 78, 12.5, dishNow.isMess ? '#fca5a5' : '#9ad7c2', 'center', FONT_UI, true, 'middle');
      if (bestServe) {
        text(B.cookedDish
          ? `Best serve: ${bestServe.g.name} -> ~${bestServe.est.coins} coins${bestServe.est.match && !bestServe.g.boss ? ' +1 Rep' : ''}${bestServe.est.match && (run.streak || 0) ? ` (streak +${Math.min(5, run.streak) * (run.tools.includes('grand-lantern-chain') ? 20 : 10)}%)` : ''}`
          : `If cooked now: best payout ~${bestServe.est.coins} coins (${bestServe.g.name})`,
        px + pw2 / 2, py + 97, 16, '#f2ead8', 'center', FONT_UI, true, 'middle');
      }
      // closest-recipe hint: the one missing ingredient, named (decision help)
      let hint = null;
      if (!B.cookedDish && preview && !preview.isRecipe && B.pot.length) {
        const potIds = B.pot.map((c) => c.defId);
        let best = null;
        for (const r of RECIPES) {
          const missing = r.ingredients.filter((id) => !potIds.includes(id));
          const have = r.ingredients.length - missing.length;
          if (have > 0 && (!best || missing.length < best.missing.length)) best = { r, missing };
        }
        if (best && best.missing.length <= 2) {
          hint = `Closest: ${best.r.name} — still needs ${best.missing.map((id) => INGREDIENTS[id].name).join(' + ')}`;
        }
      }
      // explicit ledger row: demand - done = still needed, streak bonus, payout
      const streakN = Math.min(5, run.streak || 0);
      const streakPct = streakN * (run.tools.includes('grand-lantern-chain') ? 20 : 10);
      const ledger = bestServe
        ? `SERVED ${B.servedCount}/${B.quota} · NEED ${Math.max(0, B.quota - B.servedCount)} MORE · STREAK ${streakN}/5 +${streakPct}% · PAYS ~${bestServe.est.coins}${bestServe.est.match && !bestServe.g.boss ? ' · +1 REP' : ''}`
        : null;
      text(hint || ledger || (B.cookedDish
        ? (dishNow.isMess ? 'Click a guest to serve the mess (leftovers become Broth Base).' : 'Click the highlighted guest to serve this dish!')
        : (preview.isRecipe ? 'Press COOK (Space) when the wok looks right.' : 'No recipe yet — COOK makes a Big Mess (+Broth Base).')),
      px + pw2 / 2, py + 118, 13.5, hint || ledger ? '#fde68a' : C.muted, 'center', FONT_UI, !!(hint || ledger), 'middle');
    } else {
      text('The wok is empty', px + pw2 / 2, py + 10, 24, '#f2ead8', 'center', FONT, true);
      text('Taste x Heat = PTS', px + pw2 / 2, py + 44, 21, '#fde68a', 'center', FONT_UI, true);
      text('Match a guest\'s craving: double coins +1 Rep', px + pw2 / 2, py + 78, 15.5, '#f2ead8', 'center', FONT_UI, true);
      text(`Exact ingredient sets match the ${COUNTS.recipes} recipes in the Codex.`, px + pw2 / 2, py + 102, 14, C.muted, 'center');
    }
    const chips = [];
    if (run.brothBonus > 0) chips.push(`Broth Base +${run.brothBonus}`);
    if (B.haggleMult > 1) chips.push(`Haggle x${B.haggleMult}`);
    chips.forEach((chip, i) => {
      ctx.font = `700 12.5px ${FONT_UI}`;
      const cwChip = ctx.measureText(chip).width + 20;
      const chipX = px + pw2 - cwChip - 10;
      const chipY = py + 8 + i * 26;
      ctx.fillStyle = 'rgba(120,53,15,0.92)';
      rr(ctx, chipX, chipY, cwChip, 22, 11); ctx.fill();
      text(chip, chipX + cwChip / 2, chipY + 11, 12.5, '#fde68a', 'center', FONT_UI, true, 'middle');
    });
    // cook / end turn (right of forecast)
    drawButton('cook', 'COOK!', 1010, 428, 222, 58, { primary: true, disabled: !B.pot.length || !!B.cookedDish });
    drawButton('endturn', 'End Turn', 1010, 496, 222, 48, {});
    text('Space = Cook · keys 1-7 play cards', 1121, 556, 12.5, C.muted, 'center', FONT_UI, false, 'middle');
    // ---- message pill (feedback line, ellipsised to fit)
    if (G.msg) {
      ctx.fillStyle = 'rgba(12,16,34,0.88)';
      rr(ctx, 214, 562, 852, 28, 14); ctx.fill();
      ctx.strokeStyle = 'rgba(255,179,71,0.45)'; ctx.lineWidth = 1.5;
      rr(ctx, 214, 562, 852, 28, 14); ctx.stroke();
      let msg = G.msg;
      ctx.font = `16px ${FONT_UI}`;
      while (ctx.measureText(msg).width > 820 && msg.length > 4) msg = msg.slice(0, -2);
      if (msg !== G.msg) msg = msg.slice(0, -1) + '…';
      text(msg, 640, 576, 16, '#f2ead8', 'center', FONT_UI, false, 'middle');
    }
    // ---- serve arrow: wok -> the matched guest, the decision made visible
    if (B.cookedDish && matchIdx >= 0 && !B.cookedDish.isMess) {
      const tx = (B.isBoss ? 723 : 214 + matchIdx * 344 + 165);
      const ty = 448;
      const sx = 560; const sy = 470;
      ctx.save();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.setLineDash([12, 9]);
      ctx.lineDashOffset = ui.reduceFlicker ? 0 : -now / 24;
      ctx.shadowColor = 'rgba(250,204,21,0.8)'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo((sx + tx) / 2, sy + 34, tx, ty);
      ctx.stroke();
      ctx.setLineDash([]); ctx.shadowBlur = 0;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(tx, ty - 16); ctx.lineTo(tx - 13, ty + 6); ctx.lineTo(tx + 13, ty + 6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(69,26,3,0.95)';
      rr(ctx, (sx + tx) / 2 - 44, sy + 8, 88, 26, 13); ctx.fill();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
      rr(ctx, (sx + tx) / 2 - 44, sy + 8, 88, 26, 13); ctx.stroke();
      text('<- SERVE', (sx + tx) / 2, sy + 21, 14, '#fde68a', 'center', FONT_UI, true, 'middle');
      ctx.restore();
    }
    // ---- deck / discard piles flanking the hand
    const pile = (label, count, cx) => {
      ctx.fillStyle = '#f6ead2';
      rr(ctx, cx - 27, 612, 54, 72, 8); ctx.fill();
      ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 2.5;
      rr(ctx, cx - 27, 612, 54, 72, 8); ctx.stroke();
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2;
      rr(ctx, cx - 20, 606, 54, 72, 8); ctx.stroke();
      drawIcon('lantern', cx, 646, 40);
      ctx.fillStyle = 'rgba(10,8,20,0.88)';
      rr(ctx, cx - 42, 690, 84, 27, 9); ctx.fill();
      text(`${label} ${count}`, cx, 703.5, 14.5, '#ffd9a0', 'center', FONT_UI, true, 'middle');
    };
    pile('DECK', B.drawPile.length, 62);
    pile('DISCARD', B.discardPile.length, 1218);
    // ---- hand: 4-6+ readable cards, fanned, width adapts so big hands never overflow
    const n = B.hand.length;
    const gap = 10;
    const cw = n ? Math.min(138, Math.floor((880 - (n - 1) * gap) / n)) : 138;
    const chh = 162;
    const total = n * cw + Math.max(0, n - 1) * gap;
    let hx = (FIELD.width - total) / 2;
    const hy = 592;
    const potIds2 = B.pot.map((c) => c.defId);
    B.hand.forEach((card, i) => {
      const v = cardView(card);
      const afford = B.energy >= v.cost && (v.special || !B.cookedDish);
      // does this card finish a recipe already in the wok?
      const completes = !v.special && !B.cookedDish && B.pot.length > 0 && RECIPES.some((r) =>
        r.ingredients.includes(card.defId)
        && r.ingredients.every((id) => id === card.defId || potIds2.includes(id))
        && !r.ingredients.every((id) => potIds2.includes(id)));
      const hov = isHover(`hand:${i}`) || (G.stageFx && G.stageFx.selectedHand === i);
      const mid = (n - 1) / 2;
      const off = i - mid;
      const ang = hov ? off * 0.012 : off * 0.045;
      const lift = Math.abs(off) * 6;
      const dealY = rise(i * 55, 70);
      const hoverLift = hov ? 16 : 0;
      ctx.save();
      ctx.translate(hx + cw / 2, hy + chh);
      ctx.rotate(ang);
      if (hov) ctx.scale(1.06, 1.06);
      ctx.translate(-cw / 2, -chh - lift * 0.4 + dealY - hoverLift);
      drawCard(v, 0, lift * 0.4, cw, chh, { affordable: afford, completes, hover: hov, dim: !afford });
      if (hov) { // selected card: thick gold frame + ribbon, readable at thumbnail size
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
        rr(ctx, -3, lift * 0.4 - 3, cw + 6, chh + 6, 12); ctx.stroke();
        ctx.fillStyle = '#facc15';
        rr(ctx, cw / 2 - 42, lift * 0.4 - 16, 84, 24, 12); ctx.fill();
        text('SELECTED', cw / 2, lift * 0.4 - 4, 12.5, '#7c2d12', 'center', FONT_UI, true, 'middle');
      }
      text(String(i + 1), cw - 12, 13 + lift * 0.4, 13, v.special ? '#ffb347' : '#8a6d3b', 'right', FONT_UI, true, 'middle');
      ctx.restore();
      box(`hand:${i}`, hx - 4, hy - 12, cw + 8, chh + 16, i);
      hx += cw + gap;
    });
    drawCountStrip();
  }

  return { drawBattle };
}
