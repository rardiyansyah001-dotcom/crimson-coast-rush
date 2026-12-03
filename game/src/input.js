// CRIMSON COAST RUSH — keyboard and mouse input.
// One job: turn keys and clicks into the intents the game reads.

export function createInput() {
  const keys = new Set();
  const state = {
    throttle: false,
    brake: false,
    left: false,
    right: false,
    drift: false,
    nitro: false,
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    pressed: new Set(),
  };
  const codeMap = {
    ArrowUp: 'throttle', KeyW: 'throttle',
    ArrowDown: 'brake', KeyS: 'brake',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'drift',
    ShiftLeft: 'nitro', ShiftRight: 'nitro',
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) state.pressed.add(e.code);
    keys.add(e.code);
    sync();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    sync();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    sync();
  });
  window.addEventListener('mousemove', (e) => {
    const rect = document.querySelector('canvas').getBoundingClientRect();
    state.mouse.x = (e.clientX - rect.left) * (1280 / rect.width);
    state.mouse.y = (e.clientY - rect.top) * (800 / rect.height);
  });
  window.addEventListener('mousedown', (e) => {
    const rect = document.querySelector('canvas').getBoundingClientRect();
    state.mouse.clickX = (e.clientX - rect.left) * (1280 / rect.width);
    state.mouse.clickY = (e.clientY - rect.top) * (800 / rect.height);
    state.mouse.clicked = true;
  });
  // Several codes share one intent (arrows and WASD), so an intent is on
  // when ANY of its codes is held — never let a later, unpressed code
  // overwrite an earlier, pressed one.
  function sync() {
    for (const name of ['throttle', 'brake', 'left', 'right', 'drift', 'nitro']) {
      state[name] = false;
    }
    for (const [code, name] of Object.entries(codeMap)) {
      if (keys.has(code)) state[name] = true;
    }
  }
  return state;
}

export function consumePress(state, code) {
  if (state.pressed.has(code)) {
    state.pressed.delete(code);
    return true;
  }
  return false;
}

export function consumeClick(state) {
  if (state.mouse.clicked) {
    state.mouse.clicked = false;
    return { x: state.mouse.clickX, y: state.mouse.clickY };
  }
  return null;
}
