import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { drawBackdrop, drawTallBackdrop, placeBackdrop } from '../site/art/backdrop.js';
import { HELPERS } from '../site/sports/basket/physics.js';
import { drawScene } from '../site/sports/basket/scene.js';
import { pitchView } from '../site/sports/football/match.js';
import { BALL } from '../site/sports/football/physics.js';
import { footballTexts } from '../site/sports/football/rules.js';
import { drawScene as drawPitch, loadPictures } from '../site/sports/football/scene.js';
import { SPORT_PARTS } from '../site/sports/index.js';

globalThis.Path2D = class {};

const basket = { width: 1493, height: 640, groundRow: 530 };
const football = { width: 1493, height: 640, groundRow: 508 };

function createPen() {
  const calls = [];
  const values = {};
  const pen = new Proxy(values, {
    get: (target, name) => (name in target ? target[name] : (...args) => calls.push({ name, args, fillStyle: target.fillStyle })),
  });
  return { pen, calls };
}

const callsTo = (calls, name) => calls.filter((call) => call.name === name);

test('a height led picture is centred and hangs over both sides', () => {
  const box = placeBackdrop({ picture: basket, view: { width: 1050, height: 656 }, ground: 0.75 });
  assert.deepEqual([box.x, box.y, box.width].map(Math.round), [-168, 0, 1386]);
});

test('a width led picture keeps its ground row on the ground line', () => {
  const view = { width: 844, height: 390 };
  const box = placeBackdrop({ picture: football, view, ground: 0.63 });
  assert.equal(Math.round(box.width), view.width);
  assert.equal(Math.round(box.y), -41);
  assert.equal(Math.round(box.y + (508 / 640) * box.height), Math.round(0.63 * 390));
});

test('a missing picture leaves a flat sky and a flat ground over the whole canvas', () => {
  const { pen, calls } = createPen();
  drawBackdrop(pen, undefined, { width: 800, height: 400 }, { ground: 0.75, color: '#e6864e' });
  assert.deepEqual(calls.map((call) => [call.fillStyle, ...call.args]), [
    ['#4fbfe6', 0, 0, 800, 300],
    ['#e6864e', 0, 300, 800, 100],
  ]);
});

test('the court is drawn without pictures, wide or tall, and leaves the state alone', () => {
  const views = [{ width: 1050, height: 656, isWide: true }, { width: 390, height: 610, isWide: false }];
  const flying = { phase: 'flying', hoop: { x: 0.4, y: 2.4 }, hand: { x: 0, y: 1, z: 0 }, ball: { x: 0, y: 2, z: 4.2, turn: 1 }, force: 0, netSwing: 0.5, comeback: null };
  const helped = Object.keys(HELPERS).map((kind) => ({
    ...flying,
    phase: 'returning',
    comeback: { kind, side: -1, time: 1, helper: { x: -1, y: 0, z: 2.5, lift: 0.1, time: 1, isFreed: false } },
  }));
  const states = [{ ...flying, phase: 'charging', ball: null, force: 0.6 }, flying, { ...flying, ball: { x: 0, y: 2, z: 5 } }, ...helped];
  views.forEach((view) => {
    states.forEach((state) => {
      const before = structuredClone(state);
      const { pen, calls } = createPen();
      drawScene(pen, view, state, { isCalm: false, hasTreat: state.force > 0, pictures: {} });
      assert.deepEqual(state, before);
      assert.equal(callsTo(calls, 'fillRect').length >= 2, true);
      assert.equal(callsTo(calls, 'save').length, callsTo(calls, 'restore').length);
    });
  });
});

test('a tall picture covers the canvas with its baseline on the line', () => {
  const picture = { image: 'pitch', width: 757, height: 1300, baseline: 900 };
  [{ width: 390, height: 780 }, { width: 404, height: 760 }, { width: 700, height: 720 }].forEach((view) => {
    const { pen, calls } = createPen();
    const baseline = view.height * 0.65;
    drawTallBackdrop(pen, picture, view, baseline);
    const [, x, y, width, height] = calls[0].args;
    assert.ok(Math.abs(y + (900 / 1300) * height - baseline) < 1e-6);
    assert.ok(x < 1e-6 && y < 1e-6 && x + width > view.width - 1e-6 && y + height > view.height - 1e-6);
    assert.ok(Math.abs(width / height - 757 / 1300) < 1e-6);
  });
});

const WIDE_VIEW = { width: 1050, height: 592, isWide: true };
const TALL_VIEW = { width: 390, height: 780, isWide: false };
const PITCH_PICTURES = { pitch: 'pitch', pitchWide: 'pitchWide', keeperReady: 'keeperReady', keeperSave: 'keeperSave' };
const waiting = { phase: 'ready', keeper: { x: 0.4, lift: 0.2, turn: 1, range: 1 }, hand: { x: 0.3, y: BALL, z: 0 }, ball: null, force: 0, netSwing: 0 };
const charging = { ...waiting, phase: 'charging', force: 0.6 };
const flyingTo = (result) => ({ ...waiting, phase: 'flying', netSwing: 0.5, ball: { x: 1, y: 1, z: 7, turn: 2, result } });

function paintPitch(state, { view = TALL_VIEW, pictures = PITCH_PICTURES, hasTreat = false } = {}) {
  const { pen, calls } = createPen();
  drawPitch(pen, view, state, { isCalm: false, hasTreat, pictures });
  return calls;
}

