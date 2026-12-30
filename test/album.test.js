import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawSticker, showSticker } from '../site/art/stickers.js';
import { SPORTS, STICKERS, TREATS, stickersOf } from '../site/data.js';
import { createGame } from '../site/game.js';
import { STEP } from '../site/rules.js';
import { createSave, hasTreat, repairSave, switchTreat } from '../site/save.js';
import { describeAlbum, showAlbum } from '../site/screens/album.js';
import { SPORT_PARTS } from '../site/sports/index.js';

globalThis.Path2D = class {
  constructor(outline) {
    this.outline = outline;
  }
};

const SPORT_IDS = SPORTS.map(({ id }) => id);
const SIDE = 600;
const MISSING_COLOR = '#c4ac80';
const PICTURES = Object.fromEntries([...SPORT_IDS, 'runner', 'keeperReady', 'keeperSave', 'playerWin', 'playerShock'].map((name) => [name, { name }]));
const STAMPS = {
  firstBaskets: { basket: 1, playerWin: 1 },
  ballMountain: { basket: 5, playerWin: 1 },
  cloudAim: { basket: 1, playerShock: 1 },
  delivery: { basket: 1 },
  wholeTeam: { basket: 1 },
  fireBall: { basket: 1 },
  firstGoals: { football: 1 },
  cannonGoals: { football: 1 },
  lostGoal: { football: 1 },
  keeperFriend: { football: 1, keeperSave: 1 },
  ballCaterpillar: { football: 4 },
  ballAvalanche: { football: 8, keeperReady: 1 },
  jumps: { runner: 1 },
  wreck: { runner: 1 },
  friends: {},
  sorry: { runner: 1 },
  splash: { runner: 1 },
  slip: { runner: 1 },
  firstKilometre: { frisbee: 1 },
  worldTour: { frisbee: 1 },
  starCatcher: { frisbee: 1 },
  treeHit: { frisbee: 1 },
  kiteHit: { frisbee: 1 },
  flyingCatch: { frisbee: 1 },
};

const multiply = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
const MOVES = {
  translate: (x, y) => [1, 0, 0, 1, x, y],
  scale: (x, y) => [x, 0, 0, y, 0, 0],
  rotate: (angle) => [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0],
};

function createPen() {
  const calls = [];
  const saved = [];
  let styles = {};
  let matrix = [1, 0, 0, 1, 0, 0];
  const call = (name, args) => {
    if (name === 'drawImage') assert.notEqual(args[0].width, 0, 'a browser refuses to draw an empty canvas');
    calls.push({ ...styles, name, args, matrix });
    if (name === 'save') saved.push({ styles: { ...styles }, matrix });
    if (name === 'restore') ({ styles, matrix } = saved.pop());
    if (MOVES[name]) matrix = multiply(matrix, MOVES[name](...args));
    if (name === 'createLinearGradient' || name === 'createRadialGradient') return { addColorStop() {} };
    return undefined;
  };
  const pen = new Proxy({}, {
    get: (_, name) => (name in styles ? styles[name] : (...args) => call(name, args)),
    set: (_, name, value) => {
      styles[name] = value;
      return true;
    },
  });
  return { pen, calls };
}

function createNode(document, tag) {
  const attributes = new Map();
  const listeners = {};
  const { pen, calls } = createPen();
  const node = {
    ownerDocument: document,
    tag,
    calls,
    className: '',
    innerHTML: '',
    hidden: false,
    children: [],
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    append: (...children) => node.children.push(...children),
    replaceChildren: (...children) => (node.children = children),
    setAttribute: (name, value) => attributes.set(name, String(value)),
    getAttribute: (name) => attributes.get(name) ?? null,
    removeAttribute: (name) => attributes.delete(name),
    addEventListener: (type, listener) => (listeners[type] = listener),
    click: () => listeners.click(),
    getContext: () => pen,
    querySelector: () => null,
    querySelectorAll: () => [],
    closest: () => null,
    focus() {},
  };
  Object.defineProperty(node, 'textContent', {
    get: () => node.children.map((child) => child.textContent ?? child).join(''),
    set(text) {
      node.children = [text];
    },
  });
  return node;
}

