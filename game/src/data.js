// Static game data: 54 ingredients + 16 special cards (70 distinct cards), 44 recipes,
// 24 stall tools (relics), 16 events, 20 guest types and the 4 game modes. Pure data (plus tiny helper lookups) so the headless test driver and the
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
  bokchoy:  { id: 'bokchoy',  name: 'Bok Choy',      taste: 1, heat: 0, tags: ['veg'],                     color: '#65a30d', icon: 'bokchoy' },
  spinach:  { id: 'spinach',  name: 'Spinach',       taste: 1, heat: 1, tags: ['veg'],                     color: '#16a34a', icon: 'spinach' },
  sprouts:  { id: 'sprouts',  name: 'Bean Sprouts',  taste: 1, heat: 0, tags: ['veg'],                     color: '#d9f99d', icon: 'sprout' },
  lotus:    { id: 'lotus',    name: 'Lotus Root',    taste: 2, heat: 0, tags: ['veg'],                     color: '#fbcfe8', icon: 'lotus' },
  potato:   { id: 'potato',   name: 'Potato',        taste: 2, heat: 0, tags: ['veg', 'hearty'],           color: '#d6a856', icon: 'potato' },
  sweetpot: { id: 'sweetpot', name: 'Sweet Potato',  taste: 2, heat: 0, tags: ['veg', 'sweet'],            color: '#c2410c', icon: 'sweetpot' },
  pumpkin:  { id: 'pumpkin',  name: 'Pumpkin',       taste: 2, heat: 0, tags: ['veg', 'sweet'],            color: '#f97316', icon: 'pumpkin' },
  eggplant: { id: 'eggplant', name: 'Eggplant',      taste: 2, heat: 1, tags: ['veg'],                     color: '#7c3aed', icon: 'eggplant' },
  pepper:   { id: 'pepper',   name: 'Bell Pepper',   taste: 1, heat: 1, tags: ['veg', 'spicy-light'],      color: '#22c55e', icon: 'pepper' },
  onion:    { id: 'onion',    name: 'Red Onion',     taste: 1, heat: 1, tags: ['veg', 'spicy-light'],      color: '#c084fc', icon: 'onion' },
  ginger:   { id: 'ginger',   name: 'Ginger',        taste: 0, heat: 2, tags: ['veg', 'spicy-light'],      color: '#e7c46a', icon: 'spice' },
  peppercorn:{ id: 'peppercorn', name: 'Sichuan Pepper', taste: 0, heat: 3, tags: ['spicy'],                color: '#991b1b', icon: 'spice' },
  sesame:   { id: 'sesame',   name: 'Sesame Oil',    taste: 1, heat: 1, tags: ['veg'],                     color: '#b45309', icon: 'oil' },
  soy:      { id: 'soy',      name: 'Soy Glaze',     taste: 1, heat: 1, tags: ['veg'],                     color: '#713f12', icon: 'soy' },
  vinegar:  { id: 'vinegar',  name: 'Black Vinegar', taste: 0, heat: 1, tags: ['veg'],                     color: '#44403c', icon: 'vinegar' },
  sugar:    { id: 'sugar',    name: 'Rock Sugar',    taste: 1, heat: 0, tags: ['sweet'],                   color: '#fef3c7', icon: 'sugar' },
  honey:    { id: 'honey',    name: 'Wild Honey',    taste: 2, heat: 0, tags: ['sweet'],                   color: '#f59e0b', icon: 'honey' },
  peanut:   { id: 'peanut',   name: 'Peanuts',       taste: 2, heat: 0, tags: ['veg', 'sweet'],            color: '#d97706', icon: 'nut' },
  chestnut: { id: 'chestnut', name: 'Chestnuts',     taste: 2, heat: 0, tags: ['veg', 'sweet'],            color: '#92400e', icon: 'nut' },
  chicken:  { id: 'chicken',  name: 'Chicken',       taste: 3, heat: 1, tags: ['meat', 'hearty'],          color: '#fbbf24', icon: 'chicken' },
  duck:     { id: 'duck',     name: 'Roast Duck',    taste: 3, heat: 1, tags: ['meat', 'hearty'],          color: '#b45309', icon: 'duck' },
  lamb:     { id: 'lamb',     name: 'Lamb Skewers',  taste: 3, heat: 2, tags: ['meat', 'hearty', 'spicy-light'], color: '#9f1239', icon: 'lamb' },
  sausage:  { id: 'sausage',  name: 'Smoked Sausage', taste: 3, heat: 1, tags: ['meat', 'hearty'],         color: '#be123c', icon: 'sausage' },
  bacon:    { id: 'bacon',    name: 'Bacon',         taste: 3, heat: 1, tags: ['meat', 'hearty'],          color: '#e11d48', icon: 'bacon' },
  fish:     { id: 'fish',     name: 'River Fish',    taste: 3, heat: 0, tags: ['seafood'],                 color: '#38bdf8', icon: 'fish' },
  squid:    { id: 'squid',    name: 'Squid',         taste: 3, heat: 1, tags: ['seafood'],                 color: '#f0abfc', icon: 'squid' },
  crab:     { id: 'crab',     name: 'River Crab',    taste: 4, heat: 1, tags: ['seafood'],                 color: '#dc2626', icon: 'crab' },
  clam:     { id: 'clam',     name: 'Clams',         taste: 3, heat: 0, tags: ['seafood'],                 color: '#a8a29e', icon: 'clam' },
  oyster:   { id: 'oyster',   name: 'Oysters',       taste: 3, heat: 0, tags: ['seafood'],                 color: '#94a3b8', icon: 'oyster' },
  seaweed:  { id: 'seaweed',  name: 'Seaweed',       taste: 1, heat: 0, tags: ['veg'],                     color: '#0f766e', icon: 'seaweed' },
  ricecake: { id: 'ricecake', name: 'Rice Cakes',    taste: 2, heat: 0, tags: ['grain'],                   color: '#fef9c3', icon: 'ricecake' },
  bun:      { id: 'bun',      name: 'Steamed Bun',   taste: 2, heat: 0, tags: ['grain'],                   color: '#fff7ed', icon: 'bun' },
  flatbread:{ id: 'flatbread', name: 'Flatbread',    taste: 2, heat: 1, tags: ['grain'],                   color: '#eab308', icon: 'flatbread' },
  vermicelli:{ id: 'vermicelli', name: 'Glass Vermicelli', taste: 2, heat: 0, tags: ['noodle', 'grain'],     color: '#bae6fd', icon: 'noodles' },
  taro:     { id: 'taro',     name: 'Taro',          taste: 2, heat: 0, tags: ['veg', 'sweet', 'hearty'], color: '#c4b5fd', icon: 'taro' },
  mango:    { id: 'mango',    name: 'Mango',         taste: 3, heat: 0, tags: ['sweet'],                  color: '#fbbf24', icon: 'mango' },
  coconut:  { id: 'coconut',  name: 'Coconut Milk',  taste: 2, heat: 0, tags: ['veg', 'sweet'],           color: '#f5f5f4', icon: 'coconut' },
  mint:     { id: 'mint',     name: 'Fresh Mint',    taste: 1, heat: 1, tags: ['veg'],                    color: '#34d399', icon: 'mint' },
  saltedegg:{ id: 'saltedegg',name: 'Salted Egg Yolk', taste: 3, heat: 1, tags: ['protein', 'hearty'],    color: '#f97316', icon: 'saltedegg' },
  driedshrimp:{ id: 'driedshrimp', name: 'Dried Shrimp', taste: 3, heat: 1, tags: ['seafood'],           color: '#fb7185', icon: 'driedshrimp' },
};

