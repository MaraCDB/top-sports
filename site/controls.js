const KEY_BUTTONS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Space: 'a',
  Escape: 'b',
};

const PRESS_KEYS = [...Object.keys(KEY_BUTTONS), 'Enter', 'NumpadEnter'];
const OUTER_CONTROLS = '#lab, [data-choice]';
const QUIET_TIME = 600;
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

const isShortcut = ({ altKey, ctrlKey, metaKey }) => altKey || ctrlKey || metaKey;

/**
 * Follows what is held down anywhere in `page`: fingers, mouse, pen, console buttons, Enter and the keys of the game.
 * `awaitQuiet(onQuiet)` calls `onQuiet` once, after 0.6 s with nothing pressed; every press starts the wait again and `stopWaiting` drops it.
 * `beganEarly(click)` tells whether the finger, mouse or pen of a click went down before what `onQuiet` shows was on screen.
 */
export function watchPresses(page) {
  const held = new Set();
  const pressTimes = new Map();
  let shownAt = 0;
  let onQuiet = null;
  let timer = null;

  function finish() {
    const announceQuiet = onQuiet;
    onQuiet = null;
    shownAt = Infinity;
    announceQuiet();
    page.requestAnimationFrame((frameTime) => (shownAt = frameTime));
  }

  function restart() {
    page.clearTimeout(timer);
    if (onQuiet && !held.size) timer = page.setTimeout(finish, QUIET_TIME);
  }

  function press(source) {
    held.add(source);
    restart();
  }

  function release(source) {
    held.delete(source);
    restart();
  }

  function releaseAll() {
    held.clear();
    restart();
  }

  const listen = (type, listener) => page.addEventListener(type, listener, { capture: true });
  listen('pointerdown', ({ button, pointerId, timeStamp }) => {
    pressTimes.set(pointerId, timeStamp);
    if (button === 0) press(pointerId);
  });
  listen('pointerup', ({ pointerId }) => release(pointerId));
  listen('pointercancel', ({ pointerId }) => release(pointerId));
  listen('keydown', (event) => {
    if (PRESS_KEYS.includes(event.code) && !isShortcut(event)) press(event.code);
  });
  listen('keyup', ({ code, key }) => {
    if (key === 'Meta') releaseAll();
    else if (PRESS_KEYS.includes(code)) release(code);
  });
  listen('visibilitychange', releaseAll);
  page.addEventListener('blur', releaseAll);

  return {
    awaitQuiet(listener) {
      onQuiet = listener;
      restart();
    },
    stopWaiting() {
      page.clearTimeout(timer);
      onQuiet = null;
    },
    beganEarly: ({ pointerId }) => pressTimes.get(pointerId) < shownAt,
  };
}

function capturePointer(element, pointerId) {
  try {
    element.setPointerCapture(pointerId);
  } catch {
    return;
  }
}

/**
 * Listens to the game field, the keyboard of the page and the `[data-button]` buttons found in root.
 * The space bar on a control outside the frame presses that control; Enter kept down presses once.
 */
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
    if (event.repeat && event.key === 'Enter') event.preventDefault();
    const name = KEY_BUTTONS[event.code];
    if (!name || isShortcut(event)) return;
    event.preventDefault();
    if (event.repeat) return;
    const outerControl = name === 'a' && event.target.closest(OUTER_CONTROLS);
    if (outerControl) outerControl.click();
    else controls.button(name, true, 'keyboard');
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
