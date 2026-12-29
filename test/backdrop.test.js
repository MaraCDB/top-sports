import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawBackdrop, placeBackdrop } from '../site/art/backdrop.js';
import { HELPERS } from '../site/sports/basket/physics.js';
import { drawScene } from '../site/sports/basket/scene.js';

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
