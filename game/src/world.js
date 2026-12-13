// The whole game rules with no drawing and no browser in it: the run across three watches,
// the branching room map, deck/hand/energy battles against guests with intents and patience,
// the 5-slot wok and recipe cooking, market rewards, stall tools, events, bosses, the codex.
// The browser shell (main.js) and the headless test driver both drive these same functions.

import { BOSS_TARGET, RUN, WATCH_QUOTA } from './config.js';
import {
  COUNTS, EVENTS, GUEST_TYPES, INGREDIENTS, INTENTS, MARKET_POOL, MODE_BY_ID, MODES, RECIPES,
  RECIPE_BY_ID, SPECIAL_CARDS, SPECIAL_STARTING, STARTING_DECK, TOOLS,
} from './data.js';

let uidCounter = 1;
function makeCard(defId) {
  uidCounter += 1;
  return { uid: uidCounter, defId, upgraded: false };
}
function isSpecial(defId) { return defId in SPECIAL_CARDS; }
function cardName(card) {
  const base = isSpecial(card.defId) ? SPECIAL_CARDS[card.defId].name : INGREDIENTS[card.defId].name;
  return card.upgraded ? `${base}+` : base;
}
function cardTaste(card) {
  if (isSpecial(card.defId)) return 0;
  return INGREDIENTS[card.defId].taste + (card.upgraded ? 1 : 0);
}
function cardHeat(card) {
  if (isSpecial(card.defId)) return 0;
  return INGREDIENTS[card.defId].heat;
}

function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}
function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

export function createGame(rng) {
  const G = {
    rng,
    screen: 'title', // title | map | battle | market | event | rest | win | lose
    codex: new Set(), // recipe ids discovered; survives new runs in this session
    run: null,
    battle: null,
    market: null, // { offers, fromBattle, title }
    eventState: null, // { event }
    restState: null,
    fx: [], // one-shot event strings drained by the shell for sound/announcements
    msg: '',
    best: 0,
    mode: 'classic', // classic | daily | endless | challenge (see MODES in data.js)
    seedLabel: '', // e.g. the Daily date stamp, shown in the HUD and settlement
  };
  return G;
}

function fx(G, name) { G.fx.push(name); }
function say(G, text) { G.msg = text; }

export function hasTool(G, id) { return G.run && G.run.tools.includes(id); }
export function potSlots(G) { return RUN.potSlots + (hasTool(G, 'iron-wok') ? 1 : 0); }
export function handSize(G) { return RUN.handSize + (hasTool(G, 'menu-board') ? 1 : 0); }
export function angryLoss(G) { return Math.max(0, RUN.angryReputationLoss - (hasTool(G, 'sturdy-stools') ? 1 : 0)); }

function changeRep(G, delta) {
  const run = G.run;
  run.rep = Math.max(0, Math.min(RUN.maxReputation, run.rep + delta));
  if (run.rep <= 0 && G.screen !== 'win') {
    G.screen = 'lose';
    fx(G, 'lose');
    say(G, `The night ends. Final score ${scoreRun(G)} — ${gradeFor(scoreRun(G))}.`);
  }
}
function changeCoins(G, delta) {
  G.run.coins = Math.max(0, G.run.coins + delta);
}

// ---------------------------------------------------------------- run & map

export function modeOf(G) { return (G.run && G.run.mode) || G.mode || 'classic'; }
export function modeLabel(G) {
  const m = MODE_BY_ID[modeOf(G)];
  const base = m ? m.name : 'CLASSIC';
  return modeOf(G) === 'daily' && G.seedLabel ? `DAILY ${G.seedLabel}` : base;
}
// Endless loops: watch 4+ is loop 2 of act 1, and so on.
export function actOf(watch) { return ((watch - 1) % 3) + 1; }
export function loopOf(watch) { return Math.floor((watch - 1) / 3); }
export function scoreRun(G) {
  const run = G.run;
  if (!run) return 0;
  let score = run.coins + run.stats.served * 10 + run.stats.bestDish + run.stats.battlesWon * 25 + (run.stats.bestStreak || 0) * 15;
  if (run.mode === 'endless') score += loopOf(run.watch) * 500 + Math.max(0, run.watch - 3) * 150;
  if (run.mode === 'challenge') score *= 2;
  return Math.round(score);
}
export function gradeFor(score) {
  if (score >= 6000) return 'S — Legendary Stall';
  if (score >= 4000) return 'A — Market Favorite';
  if (score >= 2500) return 'B — Busy Corner';
  if (score >= 1200) return 'C — Warm Lanterns';
  return 'D — First Night Out';
}

export function newRun(G, opts = {}) {
  if (opts.mode && MODE_BY_ID[opts.mode]) G.mode = opts.mode;
  if (opts.seedLabel !== undefined) G.seedLabel = opts.seedLabel;
  const mode = G.mode;
  const deck = [...STARTING_DECK, ...SPECIAL_STARTING].map(makeCard);
  G.run = {
    mode,
    watch: 1,
    coins: RUN.startCoins,
    rep: mode === 'challenge' ? 12 : RUN.startReputation,
    deck,
    tools: [],
    brothBonus: 0,
    nextPatienceBonus: 0,
    map: genMap(G, 1),
    currentNodeId: null,
    completed: new Set(),
    visitedOrder: [],
    streak: 0,
    stats: { served: 0, cooked: 0, messes: 0, battlesWon: 0, guestsLost: 0, bestDish: 0, bestStreak: 0 },
  };
  G.battle = null;
  G.market = null;
  G.eventState = null;
  G.restState = null;
  G.screen = 'map';
  const m = MODE_BY_ID[mode];
  say(G, `${m ? m.title : 'Classic Night'}${mode === 'daily' && G.seedLabel ? ' ' + G.seedLabel : ''} — Watch 1 of 3. Pick a glowing stall on the map.`);
  fx(G, 'start');
}

