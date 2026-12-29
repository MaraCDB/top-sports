import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSave } from '../site/save.js';
import { createStorage } from '../site/storage.js';

function fakeBrowser() {
  const items = new Map();
  const timers = new Map();
  let lastTimer = 0;
  const browser = {
    writes: 0,
    delays: [],
    storage: {
      getItem: (key) => items.get(key) ?? null,
      setItem(key, value) {
        browser.writes += 1;
        items.set(key, value);
      },
    },
    setTimer(run, delay) {
      browser.delays.push(delay);
      timers.set(++lastTimer, run);
      return lastTimer;
    },
    clearTimer: (id) => timers.delete(id),
    elapse() {
      const due = [...timers.values()];
      timers.clear();
      due.forEach((run) => run());
    },
    stored: () => JSON.parse(items.get('top-sports-v1')),
  };
  return browser;
}

const withMade = (made, state = createSave()) => {
  const next = structuredClone(state);
  next.sports.basket.totals.made = made;
  return next;
};

test('changes within 400 milliseconds make one write, with the last one', () => {
  const browser = fakeBrowser();
  const keeper = createStorage(browser);
  [1, 2, 3].forEach((made) => keeper.schedule(withMade(made)));
  assert.equal(browser.writes, 0);
  assert.deepEqual(browser.delays, [400]);
  browser.elapse();
  assert.equal(browser.writes, 1);
  assert.equal(browser.stored().sports.basket.totals.made, 3);
  keeper.schedule(withMade(4));
  browser.elapse();
  assert.equal(browser.writes, 2);
});

test('flush writes at once and only once', () => {
  const browser = fakeBrowser();
  const keeper = createStorage(browser);
  keeper.schedule(withMade(2));
  keeper.flush();
  assert.equal(browser.writes, 1);
  browser.elapse();
  keeper.flush();
  assert.equal(browser.writes, 1);
});

test('read gives back what was written', () => {
  const browser = fakeBrowser();
  const keeper = createStorage(browser);
  assert.deepEqual(keeper.read(), createSave());
  keeper.schedule(withMade(7));
  keeper.flush();
  assert.equal(createStorage(browser).read().sports.basket.totals.made, 7);
});

test('two tabs from the same save keep both stickers', () => {
  const browser = fakeBrowser();
  const first = createStorage(browser);
  const second = createStorage(browser);
  const basketTab = first.read();
  const footballTab = second.read();
  basketTab.sports.basket.stickers.push('firstBaskets');
  footballTab.sports.football.stickers.push('firstGoals');
  first.schedule(basketTab);
  second.schedule(footballTab);
  browser.elapse();
  assert.equal(browser.writes, 2);
  assert.deepEqual(browser.stored().sports.basket.stickers, ['firstBaskets']);
  assert.deepEqual(browser.stored().sports.football.stickers, ['firstGoals']);
});

test('a browser that refuses to write stops nothing and is tried again', () => {
  const browser = fakeBrowser();
  const { setItem } = browser.storage;
  browser.storage.setItem = () => { throw new Error('QuotaExceededError'); };
  const keeper = createStorage(browser);
  keeper.schedule(withMade(3));
  assert.doesNotThrow(() => browser.elapse());
  assert.doesNotThrow(() => keeper.flush());
  browser.storage.setItem = setItem;
  keeper.flush();
  assert.equal(browser.stored().sports.basket.totals.made, 3);
});

test('a browser that refuses to read gives a new save', () => {
  const browser = fakeBrowser();
  browser.storage.getItem = () => { throw new Error('SecurityError'); };
  assert.deepEqual(createStorage(browser).read(), createSave());
});

test('a browser that blocks the storage itself still lets play', () => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  try {
    const keeper = createStorage();
    assert.deepEqual(keeper.read(), createSave());
    keeper.schedule(withMade(1));
    assert.doesNotThrow(() => keeper.flush());
  } finally {
    delete globalThis.localStorage;
  }
});
