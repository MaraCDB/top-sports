import { test } from 'node:test';
import assert from 'node:assert/strict';
import { navigate, recordEvent } from '../site/game.js';
import { STEP } from '../site/rules.js';
import { createSave } from '../site/save.js';
import { createLoop } from '../site/screens/match.js';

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