export function genMap(G, watch) {
  const rng = G.rng;
  const cols = 8; // columns 0..7, boss in the last
  const nodes = [];
  let idc = 0;
  const mk = (col, row, type) => {
    const n = { id: idc, col, row, type, next: [] };
    idc += 1;
    nodes.push(n);
    return n;
  };
  const byCol = [];
  byCol.push([mk(0, 0, 'battle')]);
  const types = ['battle', 'battle', 'battle', 'market', 'event', 'rest'];
  for (let c = 1; c < cols - 1; c += 1) {
    const count = 1 + Math.floor(rng() * 3); // 1..3
    const col = [];
    for (let r = 0; r < count; r += 1) {
      const type = pick(rng, types);
      col.push(mk(c, r, type));
    }
    byCol.push(col);
  }
  byCol.push([mk(cols - 1, 0, 'boss')]);
  // Edges: every node links to its nearest node in the next column, plus some extras.
  // Nearest-linking guarantees a chain from any node to the boss.
  for (let c = 0; c < cols - 1; c += 1) {
    for (const n of byCol[c]) {
      const targets = [...byCol[c + 1]].sort((a, b) => Math.abs(a.row - n.row) - Math.abs(b.row - n.row));
      n.next.push(targets[0].id);
      if (targets.length > 1 && rng() < 0.45) n.next.push(targets[1].id);
    }
  }
  return { nodes, byCol, cols, watch };
}

export function nodeById(G, id) {
  return G.run.map.nodes.find((n) => n.id === id) || null;
}

export function availableNodes(G) {
  const run = G.run;
  if (!run) return [];
  if (run.currentNodeId === null) return run.map.byCol[0].slice();
  const cur = nodeById(G, run.currentNodeId);
  if (!cur) return [];
  return cur.next.map((id) => nodeById(G, id)).filter(Boolean);
}

function completeNode(G) {
  const run = G.run;
  if (run.currentNodeId !== null) {
    run.completed.add(run.currentNodeId);
    run.visitedOrder.push(run.currentNodeId);
  }
  G.screen = 'map';
  if (!G.msg) say(G, 'Where to next?');
}

export function enterNode(G, nodeId) {
  const node = nodeById(G, nodeId);
  if (!node) return;
  G.run.currentNodeId = nodeId;
  if (node.type === 'battle' || node.type === 'boss') {
    startBattle(G, node.type === 'boss');
  } else if (node.type === 'market') {
    G.market = { offers: genOffers(G), fromBattle: false, title: 'Midnight Market' };
    G.screen = 'market';
    fx(G, 'market');
    say(G, 'The midnight market is open. Choose one bargain, or leave empty-handed.');
  } else if (node.type === 'event') {
    G.eventState = { event: pick(G.rng, EVENTS) };
    G.screen = 'event';
    fx(G, 'event');
  } else if (node.type === 'rest') {
    G.restState = { choices: restChoices(G) };
    G.screen = 'rest';
  }
}

function restChoices(G) {
  const upgradable = G.run.deck.filter((c) => !isSpecial(c.defId) && !c.upgraded);
  return [
    { id: 'mend', label: 'Mend the Stall', detail: `Patch the awning and polish the signboard. +${3 + (hasTool(G, 'porcelain-teapot') ? 2 : 0)} reputation.` },
    { id: 'sharpen', label: 'Sharpen & Season', detail: upgradable.length ? 'Upgrade a random ingredient in your deck (+1 Taste).' : 'Nothing left to upgrade: +3 reputation instead.' },
    { id: 'lanterns', label: 'Light Extra Lanterns', detail: 'Guests in your next battle arrive with +2 patience.' },
  ];
}

export function chooseRest(G, index) {
  const choice = G.restState.choices[index];
  if (!choice) return;
  if (choice.id === 'mend') {
    const amt = 3 + (hasTool(G, 'porcelain-teapot') ? 2 : 0);
    changeRep(G, amt);
    say(G, `The stall looks loved again. +${amt} reputation.`);
  } else if (choice.id === 'sharpen') {
    if (upgradeRandomCard(G)) say(G, 'A blade honed, a recipe improved.');
    else { changeRep(G, 3); say(G, 'Everything is already sharp. +3 reputation instead.'); }
  } else if (choice.id === 'lanterns') {
    G.run.nextPatienceBonus += 2;
    say(G, 'Warm light, patient guests. Next battle: +2 patience.');
  }
  fx(G, 'rest');
  G.restState = null;
  if (G.screen !== 'lose') completeNode(G);
}

// ---------------------------------------------------------------- events

export function chooseEvent(G, index) {
  const ev = G.eventState.event;
  const choice = ev.choices[index];
  if (!choice) return;
  const e = choice.effect;
  if (e.coins) changeCoins(G, e.coins);
  if (e.broth) G.run.brothBonus += e.broth;
  if (e.nextPatience) G.run.nextPatienceBonus += e.nextPatience;
  if (e.upgrade) upgradeRandomCard(G);
  let note = '';
  if (e.rep) {
    if (e.rep < 0 && hasTool(G, 'paper-umbrella')) note = ' The Paper Umbrella shrugs off the bad luck: no reputation lost.';
    else changeRep(G, e.rep);
  }
  if (G.screen !== 'lose') say(G, choice.detail + note);
  fx(G, 'event-done');
  G.eventState = null;
  if (G.screen !== 'lose') completeNode(G);
}

