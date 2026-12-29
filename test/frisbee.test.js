import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEvent } from '../site/progress.js';
import { SECONDS, STEP, describeEnding } from '../site/rules.js';
import { createSave } from '../site/save.js';
import { createClosing, createLoop } from '../site/screens/match.js';
import { soundFor } from '../site/sounds.js';
import { frisbeeRules, frisbeeTexts } from '../site/sports/frisbee/rules.js';
import { isDazed, isRiding, land, launch, metres, prepareCourse, step } from '../site/sports/frisbee/physics.js';
import { createMatch, toField } from '../site/sports/frisbee/match.js';
import { parkView } from '../site/sports/park.js';

const { stages, difficulties } = frisbeeTexts;
const COURSES = [...stages, ...difficulties];
const SEEDS = Array.from({ length: 200 }, (_, index) => index + 1);
const EVENTS = ['throw', 'star', 'tree', 'kite', 'gull', 'catch'];
const HINT = 'Tieni premuto e rilascia per lanciare';

const middle = () => 0.5;
const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 2 ** 32;
  };
}

const steerTo = (height) => (flight) => flight.height + flight.rise * 0.25 < height;
const followStars = (flight) => {
  const star = flight.things.find(({ kind, x, isTaken }) => kind === 'star' && !isTaken && x > flight.x);
  return steerTo(star?.height ?? 250)(flight);
};
const letFall = () => false;
const tireAfter = (seconds, isHeld) => (flight) => flight.time < seconds && isHeld(flight);

function startFlight({ course = stages[0].course, force = 0.5, x = 96, height = 110, seed = 1, random = seeded(seed), things } = {}) {
  const prepared = prepareCourse({ x: 96, course, random });
  if (things) Object.assign(prepared, { things, nextX: Infinity, benches: [], benchX: Infinity });
  return launch({ force, x, height, dogX: 285, course, prepared, random });
}

function fly(flight, isHeld, { until = () => false, watch = () => {} } = {}) {
  const touched = [];
  while (!flight.result && !until(flight)) {
    touched.push(...step(flight, isHeld(flight), STEP));
    watch(flight);
    assert.ok(flight.time < 300, 'the flight never ends');
  }
  return touched;
}

function startMatch({ mode = 'stages', stage = 0, difficulty = mode === 'stages' ? undefined : 'easy', random = seeded(1), isCalm = false } = {}) {
  const events = [];
  const match = createMatch({ mode, stage, difficulty, random, isCalm, hasTreat: false, emit: (event) => events.push(event) });
  const { update } = match;
  let playedFor = 0;
  match.update = (dt) => {
    playedFor += dt;
    assert.ok(playedFor < 600, 'the match never ends');
    update(dt);
  };
  return { match, events, typed: (wanted) => events.filter(({ type }) => type === wanted) };
}

function run(match, seconds) {
  for (let count = Math.round(seconds / STEP); count > 0; count -= 1) match.update(STEP);
}

function throwDisc(match, seconds = 0.6) {
  match.press();
  run(match, seconds);
  match.release();
}

function glide(match, isHeld = followStars, until = () => false) {
  while (match.state.phase === 'flying' && !until()) {
    if (isHeld(match.state.flight)) match.press();
    else match.release();
    match.update(STEP);
  }
}

function playOn(match, isDone, isHeld) {
  while (!isDone()) {
    if (match.state.phase === 'ready') throwDisc(match);
    glide(match, isHeld, isDone);
    if (!isDone()) match.update(STEP);
  }
}

