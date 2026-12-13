# Night Market Stall — cook to order: 62 cards, 38 recipes, 20 relics, 3 acts

[![Best Roguelike Deckbuilder Game](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xiaoxiao87ns/makefun-night-market-stall/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xiaoxiao87ns/makefun-night-market-stall/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

Entered in the make.fun bounty [Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) by [@xiaoxiao87ns](https://make.fun).

**62 cards (48 ingredients + 14 specials) · 38 recipes · 20 relics · 16 guests · 12 events · 4 modes · 3 acts · 23-card starting deck · 5-slot wok · 3 Heat per turn.**

You run a night-market food stall across three watches (acts). Build a deck from a **62-card pool** (48 ingredients from River Crab and Sichuan Pepper to Glass Vermicelli, plus 14 one-shot special cards like Firework Pop, Golden Coupon and Street Parade), work a five-slot wok, cook **38 recipes**, and serve **16 kinds of guests** who each want something specific — spicy, vegetarian, noodles, seafood, hearty, sweet, or one exact craving — before their patience runs out. The battle screen is built to be read at a glance, like the top-ranked deckbuilders: a **COOK TO ORDER** mechanism banner across the top, your chef in a small left panel (reputation, Heat orbs, serve goal, relics), and 2–3 big guests mid-right, each carrying a **WANTS** pill with an intent bubble, a thick **PATIENCE n/m · k TURNS LEFT** bar and a **PAYS ~N COINS** pill printed on them. The wok sits beside a forecast panel that always shows the arithmetic — **Taste × Heat = PTS** plus the best payout if you cook/serve now — a matched dish raises a pulsing **PERFECT MATCH** banner with the big score, the top HUD carries Rep/Coins/Act/mode/Turn/Heat/Draw/Discard, and a bottom count strip (**62 CARDS · 38 RECIPES · 20 RELICS · 16 GUESTS · 12 EVENTS · 4 MODES · 3 ACTS**) runs under every screen.

## Four modes

Pick a mode card on the title screen; the HUD pill and the settlement always show which night you are playing, and each mode keeps its own best score.

- **CLASSIC** — 3 watches, 3 boss guests, beat the Grand Critic. Final score = coins + service + best dish.
- **DAILY** — the seed is today's date (shown in the HUD, e.g. `DAILY 2026-12-13`), so every player faces the same maps, guests and market that day.
- **ENDLESS (Endless Night Market)** — after Watch 3 the night loops forever: bigger quotas, thinner patience, richer payouts. Survive for score; the settlement grades your run.
- **CHALLENGE (Rush Hour)** — guests arrive with −2 patience, every quota is +1, a Big Mess costs −1 reputation and you start at 12 reputation — but coins pay ×1.5 and the final score counts double.

## How to play

- **Click an ingredient card** (or press 1–7) to drop it in the wok. Each card costs 1 Heat energy; you have 3 per turn. Special cards (Call-Out, Haggle) are played directly.
- **COOK** (button or Space): if the pot contains a recipe's full ingredient set, it becomes that dish. Score = **Taste × Heat**. Extra ingredients still add Taste and Heat.
- **No match?** The pot becomes a **Big Mess** — not wasted: it turns into **Broth Base**, adding +Taste to your next successful cook. Leftovers are the signature loop.
- **Click a guest to serve** the cooked dish. Matching their intent bubble pays full coins and +1 reputation; a mismatch pays little and costs patience. Guests who storm off hungry cost reputation — at 0, the run ends.
- **End Turn** redraws your hand and drains patience. Raw ingredients already in the wok stay on the stove.
- **Special cards exhaust** after one use (no infinite draw loops): Call-Outs restore patience, Haggles and Golden Coupons raise the next payout, Firework Pop and Rush Order are free Heat, Taste Test and Second Helping draw, Free Samples mend reputation, Tip Jar pays coins now.
- Buttons (top right): Deck view, Recipe Codex, Help, Music/SFX, Calm FX. **Esc/P** pause, **M** mute, **R** restart the run.

## Run structure

Between battles you travel a **branching night map** per watch: big glowing Battle, Market, Event and Rest nodes (reachable paths flow with animated gold dashes, each node labelled with what it offers, a YOU marker on your stall, a crown on the boss) in branching columns, always ending at a boss guest whose name and rule are previewed in the side panel. Three watches, each harder than the last.

- **After each battle: the Market.** Choose 1 of 3 (4 with the Wooden Menu Stand): add a card — the marketkeeper mostly offers ingredients that complete recipes your deck is close to — take one of **20 relic Stall Tools** (Iron Wok, Chili Oil Pot, Jade Chopsticks, Bamboo Steamer, Mooncake Tin, Stone Mortar, Paper Umbrella, and more, each drawn as its own object and carrying a real rule effect), upgrade a card (+1 Taste), or remove your weakest card; every offer card is colour-coded by kind and carries a synergy chip computed for your deck (copies owned, recipes it completes, relic count, deck size after a trim).
- **12 events** (rain showers, health inspections, a viral food blogger, a lost wallet, a lantern parade, a stray cat, a marathon finish line…) offer two choices with real consequences.
- **Rest stops** mend reputation, upgrade a card, or slow the next crowd's impatience.
- **Bosses** end each watch with a global rule: the **Inspector** fines every Big Mess; the **Rival Chef** must be out-scored with a 30+ dish; the **Grand Critic** only counts dishes scoring 22+ against a turn clock.
- **Win** by satisfying the Grand Critic at the end of Watch 3. The settlement screen shows the mode, a big **final score** and grade (S/A/B/C/D), coins, reputation, watches survived, dishes served and recipes discovered. The in-game **Codex** tracks all 38 recipes (Scallion Oil Noodles, Mapo Tofu, Malatang, Crab Vermicelli Pot, Roast Duck Noodle Bowl, Honey Sweet Potato Buns, and more) across runs in the same session.

All art is drawn in code on canvas — layered lantern strings, neighbouring stalls, a drifting crowd, lantern glints on wet ground, a crescent moon, your stall-chef avatar with its red scarf and stitched apron, the flaming wok with blue gas cores and bubbling soup, a distinct vector icon for every one of the 62 cards and 20 relics (look-alike ingredients get their own silhouettes: lamb skewers, bacon rashers, oyster with pearl, labelled oil/soy/vinegar bottles), and guests with ears, brows, blinking eyes and mood faces that sour as patience drains, their patience bars ticked per turn with dark-on-bright accounting text. Juice is tiered and shaped: clicking a hand card sends its clone arcing into the wok with rotation, squash and a soup splash (specials arc over the guests), COOK pops the finished bowl out of the wok in a steam ring, and serving flies the bowl to the guest — heart eyes and a mood badge for a match, angry brows for a mismatch — while coins stream home to the HUD counter and a stitched ribbon banner prints the accounting; none of it blocks input, so rapid clicks stack independent flights. Guests breathe, sway and blink with hair and hats lagging a beat behind, pupils wander the stall, and the chef stirs in circles, flicks a toss whenever a card or dish flies, and flutters his scarf. A procedural paper-grain and watercolour-wash texture (rendered once to offscreen canvases, zero image files), wobbly hand-inked panel edges and outlined, letterspaced display lettering on a stitched ribbon plus warm ink outlines, cel-shade crescents, lantern rim light and hashed cloth weaves on every guest and the chef give the vector art a printed, hand-drawn illustration feel. Trauma screen-shake with a hint of roll, coin/hearts/stars/confetti/steam particle bursts, shockwave rings, popping float text, hover lift on cards, buttons, guests, map nodes and reward cards, staggered deal-in and screen entrances, a counting final score under a grade medallion with stat tiles and a relic shelf — all silenced by the Calm FX toggle (which also honours prefers-reduced-motion). All sound is synthesized live with Web Audio through a master compressor and a dotted-eighth echo: sizzle, bells, coin arpeggios, hover/click/deal ticks, a match sting, and a pentatonic pluck loop over soft pads that gains bass and shaker layers in battle, with humanised timing and pitch so repeats never clone; separate music/SFX toggles and distinct win/lose stingers. No audio or image files, no network requests.

## Run it

Static files, no build step — serve `game/` with any static server (for example `node serve.ts`, then open <http://localhost:8080>) and play in desktop Chrome. Works offline.

## Layout

- `game/` — the game itself (`index.html` + ES modules under `game/src/`: `data.js` ingredients/recipes/tools/events, `world.js` all rules and run state, `render.js` renderer core (canvas, shared state, frame loop) wiring focused drawing modules — `paint.js` paper/ink/display lettering, `stage.js` backdrop/stall/wok, `people.js` guests/chef, `cards.js` card faces/buttons/HUD, `battle.js`, `screens.js` title/map, `panels.js` market/event/rest/settlement/overlays, `flight.js` card/dish/coin flight triggers — `icons.js` the vector icon library (62 cards + 20 relics + UI glyphs), `fx.js` particles/rings/floats, arcing card/dish/coin flyers, mood badges and ribbon banners, `audio.js` synthesized sound, `input.js`, `shots.js` screenshot staging, `main.js` shell, hover and screens)
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` out and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real in-browser renders staged through the game's own `?shot=` scenes: 1 battle climax (cook to order, a card frozen mid-flight into the wok and the dish mid-serve, guests with wants/patience/payout, Taste x Heat forecast) → 2 Daily map → 3 market reward choice → 4 Endless settlement; every shot carries the mechanism banner or heading plus the bottom count strip
- `test-drive.mjs` — headless test: a greedy autoplayer that plays **one full run per mode** through the real modules (Classic/Daily/Challenge three-act wins, Endless looping to Watch 6 then a lose settlement, plus an idle lose path and extra Classic seeds), with act-by-act reporting and coverage assertions: counts (62/38/20/16/12/4), mode rules, every special card, **all 20 relics triggered, all 12 events with both choices, all market offer kinds, all rest choices, and all three boss rules**

License: MIT (see `LICENSE`).