function upgradeRandomCard(G) {
  const candidates = G.run.deck.filter((c) => !isSpecial(c.defId) && !c.upgraded);
  if (!candidates.length) return false;
  const card = pick(G.rng, candidates);
  card.upgraded = true;
  say(G, `${cardName(card)} upgraded! (+1 Taste)`);
  return true;
}

// ---------------------------------------------------------------- market

export function genOffers(G) {
  const rng = G.rng;
  const run = G.run;
  const offers = [];
  const usedKeys = new Set();
  const push = (offer) => {
    const key = offer.kind + ':' + (offer.defId || offer.toolId || 'x');
    if (usedKeys.has(key)) return false;
    usedKeys.add(key);
    offers.push(offer);
    return true;
  };
  const unownedTools = TOOLS.filter((t) => !run.tools.includes(t.id));
  const upgradable = run.deck.filter((c) => !isSpecial(c.defId) && !c.upgraded);
  const weakest = weakestCard(run.deck);

  const makers = [];
  if (unownedTools.length) makers.push(() => {
    const t = pick(rng, unownedTools);
    return { kind: 'tool', toolId: t.id, label: t.name, detail: t.desc, tag: `RELIC ${run.tools.length + 1}/${TOOLS.length}` };
  });
  makers.push(() => {
    // The marketkeeper knows your deck: most card offers complete a recipe you
    // are already close to, so a 62-card pool builds decks instead of diluting them.
    let defId = null;
    if (rng() < 0.72) {
      const deckIds = new Set(run.deck.map((c) => c.defId));
      const wanted = [];
      for (const r of RECIPES) {
        const have = r.ingredients.filter((id) => deckIds.has(id)).length;
        if (have >= 1 && have < r.ingredients.length) {
          for (const id of r.ingredients) if (!deckIds.has(id)) wanted.push(id);
        }
      }
      // also weight specials the deck lacks
      for (const id of Object.keys(SPECIAL_CARDS)) if (!deckIds.has(id)) wanted.push(id);
      if (wanted.length) defId = pick(rng, wanted);
    }
    if (!defId) defId = pick(rng, MARKET_POOL);
    const name = isSpecial(defId) ? SPECIAL_CARDS[defId].name : INGREDIENTS[defId].name;
    const detail = isSpecial(defId)
      ? SPECIAL_CARDS[defId].desc
      : `${INGREDIENTS[defId].taste} Taste, ${INGREDIENTS[defId].heat} Heat. Tags: ${INGREDIENTS[defId].tags.join(', ')}.`;
    return { kind: 'add', defId, label: `Add ${name}`, detail, tag: isSpecial(defId) ? 'SPECIAL CARD' : 'INGREDIENT' };
  });
  if (upgradable.length) makers.push(() => {
    const c = pick(rng, upgradable);
    return { kind: 'upgrade', uid: c.uid, label: `Upgrade ${cardName(c)}`, detail: 'This ingredient permanently gains +1 Taste.', tag: 'UPGRADE' };
  });
  if (run.deck.length > 10 && weakest) makers.push(() => ({
    kind: 'remove', uid: weakest.uid, label: `Remove ${cardName(weakest)}`,
    detail: 'Take this weakest card out of your deck for good. A leaner deck draws better.', tag: 'TRIM DECK',
  }));

  const offerCount = hasTool(G, 'menu-stand') ? 4 : 3;
  let guard = 0;
  while (offers.length < offerCount && guard < 60) {
    guard += 1;
    const made = pick(rng, makers)();
    push(made);
  }
  while (offers.length < offerCount) {
    const defId = pick(rng, MARKET_POOL);
    if (!push({ kind: 'add', defId, label: `Add ${isSpecial(defId) ? SPECIAL_CARDS[defId].name : INGREDIENTS[defId].name}`, detail: 'A useful addition to the deck.', tag: 'INGREDIENT' })) break;
  }
  return offers;
}

function weakestCard(deck) {
  let best = null;
  let bestScore = Infinity;
  for (const c of deck) {
    const s = isSpecial(c.defId) ? 99 : cardTaste(c) + cardHeat(c);
    if (s < bestScore) { bestScore = s; best = c; }
  }
  return best;
}

export function chooseMarket(G, index) {
  const offer = G.market.offers[index];
  if (!offer) return;
  applyOffer(G, offer);
  fx(G, 'market-buy');
  finishMarket(G);
}

export function skipMarket(G) {
  say(G, 'You leave the market empty-handed. The night goes on.');
  finishMarket(G);
}

function finishMarket(G) {
  const fromBattle = G.market && G.market.fromBattle;
  G.market = null;
  if (G.screen === 'lose') return;
  if (fromBattle && G.battle && G.battle.wasBoss) {
    advanceAfterBoss(G);
    return;
  }
  completeNode(G);
}

function applyOffer(G, offer) {
  const run = G.run;
  if (offer.kind === 'add') {
    run.deck.push(makeCard(offer.defId));
    say(G, `${offer.label} added to your deck.`);
  } else if (offer.kind === 'tool') {
    run.tools.push(offer.toolId);
    say(G, `${TOOL_NAME(offer.toolId)} installed on the stall!`);
  } else if (offer.kind === 'upgrade') {
    const card = run.deck.find((c) => c.uid === offer.uid);
    if (card) card.upgraded = true;
    say(G, `${offer.label} done.`);
  } else if (offer.kind === 'remove') {
    const i = run.deck.findIndex((c) => c.uid === offer.uid);
    if (i >= 0) run.deck.splice(i, 1);
    say(G, `${offer.label} done. Your deck is leaner.`);
  }
}