export const SPECIAL_CARDS = {
  callout: { id: 'callout', name: 'Lantern Call-Out', cost: 1, kind: 'callout', icon: 'lantern', desc: 'Restore 2 patience to every guest and draw 1 card.' },
  drumcall: { id: 'drumcall', name: 'Drum Call-Out', cost: 1, kind: 'callout2', icon: 'drum', desc: 'Restore 1 patience to every guest and draw 2 cards.' },
  haggle: { id: 'haggle', name: 'Friendly Haggle', cost: 1, kind: 'haggle', icon: 'haggle', desc: 'Next dish earns 50% more coins, but every guest loses 1 patience.' },
  boldhaggle: { id: 'boldhaggle', name: 'Bold Haggle', cost: 1, kind: 'haggle2', icon: 'haggle', desc: 'Next dish earns double coins, but every guest loses 2 patience.' },
  firework: { id: 'firework', name: 'Firework Pop', cost: 0, kind: 'firework', icon: 'firework', desc: 'Free: gain 1 Heat energy and draw 1 card. The crowd gasps.' },
  tastetest: { id: 'tastetest', name: 'Taste Test', cost: 1, kind: 'draw2', icon: 'spoon', desc: 'Draw 2 cards. A quick spoonful tells you everything.' },
  slowlanterns: { id: 'slowlanterns', name: 'Slow Lanterns', cost: 2, kind: 'patience3', icon: 'lantern', desc: 'Restore 3 patience to every guest.' },
  coupon: { id: 'coupon', name: 'Golden Coupon', cost: 1, kind: 'coupon', icon: 'ticket', desc: 'Next dish earns 50% more coins, no patience cost.' },
  brothladle: { id: 'brothladle', name: 'Broth Ladle', cost: 1, kind: 'broth2', icon: 'spoon', desc: 'Gain +2 Broth Base for your next successful cook.' },
  freesample: { id: 'freesample', name: 'Free Samples', cost: 1, kind: 'sample', icon: 'tray', desc: '+2 reputation and +1 patience to every guest.' },
  rushorder: { id: 'rushorder', name: 'Rush Order', cost: 0, kind: 'rush', icon: 'flame', desc: 'Free: gain 2 Heat energy, but every guest loses 1 patience.' },
  secondhelping: { id: 'secondhelping', name: 'Second Helping', cost: 2, kind: 'draw3', icon: 'noodles', desc: 'Draw 3 cards. Hungry hands move fast.' },
  parade: { id: 'parade', name: 'Street Parade', cost: 2, kind: 'parade', icon: 'flag', desc: '+2 patience to every guest and draw 1 card.' },
  tipjar: { id: 'tipjar', name: 'Tip Jar Rattle', cost: 1, kind: 'tipjar', icon: 'coin', desc: 'Gain 8 coins now, but every guest loses 1 patience.' },
  lanternchain: { id: 'lanternchain', name: 'Light the Lantern Chain', cost: 1, kind: 'streak2', icon: 'chain', desc: 'Light 2 Lantern Streak lanterns (+20% matched coins) and draw 1 card.' },
  grandopening: { id: 'grandopening', name: 'Grand Opening Ribbon', cost: 1, kind: 'opening', icon: 'flag', desc: 'Gain 1 Heat energy, +1 patience to every guest, draw 1 card.' },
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
  { id: 'bokchoy-greens', name: 'Garlic Bok Choy Greens', ingredients: ['bokchoy', 'garlic', 'mushroom'], tags: ['veg'], bonusTaste: 2, bonusHeat: 1, blurb: 'Bright greens, wok breath.' },
  { id: 'ginger-chicken', name: 'Ginger Chicken Claypot', ingredients: ['chicken', 'ginger', 'mushroom'], tags: ['hearty'], bonusTaste: 3, bonusHeat: 2, blurb: 'Warming, peppery, deep.' },
  { id: 'duck-noodles', name: 'Roast Duck Noodle Bowl', ingredients: ['duck', 'noodles', 'scallion'], tags: ['noodle', 'hearty'], bonusTaste: 3, bonusHeat: 1, blurb: 'Crisp skin over springy strands.' },
  { id: 'lamb-skewers', name: 'Lamb Pepper Skewers', ingredients: ['lamb', 'pepper', 'onion'], tags: ['spicy', 'hearty'], bonusTaste: 3, bonusHeat: 2, blurb: 'Charred edges, cumin smoke.' },
  { id: 'crab-vermicelli', name: 'Crab Vermicelli Pot', ingredients: ['crab', 'vermicelli', 'garlic'], tags: ['seafood', 'noodle'], bonusTaste: 3, bonusHeat: 2, blurb: 'Sweet crab, glassy noodles.' },
  { id: 'squid-pepper', name: 'Squid Pepper Stir-Fry', ingredients: ['squid', 'pepper', 'chili'], tags: ['seafood', 'spicy'], bonusTaste: 3, bonusHeat: 2, blurb: 'Snappy squid, green fire.' },
  { id: 'fish-tofu-soup', name: 'Fish Tofu Soup', ingredients: ['fish', 'tofu', 'cabbage'], tags: ['seafood'], bonusTaste: 3, bonusHeat: 1, blurb: 'Milky broth, gentle flakes.' },
  { id: 'clam-vermicelli', name: 'Clam Vermicelli', ingredients: ['clam', 'vermicelli', 'garlic'], tags: ['seafood', 'noodle'], bonusTaste: 3, bonusHeat: 1, blurb: 'Briny shells, slippery strands.' },
  { id: 'oyster-pancake', name: 'Oyster Egg Pancake', ingredients: ['oyster', 'egg', 'scallion'], tags: ['seafood'], bonusTaste: 3, bonusHeat: 1, blurb: 'Crisp lace edges, plump oysters.' },
  { id: 'honey-buns', name: 'Honey Sweet Potato Buns', ingredients: ['sweetpot', 'honey', 'bun'], tags: ['sweet'], bonusTaste: 3, bonusHeat: 1, blurb: 'Pillowy, golden, sticky.' },
  { id: 'pumpkin-porridge', name: 'Pumpkin Chestnut Porridge', ingredients: ['pumpkin', 'chestnut', 'rice'], tags: ['sweet', 'veg'], bonusTaste: 3, bonusHeat: 1, blurb: 'Autumn in a warm bowl.' },
  { id: 'eggplant-pork', name: 'Eggplant Pork Pot', ingredients: ['eggplant', 'pork', 'garlic'], tags: ['hearty'], bonusTaste: 3, bonusHeat: 1, blurb: 'Silky eggplant drinks the sauce.' },
  { id: 'potato-beef', name: 'Potato Beef Braise', ingredients: ['potato', 'beef', 'onion'], tags: ['hearty'], bonusTaste: 3, bonusHeat: 1, blurb: 'Soft potatoes, rich gravy.' },
  { id: 'sausage-ricecake', name: 'Sausage Rice Cake Stir-Fry', ingredients: ['sausage', 'ricecake', 'cabbage'], tags: ['hearty'], bonusTaste: 3, bonusHeat: 2, blurb: 'Chewy cakes, smoky sausage.' },
  { id: 'bacon-flatbread', name: 'Bacon Egg Flatbread', ingredients: ['bacon', 'egg', 'flatbread'], tags: ['hearty'], bonusTaste: 3, bonusHeat: 1, blurb: 'Breakfast, but make it midnight.' },
  { id: 'sesame-spinach-noodles', name: 'Sesame Spinach Noodles', ingredients: ['spinach', 'sesame', 'noodles'], tags: ['noodle', 'veg'], bonusTaste: 2, bonusHeat: 2, blurb: 'Nutty oil, dark greens.' },
  { id: 'peanut-vermicelli', name: 'Peanut Sesame Vermicelli', ingredients: ['peanut', 'sesame', 'vermicelli'], tags: ['noodle', 'veg', 'sweet'], bonusTaste: 3, bonusHeat: 1, blurb: 'Crunch over silk.' },
  { id: 'seaweed-egg-soup', name: 'Seaweed Egg Soup', ingredients: ['seaweed', 'egg', 'tofu'], tags: ['veg'], bonusTaste: 2, bonusHeat: 1, blurb: 'Light, briny, soothing.' },
  { id: 'lotus-pork-soup', name: 'Lotus Root Pork Soup', ingredients: ['lotus', 'pork', 'ginger'], tags: ['hearty'], bonusTaste: 3, bonusHeat: 2, blurb: 'Crisp lotus, warming broth.' },
  { id: 'sprout-shrimp-noodles', name: 'Sprout Shrimp Noodles', ingredients: ['sprouts', 'shrimp', 'noodles'], tags: ['seafood', 'noodle'], bonusTaste: 3, bonusHeat: 1, blurb: 'Crunch, snap, slurp.' },
  { id: 'taro-coconut-pudding', name: 'Taro Coconut Pudding', ingredients: ['taro', 'coconut', 'sugar'], tags: ['sweet', 'veg'], bonusTaste: 3, bonusHeat: 1, blurb: 'Silky purple, warm coconut.' },
  { id: 'mango-sticky-rice', name: 'Mango Sticky Rice', ingredients: ['mango', 'rice', 'coconut'], tags: ['sweet'], bonusTaste: 4, bonusHeat: 1, blurb: 'Golden mango over pearl rice.' },
  { id: 'salted-egg-noodles', name: 'Salted Egg Yolk Noodles', ingredients: ['saltedegg', 'noodles', 'scallion'], tags: ['noodle', 'hearty'], bonusTaste: 3, bonusHeat: 2, blurb: 'Sandy gold clings to every strand.' },
  { id: 'dried-shrimp-rice', name: 'Dried Shrimp Fried Rice', ingredients: ['driedshrimp', 'rice', 'egg'], tags: ['seafood'], bonusTaste: 3, bonusHeat: 2, blurb: 'Tiny shrimp, huge umami.' },
  { id: 'mint-mushroom-rice', name: 'Mint Mushroom Rice', ingredients: ['mint', 'mushroom', 'rice'], tags: ['veg'], bonusTaste: 2, bonusHeat: 2, blurb: 'Cool mint over earthy grains.' },
  { id: 'taro-pork-stew', name: 'Taro Pork Stew', ingredients: ['taro', 'pork', 'ginger'], tags: ['hearty'], bonusTaste: 3, bonusHeat: 2, blurb: 'Melting taro, warming ginger.' },
];

