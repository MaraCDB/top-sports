import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEvent } from '../site/progress.js';
import { CHARGE_SECONDS, STEP, describeEnding } from '../site/rules.js';
import { createSave } from '../site/save.js';
import { createClosing } from '../site/screens/match.js';
import { basketRules, basketTexts } from '../site/sports/basket/rules.js';
import { BALL, BOARD, BOARD_Z, HELPERS, START, launch, perfectForce, step } from '../site/sports/basket/physics.js';
import { courtView, createMatch, toField } from '../site/sports/basket/match.js';

const PERFECT_HOLD = perfectForce(2.5) * CHARGE_SECONDS;
const WEAK_HOLD = 0.2;
const PHONE = { width: 404, height: 824, isWide: false };
const CONSOLE = { width: 1050, height: 656, isWide: true };

function startMatch({ mode = 'stages', stage = 0, difficulty, isCalm = false, random = () => 0.5 } = {}) {
  const events = [];
  const match = createMatch({ mode, stage, difficulty, random, isCalm, hasTreat: false, emit: (event) => events.push(event) });
  const typesOf = (type) => events.filter((event) => event.type === type);
  return { match, events, typesOf };
}

function run(match, seconds) {
  for (let count = Math.round(seconds / STEP); count > 0; count -= 1) match.update(STEP);
}

function shoot(match, hold) {
  match.press();
  run(match, hold);
  match.release();
}

function runUntilSettled(match) {
  for (let count = 0; count < 10 / STEP && !['ready', 'over'].includes(match.state.phase); count += 1) match.update(STEP);
}

function playShot(match, hold) {
  shoot(match, hold);
  runUntilSettled(match);
}

function fliesIn(ball, hoop) {
  for (let count = 0; count < 2 / STEP; count += 1) if (step(ball, hoop, STEP)) return true;
  return false;
}

test('basketball keeps the approved stages, difficulties and helpers', () => {
  assert.deepEqual(basketTexts.stages.map(({ side, lift, pace }) => [side, lift, pace]), [[0, 0, 0.55], [0, 1, 0.55], [1, 0, 0.55], [1, 0, 0.75], [1, 1, 0.75], [1, 1, 1]]);
  assert.deepEqual(basketTexts.difficulties.map(({ id, steps }) => [id, steps]), [['easy', [0, 0, 1, 1, 2]], ['medium', [2, 2, 3, 3, 4]], ['hard', [3, 4, 4, 5, 5]]]);
  assert.deepEqual(basketTexts.modes.map(({ mode }) => mode), ['stages', 'balls', 'minutes']);
  assert.equal(Object.keys(HELPERS).length, 7);
  assert.equal(basketRules.isLastStage({ stage: 5 }), true);
});

test('the perfect force scores and no force misses', () => {
  const hoop = { x: 0, y: 2.5 };
  assert.equal(fliesIn(launch(perfectForce(2.5), hoop, START, 0), hoop), true);
  assert.equal(fliesIn(launch(0, hoop, START, 0), hoop), false);
});

test('a perfect shot scores once and a clean one is praised', () => {
  const { match, events } = startMatch();
  assert.equal(match.message(), basketTexts.stages[0].hint);
  playShot(match, PERFECT_HOLD);
  assert.deepEqual(events.filter(({ type }) => type !== 'rim'), [{ type: 'score', made: 1 }]);
  assert.match(match.message(), /^Canestro( pulito)?!$/);
  assert.equal(match.counter().label, 'Livello 1, 1 canestro su 5');
});

test('a shot with no force misses once and says why', () => {
  const { match, typesOf } = startMatch();
  playShot(match, 2 * CHARGE_SECONDS);
  assert.equal(typesOf('miss').length, 1);
  assert.equal(typesOf('score').length, 0);
  assert.equal(typesOf('bounce').length, 1);
  assert.equal(match.message(), 'Corto: serve più forza');
});

test('a press shorter than 0,12 seconds is not a shot', () => {
  const { match, events } = startMatch();
  shoot(match, 0.11);
  assert.equal(match.state.phase, 'ready');
  assert.equal(match.message(), 'Tieni premuto più a lungo, poi rilascia');
  shoot(match, 0.13);
  assert.equal(match.state.phase, 'flying');
  assert.deepEqual(events, []);
});

test('cancel drops a charge and is harmless otherwise', () => {
  const { match } = startMatch();
  match.cancel();
  match.press();
  run(match, 0.5);
  assert.ok(match.state.force > 0);
  match.cancel();
  match.release();
  assert.equal(match.state.phase, 'ready');
  assert.equal(match.state.force, 0);
});

