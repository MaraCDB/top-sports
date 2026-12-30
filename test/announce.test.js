import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { SPORTS, stickersOf } from '../site/data.js';
import { createGame } from '../site/game.js';
import { applyEvent } from '../site/progress.js';
import { STEP } from '../site/rules.js';
import { createSave, hasTreat, repairSave } from '../site/save.js';
import { createAnnouncements } from '../site/screens/announce.js';
import { createSounds } from '../site/sounds.js';
import { SPORT_PARTS } from '../site/sports/index.js';

const TRIAL_SAVES = new URL('../tools/saves/', import.meta.url);
const LAST_STEPS = {
  basket: { type: 'miss' },
  football: { type: 'offTarget', outcome: 'wide' },
  hurdles: { type: 'hit', kind: 'hurdle' },
  frisbee: { type: 'catch', metres: 30 },
};
const TWO_AT_ONCE = { type: 'score', made: 10 };
const ENDED = { outcome: { score: 7 }, result: { score: 7, title: '7 su 10' } };

const readTrial = (sportId) => readFileSync(new URL(`${sportId}.json`, TRIAL_SAVES), 'utf8').trim();

globalThis.Path2D = class {};
globalThis.Image = class {
  set src(url) {
    setImmediate(() => this.onerror(new Error(url)));
  }
};

const played = [];
globalThis.AudioContext = class {
  constructor() {
    Object.assign(this, { state: 'running', currentTime: 0, sampleRate: 1000, destination: {} });
  }
  node() {
    const parameter = { setValueAtTime: (value) => played.push(value), exponentialRampToValueAtTime() {} };
    return { connect: (to) => to, start() {}, stop() {}, gain: parameter, frequency: parameter, detune: {}, Q: {} };
  }
  createGain() {
    return this.node();
  }
  createOscillator() {
    return this.node();
  }
  createBiquadFilter() {
    return this.node();
  }
  createBufferSource() {
    return this.node();
  }
  createBuffer(channels, length) {
    return { getChannelData: () => new Float32Array(length) };
  }
};

const heard = () => played.splice(0);

function notesOf(name) {
  const sounds = createSounds({ random: () => 0.5 });
  sounds.wake();
  sounds.play(name);
  return heard();
}

const STICKER_SOUND = notesOf('sticker');
const FANFARE = notesOf('fanfare');

const createPen = () => new Proxy({}, { get: (styles, name) => (name in styles ? styles[name] : () => ({ addColorStop() {} })) });

function createNode(document) {
  const attributes = new Map();
  const listeners = {};
  const pen = createPen();
  const node = {
    ownerDocument: document,
    className: '',
    hidden: false,
    children: [],
    dataset: {},
    style: { removeProperty() {} },
    classList: { add() {}, remove() {}, toggle() {} },
    append: (...children) => node.children.push(...children),
    replaceChildren: (...children) => (node.children = children),
    setAttribute: (name, value) => attributes.set(name, String(value)),
    getAttribute: (name) => attributes.get(name) ?? null,
    removeAttribute: (name) => attributes.delete(name),
    addEventListener: (type, listener) => (listeners[type] = listener),
    fire: (type, event) => listeners[type](event),
    click: (event = {}) => listeners.click(event),
    getContext: () => pen,
    querySelector: () => null,
    querySelectorAll: () => [],
    closest: () => null,
    focus: () => (document.activeElement = node),
  };
  Object.defineProperty(node, 'textContent', {
    get: () => node.children.map((child) => child.textContent ?? child).join(''),
    set(text) {
      node.children = [text];
    },
  });
  return node;
}

const nodesIn = (node) => (node.children ?? []).flatMap((child) => [child, ...nodesIn(child)]);
const find = (node, isWanted) => nodesIn(node).filter(({ children }) => children).find(isWanted);
const findClass = (node, name) => find(node, ({ className }) => className.split(' ').includes(name));

/** The history of a browser: going back takes effect only at `arrive`, as in a real page. */
function createHistory(onArrival) {
  const entries = [null];
  let index = 0;
  let asked = 0;
  return {
    replaceState: (state) => (entries[index] = state),
    pushState(state) {
      index += 1;
      entries.splice(index, Infinity, state);
    },
    back: () => (asked -= 1),
    arrive() {
      index += asked;
      asked = 0;
      onArrival({ state: entries[index] });
    },
  };
}

