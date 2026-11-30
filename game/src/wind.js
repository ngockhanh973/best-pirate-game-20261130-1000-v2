// Wind is the first hand on the helm. It blows FROM a compass point at a
// strength in knots, it drifts and gusts, and how it meets the sails —
// beam-on or dead astern — decides both the heel and the speed. The
// compass rose in the corner reads straight from this module.
import { WIND, COMPASS, POINT_ANGLE } from './config.js';

export function makeWind(rng) {
  return {
    point: 'NW',
    from: POINT_ANGLE.NW,
    speed: 14,
    gust: 0,
    timer: 0,
    history: [],
  };
}

// Set the wind outright: the staging code and the veer event both come
// through here, so a shot's wind is a real state, never a label.
export function setWind(state, point, speed) {
  state.wind.point = point;
  state.wind.from = POINT_ANGLE[point];
  state.wind.speed = speed;
}

export function windStep(wind, dt, rng, clock) {
  wind.timer += dt;
  wind.from += (rng() - 0.5) * WIND.drift * dt;
  if (wind.timer > WIND.gustEvery) {
    wind.timer = 0;
    wind.gust = (rng() - 0.5) * 6;
  }
  wind.gust *= Math.max(0, 1 - dt * 0.4);
  wind.speed += (WIND.minSpeed + 5 + wind.gust - wind.speed) * dt * 0.15;
  if (wind.speed < WIND.minSpeed) wind.speed = WIND.minSpeed;
  if (wind.speed > WIND.maxSpeed) wind.speed = WIND.maxSpeed;
  if (clock !== undefined && Math.floor(clock) % 4 === 0 && wind.history.length < 60) {
    wind.history.push({ t: clock, speed: Math.round(wind.speed) });
  }
}

// How square the wind meets the beam: 1 with the wind abeam, 0 running
// dead before it. Both the heel and the speed read this one number.
export function beamFactor(heading, windFrom) {
  return Math.abs(Math.sin(heading - windFrom));
}

// 1.0 on a beam reach, 0.7 running downwind: a following wind pushes,
// but the sails cannot draw the way they do across it.
export function pointFactor(heading, windFrom) {
  return 0.7 + 0.3 * beamFactor(heading, windFrom);
}

export function windPointName(from) {
  let best = 'N';
  let bestD = 1e9;
  for (const p of COMPASS) {
    let d = Math.abs(from - POINT_ANGLE[p]);
    while (d > Math.PI) d = Math.PI * 2 - d;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function windLabel(wind) {
  return windPointName(wind.from) + ' ' + Math.round(wind.speed) + ' kt';
}