test('a ball in the air when time is up still counts', () => {
  const { match, typesOf } = startMatch({ mode: 'minutes', difficulty: 'easy' });
  match.press();
  match.cancel();
  run(match, 120 - 0.3 - PERFECT_HOLD);
  match.press();
  run(match, PERFECT_HOLD);
  match.aim(match.state.hoop.x / 2.3125, 1);
  match.release();
  run(match, 0.4);
  assert.equal(match.counter().label, '0 canestri, tempo 0:00');
  assert.equal(match.result(), null);
  run(match, 3);
  assert.equal(typesOf('score').length, 1);
  assert.deepEqual(match.result(), { score: 1, title: '1 canestro' });
});

test('a charge in progress when time is up is dropped', () => {
  const { match, events } = startMatch({ mode: 'minutes' });
  match.press();
  run(match, 121);
  match.release();
  match.press();
  match.cancel();
  match.steer('left', false);
  assert.equal(match.state.phase, 'over');
  assert.deepEqual(events, []);
  assert.deepEqual(match.result(), { score: 0, title: '0 canestri' });
});

test('the hoop never stops nor jumps while the ball is charged', () => {
  const { match } = startMatch({ mode: 'minutes', difficulty: 'hard' });
  match.press();
  let previous = match.state.hoop;
  let longestMove = 0;
  let stillSteps = 0;
  for (let count = 0; count < 110 / STEP; count += 1) {
    match.update(STEP);
    const move = Math.hypot(match.state.hoop.x - previous.x, match.state.hoop.y - previous.y);
    longestMove = Math.max(longestMove, move);
    stillSteps += move === 0 ? 1 : 0;
    previous = match.state.hoop;
  }
  assert.equal(match.state.phase, 'charging');
  assert.equal(stillSteps, 0);
  assert.ok(longestMove < 0.01);
});

test('fourteen returns bring every helper twice, taking turns across matches', () => {
  const random = () => 0.3;
  const first = startMatch({ random });
  const second = startMatch({ random });
  Array.from({ length: 3 }).forEach(() => playShot(first.match, WEAK_HOLD));
  Array.from({ length: 11 }).forEach(() => playShot(second.match, WEAK_HOLD));
  const helpers = [...first.typesOf('help'), ...second.typesOf('help')].map(({ helper }) => helper);
  assert.equal(new Set(helpers.slice(0, 7)).size, 7);
  Object.keys(HELPERS).forEach((kind) => assert.equal(helpers.filter((helper) => helper === kind).length, 2));
});

test('a helper brings the missed ball back to the hand', () => {
  const { match, typesOf } = startMatch();
  shoot(match, WEAK_HOLD);
  while (match.state.phase === 'flying') match.update(STEP);
  assert.equal(match.state.phase, 'returning');
  assert.equal(typesOf('help').length, 1);
  assert.equal(match.state.comeback.helper, null);
  run(match, 1);
  assert.ok(match.state.comeback.helper);
  assert.ok(match.state.ball);
  run(match, 1.1);
  assert.equal(match.state.phase, 'ready');
  assert.equal(match.state.ball, null);
  assert.equal(match.state.comeback, null);
});

test('a press closes the return and starts charging', () => {
  const { match } = startMatch();
  shoot(match, WEAK_HOLD);
  while (match.state.phase === 'flying') match.update(STEP);
  match.press();
  assert.equal(match.state.phase, 'charging');
  assert.equal(match.state.comeback, null);
  assert.equal(match.state.ball, null);
});

test('with reduced motion the helper stands still for a second and counts', () => {
  const { match, typesOf } = startMatch({ isCalm: true });
  shoot(match, WEAK_HOLD);
  while (match.state.phase === 'flying') match.update(STEP);
  assert.equal(typesOf('help').length, 1);
  assert.equal(match.state.ball, null);
  const place = match.state.comeback.helper;
  run(match, 0.9);
  assert.deepEqual(match.state.comeback.helper, place);
  run(match, 0.2);
  assert.equal(match.state.phase, 'ready');
});

test('there is no return in the two minutes', () => {
  const { match, typesOf } = startMatch({ mode: 'minutes' });
  playShot(match, WEAK_HOLD);
  assert.equal(typesOf('miss').length, 1);
  assert.equal(typesOf('help').length, 0);
  assert.equal(match.state.ball, null);
});

