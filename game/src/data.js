// Static game data: ingredients, special cards, the 18 recipes, stall tools, events and
// guest types. Pure data (plus tiny helper lookups) so the headless test driver and the
// browser game share exactly the same rules.

export const INGREDIENTS = {
  noodles:  { id: 'noodles',  name: 'Noodles',       taste: 2, heat: 0, tags: ['noodle', 'grain'],        color: '#e8c97a', icon: 'noodles' },
  rice:     { id: 'rice',     name: 'Rice',          taste: 2, heat: 0, tags: ['grain'],                   color: '#f3ede0', icon: 'rice' },
  egg:      { id: 'egg',      name: 'Farm Egg',      taste: 2, heat: 0, tags: ['protein'],                 color: '#ffd94d', icon: 'egg' },
  scallion: { id: 'scallion', name: 'Scallion',      taste: 1, heat: 1, tags: ['veg', 'spicy-light'],      color: '#4ade80', icon: 'scallion' },
  chili:    { id: 'chili',    name: 'Chili',         taste: 0, heat: 3, tags: ['spicy'],                   color: '#ef4444', icon: 'chili' },
  pork:     { id: 'pork',     name: 'Pork Belly',    taste: 3, heat: 1, tags: ['meat', 'hearty'],          color: '#f19bb4', icon: 'pork' },
  beef:     { id: 'beef',     name: 'Beef Shank',    taste: 3, heat: 1, tags: ['meat', 'hearty'],          color: '#b0543f', icon: 'beef' },
  shrimp:   { id: 'shrimp',   name: 'River Shrimp',  taste: 3, heat: 1, tags: ['seafood'],                 color: '#fb923c', icon: 'shrimp' },
  tofu:     { id: 'tofu',     name: 'Silken Tofu',   taste: 2, heat: 0, tags: ['veg', 'protein'],          color: '#fdf6e3', icon: 'tofu' },
  tomato:   { id: 'tomato',   name: 'Tomato',        taste: 2, heat: 1, tags: ['veg'],                     color: '#f87171', icon: 'tomato' },
  garlic:   { id: 'garlic',   name: 'Garlic',        taste: 1, heat: 2, tags: ['veg', 'spicy-light'],      color: '#e7d8b7', icon: 'garlic' },
  cabbage:  { id: 'cabbage',  name: 'Cabbage',       taste: 1, heat: 0, tags: ['veg'],                     color: '#86c06c', icon: 'cabbage' },
  mushroom: { id: 'mushroom', name: 'Mushroom',      taste: 2, heat: 0, tags: ['veg'],                     color: '#d9b48f', icon: 'mushroom' },
  corn:     { id: 'corn',     name: 'Sweet Corn',    taste: 2, heat: 0, tags: ['veg', 'sweet'],            color: '#fde047', icon: 'corn' },
};

export const SPECIAL_CARDS = {
  callout: { id: 'callout', name: 'Lantern Call-Out', cost: 1, kind: 'callout', desc: 'Restore 2 patience to every guest and draw 1 card.' },
  drumcall: { id: 'drumcall', name: 'Drum Call-Out', cost: 1, kind: 'callout2', desc: 'Restore 1 patience to every guest and draw 2 cards.' },
  haggle: { id: 'haggle', name: 'Friendly Haggle', cost: 1, kind: 'haggle', desc: 'Next dish earns 50% more coins, but every guest loses 1 patience.' },
  boldhaggle: { id: 'boldhaggle', name: 'Bold Haggle', cost: 1, kind: 'haggle2', desc: 'Next dish earns double coins, but every guest loses 2 patience.' },
};

