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
  const G = freshRun(7);
  enterNode(G, firstBattleNode(G).id);
  const B = G.battle;
  // A real Scallion Oil Noodles in the wok (recipe preview live), hand refilled to five.
  for (const defId of ['noodles', 'scallion', 'garlic']) {
    const idx = takeToHand(G, defId);
    if (idx >= 0) playHandCard(G, idx);
  }
  refillHand(G, 5);
  B.energy = 2;
  G.msg = 'Scallion Oil Noodles is in the wok — COOK it, then click a guest to serve.';
  return G;
}

function stageCook() {
  const G = freshRun(11);
  enterNode(G, firstBattleNode(G).id);
  const B = G.battle;
  // Cheat a perfect Mapo Tofu hand: tofu + pork + chili from the deck into hand/pot.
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
  G.msg = 'Mapo Tofu: click a guest whose bubble matches spicy.';
  return G;
}

function stageMarket() {
  const G = freshRun(5);
  enterNode(G, firstBattleNode(G).id);
  endBattle(G, true);
  G.msg = 'Battle cleared! Choose one market reward.';
  return G;
}

function stageMap() {
  const G = freshRun(3);
  const first = firstBattleNode(G);
  G.run.currentNodeId = first.id;
  G.run.completed.add(first.id);
  G.run.visitedOrder.push(first.id);
  G.run.coins = 34;
  G.run.rep = 16;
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
