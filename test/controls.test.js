import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connectControls, createControls, nextFocus } from '../site/controls.js';

const point = { x: 10, y: 20, isTouch: true };
const typesOf = (sent) => sent.map((command) => command.type);

function setup(playing = true) {
  const game = { playing, sent: [] };
  game.controls = createControls({ send: (command) => game.sent.push(command), isPlaying: () => game.playing });
  return game;
}

test('a key that closes a panel does not shoot when it is let go', () => {
  const game = setup(false);
  game.controls.button('a', true, 'keyboard');
  game.playing = true;
  game.controls.button('a', false, 'keyboard');
  assert.deepEqual(game.sent, [{ type: 'confirm' }]);
});

test('a finger that closes a panel does not shoot when it is lifted', () => {
  const game = setup(false);
  game.controls.pointerDown(1, point);
  game.playing = true;
  game.controls.pointerUp(1);
  assert.deepEqual(game.sent, []);
});

test('a press belongs to the finger that started it', () => {
  const { controls, sent } = setup();
  controls.pointerDown(1, point);
  assert.deepEqual(sent, [{ type: 'aim', point }, { type: 'press' }]);
  controls.pointerDown(2, point);
  controls.pointerMove(2, point);
  controls.pointerUp(2);
  controls.pointerCancel(2);
  assert.deepEqual(typesOf(sent), ['aim', 'press']);
  controls.pointerUp(1);
  assert.equal(typesOf(sent).filter((type) => type === 'release').length, 1);
});

test('the finger and the space bar do not end each other', () => {
  const { controls, sent } = setup();
  controls.pointerDown(1, point);
  controls.button('a', true, 'keyboard');
  controls.button('a', false, 'keyboard');
  assert.deepEqual(typesOf(sent), ['aim', 'press']);
  controls.pointerUp(1);
  controls.button('a', true, 'keyboard');
  controls.pointerDown(2, point);
  controls.pointerUp(2);
  controls.pointerMove(3, point);
  controls.button('a', false, 'keyboard');
  assert.deepEqual(typesOf(sent), ['aim', 'press', 'release', 'press', 'aim', 'release']);
});

test('a cancelled finger cancels its press', () => {
  const { controls, sent } = setup();
  controls.pointerDown(1, point);
  controls.pointerCancel(1);
  controls.pointerUp(1);
  assert.deepEqual(typesOf(sent), ['aim', 'press', 'cancel']);
});

test('releaseAll during the charge cancels it and stops the arrows', () => {
  const { controls, sent } = setup();
  controls.button('left', true, 'keyboard');
  controls.button('a', true, 'console');
  sent.length = 0;
  controls.releaseAll();
  controls.button('a', false, 'console');
  controls.button('left', false, 'keyboard');
  assert.deepEqual(sent, [{ type: 'cancel' }, { type: 'steer', direction: 'left', isDown: false }]);
});

test('every source sends pressed and released', () => {
  for (const source of ['keyboard', 'console', 'city']) {
    const { controls, sent } = setup();
    for (const name of ['a', 'up', 'down', 'left', 'right']) {
      controls.button(name, true, source);
      controls.button(name, false, source);
    }
    assert.deepEqual(sent.slice(0, 4), [
      { type: 'press' },
      { type: 'release' },
      { type: 'steer', direction: 'up', isDown: true },
      { type: 'steer', direction: 'up', isDown: false },
    ]);
    assert.equal(sent.length, 10);
  }
});

test('an arrow belongs to the source that pressed it', () => {
  const { controls, sent } = setup();
  controls.button('right', true, 'keyboard');
  controls.button('right', true, 'console');
  controls.button('right', false, 'console');
  assert.equal(sent.length, 1);
  controls.button('right', false, 'keyboard');
  assert.deepEqual(sent.at(-1), { type: 'steer', direction: 'right', isDown: false });
});

test('b in a match pauses, cancels the charge and never presses', () => {
  const { controls, sent } = setup();
  controls.button('b', true, 'console');
  controls.button('b', false, 'console');
  assert.deepEqual(sent, [{ type: 'back' }]);
  controls.button('a', true, 'keyboard');
  controls.button('b', true, 'keyboard');
  controls.button('a', false, 'keyboard');
  assert.deepEqual(typesOf(sent), ['back', 'press', 'cancel', 'back']);
});

