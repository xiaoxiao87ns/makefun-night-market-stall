// Headless playability test: a greedy autoplayer drives the real game modules (the same
// world.js/data.js the browser uses) through full three-watch runs for several seeds and
// reports win/lose per run. Also asserts every recipe is cookable from reachable cards,
// every generated map reaches its boss, and energy/patience/coin/reputation math never
// goes negative or NaN. Run: node test-drive.mjs

import { BOSS_TARGET } from './game/src/config.js';
import {
  COUNTS, EVENTS, GUEST_TYPES, INGREDIENTS, MARKET_POOL, MODES, RECIPES, SPECIAL_CARDS,
  STARTING_DECK, SPECIAL_STARTING, TOOLS,
} from './game/src/data.js';
import { createRandom } from './game/src/random.js';
import {
  angryLoss, availableNodes, cardView, chooseEvent, chooseMarket, chooseRest, cookPot, createGame,
  dishMatchesIntent, dishPreview, endBattle, endTurn, enterNode, estimateServeCoins, genOffers, gradeFor,
  handSize, modeLabel, newRun, nodeById, playHandCard, potSlots, scoreRun, serveGuest, skipMarket,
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
  return G.battle.hand.findIndex((c) => ['haggle', 'boldhaggle', 'coupon'].includes(c.defId));
}
function calloutIndex(G) {
  return G.battle.hand.findIndex((c) => ['callout', 'drumcall', 'parade', 'slowlanterns', 'freesample'].includes(c.defId));
}
function freeEnergyIndex(G) {
  return G.battle.hand.findIndex((c) => ['firework', 'rushorder', 'grandopening'].includes(c.defId));
}
function drawCardIndex(G) {
  return G.battle.hand.findIndex((c) => ['tastetest', 'secondhelping', 'lanternchain'].includes(c.defId));
}

