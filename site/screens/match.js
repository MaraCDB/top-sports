import { STEP, takeSteps } from '../rules.js';
import { createStrip } from './announce.js';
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

/**
 * Closes a match, checked once per frame: `settings.emit` gets `stageWon` or `end` when the match first has an outcome,
 * `onEnd` gets the result and the record held before this match when the match first has a result.
 */
export function createClosing({ match, settings: { mode, stage, difficulty, emit }, onEnd }) {
  let isCounted = false;
  let isEnded = false;
  let previousRecord;

  function countOutcome() {
    const outcome = match.outcome();
    if (!outcome) return;
    isCounted = true;
    ({ previousRecord } = emit(outcome.isStage ? { type: 'stageWon', stage } : { type: 'end', mode, difficulty, score: outcome.score }));
  }

  return {
    check() {
      if (!isCounted) countOutcome();
      const result = !isEnded && match.result();
      if (!result) return;
      isEnded = true;
      onEnd(result, previousRecord);
    },
    get isEnded() {
      return isEnded;
    },
  };
}

const albums = new WeakMap();

/** The pictures of a sport, filled in when they arrive and kept for the next matches; those that failed are asked again. */
export function picturesOf(part) {
  const album = albums.get(part) ?? { pictures: {}, isAsked: false };
  albums.set(part, album);
  if (!album.isAsked) {
    album.isAsked = true;
    Promise.resolve()
      .then(() => part.loadPictures())
      .then((loaded) => {
        const arrived = Object.entries(loaded).filter(([, picture]) => picture);
        Object.assign(album.pictures, Object.fromEntries(arrived));
        album.isAsked = arrived.length === Object.keys(loaded).length;
      })
      .catch(() => {
        album.isAsked = false;
      });
  }
  return album.pictures;
}

/**
 * Draws a match in `box` and runs it on `canvas` until `leave`.
 * `onEnd` gets the result and the previous record once, when the match first has a result.
 * `onAnnounce` is called when the strip of a won sticker appears, unless the outcome is known and the closing panel is about to open.
 */
export function showMatch(box, { canvas, part, settings, announcements, onAnnounce, onBack, onEnd }) {
  const document = box.ownerDocument;
  const window = document.defaultView;
  const pen = canvas.getContext('2d');
  const counterPicture = element(document, 'div');
  const counter = element(document, 'div', { className: 'counter', role: 'img' }, [counterPicture]);
  const message = element(document, 'p', { className: 'message', 'aria-live': 'polite' });
  const back = element(document, 'button', { type: 'button', className: 'back' }, ['‹ Modi']);
  back.addEventListener('click', onBack);
  canvas.setAttribute('aria-label', part.texts.fieldLabel ?? 'Campo di gioco');
  const strip = createStrip(document);
  box.replaceChildren(canvas, counter, element(document, 'div', { className: 'status' }, [back, message]), strip.node);

  const match = part.createMatch(settings);
  const pictures = picturesOf(part);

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
    if (counter.getAttribute('aria-label') !== label) {
      counterPicture.innerHTML = html;
      counter.setAttribute('aria-label', label);
    }
    const sentence = match.message();
    if (message.textContent !== sentence) message.textContent = sentence;
  }

  let announced = null;

  function announce() {
    const id = closing.isEnded ? null : announcements.current();
    if (id === announced) return;
    announced = id;
    strip.show(id);
    if (id && !match.outcome()) onAnnounce();
  }

  function update(dt) {
    announcements.update(dt);
    match.update(dt);
  }

  const loop = createLoop({ match: { update }, draw });
  const closing = createClosing({
    match,
    settings,
    onEnd(result, previousRecord) {
      loop.pause();
      onEnd(result, previousRecord);
    },
  });
  let request = window.requestAnimationFrame(tick);

  function tick(now) {
    request = window.requestAnimationFrame(tick);
    loop.frame(now);
    showTexts();
    closing.check();
    announce();
  }

  return {
    match,
    aim(point) {
      const { x, y } = part.toField(point, view());
      match.aim(x, y);
    },
    pause: loop.pause,
    resume: loop.resume,
    isPlaying: () => !loop.isPaused && !closing.isEnded,
    leave: () => window.cancelAnimationFrame(request),
  };
}