test('in pages and panels the arrows move, a confirms and b goes back', () => {
  const { controls, sent } = setup(false);
  for (const name of ['down', 'a', 'b']) {
    controls.button(name, true, 'console');
    controls.button(name, false, 'console');
  }
  controls.pointerMove(1, point);
  assert.deepEqual(sent, [{ type: 'move', direction: 'down' }, { type: 'confirm' }, { type: 'back' }]);
});

function fakeElement(extra = {}) {
  return Object.assign(new EventTarget(), { setPointerCapture: () => {} }, extra);
}

function fire(target, type, details = {}) {
  const event = Object.assign(new Event(type, { cancelable: true }), details);
  target.dispatchEvent(event);
  return event;
}

function connect() {
  const game = setup();
  game.field = fakeElement({ getBoundingClientRect: () => ({ left: 100, top: 50 }) });
  game.page = fakeElement();
  game.buttonA = fakeElement({ dataset: { button: 'a' } });
  const root = { querySelectorAll: () => [game.buttonA] };
  connectControls(game.controls, { field: game.field, root, page: game.page });
  return game;
}

test('the space bar acts on keydown, ignores repeats and never scrolls or clicks', () => {
  const { page, sent } = connect();
  assert.equal(fire(page, 'keydown', { code: 'Space' }).defaultPrevented, true);
  assert.equal(fire(page, 'keydown', { code: 'Space', repeat: true }).defaultPrevented, true);
  assert.deepEqual(typesOf(sent), ['press']);
  assert.equal(fire(page, 'keyup', { code: 'Space' }).defaultPrevented, true);
  assert.deepEqual(typesOf(sent), ['press', 'release']);
});

test('arrows are arrows, Escape is b and other keys are left alone', () => {
  const { page, sent } = connect();
  fire(page, 'keydown', { code: 'ArrowLeft' });
  fire(page, 'keydown', { code: 'Escape' });
  assert.equal(fire(page, 'keydown', { code: 'Tab' }).defaultPrevented, false);
  assert.equal(fire(page, 'keydown', { code: 'ArrowLeft', altKey: true }).defaultPrevented, false);
  assert.deepEqual(sent, [{ type: 'steer', direction: 'left', isDown: true }, { type: 'back' }]);
});

test('the finger gives its place inside the field, and blur releases what is held', () => {
  const { field, page, sent } = connect();
  fire(field, 'pointerdown', { pointerId: 1, button: 2, clientX: 130, clientY: 90, pointerType: 'mouse' });
  assert.deepEqual(sent, []);
  fire(field, 'pointerdown', { pointerId: 1, button: 0, clientX: 130, clientY: 90, pointerType: 'touch' });
  assert.deepEqual(sent[0], { type: 'aim', point: { x: 30, y: 40, isTouch: true } });
  fire(page, 'blur');
  fire(field, 'pointerup', { pointerId: 1 });
  assert.deepEqual(typesOf(sent), ['aim', 'press', 'cancel']);
});

test('a console button is pressed and released', () => {
  const { buttonA, sent } = connect();
  fire(buttonA, 'pointerdown', { pointerId: 1, button: 0 });
  fire(buttonA, 'pointerup', { pointerId: 1 });
  fire(buttonA, 'pointerdown', { pointerId: 1, button: 0 });
  fire(buttonA, 'pointercancel', { pointerId: 1 });
  assert.deepEqual(typesOf(sent), ['press', 'release', 'press', 'release']);
});

test('the arrows move to the nearest choice that way', () => {
  const box = (left, top) => ({ left, top, width: 80, height: 40 });
  const grid = [box(0, 0), box(100, 0), box(0, 60), box(100, 60)];
  assert.equal(nextFocus(grid, 0, 'right'), 1);
  assert.equal(nextFocus(grid, 0, 'down'), 2);
  assert.equal(nextFocus(grid, 3, 'left'), 2);
  assert.equal(nextFocus(grid, 3, 'up'), 1);
  assert.equal(nextFocus(grid, 0, 'left'), 0);
  assert.equal(nextFocus(grid, -1, 'down'), 0);
});
