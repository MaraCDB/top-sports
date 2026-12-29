import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEvent } from '../site/progress.js';
import { SECONDS, STEP, describeEnding } from '../site/rules.js';
import { createSave } from '../site/save.js';
import { createClosing, createLoop } from '../site/screens/match.js';
import { hurdlesRules, hurdlesTexts } from '../site/sports/hurdles/rules.js';
import { create, isFirst, press, release, slipOf, step } from '../site/sports/hurdles/physics.js';
import { createMatch, toField } from '../site/sports/hurdles/match.js';
import { parkView } from '../site/sports/park.js';

const SPEEDS = [210, 225, 240, 260, 290, 320];
const DIFFICULTY_IDS = ['easy', 'medium', 'hard'];
const KINDS = ['cone', 'hurdle', 'puddle', 'tyres', 'banana'];
const LEADS = { tyres: 0.3, puddle: 0.05, banana: 0.05 };
const USUAL_LEAD = 0.2;

const middle = () => 0.5;

function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 2 ** 32;
  };
}

const lateLead = ({ kind }) => ({ tyres: 0.24, puddle: 0.01, banana: 0.01 })[kind] ?? 0.17;
const jumpEverything = () => true;
const jumpNothing = () => false;

function steer(race, isJumped, { jump = press, land = release, lead = ({ kind }) => LEADS[kind] ?? USUAL_LEAD } = {}) {
  if (race.y > 0) return;
  land(race);
  const ahead = race.obstacles[race.next];
  if (!ahead || !isJumped(ahead, race.next)) return;
  const secondsAway = (ahead.x - race.x) / (race.speed * (1 + race.boost));
  if (secondsAway > 0 && secondsAway <= lead(ahead)) jump(race);
}

function runCourse(settings, isJumped, { random = middle, watch = () => {}, lead } = {}) {
  const { sections, options } = hurdlesRules.courseOf(settings);
  const race = create(sections, options, random);
  while (!race.done) {
    steer(race, isJumped, { lead });
    step(race, STEP);
    watch(race);
  }
  return race;
}

function startMatch({ mode = 'stages', stage = 0, difficulty = mode === 'stages' ? undefined : 'easy', random = middle } = {}) {
  const events = [];
  const match = createMatch({ mode, stage, difficulty, random, isCalm: false, hasTreat: false, emit: (event) => events.push(event) });
  return { match, events, typed: (wanted) => events.filter(({ type }) => type === wanted) };
}

function run(match, seconds) {
  for (let count = Math.round(seconds / STEP); count > 0; count -= 1) match.update(STEP);
}

function playUntilDecided(match, isJumped, lead) {
  if (match.state.phase === 'ready') match.press();
  const buttons = { jump: match.press, land: match.release, lead };
  while (!match.outcome()) {
    steer(match.state.race, isJumped, buttons);
    match.update(STEP);
  }
}

test('hurdles keeps the approved stages, difficulties and modes', () => {
  assert.deepEqual(hurdlesTexts.stages.map(({ speed }) => speed), SPEEDS);
  assert.deepEqual(hurdlesTexts.stages.map(({ count }) => count), [6, 8, 10, 12, 14, 16]);
  assert.deepEqual(hurdlesTexts.stages[0].kinds, ['cone', 'hurdle', 'banana']);
  assert.deepEqual(
    hurdlesTexts.difficulties.map(({ id, raceSpeed, rival, steps }) => [id, raceSpeed, rival.who, rival.seconds, steps]),
    [['easy', 220, 'turtle', 40.5, [0, 1, 2, 3]], ['medium', 265, 'cat', 31.5, [2, 3, 4]], ['hard', 320, 'rabbit', 25, [4, 5]]],
  );
  assert.deepEqual(hurdlesTexts.modes.map(({ mode }) => mode), ['stages', 'race', 'minutes']);
});

test('the course has the obstacles of its mode, and the race always the same length', () => {
  const courseOf = (settings, seed) => {
    const { sections, options } = hurdlesRules.courseOf(settings);
    return create(sections, options, seeded(seed));
  };
  hurdlesTexts.stages.forEach(({ count }, stage) => assert.equal(courseOf({ mode: 'stages', stage }, 1).obstacles.length, count));
  const lengths = [1, 2, 3, 4, 5].map((seed) => courseOf({ mode: 'race', difficulty: 'hard' }, seed)).map(({ obstacles, finish }) => {
    assert.equal(obstacles.length, 15);
    return Math.round(finish);
  });
  assert.equal(new Set(lengths).size, 1);
  assert.equal(courseOf({ mode: 'minutes', difficulty: 'medium' }, 1).obstacles.length, 140);
  assert.equal(courseOf({ mode: 'minutes', difficulty: 'medium' }, 1).finish, Infinity);
});