/** The service worker of a browser whose page already runs a saved copy. */
function createServiceWorker() {
  const listeners = {};
  const worker = {
    controller: {},
    asked: 0,
    addEventListener: (type, listener) => (listeners[type] = listener),
    getRegistration: async () => ({ update: async () => (worker.asked += 1) }),
    takeOver: () => listeners.controllerchange(),
  };
  return worker;
}

/** A game whose basket match does only what the test says, seen as the player sees and hears it. */
function startGame(save = createSave(), { isEmbedded = true, serviceWorker } = {}) {
  const done = [];
  const listeners = {};
  const pageListeners = {};
  const firePage = (type, event) => pageListeners[type].forEach((listener) => listener(event));
  const history = createHistory((event) => firePage('popstate', event));
  const document = {
    visibilityState: 'visible',
    createElement: () => createNode(document),
    addEventListener: (type, listener) => (listeners[type] ??= []).push(listener),
    removeEventListener() {},
  };
  let frames = [];
  let now = 0;
  let timer = null;
  const consoleB = createNode(document);
  consoleB.dataset.button = 'b';
  document.body = document.createElement();
  document.body.querySelector = () => document.createElement();
  document.body.querySelectorAll = (selector) => (selector === '[data-button]' ? [consoleB] : []);
  document.defaultView = {
    history,
    location: { reload: () => done.push('reload') },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener: (type, listener) => (pageListeners[type] ??= []).push(listener),
    setTimeout: (run, delay) => (timer = { run, at: now + delay }),
    clearTimeout(cleared) {
      if (cleared === timer) timer = null;
    },
    requestAnimationFrame(tick) {
      frames.push(tick);
      return tick;
    },
    cancelAnimationFrame: (cancelled) => (frames = frames.filter((tick) => tick !== cancelled)),
    ResizeObserver: class {
      observe() {}
    },
  };
  let emit;
  let ending;
  Object.assign(SPORT_PARTS.basket, {
    loadPictures: () => ({}),
    createMatch(settings) {
      ending = {};
      ({ emit } = settings);
      return { state: {}, update() {}, outcome: () => ending.outcome, result: () => ending.result, message: () => '', counter: () => ({ label: '', html: '' }) };
    },
  });
  const root = document.createElement();
  createGame({ root, keeper: { read: () => save, schedule() {}, flush: () => done.push('flush') }, random: () => 0.5, isEmbedded, serviceWorker });
  const [box, overlay] = root.children;
  listeners.pointerdown.forEach((listener) => listener({ target: { closest: () => box } }));

  const press = (area, text, event) => find(area, (node) => node.className !== 'choices' && node.getAttribute('type') !== null && node.textContent.includes(text)).click(event);
  const game = {
    history,
    done,
    goBack(pages = 1) {
      for (let count = 0; count < pages; count += 1) history.back();
      history.arrive();
    },
    pressKey(code) {
      for (const type of ['keydown', 'keyup']) firePage(type, { code, target: document.body, preventDefault() {} });
    },
    pressConsoleB() {
      const finger = { pointerId: 1, button: 0, preventDefault() {} };
      for (const type of ['pointerdown', 'pointerup']) {
        firePage(type, finger);
        consoleB.fire(type, finger);
      }
    },
    hasTimer: () => timer !== null,
    hasChoices: () => !findClass(overlay, 'choices').className.includes('is-waiting'),
    choicesClass: () => findClass(overlay, 'choices').className,
    fillScreen(isFull) {
      document.fullscreenElement = isFull ? document.body : null;
      listeners.fullscreenchange.forEach((listener) => listener());
    },
    show: () => listeners.visibilitychange.forEach((listener) => listener()),
    parts: () => root.children.length,
    page: () => box.className,
    strip: () => find(box, (node) => node.getAttribute('role') === 'status'),
    focused: () => document.activeElement,
    press: (text) => press(box, text),
    pressNamed: (name) => find(box, (node) => node.getAttribute('aria-label') === name).click(),
    choose: (text, event) => press(overlay, text, event),
    touch: (pointerId) => firePage('pointerdown', { pointerId, button: 0, timeStamp: now }),
    blur: () => firePage('blur'),
    emit: (event) => emit(event),
    end: (known = ENDED) => (ending = known),
    play(seconds) {
      for (const until = now + seconds * 1000; now < until; ) {
        now += 1000 / 60;
        frames.splice(0).forEach((tick) => tick(now));
        if (!timer || timer.at > now) continue;
        const { run } = timer;
        timer = null;
        run();
      }
    },
    hide() {
      document.visibilityState = 'hidden';
      listeners.visibilitychange.forEach((listener) => listener());
      document.visibilityState = 'visible';
    },
    panel() {
      if (overlay.hidden) return null;
      const treat = findClass(overlay, 'won-treat');
      return {
        title: findClass(overlay, 'card-title').textContent,
        stickers: findClass(overlay, 'won-stickers').children.map(({ textContent }) => textContent),
        treat: treat.hidden ? null : treat.textContent,
      };
    },
    startMatch() {
      game.press('10 palloni');
      game.choose('Facile');
      game.play(0.1);
    },
  };
  game.press('Gioca');
  game.press('Basket');
  game.startMatch();
  heard();
  return game;
}

