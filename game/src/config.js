// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.
// Gobble Dash: the turkey runs left to right and the world scrolls past it.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many pixels the turkey covers per metre of escape distance. */
export const PX_PER_METRE = 10;

/** Distance, in metres, the turkey must cover to escape the farm for good. */
export const ESCAPE_METRES = 1000;

/** The turkey's body box, in pixels, while standing, running and jumping. */
export const TURKEY = {
  x: 260,
  width: 64,
  height: 66,
  slideHeight: 34,
  jumpSpeed: 980,
  gravity: 2600,
  /** Seconds of mercy after a stumble, while the turkey flashes and cannot be hit. */
  invulnerable: 1.6,
};

/** The farmer: how far behind the turkey he starts, and how he closes in and falls back. */
export const FARMER = {
  startGap: 190,
  /** Pixels he lunges forward each time the turkey stumbles. */
  lunge: 95,
  /** Pixels a second he falls back while the turkey runs clean. */
  fallBack: 16,
  /** He catches the turkey when the gap shrinks to this many pixels. */
  catchGap: 26,
  width: 74,
  height: 128,
};

/** Stumbles the turkey can take before the farmer grabs it. */
export const LIVES = 3;

/** Run speed, in pixels a second, by zone: it grows as the turkey gets nearer the kitchen. */
export const SPEED = { base: 300, perZone: 45, perMetre: 0.06, max: 560 };

/** The three stretches of the escape, by distance in metres. */
export const ZONES = [
  { name: 'Farmyard', until: 300 },
  { name: 'Barnyard', until: 700 },
  { name: 'Kitchen', until: Infinity },
];

/** Obstacle kinds: what they are, how big, and how the turkey gets past them. */
export const OBSTACLES = {
  fence: { width: 46, height: 62, pass: 'jump', points: 5 },
  hay: { width: 84, height: 58, pass: 'jump', points: 5 },
  pumpkin: { width: 56, height: 48, pass: 'jump', points: 5 },
  puddle: { width: 110, height: 18, pass: 'jump', points: 5 },
  knife: { width: 96, height: 30, hang: true, pass: 'slide', points: 10 },
  oven: { width: 120, height: 150, pass: 'jump', points: 15 },
};

/** Seconds between obstacle spawns, by zone (earlier zones are kinder). */
export const SPAWN = { base: 1.35, perZone: -0.22, min: 0.62, jitter: 0.55 };

/** Pickups: corn for points, pie for a feast, a golden feather for a brave burst. */
export const PICKUPS = {
  corn: { size: 26, points: 10 },
  pie: { size: 30, points: 25 },
  feather: { size: 30, seconds: 4 },
};

/** Seconds between pickups, and the odds of each kind. */
export const PICKUP_SPAWN = { interval: 2.6, jitter: 1.4, pieChance: 0.18, featherChance: 0.1 };

/** How many obstacles and pickups can exist at once; the pools are allocated once, at boot. */
export const POOL_SIZE = 48;

export const PALETTE = {
  skyTop: '#f7b267',
  skyMid: '#f4845f',
  skyLow: '#e85d75',
  sun: '#ffd166',
  cloud: '#fff3e0',
  hillFar: '#c98f4e',
  hillNear: '#a9713a',
  ground: '#7a4a21',
  grass: '#5d8a3c',
  grassDark: '#4a7030',
  barn: '#a63d2f',
  barnRoof: '#7c2d22',
  hay: '#e8b64c',
  fence: '#8a5a2b',
  turkeyBody: '#8a5230',
  turkeyDark: '#6e3f22',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c96f2e'],
  head: '#e8e0d0',
  beak: '#f2a541',
  wattle: '#e5534b',
  leg: '#e8a33c',
  farmerShirt: '#3e6fb0',
  farmerOveralls: '#2f4d7a',
  farmerHat: '#d9a441',
  farmerSkin: '#e8b88a',
  knifeBlade: '#d7dce3',
  knifeHandle: '#4a2f1d',
  oven: '#3a3f4a',
  ovenGlow: '#ff9f1c',
  tile: '#e8dcc8',
  tileDark: '#d5c4a5',
  corn: '#f2c94c',
  pie: '#c96f4e',
  feather: '#ffd94a',
  panel: '#2b2118',
  panelEdge: '#e8a33c',
  text: '#fff6e8',
  muted: '#e8cfa8',
  danger: '#ff5d5d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
