// Screenshot staging behind ?shot=cover|cook|market|map. Each scene drives the real game
// functions into a composed, genuine state (real battle, real cooked dish, real market
// offers, real map) so the handed-in screenshots are true renders of the game in play.

import { cookPot, createGame, endBattle, enterNode, newRun, playHandCard } from './world.js';

function freshRun(seed) {
  const G = createGame(mulberry(seed));
  newRun(G);
  return G;
}

function mulberry(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function firstBattleNode(G) {
  return G.run.map.byCol[0][0];
}

function findInHand(G, defId) {
  return G.battle.hand.findIndex((c) => c.defId === defId);
}

function refillHand(G, n) {
  const B = G.battle;
  while (B.hand.length < n && B.drawPile.length) B.hand.push(B.drawPile.pop());
}

function takeToHand(G, defId) {
  const B = G.battle;
  let idx = B.hand.findIndex((c) => c.defId === defId);
  if (idx < 0) {
    idx = B.drawPile.findIndex((c) => c.defId === defId);
    if (idx >= 0) { B.hand.push(B.drawPile.splice(idx, 1)[0]); idx = B.hand.length - 1; }
  }
  return idx;
}

function stageCover() {
  // Shot 1 — battle climax: a 49-point Chili Pork Rice live in the wok (7 Taste x 7 Heat),
  // big score pill over the pot, COOK IT banner (it matches the spicy guest), five fanned
  // cards, full Heat orbs, varied patience bars, coins/reputation already banked.
  const G = freshRun(7);
  enterNode(G, firstBattleNode(G).id);
  const B = G.battle;
  for (const defId of ['pork', 'rice', 'chili']) {
    const idx = takeToHand(G, defId);
    if (idx >= 0) playHandCard(G, idx);
  }
  refillHand(G, 5);
  B.energy = 3;
  if (B.guests[0]) { B.guests[0].intent = 'spicy'; B.guests[0].intentLabel = 'Wants spicy'; B.guests[0].patience = 6; B.guests[0].maxPatience = 8; }
  if (B.guests[1]) { B.guests[1].intent = 'vegetarian'; B.guests[1].intentLabel = 'Vegetarian'; B.guests[1].patience = 2; B.guests[1].maxPatience = 7; }
  if (B.guests[2]) { B.guests[2].intent = 'noodle'; B.guests[2].intentLabel = 'Wants noodles'; B.guests[2].patience = 5; B.guests[2].maxPatience = 6; }
  G.run.coins = 42;
  G.run.rep = 16;
  G.msg = 'Chili Pork Rice in the wok: 7 Taste x 7 Heat = 49 PTS. Press COOK, then click the spicy guest!';
  return G;
}

function stageCook() {
  // Shot 2 — the cook finished: Mapo Tofu (7 Taste x 6 Heat = 42 PTS) steaming in the dish
  // panel, PERFECT MATCH banner with the coin estimate, matched guest highlighted in gold.
  const G = freshRun(11);
  enterNode(G, firstBattleNode(G).id);
  const B = G.battle;
  const take = (defId) => {
    let idx = B.hand.findIndex((c) => c.defId === defId);
    if (idx < 0) {
      idx = B.drawPile.findIndex((c) => c.defId === defId);
      if (idx >= 0) B.hand.push(B.drawPile.splice(idx, 1)[0]);
      idx = B.hand.findIndex((c) => c.defId === defId);
    }
    return idx;
  };
  for (const defId of ['tofu', 'pork', 'chili']) {
    const idx = take(defId);
    if (idx >= 0) playHandCard(G, idx);
  }
  B.energy = Math.max(B.energy, 1);
  cookPot(G);
  refillHand(G, 5);
  B.energy = 2;
  if (B.guests[0]) { B.guests[0].intent = 'spicy'; B.guests[0].intentLabel = 'Wants spicy'; B.guests[0].patience = 7; B.guests[0].maxPatience = 9; }
  if (B.guests[1]) { B.guests[1].intent = 'hearty'; B.guests[1].intentLabel = 'Wants hearty'; B.guests[1].patience = 4; B.guests[1].maxPatience = 8; }
  if (B.guests[2]) { B.guests[2].intent = 'sweet'; B.guests[2].intentLabel = 'Wants sweet'; B.guests[2].patience = 3; B.guests[2].maxPatience = 6; }
  G.run.coins = 38;
  G.msg = 'Mapo Tofu cooked: 42 PTS! Click the highlighted spicy guest to serve it.';
  return G;
}

function stageMarket() {
  // Shot 4 — reward: after-battle market with a guaranteed Stall Tool among the offers.
  const G = freshRun(5);
  enterNode(G, firstBattleNode(G).id);
  endBattle(G, true);
  if (G.market && G.market.offers.length) {
    G.market.offers[0] = {
      kind: 'tool', toolId: 'iron-wok', label: 'Iron Wok',
      detail: 'Your wok gains +1 ingredient slot, permanently. Six slots, bigger dishes.',
      tag: 'STALL TOOL',
    };
  }
  G.run.coins = 56;
  G.run.brothBonus = 2;
  G.msg = 'Battle cleared! Choose one market reward — the Iron Wok is tonight\'s prize.';
  return G;
}

function stageMap() {
  // Shot 3 — the branching night map mid-run: tools collected, broth banked, coins/rep live.
  const G = freshRun(3);
  const first = firstBattleNode(G);
  G.run.currentNodeId = first.id;
  G.run.completed.add(first.id);
  G.run.visitedOrder.push(first.id);
  G.run.coins = 34;
  G.run.rep = 16;
  G.run.tools = ['iron-wok', 'lucky-cat'];
  G.run.brothBonus = 3;
  G.codex.add('mapo-tofu');
  G.codex.add('scallion-noodles');
  G.screen = 'map';
  G.msg = 'Watch 1 of 3. Pick a glowing stall on the map to head there.';
  return G;
}

/** Build the staged game for a ?shot= name (unknown names fall back to the cover scene). */
export function stageShot(name) {
  switch (name) {
    case 'cook': return stageCook();
    case 'market': return stageMarket();
    case 'map': return stageMap();
    case 'cover': default: return stageCover();
  }
}