function createDocument() {
  const document = { createElement: (tag) => createNode(document, tag), addEventListener() {}, removeEventListener() {} };
  document.body = document.createElement('body');
  return document;
}

const nodesIn = (node) => (node.children ?? []).flatMap((child) => [child, ...nodesIn(child)]);
const findAll = (node, isWanted) => nodesIn(node).filter(isWanted);
const byClass = (name) => ({ className = '' }) => className.split(' ').includes(name);
const findClass = (node, name) => findAll(node, byClass(name))[0];
const settle = () => new Promise((resolve) => setImmediate(resolve));

function saveWith(sportId, { won = 0, isTreatOn = true, totals = {}, animals = [] } = {}) {
  const save = createSave();
  Object.assign(save.sports[sportId], { stickers: stickersOf(sportId).slice(0, won).map(({ id }) => id), isTreatOn, animals });
  Object.assign(save.sports[sportId].totals, totals);
  return save;
}

const readable = (text) => text.replaceAll('\u00a0', ' ');
const textOf = (state, sportId, stickerId) => readable(describeAlbum(state, sportId).slots.find(({ id }) => id === stickerId).text);

test('a sticker still to win says what to do and how far you are', () => {
  const basket = saveWith('basket', { totals: { made: 42, bestMatch: 7 }, animals: ['dog', 'cat'] });
  assert.equal(textOf(basket, 'basket', 'ballMountain'), 'Fai 100 canestri: 42 di 100');
  assert.match(textOf(basket, 'basket', 'wholeTeam'), /: 2 di 6$/);
  assert.equal(textOf(basket, 'basket', 'fireBall'), '10 canestri in una partita: record 7');
  const football = saveWith('football', { totals: { bestStreak: 3, streak: 1, bestMatch: 8 } });
  assert.equal(textOf(football, 'football', 'ballCaterpillar'), 'Segna 5 gol di fila: record 3');
  assert.match(textOf(football, 'football', 'ballAvalanche'), /: record 8$/);
});

test('the distance is in metres under a kilometre and in kilometres with a comma from there, never rounded up', () => {
  const distances = [[0, '0 metri'], [1.8, '1 metro'], [999.9, '999 metri'], [1000, '1 km'], [2449, '2,4 km'], [4999, '4,9 km']];
  for (const [metres, expected] of distances) {
    const state = saveWith('frisbee', { totals: { metres } });
    assert.equal(textOf(state, 'frisbee', 'worldTour'), `Vola per 5 km in tutto: ${expected}`);
  }
});

test('the progress never breaks across two lines', () => {
  const { slots } = describeAlbum(saveWith('football'), 'football');
  slots.forEach(({ text }) => assert.match(text, /: [^ ]+$/));
});

test('a page shows its sport, its six stickers in order and how many are won', () => {
  for (const { id: sportId, name } of SPORTS) {
    const page = describeAlbum(saveWith(sportId, { won: 2 }), sportId);
    assert.equal(page.title, name);
    assert.equal(page.count, '2 di 6');
    assert.deepEqual(page.slots.map(({ id, title }) => [id, title]), stickersOf(sportId).map(({ id, title }) => [id, title]));
    assert.deepEqual(page.slots.map(({ isWon }) => isWon), [true, true, false, false, false, false]);
    assert.deepEqual(page.slots.map(({ text }) => text === 'Vinta!'), [true, true, false, false, false, false]);
  }
});

test('the treat comes only with the sixth sticker', () => {
  for (const sportId of SPORT_IDS) {
    assert.equal(describeAlbum(saveWith(sportId, { won: 5 }), sportId).treat, null);
    const { count, treat } = describeAlbum(saveWith(sportId, { won: 6 }), sportId);
    assert.equal(count, '6 di 6');
    assert.deepEqual(treat, { isOn: true });
  }
});

test('a treat turned off stays off after the save is read again, and turns on again', () => {
  for (const sportId of SPORT_IDS) {
    const full = saveWith(sportId, { won: 6 });
    const off = repairSave(JSON.stringify(switchTreat(full, sportId)));
    assert.deepEqual(describeAlbum(off, sportId).treat, { isOn: false });
    assert.equal(hasTreat(off, sportId), false);
    assert.equal(hasTreat(full, sportId), true);
    SPORT_IDS.filter((id) => id !== sportId).forEach((id) => assert.deepEqual(off.sports[id], full.sports[id]));
    const on = repairSave(JSON.stringify(switchTreat(off, sportId)));
    assert.deepEqual(on, full);
    assert.equal(hasTreat(on, sportId), true);
  }
});

