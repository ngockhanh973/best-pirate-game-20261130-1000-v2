// Ballast is the game's one big idea: cargo IS ballast. Crates stowed low
// and kegs stowed high both pull the hull over, so a laden brig heels and
// her guns point at the sky instead of the enemy. Dump cargo and the crew
// re-trims what is left to windward — she rights herself, but the gold
// goes over the side with the crates.
import { CARGO, SHIP, TUNE } from './config.js';
import { beamFactor, pointFactor } from './wind.js';

export function cargoWeight(state) {
  return state.cargo.cacao * CARGO.cacao.tons + state.cargo.powder * CARGO.powder.tons;
}

// Heel in degrees, from the hold and the wind together. Powder heels more
// per ton than cacao because the magazine sits high: 0.375 deg a keg
// against 0.5 deg a (3-ton) crate. Canon check: 12 cacao + 8 powder under
// a NW 14 beam reach = 6 + 3 + 5.04 = 14 deg; 24 cacao = 20 deg; after
// dumping 6 crates and veering to a W 18 run, 9 + 2.25 - 2.4 = 9 deg.
export function heelDegrees(state) {
  const load = state.cargo.cacao * CARGO.cacao.heelEach + state.cargo.powder * CARGO.powder.heelEach;
  const beam = TUNE.heelBeam * state.wind.speed * beamFactor(state.ship.heading, state.wind.from);
  const trim = -Math.min(TUNE.trimCap, TUNE.trimPerCrate * (state.dumped || 0));
  return Math.max(0, Math.min(28, load + beam + trim));
}

// Speed in knots. A full hold drags, a beam wind draws best, more hands
// work the sails faster. Canon check: 9.2 kn laden light, 7.8 kn laden
// deep, 8.4 kn running light after the dump.
export function speedKnots(state) {
  const pf = pointFactor(state.ship.heading, state.wind.from);
  const v = TUNE.speedBase + TUNE.speedWind * state.wind.speed * pf
    + TUNE.speedHand * state.crew - TUNE.speedDrag * cargoWeight(state);
  return Math.max(0, Math.round(v * 10) / 10);
}

export function ballastGauge(state) {
  const w = cargoWeight(state);
  return { weight: w, max: SHIP.maxHoldTons, pct: Math.round((w / SHIP.maxHoldTons) * 100) };
}

// Throw `crates` of cacao over the side. Returns what actually went.
// Dumping costs no gold outright — the loss is the sale that never
// happens: six fewer crates in the tally at the end of the run.
export function dumpCargo(state, crates) {
  const n = Math.min(crates, state.cargo.cacao);
  if (n <= 0) return 0;
  state.cargo.cacao -= n;
  state.dumped = (state.dumped || 0) + n;
  state.floatingCrates = (state.floatingCrates || 0) + n;
  state.ledger.push({ kind: 'dump', text: 'Dumped ' + n + ' cacao to level the guns', gold: 0 });
  return n;
}
