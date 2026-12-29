import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPORTS, STICKERS, TREATS, stickersOf } from '../site/data.js';

const IDS = ['basket', 'football', 'hurdles', 'frisbee'];
const MEASURES = {
  basket: ['made', 'missed', 'returned', 'bestMatch', 'animals'],
  football: ['made', 'off', 'saved', 'bestStreak', 'bestMatch'],
  hurdles: ['cleared', 'wrecked', 'bumped', 'splashes', 'slips', 'animals'],
  frisbee: ['metres', 'stars', 'trees', 'kites', 'catches'],
};
const sticker = (wanted) => STICKERS.find(({ id }) => id === wanted);

test('four sports, each with a name, a colour and an icon', () => {
  assert.deepEqual(SPORTS.map(({ id }) => id), IDS);
  assert.deepEqual(SPORTS.map(({ name }) => name), ['Basket', 'Calcio', 'Corsa', 'Frisbee']);
  SPORTS.forEach(({ color, icon }) => {
    assert.match(color, /^#[0-9a-f]{6}$/);
    assert.match(icon, /^<.+>$/);
  });
});

test('24 stickers with their own ids', () => {
  assert.equal(STICKERS.length, 24);
  assert.equal(new Set(STICKERS.map(({ id }) => id)).size, 24);
});

test('each sport has a page of six', () => {
  IDS.forEach((id) => {
    assert.equal(stickersOf(id).length, 6);
    assert.ok(stickersOf(id).every((entry) => entry.sport === id));
  });
});

test('every sticker has words, a goal and a total its sport counts', () => {
  STICKERS.forEach(({ sport, title, hint, goal, measure }) => {
    assert.ok(title && hint);
    assert.ok(Number.isInteger(goal) && goal > 0);
    assert.ok(MEASURES[sport].includes(measure), `${sport} does not count ${measure}`);
  });
});

test('the goals that changed from the mockup', () => {
  assert.equal(sticker('starCatcher').goal, 150);
  assert.equal(sticker('starCatcher').hint, 'Prendi 150 stelle');
  assert.equal(sticker('worldTour').goal, 5000);
  assert.equal(sticker('worldTour').hint, 'Vola per 5 km in tutto');
});

test('a treat for every sport', () => {
  assert.deepEqual(Object.keys(TREATS).sort(), [...IDS].sort());
});