function TOOL_NAME(id) {
  const t = TOOLS.find((x) => x.id === id);
  return t ? t.name : id;
}

// ---------------------------------------------------------------- battle

function guestIntent(rng, type, watch) {
  const intentId = pick(rng, type.intents);
  const guest = { typeId: type.id, name: type.name, intent: intentId, cravingRecipeId: null };
  if (intentId === 'craving') {
    const pantry = new Set(STARTING_DECK);
    const pool = RECIPES.filter((r) => r.ingredients.every((id) => pantry.has(id))
      && r.tags.some((t) => ['spicy', 'seafood', 'noodle', 'hearty'].includes(t)));
    guest.cravingRecipeId = pick(rng, pool).id;
    guest.intentLabel = `Craves ${RECIPE_BY_ID[guest.cravingRecipeId].name}`;
  } else {
    guest.intentLabel = INTENTS[intentId].label;
  }
  const base = type.patience[0] + Math.floor(rng() * (type.patience[1] - type.patience[0] + 1));
  const bonus = (hasTool(G_REF, 'lantern-signboard') ? 1 : 0);
  guest.maxPatience = base + bonus;
  guest.patience = guest.maxPatience;
  return guest;
}

let G_REF = null; // set during guest spawns inside world functions (same-module scratch)

function spawnGuest(G) {
  G_REF = G;
  const type = pick(G.rng, GUEST_TYPES);
  const guest = guestIntent(G.rng, type, G.run.watch);
  guest.coinMult = type.coinMult || 1;
  // Mode pressure: Challenge guests are in a rush; Endless loops thin patience.
  let penalty = 0;
  if (modeOf(G) === 'challenge') penalty = 2;
  if (modeOf(G) === 'endless') penalty = Math.min(3, loopOf(G.run.watch));
  if (penalty > 0) {
    guest.maxPatience = Math.max(3, guest.maxPatience - penalty);
    guest.patience = guest.maxPatience;
  }
  const bonus = G.battle ? (G.battle.patienceBonus || 0) : 0;
  if (bonus > 0) { guest.maxPatience += bonus; guest.patience = guest.maxPatience; }
  return guest;
}

function bossGuest(G) {
  const w = actOf(G.run.watch);
  if (w === 1) return { typeId: 'boss-inspector', name: 'The Inspector', intent: 'hearty', intentLabel: 'Boss rule below', patience: 99, maxPatience: 99, boss: true };
  if (w === 2) return { typeId: 'boss-rival', name: 'Rival Chef Lin', intent: 'spicy', intentLabel: 'Boss rule below', patience: 99, maxPatience: 99, boss: true };
  return { typeId: 'boss-critic', name: 'The Grand Critic', intent: 'craving', intentLabel: 'Boss rule below', cravingRecipeId: null, patience: 99, maxPatience: 99, boss: true };
}

export function startBattle(G, isBoss) {
  const run = G.run;
  const watch = actOf(run.watch);
  const loop = loopOf(run.watch);
  const drawPile = shuffle(G.rng, run.deck.slice());
  const B = {
    watch,
    isBoss,
    bossKind: isBoss ? (watch === 1 ? 'inspector' : watch === 2 ? 'rival' : 'critic') : null,
    wasBoss: isBoss,
    quota: (isBoss ? [3, 4, 4][watch - 1] : WATCH_QUOTA[watch - 1])
      + (modeOf(G) === 'challenge' ? 1 : 0)
      + (modeOf(G) === 'endless' ? Math.min(4, loop) : 0),
    servedCount: 0,
    turn: 1,
    energy: RUN.energyPerTurn,
    maxEnergy: RUN.energyPerTurn,
    drawPile,
    hand: [],
    discardPile: [],
    pot: [],
    cookedDish: null,
    lastCook: null,
    lastServe: null, // presentation metadata for the serve animation (no rules read it)
    lastStorm: null,
    guests: [],
    haggleMult: 1,
    messCount: 0,
    cooksThisBattle: 0,
    bestDish: 0,
    bossTarget: isBoss ? (watch === 2 ? BOSS_TARGET.rival : watch === 3 ? BOSS_TARGET.critic : 0) : 0,
    turnsLeft: isBoss && watch === 3 ? BOSS_TARGET.criticTurns : 0,
    rivalBeaten: false,
    over: false,
    won: false,
    patienceBonus: run.nextPatienceBonus,
  };
  run.nextPatienceBonus = 0;
  G.battle = B;
  if (isBoss) {
    B.guests = [bossGuest(G)];
  } else {
    for (let i = 0; i < RUN.guestQueue; i += 1) B.guests.push(spawnGuest(G));
  }
  drawCards(G, handSize(G));
  G.screen = 'battle';
  fx(G, 'battle-start');
  say(G, isBoss ? bossRuleText(B) : `Serve ${B.quota} guests. Click ingredients into the wok, COOK, then click a guest to serve.`);
}

export function bossRuleText(B) {
  if (!B || !B.isBoss) return '';
  if (B.bossKind === 'inspector') return 'INSPECTOR: every Big Mess costs 3 reputation. Serve clean dishes only.';
  if (B.bossKind === 'rival') return `RIVAL CHEF: serve at least one dish scoring ${BOSS_TARGET.rival}+ (Taste x Heat) to beat his signature dish.`;
  return `GRAND CRITIC: only dishes scoring ${BOSS_TARGET.critic}+ count. You have ${BOSS_TARGET.criticTurns} turns.`;
}

