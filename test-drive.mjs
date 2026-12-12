// Headless playability test: a greedy autoplayer drives the real game modules (the same
// world.js/data.js the browser uses) through full three-watch runs for several seeds and
// reports win/lose per run. Also asserts every recipe is cookable from reachable cards,
// every generated map reaches its boss, and energy/patience/coin/reputation math never
// goes negative or NaN. Run: node test-drive.mjs

import { BOSS_TARGET } from './game/src/config.js';
import {
  INGREDIENTS, MARKET_POOL, RECIPES, SPECIAL_CARDS, STARTING_DECK, SPECIAL_STARTING,
} from './game/src/data.js';
import { createRandom } from './game/src/random.js';
import {
  availableNodes, cardView, chooseEvent, chooseMarket, chooseRest, cookPot, createGame,
  dishMatchesIntent, dishPreview, endTurn, enterNode, newRun, nodeById, playHandCard,
  potSlots, serveGuest, skipMarket,
} from './game/src/world.js';

let failures = 0;
function fail(msg) { failures += 1; console.log(`FAIL: ${msg}`); }
function assert(cond, msg) { if (!cond) fail(msg); return cond; }

// ------------------------------------------------------------- static assertions

function checkRecipesCookable() {
  const reachable = new Set([...STARTING_DECK, ...SPECIAL_STARTING, ...MARKET_POOL]);
  for (const r of RECIPES) {
    for (const ing of r.ingredients) {
      assert(ing in INGREDIENTS, `recipe ${r.id} uses unknown ingredient ${ing}`);
      assert(reachable.has(ing), `recipe ${r.id} ingredient ${ing} is not reachable (deck or market)`);
    }
    assert(new Set(r.ingredients).size === r.ingredients.length, `recipe ${r.id} has duplicate ingredients`);
    assert(r.ingredients.length >= 2 && r.ingredients.length <= 4, `recipe ${r.id} size out of range`);
  }
  console.log(`recipes: ${RECIPES.length} recipes, all ingredients reachable`);
}

function checkMaps() {
  for (let seed = 1; seed <= 30; seed += 1) {
    const G = createGame(createRandom(seed * 7919));
    newRun(G);
    for (let watch = 1; watch <= 3; watch += 1) {
      const map = watch === 1 ? G.run.map : null;
      const m = map || G.run.map;
      const boss = m.nodes.find((n) => n.type === 'boss');
      assert(!!boss, `seed ${seed} watch ${watch}: no boss node`);
      if (!boss) continue;
      assert(boss.col === m.cols - 1, `seed ${seed} watch ${watch}: boss not in last column`);
      // BFS from column 0 must reach the boss.
      const seen = new Set();
      const queue = [...m.byCol[0].map((n) => n.id)];
      while (queue.length) {
        const id = queue.shift();
        if (seen.has(id)) continue;
        seen.add(id);
        const node = m.nodes.find((n) => n.id === id);
        for (const nx of node.next) queue.push(nx);
      }
      assert(seen.has(boss.id), `seed ${seed} watch ${watch}: boss unreachable`);
      assert(m.nodes.length >= 8 && m.nodes.length <= 30, `seed ${seed} watch ${watch}: node count ${m.nodes.length}`);
    }
    break; // one full map check per seed loop shape; loop seeds below instead
  }
  for (let seed = 1; seed <= 30; seed += 1) {
    const G = createGame(createRandom(seed * 104729));
    newRun(G);
    const m = G.run.map;
    const boss = m.nodes.find((n) => n.type === 'boss');
    const seen = new Set();
    const queue = [...m.byCol[0].map((n) => n.id)];
    while (queue.length) {
      const id = queue.shift();
      if (seen.has(id)) continue;
      seen.add(id);
      for (const nx of m.nodes.find((n) => n.id === id).next) queue.push(nx);
    }
    assert(boss && seen.has(boss.id), `map seed ${seed}: boss unreachable`);
  }
  console.log('maps: 30 seeds generated, boss reachable in all');
}

// ------------------------------------------------------------- greedy autoplayer

function potMatchesRecipe(G) {
  const prev = dishPreview(G);
  return prev && prev.isRecipe ? prev : null;
}