export const RECIPES = [
  { id: 'scallion-noodles', name: 'Scallion Oil Noodles', ingredients: ['noodles', 'scallion', 'garlic'], tags: ['noodle', 'veg'], bonusTaste: 2, bonusHeat: 1, blurb: 'Glossy noodles, fragrant oil.' },
  { id: 'tomato-egg', name: 'Tomato Egg Stir-Fry', ingredients: ['tomato', 'egg', 'scallion'], tags: ['veg'], bonusTaste: 2, bonusHeat: 1, blurb: 'Home-style comfort in a bowl.' },
  { id: 'mapo-tofu', name: 'Mapo Tofu', ingredients: ['tofu', 'pork', 'chili'], tags: ['spicy', 'hearty'], bonusTaste: 2, bonusHeat: 2, blurb: 'Numbing, fiery, unforgettable.' },
  { id: 'beef-noodle-soup', name: 'Beef Noodle Soup', ingredients: ['beef', 'noodles', 'cabbage'], tags: ['noodle', 'hearty'], bonusTaste: 3, bonusHeat: 1, blurb: 'A deep, slow-simmered broth.' },
  { id: 'shrimp-omelette', name: 'Shrimp Omelette', ingredients: ['shrimp', 'egg', 'scallion'], tags: ['seafood'], bonusTaste: 2, bonusHeat: 1, blurb: 'Golden edges, sweet shrimp.' },
  { id: 'malatang', name: 'Malatang Pot', ingredients: ['tofu', 'cabbage', 'chili', 'mushroom'], tags: ['spicy', 'veg'], bonusTaste: 3, bonusHeat: 3, blurb: 'A bubbling communal cauldron.' },
  { id: 'braised-pork-rice', name: 'Braised Pork Rice', ingredients: ['pork', 'rice', 'egg'], tags: ['hearty'], bonusTaste: 3, bonusHeat: 1, blurb: 'Sticky, savory, generous.' },
  { id: 'fried-rice', name: 'Golden Fried Rice', ingredients: ['rice', 'egg', 'scallion'], tags: ['veg'], bonusTaste: 2, bonusHeat: 1, blurb: 'Wok-kissed grains, smoky breath.' },
  { id: 'dumpling-soup', name: 'Dumpling Soup', ingredients: ['pork', 'cabbage', 'garlic'], tags: ['hearty'], bonusTaste: 2, bonusHeat: 2, blurb: 'Plump parcels in clear broth.' },
  { id: 'shrimp-fried-rice', name: 'Shrimp Fried Rice', ingredients: ['shrimp', 'rice', 'egg'], tags: ['seafood'], bonusTaste: 3, bonusHeat: 1, blurb: 'Ocean sweetness, wok fire.' },
  { id: 'mushroom-noodles', name: 'Mushroom Noodle Stir-Fry', ingredients: ['mushroom', 'noodles', 'garlic'], tags: ['noodle', 'veg'], bonusTaste: 2, bonusHeat: 2, blurb: 'Earthy, garlicky, slurpable.' },
  { id: 'beef-rice-bowl', name: 'Beef Rice Bowl', ingredients: ['beef', 'rice', 'corn'], tags: ['hearty', 'sweet'], bonusTaste: 3, bonusHeat: 1, blurb: 'Sweet corn under tender beef.' },
  { id: 'sweet-corn-soup', name: 'Sweet Corn Soup', ingredients: ['corn', 'egg', 'mushroom'], tags: ['sweet', 'veg'], bonusTaste: 2, bonusHeat: 1, blurb: 'Sunshine in a porcelain bowl.' },
  { id: 'spicy-shrimp-noodles', name: 'Spicy Shrimp Noodles', ingredients: ['shrimp', 'noodles', 'chili'], tags: ['seafood', 'spicy', 'noodle'], bonusTaste: 3, bonusHeat: 2, blurb: 'Fire meets the tide.' },
  { id: 'garden-tofu-rice', name: 'Garden Tofu Rice', ingredients: ['tofu', 'rice', 'cabbage'], tags: ['veg'], bonusTaste: 2, bonusHeat: 1, blurb: 'Quiet greens, soft tofu.' },
  { id: 'tomato-beef-stew', name: 'Tomato Beef Stew', ingredients: ['tomato', 'beef', 'garlic'], tags: ['hearty', 'veg'], bonusTaste: 3, bonusHeat: 2, blurb: 'Slow red comfort.' },
  { id: 'chili-pork-rice', name: 'Chili Pork Rice', ingredients: ['pork', 'rice', 'chili'], tags: ['spicy', 'hearty'], bonusTaste: 2, bonusHeat: 3, blurb: 'A bold, hungry-plate hero.' },
  { id: 'golden-feast', name: "Chef's Golden Feast", ingredients: ['beef', 'shrimp', 'egg', 'mushroom'], tags: ['seafood', 'hearty'], bonusTaste: 4, bonusHeat: 2, blurb: 'Surf and turf, stall-style royalty.' },
];

