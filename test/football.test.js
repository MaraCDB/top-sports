import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEvent } from '../site/progress.js';
import { CHARGE_SECONDS, STEP } from '../site/rules.js';
import { createSave } from '../site/save.js';
import { createClosing } from '../site/screens/match.js';
import { footballRules, footballTexts } from '../site/sports/football/rules.js';
import { GOAL, launch, step } from '../site/sports/football/physics.js';
import { createMatch, pitchView, toField } from '../site/sports/football/match.js';

const PHONE = { width: 404, height: 824, isWide: false };
const CONSOLE = { width: 1050, height: 656, isWide: true };
const FAR_KEEPER = -1.75;
const HAND_TO_GOAL = 15 / 8.2;
const SHOTS = {
  goal: { force: 0.5, handX: 1 },
  saved: { force: 0.5, handX: 0 },
  post: { force: 0.5, handX: 1.45 },
  bar: { force: 0.9, handX: 1 },
  wide: { force: 1, handX: 1.45 },
  high: { force: 1, handX: 0.5 },
  weak: { force: 0, handX: 1 },
};
const PHRASES = {
  goal: 'Gol!',
  saved: "Parato! Tira dove il portiere non c'è",
  post: 'Palo! Per un soffio',
  bar: 'Traversa! Per un soffio',
  wide: 'Fuori: resta tra i due pali',
  high: 'Alta! Serve meno forza',
  weak: 'Troppo piano: serve più forza',
};

function startMatch({ mode = 'stages', stage = 0, difficulty = mode === 'stages' ? undefined : 'easy', isCalm = false } = {}) {
  const events = [];
  const match = createMatch({ mode, stage, difficulty, random: () => 0.5, isCalm, hasTreat: false, emit: (event) => events.push(event) });
  return { match, events, results: () => events.filter(({ type }) => type !== 'kick') };
}

function run(match, seconds) {
  for (let count = Math.round(seconds / STEP); count > 0; count -= 1) match.update(STEP);
}

function shoot(match, { force, handX }) {
  match.aim(handX);
  match.press();
  run(match, (force === 0 ? 2 : force) * CHARGE_SECONDS);
  match.release();
}

const awayFromKeeper = ({ state }) => (state.keeper.x > 0 ? -1.1 : 1.1);
const isUndecided = ({ state }) => state.phase === 'flying' && !state.ball.result;

function runUntilDecided(match) {
  while (isUndecided(match)) match.update(STEP);
}

function playShot(match, shot) {
  shoot(match, shot);
  while (match.state.phase === 'flying') match.update(STEP);
}

function flyBall(ball, keeperX, keeperLift) {
  const decided = [];
  for (let count = 0; count < 4 / STEP; count += 1) {
    const outcome = step(ball, keeperX, STEP, keeperLift);
    if (outcome) decided.push({ outcome, time: ball.time });
  }
  return decided;
}

function watchOutcome(match) {
  let settled = null;
  return {
    ...match,
    update(dt) {
      match.update(dt);
      const outcome = match.outcome();
      if (settled) assert.deepEqual(outcome, settled);
      if (match.result()) assert.deepEqual(match.result(), outcome);
      settled = outcome;
    },
  };
}

test('football keeps the approved stages, difficulties and modes', () => {
  assert.deepEqual(
    footballTexts.stages.map(({ range, trick, pace, reflex, leap }) => [range, trick, pace, reflex, leap]),
    [[0, 0, 0.8, 0, 0], [0.5, 0, 0.8, 0, 0], [1, 0, 0.8, 0.5, 0], [1, 0, 1.25, 0.9, 0.25], [1, 1, 1.25, 1.2, 0.45], [1, 1, 1.7, 1.4, 0.5]],
  );
  assert.deepEqual(footballTexts.difficulties.map(({ id, steps }) => [id, steps]), [['easy', [0, 1, 1, 2, 2]], ['medium', [2, 2, 3, 3, 4]], ['hard', [3, 4, 4, 5, 5]]]);
  assert.deepEqual(footballTexts.modes.map(({ mode }) => mode), ['stages', 'balls', 'minutes']);
  assert.equal(footballRules.isLastStage({ stage: 5 }), true);
});

