const KEY_BUTTONS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Space: 'a',
  Escape: 'b',
};

const HEADINGS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SHORTEST_STEP = 6;
const SIDEWAYS_COST = 2.2;

/** Turns finger, keys and console buttons into commands; a press belongs to whoever started it. */
export function createControls({ send, isPlaying }) {
  let presser = null;
  const steering = new Map();

  function startPress(owner) {
    presser = owner;
    send({ type: 'press' });
  }

  function endPress(owner, type) {
    if (presser !== owner) return;
    presser = null;
    send({ type });
  }

  function cancelPress() {
    if (presser !== null) endPress(presser, 'cancel');
  }

  function stopSteering(direction) {
    steering.delete(direction);
    send({ type: 'steer', direction, isDown: false });
  }

  function pointerDown(id, point) {
    if (!isPlaying() || presser !== null) return;
    send({ type: 'aim', point });
    startPress(id);
  }

  function pointerMove(id, point) {
    const isAnotherFinger = typeof presser === 'number' && presser !== id;
    if (isPlaying() && !isAnotherFinger) send({ type: 'aim', point });
  }

  function button(name, isDown, source) {
    if (!isDown) {
      if (name === 'a') endPress(source, 'release');
      else if (steering.get(name) === source) stopSteering(name);
      return;
    }
    if (name === 'b') {
      if (isPlaying()) cancelPress();
      send({ type: 'back' });
    } else if (!isPlaying()) {
      send(name === 'a' ? { type: 'confirm' } : { type: 'move', direction: name });
    } else if (name === 'a') {
      if (presser === null) startPress(source);
    } else if (!steering.has(name)) {
      steering.set(name, source);
      send({ type: 'steer', direction: name, isDown: true });
    }
  }

  function releaseAll() {
    cancelPress();
    [...steering.keys()].forEach(stopSteering);
  }

  return {
    pointerDown,
    pointerMove,
    pointerUp: (id) => endPress(id, 'release'),
    pointerCancel: (id) => endPress(id, 'cancel'),
    button,
    releaseAll,
  };
}

function capturePointer(element, pointerId) {
  try {
    element.setPointerCapture(pointerId);
  } catch {
    return;
  }
}

/** Listens to the game field, the keyboard of the page and the `[data-button]` buttons found in root. */
export function connectControls(controls, { field, root, page }) {
  const pointOf = (event) => {
    const box = field.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top, isTouch: event.pointerType !== 'mouse' };
  };

  field.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    capturePointer(field, event.pointerId);
    controls.pointerDown(event.pointerId, pointOf(event));
  });
  field.addEventListener('pointermove', (event) => controls.pointerMove(event.pointerId, pointOf(event)));
  field.addEventListener('pointerup', (event) => controls.pointerUp(event.pointerId));
  field.addEventListener('pointercancel', (event) => controls.pointerCancel(event.pointerId));
  field.addEventListener('contextmenu', (event) => event.preventDefault());

  page.addEventListener('keydown', (event) => {
    const name = KEY_BUTTONS[event.code];
    if (!name || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!event.repeat) controls.button(name, true, 'keyboard');
  });
  page.addEventListener('keyup', (event) => {
    const name = KEY_BUTTONS[event.code];
    if (!name) return;
    event.preventDefault();
    controls.button(name, false, 'keyboard');
  });
  page.addEventListener('blur', () => controls.releaseAll());

  root.querySelectorAll('[data-button]').forEach((element) => {
    const release = () => controls.button(element.dataset.button, false, 'console');
    element.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      capturePointer(element, event.pointerId);
      controls.button(element.dataset.button, true, 'console');
    });
    element.addEventListener('pointerup', release);
    element.addEventListener('pointercancel', release);
  });
}

/** Gives the choice the arrows move to, or the current one when there is nothing that way. */
export function nextFocus(rectangles, current, direction) {
  const from = rectangles[current];
  if (!from) return 0;
  const [headingX, headingY] = HEADINGS[direction];
  let best = current;
  let bestCost = Infinity;
  rectangles.forEach((to, index) => {
    const offsetX = to.left + to.width / 2 - (from.left + from.width / 2);
    const offsetY = to.top + to.height / 2 - (from.top + from.height / 2);
    const ahead = offsetX * headingX + offsetY * headingY;
    if (ahead < SHORTEST_STEP) return;
    const cost = ahead + Math.abs(offsetX * headingY + offsetY * headingX) * SIDEWAYS_COST;
    if (cost < bestCost) {
      best = index;
      bestCost = cost;
    }
  });
  return best;
}