test('frisbee keeps the approved levels, difficulties and modes', () => {
  assert.deepEqual(stages.map(({ goal }) => goal), [20, 30, 40, 50, 60, 70]);
  assert.deepEqual(COURSES.map(({ course: { pace, gap, drain } }) => [pace, gap, drain]), [
    [0.85, 1.2, 1], [0.9, 1.2, 1], [0.95, 1.2, 1], [1, 1.15, 1.05], [1.1, 1.05, 1.1], [1.3, 0.95, 1.2],
    [1, 1.25, 1], [1.2, 1.05, 1.25], [1.4, 0.9, 1.5],
  ]);
  assert.deepEqual(difficulties.map(({ id }) => id), ['easy', 'medium', 'hard']);
  assert.deepEqual(frisbeeTexts.modes.map(({ mode }) => mode), ['stages', 'long', 'minutes']);
  assert.deepEqual([frisbeeTexts.showScore('long', 42), frisbeeTexts.showScore('minutes', 42)], ['42 m', '42']);
});

test('without anything to touch, a flight is the one approved in the mockup', () => {
  const approved = [
    [0.85, 1, 0, 9.183, 2087.1, 2094],
    [1, 1, 0.5, 10.887, 3122.2, 3129.4],
    [1.2, 1.25, 0.5, 9.658, 3276, 3283.5],
    [1.4, 1.5, 1, 10.1, 4279.4, 4287.2],
  ];
  approved.forEach(([pace, drain, force, seconds, x, dogX]) => {
    const flight = startFlight({ course: { ...stages[0].course, pace, drain }, force, things: [] });
    let highest = 0;
    fly(flight, ({ height, time }) => height < 390 || time > 6, { watch: ({ height }) => (highest = Math.max(highest, height)) });
    assert.deepEqual([flight.time.toFixed(3), flight.x.toFixed(1), flight.dog.x.toFixed(1)].map(Number), [seconds, x, dogX]);
    assert.deepEqual([highest, flight.result, metres(flight)], [425, 'spent', Math.round((x - 96) / 100)]);
  });
});

function groupStarts(things) {
  const starts = [];
  for (let index = 0; index < things.length; ) {
    const { kind, x } = things[index];
    starts.push(x);
    const isGate = kind === 'tree' && things[index + 1].kind === 'kite';
    index += isGate ? 3 : { star: 4, gull: 1 }[kind] ?? 5;
  }
  return starts;
}

function rhythmOf(course, seed) {
  const flight = startFlight({ course, seed, force: seeded(seed + 1000)() });
  const random = seeded(seed + 2000);
  const things = new Set(flight.things);
  const mockupStarts = [];
  const path = [];
  let { nextX } = flight;
  let mockupNext = 96 + 620;
  fly(flight, tireAfter(30, followStars), {
    watch({ x, speed, cruise }) {
      path.push(x);
      if (flight.nextX !== nextX) {
        nextX = flight.nextX;
        flight.things.forEach((thing) => things.add(thing));
      }
      while (mockupNext < x + 900) {
        mockupStarts.push(mockupNext);
        mockupNext += Math.max(speed, cruise) * course.gap + 60 + random() * 90;
      }
    },
  });
  const secondsBetween = (starts) => {
    let count = 0;
    const times = starts.filter((start) => start <= flight.x).map((start) => {
      while (path[count] < start) count += 1;
      return count * STEP;
    });
    return times.slice(1).map((time, index) => time - times[index]);
  };
  return { mockup: secondsBetween(mockupStarts), now: secondsBetween(groupStarts([...things])) };
}

test('the seconds between two groups are those of the mockup, in every level and difficulty', () => {
  COURSES.forEach(({ name, course }) => {
    const deck = course.deck.filter((group) => group !== 'gull');
    const rhythms = SEEDS.map((seed) => rhythmOf({ ...course, deck }, seed));
    const now = mean(rhythms.flatMap((rhythm) => rhythm.now));
    const mockup = mean(rhythms.flatMap((rhythm) => rhythm.mockup));
    assert.ok(Math.abs(now / mockup - 1) < 0.1, `${name}: ${now} instead of ${mockup}`);
  });
});

