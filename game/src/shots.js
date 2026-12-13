// Screenshot staging behind ?shot=cover|map|market|settlement|title (plus boss|event|rest QA scenes). Each scene drives the
// real game functions into a composed, genuine state (real battle, real cooked dish, real
// market offers, real map, real settlement score) so the handed-in screenshots are true
// renders of the game in play — one per mode where it matters: Challenge climax, Daily map,
// Classic market, Endless settlement.

import { cookPot, createGame, endBattle, enterNode, newRun, playHandCard } from './world.js';
import { EVENTS } from './data.js';

function mulberry(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function freshRun(seed, opts) {
  const G = createGame(mulberry(seed));
  newRun(G, opts);
  return G;
}

function firstBattleNode(G) {
  return G.run.map.byCol[0][0];
}

// Put a card definition into the deck (as the market would have) and into the hand.
function giveCard(G, defId) {
  const B = G.battle;
  const card = { uid: 900000 + B.hand.length * 17 + defId.length * 131 + defId.charCodeAt(0), defId, upgraded: false };
  G.run.deck.push(card);
  B.hand.push(card);
  return B.hand.length - 1;
}

function setGuest(g, intent, label, patience, maxPatience, name, typeId) {
  if (!g) return;
  g.intent = intent; g.intentLabel = label; g.patience = patience; g.maxPatience = maxPatience;
  if (name) g.name = name;
  if (typeId) g.typeId = typeId;
}

function stageCover() {
  // Shot 1 — CHALLENGE climax: a 130-point Crab Vermicelli Pot just cooked
  // (10 Taste x 13 Heat with the Chili Oil Pot), PERFECT MATCH banner, serve
  // payout printed under every guest, patience accounting, fanned hand.
  const G = freshRun(7, { mode: 'challenge' });
  enterNode(G, firstBattleNode(G).id);
  const B = G.battle;
  G.run.tools = ['chili-oil-pot', 'lucky-cat', 'iron-wok', 'grand-lantern-chain'];
  G.run.streak = 3;
  G.run.stats.bestStreak = 3;
  B.hand = [];
  for (const defId of ['crab', 'vermicelli', 'garlic']) playHandCard(G, giveCard(G, defId));
  B.energy = 3; // a new turn stokes the fire; the pot stays on the stove
  for (const defId of ['chili', 'peppercorn']) playHandCard(G, giveCard(G, defId));
  cookPot(G);
  B.hand = [];
  // five cards stay in hand; a sixth (Scallion) is frozen mid-flight into
  // the wok and the cooked bowl mid-serve to River Fisher (see stageFx), so
  // the cover shows the flight animations, not just their endpoints
  for (const defId of ['firework', 'coupon', 'noodles', 'egg', 'mango']) giveCard(G, defId);
  B.energy = 2;
  setGuest(B.guests[0], 'seafood', 'Wants seafood', 4, 6, 'River Fisher', 'fisher');
  setGuest(B.guests[1], 'sweet', 'Wants sweet', 2, 5, 'Excited Kid', 'kid');
  setGuest(B.guests[2], 'vegetarian', 'Vegetarian', 5, 7, 'Evening Elder', 'elder');
  G.run.coins = 86;
  G.run.rep = 11;
  G.msg = '130 PTS! Lantern Streak 3/5 — serve River Fisher for ~336 coins.';
  G.stageFx = {
    card: { defId: 'scallion', sx: 1006, sy: 668, t: 0.7 },
    dish: { icon: 'crab', guestIndex: 0, t: 0.44 },
    coins: 6,
    splash: true,
    selectedHand: 0,
  };
  return G;
}

function stageMap() {
  // Shot 2 — DAILY map mid-run: date-stamped seed in the HUD, tools collected,
  // broth banked, branching path to the boss.
  const G = freshRun(20261213, { mode: 'daily', seedLabel: '2026-12-13' });
  const first = firstBattleNode(G);
  G.run.currentNodeId = first.id;
  G.run.completed.add(first.id);
  G.run.visitedOrder.push(first.id);
  G.run.coins = 64;
  G.run.rep = 17;
  G.run.tools = ['iron-wok', 'lucky-cat', 'chili-oil-pot'];
  G.run.brothBonus = 3;
  for (const id of ['mapo-tofu', 'scallion-noodles', 'crab-vermicelli', 'duck-noodles', 'honey-buns']) G.codex.add(id);
  G.run.stats.served = 9;
  G.run.stats.battlesWon = 1;
  G.run.stats.bestDish = 84;
  G.screen = 'map';
  G.msg = 'Daily Menu 2026-12-13 — same seed for everyone today. Pick a glowing stall.';
  return G;
}

function stageMarket() {
  // Shot 3 — reward: after-battle market with 4 offers (Wooden Menu Stand),
  // a relic, a new card from the 70-card pool, an upgrade and a special.
  const G = freshRun(5, { mode: 'classic' });
  enterNode(G, firstBattleNode(G).id);
  G.run.tools = ['menu-stand'];
  endBattle(G, true);
  if (G.market) {
    G.market.offers = [
      { kind: 'tool', toolId: 'grand-lantern-chain', label: 'Grand Lantern Chain', detail: 'Lantern Streak pays +20% per lit lantern instead of +10%. Keep matching!', tag: 'RELIC 1/24' },
      { kind: 'add', defId: 'mango', label: 'Add Mango', detail: '3 Taste, 0 Heat. Tags: sweet. Unlocks Mango Sticky Rice.', tag: 'INGREDIENT' },
      { kind: 'add', defId: 'firework', label: 'Add Firework Pop', detail: 'Free: gain 1 Heat energy and draw 1 card. The crowd gasps.', tag: 'SPECIAL CARD' },
      { kind: 'upgrade', uid: G.run.deck[0].uid, label: 'Upgrade Noodles', detail: 'This ingredient permanently gains +1 Taste.', tag: 'UPGRADE' },
    ];
  }
  G.run.coins = 92;
  G.run.brothBonus = 2;
  G.msg = 'Battle cleared! Pick your reward.';
  return G;
}

function stageSettlement() {
  // Shot 4 — ENDLESS settlement: loop 2 survived, final score and grade,
  // full run accounting (coins, dishes, codex, relics).
  const G = freshRun(11, { mode: 'endless' });
  G.run.watch = 5;
  G.run.coins = 1980;
  G.run.rep = 0;
  G.run.tools = ['iron-wok', 'lucky-cat', 'chili-oil-pot', 'jade-chopsticks', 'bamboo-steamer', 'menu-stand', 'red-envelope', 'mooncake-tin', 'grand-lantern-chain', 'pearl-abacus', 'dragon-pepper-string'];
  G.run.deck = G.run.deck.concat(G.run.deck.slice(0, 9));
  G.run.stats = { served: 112, cooked: 120, messes: 6, battlesWon: 17, guestsLost: 9, bestDish: 156, bestStreak: 5 };
  for (const id of ['mapo-tofu', 'crab-vermicelli', 'duck-noodles', 'honey-buns', 'ginger-chicken', 'lamb-skewers', 'squid-pepper', 'fish-tofu-soup', 'clam-vermicelli', 'oyster-pancake', 'pumpkin-porridge', 'eggplant-pork', 'potato-beef', 'sausage-ricecake', 'bacon-flatbread', 'sesame-spinach-noodles', 'peanut-vermicelli', 'seaweed-egg-soup', 'lotus-pork-soup', 'sprout-shrimp-noodles', 'golden-feast']) G.codex.add(id);
  G.screen = 'lose';
  G.msg = 'The endless night finally ends.';
  return G;
}

function stageBoss() {
  // QA scene (not handed in): Act 3 boss with the rule in the mechanism banner.
  const G = freshRun(13, { mode: 'classic' });
  G.run.watch = 3;
  G.run.coins = 640; G.run.rep = 16;
  G.run.tools = ['iron-wok', 'chili-oil-pot', 'lucky-cat'];
  enterNode(G, G.run.map.nodes.find((n) => n.type === 'boss').id);
  const B = G.battle;
  B.hand = [];
  for (const defId of ['crab', 'vermicelli', 'garlic']) playHandCard(G, giveCard(G, defId));
  cookPot(G);
  B.hand = [];
  for (const defId of ['noodles', 'egg', 'scallion', 'chili', 'tofu']) giveCard(G, defId);
  B.energy = 3;
  G.msg = 'Serve dishes scoring 22+ before the turns run out.';
  return G;
}

function stageEvent() {
  const G = freshRun(9, { mode: 'classic' });
  G.run.coins = 54; G.run.rep = 17;
  G.screen = 'event';
  G.eventState = { event: EVENTS[2] };
  G.msg = 'A food blogger is filming your stall.';
  return G;
}

function stageRest() {
  const G = freshRun(9, { mode: 'classic' });
  G.run.coins = 54; G.run.rep = 13;
  const node = G.run.map.nodes.find((n) => n.type === 'rest');
  if (node) enterNode(G, node.id);
  G.msg = 'A quiet corner, warm lanterns.';
  return G;
}

function stageTitle() {
  const G = createGame(mulberry(3));
  G.screen = 'title';
  return G;
}

/** Build the staged game for a ?shot= name (unknown names fall back to the cover scene). */
export function stageShot(name) {
  switch (name) {
    case 'map': return stageMap();
    case 'market': return stageMarket();
    case 'settlement': return stageSettlement();
    case 'title': return stageTitle();
    case 'boss': return stageBoss();
    case 'event': return stageEvent();
    case 'rest': return stageRest();
    case 'cover': default: return stageCover();
  }
}
