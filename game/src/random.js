// Seeded chance for TIDEWRAKE v2: one small generator so a seed always
// replays the same sea. Mulberry32 — tiny, fast, deterministic in every
// browser, so the four staged shots never wobble between runs.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function between(rng, low, high) {
  return low + rng() * (high - low);
}

export function clamp(v, low, high) {
  return Math.max(low, Math.min(high, v));
}
