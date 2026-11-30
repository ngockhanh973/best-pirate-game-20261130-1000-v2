// Crew are hands on deck. More hands means the guns reload faster and the
// sails are worked harder — but every hand draws wages at the end of the
// voyage, and the tally charges them honestly: 24 hands at 10g is 240g.
import { CREW } from './config.js';
import { TUNE } from './config.js';

// Reload in seconds. Powder matters as much as hands: a full magazine
// means the gun crews never wait for shot. Canon check: 24 hands + 8 kegs
// = 3.6s; +8 kegs = 1.6s (reload -2s); +6 hands = 2.6s (reload -1s).
export function reloadSeconds(state) {
  const t = TUNE.reloadBase - state.crew * TUNE.reloadPerHand - state.cargo.powder * TUNE.reloadPerKeg;
  return Math.max(TUNE.reloadFloor, Math.round(t * 10) / 10);
}

export function hireCrew(state, port, batches) {
  const hands = batches * CREW.hireBatch;
  const cost = batches * CREW.hireBatch * TUNE.hirePerHand + port.crewWage;
  if (state.gold < cost) return { ok: false, why: 'Not enough gold' };
  state.gold -= cost;
  state.crew += hands;
  state.ledger.push({ kind: 'hire', text: 'Hired ' + hands + ' hands at ' + port.name, gold: -cost });
  return { ok: true, hands, gold: cost };
}

export function wageBill(state) {
  return state.crew * TUNE.wagePerHand;
}

export function payWages(state) {
  const bill = wageBill(state);
  state.gold -= bill;
  state.ledger.push({ kind: 'wages', text: 'Crew wages — ' + state.crew + ' hands', gold: -bill, hands: state.crew });
  return bill;
}