const twoStickersAway = () => {
  const save = createSave();
  Object.assign(save.sports.basket.totals, { made: 9, bestMatch: 9 });
  return save;
};

test('two stickers won at the same instant are shown for two and a half seconds each', () => {
  const announcements = createAnnouncements();
  announcements.add(['firstBaskets', 'fireBall']);
  const shown = { firstBaskets: 0, fireBall: 0 };
  for (let id = announcements.current(); id; id = announcements.current()) {
    shown[id] += STEP;
    announcements.update(STEP);
  }
  Object.values(shown).forEach((seconds) => assert.ok(Math.abs(seconds - 2.5) <= STEP, `${seconds} seconds`));
});

test('a sticker won after a quiet while still has its whole time', () => {
  const announcements = createAnnouncements();
  announcements.update(60);
  announcements.add(['jumps']);
  announcements.update(2.4);
  assert.equal(announcements.current(), 'jumps');
  announcements.update(0.2);
  assert.equal(announcements.current(), null);
});

test('taking the earned stickers empties their list, whether shown or not', () => {
  const announcements = createAnnouncements();
  announcements.add(['firstGoals']);
  announcements.update(3);
  announcements.add(['lostGoal']);
  assert.deepEqual(announcements.takeEarned(), ['firstGoals', 'lostGoal']);
  assert.deepEqual(announcements.takeEarned(), []);
  assert.equal(announcements.current(), 'lostGoal');
});

test('the strip names each sticker with one sound, politely and without taking the focus', () => {
  const game = startGame(twoStickersAway());
  const focused = game.focused();
  game.emit(TWO_AT_ONCE);
  heard();
  game.play(0.1);
  assert.match(game.strip().textContent, /^Figurina vinta! Primi canestri$/);
  assert.deepEqual(heard(), STICKER_SOUND);
  game.play(2.5);
  assert.match(game.strip().textContent, /^Figurina vinta! Palla di fuoco$/);
  assert.deepEqual(heard(), STICKER_SOUND);
  game.play(2.5);
  assert.equal(game.strip().textContent, '');
  assert.deepEqual(heard(), []);
  assert.equal(game.focused(), focused);
  assert.equal(game.panel(), null);
});

test('the strip waits while the match is paused', () => {
  const game = startGame(twoStickersAway());
  game.emit(TWO_AT_ONCE);
  game.play(1);
  game.hide();
  assert.equal(game.panel().title, 'Pausa');
  assert.deepEqual(game.panel().stickers, []);
  game.play(20);
  assert.match(game.strip().textContent, /Primi canestri/);
  game.choose('Continua');
  game.play(1);
  assert.match(game.strip().textContent, /Primi canestri/);
  game.play(1);
  assert.match(game.strip().textContent, /Palla di fuoco/);
});

test('a sticker won with the last shot is in the final panel, with one sound and no strip left', () => {
  const game = startGame(twoStickersAway());
  game.emit(TWO_AT_ONCE);
  heard();
  game.end();
  game.play(1);
  assert.deepEqual(game.panel(), { title: '7 su 10', stickers: ['Primi canestri', 'Palla di fuoco'], treat: null });
  assert.deepEqual(heard(), STICKER_SOUND);
  assert.equal(game.strip().textContent, '');
});