function crosses(kind, speed, { isLong, lead }) {
  const race = create([{ speed, kinds: [kind], count: 1 }], {}, middle);
  const [obstacle] = race.obstacles;
  while (obstacle.x - race.x > lead * speed) step(race, STEP);
  press(race);
  if (!isLong) release(race);
  while (race.next === 0) step(race, STEP);
  return race.cleared === 1;
}

const canCross = (kind, speed, isLong) => Array.from({ length: 30 }, (_, index) => index / 50).some((lead) => crosses(kind, speed, { isLong, lead }));

test('a short jump clears a cone and a hurdle but never the tyres, a long one does', () => {
  for (const speed of SPEEDS) {
    assert.equal(canCross('cone', speed, false), true, `cone at ${speed}`);
    assert.equal(canCross('hurdle', speed, false), true, `hurdle at ${speed}`);
    assert.equal(canCross('tyres', speed, false), false, `short over tyres at ${speed}`);
    assert.equal(canCross('tyres', speed, true), true, `long over tyres at ${speed}`);
  }
});

test('every obstacle of every course can be jumped', () => {
  const courses = [
    ...SPEEDS.map((_, stage) => ({ mode: 'stages', stage })),
    ...DIFFICULTY_IDS.map((difficulty) => ({ mode: 'race', difficulty })),
  ];
  for (const settings of courses) {
    for (const seed of [1, 2, 3]) {
      const race = runCourse(settings, jumpEverything, { random: seeded(seed) });
      assert.deepEqual([race.hits, race.cleared], [0, race.obstacles.length], JSON.stringify(settings));
    }
  }
});

test('a press just before landing jumps again, an earlier one is forgotten', () => {
  const jumpsAfter = (secondsBeforeLanding) => {
    const race = create([{ speed: 210, kinds: ['cone'], count: 1 }], {}, middle);
    press(race);
    release(race);
    while (race.vy > -380 + 1400 * secondsBeforeLanding) step(race, STEP);
    assert.ok(race.y > 0);
    assert.deepEqual(press(race), []);
    return Array.from({ length: 60 }, () => step(race, STEP)).flat().filter(({ type }) => type === 'jump').length;
  };
  assert.equal(jumpsAfter(0.08), 1);
  assert.equal(jumpsAfter(0.2), 0);
});

test('a slip always costs time', () => {
  const courses = [
    ...SPEEDS.map((_, stage) => ({ mode: 'stages', stage })),
    ...DIFFICULTY_IDS.map((difficulty) => ({ mode: 'race', difficulty })),
  ];
  let slips = 0;
  for (const settings of courses) {
    for (const seed of [1, 2, 3, 4]) {
      const clean = runCourse(settings, jumpEverything, { random: seeded(seed) });
      const banana = clean.obstacles.findIndex(({ kind }) => kind === 'banana');
      if (banana < 0) continue;
      const slipped = runCourse(settings, (_, index) => index !== banana, { random: seeded(seed) });
      assert.equal(slipped.hits, 1);
      assert.ok(slipped.time > clean.time + 0.3, `${JSON.stringify(settings)}: ${slipped.time} against ${clean.time}`);
      slips += 1;
    }
  }
  assert.ok(slips > 20);
});

test('a slip goes through its three parts and a press on the ground does nothing', () => {
  const race = create([{ speed: 210, kinds: ['banana'], count: 1 }], {}, middle);
  while (!slipOf(race)) step(race, STEP);
  const parts = new Set();
  while (slipOf(race)) {
    const { part, along } = slipOf(race);
    parts.add(part);
    assert.ok(along >= 0 && along < 1);
    if (part !== 'rise') assert.deepEqual(press(race), []);
    step(race, STEP);
  }
  assert.deepEqual([...parts], ['slide', 'sit', 'rise']);
  assert.ok(Math.abs(race.time - race.slippedAt - 1.5) < 2 * STEP);
});

