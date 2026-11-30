// Cargo is the money. Cacao is heavy and pays fat at the far ports; powder
// is light and feeds the guns. Every buy and sell is written into the
// ledger so the debrief tally is built from real trades, never invented
// numbers — the tally screen only ever sums this ledger.
import { CARGO, SHIP } from './config.js';
import { cargoWeight, heelDegrees, speedKnots } from './ballast.js';

export function cargoCount(state) {
  return state.cargo.cacao + state.cargo.powder;
}

export function buyCacao(state, port, n) {
  const cost = Math.round(port.cacaoBuy * n);
  if (state.gold < cost) return { ok: false, why: 'Not enough gold' };
  if (cargoWeight(state) + n * CARGO.cacao.tons > SHIP.maxHoldTons) {
    return { ok: false, why: 'Too heavy — dump cargo first' };
  }
  state.gold -= cost;
  state.cargo.cacao += n;
  state.ledger.push({ kind: 'buy', text: 'Bought ' + n + ' cacao at ' + port.name, gold: -cost, n });
  return { ok: true, gold: cost };
}

export function buyPowder(state, port, n) {
  const cost = Math.round(port.powderBuy * n);
  if (state.gold < cost) return { ok: false, why: 'Not enough gold' };
  if (cargoWeight(state) + n * CARGO.powder.tons > SHIP.maxHoldTons) {
    return { ok: false, why: 'Too heavy — dump cargo first' };
  }
  state.gold -= cost;
  state.cargo.powder += n;
  state.ledger.push({ kind: 'buy', text: 'Bought ' + n + ' powder at ' + port.name, gold: -cost });
  return { ok: true, gold: cost };
}

// Sell the whole hold, or part of it: cacao crates first, then powder kegs.
// Canon sale at Saltspire: 18 crates x 35g + 2 kegs x 5g = 640g.
export function sellCargo(state, port, cacaoN, powderN) {
  const c = cacaoN === undefined ? state.cargo.cacao : Math.min(cacaoN, state.cargo.cacao);
  const p = powderN === undefined ? state.cargo.powder : Math.min(powderN, state.cargo.powder);
  if (c === 0 && p === 0) return { ok: false, why: 'Hold is empty' };
  const got = Math.round(c * port.cacaoSell + p * port.powderSell);
  state.gold += got;
  state.cargo.cacao -= c;
  state.cargo.powder -= p;
  state.profit += got;
  const bits = [];
  if (c > 0) bits.push(c + ' cacao');
  if (p > 0) bits.push(p + ' powder');
  state.ledger.push({ kind: 'sell', text: 'Sold ' + bits.join(' + ') + ' at ' + port.name, gold: got, cacao: c, powder: p });
  return { ok: true, gold: got, cacao: c, powder: p };
}

// What a purchase WOULD do, worked out on a throwaway copy of the state:
// the port cards show their tradeoffs from this, so the numbers on the
// cards and the numbers in the hold can never disagree.
export function previewBuy(state, kind, n) {
  const ghost = {
    cargo: { cacao: state.cargo.cacao, powder: state.cargo.powder },
    crew: state.crew, gold: state.gold, dumped: state.dumped || 0,
    ship: { heading: state.ship.heading },
    wind: { speed: state.wind.speed, from: state.wind.from },
  };
  if (kind === 'cacao') ghost.cargo.cacao += n;
  if (kind === 'powder') ghost.cargo.powder += n;
  if (kind === 'crew') ghost.crew += n;
  return {
    heel: Math.round(heelDegrees(ghost)),
    speed: speedKnots(ghost),
    gold: ghost.gold,
    heelNow: Math.round(heelDegrees(state)),
    speedNow: speedKnots(state),
  };
}

export function cacaoTradeLine(port) {
  return 'Buy ' + port.cacaoBuy + 'g · sell ' + port.cacaoSell + 'g / crate (' + CARGO.cacao.tons + 't)';
}

export function powderTradeLine(port) {
  return 'Buy ' + port.powderBuy + 'g / keg (' + CARGO.powder.tons + 't) — feeds the guns';
}
