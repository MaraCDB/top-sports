import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRAME_KEY, canSwitch, chooseFrame, createFrame, frameSize } from '../site/frame.js';

const screen = (width, height, choice = 'phone', hasFinePointer = true) => ({ width, height, choice, hasFinePointer });

test('the frames have the sizes of the design', () => {
  assert.deepEqual(frameSize({ width: 1440, height: 900 }, 'phone'), { width: 404, height: 824 });
  assert.deepEqual(frameSize({ width: 1440, height: 900 }, 'console'), { width: 1050, height: 656 });
  assert.deepEqual(frameSize({ width: 1120, height: 560 }, 'console'), { width: 598, height: 374 });
  assert.deepEqual(frameSize({ width: 560, height: 650 }, 'phone'), { width: 360, height: 574 });
  assert.deepEqual(frameSize({ width: 390, height: 844 }, 'none'), { width: 390, height: 844 });
});

test('the window decides which frame fits', () => {
  for (const [width, height] of [[1440, 900], [1280, 800], [1120, 650]]) {
    assert.equal(chooseFrame(screen(width, height)), 'phone');
    assert.equal(chooseFrame(screen(width, height, 'console')), 'console');
    assert.equal(canSwitch(screen(width, height)), true);
  }
  assert.equal(chooseFrame(screen(1120, 560)), 'console');
  assert.equal(chooseFrame(screen(1119, 600, 'console')), 'none');
  assert.equal(chooseFrame(screen(1440, 559, 'console')), 'none');
  assert.equal(chooseFrame(screen(1440, 900, 'console', false)), 'none');
  for (const [width, height] of [[1120, 560], [1119, 600], [1440, 559]]) assert.equal(canSwitch(screen(width, height)), false);
  assert.equal(canSwitch(screen(1440, 900, 'phone', false)), false);
});

function fakeRoot(width, height) {
  const properties = new Map();
  const finePointer = Object.assign(new EventTarget(), { matches: true });
  const view = Object.assign(new EventTarget(), { innerWidth: width, innerHeight: height, matchMedia: () => finePointer });
  const buttons = ['phone', 'console'].map((choice) => Object.assign(new EventTarget(), {
    dataset: { choice },
    pressed: null,
    setAttribute(name, value) { this.pressed = value; },
  }));
  const switchBox = { hidden: true };
  const root = {
    dataset: {},
    style: { setProperty: (name, value) => properties.set(name, value), removeProperty: (name) => properties.delete(name) },
    ownerDocument: { defaultView: view },
    querySelector: () => switchBox,
    querySelectorAll: () => buttons,
  };
  return { root, view, buttons, switchBox, properties };
}

function fakeStorage() {
  const items = new Map();
  return { items, getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
}

test('the frame starts as a phone, remembers the choice and tells the size of the game', () => {
  const { root, view, buttons, switchBox, properties } = fakeRoot(1440, 900);
  const storage = fakeStorage();
  const sizes = [];
  createFrame({ root, storage, onResize: (size) => sizes.push(size) });
  assert.equal(root.dataset.frame, 'phone');
  assert.equal(switchBox.hidden, false);
  assert.deepEqual(sizes.at(-1), { width: 404, height: 824, isWide: false });
  assert.equal(properties.get('--frame-width'), '404px');
  assert.equal(properties.get('--frame-height'), '824px');

  buttons[1].dispatchEvent(new Event('click'));
  assert.equal(root.dataset.frame, 'console');
  assert.deepEqual(buttons.map((button) => button.pressed), ['false', 'true']);
  assert.deepEqual(sizes.at(-1), { width: 1050, height: 656, isWide: true });
  assert.equal(storage.items.get(FRAME_KEY), 'console');

  view.innerHeight = 500;
  view.dispatchEvent(new Event('resize'));
  assert.equal(root.dataset.frame, 'none');
  assert.equal(switchBox.hidden, true);
  assert.equal(properties.size, 0);
  assert.deepEqual(sizes.at(-1), { width: 1440, height: 500, isWide: true });

  const again = fakeRoot(1440, 900);
  createFrame({ root: again.root, storage, onResize: () => {} });
  assert.equal(again.root.dataset.frame, 'console');
});

test('a browser that refuses the storage still frames the game', () => {
  const { root, buttons } = fakeRoot(1440, 900);
  const refuse = () => { throw new Error('SecurityError'); };
  createFrame({ root, storage: { getItem: refuse, setItem: refuse }, onResize: () => {} });
  assert.equal(root.dataset.frame, 'phone');
  assert.doesNotThrow(() => buttons[1].dispatchEvent(new Event('click')));
  assert.equal(root.dataset.frame, 'console');
});
