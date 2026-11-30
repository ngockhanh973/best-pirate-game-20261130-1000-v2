// Shot staging: each screenshot is a real game state, built by the same
// rules the player meets, then painted by the same renderer. A seed makes
// the wind and the swell repeat, so the same shot always looks the same —
// and every canon number below is produced by calling the game's own
// functions in order, never by writing a number into a label.
//
// The canon voyage, one run through all four shots:
//   shot 1  sail out laden light: gold 1240, heel 14, speed 9.2, wind NW 14
//   shot 2  at Copperlaw, CACAO picked: gold 1240, heel 14 -> 20, speed 7.8
//   shot 3  the battle: buy (-180) -> volley -69 -> dump 6 -> 2 hits -29x2,
//           sloop strikes, prize +1400, wind veers W 18, heel 20 -> 9
//   shot 4  the tally: 1240 - 180 + 1400 + 640 - 240 = 2860, NEW BEST
import { freshState, refreshDerived, setWind } from './world.js';
import { makeEnemy, enemyStep, sinkEnemy } from './enemy.js';
import { buyCacao } from './cargo.js';
import { payWages } from './crew.js';
import { sellCargo } from './cargo.js';
import { dumpCargo } from './ballast.js';
import { fireBroadside, enemyVolley, aimArc } from './cannon.js';
import { PORTS } from './config.js';

function setSea(state, point, speed, clock) {
  setWind(state, point, speed);
  state.swell.clock = clock;
  state.clock = clock;
}

function placeSloop(state, x, y, kindIndex) {
  const e = makeEnemy(state.rng, kindIndex);
  e.x = x; e.y = y; e.heading = Math.PI * 0.8;
  e.fireTimer = 3;
  state.enemies.push(e);
  return e;
}

function fireVolley(state, target) {
  state.guns.reload = 0;
  return fireBroadside(state, state.guns, target);
}

// The title frame: laden light, heeled 14 deg, a red sail on the horizon
// 2.1 nm off, and a cannon arc bent wide of her.
export function stagePlay(state) {
  setSea(state, 'NW', 14, 42);
  state.mode = 'play';
  state.ship.x = 520; state.ship.y = 470; state.ship.heading = -Math.PI / 4;
  refreshDerived(state);
  placeSloop(state, 860, 250, 1);
  state.route = [{ x: 150, y: 640 }, { x: 300, y: 600 }, { x: 520, y: 470 }];
  return 'play';
}

// At the dock: three choices, prices and tradeoffs on the table. CACAO is
// selected (a UI selection, not a purchase yet) so the baseline still reads
// GOLD 1,240 and the preview reads heel 14 -> 20, speed 9.2 -> 7.8.
export function stageDecision(state) {
  state.mode = 'port';
  setSea(state, 'NW', 14, 18);
  state.port = PORTS[0];
  state.ship.x = 270; state.ship.y = 655; state.ship.heading = -Math.PI / 4;
  state.picked = 'cacao';
  refreshDerived(state);
  placeSloop(state, 1010, 170, 1);
  state.visited = ['Copperlaw Reach', 'Gullrest', 'Saltspire'];
  state.route = [{ x: 150, y: 640 }, { x: 400, y: 400 }, { x: 1120, y: 210 }];
  return 'port';
}

// The battle, played for real through the game's own functions:
// buy 12 cacao (-180, heel 20) -> the sloop's volley (-69, hull 31) ->
// the wind veers W 18 and 6 crates go over the side (heel 20 -> 9) ->
// two level broadsides (-29 x2, sloop 100 -> 42) -> she strikes, and the
// prize (+1400) is the tally's PRIZE line.
export function stageBattle(state) {
  setSea(state, 'NW', 14, 58);
  state.mode = 'play';
  state.ship.x = 520; state.ship.y = 480; state.ship.heading = -Math.PI / 4;
  refreshDerived(state);
  buyCacao(state, PORTS[0], 12);
  refreshDerived(state);
  const foe = placeSloop(state, 880, 330, 1);
  enemyVolley(state, foe);
  state.preDumpHeel = Math.round(state.heel);
  state.preDumpArc = aimArc(state.ship, state.heel, foe.x, foe.y);
  state.preDumpSpeed = state.speedKn;
  setWind(state, 'W', 18);
  state.ship.heading = 0;
  dumpCargo(state, 6);
  refreshDerived(state);
  fireVolley(state, foe);
  fireVolley(state, foe);
  enemyStep(foe, state, 0.016, state.rng);
  foe.x = 880; foe.y = 330; foe.heading = Math.PI * 0.8;
  state.ship.x = 520; state.ship.y = 480;
  refreshDerived(state);
  state.visited = ['Copperlaw Reach', 'Gullrest'];
  state.route = [
    { x: 150, y: 640 }, { x: 300, y: 560 }, { x: 420, y: 520 }, { x: 520, y: 480 },
  ];
  return 'play';
}

// The full canon run, played end to end: the battle above, then the sail
// to Saltspire, the sale of the hold, and the wages. The tally screen
// only sums the ledger these calls wrote.
export function stageEnd(state) {
  setSea(state, 'NW', 14, 74);
  state.mode = 'play';
  state.ship.x = 520; state.ship.y = 480; state.ship.heading = -Math.PI / 4;
  refreshDerived(state);
  state.heelHistory.push(Math.round(state.heel));
  state.windHistory.push(Math.round(state.wind.speed));
  buyCacao(state, PORTS[0], 12);
  refreshDerived(state);
  state.heelHistory.push(Math.round(state.heel));
  state.windHistory.push(Math.round(state.wind.speed));
  const foe = placeSloop(state, 880, 330, 1);
  enemyVolley(state, foe);
  state.preDumpHeel = Math.round(state.heel);
  state.preDumpArc = aimArc(state.ship, state.heel, foe.x, foe.y);
  state.preDumpSpeed = state.speedKn;
  setWind(state, 'W', 18);
  state.ship.heading = 0;
  dumpCargo(state, 6);
  refreshDerived(state);
  fireVolley(state, foe);
  fireVolley(state, foe);
  enemyStep(foe, state, 0.016, state.rng);
  refreshDerived(state);
  state.heelHistory.push(Math.round(state.heel));
  state.windHistory.push(Math.round(state.wind.speed));
  state.ship.x = 1100; state.ship.y = 240;
  state.visited = ['Copperlaw Reach', 'Gullrest', 'Saltspire'];
  state.route = [
    { x: 150, y: 640 }, { x: 320, y: 520 }, { x: 640, y: 300 },
    { x: 900, y: 300 }, { x: 1100, y: 240 },
  ];
  sellCargo(state, PORTS[1], 18, 2);
  payWages(state);
  state.heelHistory.push(Math.round(state.heel));
  state.windHistory.push(Math.round(state.wind.speed));
  state.mode = 'win';
  state.best = state.gold;
  return 'win';
}

export function stageShot(name, state) {
  const fresh = freshState(state.seed);
  const mode = name === 'play' ? stagePlay(fresh)
    : name === 'decision' ? stageDecision(fresh)
    : name === 'battle' ? stageBattle(fresh)
    : name === 'end' ? stageEnd(fresh)
    : stagePlay(fresh);
  return { state: fresh, screen: mode };
}

export { sinkEnemy };