test('nothing is born less than 2000 units from the disc, and the dog always catches it', () => {
  let farthestDog = 0;
  COURSES.forEach(({ name, course }) => {
    SEEDS.forEach((seed) => {
      const luck = seeded(seed + 500);
      const flight = startFlight({ course, seed, force: luck(), x: 46 + luck() * 124, height: 60 + luck() * 150 });
      const landsAt = luck() < 0.3 ? luck() * 6 : Infinity;
      let { things, benches } = flight;
      let nearest = Infinity;
      const measureNew = (before, after, xOf) =>
        after.filter((item) => !before.includes(item)).forEach((item) => (nearest = Math.min(nearest, xOf(item) - flight.x)));
      fly(flight, tireAfter(20, luck() < 0.5 ? followStars : steerTo(150 + luck() * 200)), {
        watch() {
          if (flight.things !== things) measureNew(things, flight.things, ({ x }) => x);
          if (flight.benches !== benches) measureNew(benches, flight.benches, (x) => x);
          ({ things, benches } = flight);
          if (flight.time >= landsAt && !flight.isLanding) land(flight);
        },
      });
      assert.ok(nearest > 2000, `${name}, seed ${seed}: ${nearest}`);
      assert.ok(flight.height <= 88 && flight.height > 80);
      farthestDog = Math.max(farthestDog, Math.abs(flight.dog.x - flight.x));
    });
  });
  assert.ok(farthestDog < 50, `${farthestDog}`);
});

test('the course drawn while waiting is the one the disc crosses, spaced for half force', () => {
  const course = stages[4].course;
  const prepared = prepareCourse({ x: 96, course, random: seeded(9) });
  const shown = structuredClone([prepared.things, prepared.benches]);
  const flight = launch({ force: 1, x: 170, height: 200, dogX: 285, course, prepared, random: seeded(9) });
  step(flight, false, STEP);
  assert.deepEqual([flight.things.slice(0, shown[0].length), flight.benches.slice(0, shown[1].length)], shown);

  const starsOnly = { ...course, deck: ['stars', 'rise'] };
  const [first, second] = groupStarts(prepareCourse({ x: 96, course: starsOnly, random: middle }).things);
  assert.equal(first, 96 + 620);
  assert.ok(Math.abs(second - first - (267.5 * course.pace * course.gap + 105)) < 1e-9);
});

function meet(kind, { x = 700, height = 250, isStill = false } = {}) {
  const flight = startFlight({ things: [{ kind, x, height, phase: 0 }] });
  const isMet = () => flight.things[0].isTaken;
  const before = {};
  const touched = fly(flight, steerTo(height), { until: isMet, watch: ({ spin, time }) => !isMet() && Object.assign(before, { spin, time }) });
  assert.deepEqual(touched, [kind]);
  if (isStill) flight.cruise = 0;
  return { flight, lost: before.spin - flight.spin };
}

test('a tree and a kite cost push and daze the disc, and the same one counts once', () => {
  ['tree', 'kite'].forEach((kind) => {
    const { flight, lost } = meet(kind, { isStill: true });
    assert.ok(Math.abs(lost - 0.16) < 0.001, `${kind}: ${lost}`);
    assert.equal(isDazed(flight), true);
    assert.equal(flight.rise, kind === 'tree' ? 190 : -120);
    const after = fly(flight, steerTo(250), { until: ({ time }) => time > flight.things[0].takenAt + 2 });
    assert.deepEqual(after, []);
    assert.ok(Math.hypot(flight.x - 700, flight.height - 250) < 100);
    assert.equal(isDazed(flight), false);
  });
});

test('a dazed disc slows down and cannot be bumped again for a second', () => {
  const { flight } = meet('tree');
  flight.things.push({ kind: 'tree', x: flight.x + 60, height: 250 }, { kind: 'kite', x: flight.x + 500, height: 250, phase: 0 });
  const { speed, time } = flight;
  assert.deepEqual(fly(flight, steerTo(250), { until: (now) => now.time > time + 0.95 }), []);
  assert.ok(flight.speed < 0.75 * speed);
  assert.deepEqual(fly(flight, steerTo(250), { until: ({ things }) => things[2].isTaken }), ['kite']);
});