export const RECIPE_BY_ID = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

export const TOOLS = [
  { id: 'iron-wok', icon: 'wok', name: 'Iron Wok', desc: 'Your wok gains +1 ingredient slot, permanently.' },
  { id: 'charcoal-stove', icon: 'stove', name: 'Charcoal Stove', desc: 'Chili heat is doubled in every dish.' },
  { id: 'lantern-signboard', icon: 'lantern', name: 'Lantern Signboard', desc: 'New guests arrive with +1 patience.' },
  { id: 'spice-jar', icon: 'jar', name: 'Secret Spice Jar', desc: 'Big Mess leftovers become stronger Broth Base (+2 more next cook).' },
  { id: 'copper-ladle', icon: 'ladle', name: 'Copper Ladle', desc: 'Every dish gains +1 Taste.' },
  { id: 'menu-board', icon: 'menu', name: 'Big Menu Board', desc: 'Draw +1 extra card each turn.' },
  { id: 'sturdy-stools', icon: 'stool', name: 'Sturdy Stools', desc: 'Guests who storm off cost 1 less reputation.' },
  { id: 'golden-bell', icon: 'bell', name: 'Golden Bell', desc: 'Call-Out cards restore +1 extra patience.' },
  { id: 'lucky-cat', icon: 'cat', name: 'Lucky Cat', desc: 'Earn 25% more coins from every dish.' },
  { id: 'bamboo-steamer', icon: 'steamer', name: 'Bamboo Steamer', desc: 'Your first cook each battle gains +3 Taste.' },
  { id: 'chili-oil-pot', icon: 'spice', name: 'Chili Oil Pot', desc: 'Spicy dishes gain +2 Heat.' },
  { id: 'jade-chopsticks', icon: 'chopsticks', name: 'Jade Chopsticks', desc: 'Matched serves pay +3 extra coins.' },
  { id: 'red-envelope', icon: 'envelope', name: 'Red Envelope', desc: 'Winning a battle pays +10 bonus coins.' },
  { id: 'porcelain-teapot', icon: 'teapot', name: 'Porcelain Teapot', desc: 'Rest stops mend +2 extra reputation.' },
  { id: 'brass-scale', icon: 'scale', name: 'Brass Scale', desc: 'Haggle cards no longer cost patience.' },
  { id: 'paper-umbrella', icon: 'umbrella', name: 'Paper Umbrella', desc: 'Events can never cost you reputation.' },
  { id: 'menu-stand', icon: 'menu', name: 'Wooden Menu Stand', desc: 'The market offers 4 choices instead of 3.' },
  { id: 'silk-apron', icon: 'apron', name: 'Silk Apron', desc: 'Big Mess leftovers gain +2 extra Broth Base.' },
  { id: 'stone-mortar', icon: 'mortar', name: 'Stone Mortar', desc: 'Garlic, Ginger and Sichuan Pepper each give +1 Heat.' },
  { id: 'mooncake-tin', icon: 'mooncake', name: 'Mooncake Tin', desc: 'Sweet dishes gain +4 Taste.' },
  { id: 'grand-lantern-chain', icon: 'chain', name: 'Grand Lantern Chain', desc: 'Lantern Streak pays +20% per lit lantern instead of +10%.' },
  { id: 'ginger-tea-kettle', icon: 'kettle', name: 'Ginger Tea Kettle', desc: 'Matched serves restore +1 patience to every other guest.' },
  { id: 'pearl-abacus', icon: 'abacus', name: 'Pearl Abacus', desc: 'Matched serves pay +1 coin per relic you own.' },
  { id: 'dragon-pepper-string', icon: 'pepperstring', name: 'Dragon Pepper String', desc: 'Spicy dishes gain +2 Taste.' },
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
  {
    id: 'lantern-festival', title: 'Lantern Festival Parade',
    text: 'A river of lanterns drifts past your stall and every face in the queue turns gold.',
    choices: [
      { label: 'Hang your brightest lanterns', detail: 'The parade slows to admire them: +3 reputation.', effect: { rep: 3 } },
      { label: 'Sell festival snacks', detail: 'Strike while the crowd glows: gain 11 coins.', effect: { coins: 11 } },
    ],
  },
  {
    id: 'supplier-gift', title: "The Supplier's Gift",
    text: 'Your oldest supplier wheels over a crate. "For the stall that never haggled me down," he says.',
    choices: [
      { label: 'Accept the crate', detail: 'A random ingredient in your deck is upgraded (+1 Taste).', effect: { upgrade: true } },
      { label: 'Pay him anyway', detail: 'Pay 5 coins; he tells the whole market: +2 reputation.', effect: { coins: -5, rep: 2 } },
    ],
  },
  {
    id: 'power-flicker', title: 'Power Flicker',
    text: 'The string lights stutter, die, and the market holds its breath in the dark.',
    choices: [
      { label: 'Cook by lantern light', detail: 'Romantic and brave: +2 reputation, +2 Broth Base.', effect: { rep: 2, broth: 2 } },
      { label: 'Wait for the grid', detail: 'Guests drift away: next battle guests arrive with -0 patience, but you save 6 coins.', effect: { coins: 6 } },
    ],
  },
  {
    id: 'stray-cat', title: 'The Stray Cat',
    text: 'A one-eared cat has decided your stall is hers now. She supervises from the crate stack.',
    choices: [
      { label: 'Feed her scraps', detail: 'She purrs at customers: +2 reputation.', effect: { rep: 2 } },
      { label: 'Put her on the signboard', detail: 'A mascot is born: gain 9 coins in photo tips.', effect: { coins: 9 } },
    ],
  },
  {
    id: 'marathon', title: 'Marathon Finish Line',
    text: 'The midnight marathon ends at your corner and a hundred runners want carbs, now.',
    choices: [
      { label: 'Serve the runners', detail: 'Noodle sales explode: gain 14 coins.', effect: { coins: 14 } },
      { label: 'Hand out free broth', detail: 'Hero of the finish line: +3 reputation.', effect: { rep: 3 } },
    ],
  },
  {
    id: 'rival-rumor', title: "A Rival's Rumor",
    text: 'Someone is whispering that your broth is just water and confidence. The queue murmurs.',
    choices: [
      { label: 'Open the pot for all to see', detail: 'Steam and honesty win: +2 reputation.', effect: { rep: 2 } },
      { label: 'Ignore the whisper', detail: 'It stings: lose 2 reputation, but your focus sharpens (+3 Broth Base).', effect: { rep: -2, broth: 3 } },
    ],
  },
  {
    id: 'dragon-dance', title: 'Dragon Dance Detour',
    text: 'A dragon dance winds straight through the market and the whole queue turns to watch the drums.',
    choices: [
      { label: 'Feed the drummers', detail: 'Pay 5 coins; the dragon bows to your stall: +3 reputation.', effect: { coins: -5, rep: 3 } },
      { label: 'Sell snacks to the crowd', detail: 'Everyone is hungry after cheering: gain 12 coins.', effect: { coins: 12 } },
    ],
  },
  {
    id: 'tea-master', title: 'The Tea Master',
    text: 'An old tea master tastes your broth, nods once, and offers to teach your kettle a trick.',
    choices: [
      { label: 'Learn the trick', detail: 'Next battle guests arrive with +2 patience.', effect: { nextPatience: 2 } },
      { label: 'Buy his best leaves', detail: 'Pay 7 coins; a random ingredient is upgraded.', effect: { coins: -7, upgrade: true } },
    ],
  },
  {
    id: 'fireworks-show', title: 'Riverside Fireworks',
    text: 'Fireworks bloom over the river and every lantern in the market looks small and brave.',
    choices: [
      { label: 'Watch with the queue', detail: 'Shared wonder: +2 reputation, +2 Broth Base.', effect: { rep: 2, broth: 2 } },
      { label: 'Keep the wok roaring', detail: 'Fireworks make people hungry: gain 13 coins.', effect: { coins: 13 } },
    ],
  },
  {
    id: 'lost-child', title: 'A Lost Little Guest',
    text: 'A small child in a paper crown is crying by the lanterns, clutching an empty bowl.',
    choices: [
      { label: 'Feed her and find her family', detail: 'The reunion is loud and happy: +3 reputation.', effect: { rep: 3 } },
      { label: 'Give her a sweet bun', detail: 'Pay 3 coins; she guards your stall like a tiny lion (+2 Broth Base).', effect: { coins: -3, broth: 2 } },
    ],
  },
];