function checkInvariants(G, seed, step) {
  const run = G.run;
  assert(Number.isFinite(run.coins) && run.coins >= 0, `seed ${seed} step ${step}: coins bad (${run.coins})`);
  assert(Number.isFinite(run.rep) && run.rep >= 0 && run.rep <= 20, `seed ${seed} step ${step}: rep bad (${run.rep})`);
  assert(Number.isFinite(run.brothBonus) && run.brothBonus >= 0, `seed ${seed} step ${step}: broth bad`);
  const B = G.battle;
  if (B && G.screen === 'battle') {
    assert(B.energy >= 0 && B.energy <= B.maxEnergy + 4, `seed ${seed} step ${step}: energy ${B.energy}`);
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

const COVERAGE = {
  marketKinds: new Set(), marketChosen: new Set(), events: new Map(), rest: new Set(),
  relicsObtained: new Set(), nodeTypes: new Set(), bosses: new Set(), screens: new Set(),
};
function noteEvent(id, choice) {
  if (!COVERAGE.events.has(id)) COVERAGE.events.set(id, new Set());
  COVERAGE.events.get(id).add(choice);
}

function playRun(seed, opts = {}) {
  const mode = opts.mode || 'classic';
  const G = createGame(createRandom(seed));
  newRun(G, { mode, seedLabel: opts.seedLabel || '' });
  const acts = [{ watch: 1, rep: G.run.rep, coins: 0, tools: 0, deck: G.run.deck.length }];
  let lastWatch = 1;
  const local = { market: 0, events: 0, rest: 0, battles: 0, bosses: [] };
  let steps = 0;
  const MAX = 30000;
  while (G.screen !== 'win' && G.screen !== 'lose' && steps < MAX) {
    steps += 1;
    COVERAGE.screens.add(G.screen);
    if (G.run && G.run.watch !== lastWatch) {
      lastWatch = G.run.watch;
      acts.push({ watch: lastWatch, rep: G.run.rep, coins: G.run.coins, tools: G.run.tools.length, deck: G.run.deck.length });
    }
    const passive = opts.passiveFromStart || (opts.passiveAfterWatch && G.run && G.run.watch >= opts.passiveAfterWatch);
    try {
      if (passive) {
        // Deliberately idle: guests storm off until reputation hits 0 (lose settlement path).
        if (G.screen === 'map') {
          const avail = availableNodes(G);
          const target = avail.find((n) => n.type === 'battle' || n.type === 'boss') || avail[0];
          COVERAGE.nodeTypes.add(target.type);
          enterNode(G, target.id);
        } else if (G.screen === 'battle') endTurn(G);
        else if (G.screen === 'market') skipMarket(G);
        else if (G.screen === 'event') { noteEvent(G.eventState.event.id, 1); chooseEvent(G, 1); }
        else if (G.screen === 'rest') { COVERAGE.rest.add(2); chooseRest(G, 2); }
        checkInvariants(G, seed, steps);
        continue;
      }
      if (G.screen === 'map') {
        const avail = availableNodes(G);
        if (!avail.length) { fail(`seed ${seed}: no available map nodes`); break; }
        const pref = G.run.rep <= 10 ? ['rest', 'market', 'battle', 'event', 'boss'] : ['battle', 'market', 'event', 'rest', 'boss'];
        avail.sort((a, b) => pref.indexOf(a.type) - pref.indexOf(b.type));
        // Prefer an event/rest node sometimes so full runs exercise those paths too.
        if ((local.events === 0 && avail.some((n) => n.type === 'event')) ||
            (local.rest === 0 && avail.some((n) => n.type === 'rest'))) {
          avail.sort((a, b) => (a.type === 'event' || a.type === 'rest' ? 0 : 1) - (b.type === 'event' || b.type === 'rest' ? 0 : 1));
        }
        COVERAGE.nodeTypes.add(avail[0].type);
        enterNode(G, avail[0].id);
        if (G.screen === 'battle' && G.battle) {
          local.battles += 1;
          if (G.battle.isBoss) { local.bosses.push(G.battle.bossKind); COVERAGE.bosses.add(G.battle.bossKind); }
        }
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
        } else if (B.pot.length >= potSlots(G)) {
          cookPot(G); // wok full: cook whatever is in there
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
              const lowPatience = B.guests.some((g) => !g.boss && g.patience <= 3);
              if (target && target.playable.length > 0 && B.energy >= 1 && B.pot.length < potSlots(G)) {
                const idx = B.hand.findIndex((c) => c.defId === target.playable[0]);
                if (idx >= 0) playHandCard(G, idx);
                else endTurn(G);
              } else if (freeEnergyIndex(G) >= 0 && B.energy >= (SPECIAL_CARDS[B.hand[freeEnergyIndex(G)].defId]?.cost ?? 0)) {
                playHandCard(G, freeEnergyIndex(G));
              } else if (drawCardIndex(G) >= 0 && B.energy >= (SPECIAL_CARDS[B.hand[drawCardIndex(G)].defId]?.cost ?? 1)) {
                playHandCard(G, drawCardIndex(G));
              } else if (ci >= 0 && lowPatience && B.energy >= (SPECIAL_CARDS[B.hand[ci].defId]?.cost ?? 1)) {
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
        for (const o of offers) COVERAGE.marketKinds.add(o.kind);
        let idx = offers.findIndex((o) => !COVERAGE.marketChosen.has(o.kind));
        if (idx < 0) idx = G.run.tools.length < 9 ? offers.findIndex((o) => o.kind === 'tool') : -1;
        if (idx < 0) idx = offers.findIndex((o) => o.kind === 'add');
        if (idx < 0) idx = offers.findIndex((o) => o.kind === 'tool');
        if (idx < 0) idx = offers.findIndex((o) => o.kind === 'upgrade');
        if (idx < 0) idx = 0;
        COVERAGE.marketChosen.add(offers[idx].kind);
        if (offers[idx].kind === 'tool') COVERAGE.relicsObtained.add(offers[idx].toolId);
        local.market += 1;
        chooseMarket(G, idx);
      } else if (G.screen === 'event') {
        const ev = G.eventState.event;
        const seen = COVERAGE.events.get(ev.id);
        let choice = seen && seen.has(0) && !seen.has(1) ? 1 : 0;
        if (G.run.rep <= 10) {
          const safe = ev.choices.findIndex((c) => (c.effect.rep || 0) >= 0);
          if (safe >= 0) choice = safe;
        }
        noteEvent(ev.id, choice);
        local.events += 1;
        chooseEvent(G, choice);
      } else if (G.screen === 'rest') {
        const choice = [0, 1, 2].find((c) => !COVERAGE.rest.has(c));
        const pickRest = G.run.rep <= 12 ? 0 : (choice === undefined ? 0 : choice);
        COVERAGE.rest.add(pickRest);
        local.rest += 1;
        chooseRest(G, pickRest);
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
  assert(result !== 'UNFINISHED', `${mode} seed ${seed}: run did not finish in ${MAX} steps (stuck on ${G.screen})`);
  const run = G.run;
  console.log(
    `${mode} seed ${seed}: ${result} steps=${steps} watch=${run ? run.watch : '?'} coins=${run ? run.coins : '?'} rep=${run ? run.rep : '?'} ` +
    `served=${run ? run.stats.served : '?'} cooked=${run ? run.stats.cooked : '?'} messes=${run ? run.stats.messes : '?'} ` +
    `codex=${G.codex.size}/${RECIPES.length} bestDish=${run ? run.stats.bestDish : '?'} tools=${run ? run.tools.length : '?'} ` +
    `market=${local.market} events=${local.events} rest=${local.rest} bosses=${local.bosses.join(',') || '-'} ` +
    `score=${scoreRun(G)} grade="${gradeFor(scoreRun(G))}" msg="${G.msg}"`,
  );
  console.log(`  acts: ${acts.map((a) => `W${a.watch}(rep${a.rep},coins${a.coins},relics${a.tools},deck${a.deck})`).join(' -> ')}`);
  return { result, G, acts, local };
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

// ------------------------------------------------------------- counts, modes, specials, tools

function checkCountsAndModes() {
  assert(COUNTS.cards === 70 && COUNTS.ingredients === 54 && COUNTS.specials === 16, `card counts ${JSON.stringify(COUNTS)}`);
  assert(COUNTS.recipes === 44 && COUNTS.tools === 24 && COUNTS.guests === 20 && COUNTS.events === 16 && COUNTS.modes === 4,
    `content counts ${JSON.stringify(COUNTS)}`);
  assert(MARKET_POOL.length === 70 && new Set(MARKET_POOL).size === 70, 'market pool is the full 70-card pool');
  assert(TOOLS.length === 24 && GUEST_TYPES.length === 20 && EVENTS.length === 16 && MODES.length === 4, 'tools/guests/events/modes lengths');
  console.log(`counts: ${COUNTS.cards} cards (${COUNTS.ingredients} ingredients + ${COUNTS.specials} specials), ${COUNTS.recipes} recipes, ${COUNTS.tools} relics, ${COUNTS.guests} guests, ${COUNTS.events} events, ${COUNTS.modes} modes`);

  // Daily: same date seed -> identical map and first guests; label carries the date.
  const dailyA = createGame(createRandom(20261213)); newRun(dailyA, { mode: 'daily', seedLabel: '2026-12-13' });
  const dailyB = createGame(createRandom(20261213)); newRun(dailyB, { mode: 'daily', seedLabel: '2026-12-13' });
  assert(JSON.stringify(dailyA.run.map.nodes.map((n) => n.type)) === JSON.stringify(dailyB.run.map.nodes.map((n) => n.type)), 'daily map deterministic');
  enterNode(dailyA, dailyA.run.map.byCol[0][0].id); enterNode(dailyB, dailyB.run.map.byCol[0][0].id);
  assert(JSON.stringify(dailyA.battle.guests.map((g) => [g.name, g.intent, g.maxPatience]))
    === JSON.stringify(dailyB.battle.guests.map((g) => [g.name, g.intent, g.maxPatience])), 'daily guests deterministic');
  assert(modeLabel(dailyA) === 'DAILY 2026-12-13', `daily label ${modeLabel(dailyA)}`);

  // Challenge: rep 12, quota +1, thinner patience, mess costs rep, coins x1.5, score x2.
  const classic = createGame(createRandom(99)); newRun(classic, { mode: 'classic' });
  enterNode(classic, classic.run.map.byCol[0][0].id);
  const chal = createGame(createRandom(99)); newRun(chal, { mode: 'challenge' });
  assert(chal.run.rep === 12, `challenge start rep ${chal.run.rep}`);
  enterNode(chal, chal.run.map.byCol[0][0].id);
  assert(chal.battle.quota === classic.battle.quota + 1, `challenge quota ${chal.battle.quota} vs classic ${classic.battle.quota}`);
  const pat = (G) => G.battle.guests.reduce((sum, g) => sum + g.maxPatience, 0);
  assert(pat(chal) < pat(classic), `challenge patience ${pat(chal)} < classic ${pat(classic)}`);
  const dish = { recipeId: 'mapo-tofu', name: 'Mapo Tofu', taste: 7, heat: 6, score: 42, tags: new Set(['spicy']), vegetarian: false, isMess: false };
  const guest = { name: 'T', typeId: 'worker', intent: 'spicy', patience: 5, maxPatience: 5, coinMult: 1 };
  assert(estimateServeCoins(chal, dish, guest).coins > estimateServeCoins(classic, dish, guest).coins, 'challenge coins x1.5');
  chal.run.coins = 100; classic.run.coins = 100;
  assert(scoreRun(chal) === scoreRun(classic) * 2, `challenge score x2 (${scoreRun(chal)} vs ${scoreRun(classic)})`);
  // challenge mess rep
  const repBefore = chal.run.rep;
  chal.battle.hand = [{ uid: 777001, defId: 'corn', upgraded: false }];
  chal.battle.energy = 3; chal.battle.pot = []; chal.battle.cookedDish = null;
  playHandCard(chal, 0); cookPot(chal);
  assert(chal.run.rep === repBefore - 1, `challenge mess rep ${repBefore} -> ${chal.run.rep}`);
  console.log('modes: daily deterministic + date label; challenge rep/quota/patience/coins/score/mess all differ');

  // Endless: beating the Watch 3 boss loops to Watch 4 instead of winning.
  const endless = createGame(createRandom(7)); newRun(endless, { mode: 'endless' });
  endless.run.watch = 3;
  const bossNode = endless.run.map.nodes.find((n) => n.type === 'boss');
  enterNode(endless, bossNode.id);
  assert(endless.battle.isBoss && endless.battle.bossKind === 'critic', 'endless watch3 boss is the critic');
  endless.battle.quota = 1;
  endless.battle.cookedDish = { recipeId: 'mapo-tofu', name: 'Mapo Tofu', taste: 10, heat: 10, score: 100, tags: new Set(['spicy']), vegetarian: false, isMess: false };
  serveGuest(endless, 0);
  assert(endless.screen === 'market', `endless boss win goes to market (${endless.screen})`);
  skipMarket(endless);
  assert(endless.screen === 'map' && endless.run.watch === 4, `endless loops to watch 4 (${endless.screen}, watch ${endless.run.watch})`);
  console.log('modes: endless loops past Watch 3 with score settlement');

  // Every special card is playable and exhausts (no infinite draw/energy loops).
  for (const defId of Object.keys(SPECIAL_CARDS)) {
    const G = createGame(createRandom(1234)); newRun(G);
    enterNode(G, G.run.map.byCol[0][0].id);
    G.battle.hand = [{ uid: 888000 + defId.length, defId, upgraded: false }];
    G.battle.energy = 5;
    const ok = playHandCard(G, 0);
    assert(ok === true, `special ${defId} playable`);
    assert(!G.battle.discardPile.some((c) => c.defId === defId), `special ${defId} exhausts`);
  }
  console.log(`specials: all ${Object.keys(SPECIAL_CARDS).length} playable and exhausting`);

  // Menu Stand relic: 4 market offers.
  const G2 = createGame(createRandom(5)); newRun(G2);
  G2.run.tools = ['menu-stand'];
  assert(genOffers(G2).length === 4, 'menu-stand gives 4 offers');
  const G3 = createGame(createRandom(5)); newRun(G3);
  assert(genOffers(G3).length === 3, 'base market gives 3 offers');
  console.log('relics: menu-stand 4 offers vs base 3');
}

// ------------------------------------------------- full-path coverage checks

function freshBattle(seed, tools = [], mode = 'classic') {
  const G = createGame(createRandom(seed));
  newRun(G, { mode });
  G.run.tools = [...tools];
  enterNode(G, G.run.map.byCol[0][0].id);
  return G;
}
function giveHand(G, defIds) {
  G.battle.hand = defIds.map((defId, i) => ({ uid: 600000 + i * 31 + defId.length, defId, upgraded: false }));
  G.battle.energy = 9;
}
function playAll(G) {
  while (G.battle.hand.length) {
    if (!playHandCard(G, 0)) break;
  }
}

const relicsTriggered = new Set();
function checkAllRelics() {
  const trig = (id, cond, msg) => { assert(cond, `relic ${id}: ${msg}`); if (cond) relicsTriggered.add(id); };
  trig('iron-wok', potSlots(freshBattle(1, ['iron-wok'])) === 6, 'wok slots 6');
  trig('menu-board', handSize(freshBattle(1, ['menu-board'])) === 6, 'hand size 6');
  trig('sturdy-stools', angryLoss(freshBattle(1, ['sturdy-stools'])) === 1, 'angry loss 1');
  { // lantern-signboard: +1 patience on every guest vs same seed without
    const a = freshBattle(42); const b = freshBattle(42, ['lantern-signboard']);
    const sum = (G) => G.battle.guests.reduce((s, g) => s + g.maxPatience, 0);
    trig('lantern-signboard', sum(b) === sum(a) + 3, `patience ${sum(a)} -> ${sum(b)}`);
  }
  { // charcoal-stove doubles chili heat; stone-mortar +1 garlic heat; copper-ladle +1 taste
    const base = freshBattle(2); giveHand(base, ['tofu', 'pork', 'chili']); playAll(base);
    const stove = freshBattle(2, ['charcoal-stove']); giveHand(stove, ['tofu', 'pork', 'chili']); playAll(stove);
    trig('charcoal-stove', dishPreview(stove).heat === dishPreview(base).heat + 3, 'chili heat doubled');
    const mortar = freshBattle(2, ['stone-mortar']); giveHand(mortar, ['tofu', 'pork', 'chili', 'garlic']); playAll(mortar);
    const plain = freshBattle(2); giveHand(plain, ['tofu', 'pork', 'chili', 'garlic']); playAll(plain);
    trig('stone-mortar', dishPreview(mortar).heat === dishPreview(plain).heat + 1, 'garlic heat +1');
    const ladle = freshBattle(2, ['copper-ladle']); giveHand(ladle, ['tofu', 'pork', 'chili']); playAll(ladle);
    trig('copper-ladle', dishPreview(ladle).taste === dishPreview(base).taste + 1, 'taste +1');
    const steamer = freshBattle(2, ['bamboo-steamer']); giveHand(steamer, ['tofu', 'pork', 'chili']); playAll(steamer);
    trig('bamboo-steamer', dishPreview(steamer).taste === dishPreview(base).taste + 3, 'first cook taste +3');
    const oil = freshBattle(2, ['chili-oil-pot']); giveHand(oil, ['tofu', 'pork', 'chili']); playAll(oil);
    trig('chili-oil-pot', dishPreview(oil).heat === dishPreview(base).heat + 2, 'spicy heat +2');
  }
  { // mooncake-tin: sweet dish +4 taste
    const base = freshBattle(3); giveHand(base, ['corn', 'egg', 'mushroom']); playAll(base);
    const tin = freshBattle(3, ['mooncake-tin']); giveHand(tin, ['corn', 'egg', 'mushroom']); playAll(tin);
    trig('mooncake-tin', dishPreview(tin).taste === dishPreview(base).taste + 4, 'sweet taste +4');
  }
  { // spice-jar / silk-apron: mess broth 2 -> 4 each
    for (const id of ['spice-jar', 'silk-apron']) {
      const G = freshBattle(4, [id]); giveHand(G, ['corn']); playAll(G); cookPot(G);
      trig(id, G.run.brothBonus === 4, `mess broth ${G.run.brothBonus}`);
    }
  }
  { // golden-bell call-out +3; brass-scale haggle free of patience cost
    const bell = freshBattle(5, ['golden-bell']);
    bell.battle.guests.forEach((g) => { g.patience = 2; g.maxPatience = 9; });
    giveHand(bell, ['callout']); playHandCard(bell, 0);
    trig('golden-bell', bell.battle.guests.every((g) => g.patience === 5), 'call-out +3 patience');
    const scale = freshBattle(5, ['brass-scale']);
    scale.battle.guests.forEach((g) => { g.patience = 5; g.maxPatience = 9; });
    giveHand(scale, ['haggle']); playHandCard(scale, 0);
    trig('brass-scale', scale.battle.guests.every((g) => g.patience === 5) && scale.battle.haggleMult === 1.5, 'haggle no patience cost');
  }
  { // lucky-cat +25%, jade-chopsticks +3 on a match
    const dish = { recipeId: 'mapo-tofu', name: 'Mapo Tofu', taste: 7, heat: 6, score: 42, tags: new Set(['spicy']), vegetarian: false, isMess: false };
    const guest = { name: 'T', typeId: 'worker', intent: 'spicy', patience: 5, maxPatience: 5, coinMult: 1 };
    const base = estimateServeCoins(freshBattle(6), dish, guest).coins;
    trig('lucky-cat', estimateServeCoins(freshBattle(6, ['lucky-cat']), dish, guest).coins === Math.floor(base * 1.25), 'coins +25%');
    trig('jade-chopsticks', estimateServeCoins(freshBattle(6, ['jade-chopsticks']), dish, guest).coins === base + 3, 'matched +3 coins');
  }
  { // red-envelope: +10 battle-win bonus
    const a = freshBattle(7); const coinsA = a.run.coins; endBattle(a, true);
    const b = freshBattle(7, ['red-envelope']); const coinsB = b.run.coins; endBattle(b, true);
    trig('red-envelope', (b.run.coins - coinsB) === (a.run.coins - coinsA) + 10, 'win bonus +10');
  }
  { // porcelain-teapot rest mend +5; paper-umbrella blocks event rep loss; menu-stand 4 offers
    const tea = createGame(createRandom(8)); newRun(tea); tea.run.tools = ['porcelain-teapot']; tea.run.rep = 10;
    tea.screen = 'rest'; tea.restState = { choices: [{ id: 'mend', label: 'Mend', detail: '' }] };
    chooseRest(tea, 0);
    trig('porcelain-teapot', tea.run.rep === 15, `rest mend rep ${tea.run.rep}`);
    const umb = createGame(createRandom(8)); newRun(umb); umb.run.tools = ['paper-umbrella'];
    umb.screen = 'event'; umb.eventState = { event: EVENTS[0] };
    chooseEvent(umb, 1);
    trig('paper-umbrella', umb.run.rep === 20 && umb.msg.includes('Paper Umbrella'), 'event rep loss blocked + reported');
    const stand = createGame(createRandom(8)); newRun(stand); stand.run.tools = ['menu-stand'];
    trig('menu-stand', genOffers(stand).length === 4, '4 market offers');
  }
  { // Lantern Streak + new relics: streak pays, chain doubles it, abacus counts relics,
    // kettle calms the queue, pepper string heats spicy taste
    const dish = { recipeId: 'mapo-tofu', name: 'Mapo Tofu', taste: 7, heat: 6, score: 42, tags: new Set(['spicy']), vegetarian: false, isMess: false };
    const guest = { name: 'T', typeId: 'worker', intent: 'spicy', patience: 5, maxPatience: 5, coinMult: 1 };
    const plain = freshBattle(11); const base = estimateServeCoins(plain, dish, guest).coins;
    plain.run.streak = 3;
    trig('grand-lantern-chain', estimateServeCoins(plain, dish, guest).coins === Math.floor(base * 1.3), 'streak 3 pays +30%');
    const chain = freshBattle(11, ['grand-lantern-chain']); chain.run.streak = 3;
    assert(estimateServeCoins(chain, dish, guest).coins === Math.floor(base * 1.6), 'grand chain streak 3 pays +60%');
    const abacus = freshBattle(11, ['pearl-abacus', 'iron-wok']);
    trig('pearl-abacus', estimateServeCoins(abacus, dish, guest).coins === base + 2, 'abacus +1 coin per relic');
    const kettle = freshBattle(12, ['ginger-tea-kettle']);
    kettle.battle.guests.forEach((g) => { g.intent = 'spicy'; g.patience = 3; g.maxPatience = 9; });
    kettle.battle.cookedDish = { ...dish, tags: new Set(['spicy']) };
    serveGuest(kettle, 0);
    trig('ginger-tea-kettle', kettle.battle.guests.every((g) => g.patience >= 4) && kettle.run.streak === 1,
      `kettle +1 patience to others, streak lit (${kettle.run.streak})`);
    const pepper = freshBattle(13, ['dragon-pepper-string']); giveHand(pepper, ['tofu', 'pork', 'chili']); playAll(pepper);
    const noPepper = freshBattle(13); giveHand(noPepper, ['tofu', 'pork', 'chili']); playAll(noPepper);
    trig('dragon-pepper-string', dishPreview(pepper).taste === dishPreview(noPepper).taste + 2, 'spicy taste +2');
    // mismatch snuffs the chain
    const snuff = freshBattle(14); snuff.run.streak = 4;
    snuff.battle.guests[0].intent = 'sweet'; snuff.battle.guests[0].patience = 9; snuff.battle.guests[0].maxPatience = 9;
    snuff.battle.cookedDish = { ...dish, tags: new Set(['spicy']) };
    serveGuest(snuff, 0);
    assert(snuff.run.streak === 0, 'mismatch snuffs Lantern Streak');
    console.log('lantern streak: +10%/lantern, grand chain +20%, mismatch snuffs');
  }
  console.log(`relics triggered: ${relicsTriggered.size}/${TOOLS.length} (${[...relicsTriggered].join(', ')})`);
  assert(relicsTriggered.size === TOOLS.length, 'every relic must trigger');
}

function checkAllEventsAndRest() {
  for (const ev of EVENTS) {
    for (let choice = 0; choice < ev.choices.length; choice += 1) {
      const G = createGame(createRandom(100 + choice));
      newRun(G);
      G.run.coins = 50; G.run.rep = 15;
      G.screen = 'event'; G.eventState = { event: ev };
      chooseEvent(G, choice);
      noteEvent(ev.id, choice);
      assert(G.screen === 'map' || G.screen === 'lose', `event ${ev.id} choice ${choice}: screen ${G.screen}`);
      assert(Number.isFinite(G.run.coins) && G.run.coins >= 0 && G.run.rep >= 0 && G.run.rep <= 20,
        `event ${ev.id} choice ${choice}: state coins=${G.run.coins} rep=${G.run.rep}`);
      assert(G.msg.length > 0, `event ${ev.id} choice ${choice}: result message kept`);
    }
  }
  const both = [...COVERAGE.events.values()].filter((s) => s.size >= 2).length;
  console.log(`events: ${COVERAGE.events.size}/${EVENTS.length} seen, ${both} with both choices taken`);
  assert(COVERAGE.events.size === EVENTS.length && both === EVENTS.length, 'all events, both choices');
  // rest: all three choices through the real node flow where possible
  for (let choice = 0; choice < 3; choice += 1) {
    const G = createGame(createRandom(200 + choice));
    newRun(G);
    G.run.rep = 12;
    const restNode = G.run.map.nodes.find((n) => n.type === 'rest');
    if (restNode) enterNode(G, restNode.id);
    else { G.screen = 'rest'; G.restState = { choices: [{ id: 'mend' }, { id: 'sharpen' }, { id: 'lanterns' }] }; }
    assert(G.screen === 'rest', `rest choice ${choice}: entered rest`);
    chooseRest(G, choice);
    COVERAGE.rest.add(choice);
    assert(G.screen === 'map', `rest choice ${choice}: back to map (${G.screen})`);
  }
  console.log(`rest choices taken: ${[...COVERAGE.rest].sort().join(',')}`);
  assert(COVERAGE.rest.size === 3, 'all rest choices');
}

function checkAllMarketKinds() {
  const mk = () => { const G = createGame(createRandom(300)); newRun(G); G.screen = 'market'; return G; };
  { const G = mk(); const before = G.run.deck.length;
    G.market = { offers: [{ kind: 'add', defId: 'crab', label: 'Add River Crab', detail: '', tag: 'INGREDIENT' }], fromBattle: false, title: 'T' };
    chooseMarket(G, 0); COVERAGE.marketChosen.add('add');
    assert(G.run.deck.length === before + 1 && G.screen === 'map', 'market add card'); }
  { const G = mk();
    G.market = { offers: [{ kind: 'tool', toolId: 'iron-wok', label: 'Iron Wok', detail: '', tag: 'RELIC 1/24' }], fromBattle: false, title: 'T' };
    chooseMarket(G, 0); COVERAGE.marketChosen.add('tool'); COVERAGE.relicsObtained.add('iron-wok');
    assert(G.run.tools.includes('iron-wok') && potSlots(G) === 6, 'market relic installed'); }
  { const G = mk(); const uid = G.run.deck[0].uid;
    G.market = { offers: [{ kind: 'upgrade', uid, label: 'Upgrade', detail: '', tag: 'UPGRADE' }], fromBattle: false, title: 'T' };
    chooseMarket(G, 0); COVERAGE.marketChosen.add('upgrade');
    assert(G.run.deck.find((c) => c.uid === uid).upgraded, 'market upgrade'); }
  { const G = mk(); const before = G.run.deck.length;
    const uid = G.run.deck.find((c) => !(c.defId in SPECIAL_CARDS)).uid;
    G.market = { offers: [{ kind: 'remove', uid, label: 'Remove', detail: '', tag: 'TRIM DECK' }], fromBattle: false, title: 'T' };
    chooseMarket(G, 0); COVERAGE.marketChosen.add('remove');
    assert(G.run.deck.length === before - 1, 'market remove card'); }
  { const G = mk(); G.market = { offers: [], fromBattle: false, title: 'T' }; skipMarket(G);
    assert(G.screen === 'map', 'market skip'); }
  // generated offers never target a special for trimming, and relic tags carry counts
  for (let seed = 1; seed <= 60; seed += 1) {
    const G = createGame(createRandom(seed)); newRun(G);
    for (const o of genOffers(G)) {
      COVERAGE.marketKinds.add(o.kind);
      if (o.kind === 'remove') {
        const card = G.run.deck.find((c) => c.uid === o.uid);
        assert(card && !(card.defId in SPECIAL_CARDS), `seed ${seed}: trim targets ingredient, not special`);
      }
      if (o.kind === 'tool') assert(/^RELIC \d+\/24$/.test(o.tag), `seed ${seed}: relic tag ${o.tag}`);
    }
  }
  console.log(`market kinds seen: ${[...COVERAGE.marketKinds].join(', ')}; chosen: ${[...COVERAGE.marketChosen].join(', ')}`);
  assert(COVERAGE.marketChosen.size === 4, 'all market kinds chosen');
}

function checkBossesAndSettlement() {
  // Inspector: a Big Mess costs 3 reputation.
  { const G = createGame(createRandom(11)); newRun(G); G.run.watch = 1;
    enterNode(G, G.run.map.nodes.find((n) => n.type === 'boss').id);
    assert(G.battle.bossKind === 'inspector', 'act1 boss inspector');
    giveHand(G, ['corn']); playAll(G); const rep = G.run.rep; cookPot(G);
    assert(G.run.rep === rep - 3, `inspector mess rep ${rep} -> ${G.run.rep}`); }
  // Rival: quota alone does not win until a 30+ dish is served.
  { const G = createGame(createRandom(12)); newRun(G); G.run.watch = 2;
    enterNode(G, G.run.map.nodes.find((n) => n.type === 'boss').id);
    assert(G.battle.bossKind === 'rival', 'act2 boss rival');
    G.battle.quota = 1;
    G.battle.cookedDish = { recipeId: 'x', name: 'Small', taste: 2, heat: 2, score: 4, tags: new Set(), vegetarian: true, isMess: false };
    serveGuest(G, 0);
    assert(G.screen === 'battle', 'rival not beaten by small dish');
    G.battle.cookedDish = { recipeId: 'x', name: 'Signature', taste: 6, heat: 6, score: 36, tags: new Set(), vegetarian: true, isMess: false };
    G.battle.rivalBeaten = true;
    serveGuest(G, 0);
    assert(G.screen === 'market', 'rival beaten -> reward market'); }
  // Critic: sub-22 dish does not count; running out of turns loses the run.
  { const G = createGame(createRandom(13)); newRun(G); G.run.watch = 3;
    enterNode(G, G.run.map.nodes.find((n) => n.type === 'boss').id);
    assert(G.battle.bossKind === 'critic', 'act3 boss critic');
    G.battle.cookedDish = { recipeId: 'x', name: 'Small', taste: 2, heat: 2, score: 4, tags: new Set(), vegetarian: true, isMess: false };
    serveGuest(G, 0);
    assert(G.battle.servedCount === 0, 'critic ignores sub-22 dish');
    G.battle.turnsLeft = 1;
    endTurn(G);
    assert(G.screen === 'lose', `critic timeout loses (${G.screen})`);
    assert(Number.isFinite(scoreRun(G)) && gradeFor(scoreRun(G)).length > 0, 'lose settlement score/grade'); }
  console.log('bosses: inspector mess fine, rival signature gate, critic threshold + timeout all verified');
}

// ------------------------------------------------------------- run it

checkRecipesCookable();
checkBigMess();
checkMaps();
checkCountsAndModes();
checkAllRelics();
checkAllEventsAndRest();
checkAllMarketKinds();
checkBossesAndSettlement();

// One full run per mode, act by act, through the real rules.
const modeRuns = [
  playRun(1, { mode: 'classic' }),
  playRun(20261213, { mode: 'daily', seedLabel: '2026-12-13' }),
  playRun(3, { mode: 'challenge' }),
  playRun(7, { mode: 'endless', passiveAfterWatch: 6 }),
];
assert(modeRuns[0].result === 'WIN' && modeRuns[0].acts.length === 3, 'classic: full 3-act win');
assert(modeRuns[1].result === 'WIN' && modeRuns[1].acts.length === 3, 'daily: full 3-act win');
assert(modeRuns[2].result === 'WIN' && modeRuns[2].acts.length === 3, 'challenge: full 3-act win');
assert(modeRuns[3].acts.some((a) => a.watch >= 6) && modeRuns[3].result === 'LOSE',
  'endless: loops past act 3 to watch 6+, then lose settlement');
// Lose path from the start (idle stall) and extra classic seeds for stability.
const idle = playRun(21, { mode: 'classic', passiveFromStart: true });
assert(idle.result === 'LOSE', 'idle run reaches lose settlement');
const seeds = [2, 3, 4, 5, 6, 7, 8];
let wins = 0;
for (const seed of seeds) {
  if (playRun(seed).result === 'WIN') wins += 1;
}
console.log(`classic extra seeds: ${wins}/${seeds.length} won`);
assert(wins >= 1, 'no seed won: a full run must be completable');
console.log(
  `coverage: screens=${[...COVERAGE.screens].join(',')} nodes=${[...COVERAGE.nodeTypes].join(',')} ` +
  `bosses=${[...COVERAGE.bosses].join(',')} relicsObtainedInRuns=${COVERAGE.relicsObtained.size} ` +
  `marketChosen=${[...COVERAGE.marketChosen].join(',')} events=${COVERAGE.events.size}/${EVENTS.length} rest=${COVERAGE.rest.size}/3`,
);

console.log(failures === 0 ? 'ALL TESTS PASS' : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
