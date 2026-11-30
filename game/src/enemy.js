// The enemy: red-flagged raiders that close on the brig, fire when they
// are near, and burn when their hull gives out. They appear on the horizon
// first as a sail, so the player always sees the fight coming — and the
// port screen keeps one on the horizon too, so the threat never leaves
// the frame. A raider that drops to 42% hull breaks off and flees.
import { ENEMY, TUNE } from './config.js';
import { pick, between } from './random.js';
import { enemyVolley } from './cannon.js';

export function makeEnemy(rng, kindIndex) {
  const kind = ENEMY.kinds[kindIndex !== undefined ? kindIndex : Math.floor(rng() * ENEMY.kinds.length)];
  const edge = Math.floor(rng() * 4);
  const x = edge === 0 ? between(rng, 200, 1080) : edge === 1 ? 60 : edge === 2 ? 1220 : between(rng, 200, 1080);
  const y = edge === 0 ? 130 : edge === 1 ? between(rng, 200, 600) : edge === 2 ? between(rng, 200, 600) : 700;
  return {
    name: kind.name, sails: kind.sails, hull: kind.hull, maxHull: kind.hull,
    speed: kind.speed, reward: kind.hull * TUNE.prizePerHull,
    x, y, heading: rng() * Math.PI * 2, fireTimer: between(rng, 2, 4),
    sunk: false, burning: 0, struck: false, prizeTaken: false, firing: false,
  };
}

export function enemyStep(e, state, dt, rng) {
  if (e.sunk) {
    e.burning += dt;
    return;
  }
  if (e.struck) return;
  const dx = state.ship.x - e.x;
  const dy = state.ship.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  const want = Math.atan2(dy, dx);
  let d = want - e.heading;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  e.heading += Math.max(-1.4 * dt, Math.min(1.4 * dt, d));
  const closing = dist > 260 ? 1 : dist < 170 ? -0.5 : 0.2;
  e.x += Math.cos(e.heading) * e.speed * closing * dt;
  e.y += Math.sin(e.heading) * e.speed * closing * dt;
  e.x = Math.max(40, Math.min(1240, e.x));
  e.y = Math.max(110, Math.min(740, e.y));
  e.fireTimer -= dt;
  if (e.fireTimer <= 0 && dist < 380) {
    e.fireTimer = 3.4 + rng() * 1.6;
    enemyVolley(state, e);
  } else {
    e.firing = false;
  }
  if (e.hull <= 0 && !e.sunk) sinkEnemy(state, e);
  else if (e.hull > 0 && e.hull <= e.maxHull * 0.45 && !e.struck) strikeEnemy(state, e);
}

// A raider at 45% hull or less strikes her colours: the fight is over and
// the prize is the brig's. She stays visible at her remaining hull — the
// tally's PRIZE line is this moment, not a sinking somewhere off-screen.
export function strikeEnemy(state, e) {
  e.struck = true;
  e.firing = false;
  if (!e.prizeTaken) {
    e.prizeTaken = true;
    state.kills += 1;
    state.gold += e.reward;
    state.profit += e.reward;
    state.ledger.push({ kind: 'loot', text: 'The ' + e.name + ' struck — prize ' + e.reward + 'g', gold: e.reward });
  }
}

export function sinkEnemy(state, e) {
  e.sunk = true;
  e.burning = 0;
  if (!e.prizeTaken) {
    e.prizeTaken = true;
    state.kills += 1;
    state.gold += e.reward;
    state.profit += e.reward;
    state.ledger.push({ kind: 'loot', text: 'Took the ' + e.name + ' — prize ' + e.reward + 'g', gold: e.reward });
  }
}