test('ten balls end after the last return', () => {
  const { match, typesOf } = startMatch({ mode: 'balls' });
  Array.from({ length: 9 }).forEach(() => playShot(match, WEAK_HOLD));
  shoot(match, WEAK_HOLD);
  while (match.state.phase === 'flying') match.update(STEP);
  assert.equal(match.result(), null);
  runUntilSettled(match);
  run(match, STEP);
  assert.equal(typesOf('miss').length, 10);
  assert.equal(typesOf('help').length, 10);
  assert.equal(match.counter().label, '0 canestri, palloni rimasti 0');
  assert.deepEqual(match.result(), { score: 0, title: '0 su 10' });
});

test('five baskets win the stage once the net is still', () => {
  const { match } = startMatch();
  Array.from({ length: 4 }).forEach(() => playShot(match, PERFECT_HOLD));
  shoot(match, PERFECT_HOLD);
  while (match.state.phase === 'flying') match.update(STEP);
  assert.ok(match.state.netSwing > 0);
  assert.equal(match.result(), null);
  run(match, 1);
  assert.equal(match.state.netSwing, 0);
  assert.deepEqual(match.result(), { isStage: true, isLastStage: false, nextName: 'Su e giù' });
});

test('the arrows move the hand within its reach', () => {
  const { match } = startMatch();
  match.steer('right', true);
  match.steer('up', true);
  run(match, 0.5);
  assert.ok(Math.abs(match.state.hand.x - 0.35) < 1e-9);
  assert.ok(Math.abs(match.state.hand.y - 1.45) < 1e-9);
  run(match, 2);
  assert.deepEqual(match.state.hand, { x: 0.52, y: 1.9, z: 0 });
  match.steer('right', false);
  match.steer('up', false);
  match.steer('left', false);
  run(match, 1);
  assert.deepEqual(match.state.hand, { x: 0.52, y: 1.9, z: 0 });
});

test('the ball sits 46 units above a finger and right under the mouse', () => {
  const view = { width: 780, height: 1220, isWide: false };
  const mouse = toField({ x: 390, y: 800, isTouch: false }, view);
  const finger = toField({ x: 390, y: 800 + 46 * 2, isTouch: true }, view);
  assert.equal(mouse.x, 0);
  assert.ok(Math.abs(mouse.y - finger.y) < 1e-9);
});

test('a frame change during the charge does not change the shot', () => {
  const target = { x: 0.3, y: 1.4 };
  const aimAt = (match, view) => {
    const { scale, project } = courtView(view);
    const spot = project(target.x, target.y, 0);
    const { x, y } = toField({ x: spot.x, y: spot.y + 46 * scale, isTouch: true }, view);
    match.aim(x, y);
  };
  const play = (laterView) => {
    const { match, events } = startMatch({ stage: 4 });
    aimAt(match, PHONE);
    match.press();
    run(match, PERFECT_HOLD / 2);
    aimAt(match, laterView);
    run(match, PERFECT_HOLD / 2);
    match.release();
    runUntilSettled(match);
    return { events, message: match.message(), label: match.counter().label };
  };
  assert.deepEqual(play(CONSOLE), play(PHONE));
});

test('in a wide box the highest board stays under the clouds and the force ring inside', () => {
  [{ width: 1050, height: 592 }, { width: 598, height: 310 }, { width: 844, height: 326 }].forEach((box) => {
    const { scale, project } = courtView({ ...box, isWide: true });
    const board = project(0.8, 2.7 + BOARD.above, BOARD_Z);
    const hand = project(START.x, START.y, START.z);
    const cloudBottom = (141 / 530) * 0.75 * box.height;
    assert.equal(board.y - 2 * scale > cloudBottom, true);
    assert.equal(hand.y + BALL * hand.size + 22 * scale < box.height, true);
  });
});

function playPage({ save = createSave(), mode, stage, difficulty = mode === 'stages' ? undefined : 'easy', isCalm = false }) {
  const page = { save, sent: [], endings: [] };
  const emit = (event) => {
    const counted = applyEvent(page.save, 'basket', event);
    page.save = counted.state;
    if (event.type === 'end' || event.type === 'stageWon') page.sent.push(event);
    return counted;
  };
  const settings = { mode, stage, difficulty, isCalm, random: () => 0.5, emit };
  const match = createMatch(settings);
  const closing = createClosing({ match, settings, onEnd: (result, previousRecord) => page.endings.push({ result, previousRecord }) });
  const update = (dt) => {
    match.update(dt);
    closing.check();
  };
  return Object.assign(page, { match: { ...match, update } });
}