function drawCards(G, n) {
  const B = G.battle;
  for (let i = 0; i < n; i += 1) {
    if (!B.drawPile.length) {
      if (!B.discardPile.length) break;
      B.drawPile = shuffle(G.rng, B.discardPile);
      B.discardPile = [];
    }
    B.hand.push(B.drawPile.pop());
  }
}

export function playHandCard(G, handIndex) {
  const B = G.battle;
  if (!B || B.over || G.screen !== 'battle') return false;
  const card = B.hand[handIndex];
  if (!card) return false;
  if (isSpecial(card.defId)) return playSpecial(G, handIndex, card);
  if (B.cookedDish) {
    say(G, 'That dish went cold. Click a guest to serve it, or it is wasted.');
    return false;
  }
  if (B.pot.length >= potSlots(G)) { say(G, 'The wok is full! Cook what you have.'); fx(G, 'error'); return false; }
  if (B.energy < 1) { say(G, 'Not enough Heat energy. End the turn to stoke the fire.'); fx(G, 'error'); return false; }
  B.energy -= 1;
  B.hand.splice(handIndex, 1);
  B.pot.push(card);
  fx(G, 'pot');
  say(G, `${cardName(card)} into the wok (${B.pot.length}/${potSlots(G)}).`);
  return true;
}

function playSpecial(G, handIndex, card) {
  const B = G.battle;
  const def = SPECIAL_CARDS[card.defId];
  if (B.energy < def.cost) { say(G, 'Not enough Heat energy for that card.'); fx(G, 'error'); return false; }
  B.energy -= def.cost;
  B.hand.splice(handIndex, 1);
  // Specials are one-shot tricks: they exhaust for this battle instead of cycling
  // through the discard pile (which would allow infinite draw/energy loops).
  B.exhausted = (B.exhausted || 0) + 1;
  const bellBonus = hasTool(G, 'golden-bell') ? 1 : 0;
  if (def.kind === 'callout') {
    const amt = 2 + bellBonus;
    for (const g of B.guests) if (!g.boss) g.patience = Math.min(g.maxPatience, g.patience + amt);
    drawCards(G, 1);
    fx(G, 'callout');
    say(G, `Lanterns raised! +${amt} patience to every guest, draw 1.`);
  } else if (def.kind === 'callout2') {
    const amt = 1 + bellBonus;
    for (const g of B.guests) if (!g.boss) g.patience = Math.min(g.maxPatience, g.patience + amt);
    drawCards(G, 2);
    fx(G, 'callout');
    say(G, `Drums! +${amt} patience to every guest, draw 2.`);
  } else if (def.kind === 'haggle' || def.kind === 'haggle2') {
    const dbl = def.kind === 'haggle2';
    B.haggleMult = Math.max(B.haggleMult, dbl ? 2 : 1.5);
    const cost = hasTool(G, 'brass-scale') ? 0 : (dbl ? 2 : 1);
    for (const g of B.guests) if (!g.boss) g.patience = Math.max(0, g.patience - cost);
    fx(G, 'haggle');
    say(G, `${dbl ? 'Bold' : 'Friendly'} haggle! Next serve pays ${dbl ? 'double' : '50% more'}${cost ? `, patience -${cost}` : ' (Brass Scale: no patience cost)'}.`);
  } else if (def.kind === 'firework') {
    B.energy += 1; drawCards(G, 1);
    fx(G, 'callout'); say(G, 'Firework Pop! +1 Heat energy, draw 1.');
  } else if (def.kind === 'draw2' || def.kind === 'draw3') {
    const n = def.kind === 'draw3' ? 3 : 2;
    drawCards(G, n);
    fx(G, 'callout'); say(G, `${def.name}! Draw ${n} cards.`);
  } else if (def.kind === 'patience3') {
    const amt = 3 + bellBonus;
    for (const g of B.guests) if (!g.boss) g.patience = Math.min(g.maxPatience, g.patience + amt);
    fx(G, 'callout'); say(G, `Slow Lanterns. +${amt} patience to every guest.`);
  } else if (def.kind === 'coupon') {
    B.haggleMult = Math.max(B.haggleMult, 1.5);
    fx(G, 'haggle'); say(G, 'Golden Coupon! Next serve pays 50% more, no patience cost.');
  } else if (def.kind === 'broth2') {
    G.run.brothBonus += 2;
    fx(G, 'pot'); say(G, 'Broth Ladle: +2 Broth Base for your next successful cook.');
  } else if (def.kind === 'sample') {
    changeRep(G, 2);
    for (const g of B.guests) if (!g.boss) g.patience = Math.min(g.maxPatience, g.patience + 1);
    fx(G, 'callout'); say(G, 'Free Samples! +2 reputation, +1 patience to every guest.');
  } else if (def.kind === 'rush') {
    B.energy += 2;
    for (const g of B.guests) if (!g.boss) g.patience = Math.max(0, g.patience - 1);
    fx(G, 'haggle'); say(G, 'Rush Order! +2 Heat energy, patience -1.');
  } else if (def.kind === 'parade') {
    const amt = 2 + bellBonus;
    for (const g of B.guests) if (!g.boss) g.patience = Math.min(g.maxPatience, g.patience + amt);
    drawCards(G, 1);
    fx(G, 'callout'); say(G, `Street Parade! +${amt} patience to every guest, draw 1.`);
  } else if (def.kind === 'streak2') {
    G.run.streak = Math.min(5, (G.run.streak || 0) + 2);
    G.run.stats.bestStreak = Math.max(G.run.stats.bestStreak || 0, G.run.streak);
    drawCards(G, 1);
    fx(G, 'callout'); say(G, `Lantern Chain lit! Streak ${G.run.streak}/5, draw 1.`);
  } else if (def.kind === 'opening') {
    B.energy += 1;
    for (const g of B.guests) if (!g.boss) g.patience = Math.min(g.maxPatience, g.patience + 1);
    drawCards(G, 1);
    fx(G, 'callout'); say(G, 'Grand Opening! +1 Heat, +1 patience to every guest, draw 1.');
  } else if (def.kind === 'tipjar') {
    changeCoins(G, 8);
    for (const g of B.guests) if (!g.boss) g.patience = Math.max(0, g.patience - 1);
    fx(G, 'coin'); say(G, 'Tip Jar Rattle! +8 coins, patience -1.');
  }
  return true;
}