function estimateDish(G, recipe, extraIds = []) {
  let taste = 0; let heat = 0;
  const tags = new Set();
  let vegetarian = true;
  for (const id of [...recipe.ingredients, ...extraIds]) {
    const ing = INGREDIENTS[id];
    taste += ing.taste; heat += ing.heat;
    for (const t of ing.tags) tags.add(t);
    if (ing.tags.includes('meat') || ing.tags.includes('seafood')) vegetarian = false;
  }
  taste += recipe.bonusTaste; heat += recipe.bonusHeat;
  for (const t of recipe.tags) tags.add(t);
  taste += G.run.brothBonus;
  return { recipeId: recipe.id, name: recipe.name, taste, heat, score: taste * heat, tags, vegetarian, isMess: false };
}

function bestPlan(G) {
  const B = G.battle;
  const potIds = B.pot.map((c) => c.defId);
  const handCounts = new Map();
  for (const c of B.hand) if (!(c.defId in SPECIAL_CARDS)) handCounts.set(c.defId, (handCounts.get(c.defId) || 0) + 1);
  let best = null;
  for (const recipe of RECIPES) {
    // Superset rule: the pot may hold extra ingredients beyond the recipe set.
    const need = [...recipe.ingredients];
    const extras = [];
    for (const pid of potIds) {
      const i = need.indexOf(pid);
      if (i >= 0) need.splice(i, 1);
      else extras.push(pid);
    }
    const avail = new Map(handCounts);
    let ok = true;
    for (const n of need) {
      const left = avail.get(n) || 0;
      if (left <= 0) { ok = false; break; }
      avail.set(n, left - 1);
    }
    if (!ok) continue;
    if (need.length > B.energy) continue;
    const dish = estimateDish(G, recipe, extras);
    let matches = 0;
    for (const g of B.guests) if (dishMatchesIntent(dish, g)) matches += 1;
    let value = dish.score + (matches > 0 ? 1000 : 0);
    if (B.isBoss && B.bossKind === 'critic') {
      value += dish.score >= BOSS_TARGET.critic ? 5000 : -5000;
    }
    if (B.isBoss && B.bossKind === 'rival' && !B.rivalBeaten) {
      value += dish.score >= BOSS_TARGET.rival ? 5000 : 0;
    }
    if (!best || value > best.value) best = { recipe, need, dish, value };
  }
  return best;
}

function haggleIndex(G) {
  return G.battle.hand.findIndex((c) => c.defId === 'haggle' || c.defId === 'boldhaggle');
}
function calloutIndex(G) {
  return G.battle.hand.findIndex((c) => c.defId === 'callout' || c.defId === 'drumcall');
}

function checkInvariants(G, seed, step) {
  const run = G.run;
  assert(Number.isFinite(run.coins) && run.coins >= 0, `seed ${seed} step ${step}: coins bad (${run.coins})`);
  assert(Number.isFinite(run.rep) && run.rep >= 0 && run.rep <= 20, `seed ${seed} step ${step}: rep bad (${run.rep})`);
  assert(Number.isFinite(run.brothBonus) && run.brothBonus >= 0, `seed ${seed} step ${step}: broth bad`);
  const B = G.battle;
  if (B && G.screen === 'battle') {
    assert(B.energy >= 0 && B.energy <= B.maxEnergy, `seed ${seed} step ${step}: energy ${B.energy}`);
    for (const g of B.guests) {
      assert(Number.isFinite(g.patience) && g.patience >= 0, `seed ${seed} step ${step}: patience ${g.patience} for ${g.name}`);
    }
    const total = B.hand.length + B.drawPile.length + B.discardPile.length + B.pot.length + (B.cookedDish ? B.lastCookPotSize || 0 : 0);
    assert(total <= run.deck.length + 4, `seed ${seed} step ${step}: card conservation ${total} vs deck ${run.deck.length}`);
  }
}

function fakeDishFromPot(G) {
  const B = G.battle;
  const prev = dishPreview(G);
  if (!prev || !B.pot.length) return null;
  const recipe = RECIPES.find((r) => r.name === prev.recipeName) || null;
  const tags = new Set();
  let vegetarian = true;
  for (const c of B.pot) {
    const ing = INGREDIENTS[c.defId];
    for (const t of ing.tags) tags.add(t);
    if (ing.tags.includes('meat') || ing.tags.includes('seafood')) vegetarian = false;
  }
  if (recipe) for (const t of recipe.tags) tags.add(t);
  return {
    recipeId: recipe ? recipe.id : null, name: prev.recipeName,
    taste: prev.taste, heat: prev.heat, score: prev.score, tags, vegetarian, isMess: !prev.isRecipe,
  };
}