test('after a banana there are 0,6 seconds more', () => {
  for (const speed of SPEEDS) {
    const gapAfter = (kind) => create([{ speed, kinds: [kind], count: 1 }], {}, middle).obstacles[0].gap;
    assert.ok(Math.abs(gapAfter('banana') - gapAfter('cone') - 0.6 * speed) < 1e-9);
  }
});

test('boosts add up and a stumble clears them, only in the race', () => {
  const boosts = [];
  const missed = 8;
  const race = runCourse({ mode: 'race', difficulty: 'easy' }, (_, index) => index !== missed, {
    lead: lateLead,
    watch: ({ boost, next }) => {
      boosts[next] = boost;
    },
  });
  assert.equal(race.hits, 1);
  for (let index = 1; index < missed; index += 1) {
    const gained = boosts[index + 1] - boosts[index];
    if (index + 1 < missed) assert.ok(gained > 0 && gained <= 0.035, `boost ${index}: ${gained}`);
  }
  assert.equal(boosts[missed], 0);
  assert.ok(boosts[missed + 2] > 0);
  assert.equal(runCourse({ mode: 'stages', stage: 5 }, jumpEverything, { lead: lateLead }).boost, 0);
});

test('animals and rolling things take turns across the track, and none comes back before all have passed', () => {
  const crossersOf = (settings, seed) => {
    const { sections, options } = hurdlesRules.courseOf(settings);
    return create(sections, options, seeded(seed)).obstacles.filter(({ who }) => who);
  };
  [1, 2, 3, 4, 5].forEach((seed) => {
    const crossers = crossersOf({ mode: 'minutes', difficulty: 'medium' }, seed);
    assert.equal(crossers.length, 32);
    crossers.slice(1).forEach(({ kind }, index) => assert.notEqual(kind, crossers[index].kind));
    ['animal', 'rolling'].forEach((kind) => {
      const names = crossers.filter((crosser) => crosser.kind === kind).map(({ who }) => who);
      [0, 5, 10].forEach((from) => assert.equal(new Set(names.slice(from, from + 5)).size, 5, names.join()));
    });
  });
  hurdlesTexts.difficulties.forEach(({ id, rival }) => {
    const animals = new Set();
    for (let seed = 1; seed <= 40; seed += 1) {
      const crossers = crossersOf({ mode: 'race', difficulty: id }, seed);
      assert.equal(crossers.length, 3);
      crossers.slice(1).forEach(({ kind }, index) => assert.notEqual(kind, crossers[index].kind));
      crossers.filter(({ kind }) => kind === 'animal').forEach(({ who }) => animals.add(who));
    }
    assert.deepEqual([...animals].sort(), ['cat', 'dog', 'hamster', 'rabbit', 'turtle'].filter((who) => who !== rival.who));
  });
});

test('a boost needs a jump in the last moments: 0,3 seconds early it is zero', () => {
  const jumpAt = (lead) => {
    const race = create([{ speed: 220, kinds: ['cone'], count: 1 }], { rival: { who: 'turtle', seconds: 30 } }, middle);
    const [cone] = race.obstacles;
    while (cone.x - race.x > lead * race.speed) step(race, STEP);
    press(race);
    while (race.next === 0) step(race, STEP);
    return race;
  };
  const latest = Array.from({ length: 60 }, (_, index) => index / 100).find((lead) => jumpAt(lead).cleared === 1);
  assert.ok(jumpAt(latest).boost > 0.03);
  assert.ok(jumpAt(latest + 0.1).boost > 0.01);
  const early = jumpAt(latest + 0.3);
  assert.deepEqual([early.cleared, early.boost, early.boosted], [1, 0, null]);
});

test('a hit clears the last boost told', () => {
  const told = [];
  runCourse({ mode: 'race', difficulty: 'easy' }, (_, index) => index === 0, {
    lead: lateLead,
    watch: ({ hits, boosted }) => (told[hits] ??= []).push(boosted),
  });
  assert.ok(told[0].at(-1).strength > 0);
  assert.ok(told[1].every((boosted) => boosted === null));
});