for (const [outcome, { force, handX }] of Object.entries(SHOTS)) {
  test(`the physics decides "${outcome}" once`, () => {
    const keeperX = outcome === 'saved' ? 0 : FAR_KEEPER;
    const decided = flyBall(launch(force, handX, handX * HAND_TO_GOAL), keeperX);
    assert.deepEqual(decided.map((entry) => entry.outcome), [outcome]);
  });

  test(`a shot ending in "${outcome}" gives one result and its phrase`, () => {
    const { match, events } = startMatch();
    playShot(match, SHOTS[outcome]);
    run(match, 1);
    const results = { goal: { type: 'goal', made: 1 }, saved: { type: 'saved' } };
    assert.deepEqual(events, [{ type: 'kick' }, results[outcome] ?? { type: 'offTarget', outcome }]);
    assert.equal(match.message(), PHRASES[outcome]);
    assert.equal(match.counter().label, `Livello 1, ${outcome === 'goal' ? 1 : 0} gol su 5`);
  });
}

test('a shot is too weak after 2,2 seconds of flight, not before', () => {
  const [{ time }] = flyBall(launch(0, 0, 0), FAR_KEEPER);
  assert.ok(time > 2.2 && time < 2.2 + 2 * STEP);
});

test('a shot aimed just off a post goes in, one aimed at the post does not', () => {
  assert.equal(flyBall(launch(0.5, 1.2, 2.3), FAR_KEEPER)[0].outcome, 'goal');
  assert.equal(flyBall(launch(0.5, 1.2, 2.45), FAR_KEEPER)[0].outcome, 'post');
});

test('a keeper in the air stops a ball that would pass over him', () => {
  const highShot = () => launch(0.8, 0, 0);
  assert.equal(flyBall(highShot(), 0, 0)[0].outcome, 'goal');
  assert.equal(flyBall(highShot(), 0, 0.5)[0].outcome, 'saved');
});

test('the ball of a goal stays in the net', () => {
  const ball = launch(0.7, 1, 1.8);
  flyBall(ball, FAR_KEEPER);
  assert.equal(ball.result, 'goal');
  assert.ok(ball.z > GOAL.z && ball.z < GOAL.z + GOAL.depth);
});

test('from the second level on the keeper never stands still', () => {
  [1, 2, 3, 4, 5].forEach((stage) => {
    const { match } = startMatch({ stage });
    let previous = match.state.keeper.x;
    for (let count = 0; count < 40 / STEP; count += 1) {
      if (count === 20 / STEP) match.press();
      match.update(STEP);
      assert.notEqual(match.state.keeper.x, previous);
      previous = match.state.keeper.x;
    }
  });
});

test('the keeper never jumps to another place when the match gets harder', () => {
  ['easy', 'medium', 'hard'].forEach((difficulty) => {
    const { match } = startMatch({ mode: 'minutes', difficulty });
    match.press();
    let previous = match.state.keeper.x;
    for (let count = 0; count < 119 / STEP; count += 1) {
      match.update(STEP);
      assert.ok(Math.abs(match.state.keeper.x - previous) < 5.5 * STEP);
      previous = match.state.keeper.x;
    }
    assert.equal(match.state.phase, 'charging');
  });
});

test('a skilled keeper slides towards the ball and leaps for a high one', () => {
  const { match } = startMatch({ stage: 5 });
  shoot(match, SHOTS.high);
  const { keeper: before } = match.state;
  let highest = 0;
  while (isUndecided(match)) {
    match.update(STEP);
    highest = Math.max(highest, match.state.keeper.lift);
  }
  assert.equal(before.lift, 0);
  assert.ok(highest > 0.2 && highest <= 0.5);

  const sleepy = startMatch().match;
  shoot(sleepy, SHOTS.goal);
  runUntilDecided(sleepy);
  assert.deepEqual([sleepy.state.keeper.x, sleepy.state.keeper.lift], [0, 0]);
});

test('the keeper goes back to his walk after a dive', () => {
  const { match } = startMatch({ stage: 5 });
  const { match: idle } = startMatch({ stage: 5 });
  shoot(match, SHOTS.post);
  while (match.state.phase === 'flying') match.update(STEP);
  while (idle.state.keeper.turn < match.state.keeper.turn) idle.update(STEP);
  const distance = () => Math.abs(match.state.keeper.x - idle.state.keeper.x);
  assert.ok(distance() > 0.3);
  run(match, 2);
  run(idle, 2);
  assert.ok(distance() < 0.01);
});