test('the last shot before a late result still makes one sound', () => {
  const game = startGame(twoStickersAway());
  game.emit(TWO_AT_ONCE);
  heard();
  game.end({ outcome: ENDED.outcome });
  game.play(0.5);
  assert.match(game.strip().textContent, /Primi canestri/);
  assert.deepEqual(heard(), []);
  game.end();
  game.play(1);
  assert.deepEqual(game.panel().stickers, ['Primi canestri', 'Palla di fuoco']);
  assert.deepEqual(heard(), STICKER_SOUND);
});

const BACKS = [(game) => game.pressKey('Escape'), (game) => game.pressConsoleB()];

function openFinalPanel(options) {
  const game = startGame(createSave(), options);
  game.end();
  game.play(0.1);
  assert.equal(game.panel().title, '7 su 10');
  return game;
}

test('the final panel shows its choices after the quiet, and only then Escape and B leave it', () => {
  for (const back of BACKS) {
    const game = openFinalPanel();
    assert.equal(game.hasChoices(), false);
    for (let press = 0; press < 5; press += 1) {
      game.play(0.4);
      back(game);
      assert.equal(game.panel().title, '7 su 10');
      assert.equal(game.hasChoices(), false);
    }
    game.play(0.7);
    assert.equal(game.hasChoices(), true);
    assert.equal(game.choicesClass(), 'choices after-quiet');
    assert.equal(game.panel().title, '7 su 10');
    back(game);
    assert.equal(game.panel(), null);
    assert.equal(game.page(), 'screen modes-page');
  }
});

test('a finger down since before the choices were shown chooses nothing, the next one and a screen reader do', () => {
  for (const click of [{ pointerId: 6 }, { pointerId: -1 }]) {
    const game = openFinalPanel();
    game.touch(5);
    game.blur();
    game.play(0.7);
    assert.equal(game.hasChoices(), true);
    game.choose('Cambia modo', { pointerId: 5 });
    assert.equal(game.panel().title, '7 su 10');
    if (click.pointerId === 6) game.touch(6);
    game.choose('Cambia modo', click);
    assert.equal(game.panel(), null);
    assert.equal(game.page(), 'screen modes-page');
  }
});

test('leaving the final panel during the wait leaves nothing behind, and the next panel does not wait', () => {
  for (const back of BACKS) {
    const game = openFinalPanel({ isEmbedded: false });
    game.goBack();
    assert.equal(game.page(), 'screen modes-page');
    assert.equal(game.panel(), null);
    assert.equal(game.hasTimer(), false);
    game.press('10 palloni');
    assert.equal(game.panel().title, 'Quanto difficile?');
    assert.equal(game.hasChoices(), true);
    assert.equal(game.hasTimer(), false);
    back(game);
    assert.equal(game.panel(), null);
  }
});

test('the difficulties opened from the final panel do not wait, the final panel opened again does', () => {
  const game = openFinalPanel();
  game.play(0.7);
  game.choose('Cambia difficoltà');
  assert.equal(game.hasChoices(), true);
  game.pressKey('Escape');
  assert.equal(game.panel().title, '7 su 10');
  assert.equal(game.hasChoices(), false);
  game.play(0.7);
  assert.equal(game.hasChoices(), true);
});

test('after the final panel the same stickers are not shown again', () => {
  for (const [choice, page] of [['Cambia modo', 'screen modes-page'], ['Ancora', 'screen match-page']]) {
    const game = startGame(twoStickersAway());
    game.emit(TWO_AT_ONCE);
    game.end();
    game.play(1);
    heard();
    game.choose(choice);
    assert.equal(game.page(), page);
    assert.equal(game.panel(), null);
    game.play(1);
    assert.deepEqual(heard(), []);
    if (choice !== 'Ancora') continue;
    assert.equal(game.strip().textContent, '');
    game.press('Modi');
    assert.equal(game.panel(), null);
  }
});

