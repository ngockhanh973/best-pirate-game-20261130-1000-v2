// The swell is the sea breathing. A few long sine waves add up to a
// surface that lifts and drops the ship; the crest under the hull right
// now is the small extra heel the cargo maths does not explain, and the
// render layer asks this one question for the wave lines too.
import { SWELL } from './config.js';

export function makeSwell(rng) {
  return {
    phases: [rng() * 6.28, rng() * 6.28, rng() * 6.28],
    height: SWELL.height,
    clock: 0,
  };
}

export function swellStep(swell, dt) {
  swell.clock += dt;
}

// Height of the water at world point (x, y) at the swell's clock.
export function swellHeightAt(swell, x, y) {
  const t = swell.clock * SWELL.speed;
  return (
    Math.sin(x * 0.006 + t + swell.phases[0]) * 0.55 +
    Math.sin(y * 0.009 - t * 0.8 + swell.phases[1]) * 0.3 +
    Math.sin((x + y) * 0.004 + t * 0.5 + swell.phases[2]) * 0.15
  ) * swell.height;
}

// Slope of the water along the ship's beam: positive lifts starboard.
export function swellSlopeAt(swell, x, y, heading) {
  const across = heading + Math.PI / 2;
  const dx = Math.cos(across) * 26;
  const dy = Math.sin(across) * 26;
  const a = swellHeightAt(swell, x - dx, y - dy);
  const b = swellHeightAt(swell, x + dx, y + dy);
  return (b - a) / 52;
}
