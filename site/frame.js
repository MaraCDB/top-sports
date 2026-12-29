export const FRAME_KEY = 'top-sports.frame';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';

/** Picks the frame for a window: "phone", "console" or "none" when the game fills the page. */
export function chooseFrame({ width, height, hasFinePointer, choice }) {
  if (!hasFinePointer || height < 560) return 'none';
  const isTallEnoughForPhone = height >= 650;
  if (width >= 1120 && (choice === 'console' || !isTallEnoughForPhone)) return 'console';
  return width >= 560 && isTallEnoughForPhone ? 'phone' : 'none';
}

/** Tells whether both frames fit, so that the player can switch between them. */
export function canSwitch({ width, height, hasFinePointer }) {
  return hasFinePointer && width >= 1120 && height >= 650;
}

/** Gives the size in whole pixels of the game box inside a frame. */
export function frameSize({ width, height }, frame) {
  if (frame === 'phone') {
    const tall = Math.min(height - 76, 860);
    return { width: Math.round(Math.max(tall * 0.49, 360)), height: Math.round(tall) };
  }
  if (frame === 'console') {
    const tall = Math.min(height - 186, (width - 390) / 1.6);
    return { width: Math.round(tall * 1.6), height: Math.round(tall) };
  }
  return { width, height };
}

function openBrowserStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/**
 * Frames the game on a computer. Root receives `data-frame`, `--frame-width` and `--frame-height`,
 * and holds the `[data-frame-switch]` box with its `[data-choice]` buttons.
 */
export function createFrame({ root, storage = openBrowserStorage(), onResize }) {
  const view = root.ownerDocument.defaultView;
  const finePointer = view.matchMedia(FINE_POINTER);
  const switchBox = root.querySelector('[data-frame-switch]');
  const switchButtons = [...root.querySelectorAll('[data-choice]')];
  let choice = readChoice();

  function readChoice() {
    try {
      return storage.getItem(FRAME_KEY) === 'console' ? 'console' : 'phone';
    } catch {
      return 'phone';
    }
  }

  function saveChoice() {
    try {
      storage.setItem(FRAME_KEY, choice);
    } catch {
      return;
    }
  }

  function update() {
    const screen = { width: view.innerWidth, height: view.innerHeight, hasFinePointer: finePointer.matches };
    const frame = chooseFrame({ ...screen, choice });
    const size = frameSize(screen, frame);
    root.dataset.frame = frame;
    for (const side of ['width', 'height']) {
      if (frame === 'none') root.style.removeProperty(`--frame-${side}`);
      else root.style.setProperty(`--frame-${side}`, `${size[side]}px`);
    }
    switchBox.hidden = !canSwitch(screen);
    switchButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.choice === frame)));
    onResize({ ...size, isWide: size.width > size.height });
  }

  switchButtons.forEach((button) => button.addEventListener('click', () => {
    choice = button.dataset.choice;
    saveChoice();
    update();
  }));
  view.addEventListener('resize', update);
  finePointer.addEventListener('change', update);
  update();
}