test('the pitch is drawn with and without pictures, wide or tall, and leaves the state alone', () => {
  const states = [waiting, charging, ...[null, 'goal', 'saved', 'post', 'bar', 'wide', 'high', 'weak'].map(flyingTo)];
  for (const view of [WIDE_VIEW, TALL_VIEW]) {
    for (const pictures of [{}, PITCH_PICTURES]) {
      for (const state of states) {
        const before = structuredClone(state);
        const calls = paintPitch(state, { view, pictures, hasTreat: state.force > 0 });
        assert.deepEqual(state, before);
        assert.equal(callsTo(calls, 'save').length, callsTo(calls, 'restore').length);
        assert.equal(callsTo(calls, 'drawImage').length, pictures.pitch ? 2 : 0);
      }
    }
  }
});

test('the tall pitch is the picture, the wide one is the picture down to the wall and striped grass below', () => {
  assert.equal(callsTo(paintPitch(waiting), 'fillRect').length, 0);
  const calls = paintPitch(waiting, { view: WIDE_VIEW });
  const [backdrop] = callsTo(calls, 'drawImage');
  assert.equal(backdrop.args[0], 'pitchWide');
  assert.equal(backdrop.args[4], 508);
  const wall = backdrop.args[6] + backdrop.args[8];
  assert.ok(Math.abs(wall / WIDE_VIEW.height - 0.63) < 0.001);
  const stripes = callsTo(calls, 'fillRect').slice(2);
  assert.ok(Math.abs(stripes[0].args[1] - wall) < 1e-6);
  const lightness = stripes.map(({ fillStyle }) => Number(fillStyle.match(/([\d.]+)%\)$/)[1]));
  assert.ok(stripes.length > 4);
  stripes.forEach(({ args: [x, top, width, height] }, index) => {
    assert.deepEqual([x, width, Math.round(top + height)], [0, WIDE_VIEW.width, WIDE_VIEW.height]);
    if (index > 1) assert.ok(lightness[index] < lightness[index - 2]);
  });
});

test('the ball is behind the net when it misses, inside the goal when it scores, before the keeper otherwise', () => {
  const orderOf = (result) => {
    const calls = paintPitch(flyingTo(result));
    const { size } = pitchView(TALL_VIEW).project(1, 1, 7);
    const ball = calls.findIndex(({ name, args }) => name === 'arc' && Math.abs(args[2] - BALL * size) < 1e-6);
    const strokes = calls.flatMap(({ name }, index) => (name === 'stroke' ? [index] : []));
    const keeper = calls.findLastIndex(({ name }) => name === 'drawImage');
    return { before: strokes.filter((index) => index < ball).length, isBeforeKeeper: ball < keeper, keeper: calls[keeper].args[0] };
  };
  const LINES = 2;
  const NET = 18;
  assert.deepEqual(orderOf('high'), { before: LINES, isBeforeKeeper: true, keeper: 'keeperReady' });
  assert.deepEqual(orderOf('wide'), { before: LINES, isBeforeKeeper: true, keeper: 'keeperReady' });
  assert.deepEqual(orderOf('goal'), { before: LINES + NET, isBeforeKeeper: true, keeper: 'keeperReady' });
  assert.deepEqual(orderOf('saved'), { before: LINES + NET + 2, isBeforeKeeper: false, keeper: 'keeperSave' });
  assert.deepEqual(orderOf(null), { before: LINES + NET + 2, isBeforeKeeper: false, keeper: 'keeperReady' });
});

test('the force ring of the football stays whole at both ends of a narrow phone', () => {
  for (const [x, isThin] of [[-1.45, true], [0, false], [1.45, true]]) {
    const { pen, calls } = createPen();
    const widths = [];
    const watched = new Proxy(pen, { set: (target, name, value) => (name === 'lineWidth' && widths.push(value), Reflect.set(target, name, value)) });
    drawPitch(watched, TALL_VIEW, { ...charging, hand: { x, y: BALL, z: 0 } }, { isCalm: false, hasTreat: false, pictures: {} });
    const [centre, , radius] = callsTo(calls, 'arc').at(-3).args;
    const band = widths.at(-3);
    assert.equal(band < 18, isThin);
    assert.ok(band > 10);
    assert.ok(centre - radius - band / 2 > -1e-6 && centre + radius + band / 2 < TALL_VIEW.width + 1e-6);
    assert.ok(radius - band / 2 > BALL * pitchView(TALL_VIEW).project(x, BALL, 0).size);
  }
});

test('the football pictures are all named, and one that fails is undefined', async () => {
  const asked = [];
  globalThis.Image = class {
    set src(address) {
      asked.push(new URL(address));
      queueMicrotask(() => (address.endsWith('pitch.webp') ? this.onerror() : this.onload()));
    }
  };
  const pictures = await loadPictures();
  delete globalThis.Image;
  assert.deepEqual(Object.keys(pictures), Object.keys(PITCH_PICTURES));
  assert.deepEqual(Object.values(pictures).map(Boolean), [false, true, true, true]);
  asked.forEach((address) => assert.ok(existsSync(address), address.href));
});

test('football is ready to be played and every pose has its own picture', () => {
  assert.deepEqual(Object.keys(SPORT_PARTS.football), Object.keys(SPORT_PARTS.basket));
  assert.equal(SPORT_PARTS.football.texts, footballTexts);
  const { picture } = footballTexts;
  assert.deepEqual(['ready', 'hold', 'shock', 'run'].map(picture), ['ready', 'ready', 'save', 'save'].map((pose) => `art/keeper-${pose}.svg`));
  ['ready', 'shock'].forEach((pose) => assert.ok(existsSync(new URL(`../site/${picture(pose)}`, import.meta.url))));
  ['win', 'spin'].forEach((pose) => assert.match(picture(pose), /^data:image\/svg\+xml,%3Csvg/));
});
