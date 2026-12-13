# Night Market Stall: The Three-Watch Menu

[![Best Roguelike Deckbuilder Game](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xiaoxiao87ns/makefun-night-market-stall/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xiaoxiao87ns/makefun-night-market-stall/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Entered in the make.fun bounty [Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) by [@xiaoxiao87ns](https://make.fun).

**23-card starting deck · 18 recipes · 9 Stall Tools · 3 watches (acts) · 5-slot wok · 3 Heat per turn.**

You run a night-market food stall across three watches (acts). Build a deck of ingredient cards, work a five-slot wok, and serve a queue of guests who each want something specific — spicy, vegetarian, noodles, seafood, hearty, sweet, or one exact craving — before their patience runs out. The battle screen is built to be read at a glance: every guest carries a **WANTS** tag and a thick patience bar, the wok shows a **live Taste × Heat = points** readout over the pot, a matched dish raises a **PERFECT MATCH** banner with its coin estimate, and deck/discard piles, Heat orbs and the Watch 1–3 progress sit in the corners.

## How to play

- **Click an ingredient card** (or press 1–7) to drop it in the wok. Each card costs 1 Heat energy; you have 3 per turn. Special cards (Call-Out, Haggle) are played directly.
- **COOK** (button or Space): if the pot contains a recipe's full ingredient set, it becomes that dish. Score = **Taste × Heat**. Extra ingredients still add Taste and Heat.
- **No match?** The pot becomes a **Big Mess** — not wasted: it turns into **Broth Base**, adding +Taste to your next successful cook. Leftovers are the signature loop.
- **Click a guest to serve** the cooked dish. Matching their intent bubble pays full coins and +1 reputation; a mismatch pays little and costs patience. Guests who storm off hungry cost reputation — at 0, the run ends.
- **End Turn** redraws your hand and drains patience. Raw ingredients already in the wok stay on the stove.
- **Call-Out cards** restore patience and draw cards. **Haggle cards** raise the next payout but cost patience.
- Buttons (top right): Deck view, Recipe Codex, Help, Music/SFX, Calm FX. **Esc/P** pause, **M** mute, **R** restart the run.

## Run structure

Between battles you travel a **branching night map** per watch: Battle, Market, Event and Rest nodes in branching columns, always ending at a boss guest. Three watches, each harder than the last.

- **After each battle: the Market.** Choose 1 of 3: add an ingredient or special card, take a **Stall Tool** passive (Iron Wok, Charcoal Stove, Secret Spice Jar, Lucky Cat, and more — nine in all, each with a real rule effect), upgrade a card (+1 Taste), or remove your weakest card.
- **Events** (rain showers, health inspections, a viral food blogger, a lost wallet…) offer two choices with real consequences.
- **Rest stops** mend reputation, upgrade a card, or slow the next crowd's impatience.
- **Bosses** end each watch with a global rule: the **Inspector** fines every Big Mess; the **Rival Chef** must be out-scored with a 30+ dish; the **Grand Critic** only counts dishes scoring 22+ against a turn clock.
- **Win** by satisfying the Grand Critic at the end of Watch 3. The end screen tallies coins, reputation, dishes served and recipes discovered. The in-game **Codex** tracks all 18 recipes (Scallion Oil Noodles, Mapo Tofu, Malatang, Beef Noodle Soup, Shrimp Omelette, and more) across runs in the same session.

All art is drawn in code on canvas — layered lantern strings, neighboring stalls, your cart with its flaming wok, vector ingredient icons, and guests whose faces sour as patience drains. All sound is synthesized live with Web Audio (sizzle, bells, coin clinks, a pentatonic pluck loop over soft pads), with separate music/SFX toggles and distinct win/lose stingers. No audio or image files, no network requests.

## Run it

Static files, no build step — serve `game/` with any static server (for example `node serve.ts`, then open <http://localhost:8080>) and play in desktop Chrome. Works offline.

## Layout

- `game/` — the game itself (`index.html` + ES modules under `game/src/`: `data.js` ingredients/recipes/tools/events, `world.js` all rules and run state, `render.js` layered canvas art, `audio.js` synthesized sound, `input.js`, `shots.js` screenshot staging, `main.js` shell and screens)
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` out and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real in-browser renders staged through the game's own `?shot=` scenes
- `test-drive.mjs` — headless test: a greedy autoplayer that plays full three-watch runs through the real modules for several seeds, plus recipe/map/mechanics assertions

License: MIT (see `LICENSE`).