test('changing difficulty from the final panel starts a match that announces nothing old', () => {
  const game = startGame(twoStickersAway());
  game.emit(TWO_AT_ONCE);
  game.end();
  game.play(1);
  game.choose('Cambia difficoltà');
  assert.deepEqual(game.panel().stickers, []);
  game.choose('Medio');
  game.play(1);
  assert.equal(game.strip().textContent, '');
  game.press('Modi');
  assert.equal(game.panel(), null);
});

test('leaving before the end shows the stickers once in the choice of the mode', () => {
  const ways = [
    (game) => game.press('Modi'),
    (game) => {
      game.hide();
      game.choose('Esci');
    },
  ];
  for (const leave of ways) {
    const game = startGame(twoStickersAway());
    game.emit(TWO_AT_ONCE);
    game.play(4);
    heard();
    leave(game);
    assert.equal(game.page(), 'screen modes-page');
    assert.deepEqual(game.panel(), { title: 'Figurine vinte!', stickers: ['Primi canestri', 'Palla di fuoco'], treat: null });
    assert.deepEqual(heard(), STICKER_SOUND);
    game.choose('Continua');
    assert.equal(game.panel(), null);
    assert.equal(game.page(), 'screen modes-page');
    game.startMatch();
    game.press('Modi');
    assert.equal(game.panel(), null);
  }
});

test('in the public page the phone Back shows the stickers of the match once', () => {
  const game = startGame(twoStickersAway(), { isEmbedded: false });
  game.emit(TWO_AT_ONCE);
  game.play(6);
  heard();
  game.goBack();
  assert.equal(game.page(), 'screen modes-page');
  assert.deepEqual(game.panel(), { title: 'Figurine vinte!', stickers: ['Primi canestri', 'Palla di fuoco'], treat: null });
  assert.deepEqual(heard(), STICKER_SOUND);
  game.choose('Continua');
  game.startMatch();
  game.goBack();
  assert.equal(game.page(), 'screen modes-page');
  assert.equal(game.panel(), null);
});

test('in the public page Back from the album returns to the choice of the mode, whatever tabs were opened', () => {
  const game = startGame(createSave(), { isEmbedded: false });
  game.goBack();
  assert.equal(game.page(), 'screen modes-page');
  game.pressNamed('Album delle figurine');
  assert.equal(game.page(), 'screen album-page');
  game.pressNamed('Calcio');
  game.pressNamed('Frisbee');
  assert.equal(game.page(), 'screen album-page');
  game.goBack();
  assert.equal(game.page(), 'screen modes-page');
});

test('a result that comes while the page is leaving does not take the stickers away', () => {
  const game = startGame(twoStickersAway(), { isEmbedded: false });
  game.emit(TWO_AT_ONCE);
  game.play(6);
  heard();
  game.press('Modi');
  game.end();
  game.play(0.1);
  assert.equal(game.page(), 'screen match-page');
  game.history.arrive();
  assert.equal(game.page(), 'screen modes-page');
  assert.deepEqual(game.panel(), { title: 'Figurine vinte!', stickers: ['Primi canestri', 'Palla di fuoco'], treat: null });
  assert.deepEqual(heard(), STICKER_SOUND);
  game.choose('Continua');
  game.startMatch();
  game.press('Modi');
  game.history.arrive();
  assert.equal(game.panel(), null);
});

test('leaving with nothing won opens no panel and makes no sound', () => {
  const game = startGame();
  game.emit({ type: 'miss' });
  game.play(1);
  game.press('Modi');
  assert.equal(game.page(), 'screen modes-page');
  assert.equal(game.panel(), null);
  assert.deepEqual(heard(), []);
});

test('the sticker that completes the page brings the treat, by name and with its own sound', () => {
  const treat = "Premio: Pallone anguria! Si accende e si spegne nell'album";
  for (const isEnding of [true, false]) {
    const game = startGame(repairSave(readTrial('basket')));
    game.emit(LAST_STEPS.basket);
    if (isEnding) game.end();
    else game.press('Modi');
    game.play(1);
    assert.deepEqual(game.panel(), { title: isEnding ? '7 su 10' : 'Figurina vinta!', stickers: ['Mira alle nuvole'], treat });
    assert.deepEqual(heard(), FANFARE);
  }
});

