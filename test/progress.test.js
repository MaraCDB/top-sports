import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STICKERS, stickersOf } from '../site/data.js';
import { applyEvent } from '../site/progress.js';
import { createSave } from '../site/save.js';

const BASKET_ANIMALS = ['dog', 'cat', 'rabbit', 'hamster', 'turtle', 'parrot'];
const HURDLE_ANIMALS = BASKET_ANIMALS.slice(0, 5);

function stateWith(sportId, { totals, ...fields } = {}) {
  const state = createSave();
  const sport = state.sports[sportId];
  Object.assign(sport.totals, totals);
  Object.assign(sport, fields);
  return state;
}

const football = (run, totals) => stateWith('football', { totals: { streak: run, bestStreak: run, ...totals } });
const scored = { type: 'score', made: 1 };
const goal = { type: 'goal', made: 1 };
const help = (helper) => ({ type: 'help', helper });
const hit = (kind, who) => ({ type: 'hit', kind, who });

const ROWS = [
  ['firstBaskets', 'basket', (short) => stateWith('basket', { totals: { made: 9 - short } }), scored],
  ['ballMountain', 'basket', (short) => stateWith('basket', { totals: { made: 99 - short }, stickers: ['firstBaskets'] }), scored],
  ['cloudAim', 'basket', (short) => stateWith('basket', { totals: { missed: 24 - short } }), { type: 'miss' }],
  ['delivery', 'basket', (short) => stateWith('basket', { totals: { returned: 9 - short } }), help('balloon')],
  ['wholeTeam', 'basket', (short) => stateWith('basket', { animals: BASKET_ANIMALS.slice(0, 5 - short) }), help('parrot')],
  ['fireBall', 'basket', () => stateWith('basket'), (short) => ({ type: 'score', made: 10 - short })],
  ['firstGoals', 'football', (short) => football(0, { made: 9 - short }), goal],
  ['cannonGoals', 'football', (short) => stateWith('football', { totals: { made: 99 - short }, stickers: ['firstGoals'] }), goal],
  ['lostGoal', 'football', (short) => football(0, { off: 24 - short }), { type: 'offTarget', outcome: 'weak' }],
  ['keeperFriend', 'football', (short) => football(0, { saved: 24 - short }), { type: 'saved' }],
  ['ballCaterpillar', 'football', (short) => football(4 - short), goal],
  ['ballAvalanche', 'football', () => football(0), (short) => ({ type: 'goal', made: 10 - short })],
  ['jumps', 'hurdles', (short) => stateWith('hurdles', { totals: { cleared: 99 - short } }), { type: 'clear' }],
  ['wreck', 'hurdles', (short) => stateWith('hurdles', { totals: { wrecked: 24 - short } }), hit('tyres')],
  ['friends', 'hurdles', (short) => stateWith('hurdles', { animals: HURDLE_ANIMALS.slice(0, 4 - short) }), { type: 'meet', animal: 'turtle' }],
  ['sorry', 'hurdles', (short) => stateWith('hurdles', { totals: { bumped: 9 - short } }), hit('animal', 'cat')],
  ['splash', 'hurdles', (short) => stateWith('hurdles', { totals: { splashes: 9 - short } }), hit('puddle')],
  ['slip', 'hurdles', (short) => stateWith('hurdles', { totals: { slips: 9 - short } }), hit('banana')],
  ['firstKilometre', 'frisbee', (short) => stateWith('frisbee', { totals: { metres: 990 - short } }), { type: 'catch', metres: 10 }],
  ['worldTour', 'frisbee', (short) => stateWith('frisbee', { totals: { metres: 4990 - short }, stickers: ['firstKilometre'] }), { type: 'catch', metres: 10 }],
  ['starCatcher', 'frisbee', (short) => stateWith('frisbee', { totals: { stars: 149 - short } }), { type: 'star' }],
  ['treeHit', 'frisbee', (short) => stateWith('frisbee', { totals: { trees: 9 - short } }), { type: 'tree' }],
  ['kiteHit', 'frisbee', (short) => stateWith('frisbee', { totals: { kites: 9 - short } }), { type: 'kite' }],
  ['flyingCatch', 'frisbee', (short) => stateWith('frisbee', { totals: { catches: 49 - short } }), { type: 'catch', metres: 10 }],
];

