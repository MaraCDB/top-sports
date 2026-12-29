import { STEP, takeSteps } from '../rules.js';
import { element } from './dom.js';

const MAX_PIXEL_RATIO = 2;

/** Fixed step clock of a match: each frame plays the steps that are due, then draws once. */
export function createLoop({ match, draw }) {
  let last = null;
  let owed = 0;
  let isPaused = false;
  return {
    frame(now) {
      if (!isPaused && last !== null) {
        const due = takeSteps(owed, (now - last) / 1000);
        owed = due.owed;
        for (let step = 0; step < due.steps; step += 1) match.update(STEP);
      }
      last = now;
      draw();
    },
    pause() {
      isPaused = true;
    },
    resume() {
      isPaused = false;
      last = null;
      owed = 0;
    },
    get isPaused() {
      return isPaused;
    },
  };
}

function loadPicturesInto(pictures, part) {
  Promise.resolve()
    .then(() => part.loadPictures())
    .then((loaded) => Object.assign(pictures, loaded))
    .catch(() => {});
}

/**
 * Draws a match in `box` and runs it on `canvas` until `leave`.
 * `onEnd` gets the result once, when the match first has one.
 */
export function showMatch(box, { canvas, part, settings, onBack, onEnd }) {
  const document = box.ownerDocument;
  const window = document.defaultView;
  const pen = canvas.getContext('2d');
  const counterPicture = element(document, 'div', { 'aria-hidden': 'true' });
  const counterLabel = element(document, 'span', { className: 'visually-hidden' });
  const counter = element(document, 'div', { className: 'counter', 'aria-live': 'polite' }, [counterPicture, counterLabel]);
  const message = element(document, 'p', { className: 'message', 'aria-live': 'polite' });
  const back = element(document, 'button', { type: 'button', className: 'back' }, ['‹ Modi']);
  back.addEventListener('click', onBack);
  canvas.setAttribute('aria-label', part.texts.fieldLabel ?? 'Campo di gioco');
  box.replaceChildren(canvas, counter, element(document, 'div', { className: 'status' }, [back, message]));

  const match = part.createMatch(settings);
  const pictures = {};
  loadPicturesInto(pictures, part);

  function view() {
    const isWide = box.closest('[data-shape]')?.dataset.shape === 'wide';
    return { width: canvas.clientWidth, height: canvas.clientHeight, isWide };
  }

  function draw() {
    const { width, height, isWide } = view();
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    part.drawScene(pen, { width, height, isWide }, match.state, { isCalm: settings.isCalm, hasTreat: settings.hasTreat, pictures });
  }

  function showTexts() {
    const { label, html } = match.counter();
    if (counterLabel.textContent !== label) {
      counterPicture.innerHTML = html;
      counterLabel.textContent = label;
    }
    const sentence = match.message();
    if (message.textContent !== sentence) message.textContent = sentence;
  }

  const loop = createLoop({ match, draw });
  let isFinished = false;
  let request = window.requestAnimationFrame(tick);

  function tick(now) {
    request = window.requestAnimationFrame(tick);
    loop.frame(now);
    showTexts();
    const result = !isFinished && match.result();
    if (!result) return;
    isFinished = true;
    loop.pause();
    onEnd(result);
  }

  return {
    match,
    aim(point) {
      const { x, y } = part.toField(point, view());
      match.aim(x, y);
    },
    pause: loop.pause,
    resume: loop.resume,
    isPlaying: () => !loop.isPaused && !isFinished,
    leave: () => window.cancelAnimationFrame(request),
  };
}
