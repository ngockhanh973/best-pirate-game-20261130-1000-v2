// TIDEWRAKE v2 bootstrap: canvas, loop, input wiring, and the test hooks
// — render_game_to_text and advanceTime. A ?shot= query stages a
// screenshot scene instead of starting the title screen; a staged scene
// never steps the simulation, so its numbers stay exactly as staged.
import { CANVAS } from './config.js';
import { freshState, step, startVoyage, leavePort } from './world.js';
import { render } from './render.js';
import { makeInput, keyDown, keyUp, buttonAt } from './input.js';
import { stageShot } from './shots.js';
import { buyCacao, buyPowder, sellCargo } from './cargo.js';
import { hireCrew } from './crew.js';
import { say } from './world.js';

const board = document.getElementById('game');
const g = board.getContext('2d');
board.width = CANVAS.width;
board.height = CANVAS.height;

const query = new URLSearchParams(location.search);
const seed = Number(query.get('seed') || 7);
let state = freshState(seed);
const input = makeInput();
let staged = null;

if (query.get('shot')) {
  staged = stageShot(query.get('shot'), state);
  state = staged.state;
}

function fitBoard() {
  const scale = Math.min(window.innerWidth / CANVAS.width, window.innerHeight / CANVAS.height);
  board.style.width = Math.floor(CANVAS.width * scale) + 'px';
  board.style.height = Math.floor(CANVAS.height * scale) + 'px';
}
window.addEventListener('resize', fitBoard);
fitBoard();

const moves = {
  togglePause() {
    if (state.mode === 'play') { state.paused = !state.paused; }
  },
  confirm() {
    if (state.mode === 'title') startVoyage(state);
    else if (state.mode === 'port') {
      if (state.picked) moves.pick(['cacao', 'powder', 'crew'].indexOf(state.picked));
      else leavePort(state);
    }
    else if (state.mode === 'over' || state.mode === 'win') restart();
  },
  escape() {
    if (state.mode === 'port') leavePort(state);
  },
  // A port pick is two moves: select the card (preview), then confirm the
  // purchase. The first click shows the tradeoff; the second spends gold.
  pick(i) {
    if (state.mode !== 'port' || !state.port) return;
    const id = ['cacao', 'powder', 'crew'][i];
    const port = state.port;
    if (state.picked !== id) {
      state.picked = id;
      say(state, 'Selected ' + id.toUpperCase() + ' — press ENTER to buy');
      return;
    }
    const res = i === 0 ? buyCacao(state, port, 12)
      : i === 1 ? buyPowder(state, port, 8)
      : hireCrew(state, port, 1);
    state.picked = null;
    say(state, res.ok ? 'Done — check the hold' : res.why);
  },
};

function restart() {
  state = freshState(seed);
  staged = null;
  startVoyage(state);
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyS' && state.mode === 'port' && state.port) {
    const res = sellCargo(state, state.port);
    say(state, res.ok ? 'Sold for ' + res.gold + 'g' : res.why);
    return;
  }
  keyDown(input, e.code, state, moves);
});
window.addEventListener('keyup', (e) => keyUp(input, e.code));

const clickMoves = {
  sail: () => startVoyage(state),
  leave: () => leavePort(state),
  'buy-cacao': () => moves.pick(0),
  'buy-powder': () => moves.pick(1),
  'buy-crew': () => moves.pick(2),
  again: () => restart(),
};

board.addEventListener('click', (e) => {
  const rect = board.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (CANVAS.width / rect.width);
  const y = (e.clientY - rect.top) * (CANVAS.height / rect.height);
  const id = buttonAt(input, x, y);
  if (!id) return;
  const run = clickMoves[id];
  if (run) run();
});

let prev = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  if (!staged) step(state, input, dt);
  else if (state.mode === 'play') state.clock += dt;
  render(g, state, input);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// Deterministic hooks for testing: a text snapshot of the state, and a way
// to push the simulation forward without waiting on the frame loop.
window.render_game_to_text = function renderGameToText() {
  return JSON.stringify({
    mode: state.mode, gold: state.gold, hull: state.hull, crew: state.crew,
    cargo: state.cargo, heel: Math.round(state.heel), speedKn: state.speedKn,
    kills: state.kills, ports: state.visited.length, profit: state.profit,
    wind: windShort(state), ship: { x: Math.round(state.ship.x), y: Math.round(state.ship.y) },
    enemies: state.enemies.length, ledger: state.ledger.length,
    picked: state.picked || null,
  });
};

function windShort(st) {
  return st.wind.point + ' ' + Math.round(st.wind.speed);
}

window.advanceTime = function advanceTime(ms) {
  const steps = Math.ceil(ms / 16);
  for (let i = 0; i < steps; i += 1) step(state, input, 0.016);
  render(g, state, input);
  return window.render_game_to_text();
};
window.__shotReady = true;
