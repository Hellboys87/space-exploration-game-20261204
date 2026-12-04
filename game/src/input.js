// Starlight Charter — input: keyboard thrust plus mouse autopilot and buttons.
// WASD / arrows fly the ship, E scans, F docks, Space brakes. Clicking a site
// on the map sets an autopilot target; the on-screen buttons do the same jobs
// for mouse-only players. All state lives in one plain object.

export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    brake: false,
    scanPressed: false, // edge-triggered, consumed by the game loop
    dockPressed: false, // edge-triggered, consumed by the game loop
    click: null, // {x, y} in canvas pixels, consumed by the game loop
    paused: false,
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'brake',
};

export function bindKeyboard(input, canvas, onPause, onRestart, onMute) {
  window.addEventListener('keydown', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) {
      input[mapped] = true;
      event.preventDefault();
      return;
    }
    if (event.repeat) return;
    if (event.code === 'KeyE') input.scanPressed = true;
    if (event.code === 'KeyF') input.dockPressed = true;
    if (event.code === 'KeyP') onPause();
    if (event.code === 'KeyR') onRestart();
    if (event.code === 'KeyM') onMute();
  });
  window.addEventListener('keyup', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) input[mapped] = false;
  });
  window.addEventListener('blur', () => {
    input.up = false;
    input.down = false;
    input.left = false;
    input.right = false;
    input.brake = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
}

export function bindButtons(input, ids) {
  const scanBtn = document.getElementById(ids.scan);
  const dockBtn = document.getElementById(ids.dock);
  const brakeBtn = document.getElementById(ids.brake);
  if (scanBtn) scanBtn.addEventListener('click', () => { input.scanPressed = true; });
  if (dockBtn) dockBtn.addEventListener('click', () => { input.dockPressed = true; });
  if (brakeBtn) {
    brakeBtn.addEventListener('mousedown', () => { input.brake = true; });
    brakeBtn.addEventListener('mouseup', () => { input.brake = false; });
    brakeBtn.addEventListener('mouseleave', () => { input.brake = false; });
  }
}
