// The world holds one voyage: the ship, the wind, the sea, the enemies,
// the ledger. step() moves everything one frame; the screens (title, port,
// over, win) are just modes of this same state, and the four staged shots
// are this same state driven through the same public functions.
import { SHIP, PORTS } from './config.js';
import { makeRng, between } from './random.js';
import { makeWind, windStep, setWind } from './wind.js';
import { makeSwell, swellStep, swellHeightAt, swellSlopeAt } from './swell.js';
import { heelDegrees, speedKnots, dumpCargo } from './ballast.js';
import { reloadSeconds } from './crew.js';
import { makeGuns, fireBroadside, ballsStep, enemyVolley, aimArc } from './cannon.js';
import { makeEnemy, enemyStep } from './enemy.js';
import { portAt } from './ports.js';

export function freshState(seed) {
  const dice = makeRng(seed || 7);
  const home = PORTS[0];
  return {
    seed: seed || 7, rng: dice,
    mode: 'title', clock: 0, paused: false,
    gold: SHIP.startGold, startGold: SHIP.startGold, profit: 0,
    hull: SHIP.maxHull, maxHull: SHIP.maxHull,
    crew: SHIP.startCrew, cargo: { cacao: SHIP.startCacao, powder: SHIP.startPowder },
    ship: { x: home.x + 90, y: home.y - 40, heading: -Math.PI / 4, speed: 0 },
    heel: 14, speedKn: 9.2, swellLift: 0,
    reloadSecs: reloadSeconds({ crew: SHIP.startCrew, cargo: { powder: SHIP.startPowder } }),
    wind: makeWind(dice), swell: makeSwell(dice),
    guns: makeGuns(), enemies: [], spawnTimer: 6,
    port: null, picked: null, route: [{ x: home.x, y: home.y }], routeTimer: 0,
    ledger: [{ kind: 'start', text: 'Left Copperlaw Reach with ' + SHIP.startCacao + ' cacao', gold: 0 }],
    kills: 0, dumped: 0, floatingCrates: 0, lostGold: 0, visited: ['Copperlaw Reach'],
    message: '', messageTimer: 0, shipHitFlash: 0, muzzleFlash: 0, hitFlash: 0, recoil: 0,
    lastHits: [], lastEnemyHit: 0, lastArc: null, preDumpArc: null, preDumpHeel: 0,
    best: 0, overReason: '', heelHistory: [], windHistory: [],
  };
}

export function nearestEnemy(state) {
  let pick = null;
  let pickD = 1e9;
  for (const e of state.enemies) {
    if (e.sunk || e.struck) continue;
    const d = Math.hypot(e.x - state.ship.x, e.y - state.ship.y);
    if (d < pickD) { pickD = d; pick = e; }
  }
  return pickD < 420 ? pick : null;
}

export function say(state, text) {
  state.message = text;
  state.messageTimer = 4;
}

// Recompute every number the HUD shows from the one state, so a rendered
// number and a simulated number can never drift apart.
export function refreshDerived(state) {
  state.heel = heelDegrees(state);
  state.speedKn = speedKnots(state);
  state.reloadSecs = reloadSeconds(state);
}

function decayFlashes(state, dt) {
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.shipHitFlash > 0) state.shipHitFlash -= dt * 2;
  if (state.muzzleFlash > 0) state.muzzleFlash -= dt * 2.2;
  if (state.hitFlash > 0) state.hitFlash -= dt * 1.5;
  if (state.recoil > 0) state.recoil -= dt * 1.8;
}