export function removeFromPot(G, potIndex) {
  const B = G.battle;
  if (!B || B.cookedDish) return false;
  const card = B.pot.splice(potIndex, 1)[0];
  if (!card) return false;
  B.hand.push(card); // back to hand, energy already spent stays spent
  fx(G, 'pot-out');
  return true;
}

function evaluatePot(G) {
  const B = G.battle;
  const pot = B.pot;
  let taste = 0;
  let heat = 0;
  const tags = new Set();
  let vegetarian = true;
  for (const card of pot) {
    const ing = INGREDIENTS[card.defId];
    taste += cardTaste(card);
    let h = cardHeat(card);
    if (card.defId === 'chili' && hasTool(G, 'charcoal-stove')) h *= 2;
    if (hasTool(G, 'stone-mortar') && ['garlic', 'ginger', 'peppercorn'].includes(card.defId)) h += 1;
    heat += h;
    for (const t of ing.tags) tags.add(t);
    if (ing.tags.includes('meat') || ing.tags.includes('seafood')) vegetarian = false;
  }
  // A pot that contains a recipe's full ingredient set becomes that dish (extra
  // ingredients still add their Taste and Heat). The richest matching recipe wins.
  const potCounts = new Map();
  for (const c of pot) potCounts.set(c.defId, (potCounts.get(c.defId) || 0) + 1);
  let recipe = null;
  let recipeKey = -Infinity;
  for (const r of RECIPES) {
    const need = new Map();
    for (const id of r.ingredients) need.set(id, (need.get(id) || 0) + 1);
    let contained = true;
    for (const [id, n] of need) {
      if ((potCounts.get(id) || 0) < n) { contained = false; break; }
    }
    if (!contained) continue;
    const key = (r.bonusTaste + r.bonusHeat) * 10 + r.ingredients.length;
    if (key > recipeKey) { recipeKey = key; recipe = r; }
  }
  if (recipe) {
    taste += recipe.bonusTaste;
    heat += recipe.bonusHeat;
    for (const t of recipe.tags) tags.add(t);
  }
  if (hasTool(G, 'copper-ladle')) taste += 1;
  if (hasTool(G, 'bamboo-steamer') && B.cooksThisBattle === 0) taste += 3;
  if (hasTool(G, 'mooncake-tin') && tags.has('sweet')) taste += 4;
  if (hasTool(G, 'chili-oil-pot') && tags.has('spicy')) heat += 2;
  if (hasTool(G, 'dragon-pepper-string') && tags.has('spicy')) taste += 2;
  return { recipe, taste, heat, tags, vegetarian };
}

export function cookPot(G) {
  const B = G.battle;
  if (!B || B.over || G.screen !== 'battle' || B.cookedDish) return null;
  if (!B.pot.length) { say(G, 'The wok is empty. Add ingredients first.'); fx(G, 'error'); return null; }
  const run = G.run;
  const ev = evaluatePot(G);
  let dish;
  if (ev.recipe) {
    const brothUsed = run.brothBonus;
    const taste = ev.taste + brothUsed;
    const score = Math.max(0, taste * ev.heat);
    dish = {
      recipeId: ev.recipe.id, name: ev.recipe.name, taste, heat: ev.heat, score,
      tags: ev.tags, vegetarian: ev.vegetarian, isMess: false, brothUsed,
    };
    run.brothBonus = 0;
    if (!G.codex.has(ev.recipe.id)) {
      G.codex.add(ev.recipe.id);
      say(G, `New recipe discovered: ${ev.recipe.name}! ${ev.recipe.blurb}`);
    }
    fx(G, 'cook-good');
  } else {
    const gain = 2 + (hasTool(G, 'spice-jar') ? 2 : 0) + (hasTool(G, 'silk-apron') ? 2 : 0);
    run.brothBonus += gain;
    const score = Math.max(0, ev.taste * ev.heat);
    dish = {
      recipeId: null, name: 'Big Mess', taste: ev.taste, heat: ev.heat, score,
      tags: ev.tags, vegetarian: ev.vegetarian, isMess: true, brothGain: gain,
    };
    B.messCount += 1;
    run.stats.messes += 1;
    fx(G, 'cook-mess');
    say(G, `A Big Mess! It becomes Broth Base: +${gain} Taste on your next successful cook.`);
    if (B.isBoss && B.bossKind === 'inspector') {
      changeRep(G, -3);
      say(G, 'The Inspector winces at the mess. -3 reputation!');
    } else if (modeOf(G) === 'challenge') {
      changeRep(G, -1);
      say(G, 'Rush Hour: the crowd boos the mess. -1 reputation (Broth Base still banked).');
    }
  }
  run.stats.cooked += 1;
  B.cooksThisBattle += 1;
  B.bestDish = Math.max(B.bestDish, dish.score);
  run.stats.bestDish = Math.max(run.stats.bestDish, dish.score);
  if (B.isBoss && B.bossKind === 'rival' && dish.score >= BOSS_TARGET.rival) B.rivalBeaten = true;
  B.lastCook = dish;
  B.cookedDish = dish;
  // Pot contents are consumed by the dish; move the physical cards to discard.
  for (const c of B.pot) B.discardPile.push(c);
  B.pot = [];
  fx(G, 'sizzle');
  return dish;
}

