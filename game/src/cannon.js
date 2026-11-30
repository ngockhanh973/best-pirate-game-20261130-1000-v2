// Cannon: a broadside is a curve drawn on the water, not a straight line.
// The arc bends with the heel — a heeled ship throws her shot high and
// wide, so the visible arc is the honest spread of the next volley. When
// the guns are level the shot lands; when she heels past 15 degrees the
// whole volley falls wide of the enemy, and the arc shows it missing.
import { CANNON, TUNE } from './config.js';

export function makeGuns() {
  return { balls: [], reload: 0, fired: 0, hits: 0, volleySeq: 0, applied: {} };
}

// Where the next volley will actually go. bend is the control-point offset
// of the quadratic arc, in pixels: heel x 4.5, so 14 deg bends 63 px and
// 20 deg bends 90 px — a curve you can see at 300 px, not a straight
// dashed line. miss is how far past the enemy the shot lands when the
// heel throws it wide; level guns (heel <= 12) put it on the enemy.
export function aimArc(ship, heelDeg, targetX, targetY) {
  const dx = targetX - ship.x;
  const dy = targetY - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  const px = -dy / dist;
  const py = dx / dist;
  const bend = heelDeg * CANNON.bendPerDegree;
  let mx = (ship.x + targetX) / 2 + px * bend;
  let my = (ship.y + targetY) / 2 + py * bend;
  if (my > (ship.y + targetY) / 2) { mx = (ship.x + targetX) / 2 - px * bend; my = (ship.y + targetY) / 2 - py * bend; }
  const wide = heelDeg > CANNON.missHeel;
  const miss = wide ? heelDeg * CANNON.missPerDegree : 0;
  const ax = targetX + px * miss;
  const ay = targetY + py * miss;
  return { mx, my, bend, dist, miss, wide, aimX: ax, aimY: ay, inRange: dist <= CANNON.range };
}

// Fire one volley. Damage resolves at once — the arc already told the
// truth about hit or miss — and the balls are the visual replay of the
// same arc. A level broadside deals 29; a heeled one deals 0 and the
// miss is drawn on the water.
export function fireBroadside(state, guns, target) {
  if (guns.reload > 0) return { ok: false, why: 'Reloading' };
  if (state.cargo.powder < 1) return { ok: false, why: 'No powder — buy powder at a port' };
  if (!target) return { ok: false, why: 'No enemy in range' };
  state.cargo.powder -= 1;
  guns.reload = state.reloadSecs;
  guns.fired += 1;
  guns.volleySeq += 1;
  const arc = aimArc(state.ship, state.heel, target.x, target.y);
  const hit = !arc.wide && state.heel <= TUNE.levelHeel;
  const damage = hit ? TUNE.volleyDamage : 0;
  if (hit && target) {
    target.hull -= damage;
    guns.hits += 1;
    state.hitFlash = 1;
    state.lastHits = (state.lastHits || []).concat([{ dmg: damage, x: target.x, y: target.y }]);
    if (state.lastHits.length > 4) state.lastHits.shift();
  }
  state.muzzleFlash = 1;
  state.recoil = 1;
  state.lastArc = arc;
  for (let i = 0; i < 3; i += 1) {
    const off = (i - 1) * 14;
    guns.balls.push({
      x: state.ship.x, y: state.ship.y, t: 0,
      tx: arc.aimX + off, ty: arc.aimY + off * 0.4,
      mx: arc.mx + off, my: arc.my, life: 0.9, hit,
    });
  }
  return { ok: true, arc, damage, hit };
}

// The enemy answers with a three-gun volley: 3 x 23 = 69 against the hull.
// Canon check: one volley takes the brig from 100% to 31%.
export function enemyVolley(state, enemy) {
  state.hull = Math.max(0, state.hull - TUNE.enemyVolley);
  state.lastEnemyHit = TUNE.enemyVolley;
  state.shipHitFlash = 1;
  enemy.firing = true;
  if (state.hull <= 0) {
    state.mode = 'over';
    state.overReason = 'HULL BREACHED — the sea took her at ' + state.gold + ' gold';
  }
  return TUNE.enemyVolley;
}

// Balls only fly and fade here; damage was already settled at fire time,
// so a replayed arc can never double-charge a hit.
export function ballsStep(guns, dt) {
  for (const b of guns.balls) b.t += dt / b.life;
  guns.balls = guns.balls.filter((b) => b.t < 1);
}

export function ballPos(b) {
  const t = Math.min(1, Math.max(0, b.t));
  const u = 1 - t;
  return {
    x: u * u * b.x + 2 * u * t * b.mx + t * t * b.tx,
    y: u * u * b.y + 2 * u * t * b.my + t * t * b.ty,
  };
}