test('a star gives a little push back', () => {
  const { flight, lost } = meet('star');
  assert.ok(Math.abs(lost + 0.034) < 0.001, `${lost}`);
  assert.equal(flight.stars, 1);
});

test('the gull carries the disc fast for 2,4 seconds and does no damage', () => {
  const { flight, lost } = meet('gull');
  const { speed, spin, time } = flight;
  assert.ok(lost < 0.001);
  flight.things.push({ kind: 'tree', x: flight.x + 300, height: 330 }, { kind: 'star', x: flight.x + 420, height: 330 });
  let fastest = 0;
  const touched = fly(flight, letFall, { until: (now) => !isRiding(now), watch: (now) => (fastest = Math.max(fastest, now.speed)) });
  assert.deepEqual(touched, ['star']);
  assert.ok(Math.abs(flight.time - time - 2.4) < 2 * STEP);
  assert.ok(Math.abs(flight.spin - spin - 0.034) < 0.001);
  assert.ok(fastest > 1.45 * speed && Math.abs(flight.height - 330) < 20);
});

test('the wind lifts the disc and gives push back, even without holding', () => {
  const flight = startFlight({ things: [{ kind: 'breeze', x: 600 }] });
  fly(flight, steerTo(200), { until: ({ isInBreeze }) => isInBreeze });
  const { height, spin } = flight;
  assert.deepEqual(fly(flight, letFall, { until: ({ isInBreeze }) => !isInBreeze }), []);
  assert.ok(flight.height > height + 30 && flight.spin > spin);
});

test('a disc told to land touches nothing more, even while the gull carries it', () => {
  const { flight } = meet('gull');
  for (let height = 90; height < 400; height += 30) flight.things.push({ kind: 'star', x: flight.x + 40 + (400 - height) / 2, height });
  const { time } = flight;
  land(flight);
  assert.equal(isRiding(flight), false);
  assert.deepEqual(fly(flight, () => true), []);
  assert.ok(flight.time - time < 1.3);
});

test('a press shorter than 0,12 seconds throws nothing, a longer one throws with its force', () => {
  const { match, events } = startMatch();
  throwDisc(match, 0.1);
  assert.deepEqual([match.state.phase, match.message(), events.length], ['ready', 'Tieni premuto più a lungo, poi rilascia', 0]);
  match.press();
  run(match, 0.625);
  assert.equal(match.message(), '');
  assert.ok(Math.abs(match.state.force - 0.5) < 0.01);
  match.release();
  assert.deepEqual(events, [{ type: 'throw' }]);
  assert.deepEqual([match.state.phase, match.state.force, match.message()], ['flying', 0, 'Tieni premuto: sale. Lascia: scende']);
  assert.ok(Math.abs(match.state.flight.cruise - 267.5 * 0.85) < 0.5);
  match.cancel();
  assert.equal(match.state.phase, 'flying');
});

test('a cancelled press throws nothing', () => {
  const { match, events } = startMatch();
  match.press();
  run(match, 0.5);
  match.cancel();
  match.release();
  assert.deepEqual([match.state.phase, match.state.force, match.state.isHeld, events.length], ['ready', 0, false, 0]);
});

test('holding climbs and letting go glides down', () => {
  const heightAfter = (isHeld) => {
    const { match } = startMatch();
    throwDisc(match);
    glide(match, () => isHeld, () => match.state.flight.time > 1.4);
    return match.state.flight.height;
  };
  assert.ok(heightAfter(true) > heightAfter(false) + 100);
});

test('the hand follows the pointer only before the throw, inside its limits', () => {
  const { match } = startMatch();
  const handAt = (x, y) => {
    match.aim(x, y);
    return match.state.hand;
  };
  assert.deepEqual(match.state.hand, { x: 96, height: 110 });
  assert.deepEqual(handAt(0, 0), { x: 46, height: 60 });
  assert.deepEqual(handAt(999, 999), { x: 170, height: 210 });
  match.press();
  assert.deepEqual(handAt(120, 150), { x: 120, height: 150 });
  run(match, 0.5);
  match.release();
  assert.deepEqual([match.state.flight.x, match.state.flight.height], [120, 150]);
  assert.deepEqual(handAt(60, 60), { x: 120, height: 150 });
});