const isUndecided = ({ state }) => state.phase === 'flying' && !state.ball.scored;

function shootUntilDecided(match, hold) {
  match.press();
  run(match, hold);
  match.aim(match.state.hoop.x / 2.3125, 1);
  match.release();
  while (isUndecided(match)) match.update(STEP);
}

test('a level is saved with its fifth basket, before the panel, and only once', () => {
  const page = playPage({ mode: 'stages', stage: 0 });
  Array.from({ length: 4 }).forEach(() => playShot(page.match, PERFECT_HOLD));
  assert.deepEqual(page.sent, []);
  shootUntilDecided(page.match, PERFECT_HOLD);
  assert.equal(page.match.counter().label, 'Livello 1, 5 canestri su 5');
  assert.deepEqual(page.sent, [{ type: 'stageWon', stage: 0 }]);
  assert.equal(page.save.sports.basket.stage, 1);
  assert.deepEqual(page.endings, []);

  const resumed = playPage({ save: page.save, mode: 'stages', stage: page.save.sports.basket.stage });
  run(resumed.match, 2);
  assert.deepEqual(resumed.sent, []);
  assert.equal(resumed.save.sports.basket.stage, 1);
  assert.equal(resumed.match.counter().label, 'Livello 2, 0 canestri su 5');

  run(page.match, 3);
  assert.equal(page.sent.length, 1);
  assert.deepEqual(page.endings, [{ result: { isStage: true, isLastStage: false, nextName: 'Su e giù' }, previousRecord: undefined }]);
});

for (const isCalm of [false, true]) {
  for (const [last, hold, score] of [['scored', PERFECT_HOLD, 2], ['missed', WEAK_HOLD, 1]]) {
    test(`ten balls are saved at the last ball ${last}${isCalm ? ' with reduced motion' : ''}, and the panel still knows the old record`, () => {
      const page = playPage({ mode: 'balls', isCalm });
      playShot(page.match, PERFECT_HOLD);
      Array.from({ length: 8 }).forEach(() => playShot(page.match, WEAK_HOLD));
      shootUntilDecided(page.match, hold);
      assert.deepEqual(page.sent, [{ type: 'end', mode: 'balls', difficulty: 'easy', score }]);
      assert.equal(page.save.sports.basket.records['balls-easy'], score);
      assert.deepEqual(page.endings, []);
      page.match.press();
      run(page.match, 3);
      assert.equal(page.sent.length, 1);
      assert.equal(page.endings.length, 1);
      const [{ result, previousRecord }] = page.endings;
      assert.deepEqual(result, { score, title: `${score} su 10` });
      const ending = describeEnding({ result, best: previousRecord, texts: basketTexts, mode: 'balls', difficultyName: 'Facile' });
      assert.equal(ending.detail, 'Facile. Ecco il tuo primo record!');
    });
  }
}

test('a ball in the air when time is up is waited for, then the record is saved at once', () => {
  const page = playPage({ mode: 'minutes' });
  page.match.press();
  page.match.cancel();
  run(page.match, 120 - 0.3 - PERFECT_HOLD);
  page.match.press();
  run(page.match, PERFECT_HOLD);
  page.match.aim(page.match.state.hoop.x / 2.3125, 1);
  page.match.release();
  run(page.match, 0.4);
  assert.equal(page.match.counter().label, '0 canestri, tempo 0:00');
  assert.deepEqual(page.sent, []);
  while (isUndecided(page.match)) page.match.update(STEP);
  assert.deepEqual(page.sent, [{ type: 'end', mode: 'minutes', difficulty: 'easy', score: 1 }]);
  assert.equal(page.save.sports.basket.records['minutes-easy'], 1);
  assert.deepEqual(page.endings, []);
  run(page.match, 3);
  assert.equal(page.sent.length, 1);
  assert.deepEqual(page.endings, [{ result: { score: 1, title: '1 canestro' }, previousRecord: undefined }]);
});

test('a charge in progress when time is up ends the match at once', () => {
  const page = playPage({ mode: 'minutes' });
  page.match.press();
  run(page.match, 119.9);
  assert.equal(page.match.state.phase, 'charging');
  assert.deepEqual(page.sent, []);
  run(page.match, 0.2);
  page.match.release();
  run(page.match, 1);
  assert.deepEqual(page.sent, [{ type: 'end', mode: 'minutes', difficulty: 'easy', score: 0 }]);
  assert.equal(page.endings.length, 1);
});