test('the table has a row for every sticker', () => {
  assert.deepEqual(ROWS.map(([id]) => id), STICKERS.map(({ id }) => id));
});

ROWS.forEach(([id, sportId, below, event]) => {
  const eventFor = (short) => (typeof event === 'function' ? event(short) : event);

  test(`${id} arrives with the event that reaches its goal, not one short`, () => {
    assert.deepEqual(applyEvent(below(0), sportId, eventFor(0)).stickers, [id]);
    assert.deepEqual(applyEvent(below(1), sportId, eventFor(1)).stickers, []);
  });
});

const zeros = (sportId) => createSave().sports[sportId].totals;

const EFFECTS = [
  ['basket', scored, { made: 1, bestMatch: 1 }],
  ['basket', { type: 'miss' }, { missed: 1 }],
  ['basket', help('dog'), { returned: 1 }, ['dog']],
  ['basket', help('balloon'), { returned: 1 }],
  ['basket', { type: 'rim' }, {}],
  ['basket', { type: 'bounce' }, {}],
  ['football', goal, { made: 1, streak: 1, bestStreak: 1, bestMatch: 1 }],
  ['football', { type: 'saved' }, { saved: 1 }],
  ...['post', 'bar', 'wide', 'high', 'weak'].map((outcome) => ['football', { type: 'offTarget', outcome }, { off: 1 }]),
  ['football', { type: 'kick' }, {}],
  ['hurdles', { type: 'clear' }, { cleared: 1 }],
  ['hurdles', { type: 'jump' }, {}],
  ['hurdles', hit('cone'), { wrecked: 1 }],
  ['hurdles', hit('hurdle'), { wrecked: 1 }],
  ['hurdles', hit('tyres'), { wrecked: 1 }],
  ['hurdles', hit('puddle'), { splashes: 1 }],
  ['hurdles', hit('banana'), { slips: 1 }],
  ['hurdles', hit('animal', 'dog'), { bumped: 1 }],
  ['hurdles', hit('rolling', 'ball'), {}],
  ['hurdles', { type: 'meet', animal: 'dog' }, {}, ['dog']],
  ['hurdles', { type: 'meet', animal: 'parrot' }, {}],
  ['frisbee', { type: 'catch', metres: 37 }, { metres: 37, catches: 1 }],
  ['frisbee', { type: 'star' }, { stars: 1 }],
  ['frisbee', { type: 'tree' }, { trees: 1 }],
  ['frisbee', { type: 'kite' }, { kites: 1 }],
  ['frisbee', { type: 'throw' }, {}],
  ['frisbee', { type: 'gull' }, {}],
];

test('each event moves exactly its own counts', () => {
  EFFECTS.forEach(([sportId, event, totals, animals = []]) => {
    const sport = applyEvent(createSave(), sportId, event).state.sports[sportId];
    const label = `${sportId} ${JSON.stringify(event)}`;
    assert.deepEqual(sport.totals, { ...zeros(sportId), ...totals }, label);
    assert.deepEqual(sport.animals, animals, label);
  });
});

test('the received state is left as it was', () => {
  const state = stateWith('basket', { totals: { made: 9 } });
  const copy = structuredClone(state);
  applyEvent(state, 'basket', scored);
  applyEvent(state, 'basket', help('dog'));
  applyEvent(state, 'basket', { type: 'end', mode: 'balls', difficulty: 'easy', score: 4 });
  applyEvent(state, 'basket', { type: 'stageWon', stage: 2 });
  assert.deepEqual(state, copy);
});

test('a balloon brings the ball back but is not one of the team', () => {
  const fiveAnimals = stateWith('basket', { animals: BASKET_ANIMALS.slice(0, 5) });
  assert.deepEqual(applyEvent(fiveAnimals, 'basket', help('balloon')).stickers, []);
});