test('the pointer reaches the same place of the park in both sizes', () => {
  for (const [width, height] of [[390, 844], [404, 824], [1050, 656], [844, 390]]) {
    const { scale, top } = parkView({ width, height });
    const place = toField({ x: 96 * scale, y: (556 - 110 - top) * scale }, { width, height });
    assert.ok(Math.abs(place.x - 96) < 1e-9 && Math.abs(place.y - 110) < 1e-9);
  }
});

test('every flight gives one throw and one catch, and the save adds up metres, stars and bumps', () => {
  let save = createSave();
  const seen = new Set();
  const expected = { metres: 0, stars: 0, trees: 0, kites: 0, catches: 0 };
  SEEDS.forEach((seed) => {
    const { match, events, typed } = startMatch({ mode: 'minutes', difficulty: ['easy', 'medium', 'hard'][seed % 3], random: seeded(seed) });
    const isHeld = tireAfter(15, seed % 2 ? followStars : steerTo(170 + (seed % 5) * 40));
    for (let flights = 1; flights <= 3; flights += 1) {
      while (match.state.phase !== 'ready') match.update(STEP);
      throwDisc(match, 0.2 + (seed % 9) / 10);
      const { flight } = match.state;
      glide(match, isHeld);
      const flown = Math.round((flight.x - flight.startX) / 100);
      expected.metres += flown;
      expected.catches += 1;
      expected.stars += flight.stars;
      assert.deepEqual([typed('throw').length, typed('catch').length], [flights, flights]);
      assert.deepEqual(events.at(-1), { type: 'catch', metres: flown });
    }
    expected.trees += typed('tree').length;
    expected.kites += typed('kite').length;
    assert.equal(match.outcome(), null);
    assert.equal(match.counter().label.split(',')[0], typed('star').length === 1 ? '1 stella' : `${typed('star').length} stelle`);
    events.forEach((event) => {
      seen.add(event.type);
      assert.ok(soundFor(event), event.type);
      save = applyEvent(save, 'frisbee', event).state;
    });
  });
  assert.deepEqual([...seen].sort(), [...EVENTS].sort());
  assert.deepEqual(save.sports.frisbee.totals, expected);
  assert.ok(Object.values(expected).every((total) => total > 0));
});

test('each thing touched has its own words, and the catch says why the flight ended', () => {
  const words = { tree: 'Frusc! Dentro le foglie', kite: 'Ops! Un aquilone', gull: 'Passaggio gratis dal gabbiano!' };
  const heard = new Set();
  const endings = new Set();
  SEEDS.slice(0, 40).forEach((seed) => {
    const { match, events } = startMatch({ stage: 5, random: seeded(seed) });
    throwDisc(match);
    glide(match, seed % 2 ? steerTo(170 + (seed % 5) * 40) : letFall, () => {
      const { type } = events.at(-1);
      if (words[type]) {
        assert.equal(match.message(), words[type]);
        heard.add(type);
      }
      return false;
    });
    const { result } = match.state.flight;
    assert.equal(match.message(), { low: 'Preso! Era troppo vicino al cane', spent: 'Preso! La spinta era finita' }[result]);
    endings.add(result);
  });
  assert.deepEqual([[...heard].sort(), [...endings].sort()], [['gull', 'kite', 'tree'], ['low', 'spent']]);
});