test('a dive takes the keeper no further than 2,05 metres from the middle', () => {
  [-1.45, 1.45].forEach((handX) => {
    const { match } = startMatch({ mode: 'balls', difficulty: 'hard' });
    let furthest = 0;
    for (let count = 0; count < 9; count += 1) {
      shoot(match, { force: 0.5, handX });
      while (match.state.phase === 'flying') {
        match.update(STEP);
        furthest = Math.max(furthest, Math.abs(match.state.keeper.x));
      }
    }
    assert.ok(Math.abs(furthest - 2.05) < 1e-9);
  });
});

test('from the fifth level on the keeper feints: he turns back more often at the same pace', () => {
  const countTurns = (stage) => {
    const { match } = startMatch({ stage });
    let turns = 0;
    let heading = 0;
    for (let count = 0; count < 40 / STEP; count += 1) {
      const { x } = match.state.keeper;
      match.update(STEP);
      const next = Math.sign(match.state.keeper.x - x);
      if (next === -heading) turns += 1;
      heading = next;
    }
    return turns;
  };
  assert.ok(countTurns(4) > 1.5 * countTurns(3));
});

test('in the challenges the keeper gets better little by little', () => {
  const { match } = startMatch({ mode: 'minutes' });
  match.press();
  assert.equal(match.state.keeper.range, 0);
  for (let count = 0; count < 119 / STEP; count += 1) {
    const { range } = match.state.keeper;
    match.update(STEP);
    assert.ok(Math.abs(match.state.keeper.range - range) < STEP);
  }
  assert.ok(match.state.keeper.range > 0.99);
});

test('the ball spins as it flies', () => {
  const { match } = startMatch();
  shoot(match, SHOTS.goal);
  let previous = match.state.ball.turn;
  while (isUndecided(match)) {
    match.update(STEP);
    assert.ok(match.state.ball.turn > previous);
    previous = match.state.ball.turn;
  }
});

test('a goal swings the net until it is still again, a miss does not', () => {
  const { match } = startMatch();
  shoot(match, SHOTS.saved);
  runUntilDecided(match);
  assert.equal(match.state.netSwing, 0);
  run(match, 1);
  shoot(match, SHOTS.goal);
  runUntilDecided(match);
  assert.equal(match.state.netSwing, 1);
  run(match, 0.3);
  assert.ok(match.state.netSwing > 0 && match.state.netSwing < 1);
  run(match, 0.4);
  assert.equal(match.state.netSwing, 0);
});

test('a press shorter than 0,12 seconds is not a shot', () => {
  const { match, events } = startMatch();
  assert.equal(match.message(), footballTexts.stages[0].hint);
  match.press();
  run(match, 0.11);
  match.release();
  assert.equal(match.state.phase, 'ready');
  assert.equal(match.message(), 'Tieni premuto più a lungo, poi rilascia');
  match.press();
  assert.equal(match.message(), '');
  run(match, 0.13);
  match.release();
  assert.equal(match.state.phase, 'flying');
  assert.deepEqual(events, [{ type: 'kick' }]);
});

test('cancel drops a charge and is harmless otherwise', () => {
  const { match, events } = startMatch();
  match.cancel();
  match.press();
  run(match, 0.5);
  assert.ok(match.state.force > 0);
  match.cancel();
  match.release();
  assert.equal(match.state.phase, 'ready');
  assert.equal(match.state.force, 0);
  assert.deepEqual(events, []);
});

for (const [mode, pause] of [['stages', 0.75], ['balls', 0.75], ['minutes', 0.4]]) {
  test(`in "${mode}" a press during the flight or the pause of ${pause} seconds does nothing`, () => {
    const { match, events } = startMatch({ mode });
    shoot(match, SHOTS.saved);
    match.press();
    runUntilDecided(match);
    assert.equal(match.state.phase, 'flying');
    run(match, pause - 0.05);
    match.press();
    assert.equal(match.state.phase, 'flying');
    run(match, 0.1);
    assert.equal(match.state.phase, 'ready');
    assert.equal(match.state.ball, null);
    match.release();
    assert.equal(match.state.phase, 'ready');
    assert.equal(events.length, 2);
    match.press();
    assert.equal(match.state.phase, 'charging');
  });
}