test('there is a trial save for each sport, valid and one step from the full page', () => {
  const sportIds = SPORTS.map(({ id }) => id);
  assert.deepEqual(readdirSync(TRIAL_SAVES).filter((name) => name.endsWith('.json')).sort(), sportIds.map((id) => `${id}.json`).sort());
  for (const sportId of sportIds) {
    const text = readTrial(sportId);
    assert.ok(!text.includes('\n'), 'a save must paste as one line');
    const save = repairSave(text);
    assert.deepEqual(save, JSON.parse(text));
    assert.equal(save.sports[sportId].stickers.length, 5);
    const { state, stickers, treat } = applyEvent(save, sportId, LAST_STEPS[sportId]);
    const missing = stickersOf(sportId).find(({ id }) => !save.sports[sportId].stickers.includes(id));
    assert.deepEqual(stickers, [missing.id]);
    assert.equal(treat, true);
    assert.equal(hasTreat(state, sportId), true);
  }
});

test('a new version never reloads during a match, with a panel open or away from the home page, then reloads there once', () => {
  const serviceWorker = createServiceWorker();
  const game = startGame(createSave(), { isEmbedded: false, serviceWorker });
  serviceWorker.takeOver();
  game.play(1);
  assert.deepEqual(game.done, []);
  game.hide();
  assert.equal(game.panel().title, 'Pausa');
  game.done.length = 0;
  serviceWorker.takeOver();
  game.show();
  game.choose('Continua');
  assert.deepEqual(game.done, []);
  for (const page of ['screen modes-page', 'screen sports-page']) {
    game.goBack();
    assert.equal(game.page(), page);
    assert.deepEqual(game.done, []);
  }
  game.goBack();
  assert.equal(game.page(), 'screen home-page');
  assert.deepEqual(game.done, ['flush', 'reload']);
  serviceWorker.takeOver();
  game.press('Gioca');
  game.goBack();
  assert.deepEqual(game.done, ['flush', 'reload']);
  assert.equal(game.parts(), 2);
});

test('a new version reloads at once the page that is on the home', () => {
  const serviceWorker = createServiceWorker();
  const game = startGame(createSave(), { isEmbedded: false, serviceWorker });
  game.goBack(3);
  assert.equal(game.page(), 'screen home-page');
  assert.deepEqual(game.done, []);
  serviceWorker.takeOver();
  assert.deepEqual(game.done, ['flush', 'reload']);
});

test('the first installation does not reload the home page', () => {
  const serviceWorker = { ...createServiceWorker(), controller: null };
  const game = startGame(createSave(), { isEmbedded: false, serviceWorker });
  game.goBack(3);
  serviceWorker.takeOver();
  assert.deepEqual(game.done, []);
});

test('a new version does not take the full screen away: it waits until the player leaves it', () => {
  const serviceWorker = createServiceWorker();
  const game = startGame(createSave(), { isEmbedded: false, serviceWorker });
  game.goBack(3);
  game.fillScreen(true);
  serviceWorker.takeOver();
  game.press('Gioca');
  game.goBack();
  assert.equal(game.page(), 'screen home-page');
  assert.deepEqual(game.done, []);
  game.fillScreen(false);
  assert.deepEqual(game.done, ['flush', 'reload']);
});

test('the prizes shown on the home page are seen before a new version reloads it', () => {
  for (const close of [(game) => game.choose('Continua'), (game) => game.pressKey('Escape')]) {
    const serviceWorker = createServiceWorker();
    const game = startGame(twoStickersAway(), { isEmbedded: false, serviceWorker });
    game.emit(TWO_AT_ONCE);
    serviceWorker.takeOver();
    game.goBack(3);
    assert.equal(game.page(), 'screen home-page');
    assert.equal(game.panel().title, 'Figurine vinte!');
    assert.deepEqual(game.done, []);
    close(game);
    assert.deepEqual(game.done, ['flush', 'reload']);
  }
});

test('the page looks for a new version each time it becomes visible, not when it is hidden', async () => {
  const serviceWorker = createServiceWorker();
  const game = startGame(createSave(), { isEmbedded: false, serviceWorker });
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  game.hide();
  await settle();
  assert.equal(serviceWorker.asked, 0);
  for (const times of [1, 2]) {
    game.show();
    await settle();
    assert.equal(serviceWorker.asked, times);
  }
});