export const RECIPE_BY_ID = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

export const TOOLS = [
  { id: 'iron-wok', name: 'Iron Wok', desc: 'Your wok gains +1 ingredient slot, permanently.' },
  { id: 'charcoal-stove', name: 'Charcoal Stove', desc: 'Chili heat is doubled in every dish.' },
  { id: 'lantern-signboard', name: 'Lantern Signboard', desc: 'New guests arrive with +1 patience.' },
  { id: 'spice-jar', name: 'Secret Spice Jar', desc: 'Big Mess leftovers become stronger Broth Base (+2 more next cook).' },
  { id: 'copper-ladle', name: 'Copper Ladle', desc: 'Every dish gains +1 Taste.' },
  { id: 'menu-board', name: 'Big Menu Board', desc: 'Draw +1 extra card each turn.' },
  { id: 'sturdy-stools', name: 'Sturdy Stools', desc: 'Guests who storm off cost 1 less reputation.' },
  { id: 'golden-bell', name: 'Golden Bell', desc: 'Call-Out cards restore +1 extra patience.' },
  { id: 'lucky-cat', name: 'Lucky Cat', desc: 'Earn 25% more coins from every dish.' },
];

export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((t) => [t.id, t]));

// Event effects are plain descriptors the world interprets:
// { coins, rep, broth, upgrade, nextPatience }
export const EVENTS = [
  {
    id: 'rain', title: 'Sudden Rain Shower',
    text: 'Fat drops drum on the awning and the crowd scatters for cover. Your lanterns gutter in the wind.',
    choices: [
      { label: 'Reinforce the awning (pay 5 coins)', detail: 'Keep the stall dry and the reputation spotless.', effect: { coins: -5 } },
      { label: 'Weather the storm', detail: 'Lose 2 reputation, but the soaked crowd loves your resilience (+2 Broth Base).', effect: { rep: -2, broth: 2 } },
    ],
  },
  {
    id: 'inspection', title: 'Health Inspection',
    text: 'An inspector with a clipboard eyes your cutting board, your ladle, and the mysterious puddle by the drain.',
    choices: [
      { label: 'Offer a tasting plate (pay 8 coins)', detail: 'A free bowl buys a glowing report: +2 reputation.', effect: { coins: -8, rep: 2 } },
      { label: 'Stand on ceremony', detail: 'Risk it: lose 3 reputation if the puddle tells its story.', effect: { rep: -3 } },
    ],
  },
  {
    id: 'viral', title: 'Viral Food Blogger',
    text: 'A food blogger with ten thousand followers films your stall and asks, on camera, for your signature dish.',
    choices: [
      { label: 'Serve the signature, on the house', detail: 'Pay 4 coins in ingredients; the video earns +3 reputation.', effect: { coins: -4, rep: 3 } },
      { label: 'Charge full price', detail: 'Honest work, honest pay: gain 10 coins, no buzz.', effect: { coins: 10 } },
    ],
  },
  {
    id: 'surge', title: 'Ingredient Price Surge',
    text: 'The midnight market wholesaler triples his prices on eggs and greens. Everyone is feeling squeezed.',
    choices: [
      { label: 'Stock up early (pay 6 coins)', detail: 'A fresh crate arrives: upgrade a random ingredient in your deck.', effect: { coins: -6, upgrade: true } },
      { label: 'Ride it out', detail: 'No cost, no gain. The night is long either way.', effect: {} },
    ],
  },
  {
    id: 'wallet', title: 'A Lost Wallet',
    text: 'Under a stool you find a fat wallet stuffed with cash and a very anxious owner searching the crowd.',
    choices: [
      { label: 'Return it untouched', detail: 'The owner hugs you and word spreads: +2 reputation.', effect: { rep: 2 } },
      { label: 'Keep the cash', detail: 'Gain 12 coins. Someone at the market saw everything: -2 reputation.', effect: { coins: 12, rep: -2 } },
    ],
  },
  {
    id: 'musician', title: 'Midnight Musician',
    text: 'A street musician sets up by your lanterns and plays a sweet, sleepy tune. The queue sways along.',
    choices: [
      { label: 'Tip the musician (pay 5 coins)', detail: 'The crowd lingers happily: +2 reputation.', effect: { coins: -5, rep: 2 } },
      { label: 'Just listen', detail: 'Free music, calmer guests: next battle guests arrive with +2 patience.', effect: { nextPatience: 2 } },
    ],
  },
];