function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 2 ** 32;
  };
}

function playMatch(sportId, settings) {
  const events = [];
  const counters = [];
  const match = SPORT_PARTS[sportId].createMatch({ isCalm: false, random: seeded(7), emit: (event) => events.push(event), ...settings });
  const hand = seeded(21);
  let isDown = false;
  let left = 0;
  for (let time = 0; time < 150 && !match.result(); time += STEP) {
    left -= STEP;
    if (left <= 0) {
      if (!isDown && sportId === 'football') match.aim(hand() * 3 - 1.5);
      match[isDown ? 'release' : 'press']();
      isDown = !isDown;
      left = 0.1 + hand() * 0.7;
      counters.push(match.counter().label);
    }
    match.update(STEP);
  }
  return { events, counters, result: match.result(), state: JSON.stringify(match.state) };
}

for (const sportId of SPORT_IDS) {
  test(`the treat changes nothing of a ${sportId} match`, () => {
    for (const settings of [{ mode: 'minutes', difficulty: 'easy' }, { mode: 'stages', stage: 2 }]) {
      const [plain, treat] = [false, true].map((isOn) => playMatch(sportId, { ...settings, hasTreat: isOn }));
      assert.ok(plain.events.length > 5, 'too little happens to compare');
      assert.deepEqual(treat, plain);
    }
  });
}

function draw(id, { isWon = true, pictures = PICTURES } = {}) {
  const document = createDocument();
  const layers = [];
  const { createElement } = document;
  document.createElement = (tag) => {
    const layer = createElement(tag);
    layers.push(layer);
    return layer;
  };
  const canvas = createElement('canvas');
  const missing = drawSticker(canvas, id, { isWon, pictures });
  return { canvas, missing, art: layers[0], layers };
}

const imagesOf = ({ calls }) => calls.filter(({ name }) => name === 'drawImage');

function stampsOf(art) {
  const names = imagesOf(art).map(({ args: [picture] }) => picture.name);
  return Object.fromEntries([...new Set(names)].sort().map((name) => [name, names.filter((each) => each === name).length]));
}

const BALL_SHARE = 0.46;

function edgesOf({ args: [, , , size], matrix: [a, b, , , x, y] }) {
  const radius = size * Math.hypot(a, b) * BALL_SHARE;
  return [x - radius, x + radius, y - radius, y + radius];
}

test('every sticker has its drawing, with the pictures of its scene', () => {
  assert.deepEqual(Object.keys(STAMPS), STICKERS.map(({ id }) => id));
  for (const [id, stamps] of Object.entries(STAMPS)) {
    const { art, missing } = draw(id);
    assert.deepEqual(stampsOf(art), stamps, id);
    assert.deepEqual(missing, [], id);
    const colors = new Set(art.calls.filter(({ name }) => name === 'fill').map(({ fillStyle }) => fillStyle));
    assert.ok(colors.size > 0, `${id} has no shape of its own`);
  }
});

test('no two stickers are the same drawing', () => {
  const drawings = STICKERS.map(({ id }) => JSON.stringify(draw(id).art.calls));
  assert.equal(new Set(drawings).size, STICKERS.length);
});

test('balls stay whole inside the sticker', () => {
  for (const { id } of STICKERS) {
    const balls = imagesOf(draw(id).art).filter(({ args: [{ name }] }) => name === 'basket' || name === 'football');
    balls.flatMap(edgesOf).forEach((value) => assert.ok(value > 0 && value < SIDE, `${id}: ${value}`));
  }
});