export function step(state, input, dt) {
  if (state.paused || state.mode === 'title') return;
  if (state.mode === 'port' || state.mode === 'over' || state.mode === 'win') {
    state.clock += dt;
    return;
  }
  state.clock += dt;
  const dice = state.rng;
  windStep(state.wind, dt, dice, state.clock);
  swellStep(state.swell, dt);
  if (state.guns.reload > 0) state.guns.reload -= dt;
  decayFlashes(state, dt);

  const ship = state.ship;
  const helm = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  ship.heading += helm * 1.9 * dt;
  const sail = (input.up ? 1 : 0) + (input.down ? -0.55 : 0);
  const wanted = sail * 150 * (0.35 + 0.65 * (state.speedKn / 12));
  ship.speed += (wanted - ship.speed) * Math.min(1, dt * 1.6);
  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;
  ship.x = Math.max(56, Math.min(1224, ship.x));
  ship.y = Math.max(120, Math.min(744, ship.y));

  const tilt = swellSlopeAt(state.swell, ship.x, ship.y, ship.heading);
  state.swellLift = swellHeightAt(state.swell, ship.x, ship.y);
  refreshDerived(state);
  state.heel = Math.max(0, Math.min(28, state.heel + tilt * 2));
  if (Math.floor(state.clock * 2) !== Math.floor((state.clock - dt) * 2)) {
    state.heelHistory.push(Math.round(state.heel));
    state.windHistory.push(Math.round(state.wind.speed));
    if (state.heelHistory.length > 48) { state.heelHistory.shift(); state.windHistory.shift(); }
  }
  state.routeTimer += dt;
  if (state.routeTimer > 1.2) {
    state.routeTimer = 0;
    const tail = state.route[state.route.length - 1];
    if (Math.hypot(tail.x - ship.x, tail.y - ship.y) > 46) state.route.push({ x: Math.round(ship.x), y: Math.round(ship.y) });
  }

  if (input.fire) {
    input.fire = false;
    const shot = fireBroadside(state, state.guns, nearestEnemy(state));
    if (!shot.ok) say(state, shot.why);
    else if (!shot.hit) say(state, 'Wide! Heel ' + Math.round(state.heel) + ' deg threw the shot off');
    else say(state, 'Hit! -' + shot.damage + ' to her hull');
  }
  if (input.dump) {
    input.dump = false;
    const heelBefore = Math.round(state.heel);
    const target = nearestEnemy(state);
    if (target) state.preDumpArc = aimArc(state.ship, heelBefore, target.x, target.y);
    state.preDumpSpeed = state.speedKn;
    const n = dumpCargo(state, 6);
    if (n > 0) {
      state.preDumpHeel = heelBefore;
      refreshDerived(state);
      say(state, 'Dumped ' + n + ' cacao — heel ' + heelBefore + ' deg to ' + Math.round(state.heel) + ' deg, guns level');
    } else say(state, 'Hold is empty — nothing to dump');
  }
  ballsStep(state.guns, dt);

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0 && state.enemies.filter((e) => !e.sunk && !e.struck).length < 2) {
    state.spawnTimer = 14 + dice() * 10;
    const foe = makeEnemy(dice);
    state.enemies.push(foe);
    say(state, 'Sail on the horizon — a ' + foe.name + '!');
  }
  for (const foe of state.enemies) enemyStep(foe, state, dt, dice);
  state.enemies = state.enemies.filter((e) => !e.sunk || e.burning < 6);

  const harbour = portAt(state, ship.x, ship.y);
  if (harbour && Math.abs(ship.speed) < 40) {
    state.mode = 'port';
    state.port = harbour;
    state.picked = null;
    ship.speed = 0;
    if (!state.visited.includes(harbour.name)) state.visited.push(harbour.name);
    state.route.push({ x: harbour.x, y: harbour.y });
  }
  if (state.gold >= SHIP.victoryGold && state.mode === 'play') {
    state.mode = 'win';
    state.best = state.gold;
  }
}

export function leavePort(state) {
  state.mode = 'play';
  state.port = null;
  state.picked = null;
  state.ship.x = Math.max(70, Math.min(1210, state.ship.x + 90));
  const msg = 'Under way — mind the wind';
  say(state, msg);
}

export function startVoyage(state) {
  state.mode = 'play';
  const msg = 'Under way from Copperlaw Reach';
  say(state, msg);
}

export { setWind };
export { enemyVolley };