export const INTENTS = {
  spicy: { id: 'spicy', label: 'Wants spicy', icon: 'chili' },
  vegetarian: { id: 'vegetarian', label: 'Vegetarian', icon: 'scallion' },
  noodle: { id: 'noodle', label: 'Wants noodles', icon: 'noodles' },
  seafood: { id: 'seafood', label: 'Wants seafood', icon: 'shrimp' },
  hearty: { id: 'hearty', label: 'Wants hearty', icon: 'pork' },
  sweet: { id: 'sweet', label: 'Wants sweet', icon: 'corn' },
  craving: { id: 'craving', label: 'Craving a specific dish', icon: 'star' },
};

export const GUEST_TYPES = [
  { id: 'worker', name: 'Night-Shift Worker', intents: ['hearty', 'noodle', 'spicy'], patience: [7, 9], coinMult: 1, blurb: 'Off shift, ravenous, kind.' },
  { id: 'student', name: 'Hungry Student', intents: ['noodle', 'hearty', 'sweet'], patience: [6, 8], coinMult: 1, blurb: 'Exam week fuel.' },
  { id: 'elder', name: 'Evening Elder', intents: ['vegetarian', 'noodle', 'sweet'], patience: [8, 10], coinMult: 1, blurb: 'Slow walker, sharp tongue.' },
  { id: 'vendor', name: 'Fellow Vendor', intents: ['spicy', 'hearty', 'vegetarian'], patience: [7, 9], coinMult: 1, blurb: 'Judges your wok like a rival.' },
  { id: 'blogger', name: 'Food Blogger', intents: ['craving', 'seafood', 'spicy'], patience: [6, 8], coinMult: 2, blurb: 'Pays double. Posts everything.' },
  { id: 'kid', name: 'Excited Kid', intents: ['sweet'], patience: [5, 7], coinMult: 1, blurb: 'Wants something sweet, fast.' },
  { id: 'inspector-guest', name: 'Off-Duty Inspector', intents: ['vegetarian', 'hearty', 'seafood'], patience: [7, 9], coinMult: 1, blurb: 'Watches. Writes things down.' },
  { id: 'traveler', name: 'Night Traveler', intents: ['noodle', 'seafood', 'vegetarian'], patience: [7, 10], coinMult: 1, blurb: 'Just missed the last bus.' },
];

export const STARTING_DECK = [
  'noodles', 'noodles', 'noodles',
  'rice', 'rice', 'rice',
  'egg', 'egg',
  'scallion', 'scallion',
  'chili',
  'pork', 'pork',
  'tofu', 'tofu',
  'tomato', 'tomato',
  'beef', 'shrimp', 'garlic',
];

export const SPECIAL_STARTING = ['callout', 'callout', 'haggle'];

// Ingredient ids the market can offer (the full pantry).
export const MARKET_POOL = [...Object.keys(INGREDIENTS), 'callout', 'drumcall', 'haggle', 'boldhaggle'];
