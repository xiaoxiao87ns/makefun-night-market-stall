// Choice and settlement panels: market reward pick, event, rest stop, the
// end-of-run settlement (grade medallion, stat tiles, relic shelf), and the
// pause/help/codex/deck overlays. Each registers its own hitboxes as it draws.

import { FIELD, FONT, FONT_UI, PALETTE } from './config.js';
import { COUNTS, INGREDIENTS, MODES, RECIPES, SPECIAL_CARDS, TOOLS } from './data.js';
import { rr } from './paint.js';
import { cardView, gradeFor, loopOf, modeLabel, modeOf, scoreRun } from './world.js';

const C = PALETTE;

export function createPanels(R) {
  const {
    ctx, text, box, drawIcon, animP, easeOutCubic, easeOutBack, rise, isHover, displayText,
    drawBackdrop, drawStall, drawPlayerChef, drawButton, drawCountStrip, inkStroke,
  } = R;

  function drawMarket(G, ui, now) {
    drawBackdrop(now, ui.reduceFlicker);
    ctx.fillStyle = 'rgba(8,10,22,0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const M = G.market;
    displayText(M.title.toUpperCase(), FIELD.width / 2, 100, 42);
    text(`REWARD — choose ONE of ${M.offers.length}: a card from the ${COUNTS.cards}-card pool, a relic of ${COUNTS.tools}, an upgrade or a trim.`, FIELD.width / 2, 132, 17, '#ffd9a0', 'center', FONT_UI, true);
    const kindCol = { tool: '#2dd4bf', add: '#f59e0b', upgrade: '#4ade80', remove: '#fb7185' };
    const cw = M.offers.length > 3 ? 272 : 330; const chh = 438; const gap = M.offers.length > 3 ? 22 : 30;
    const total = M.offers.length * cw + (M.offers.length - 1) * gap;
    let x = (FIELD.width - total) / 2;
    const y = 176;
    M.offers.forEach((offer, i) => {
      const col = kindCol[offer.kind] || '#f59e0b';
      const hov = isHover(`offer:${i}`) || isHover(`offer-card:${i}`);
      const yy = y + rise(i * 90, 46) - (hov ? 8 : 0);
      // shadow + panel with kind-coloured frame (concentric inner radius)
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      rr(ctx, x + 3, yy + (hov ? 14 : 8), cw, chh, 16); ctx.fill();
      const panelGrad = ctx.createLinearGradient(x, yy, x, yy + chh);
      panelGrad.addColorStop(0, hov ? '#212a4d' : '#1a2140');
      panelGrad.addColorStop(1, '#121830');
      ctx.fillStyle = panelGrad;
      rr(ctx, x, yy, cw, chh, 16); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = hov ? 4 : 3;
      rr(ctx, x, yy, cw, chh, 16); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 1.5;
      rr(ctx, x + 6, yy + 6, cw - 12, chh - 12, 11); ctx.stroke();
      inkStroke(x, yy, cw, chh, 16, 'rgba(255,217,160,0.35)', 1.7);
      // tag pill, sized to its text
      ctx.font = `700 14px ${FONT_UI}`;
      const tagW = ctx.measureText(offer.tag).width + 30;
      ctx.fillStyle = col;
      rr(ctx, x + 16, yy + 14, tagW, 28, 14); ctx.fill();
      text(offer.tag, x + 16 + tagW / 2, yy + 28, 14, '#141126', 'center', FONT_UI, true, 'middle');
      // icon on a radial pedestal — relics draw their own object now
      const tool = offer.kind === 'tool' ? TOOLS.find((t) => t.id === offer.toolId) : null;
      const icon = offer.kind === 'tool' ? (tool && tool.icon ? tool.icon : 'lantern')
        : offer.kind === 'add' ? (SPECIAL_CARDS[offer.defId] ? (SPECIAL_CARDS[offer.defId].icon || 'lantern') : INGREDIENTS[offer.defId].icon)
        : offer.kind === 'upgrade' ? 'upgrade' : 'scissors';
      const ped = ctx.createRadialGradient(x + cw / 2, yy + 128, 8, x + cw / 2, yy + 128, 104);
      ped.addColorStop(0, 'rgba(255,214,140,0.34)');
      ped.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = ped;
      rr(ctx, x + 34, yy + 52, cw - 68, 152, 14); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1.5;
      rr(ctx, x + 34, yy + 52, cw - 68, 152, 14); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.ellipse(x + cw / 2, yy + 188, 52, 9, 0, 0, Math.PI * 2); ctx.fill();
      const bobI = ui.reduceFlicker ? 0 : Math.sin(now / 640 + i * 1.6) * 3.5;
      drawIcon(icon, x + cw / 2, yy + 128 + bobI, 152);
      wrapText(offer.label, x + cw / 2, yy + 218, cw - 40, 26, '#f2ead8', 23, true);
      wrapText(offer.detail, x + cw / 2, yy + 282, cw - 42, 21, '#c3c9e4', 16, false);
      // synergy / accounting chip: what this pick does for THIS deck
      let chipTxt = null;
      if (offer.kind === 'add' && INGREDIENTS[offer.defId]) {
        const def = INGREDIENTS[offer.defId];
        const inDeck = G.run.deck.filter((c) => c.defId === offer.defId).length;
        const unlocks = RECIPES.filter((r) => r.ingredients.includes(offer.defId)
          && r.ingredients.every((id) => id === offer.defId || G.run.deck.some((c) => c.defId === id))).length;
        chipTxt = `TASTE ${def.taste} · HEAT ${def.heat} · in deck x${inDeck}${unlocks ? ` · completes ${unlocks} recipe${unlocks > 1 ? 's' : ''}` : ''}`;
      } else if (offer.kind === 'add' && SPECIAL_CARDS[offer.defId]) {
        chipTxt = `SPECIAL · costs ${SPECIAL_CARDS[offer.defId].cost} Heat · exhausts`;
      } else if (offer.kind === 'tool') {
        chipTxt = `RELIC ${G.run.tools.length + 1} OF ${COUNTS.tools} · permanent`;
      } else if (offer.kind === 'upgrade') {
        chipTxt = 'TASTE +1 · permanent';
      } else if (offer.kind === 'remove') {
        chipTxt = `DECK ${G.run.deck.length} -> ${G.run.deck.length - 1} CARDS`;
      }
      if (chipTxt) {
        ctx.font = `700 12.5px ${FONT_UI}`;
        const chipW = Math.min(cw - 28, ctx.measureText(chipTxt).width + 24);
        ctx.fillStyle = 'rgba(8,10,22,0.85)';
        rr(ctx, x + cw / 2 - chipW / 2, yy + chh - 98, chipW, 26, 13); ctx.fill();
        ctx.strokeStyle = col; ctx.lineWidth = 1.6;
        rr(ctx, x + cw / 2 - chipW / 2, yy + chh - 98, chipW, 26, 13); ctx.stroke();
        text(chipTxt, x + cw / 2, yy + chh - 85, 12.5, '#fde68a', 'center', FONT_UI, true, 'middle');
      }
      drawButton(`offer:${i}`, 'Take this', x + 70, yy + chh - 62, cw - 140, 44, { primary: true });
      box(`offer-card:${i}`, x, y, cw, chh - 70, i);
      x += cw + gap;
    });
    drawButton('market-skip', 'Leave empty-handed', 500, 634, 280, 44, {});
    // run accounting strip fills the foot of the screen
    drawIcon('coin', 330, 656, 26);
    text(`${G.run.coins} coins`, 350, 656, 15, C.gold, 'left', FONT_UI, true, 'middle');
    drawIcon('heart', 880, 656, 26);
    text(`Rep ${G.run.rep}/20 · Deck ${G.run.deck.length} · Relics ${G.run.tools.length}/${COUNTS.tools}`, 900, 656, 15, '#f2ead8', 'left', FONT_UI, true, 'middle');
    drawCountStrip();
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
    rr(ctx, 240, 150, 800, 420, 18); ctx.fill();
    ctx.strokeStyle = '#a78bfa'; ctx.lineWidth = 3; rr(ctx, 240, 150, 800, 420, 18); ctx.stroke();
    inkStroke(240, 150, 800, 420, 18, 'rgba(196,181,253,0.4)', 1.8);
    const evIcon = { rain: 'umbrella', inspection: 'menu', viral: 'flag', surge: 'scale', wallet: 'coin', musician: 'drum', 'lantern-festival': 'lantern', 'supplier-gift': 'tray', 'power-flicker': 'flame', 'stray-cat': 'cat', marathon: 'heart', 'rival-rumor': 'bell' }[ev.id] || 'star';
    drawIcon(evIcon, 330, 214, 74);
    drawIcon(evIcon, 950, 214, 74);
    text(ev.title, FIELD.width / 2, 196, 34, '#ddd6fe', 'center', FONT, true);
    wrapText(ev.text, FIELD.width / 2, 256, 680, 26, '#f2ead8', 18, false);
    ev.choices.forEach((ch, i) => {
      const y = 372 + i * 92;
      const hovE = isHover(`event:${i}`);
      ctx.fillStyle = hovE ? '#2e3860' : '#232a47';
      rr(ctx, 320, y - (hovE ? 2 : 0), 640, 76, 12); ctx.fill();
      ctx.strokeStyle = hovE ? '#c4b5fd' : '#6d5bd0'; ctx.lineWidth = hovE ? 3 : 2; rr(ctx, 320, y - (hovE ? 2 : 0), 640, 76, 12); ctx.stroke();
      text(ch.label, FIELD.width / 2, y + 14, 18, '#f2ead8', 'center', FONT_UI, true);
      wrapText(ch.detail, FIELD.width / 2, y + 42, 600, 19, C.muted, 14, false);
      box(`event:${i}`, 320, y, 640, 76, i);
    });
    text(`12 events in the night · Rep ${G.run.rep}/20 · Coins ${G.run.coins} · Deck ${G.run.deck.length} cards`,
      FIELD.width / 2, 646, 15, '#c3c9e4', 'center', FONT_UI, true, 'middle');
    drawCountStrip();
  }

  function drawRest(G, ui, now) {
    drawBackdrop(now, ui.reduceFlicker);
    ctx.fillStyle = 'rgba(8,10,22,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('Rest Stop', FIELD.width / 2, 110, 38, '#bae6fd', 'center', FONT, true);
    text('A quiet corner, warm lanterns, time to breathe. Choose one.', FIELD.width / 2, 162, 17, C.muted, 'center');
    const choices = G.restState.choices;
    const cw = 330; const chh = 392; const gap = 30;
    let x = (FIELD.width - (choices.length * cw + (choices.length - 1) * gap)) / 2;
    choices.forEach((ch, i) => {
      const hovR = isHover(`rest:${i}`);
      const yy = 206 + rise(i * 90, 40) - (hovR ? 6 : 0);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      rr(ctx, x + 3, yy + 10, cw, chh, 16); ctx.fill();
      const restGrad = ctx.createLinearGradient(x, yy, x, yy + chh);
      restGrad.addColorStop(0, hovR ? '#212a4d' : '#1a2140');
      restGrad.addColorStop(1, '#121830');
      ctx.fillStyle = restGrad;
      rr(ctx, x, yy, cw, chh, 16); ctx.fill();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = hovR ? 4 : 3; rr(ctx, x, yy, cw, chh, 16); ctx.stroke();
      inkStroke(x, yy, cw, chh, 16, 'rgba(186,230,253,0.35)', 1.7);
      const ped = ctx.createRadialGradient(x + cw / 2, yy + 104, 8, x + cw / 2, yy + 104, 96);
      ped.addColorStop(0, 'rgba(125,211,252,0.32)');
      ped.addColorStop(1, 'rgba(125,211,252,0)');
      ctx.fillStyle = ped;
      rr(ctx, x + 40, yy + 34, cw - 80, 140, 14); ctx.fill();
      drawIcon(i === 0 ? 'heart' : i === 1 ? 'upgrade' : 'flame', x + cw / 2, yy + 104, 108);
      wrapText(ch.label, x + cw / 2, yy + 196, cw - 40, 26, '#f2ead8', 23, true);
      wrapText(ch.detail, x + cw / 2, yy + 252, cw - 44, 21, '#c3c9e4', 16, false);
      drawButton(`rest:${i}`, 'Choose', x + 80, yy + chh - 62, cw - 160, 44, { primary: true });
      x += cw + gap;
    });
    text(`Rep ${G.run.rep}/20 · Coins ${G.run.coins} · Deck ${G.run.deck.length} cards · Relics ${G.run.tools.length}/${COUNTS.tools}`,
      FIELD.width / 2, 646, 15, '#c3c9e4', 'center', FONT_UI, true, 'middle');
    drawCountStrip();
  }

  function drawEnd(G, ui, now, won) {
    drawBackdrop(now, ui.reduceFlicker);
    drawStall(now, ui.reduceFlicker, won);
    drawPlayerChef(150, 330, now, ui.reduceFlicker, false, 0.95);
    // deterministic sparkle field so the settlement reads as a celebration still
    for (let i = 0; i < 26; i += 1) {
      const sx = 60 + ((i * 197) % 1160);
      const sy = 190 + ((i * 89) % 480);
      const tw = ui.reduceFlicker ? 0.6 : 0.35 + 0.45 * Math.abs(Math.sin(now / 800 + i * 1.7));
      ctx.globalAlpha = tw;
      drawIcon('star', sx, sy, 13 + (i % 3) * 6);
      ctx.globalAlpha = 1;
    }
    const run = G.run;
    const modeDef = MODES.find((m) => m.id === modeOf(G));
    const endless = modeOf(G) === 'endless';
    const score = scoreRun(G);
    const grade = gradeFor(score);
    const gradeLetter = grade.split(' ')[0];
    // panel
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, 334, 176, 720, 544, 18); ctx.fill();
    const panelGrad = ctx.createLinearGradient(330, 168, 330, 712);
    panelGrad.addColorStop(0, 'rgba(22,28,54,0.97)');
    panelGrad.addColorStop(1, 'rgba(10,13,28,0.97)');
    ctx.fillStyle = panelGrad;
    rr(ctx, 330, 168, 720, 544, 18); ctx.fill();
    ctx.strokeStyle = won ? C.gold : '#f87171'; ctx.lineWidth = 3;
    rr(ctx, 330, 168, 720, 544, 18); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.5;
    rr(ctx, 338, 176, 704, 528, 13); ctx.stroke();
    inkStroke(330, 168, 720, 544, 18, won ? 'rgba(250,204,21,0.4)' : 'rgba(248,113,113,0.4)', 1.8);
    // mode pill + headline
    ctx.fillStyle = modeDef ? modeDef.color : '#f59e0b';
    rr(ctx, 590, 186, 200, 34, 17); ctx.fill();
    text(modeLabel(G), 690, 203, 16, '#141126', 'center', FONT_UI, true, 'middle');
    displayText(won ? 'LEGENDARY STALL!' : endless ? 'THE ENDLESS NIGHT ENDS' : 'THE NIGHT ENDS...',
      690, 246, 38, won ? {} : { top: '#fecdd3', bottom: '#f87171', outline: 'rgba(50,8,16,0.92)' });
    // grade medallion (left) + counting score (centre)
    const medX = 452; const medY = 348;
    const medPop = easeOutBack(animP(180, 520));
    ctx.save();
    ctx.translate(medX, medY);
    ctx.scale(Math.max(0.01, medPop), Math.max(0.01, medPop));
    const medGrad = ctx.createRadialGradient(-18, -20, 8, 0, 0, 66);
    medGrad.addColorStop(0, '#fef3c7');
    medGrad.addColorStop(0.55, '#f59e0b');
    medGrad.addColorStop(1, '#92400e');
    ctx.fillStyle = medGrad;
    ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(124,45,18,0.65)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath(); ctx.arc(Math.cos(a) * 56, Math.sin(a) * 56, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    text(gradeLetter, 0, -6, 58, '#451a03', 'center', FONT, true, 'middle');
    text('GRADE', 0, 34, 12, '#7c2d12', 'center', FONT_UI, true, 'middle');
    ctx.restore();
    text(grade.slice(gradeLetter.length + 3) || grade, medX, medY + 78, 16, '#fde68a', 'center', FONT, true, 'middle');
    const countP = easeOutCubic(animP(120, 1100));
    const shownScore = Math.round(score * countP);
    text('FINAL SCORE', 742, 292, 15, C.muted, 'center', FONT_UI, true, 'middle');
    text(String(shownScore), 742, 338, 72, C.gold, 'center', FONT_UI, true, 'middle');
    if (ui.bestByMode && ui.bestByMode[modeOf(G)]) {
      text(`Best ${modeDef ? modeDef.name : ''}: ${Math.max(ui.bestByMode[modeOf(G)], score)}`, 742, 384, 14.5, '#9ad7c2', 'center', FONT_UI, true, 'middle');
    }
    // stat tiles: icon + value + label, three across
    const tiles = [
      ['coin', String(run.coins), 'coins earned'],
      ['heart', `${run.rep}/20`, 'reputation left'],
      ['lantern', endless ? `${run.watch} (loop ${loopOf(run.watch) + 1})` : `${run.watch} of 3`, 'watches survived'],
      ['wok', `${run.stats.served} served`, `${run.stats.cooked} cooked · ${run.stats.messes} mess`],
      ['menu', `${G.codex.size}/${COUNTS.recipes}`, 'recipes discovered'],
      ['star', `${run.stats.bestDish} PTS`, `best dish · ${run.stats.battlesWon} wins`],
    ];
    tiles.forEach(([icon, value, label], i) => {
      const tx = 366 + (i % 3) * 226;
      const ty = 440 + Math.floor(i / 3) * 74 + rise(300 + i * 70, 22);
      ctx.fillStyle = 'rgba(35,42,71,0.85)';
      rr(ctx, tx, ty, 212, 64, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(84,96,140,0.7)'; ctx.lineWidth = 1.6;
      rr(ctx, tx, ty, 212, 64, 12); ctx.stroke();
      drawIcon(icon, tx + 34, ty + 32, 42);
      text(value, tx + 66, ty + 12, 19, '#f2ead8', 'left', FONT_UI, true);
      text(label, tx + 66, ty + 38, 12.5, C.muted, 'left');
    });
    // relic shelf: every collected relic as its own glyph
    if (run.tools.length) {
      text(`Relics ${run.tools.length}/${COUNTS.tools}`, 366, 596, 13, C.teal, 'left', FONT_UI, true, 'middle');
      run.tools.slice(0, 9).forEach((tid, i) => {
        const tool = TOOLS.find((x) => x.id === tid);
        drawIcon(tool && tool.icon ? tool.icon : 'lantern', 472 + i * 40, 596, 38);
      });
      drawIcon('chain', 852, 596, 34);
      text(`Best streak ${run.stats.bestStreak || 0}/5 · Deck ${run.deck.length}`, 874, 596, 13, '#fde68a', 'left', FONT_UI, true, 'middle');
    }
    drawButton('restart-run', `Play ${modeDef ? modeDef.name : 'CLASSIC'} Again`, 540, 620, 300, 48, { primary: true });
    text('Mode Menu', 690, 690, 15, C.teal, 'center', FONT_UI, true, 'middle');
    box('to-title', 590, 678, 200, 26);
    drawCountStrip();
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
        `set becomes that dish (${COUNTS.recipes} in the Codex). Score = Taste x Heat.`,
        `${COUNTS.cards} cards, ${COUNTS.tools} relics, ${COUNTS.guests} guests, ${COUNTS.events} events.`,
        'Matched serves light the Lantern Streak: +10% coins per lit',
        'lantern (max 5). A mismatch snuffs the whole chain.',
        'Modes: CLASSIC 3 acts · DAILY date seed · ENDLESS loops',
        'for score · CHALLENGE rush hour (score x2).',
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
      text(`Recipe Codex — ${G.codex.size}/${COUNTS.recipes} discovered`, FIELD.width / 2, 100, 28, '#f2ead8', 'center', FONT, true);
      const cols = 4; const cw = 232; const chh = 40; const gap = 8;
      RECIPES.forEach((r, idx) => {
        const cx = 158 + (idx % cols) * (cw + gap);
        const cy = 140 + Math.floor(idx / cols) * (chh + gap);
        const found = G.codex.has(r.id);
        ctx.fillStyle = found ? '#1f2a4d' : '#141126';
        rr(ctx, cx, cy, cw, chh, 10); ctx.fill();
        ctx.strokeStyle = found ? '#4ade80' : '#3a3f52'; ctx.lineWidth = 2; rr(ctx, cx, cy, cw, chh, 10); ctx.stroke();
        if (found) {
          text(r.name, cx + 10, cy + 4, 13.5, '#86efac', 'left', FONT_UI, true);
          const ings = r.ingredients.map((id) => INGREDIENTS[id].name).join(' + ');
          text(ings.length > 34 ? ings.slice(0, 33) + '…' : ings, cx + 10, cy + 22, 11.5, C.muted, 'left');
        } else {
          text('??? Undiscovered', cx + 10, cy + 5, 13.5, '#6b7290', 'left', FONT_UI, true);
          text('Cook something new...', cx + 10, cy + 23, 11.5, '#565d7d', 'left');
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
      const cols = 4;
      entries.forEach(([name, cnt], i) => {
        const cx = 282 + (i % cols) * 196;
        const cy = 182 + Math.floor(i / cols) * 30;
        text(`${name}  x${cnt}`, cx, cy, 14.5, '#dfe4f5', 'left', FONT_UI, false);
      });
      text(`${COUNTS.cards}-card pool · ${COUNTS.recipes} recipes · ${COUNTS.tools} relics · 3 acts`, FIELD.width / 2, 452, 14.5, '#ffd9a0', 'center', FONT_UI, true);
      if (G.run && G.run.tools.length) {
        text(`Stall Tools (${G.run.tools.length}/${COUNTS.tools}):`, FIELD.width / 2, 486, 16, C.teal, 'center', FONT_UI, true);
        G.run.tools.slice(0, 6).forEach((tid, i) => {
          const t = TOOLS.find((x) => x.id === tid);
          text(t ? `${t.name} — ${t.desc}` : tid, FIELD.width / 2, 512 + i * 21, 13, C.muted, 'center');
        });
        if (G.run.tools.length > 6) text(`+${G.run.tools.length - 6} more relics installed`, FIELD.width / 2, 512 + 6 * 21, 13, C.muted, 'center');
      }
      drawButton('ov-close', 'Close', 490, 640, 300, 44, { primary: true });
    }
  }

  return { drawMarket, drawEvent, drawRest, drawEnd, drawOverlay };
}
