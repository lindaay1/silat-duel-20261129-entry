// Keyboard input for two players sharing one keyboard.
// Player 1 (Raka): A/D move, W jump, S block, F punch, G kick, H jurus.
// Player 2 (Sinta): arrows move/jump/block, "," punch, "." kick, "/" jurus.
// Enter starts the match and rematches; the game also starts on click.
export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  punch: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  punch: 'Comma',
  kick: 'Period',
  special: 'Slash',
};

const HANDLED = new Set([
  ...Object.values(P1_KEYS),
  ...Object.values(P2_KEYS),
  'Enter',
  'Space',
]);

/** Tracks which physical keys are held, and edge presses since last poll. */
export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.onKeyDown = (event) => {
      if (HANDLED.has(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.held.add(event.code);
    };
    this.onKeyUp = (event) => {
      this.held.delete(event.code);
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  /** True while the mapped key is held down. */
  down(keys, action) {
    return this.held.has(keys[action]);
  }

  /** True once for a key pressed since the last frame; consumed on read. */
  wasPressed(keys, action) {
    const code = keys[action];
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      return true;
    }
    return false;
  }

  /** True once for a raw key pressed since the last frame. */
  wasPressedCode(code) {
    if (this.pressed.has(code)) {
      this.pressed.delete(code);
      return true;
    }
    return false;
  }

  /** Forget presses so a stale Enter cannot skip a screen. */
  clearPressed() {
    this.pressed.clear();
  }
}