test('the run of goals crosses matches and only a shot without goal stops it', () => {
  const fourInARow = football(4);
  assert.deepEqual(applyEvent(fourInARow, 'football', goal).stickers, ['ballCaterpillar']);
  const ended = applyEvent(fourInARow, 'football', { type: 'end', mode: 'balls', difficulty: 'easy', score: 4 }).state;
  assert.equal(ended.sports.football.totals.streak, 4);
  const stopped = applyEvent(fourInARow, 'football', { type: 'saved' }).state.sports.football.totals;
  assert.equal(stopped.streak, 0);
  assert.equal(stopped.bestStreak, 4);
  assert.equal(applyEvent(fourInARow, 'football', { type: 'offTarget', outcome: 'post' }).state.sports.football.totals.streak, 0);
});

test('a worse match does not lower the best one', () => {
  const state = stateWith('basket', { totals: { bestMatch: 7 } });
  assert.equal(applyEvent(state, 'basket', scored).state.sports.basket.totals.bestMatch, 7);
});

test('a sticker already won is not won again', () => {
  const state = stateWith('basket', { totals: { made: 10 }, stickers: ['firstBaskets'] });
  const result = applyEvent(state, 'basket', scored);
  assert.deepEqual(result.stickers, []);
  assert.deepEqual(result.state.sports.basket.stickers, ['firstBaskets']);
});

test('the sixth sticker of a page brings the treat, once', () => {
  const fiveStickers = stateWith('hurdles', {
    animals: HURDLE_ANIMALS.slice(0, 4),
    stickers: stickersOf('hurdles').map(({ id }) => id).filter((id) => id !== 'friends'),
  });
  const meeting = { type: 'meet', animal: 'turtle' };
  const full = applyEvent(fiveStickers, 'hurdles', meeting);
  assert.equal(full.treat, true);
  assert.equal(applyEvent(full.state, 'hurdles', meeting).treat, false);
  assert.equal(applyEvent(stateWith('basket', { totals: { made: 9 } }), 'basket', scored).treat, false);
});

test('winning a level saves the next one and after the sixth the first', () => {
  const after = (stage) => applyEvent(createSave(), 'frisbee', { type: 'stageWon', stage }).state.sports.frisbee.stage;
  assert.equal(after(0), 1);
  assert.equal(after(4), 5);
  assert.equal(after(5), 0);
});

test('the end of a match keeps the best record and tells the old one', () => {
  const end = (state, sportId, mode, score) => applyEvent(state, sportId, { type: 'end', mode, difficulty: 'hard', score });

  const first = end(createSave(), 'basket', 'balls', 6);
  assert.equal(first.previousRecord, undefined);
  assert.deepEqual(first.state.sports.basket.records, { 'balls-hard': 6 });

  const worse = end(first.state, 'basket', 'balls', 4);
  assert.equal(worse.previousRecord, 6);
  assert.deepEqual(worse.state.sports.basket.records, { 'balls-hard': 6 });

  assert.equal(end(first.state, 'basket', 'balls', 8).state.sports.basket.records['balls-hard'], 8);

  const race = end(createSave(), 'hurdles', 'race', 31.5).state;
  assert.equal(end(race, 'hurdles', 'race', 30.1).state.sports.hurdles.records['race-hard'], 30.1);
  assert.equal(end(race, 'hurdles', 'race', 33).state.sports.hurdles.records['race-hard'], 31.5);
});

test('a zero and a finished level leave no record', () => {
  const zero = applyEvent(createSave(), 'basket', { type: 'end', mode: 'balls', difficulty: 'easy', score: 0 });
  assert.deepEqual(zero.state.sports.basket.records, {});
  const level = applyEvent(createSave(), 'basket', { type: 'end', mode: 'stages', score: 5 });
  assert.deepEqual(level.state.sports.basket.records, {});
});

test('only the end of a match tells an old record', () => {
  const state = stateWith('basket', { records: { 'balls-easy': 3 } });
  assert.equal(applyEvent(state, 'basket', scored).previousRecord, undefined);
});