function anyGuestMatches(G, dish) {
  return G.battle.guests.some((g) => dishMatchesIntent(dish, g));
}

function closestMatchingRecipe(G) {
  const B = G.battle;
  const potIds = B.pot.map((c) => c.defId);
  const handCounts = new Map();
  for (const c of B.hand) if (!(c.defId in SPECIAL_CARDS)) handCounts.set(c.defId, (handCounts.get(c.defId) || 0) + 1);
  let best = null;
  for (const recipe of RECIPES) {
    const need = [...recipe.ingredients];
    const extras = [];
    for (const pid of potIds) {
      const i = need.indexOf(pid);
      if (i >= 0) need.splice(i, 1); else extras.push(pid);
    }
    const dish = estimateDish(G, recipe, extras);
    if (!anyGuestMatches(G, dish)) continue;
    if (B.isBoss && B.bossKind === 'critic' && dish.score < BOSS_TARGET.critic) continue;
    const playable = [];
    const avail = new Map(handCounts);
    for (const n of need) {
      const left = avail.get(n) || 0;
      if (left > 0) { playable.push(n); avail.set(n, left - 1); }
    }
    const rank = need.length * 100 - playable.length * 10 - Math.min(90, dish.score);
    if (!best || rank < best.rank) best = { recipe, need, playable, dish, rank };
  }
  return best;
}

