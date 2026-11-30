// Input: keyboard helm plus mouse clicks on canvas buttons. The render
// layer publishes the live button rectangles here, so a click is just a
// lookup — and every button the render draws is reachable by keyboard too.
export function makeInput() {
  return { up: false, down: false, left: false, right: false, fire: false, dump: false, buttons: [] };
}

export function registerButtons(input, list) {
  input.buttons = list;
}

export function buttonAt(input, x, y) {
  for (const b of input.buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function keyDown(input, code, state, actions) {
  if (KEYMAP[code]) { input[KEYMAP[code]] = true; return true; }
  if (code === 'Space') { input.fire = true; return true; }
  if (code === 'KeyC') { input.dump = true; return true; }
  if (code === 'KeyP') { actions.togglePause(); return true; }
  if (code === 'Enter') { actions.confirm(); return true; }
  if (code === 'Digit1') { actions.pick(0); return true; }
  if (code === 'Digit2') { actions.pick(1); return true; }
  if (code === 'Digit3') { actions.pick(2); return true; }
  if (code === 'Escape') { actions.escape(); return true; }
  return false;
}

export function keyUp(input, code) {
  if (KEYMAP[code]) input[KEYMAP[code]] = false;
}