test('a stumble slows down to a quarter of the speed, which comes back in 0,9 seconds', () => {
  const race = create([{ speed: 210, kinds: ['cone'], count: 1 }], {}, middle);
  while (race.hits === 0) step(race, STEP);
  const shares = Array.from({ length: Math.round(1 / STEP) }, () => {
    const { x } = race;
    step(race, STEP);
    return (race.x - x) / (210 * STEP);
  });
  const shareAfter = (seconds) => shares[Math.round(seconds / STEP) - 1];
  [[STEP, 0.25], [0.45, 0.625], [0.8, 0.917], [0.95, 1]].forEach(([seconds, share]) =>
    assert.ok(Math.abs(shareAfter(seconds) - share) < 0.02, `${shareAfter(seconds)} after ${seconds}`),
  );
});

test('the pace changes little by little from a section to the next', () => {
  const race = create([210, 320].map((speed) => ({ speed, kinds: ['cone', 'hurdle'], count: 1 })), {}, middle);
  while (race.next === 0) step(race, STEP);
  step(race, STEP);
  assert.ok(race.speed > 210 && race.speed < 220, `${race.speed}`);
  for (let count = Math.round(1 / STEP); count > 0; count -= 1) step(race, STEP);
  assert.ok(race.speed > 300, `${race.speed}`);
});

test('the race opens with the name of its rival', () => {
  const messages = DIFFICULTY_IDS.map((difficulty) => startMatch({ mode: 'race', difficulty }).match.message());
  assert.deepEqual(messages.map((message) => message.split('!')[0]), ['Contro la tartaruga', 'Contro il gattino', 'Contro il coniglietto']);
});

test('the rival always stays between -58 and +215 units from the runner', () => {
  let least = Infinity;
  let most = -Infinity;
  const watch = ({ rival, x }) => {
    least = Math.min(least, rival.x - x);
    most = Math.max(most, rival.x - x);
  };
  for (const difficulty of DIFFICULTY_IDS) {
    for (let seed = 1; seed <= 60; seed += 1) {
      const choose = seeded(seed + 100);
      const luck = Array.from({ length: 15 }, () => choose() < 0.5);
      for (const isJumped of [jumpEverything, jumpNothing, (_, index) => luck[index]]) {
        runCourse({ mode: 'race', difficulty }, isJumped, { random: seeded(seed), watch });
      }
      runCourse({ mode: 'race', difficulty }, jumpEverything, { random: seeded(seed), watch, lead: lateLead });
    }
  }
  assert.ok(least >= -58 && most <= 215, `from ${least} to ${most}`);
  assert.ok(least < 0 && most > 100, `from ${least} to ${most}`);
});

test('running well wins the race, bumping into everything loses it', () => {
  for (const difficulty of DIFFICULTY_IDS) {
    assert.equal(isFirst(runCourse({ mode: 'race', difficulty }, jumpEverything)), true);
    assert.equal(isFirst(runCourse({ mode: 'race', difficulty }, jumpNothing)), false);
  }
});

test('the first touch starts the run without a jump, and the clock with it', () => {
  const { match, events } = startMatch({ mode: 'minutes' });
  run(match, 5);
  assert.equal(match.state.pose, 'ready');
  assert.equal(match.counter().label, '0 ostacoli, tempo 2:00');
  match.press();
  assert.equal(match.message(), 'Via!');
  run(match, 1);
  assert.equal(match.state.pose, 'run');
  assert.equal(match.counter().label, '0 ostacoli, tempo 1:59');
  assert.deepEqual(events, []);
  match.press();
  assert.deepEqual(events, [{ type: 'jump' }]);
  match.update(STEP);
  assert.equal(match.state.pose, 'up');
});

test('every obstacle left standing is a clear, every other one a hit with its own words', () => {
  const kinds = new Set();
  for (const seed of [1, 2, 3, 4]) {
    for (const isJumped of [jumpEverything, jumpNothing]) {
      const { match, events, typed } = startMatch({ stage: 5, random: seeded(seed) });
      match.press();
      while (!match.outcome()) {
        steer(match.state.race, isJumped, { jump: match.press, land: match.release });
        const hitsBefore = typed('hit').length;
        const messageBefore = match.message();
        match.update(STEP);
        if (typed('hit').length > hitsBefore) assert.ok(match.message() && match.message() !== messageBefore);
      }
      const { obstacles } = match.state.race;
      const animals = obstacles.filter(({ kind }) => kind === 'animal').map(({ who }) => who);
      assert.equal(typed('clear').length, isJumped === jumpEverything ? 16 : 0);
      assert.deepEqual(typed('hit'), isJumped === jumpEverything ? [] : obstacles.map(({ kind, who }) => ({ type: 'hit', kind, who })));
      assert.deepEqual(typed('meet').map(({ animal }) => animal), animals);
      assert.ok(animals.length >= 2);
      assert.ok(events.every(({ type }) => ['jump', 'clear', 'hit', 'meet'].includes(type)));
      obstacles.forEach(({ kind }) => kinds.add(kind));
    }
  }
  assert.deepEqual([...kinds].sort(), [...KINDS, 'animal', 'rolling'].sort());
});

