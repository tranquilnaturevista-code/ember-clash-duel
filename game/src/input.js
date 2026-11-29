// Keyboard (two players on one keyboard) and mouse input.
// Held keys give each fighter a move direction; one-shot presses (start,
// pause, attacks are edge-triggered by the world) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost and
// never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HOWTO = 4;

// Player 1: A/D move, W jump, S block, F jab, G kick, H special.
// Player 2: arrows move/jump/block, K jab, L kick, ; (Semicolon) special.
const P1 = { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', jab: 'KeyF', kick: 'KeyG', special: 'KeyH' };
const P2 = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', jab: 'KeyK', kick: 'KeyL', special: 'Semicolon' };
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const HOWTO = new Set(['KeyC']);

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let click = null; // {x, y} in CSS pixels, consumed once

  function press(code) {
    if (CONFIRM.has(code)) { actions |= ACTION_CONFIRM; return true; }
    if (PAUSE.has(code)) { actions |= ACTION_PAUSE; return true; }
    if (HOWTO.has(code)) { actions |= ACTION_HOWTO; return true; }
    return false;
  }

  const GAME_KEYS = new Set([
    ...Object.values(P1), ...Object.values(P2),
    ...CONFIRM, ...PAUSE, ...HOWTO,
  ]);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) { event.preventDefault(); return; }
    held.add(event.code);
    press(event.code);
    if (GAME_KEYS.has(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top, w: rect.width, h: rect.height };
    actions |= ACTION_CONFIRM;
  });

  function pad(map) {
    return {
      left: held.has(map.left),
      right: held.has(map.right),
      up: held.has(map.up),
      down: held.has(map.down),
      jab: held.has(map.jab),
      kick: held.has(map.kick),
      special: held.has(map.special),
    };
  }

  return {
    /** Held-key state for both fighters. */
    pads() { return [pad(P1), pad(P2)]; },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last click (canvas CSS pixels), consumed once. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
