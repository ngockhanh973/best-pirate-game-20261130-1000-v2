// TIDEWRAKE v2 — the tuning table. Every number the voyage runs on lives
// here, in one place, so the four staged shots and live play can never
// disagree: heel, speed, reload, prices and damage are all functions of
// these constants, and the canon run falls out of them by arithmetic.
export const CANVAS = { width: 1280, height: 800 };

// Salt-chart dusk, kept from v1: deep teal sea, sunset gold, parchment
// panels, ink rules. The identity is the chart, not the chrome.
export const PALETTE = {
  seaDeep: '#0e3a40',
  seaMid: '#14655f',
  seaLight: '#2e8b7a',
  sunGold: '#f2a33c',
  ember: '#c0392b',
  parch: '#f3e6c8',
  parchDark: '#e2cf9f',
  ink: '#14232b',
  foam: '#eaf3ec',
  rope: '#8a6b45',
};

export const FONTS = {
  display: 'Georgia, "Times New Roman", serif',
  body: 'system-ui, -apple-system, "Segoe UI", sans-serif',
};

export const SHIP = {
  name: 'Brine Meridian',
  captain: 'Ilsa Karrow',
  homePort: 'Copperlaw Reach',
  maxHull: 100,
  startGold: 1240,
  startCacao: 12,
  startPowder: 8,
  startCrew: 24,
  maxHoldTons: 120,
  victoryGold: 2500,
};

// The six ports of the chart. buy/sell are per crate (cacao) or per keg
// (powder); crewWage is the signing fee for a batch of hands.
export const PORTS = [
  { id: 'copperlaw', name: 'Copperlaw Reach', x: 150, y: 640, cacaoBuy: 15, cacaoSell: 30, powderBuy: 17.5, powderSell: 4, crewWage: 50 },
  { id: 'saltspire', name: 'Saltspire', x: 1180, y: 180, cacaoBuy: 38, cacaoSell: 35, powderBuy: 24, powderSell: 5, crewWage: 55 },
  { id: 'gullrest', name: 'Gullrest', x: 640, y: 175, cacaoBuy: 48, cacaoSell: 32, powderBuy: 30, powderSell: 4, crewWage: 70 },
  { id: 'blacktide', name: 'Blacktide Quay', x: 1150, y: 640, cacaoBuy: 36, cacaoSell: 34, powderBuy: 22, powderSell: 5, crewWage: 65 },
  { id: 'marrow', name: 'Marrow Cay', x: 120, y: 170, cacaoBuy: 52, cacaoSell: 29, powderBuy: 28, powderSell: 4, crewWage: 50 },
  { id: 'wreckbell', name: 'Wreckbell Sound', x: 660, y: 650, cacaoBuy: 44, cacaoSell: 33, powderBuy: 27, powderSell: 5, crewWage: 62 },
];

export const CARGO = {
  cacao: { label: 'CACAO', unit: 'crates', tons: 3, heelEach: 0.5 },
  powder: { label: 'POWDER', unit: 'kegs', tons: 1, heelEach: 0.375 },
};

// Tuning behind the canon numbers. Powder stows high in the magazine, so
// each keg heels the brig more than a low-stowed cacao crate does; dumping
// crates lets the crew re-trim ballast to windward, which is what levels
// the guns again.
export const TUNE = {
  heelBeam: 0.36,
  trimPerCrate: 0.4,
  trimCap: 4,
  speedBase: 6.73,
  speedWind: 0.127,
  speedHand: 0.1,
  speedDrag: 0.039,
  reloadBase: 9.6,
  reloadPerHand: 1 / 6,
  reloadPerKeg: 0.25,
  reloadFloor: 0.6,
  wagePerHand: 10,
  hirePerHand: 25,
  hireFee: 50,
  volleyDamage: 29,
  levelHeel: 15,
  enemyVolley: 69,
  prizePerHull: 14,
};

export const CREW = { hireBatch: 6 };

export const CANNON = {
  range: 460,
  bendPerDegree: 4.5,
  missPerDegree: 2.2,
  missHeel: 12,
};

export const ENEMY = {
  kinds: [
    { name: 'Red Lugger', sails: 2, hull: 70, speed: 110 },
    { name: 'Crimson Sloop', sails: 1, hull: 100, speed: 125 },
    { name: 'Scarlet Brig', sails: 3, hull: 120, speed: 100 },
  ],
};

export const WIND = { minSpeed: 8, maxSpeed: 19, drift: 0.05, gustEvery: 9 };

export const SWELL = { height: 9, period: 2.6, speed: 0.55 };

// Canvas angle of each compass point (0 = east, clockwise, y down):
// north points up the screen, west points left.
export const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const POINT_ANGLE = {
  N: -Math.PI / 2, NE: -Math.PI / 4, E: 0, SE: Math.PI / 4,
  S: Math.PI / 2, SW: (3 * Math.PI) / 4, W: Math.PI, NW: (-3 * Math.PI) / 4,
};