test('the arrows move the ball sideways only, within the reach of the finger', () => {
  const { match } = startMatch();
  match.steer('right', true);
  match.steer('up', true);
  run(match, 0.5);
  assert.ok(Math.abs(match.state.hand.x - 0.9) < 1e-9);
  run(match, 2);
  assert.equal(match.state.hand.x, 1.45);
  assert.equal(match.state.hand.y, 0.28);
  match.steer('right', false);
  match.steer('left', true);
  run(match, 5);
  assert.equal(match.state.hand.x, -1.45);
});

test('a finger and the mouse place the ball right under them', () => {
  [PHONE, CONSOLE].forEach((view) => {
    const spot = pitchView(view).project(0.7, 0.28, 0);
    [true, false].forEach((isTouch) => {
      const { x, y } = toField({ x: spot.x, y: spot.y, isTouch }, view);
      assert.ok(Math.abs(x - 0.7) < 1e-9 && Math.abs(y - 0.28) < 1e-9);
    });
  });
});

test('a frame change during the charge does not change the shot', () => {
  const aimAt = (match, view) => {
    const spot = pitchView(view).project(0.9, 0.28, 0);
    const { x, y } = toField({ x: spot.x, y: spot.y, isTouch: true }, view);
    match.aim(x, y);
  };
  const play = (laterView) => {
    const { match, events } = startMatch({ stage: 4 });
    aimAt(match, PHONE);
    match.press();
    run(match, 0.3);
    aimAt(match, laterView);
    run(match, 0.3);
    match.release();
    while (match.state.phase === 'flying') match.update(STEP);
    return { events, message: match.message(), label: match.counter().label };
  };
  assert.deepEqual(play(CONSOLE), play(PHONE));
});

test('reduced motion changes no rule', () => {
  const play = (isCalm) => {
    const { match, events } = startMatch({ mode: 'balls', difficulty: 'hard', isCalm });
    Object.values(SHOTS).forEach((shot) => playShot(match, shot));
    return { events, state: match.state };
  };
  assert.deepEqual(play(true), play(false));
});

test('the fifth goal decides the level at once, the result waits for the animations', () => {
  const { match: plain, results } = startMatch({ stage: 0 });
  const match = watchOutcome(plain);
  Array.from({ length: 4 }).forEach(() => playShot(match, SHOTS.goal));
  assert.equal(match.outcome(), null);
  shoot(match, SHOTS.goal);
  assert.equal(match.outcome(), null);
  runUntilDecided(match);
  const won = { isStage: true, isLastStage: false, nextName: 'Due passi' };
  assert.deepEqual(match.outcome(), won);
  assert.equal(match.result(), null);
  match.press();
  run(match, 0.7);
  assert.equal(match.result(), null);
  run(match, 0.1);
  match.press();
  match.release();
  assert.deepEqual(match.result(), won);
  assert.equal(match.state.netSwing, 0);
  assert.equal(results().length, 5);
});

test('the last level has no next one', () => {
  const { match } = startMatch({ stage: 5 });
  for (let count = 0; count < 200 && !match.outcome(); count += 1) {
    match.aim(awayFromKeeper(match));
    match.press();
    run(match, 0.72 * CHARGE_SECONDS);
    match.release();
    while (match.state.phase === 'flying') match.update(STEP);
  }
  assert.deepEqual(match.outcome(), { isStage: true, isLastStage: true, nextName: undefined });
});

for (const [last, score] of [['goal', 2], ['saved', 1], ['weak', 1]]) {
  test(`the last of ten shots ending in "${last}" decides the match at once`, () => {
    const { match: plain, results } = startMatch({ mode: 'balls' });
    const match = watchOutcome(plain);
    playShot(match, { force: 0.72, handX: 1.1 });
    Array.from({ length: 8 }).forEach(() => playShot(match, SHOTS.weak));
    assert.equal(match.outcome(), null);
    assert.equal(match.counter().label, '1 gol, tiri rimasti 1');
    const placedAt = { goal: () => awayFromKeeper(match), saved: () => match.state.keeper.x / HAND_TO_GOAL, weak: () => 1 }[last];
    match.press();
    run(match, last === 'weak' ? 2 * CHARGE_SECONDS : 0.5 * CHARGE_SECONDS);
    match.aim(placedAt());
    match.release();
    runUntilDecided(match);
    assert.equal(results().at(-1).outcome ?? results().at(-1).type, last);
    assert.deepEqual(match.outcome(), { score, title: `${score} su 10` });
    assert.equal(match.result(), null);
    run(match, 1);
    match.press();
    assert.deepEqual(match.result(), { score, title: `${score} su 10` });
    assert.equal(results().length, 10);
  });
}

