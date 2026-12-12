// Every tuning number and colour in one place. The playfield is a fixed 1280x800 logical
// area; the renderer scales it to the window, so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 800 };

export const RUN = {
  startReputation: 18,
  maxReputation: 20,
  startCoins: 0,
  potSlots: 5,
  energyPerTurn: 3,
  handSize: 5,
  guestQueue: 3,
  angryReputationLoss: 2,
  watches: 3,
};

export const WATCH_QUOTA = [4, 5, 6];
export const BOSS_TARGET = { rival: 30, critic: 22, criticTurns: 14 };

export const PALETTE = {
  backdrop: '#0a0f1e',
  skyTop: '#0b1026',
  skyMid: '#14204a',
  skyLow: '#1d3358',
  ground: '#232038',
  groundLine: '#2e2a4a',
  lantern: '#ffb347',
  lanternGlow: 'rgba(255,179,71,0.35)',
  teal: '#2dd4bf',
  tealDark: '#0f766e',
  amber: '#f59e0b',
  panel: '#171d33',
  panelEdge: '#39406b',
  card: '#f6ead2',
  cardEdge: '#8a6d3b',
  text: '#f2ead8',
  muted: '#9aa3c7',
  good: '#4ade80',
  bad: '#f87171',
  gold: '#facc15',
  wood: '#6b4423',
  woodDark: '#4a2d15',
  wok: '#2b2f3a',
  wokRim: '#565d73',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'night-market-stall.best';