test('the save counts every sticker of the run from the events of the match', () => {
  let save = createSave();
  for (let seed = 1; seed <= 6; seed += 1) {
    const { match, events } = startMatch({ stage: 5, random: seeded(seed) });
    playUntilDecided(match, (_, index) => index % 2 === seed % 2);
    events.forEach((event) => {
      save = applyEvent(save, 'hurdles', event).state;
    });
  }
  const { totals, animals } = save.sports.hurdles;
  Object.entries(totals).forEach(([name, total]) => assert.ok(total > 0, name));
  assert.deepEqual([...animals].sort(), ['cat', 'dog', 'hamster', 'rabbit', 'turtle']);
});

test('a level is decided at the finish line and ends after the cheer', () => {
  const { match } = startMatch({ stage: 1 });
  playUntilDecided(match, jumpEverything);
  const outcome = { isStage: true, isLastStage: false, nextName: 'Gomme alte' };
  assert.deepEqual(match.outcome(), outcome);
  assert.equal(match.message(), 'Traguardo!');
  assert.equal(match.counter().label, 'Livello 2, ostacolo 8 di 8');
  assert.equal(match.result(), null);
  run(match, 1);
  assert.equal(match.result(), null);
  run(match, 0.2);
  assert.deepEqual(match.result(), outcome);
  assert.equal(match.state.phase, 'over');

  const last = startMatch({ stage: 5 });
  playUntilDecided(last.match, jumpNothing);
  assert.deepEqual(last.match.outcome(), { isStage: true, isLastStage: true, nextName: undefined });
});

test('the two minutes stop at once, then the runner lands', () => {
  const { match, events } = startMatch({ mode: 'minutes', difficulty: 'hard', random: seeded(3) });
  playUntilDecided(match, jumpEverything, (ahead) => (match.state.race.time > SECONDS - 0.3 ? Infinity : LEADS[ahead.kind] ?? USUAL_LEAD));
  const { race } = match.state;
  const { x, cleared } = race;
  const outcome = match.outcome();
  const eventCount = events.length;
  assert.ok(race.y > 0);
  assert.equal(outcome.score, cleared);
  assert.equal(outcome.title, `${cleared} ostacoli!`);
  assert.equal(match.message(), 'Tempo scaduto!');
  match.press();
  while (!match.result()) {
    match.press();
    match.update(STEP);
    assert.deepEqual(match.outcome(), outcome);
  }
  assert.deepEqual(match.result(), outcome);
  assert.deepEqual([race.x, race.y, race.cleared, events.length], [x, 0, cleared, eventCount]);
  assert.ok(Math.abs(race.time - SECONDS) < 2 * STEP);
});

test('nobody is met beyond the last obstacle reached when the clock stops', () => {
  const { match, typed } = startMatch({ mode: 'minutes', difficulty: 'hard', random: seeded(5) });
  playUntilDecided(match, jumpNothing);
  const { obstacles } = match.state.race;
  assert.equal(typed('meet').length, obstacles.filter(({ kind, hitAt }) => kind === 'animal' && hitAt !== null).length);
  assert.deepEqual(match.outcome(), { score: 0, title: '0 ostacoli!', remark: `${match.state.race.hits} inciampi` });
});

test('the rival is met at the finish line, not in a race left halfway', () => {
  const { match, typed } = startMatch({ mode: 'race', difficulty: 'medium' });
  assert.equal(match.message(), "Contro il gattino! Salta all'ultimo momento: prendi lo scatto");
  const isRival = ({ animal }) => animal === 'cat';
  match.press();
  while (match.state.race.x < match.state.race.finish - 5) {
    steer(match.state.race, jumpEverything, { jump: match.press, land: match.release });
    match.update(STEP);
  }
  assert.equal(match.outcome(), null);
  assert.equal(typed('meet').filter(isRival).length, 0);
  playUntilDecided(match, jumpEverything);
  run(match, 2);
  assert.equal(typed('meet').filter(isRival).length, 1);
  const score = Math.round(match.state.race.time * 10) / 10;
  const time = score.toFixed(1).replace('.', ',');
  assert.deepEqual(match.result(), { score, title: `${time} secondi`, remark: 'senza inciampi. Primo posto: il gattino arriva dopo' });
  assert.equal(match.counter().label, `Tempo ${time}, ostacolo 15 di 15`);
});