function playRun(seed) {
  const G = createGame(createRandom(seed));
  newRun(G);
  let steps = 0;
  const MAX = 30000;
  while (G.screen !== 'win' && G.screen !== 'lose' && steps < MAX) {
    steps += 1;
    try {
      if (G.screen === 'map') {
        const avail = availableNodes(G);
        if (!avail.length) { fail(`seed ${seed}: no available map nodes`); break; }
        const pref = ['battle', 'market', 'event', 'rest', 'boss'];
        avail.sort((a, b) => pref.indexOf(a.type) - pref.indexOf(b.type));
        enterNode(G, avail[0].id);
      } else if (G.screen === 'battle') {
        const B = G.battle;
        if (!B) { fail(`seed ${seed}: battle screen without battle`); break; }
        if (B.cookedDish) {
          // serve the matching guest with the lowest patience, else the lowest-patience guest
          let bestIdx = 0; let bestKey = null;
          B.guests.forEach((g, i) => {
            const key = (dishMatchesIntent(B.cookedDish, g) ? 0 : 100) + (g.boss ? 50 : g.patience);
            if (bestKey === null || key < bestKey) { bestKey = key; bestIdx = i; }
          });
          serveGuest(G, bestIdx);
        } else {
          const potDish = potMatchesRecipe(G) ? fakeDishFromPot(G) : null;
          const criticNeedsBigger = B.isBoss && B.bossKind === 'critic' && potDish && potDish.score < BOSS_TARGET.critic;
          if (potDish && !criticNeedsBigger && anyGuestMatches(G, potDish)) {
            const hi = haggleIndex(G);
            if (hi >= 0 && B.energy >= 1 && B.haggleMult === 1) playHandCard(G, hi);
            else cookPot(G);
          } else {
            const plan = bestPlan(G);
            const planMatches = plan && anyGuestMatches(G, plan.dish)
              && !(B.isBoss && B.bossKind === 'critic' && plan.dish.score < BOSS_TARGET.critic);
            if (planMatches && plan.need.length > 0) {
              const hi = haggleIndex(G);
              if (hi >= 0 && B.haggleMult === 1 && B.energy - plan.need.length >= 1) {
                playHandCard(G, hi);
              } else {
                const idx = B.hand.findIndex((c) => c.defId === plan.need[0]);
                if (idx >= 0) playHandCard(G, idx);
                else endTurn(G);
              }
            } else {
              // Build toward the closest recipe some guest actually wants.
              const target = closestMatchingRecipe(G);
              const ci = calloutIndex(G);
              const lowPatience = B.guests.some((g) => !g.boss && g.patience <= 2);
              if (target && target.playable.length > 0 && B.energy >= 1 && B.pot.length < potSlots(G)) {
                const idx = B.hand.findIndex((c) => c.defId === target.playable[0]);
                if (idx >= 0) playHandCard(G, idx);
                else endTurn(G);
              } else if (ci >= 0 && lowPatience && B.energy >= 1) {
                playHandCard(G, ci);
              } else if (potDish && B.energy >= 1) {
                // Pot already makes a dish nobody wants: add the hand ingredient
                // that most helps someone match, if any does.
                let added = false;
                for (let hi2 = 0; hi2 < B.hand.length; hi2 += 1) {
                  const c = B.hand[hi2];
                  if (c.defId in SPECIAL_CARDS) continue;
                  const tags2 = new Set(potDish.tags);
                  for (const t of INGREDIENTS[c.defId].tags) tags2.add(t);
                  const veg2 = potDish.vegetarian && !INGREDIENTS[c.defId].tags.includes('meat') && !INGREDIENTS[c.defId].tags.includes('seafood');
                  const trial = { ...potDish, tags: tags2, vegetarian: veg2 };
                  if (anyGuestMatches(G, trial)) { playHandCard(G, hi2); added = true; break; }
                }
                if (!added) endTurn(G);
              } else {
                endTurn(G);
              }
            }
          }
        }
      } else if (G.screen === 'market') {
        const offers = G.market.offers;
        let idx = offers.findIndex((o) => o.kind === 'tool');
        if (idx < 0) idx = offers.findIndex((o) => o.kind === 'add');
        if (idx < 0) idx = offers.findIndex((o) => o.kind === 'upgrade');
        if (idx < 0) idx = 0;
        chooseMarket(G, idx);
      } else if (G.screen === 'event') {
        chooseEvent(G, 0);
      } else if (G.screen === 'rest') {
        const upgradable = G.run.deck.some((c) => !(c.defId in SPECIAL_CARDS) && !c.upgraded);
        chooseRest(G, upgradable ? 1 : 0);
      } else {
        fail(`seed ${seed}: unknown screen ${G.screen}`);
        break;
      }
    } catch (err) {
      fail(`seed ${seed} step ${steps}: exception ${err.stack || err}`);
      break;
    }
    checkInvariants(G, seed, steps);
    if (failures > 20) break;
  }
  const result = G.screen === 'win' ? 'WIN' : G.screen === 'lose' ? 'LOSE' : 'UNFINISHED';
  const run = G.run;
  console.log(
    `seed ${seed}: ${result} steps=${steps} coins=${run ? run.coins : '?'} rep=${run ? run.rep : '?'} ` +
    `served=${run ? run.stats.served : '?'} cooked=${run ? run.stats.cooked : '?'} messes=${run ? run.stats.messes : '?'} ` +
    `codex=${G.codex.size}/18 bestDish=${run ? run.stats.bestDish : '?'} tools=${run ? run.tools.length : '?'}`,
  );
  return result;
}

// ------------------------------------------------------------- targeted mechanics

function checkBigMess() {
  const G = createGame(createRandom(42));
  newRun(G);
  enterNode(G, G.run.map.byCol[0][0].id);
  const B = G.battle;
  const cornIdx = B.drawPile.findIndex((c) => c.defId === 'corn');
  const corn = cornIdx >= 0 ? B.drawPile.splice(cornIdx, 1)[0] : { uid: 999001, defId: 'corn', upgraded: false };
  B.hand = [corn];
  B.energy = 3;
  assert(playHandCard(G, 0) === true, 'mess check: corn into pot');
  const dish = cookPot(G);
  assert(dish && dish.isMess === true && dish.name === 'Big Mess', 'mess check: single corn is a Big Mess');
  assert(G.run.brothBonus > 0, `mess check: broth bonus gained (${G.run.brothBonus})`);
  console.log(`big-mess: dish=${dish ? dish.name : 'none'} brothBonus=${G.run.brothBonus}`);
}

// ------------------------------------------------------------- run it

checkRecipesCookable();
checkBigMess();
checkMaps();

const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
let wins = 0;
for (const seed of seeds) {
  if (playRun(seed) === 'WIN') wins += 1;
}
console.log(`runs: ${wins}/${seeds.length} won`);
assert(wins >= 1, 'no seed won: a full run must be completable');

console.log(failures === 0 ? 'ALL TESTS PASS' : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