test('a won sticker is its drawing in colour on a white cut-out border', () => {
  const { canvas, art, layers } = draw('fireBall');
  assert.deepEqual([canvas.width, canvas.height], [SIDE, SIDE]);
  const images = imagesOf(canvas);
  const [border] = images[0].args;
  assert.notEqual(border, art);
  assert.ok(images.slice(0, -1).every(({ args: [layer, x, y] }) => layer === border && Math.abs(Math.hypot(x, y) - 18) < 0.01));
  assert.deepEqual(images.at(-1).args, [art, 0, 0]);
  assert.ok(border.calls.some(({ name, fillStyle }) => name === 'fillRect' && fillStyle === '#ffffff'));
  assert.equal(layers.length, 2);
});

test('a sticker still to win is only a silhouette', () => {
  for (const { id } of STICKERS) {
    const { canvas, art } = draw(id, { isWon: false });
    const images = imagesOf(canvas);
    assert.ok(images.every(({ args: [layer] }) => layer !== art), id);
    const [shape] = images.at(-1).args;
    const paint = shape.calls.findLast(({ name }) => name === 'fillRect');
    assert.deepEqual([paint.fillStyle, paint.globalCompositeOperation], [MISSING_COLOR, 'source-in']);
  }
});

test('the working canvases are freed after the drawing, the sticker is not', () => {
  for (const isWon of [true, false]) {
    const { canvas, layers } = draw('jumps', { isWon });
    assert.ok(layers.every(({ width, height }) => width === 0 && height === 0));
    assert.deepEqual([canvas.width, canvas.height], [SIDE, SIDE]);
  }
});

test('without pictures every sticker still draws the rest and says what it lacks', () => {
  for (const [id, stamps] of Object.entries(STAMPS)) {
    const { art, missing } = draw(id, { pictures: {} });
    assert.deepEqual(missing.sort(), Object.keys(stamps).sort(), id);
    assert.equal(imagesOf(art).length, 0);
    assert.ok(art.calls.some(({ name }) => name === 'fill'), id);
  }
});

function stubImages(isArriving) {
  const asked = [];
  globalThis.Image = class {
    set src(url) {
      asked.push(url);
      setImmediate(() => (isArriving() ? this.onload() : this.onerror()));
    }
  };
  return asked;
}

test('a picture that does not arrive leaves the sticker as it is, and is asked again the next time', async () => {
  let isOnline = false;
  const asked = stubImages(() => isOnline);
  const canvas = createDocument().createElement('canvas');
  const drawings = () => canvas.calls.filter(({ name, args }) => name === 'drawImage' && args[1] === 0 && args[2] === 0).length;
  showSticker(canvas, 'jumps', true);
  assert.equal(drawings(), 1);
  await settle();
  await settle();
  assert.equal(drawings(), 1);
  isOnline = true;
  showSticker(canvas, 'jumps', true);
  await settle();
  await settle();
  assert.equal(drawings(), 3);
  assert.deepEqual(asked.map((url) => url.split('/site/')[1]), ['art/runner.webp', 'art/runner.webp']);
  showSticker(canvas, 'jumps', true);
  await settle();
  assert.equal(asked.length, 2);
  delete globalThis.Image;
});

function openAlbum(state, sport = 'basket') {
  stubImages(() => true);
  const document = createDocument();
  const box = document.createElement('main');
  const seen = { backs: 0, treats: [] };
  let current = state;
  showAlbum(box, {
    sport,
    describe: (sportId) => describeAlbum(current, sportId),
    onBack: () => (seen.backs += 1),
    onTreat(sportId) {
      seen.treats.push(sportId);
      current = switchTreat(current, sportId);
    },
  });
  return { box, seen, tabs: findAll(box, byClass('tab')), treat: findClass(box, 'treat') };
}

const currentTabs = (tabs) => tabs.filter((tab) => tab.getAttribute('aria-current') === 'page').map((tab) => tab.getAttribute('aria-label'));

test('the album opens on its sport, with title, hint and progress of each sticker', () => {
  const { box, tabs, treat, seen } = openAlbum(saveWith('football', { won: 1, totals: { made: 12 } }), 'football');
  assert.deepEqual(tabs.map((tab) => tab.getAttribute('aria-label')), SPORTS.map(({ name }) => name));
  assert.deepEqual(currentTabs(tabs), ['Calcio']);
  assert.equal(findClass(box, 'album-title').textContent, 'Calcio');
  assert.equal(findClass(box, 'album-count').textContent, '1 di 6');
  const slots = findAll(box, byClass('sticker'));
  assert.equal(slots.length, 6);
  assert.deepEqual(slots.map((slot) => byClass('is-won')(slot)), [true, false, false, false, false, false]);
  assert.equal(readable(slots[0].textContent), 'Primi golVinta!');
  assert.match(readable(slots[1].textContent), /^Cannoniere.*: 12 di \d+$/);
  slots.forEach(({ children: [canvas] }) => assert.equal(canvas.getAttribute('aria-hidden'), 'true'));
  assert.equal(treat.hidden, true);
  findClass(box, 'back').click();
  assert.equal(seen.backs, 1);
});