test('the lowest time is the record of its difficulty, saved as soon as the race is decided', () => {
  let save = createSave();
  const endings = [];
  const race = (difficulty, isJumped) => {
    const { match } = startMatch({ mode: 'race', difficulty });
    const emit = (event) => {
      const applied = applyEvent(save, 'hurdles', event);
      save = applied.state;
      return applied;
    };
    const onEnd = (result, best) => endings.push(describeEnding({ result, best, texts: hurdlesTexts, mode: 'race', difficultyName: 'Medio' }));
    const closing = createClosing({ match, settings: { mode: 'race', difficulty, emit }, onEnd });
    playUntilDecided(match, isJumped);
    closing.check();
    const saved = save.sports.hurdles.records[`race-${difficulty}`];
    assert.equal(match.result(), null);
    run(match, 2);
    closing.check();
    return { score: match.result().score, saved };
  };
  const slow = race('medium', jumpNothing);
  const fast = race('medium', jumpEverything);
  const slowAgain = race('medium', jumpNothing);
  assert.equal(slow.saved, slow.score);
  assert.ok(fast.score < slow.score);
  assert.equal(fast.saved, fast.score);
  assert.equal(slowAgain.saved, fast.score);
  race('hard', jumpEverything);
  assert.deepEqual(Object.keys(save.sports.hurdles.records).sort(), ['race-hard', 'race-medium']);
  assert.deepEqual(endings.map(({ isRecord }) => isRecord), [true, true, false, true]);
  assert.match(endings[0].detail, /^Medio, 15 inciampi\. Secondo posto: vince il gattino\. /);
  assert.ok(endings[2].detail.endsWith(`Il tuo record è ${hurdlesTexts.showScore('race', fast.score)}`));
});

test('slow frames and a hidden page skip no obstacle', () => {
  const play = (secondsPerFrame) => {
    const { match, events } = startMatch({ stage: 5, random: seeded(2) });
    const loop = createLoop({ match, draw: () => {} });
    match.press();
    for (let now = 0; !match.outcome(); now += secondsPerFrame * 1000) loop.frame(now);
    return { events, outcome: match.outcome() };
  };
  const smooth = play(1 / 60);
  assert.equal(smooth.events.filter(({ type }) => type === 'hit').length, 16);
  assert.deepEqual(play(5), smooth);
});

test('the pointer and the arrows change nothing', () => {
  const play = (isMoving) => {
    const { match, events } = startMatch({ stage: 2, random: seeded(4) });
    match.press();
    while (!match.outcome()) {
      if (isMoving) {
        match.aim(300, 40);
        match.steer('left', true);
      }
      steer(match.state.race, jumpEverything, { jump: match.press, land: match.release });
      match.update(STEP);
    }
    return { events, race: match.state.race };
  };
  assert.deepEqual(play(true), play(false));
});

test('a cancelled press only shortens the jump', () => {
  const peakAfter = (end) => {
    const { match } = startMatch();
    match.press();
    run(match, 0.5);
    match.press();
    match[end]?.();
    let peak = 0;
    while (match.state.race.y > 0) {
      match.update(STEP);
      peak = Math.max(peak, match.state.race.y);
    }
    return peak;
  };
  assert.equal(peakAfter('cancel'), peakAfter('release'));
  assert.ok(peakAfter('hold') > 2 * peakAfter('cancel'));
});

test('the track is anchored at the bottom and always shows 390 units in width', () => {
  for (const [width, height] of [[390, 844], [404, 824], [1050, 656], [844, 390]]) {
    const { scale, width: shown, top } = parkView({ width, height });
    assert.ok(shown >= 390 - 1e-9 && height / scale >= 610 - 1e-9);
    assert.ok(Math.abs(top + height / scale - 634) < 1e-9);
    const feet = toField({ x: 96 * scale, y: (545 - top) * scale }, { width, height });
    assert.ok(Math.abs(feet.x) < 1e-9 && Math.abs(feet.y) < 1e-9);
  }
});