export function dishMatchesIntent(dish, guest) {
  if (!dish) return false;
  if (guest.boss) return true; // boss guests accept any dish; their global rules still apply
  switch (guest.intent) {
    case 'spicy': return dish.tags.has('spicy') || dish.heat >= 4;
    case 'vegetarian': return dish.vegetarian;
    case 'noodle': return dish.tags.has('noodle');
    case 'seafood': return dish.tags.has('seafood');
    case 'hearty': return dish.tags.has('hearty') || dish.score >= 20;
    case 'sweet': return dish.tags.has('sweet');
    case 'craving': return dish.recipeId === guest.cravingRecipeId;
    default: return false;
  }
}

export function estimateServeCoins(G, dish, guest) {
  const B = G.battle;
  const match = dishMatchesIntent(dish, guest);
  let coins = 2 + Math.floor(dish.score / 5);
  if (match) coins *= 2;
  else coins = Math.max(1, Math.ceil(coins / 2));
  if (match && guest.coinMult) coins *= guest.coinMult;
  if (guest.typeId === 'kid' && match) coins += 2;
  if (guest.typeId === 'worker' && match) coins += 1;
  coins = Math.floor(coins * (B ? B.haggleMult : 1));
  if (hasTool(G, 'lucky-cat')) coins = Math.floor(coins * 1.25);
  if (match && hasTool(G, 'jade-chopsticks')) coins += 3;
  if (match && hasTool(G, 'pearl-abacus')) coins += G.run.tools.length;
  if (match && (G.run.streak || 0) > 0) {
    const per = hasTool(G, 'grand-lantern-chain') ? 0.2 : 0.1;
    coins = Math.floor(coins * (1 + per * Math.min(5, G.run.streak)));
  }
  if (modeOf(G) === 'challenge') coins = Math.floor(coins * 1.5);
  if (modeOf(G) === 'endless') coins = Math.floor(coins * (1 + 0.1 * loopOf(G.run.watch)));
  return { coins, match };
}

export function serveGuest(G, guestIndex) {
  const B = G.battle;
  if (!B || B.over || !B.cookedDish) return false;
  const guest = B.guests[guestIndex];
  if (!guest) return false;
  const run = G.run;
  const dish = B.cookedDish;
  const { coins, match } = estimateServeCoins(G, dish, guest);
  changeCoins(G, coins);

  const criticCounts = !(B.isBoss && B.bossKind === 'critic') || dish.score >= BOSS_TARGET.critic;
  // Snapshot for the shell's serve animation before the guest leaves the queue.
  B.lastServe = {
    guestIndex, guestName: guest.name, boss: !!guest.boss, match, coins,
    dishName: dish.name, score: dish.score, isMess: dish.isMess,
    recipeId: dish.recipeId, stormed: !match && !guest.boss && guest.patience - 2 <= 0,
  };
  B.cookedDish = null;
  B.haggleMult = 1;
  fx(G, 'serve');
  fx(G, 'coin');

  if (match) {
    run.streak = Math.min(5, (run.streak || 0) + 1);
    run.stats.bestStreak = Math.max(run.stats.bestStreak || 0, run.streak);
    if (hasTool(G, 'ginger-tea-kettle')) {
      for (const g of B.guests) if (g !== guest && !g.boss) g.patience = Math.min(g.maxPatience, g.patience + 1);
    }
    if (!guest.boss) {
      changeRep(G, 1);
      run.stats.served += 1;
    }
    if (criticCounts) B.servedCount += 1;
    else say(G, `The Grand Critic barely touches it: ${dish.score} is below ${BOSS_TARGET.critic}. It does not count.`);
    if (guest.typeId === 'inspector-guest' && dish.isMess) {
      changeRep(G, -2);
      say(G, `Served ${dish.name} to the Inspector: +${coins} coins, but he notes the mess. -2 reputation.`);
    } else {
      say(G, `Served ${dish.name} (${dish.taste} x ${dish.heat} = ${dish.score}) to ${guest.name}: +${coins} coins${guest.boss ? '' : ', +1 reputation'}.`);
    }
    B.guests.splice(guestIndex, 1);
    if (!guest.boss && !B.over) {
      if (B.servedCount < B.quota) B.guests.push(spawnGuest(G));
    } else if (guest.boss && !B.over) {
      // The boss guest returns for the next course until the battle is actually won
      // (quota met, and for the Rival Chef his signature score beaten).
      const rivalPending = B.bossKind === 'rival' && !B.rivalBeaten;
      if (B.servedCount < B.quota || rivalPending) B.guests.push(bossGuest(G));
    }
  } else {
    run.streak = 0;
    guest.patience = Math.max(0, guest.patience - 2);
    say(G, `${guest.name} wanted ${guest.intentLabel || 'something else'}... +${coins} coins, patience -2.`);
    if (guest.patience <= 0) {
      stormOff(G, guestIndex);
    }
  }
  checkBattleEnd(G);
  return true;
}

function stormOff(G, guestIndex) {
  const B = G.battle;
  const guest = B.guests[guestIndex];
  if (!guest || guest.boss) return;
  B.lastStorm = { guestIndex, guestName: guest.name };
  B.guests.splice(guestIndex, 1);
  G.run.stats.guestsLost += 1;
  G.run.streak = 0;
  const loss = angryLoss(G);
  changeRep(G, -loss);
  fx(G, 'angry');
  say(G, `${guest.name} stormed off hungry! -${loss} reputation.`);
  if (B.servedCount < B.quota) B.guests.push(spawnGuest(G));
}

