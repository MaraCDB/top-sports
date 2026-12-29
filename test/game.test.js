import { test } from 'node:test';
import assert from 'node:assert/strict';
import { navigate, recordEvent } from '../site/game.js';
import { STEP } from '../site/rules.js';
import { createSave } from '../site/save.js';
import { createAnnouncements } from '../site/screens/announce.js';
import { createClosing, createLoop, picturesOf, showMatch } from '../site/screens/match.js';

const home = [{ name: 'home' }];
const open = (stack, page) => navigate(stack, { type: 'open', page });
const back = (stack) => navigate(stack, { type: 'back' });

test('opening pages adds them and back returns to the home page', () => {
  const match = { name: 'match', sport: 'basket', mode: 'stages', stage: 0 };
  const stack = open(open(open(home, { name: 'sports' }), { name: 'modes', sport: 'basket' }), match);
  assert.deepEqual(stack.map(({ name }) => name), ['home', 'sports', 'modes', 'match']);
  assert.deepEqual(stack.at(-1), match);
  assert.equal(back(stack).at(-1).name, 'modes');
  assert.deepEqual(back(back(back(stack))), home);
});

test('back from the home page stays there', () => {
  assert.equal(back(home), home);
});

function countingLoop() {
  const played = { steps: 0, draws: 0 };
  const match = {
    update(dt) {
      assert.equal(dt, STEP);
      played.steps += 1;
    },
  };
  return { played, loop: createLoop({ match, draw: () => (played.draws += 1) }) };
}

test('each frame plays the due steps and draws once', () => {
  const { played, loop } = countingLoop();
  loop.frame(1000);
  assert.deepEqual(played, { steps: 0, draws: 1 });
  loop.frame(1050);
  assert.ok(played.steps >= 11 && played.steps <= 12);
  assert.equal(played.draws, 2);
});

test('a pause plays no step and the time it took is not caught up', () => {
  const { played, loop } = countingLoop();
  loop.frame(0);
  loop.frame(50);
  const before = played.steps;
  loop.pause();
  loop.frame(1000);
  loop.frame(5000);
  assert.equal(played.steps, before);
  assert.equal(loop.isPaused, true);
  loop.resume();
  loop.frame(60000);
  assert.equal(played.steps, before);
  loop.frame(60000 + 1000 * STEP * 2.5);
  assert.equal(played.steps, before + 2);
});

test('an event is counted, then saved, then heard', () => {
  const done = [];
  const keeper = { schedule: (state) => done.push(['save', state.sports.basket.stage]) };
  const sounds = { play: (name) => done.push(['sound', name]) };
  const state = createSave();
  const counted = recordEvent({ state, sportId: 'basket', event: { type: 'stageWon', stage: 0 }, keeper, sounds });
  assert.equal(counted.state.sports.basket.stage, 1);
  assert.deepEqual(done, [['save', 1], ['sound', null]]);
});

function closeFakeMatch(outcome, settings) {
  const seen = { events: [], endings: [] };
  const match = { shown: null, decided: null, outcome: () => match.decided, result: () => match.shown };
  const emit = (event) => {
    seen.events.push(event);
    return { previousRecord: 4 };
  };
  const closing = createClosing({ match, settings: { ...settings, emit }, onEnd: (...ending) => seen.endings.push(ending) });
  const decide = () => (match.decided = outcome);
  const show = () => (match.shown = outcome);
  return { closing, seen, decide, show };
}

test('a challenge is counted once at its outcome and shown once at its result, with the record held before', () => {
  const outcome = { score: 9, title: '9 su 10' };
  const { closing, seen, decide, show } = closeFakeMatch(outcome, { mode: 'balls', difficulty: 'hard' });
  closing.check();
  assert.deepEqual(seen, { events: [], endings: [] });
  decide();
  closing.check();
  closing.check();
  assert.deepEqual(seen, { events: [{ type: 'end', mode: 'balls', difficulty: 'hard', score: 9 }], endings: [] });
  assert.equal(closing.isEnded, false);
  show();
  closing.check();
  closing.check();
  assert.equal(seen.events.length, 1);
  assert.deepEqual(seen.endings, [[outcome, 4]]);
  assert.equal(closing.isEnded, true);
});