test('a long word in a name can break in the album, where the slot is narrow', () => {
  const longWords = STICKERS.flatMap(({ title }) => title.split(' ')).filter((word) => word.length > 12);
  assert.deepEqual(longWords, ['Acchiappa\u00adstelle']);
});

test('the tabs change the sport in place, without leaving the page', () => {
  const { box, tabs, treat, seen } = openAlbum(saveWith('hurdles', { won: 6 }));
  const before = [...box.children];
  assert.equal(treat.hidden, true);
  tabs[2].click();
  assert.deepEqual(box.children, before);
  assert.deepEqual(currentTabs(tabs), ['Corsa']);
  assert.equal(findClass(box, 'album-title').textContent, 'Corsa');
  assert.equal(findAll(box, byClass('is-won')).length, 6);
  assert.equal(treat.hidden, false);
  tabs[3].click();
  assert.deepEqual(currentTabs(tabs), ['Frisbee']);
  assert.equal(findAll(box, byClass('is-won')).length, 0);
  assert.equal(treat.hidden, true);
  assert.equal(seen.backs, 0);
});

test('the treat button says its name and its state in words, and switches only its sport', () => {
  const { tabs, treat, seen } = openAlbum(saveWith('frisbee', { won: 6 }));
  tabs[3].click();
  const shown = () => [treat.textContent, treat.getAttribute('aria-pressed')];
  assert.deepEqual(shown(), [`${TREATS.frisbee}Premio acceso`, 'true']);
  treat.click();
  assert.deepEqual(shown(), [`${TREATS.frisbee}Premio spento`, 'false']);
  treat.click();
  assert.deepEqual(shown(), [`${TREATS.frisbee}Premio acceso`, 'true']);
  assert.deepEqual(seen.treats, ['frisbee', 'frisbee']);
});

function startGame(save) {
  stubImages(() => true);
  const document = createDocument();
  const saves = [];
  document.defaultView = {
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener() {},
    clearTimeout() {},
    ResizeObserver: class {
      observe() {}
    },
    get history() {
      throw new Error('the embedded game must leave the history alone');
    },
  };
  const root = document.createElement('div');
  createGame({ root, keeper: { read: () => save, schedule: (state) => saves.push(state), flush() {} }, random: () => 0.5, isEmbedded: true });
  const [box] = root.children;
  const press = (isWanted) => findAll(box, (node) => node.tag === 'button' && isWanted(node))[0].click();
  return { box, saves, press, pageOf: () => box.className };
}

test('the album opens from both choices on the right sport, and Back returns to the page before', () => {
  const { box, saves, press, pageOf } = startGame(saveWith('football', { won: 6 }));
  const title = () => findClass(box, 'album-title').textContent;
  press((node) => node.textContent.includes('Gioca'));
  assert.equal(pageOf(), 'screen sports-page');
  press(byClass('album'));
  assert.equal(pageOf(), 'screen album-page');
  assert.equal(title(), 'Basket');
  press((node) => node.getAttribute('aria-label') === 'Corsa');
  assert.equal(title(), 'Corsa');
  press(byClass('back'));
  assert.equal(pageOf(), 'screen sports-page');
  press((node) => byClass('sport')(node) && node.textContent.includes('Calcio'));
  press(byClass('album'));
  assert.equal(title(), 'Calcio');
  press(byClass('treat'));
  assert.equal(saves.at(-1).sports.football.isTreatOn, false);
  press(byClass('back'));
  assert.equal(pageOf(), 'screen modes-page');
  press(byClass('album'));
  assert.ok(findClass(box, 'treat').textContent.includes('Premio spento'));
});