test('the next throw is ready 1,5 seconds after the catch, sooner with a press or with reduced motion', () => {
  const waitAfterCatch = ({ isCalm, pressAt }) => {
    const { match } = startMatch({ stage: 1, isCalm });
    throwDisc(match);
    glide(match, letFall);
    const caught = match.state.flight;
    match.release();
    let steps = 0;
    for (; match.state.phase === 'caught'; steps += 1) {
      if (steps === Math.round(pressAt / STEP)) match.press();
      match.update(STEP);
    }
    assert.deepEqual([match.state.phase, match.state.flight, match.message()], ['ready', null, HINT]);
    assert.ok(match.state.course.things.length > 0 && match.state.course.things !== caught.things);
    return steps * STEP;
  };
  const cases = [[{}, 1.5], [{ isCalm: true }, 1.1], [{ pressAt: 0.5 }, 0.9], [{ pressAt: 0.2 }, 1.5], [{ pressAt: 1.3 }, 1.5]];
  cases.forEach(([settings, seconds]) => assert.ok(Math.abs(waitAfterCatch(settings) - seconds) < 3 * STEP, JSON.stringify(settings)));
});

test('the scene can follow the dog after the catch without steps', () => {
  const { match } = startMatch();
  throwDisc(match);
  glide(match, letFall);
  const { flight, pan } = match.state;
  const cameraAtCatch = flight.x - 96;
  let camera = cameraAtCatch;
  for (let count = 0; count < 300; count += 1) {
    match.update(STEP);
    camera += (flight.dog.x - 195 - camera) * 4 * STEP;
    assert.ok(Math.abs(pan.kept * cameraAtCatch + pan.dogX - (1 - pan.kept) * 195 - camera) < 1e-6);
  }
  assert.ok(pan.kept < 0.01 && flight.dog.x > flight.x + 40);
});

test('"Lancio lungo" ends after one flight, and the metres are its record', () => {
  let save = createSave();
  const { match, events } = startMatch({ mode: 'long', difficulty: 'medium' });
  const endings = [];
  const emit = (event) => {
    const applied = applyEvent(save, 'frisbee', event);
    save = applied.state;
    return applied;
  };
  const onEnd = (result, best) => endings.push(describeEnding({ result, best, texts: frisbeeTexts, mode: 'long', difficultyName: 'Medio' }));
  const closing = createClosing({ match, settings: { mode: 'long', difficulty: 'medium', emit }, onEnd });
  throwDisc(match);
  glide(match, followStars, () => {
    closing.check();
    assert.deepEqual([match.outcome(), match.counter().html], [null, `<b>${metres(match.state.flight)} m</b>`]);
    return false;
  });
  const { metres: score } = events.at(-1);
  const outcome = { score, title: `${score} metri!` };
  assert.ok(score > 10);
  assert.deepEqual([match.outcome(), match.result()], [outcome, null]);
  closing.check();
  assert.deepEqual(save.sports.frisbee.records, { 'long-medium': score });
  run(match, 0.5);
  match.press();
  run(match, 0.55);
  assert.equal(match.result(), null);
  run(match, 0.1);
  closing.check();
  assert.deepEqual([match.result(), match.state.phase], [outcome, 'over']);
  match.press();
  run(match, 2);
  assert.deepEqual([match.state.phase, events.filter(({ type }) => type === 'throw').length], ['over', 1]);
  assert.deepEqual([endings.length, endings[0].title, endings[0].isRecord], [1, `${score} metri!`, true]);
});