export const INTENTS = {
  spicy: { id: 'spicy', label: 'Wants spicy', icon: 'chili' },
  vegetarian: { id: 'vegetarian', label: 'Vegetarian', icon: 'leaf' },
  noodle: { id: 'noodle', label: 'Wants noodles', icon: 'noodles' },
  seafood: { id: 'seafood', label: 'Wants seafood', icon: 'shrimp' },
  hearty: { id: 'hearty', label: 'Wants hearty', icon: 'pork' },
  sweet: { id: 'sweet', label: 'Wants sweet', icon: 'honey' },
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
  { id: 'nurse', name: 'Night Nurse', intents: ['hearty', 'vegetarian'], patience: [6, 8], coinMult: 1, blurb: 'Twelve hours on her feet.' },
  { id: 'driver', name: 'Taxi Driver', intents: ['noodle', 'spicy'], patience: [5, 7], coinMult: 1, blurb: 'Meter running, stomach louder.' },
  { id: 'musician', name: 'Street Musician', intents: ['sweet', 'vegetarian'], patience: [8, 10], coinMult: 1, blurb: 'Pays in songs and coins.' },
  { id: 'athlete', name: 'Marathon Runner', intents: ['hearty', 'sweet'], patience: [6, 9], coinMult: 1, blurb: 'Carb-loading for glory.' },
  { id: 'grandma', name: 'Neighborhood Grandma', intents: ['vegetarian', 'sweet', 'noodle'], patience: [9, 11], coinMult: 1, blurb: 'Has opinions about your broth.' },
  { id: 'apprentice', name: 'Chef Apprentice', intents: ['craving', 'spicy'], patience: [6, 8], coinMult: 2, blurb: 'Takes notes. Pays double.' },
  { id: 'fisher', name: 'River Fisher', intents: ['seafood', 'hearty'], patience: [7, 9], coinMult: 1, blurb: 'Knows exactly what fresh means.' },
  { id: 'poet', name: 'Midnight Poet', intents: ['sweet', 'noodle', 'craving'], patience: [8, 10], coinMult: 1, blurb: 'Will rhyme about your noodles.' },
  { id: 'painter', name: 'Lantern Painter', intents: ['sweet', 'vegetarian'], patience: [8, 10], coinMult: 1, blurb: 'Paints what she tastes.' },
  { id: 'conductor', name: 'Night Bus Conductor', intents: ['noodle', 'hearty'], patience: [5, 7], coinMult: 1, blurb: 'Last route, first appetite.' },
  { id: 'captain', name: 'Crab Boat Captain', intents: ['seafood', 'craving'], patience: [7, 9], coinMult: 2, blurb: 'Pays double for the real catch.' },
  { id: 'dancer', name: 'Dance Troupe Lead', intents: ['sweet', 'spicy'], patience: [6, 8], coinMult: 1, blurb: 'Encore first, supper second.' },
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
export const MARKET_POOL = [...Object.keys(INGREDIENTS), ...Object.keys(SPECIAL_CARDS)];

// The 4 modes. Rules are applied in world.js; this is the menu copy + tuning in one place.
export const MODES = [
  { id: 'classic', name: 'CLASSIC', title: 'Classic Night', color: '#f59e0b',
    lines: ['3 watches, 3 bosses.', 'Beat the Grand Critic.'],
    rules: 'Classic: 3 watches (acts), one boss per watch. Final score = coins + service.' },
  { id: 'daily', name: 'DAILY', title: 'Daily Menu', color: '#2dd4bf',
    lines: ['Same seed for everyone', 'today. Date-stamped run.'],
    rules: 'Daily: the seed is today\'s date, so every player faces the same maps, guests and market.' },
  { id: 'endless', name: 'ENDLESS', title: 'Endless Night Market', color: '#a78bfa',
    lines: ['Watches loop forever,', 'harder each loop.'],
    rules: 'Endless: after Watch 3 the night loops with bigger quotas and thinner patience. Survive for score.' },
  { id: 'challenge', name: 'CHALLENGE', title: 'Rush Hour Challenge', color: '#f87171',
    lines: ['-2 patience, +1 quota,', 'mess -1 rep. Coins x1.5,', 'final score x2.'],
    rules: 'Challenge (Rush Hour): guests -2 patience, quota +1, Big Mess -1 reputation, coins x1.5, final score x2.' },
];
export const MODE_BY_ID = Object.fromEntries(MODES.map((m) => [m.id, m]));

export const COUNTS = {
  cards: Object.keys(INGREDIENTS).length + Object.keys(SPECIAL_CARDS).length,
  ingredients: Object.keys(INGREDIENTS).length,
  specials: Object.keys(SPECIAL_CARDS).length,
  recipes: RECIPES.length,
  tools: TOOLS.length,
  guests: GUEST_TYPES.length,
  events: EVENTS.length,
  modes: MODES.length,
};
