// Ports are the six anchors of the chart. Each one is an island with its
// own prices; sail inside the ring and the brig drops anchor, and the
// port screen opens with the three choices that drive the whole game.
// Saltspire pays the best cacao price on the chart — 35g a crate.
import { PORTS } from './config.js';

export function portAt(state, x, y) {
  for (const p of PORTS) {
    if (Math.hypot(p.x - x, p.y - y) < 78) return p;
  }
  return null;
}

export function bestCacaoSale() {
  let best = PORTS[0];
  for (const p of PORTS) if (p.cacaoSell > best.cacaoSell) best = p;
  return best;
}

export function portBlurb(port) {
  const best = bestCacaoSale();
  if (port.id === best.id) return 'Best cacao price on the chart — ' + port.cacaoSell + 'g a crate.';
  if (port.cacaoBuy <= 38) return 'Cheap cacao here — load deep, sell far.';
  return 'A working harbour. Powder is ' + port.powderBuy + 'g a keg.';
}

// The three ways the next voyage can go, for the debrief screen.
export const NEXT_VOYAGES = [
  'SAIL NORTH — ICE & IVORY',
  'SAIL EAST — SPICE & STORM',
  'SAIL SOUTH — WRECK & GOLD',
];