test('a won level is counted even when outcome and result come together', () => {
  const outcome = { isStage: true, isLastStage: false, nextName: 'Su e giù' };
  const { closing, seen, decide, show } = closeFakeMatch(outcome, { mode: 'stages', stage: 2 });
  decide();
  show();
  closing.check();
  assert.deepEqual(seen.events, [{ type: 'stageWon', stage: 2 }]);
  assert.equal(seen.endings.length, 1);
});

const settle = () => new Promise((resolve) => setImmediate(resolve));

test('the pictures of a sport are loaded once and are ready at the next match', async () => {
  let loads = 0;
  const part = { loadPictures: async () => ({ court: `picture ${(loads += 1)}` }) };
  picturesOf(part);
  picturesOf(part);
  await settle();
  assert.deepEqual(picturesOf(part), { court: 'picture 1' });
  await settle();
  assert.equal(loads, 1);
});

test('a picture that failed is asked again without losing the one that arrived', async () => {
  const answers = [
    () => Promise.reject(new Error('offline')),
    () => ({ court: 'court', courtWide: undefined }),
    () => ({ court: undefined, courtWide: 'wide' }),
    () => ({ court: 'court again', courtWide: 'wide again' }),
  ];
  let loads = 0;
  const part = { loadPictures: () => answers[loads++]() };
  const seen = [];
  for (let match = 0; match < 5; match += 1) {
    seen.push({ ...picturesOf(part) });
    await settle();
  }
  assert.deepEqual(seen, [{}, {}, { court: 'court' }, { court: 'court', courtWide: 'wide' }, { court: 'court again', courtWide: 'wide again' }]);
  assert.equal(loads, 4);
});

function fakeDocument() {
  const frames = [];
  const defaultView = { requestAnimationFrame: (tick) => frames.push(tick), cancelAnimationFrame() {} };
  const document = {
    defaultView,
    createElement() {
      const attributes = new Map();
      const node = {
        ownerDocument: document,
        className: '',
        children: [],
        append: (...children) => node.children.push(...children),
        replaceChildren: (...children) => (node.children = children),
        setAttribute: (name, value) => attributes.set(name, value),
        getAttribute: (name) => attributes.get(name) ?? null,
        addEventListener() {},
        getContext: () => ({}),
        closest: () => null,
      };
      return node;
    },
  };
  return { document, playFrame: (now) => frames.shift()(now) };
}

test('the counter is read on demand and never announced', () => {
  const { document, playFrame } = fakeDocument();
  const box = document.createElement();
  let label = '3 canestri, tempo 1:59';
  const match = { update() {}, outcome: () => null, result: () => null, message: () => 'Canestro!', counter: () => ({ label, html: `<b>${label}</b>` }) };
  const part = { texts: {}, createMatch: () => match, loadPictures: () => ({}) };
  showMatch(box, { canvas: document.createElement(), part, settings: {}, announcements: createAnnouncements(), onAnnounce() {}, onBack() {}, onEnd() {} });
  const [, counter, status] = box.children;
  playFrame(0);
  assert.equal(counter.getAttribute('role'), 'img');
  assert.equal(counter.getAttribute('aria-label'), label);
  label = '3 canestri, tempo 1:58';
  playFrame(16);
  assert.equal(counter.getAttribute('aria-label'), label);
  assert.equal(counter.children[0].innerHTML, `<b>${label}</b>`);
  assert.equal(counter.getAttribute('aria-live'), null);
  assert.equal(status.children[1].getAttribute('aria-live'), 'polite');
});