export function endTurn(G) {
  const B = G.battle;
  if (!B || B.over || G.screen !== 'battle') return;
  // Discard hand and any unserved dish; the pot (raw ingredients) stays on the stove.
  for (const c of B.hand) B.discardPile.push(c);
  B.hand = [];
  if (B.cookedDish) {
    say(G, 'The unserved dish went cold and was binned.');
    B.cookedDish = null;
  }
  B.haggleMult = 1;
  // Patience drains.
  for (let i = B.guests.length - 1; i >= 0; i -= 1) {
    const g = B.guests[i];
    if (g.boss) continue;
    g.patience -= 1;
    if (g.patience <= 0) stormOff(G, i);
  }
  if (G.screen === 'lose') return;
  if (B.isBoss && B.bossKind === 'critic') {
    B.turnsLeft -= 1;
    if (B.turnsLeft <= 0 && B.servedCount < B.quota) {
      fx(G, 'boss-fail');
      say(G, 'Time runs out. The Grand Critic closes the notebook...');
      endBattle(G, false);
      G.screen = 'lose';
      fx(G, 'lose');
      return;
    }
  }
  B.turn += 1;
  B.energy = B.maxEnergy;
  drawCards(G, handSize(G));
  fx(G, 'turn');
}

function checkBattleEnd(G) {
  const B = G.battle;
  if (!B || B.over) return;
  if (G.screen === 'lose') { B.over = true; return; }
  if (B.servedCount >= B.quota) {
    if (B.isBoss && B.bossKind === 'rival' && !B.rivalBeaten) {
      // quota met but the rival was not out-scored: battle not won yet, keep serving
      return;
    }
    endBattle(G, true);
  }
}

export function endBattle(G, won) {
  const B = G.battle;
  if (!B) return;
  B.over = true;
  B.won = won;
  const run = G.run;
  if (won) {
    run.stats.battlesWon += 1;
    const bonus = (B.isBoss ? 15 : 5 + actOf(run.watch) * 2) + (hasTool(G, 'red-envelope') ? 10 : 0);
    changeCoins(G, bonus);
    fx(G, won ? 'battle-win' : 'battle-lose');
    say(G, B.isBoss ? 'Boss served! The market erupts. Choose a reward.' : 'Battle cleared! Choose a market reward.');
    G.market = { offers: genOffers(G), fromBattle: true, title: B.isBoss ? 'Boss Reward Market' : 'After-Battle Market' };
    G.screen = 'market';
  } else {
    if (B.isBoss && B.bossKind === 'rival') changeRep(G, -4);
    fx(G, 'battle-lose');
    G.battle = null;
    if (G.screen !== 'lose') completeNode(G);
  }
}

function advanceAfterBoss(G) {
  const run = G.run;
  G.battle = null;
  run.completed.add(run.currentNodeId);
  run.visitedOrder.push(run.currentNodeId);
  if (run.watch >= 3 && modeOf(G) !== 'endless') {
    G.screen = 'win';
    fx(G, 'win');
    const score = scoreRun(G);
    if (score > G.best) G.best = score;
    say(G, `The Grand Critic rises and applauds. Final score ${score} — ${gradeFor(score)}!`);
    return;
  }
  run.watch += 1;
  run.map = genMap(G, run.watch);
  run.currentNodeId = null;
  G.screen = 'map';
  fx(G, 'watch');
  if (modeOf(G) === 'endless' && run.watch > 3) {
    say(G, `Endless loop ${loopOf(run.watch) + 1}: Watch ${run.watch} begins. Bigger quotas, thinner patience, score ${scoreRun(G)} so far.`);
  } else {
    say(G, `Watch ${run.watch} of 3 begins. A new map, hungrier guests.`);
  }
}

// ---------------------------------------------------------------- helpers for UI / tests

export function cardView(card) {
  const special = isSpecial(card.defId);
  const def = special ? SPECIAL_CARDS[card.defId] : INGREDIENTS[card.defId];
  return {
    uid: card.uid,
    defId: card.defId,
    name: cardName(card),
    upgraded: card.upgraded,
    special,
    kind: special ? def.kind : 'ingredient',
    cost: special ? def.cost : 1,
    taste: cardTaste(card),
    heat: cardHeat(card),
    tags: special ? [] : def.tags,
    icon: special ? (def.icon || 'lantern') : def.icon,
    color: special ? '#f59e0b' : def.color,
    desc: special ? def.desc : def.tags.join(' · '),
  };
}

export function potView(G) {
  const B = G.battle;
  if (!B) return [];
  return B.pot.map(cardView);
}

export function dishPreview(G) {
  const B = G.battle;
  if (!B || !B.pot.length) return null;
  const ev = evaluatePot(G);
  const recipe = ev.recipe;
  const taste = ev.taste + (recipe ? G.run.brothBonus : 0);
  return {
    recipeName: recipe ? recipe.name : 'Big Mess?',
    taste, heat: ev.heat, score: taste * ev.heat, isRecipe: !!recipe,
    // extra fields for the UI's match readout (tags/vegetarian/recipeId let the
    // renderer ask dishMatchesIntent about the live preview without duplicating rules)
    recipeId: recipe ? recipe.id : null,
    tags: ev.tags,
    vegetarian: ev.vegetarian,
  };
}

export { COUNTS, INGREDIENTS, MODES, SPECIAL_CARDS, RECIPES, INTENTS };