test('the clock starts at the first press', () => {
  const { match } = startMatch({ mode: 'minutes' });
  run(match, 5);
  assert.equal(match.counter().label, '0 gol, tempo 2:00');
  match.press();
  run(match, 5.5);
  assert.equal(match.counter().label, '0 gol, tempo 1:55');
});

test('a ball in the air when time is up still counts', () => {
  const { match: plain, results } = startMatch({ mode: 'minutes' });
  const match = watchOutcome(plain);
  match.press();
  match.cancel();
  run(match, 120 - 0.2 - 0.5 * CHARGE_SECONDS);
  match.press();
  run(match, 0.5 * CHARGE_SECONDS);
  match.aim(awayFromKeeper(match));
  match.release();
  run(match, 0.3);
  assert.equal(match.counter().label, '0 gol, tempo 0:00');
  assert.equal(match.outcome(), null);
  runUntilDecided(match);
  assert.deepEqual(results(), [{ type: 'goal', made: 1 }]);
  assert.deepEqual(match.outcome(), { score: 1, title: '1 gol' });
  assert.equal(match.result(), null);
  run(match, 1);
  assert.deepEqual(match.result(), { score: 1, title: '1 gol' });
});

test('the result waits for the keeper to land', () => {
  const { match } = startMatch({ mode: 'minutes', difficulty: 'hard' });
  match.press();
  match.cancel();
  run(match, 120 - 0.2 - CHARGE_SECONDS);
  shoot(match, SHOTS.high);
  while (match.state.ball) match.update(STEP);
  assert.deepEqual(match.outcome(), { score: 0, title: '0 gol' });
  assert.ok(match.state.keeper.lift > 0);
  while (!match.result()) match.update(STEP);
  assert.equal(match.state.keeper.lift, 0);
});

test('a charge in progress when time is up is dropped', () => {
  const { match: plain, events } = startMatch({ mode: 'minutes' });
  const match = watchOutcome(plain);
  match.press();
  run(match, 119.9);
  assert.equal(match.state.phase, 'charging');
  assert.equal(match.outcome(), null);
  run(match, 0.2);
  match.release();
  match.press();
  match.cancel();
  assert.equal(match.state.phase, 'over');
  assert.equal(match.state.force, 0);
  assert.deepEqual(events, []);
  assert.deepEqual(match.result(), { score: 0, title: '0 gol' });
});

test('the page saves a level won at its fifth goal, once, and counts every shot for the album', () => {
  let save = createSave();
  const sent = [];
  const endings = [];
  const emit = (event) => {
    const counted = applyEvent(save, 'football', event);
    save = counted.state;
    if (event.type === 'stageWon') sent.push(event);
    return counted;
  };
  const settings = { mode: 'stages', stage: 0, isCalm: false, random: () => 0.5, emit };
  const plain = createMatch(settings);
  const closing = createClosing({ match: plain, settings, onEnd: (result) => endings.push(result) });
  const match = {
    ...plain,
    update(dt) {
      plain.update(dt);
      closing.check();
    },
  };
  playShot(match, SHOTS.saved);
  playShot(match, SHOTS.post);
  Array.from({ length: 4 }).forEach(() => playShot(match, SHOTS.goal));
  assert.deepEqual(sent, []);
  shoot(match, SHOTS.goal);
  runUntilDecided(match);
  assert.deepEqual(sent, [{ type: 'stageWon', stage: 0 }]);
  assert.deepEqual(endings, []);
  run(match, 2);
  assert.equal(sent.length, 1);
  assert.equal(endings.length, 1);
  const { stage, totals } = save.sports.football;
  assert.equal(stage, 1);
  assert.deepEqual([totals.made, totals.saved, totals.off, totals.bestStreak], [5, 1, 1, 5]);
});