test('when the two minutes run out the disc comes down, the dog catches it and the flight counts', () => {
  SEEDS.slice(0, 20).forEach((seed) => {
    const { match, typed } = startMatch({ mode: 'minutes', difficulty: 'hard', random: seeded(seed) });
    const secondsLeft = () => SECONDS - playedFor;
    let playedFor = 0;
    const { update } = match;
    match.update = (dt) => {
      if (typed('throw').length || match.state.phase === 'charging') playedFor += dt;
      update(dt);
    };
    playOn(match, () => match.state.phase === 'ready' && secondsLeft() < 9, letFall);
    run(match, Math.max(0, secondsLeft() - 2.5));
    throwDisc(match);
    glide(match, followStars, () => Boolean(match.outcome()));
    const { flight } = match.state;
    const outcome = match.outcome();
    const catches = typed('catch').length;
    assert.deepEqual([match.state.phase, flight.isLanding, match.message()], ['flying', true, 'Tempo scaduto!']);
    assert.ok(Math.abs(playedFor - SECONDS) < 3 * STEP, `${playedFor}`);
    assert.equal(outcome.score, typed('star').length);
    while (!match.result()) {
      match.press();
      match.update(STEP);
      assert.deepEqual(match.outcome(), outcome);
    }
    assert.deepEqual(match.result(), outcome);
    assert.equal(typed('star').length, outcome.score);
    assert.equal(typed('catch').length, catches + 1);
    assert.equal(typed('catch').at(-1).metres, metres(flight));
    assert.equal(typed('throw').length, catches + 1);
    assert.equal(match.message(), 'Tempo scaduto!');
  });
});

test('the clock starts with the first press, and with no disc in the air it ends the match at once', () => {
  const { match, events } = startMatch({ mode: 'minutes' });
  run(match, 5);
  assert.equal(match.counter().label, '0 stelle, tempo 2:00');
  match.press();
  run(match, 1.1);
  assert.equal(match.counter().label, '0 stelle, tempo 1:59');
  run(match, SECONDS - 1.2);
  assert.equal(match.result(), null);
  run(match, 0.2);
  match.release();
  assert.deepEqual([match.result(), match.state.force, events], [{ score: 0, title: '0 stelle!' }, 0, []]);

  const waiting = startMatch({ mode: 'minutes' });
  throwDisc(waiting.match, 0.05);
  run(waiting.match, SECONDS);
  assert.deepEqual(waiting.match.result(), { score: 0, title: '0 stelle!' });
});

test('a level is won with its last star, then the disc comes down and the dog cheers', () => {
  stages.forEach(({ goal }, stage) => {
    const { match, typed } = startMatch({ stage, random: seeded(stage + 3) });
    assert.equal(match.message(), stages[stage].hint);
    playOn(match, () => Boolean(match.outcome()));
    const outcome = { isStage: true, isLastStage: stage === 5, nextName: stages[stage + 1]?.name };
    assert.deepEqual([match.outcome(), match.result()], [outcome, null]);
    assert.ok(typed('star').length === goal && match.state.phase === 'flying');
    assert.equal(match.counter().label, `Livello ${stage + 1}, ${goal} stelle su ${goal}`);
    const catches = typed('catch').length;
    while (!match.result()) {
      match.update(STEP);
      assert.deepEqual(match.outcome(), outcome);
      if (match.state.flight.isLanding) assert.equal(match.message(), 'Stelle prese tutte!');
    }
    assert.deepEqual([match.result(), typed('star').length, typed('catch').length], [outcome, goal, catches + 1]);
  });
});

test('two stars taken together never go past the goal of the level', () => {
  const match = frisbeeRules.create('stages', { stage: 0 });
  frisbeeRules.count(match, { stars: 19, metres: 0, isCaught: false });
  assert.equal(frisbeeRules.isOver(match), false);
  frisbeeRules.count(match, { stars: 2, metres: 0, isCaught: false });
  assert.deepEqual([match.made, frisbeeRules.isOver(match)], [20, true]);
});

test('slow frames play the same flight as smooth ones, and the arrows change nothing', () => {
  const play = (secondsPerFrame, isSteering) => {
    const { match, events } = startMatch({ mode: 'long', difficulty: 'hard', random: seeded(4) });
    throwDisc(match);
    match.press();
    if (isSteering) match.steer('left', true);
    const loop = createLoop({ match, draw: () => {} });
    for (let now = 0; !match.outcome(); now += secondsPerFrame * 1000) loop.frame(now);
    return { events, outcome: match.outcome() };
  };
  const smooth = play(1 / 60, false);
  assert.ok(smooth.outcome.score > 10);
  assert.deepEqual(play(5, true), smooth);
});
