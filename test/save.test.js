import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stickersOf } from '../site/data.js';
import { SAVE_KEY, createSave, hasTreat, mergeSaves, repairSave } from '../site/save.js';

const played = () => {
  const state = createSave();
  state.isSoundOn = false;
  Object.assign(state.sports.basket, { stage: 3, records: { 'balls-easy': 6 }, animals: ['dog'], stickers: ['firstBaskets'], isTreatOn: false });
  Object.assign(state.sports.basket.totals, { made: 42, missed: 7 });
  Object.assign(state.sports.hurdles, { records: { 'race-hard': 27.4 } });
  return state;
};

const repaired = (damage) => {
  const state = played();
  damage(state.sports.basket, state);
  return repairSave(JSON.stringify(state));
};

test('a new save has the four sports at zero', () => {
  const state = createSave();
  assert.equal(SAVE_KEY, 'top-sports-v1');
  assert.equal(state.version, 1);
  assert.equal(state.isSoundOn, true);
  assert.deepEqual(Object.keys(state.sports), ['basket', 'football', 'hurdles', 'frisbee']);
  assert.deepEqual(state.sports.football, {
    stage: 0,
    records: {},
    totals: { made: 0, off: 0, saved: 0, streak: 0, bestStreak: 0, bestMatch: 0 },
    animals: [],
    stickers: [],
    isTreatOn: true,
  });
  assert.deepEqual(Object.keys(state.sports.basket.totals), ['made', 'missed', 'returned', 'bestMatch']);
  assert.deepEqual(Object.keys(state.sports.hurdles.totals), ['cleared', 'wrecked', 'bumped', 'splashes', 'slips']);
  assert.deepEqual(Object.keys(state.sports.frisbee.totals), ['metres', 'stars', 'trees', 'kites', 'catches']);
});

test('a good save comes back as it was', () => {
  assert.deepEqual(repairSave(JSON.stringify(played())), played());
});

test('nothing, broken text or an unknown version give a new save', () => {
  [null, undefined, '', 'ciao', '{"version":', '7', '"x"', 'null', JSON.stringify({ ...played(), version: 2 })].forEach((raw) => {
    assert.deepEqual(repairSave(raw), createSave(), String(raw));
  });
});

test('a damaged total goes back to zero and the others stay', () => {
  [-1, Number.NaN, '12', null, {}].forEach((broken) => {
    const basket = repaired((sport) => { sport.totals.made = broken; }).sports.basket;
    assert.equal(basket.totals.made, 0);
    assert.equal(basket.totals.missed, 7);
    assert.equal(basket.stage, 3);
  });
  assert.equal(repairSave('{"version":1,"sports":{"basket":{"totals":{"made":1e999}}}}').sports.basket.totals.made, 0);
});

test('a level out of range goes back to the first', () => {
  [9, 6, -1, 2.5, '3'].forEach((stage) => {
    assert.equal(repaired((sport) => { sport.stage = stage; }).sports.basket.stage, 0, String(stage));
  });
  assert.equal(repaired((sport) => { sport.stage = 5; }).sports.basket.stage, 5);
});

test('invented stickers, animals and records are dropped', () => {
  const basket = repaired((sport) => {
    sport.stickers = ['firstBaskets', 'goldenShoe', 'firstGoals', 'firstBaskets'];
    sport.animals = ['dog', 'dragon', 'balloon', 'dog'];
    sport.records = { 'balls-easy': 6, 'balls-hard': -3, 'minutes-easy': 'tanti', 'race-easy': 20 };
  }).sports.basket;
  assert.deepEqual(basket.stickers, ['firstBaskets']);
  assert.deepEqual(basket.animals, ['dog']);
  assert.deepEqual(basket.records, { 'balls-easy': 6 });
});

test('a field of the wrong kind goes back to its start', () => {
  const state = repaired((sport, whole) => {
    Object.assign(sport, { records: 5, totals: 'no', animals: 'dog', stickers: null, isTreatOn: 'sì' });
    whole.isSoundOn = 0;
    whole.sports.football = null;
  });
  const fresh = createSave().sports.basket;
  assert.deepEqual(state.sports.basket, { ...fresh, stage: 3 });
  assert.deepEqual(state.sports.football, createSave().sports.football);
  assert.equal(state.isSoundOn, true);
  assert.equal(state.sports.hurdles.records['race-hard'], 27.4);
  assert.deepEqual(repairSave('{"version":1}'), createSave());
});

test('a goal already reached adds the missing sticker', () => {
  const basket = repaired((sport) => {
    sport.totals.made = 100;
    sport.stickers = [];
  }).sports.basket;
  assert.deepEqual(basket.stickers, ['firstBaskets', 'ballMountain']);
});

test('merging keeps the best of both and the choices of the current one', () => {
  const stored = played();
  Object.assign(stored.sports.basket, { stage: 1, records: { 'balls-easy': 9, 'minutes-hard': 4 }, animals: ['cat'], stickers: ['cloudAim'], isTreatOn: true });
  Object.assign(stored.sports.hurdles, { records: { 'race-hard': 25 } });
  Object.assign(stored.sports.football.totals, { streak: 4, bestStreak: 4 });
  stored.isSoundOn = true;
  const current = played();
  current.sports.basket.totals.made = 50;
  current.sports.football.totals.streak = 1;

  const merged = mergeSaves(stored, current);

  assert.equal(merged.isSoundOn, false);
  assert.equal(merged.sports.basket.stage, 3);
  assert.equal(merged.sports.basket.isTreatOn, false);
  assert.deepEqual(merged.sports.basket.records, { 'balls-easy': 9, 'minutes-hard': 4 });
  assert.equal(merged.sports.hurdles.records['race-hard'], 25);
  assert.equal(merged.sports.basket.totals.made, 50);
  assert.equal(merged.sports.basket.totals.missed, 7);
  assert.deepEqual(merged.sports.basket.animals, ['cat', 'dog']);
  assert.deepEqual(merged.sports.basket.stickers, ['cloudAim', 'firstBaskets']);
  assert.equal(merged.sports.football.totals.streak, 1);
  assert.equal(merged.sports.football.totals.bestStreak, 4);
});

test('animals met in two tabs can complete a sticker', () => {
  const stored = createSave();
  stored.sports.hurdles.animals = ['dog', 'cat', 'rabbit'];
  const current = createSave();
  current.sports.hurdles.animals = ['hamster', 'turtle'];
  assert.deepEqual(mergeSaves(stored, current).sports.hurdles.stickers, ['friends']);
});

test('the treat needs the six stickers and the switch on', () => {
  const state = createSave();
  const all = stickersOf('frisbee').map(({ id }) => id);
  state.sports.frisbee.stickers = all.slice(1);
  assert.equal(hasTreat(state, 'frisbee'), false);
  state.sports.frisbee.stickers = all;
  assert.equal(hasTreat(state, 'frisbee'), true);
  state.sports.frisbee.isTreatOn = false;
  assert.equal(hasTreat(state, 'frisbee'), false);
});
