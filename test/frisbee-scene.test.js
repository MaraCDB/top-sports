import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { STEP } from '../site/rules.js';
import { SPORT_PARTS } from '../site/sports/index.js';
import { COVER, createMatch } from '../site/sports/frisbee/match.js';
import { frisbeeTexts } from '../site/sports/frisbee/rules.js';
import { drawScene, layoutFrisbee, loadPictures } from '../site/sports/frisbee/scene.js';
import { parkView } from '../site/sports/park.js';

globalThis.Path2D = class {
  constructor(outline) {
    this.outline = outline;
  }
};

const viewOf = ([width, height]) => ({ width, height, isWide: width > height });
const VIEWS = [[404, 824], [392, 800], [1050, 656], [844, 390], [598, 374], [360, 574], [404, 760], [1050, 592], [390, 780], [844, 326], [360, 576], [360, 510], [360, 558], [598, 310]].map(viewOf);
const PHONE = viewOf([390, 780]);
const FLAT = viewOf([844, 326]);
const FEET = 556;
const DISC_X = 96;
const FLOWN = 3080;
const DOG_SCALE = 82 / 275;
const COLORS = { cover: '#5a3fae', gold: '#ffc629', green: '#2f9e4a', red: '#e5342b', kite: '#8a5fd0', wind: '#ffffff66', bench: '#ff9a4d' };

const multiply = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
const MOVES = {
  translate: (x, y) => [1, 0, 0, 1, x, y],
  scale: (x, y) => [x, 0, 0, y, 0, 0],
  rotate: (angle) => [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0],
};
const GRADIENT = { addColorStop() {} };
const ANSWERS = {
  createLinearGradient: () => GRADIENT,
  measureText: (text) => ({ width: text.length * 20 }),
};

function createPen() {
  const calls = [];
  const saved = [];
  let styles = {};
  let matrix = [1, 0, 0, 1, 0, 0];
  const call = (name, args) => {
    calls.push({ ...styles, name, args, matrix });
    if (name === 'save') saved.push({ styles: { ...styles }, matrix });
    if (name === 'restore') ({ styles, matrix } = saved.pop());
    if (MOVES[name]) matrix = multiply(matrix, MOVES[name](...args));
    return ANSWERS[name]?.(...args);
  };
  const pen = new Proxy({}, {
    get: (_, name) => (name in styles ? styles[name] : (...args) => call(name, args)),
    set: (_, name, value) => {
      styles[name] = value;
      return true;
    },
  });
  return { pen, calls };
}

function paint(state, { view = PHONE, isCalm = false, hasTreat = false, pictures = { corner: 'corner' } } = {}) {
  const { pen, calls } = createPen();
  drawScene(pen, view, state, { isCalm, hasTreat, pictures });
  return calls;
}

const start = (settings) => createMatch({ mode: 'stages', stage: 0, difficulty: 'easy', random: () => 0.5, isCalm: false, emit() {}, ...settings });
const waiting = (changes, settings) => Object.assign(start(settings).state, { time: 1.3 }, changes);

function flying({ flight, settings, ...changes } = {}) {
  const { state } = start(settings);
  const plain = { startX: DISC_X, x: FLOWN, height: 200, rise: 0, tilt: -0.1, time: 5, speed: 260, spin: 0.7, stars: 6, dazedUntil: 0, rideUntil: 0, isLanding: false, things: [], benches: [], dog: { x: FLOWN - 10, y: 0 }, result: null };
  return Object.assign(state, { phase: 'flying', time: 7.3, flight: { ...plain, ...flight } }, changes);
}

const caught = ({ caughtFor = 0.35, flight, ...changes } = {}) =>
  flying({ phase: 'caught', caughtFor, pan: { kept: 0, dogX: FLOWN - 10 }, flight: { result: 'low', height: 88, ...flight }, ...changes });
const riding = (changes) => flying({ time: Math.PI / 18, ...changes, flight: { height: 425, rideUntil: 9, ...changes?.flight } });
const crossing = (things, changes) => flying({ ...changes, flight: { things: things.map((thing) => ({ height: 250, phase: 0, ...thing, x: FLOWN + thing.x })), ...changes?.flight } });
const ONE_OF_EACH = [{ kind: 'tree', x: 60, height: 150 }, { kind: 'kite', x: 100, height: 300 }, { kind: 'star', x: 150 }, { kind: 'gull', x: 180 }, { kind: 'breeze', x: 220 }];

const callsTo = (calls, name) => calls.filter((call) => call.name === name);
const fillsOf = (calls, color) => callsTo(calls, 'fill').filter(({ fillStyle }) => fillStyle === color);
const textsOf = (calls) => callsTo(calls, 'fillText').map(({ args }) => args[0]);
const angleOf = ({ matrix }) => Math.atan2(matrix[1], matrix[0]);
const pixelOf = ({ matrix }, x = 0, y = 0) => ({ x: matrix[0] * x + matrix[2] * y + matrix[4], y: matrix[1] * x + matrix[3] * y + matrix[5] });

function placeOf(call, view = PHONE, x = 0, y = 0) {
  const { scale, top } = parkView(view);
  const pixel = pixelOf(call, x, y);
  return { x: pixel.x / scale, y: pixel.y / scale + top };
}

const ovalsOf = (calls, radiusX, radiusY) => callsTo(calls, 'ellipse').filter(({ args }) => args[2] === radiusX && args[3] === radiusY);
const discsOf = (calls) => ovalsOf(calls, 25, 9);
const doughnutsOf = (calls) => ovalsOf(calls, 25, 10);
const dogsOf = (calls) => callsTo(calls, 'scale').filter(({ args }) => Math.abs(args[0] - DOG_SCALE) < 1e-9);
const gullsOf = (calls) => callsTo(calls, 'fill').filter(({ args, fillStyle }) => args[0]?.outline.startsWith('M-46') && fillStyle === '#ffffff');
const legsOf = (calls) => new Set(callsTo(calls, 'stroke').flatMap(({ args }) => (/^M-(14|7) 10/.test(args[0]?.outline) ? [args[0].outline] : [])));
const boxesOf = (calls, color) => calls.filter(({ name }, index) => name === 'roundRect' && calls[index + 1]?.fillStyle === color).map(({ args }) => args);

function starsOf(calls, view = PHONE) {
  return calls.flatMap((call, index) => {
    const points = calls.slice(index - 11, index - 1);
    const isStar = call.name === 'fill' && call.fillStyle === COLORS.gold && points.length === 10 && points.every(({ name }) => name === 'lineTo');
    if (!isStar) return [];
    const [x, y] = points[0].args;
    const [, opposite] = points[5].args;
    return [placeOf(call, view, x, (y + opposite * 2) / 3)];
  });
}

const rectsOf = (calls, color) => calls.filter(({ name }, index) => name === 'rect' && calls[index + 1]?.fillStyle === color).map(({ args }) => args);

function assertNear(actual, expected, label) {
  assert.ok(Math.abs(actual - expected) < 1e-6, `${label}: ${actual} instead of ${expected}`);
}

function assertPlace(call, { x, y }, view = PHONE) {
  assert.ok(call, 'it is drawn');
  const place = placeOf(call, view);
  assertNear(place.x, x, 'x');
  assertNear(place.y, y, 'y');
}

const EVERY_STATE = [
  waiting(),
  waiting({ phase: 'charging', force: 0.6 }),
  waiting({ phase: 'over' }),
  crossing(ONE_OF_EACH, { isHeld: true }),
  crossing(ONE_OF_EACH.map((thing) => ({ ...thing, isTaken: true, takenAt: 4.9 })), { flight: { dazedUntil: 6, spin: 0.1, benches: [FLOWN + 40] } }),
  riding(),
  flying({ flight: { isLanding: true } }),
  flying({ flight: { dog: { x: FLOWN, y: 30 }, spin: 0 } }),
  ...[0, 0.35, 1, 1.2, 1.4].map((caughtFor) => caught({ caughtFor })),
  caught({ settings: { mode: 'long' } }),
  flying({ settings: { mode: 'minutes' } }),
];

test('the frisbee is drawn in every state, with and without pictures, and the state is left alone', () => {
  for (const view of [PHONE, FLAT]) {
    for (const options of [{}, { hasTreat: true }, { isCalm: true }, { pictures: {} }]) {
      EVERY_STATE.forEach((state) => {
        const before = structuredClone({ ...state, course: null, flight: { ...state.flight, course: null, random: null } });
        const calls = paint(state, { view, ...options });
        assert.deepEqual({ ...state, course: null, flight: { ...state.flight, course: null, random: null } }, before);
        assert.equal(callsTo(calls, 'save').length, callsTo(calls, 'restore').length);
        assert.equal(callsTo(calls, 'drawImage').length > 0, !options.pictures);
        assert.equal(dogsOf(calls).length, 1);
        calls.forEach(({ name, args }) => args.forEach((value) => assert.ok(typeof value !== 'number' || Number.isFinite(value), `${name} ${args}`)));
      });
    }
  }
});

test('the disc flies at 96 units, or at 250 where more than 700 are in sight, and the dog waits at 285', () => {
  const places = [[390, 780], [360, 576], [700, 610], [701, 610], [1050, 592], [844, 326]].map((size) => layoutFrisbee(viewOf(size)));
  assert.deepEqual(places.map(({ disc }) => disc), [96, 96, 96, 250, 250, 250]);
  places.forEach(({ dog, safeTop }) => assert.deepEqual([dog, safeTop], [285, 64]));
});

test('"Spinta" is whole and clear of the counter in every size, under it or beside it', () => {
  VIEWS.forEach((view) => {
    const { gauge, safeTop } = layoutFrisbee(view);
    const label = `${view.width}x${view.height}`;
    assert.ok(gauge.x >= 0 && gauge.x + gauge.width <= view.width - 10, label);
    assert.ok(gauge.y >= safeTop || gauge.x + gauge.width <= view.width - 238, label);
    assert.ok(gauge.bar >= 40 && gauge.bar <= 110 && gauge.width === gauge.bar + 86, label);
  });
  assert.deepEqual([PHONE, FLAT].map((view) => layoutFrisbee(view).gauge.y), [64, 16]);
});

test('the gull with raised wings at full height touches neither the counter nor "Spinta", in every size', () => {
  VIEWS.forEach((view) => {
    const { gauge } = layoutFrisbee(view);
    const parts = [riding(), riding({ time: 0 })].flatMap((state) => paint(state, { view })).filter(({ name, args }) => name === 'stroke' && /^M(13|-46|34)/.test(args[0]?.outline));
    const boxes = [{ x: view.width - 230, y: 10, width: 220, height: 46 }, gauge];
    assert.ok(parts.length >= 8);
    parts.forEach((call) => {
      const numbers = call.args[0].outline.match(/-?\d+/g).map(Number);
      const spots = numbers.flatMap((x, index) => (index % 2 ? [] : [pixelOf(call, x, numbers[index + 1])]));
      const [left, right] = [Math.min, Math.max].map((most, side) => most(...spots.map(({ x }) => x)) + (side ? 2 : -2));
      const top = Math.min(...spots.map(({ y }) => y)) - 2;
      assert.ok(top >= 0 && left >= 0, `${view.width}x${view.height} is whole`);
      boxes.forEach(({ x, y, width, height }) => assert.ok(right < x || left > x + width || top > y + height, `${view.width}x${view.height} ${x}`));
    });
  });
});

test('the disc waits in the hand, then stays at its place on the screen while the park moves', () => {
  assertPlace(discsOf(paint(waiting({ hand: { x: 130, height: 90 } })))[0], { x: 130, y: FEET - 90 });
  [[PHONE, 96], [FLAT, 250]].forEach(([view, disc]) => {
    [1500, FLOWN].forEach((x) => {
      const [call, ...others] = discsOf(paint(flying({ flight: { x, height: 220 } }), { view }));
      assertPlace(call, { x: disc, y: FEET - 220 }, view);
      assertNear(angleOf(call), -0.1, 'tilt');
      assert.equal(others.length, 0);
    });
  });
});

test('from the throw on nothing jumps and nothing appears inside the screen, on a narrow and on a wide canvas', () => {
  [PHONE, FLAT].forEach((view) => {
    const { width } = parkView(view);
    const match = start({ mode: 'minutes' });
    match.aim(170, 200);
    match.press();
    for (let count = 0; count < 50; count += 1) match.update(STEP);
    const treesNow = () => rectsOf(paint(match.state, { view }), '#a86a3a').map(([x]) => x);
    let before = treesNow();
    let disc = 170;
    match.release();
    for (let count = 0; count < 400 && !match.state.flight?.result; count += 1) {
      const trees = treesNow();
      const spot = placeOf(discsOf(paint(match.state, { view }))[0], view).x;
      trees.forEach((x) => assert.ok(x > width - 20 || before.some((old) => old - x >= -1e-6 && old - x < 12), `tree at ${x}`));
      assert.ok(Math.abs(spot - disc) < 12, `disc from ${disc} to ${spot}`);
      before = trees;
      disc = spot;
      if (match.state.flight.height < 260) match.press();
      else match.release();
      match.update(STEP);
    }
    assertNear(disc, layoutFrisbee(view).disc, 'at rest');
  });
});

test('the houses drift at two fifths of the speed of the park, and stand still with reduced motion', () => {
  const housesAt = (x, isCalm) => {
    const [call] = callsTo(paint(flying({ flight: { x } }), { isCalm }), 'drawImage');
    return placeOf(call).x;
  };
  assertNear(housesAt(1000) - housesAt(1100), 40, 'drift');
  assertNear(housesAt(1000, true) - housesAt(1100, true), 0, 'reduced motion');
});

test('with the treat on the disc is the doughnut in the hand, in flight, under the gull and in the paws', () => {
  [waiting(), flying(), riding(), caught()].forEach((state) => {
    const [plain, treat] = [false, true].map((hasTreat) => paint(state, { hasTreat }));
    assert.deepEqual([discsOf(plain).length, doughnutsOf(plain).length], [1, 0]);
    assert.deepEqual([discsOf(treat).length, doughnutsOf(treat).length], [0, 1]);
    assert.deepEqual(placeOf(discsOf(plain)[0]), placeOf(doughnutsOf(treat)[0]));
  });
});

test('the dog waits at its place, runs with its feet at the height of the leap and is 82 units tall', () => {
  assertPlace(dogsOf(paint(waiting(), { isCalm: true }))[0], { x: 285, y: FEET });
  const run = flying({ flight: { dog: { x: FLOWN + 20, y: 30 } } });
  const [call] = dogsOf(paint(run, { isCalm: true }));
  const { x, y } = placeOf(call, PHONE, 0, -41);
  assertNear(x, DISC_X + 20, 'x');
  assertNear(y, FEET - 30 - 41, 'y');
  assert.deepEqual(ovalsOf(paint(run), 21, 6)[0].args.slice(0, 2), [DISC_X + 20, FEET + 1]);
});

test('the dog that caught the disc turns once in the air, then holds it high in the middle of the screen', () => {
  const angleAt = (caughtFor) => angleOf(dogsOf(paint(caught({ caughtFor })))[0]);
  assert.ok(Math.abs(angleAt(0.35)) > 3);
  assertNear(angleAt(0.7), 0, 'landed');
  assertNear(angleAt(1), 0, 'cheering');
  const calls = paint(caught({ caughtFor: 1 }));
  assertPlace(dogsOf(calls)[0], { x: 195, y: FEET });
  assertPlace(discsOf(calls)[0], { x: 195, y: FEET - 41.6 });
  assertPlace(dogsOf(paint(caught(), { isCalm: true }))[0], { x: 195, y: FEET });
});

test('every kind of thing is drawn at its place', () => {
  const calls = paint(crossing(ONE_OF_EACH, { flight: { benches: [FLOWN + 20], time: 0 } }));
  assert.deepEqual(rectsOf(calls, '#a86a3a'), [[DISC_X + 60 - 8, FEET - 150, 16, 146]]);
  assertPlace(fillsOf(calls, COLORS.kite)[0], { x: DISC_X + 100, y: FEET - 300 });
  assert.equal(starsOf(calls).length, 1);
  assertNear(starsOf(calls)[0].x, DISC_X + 150, 'star x');
  assertNear(starsOf(calls)[0].y, FEET - 250, 'star y');
  assertPlace(gullsOf(calls)[0], { x: DISC_X + 180, y: FEET - 250 });
  assert.deepEqual(rectsOf(calls, COLORS.wind), [[DISC_X + 220 - 44, 90, 88, FEET - 90]]);
  assert.deepEqual(boxesOf(calls, COLORS.bench).map(([x, y]) => [x, y]), [[DISC_X + 20 - 34, FEET - 32]]);
});

test('the course is in sight before the throw, and what is far from the screen is not drawn', () => {
  const state = waiting({}, { mode: 'minutes' });
  assert.deepEqual(rectsOf(paint(state, { view: FLAT }), COLORS.wind)[0][0], state.course.things[0].x - 44);
  assert.equal(state.course.things[0].kind, 'breeze');
  const far = [-200, 600].flatMap((x) => ONE_OF_EACH.map((thing) => ({ ...thing, x })));
  const calls = paint(crossing(far, { flight: { benches: [FLOWN - 200, FLOWN + 600] } }));
  assert.deepEqual([starsOf(calls), gullsOf(calls), fillsOf(calls, COLORS.kite), rectsOf(calls, '#a86a3a'), rectsOf(calls, COLORS.wind), boxesOf(calls, COLORS.bench)].map(({ length }) => length), [0, 0, 0, 0, 0, 0]);
  const edge = paint(crossing([-60, 354].map((x) => ({ kind: 'tree', x: x - 30, height: 150 }))));
  assert.equal(rectsOf(edge, '#a86a3a').length, 2);
});

test('a star or a gull already taken is gone, a tree that was hit stays and shakes', () => {
  const taken = (takenAt) => paint(crossing(ONE_OF_EACH.map((thing) => ({ ...thing, isTaken: true, takenAt }))));
  const calls = taken(4.9);
  assert.deepEqual([starsOf(calls).length, gullsOf(calls).length, fillsOf(calls, COLORS.kite).length], [0, 0, 1]);
  const crownOf = (all) => callsTo(all, 'arc').find(({ args }) => args[2] === 28).args[0];
  assert.notEqual(crownOf(calls), DISC_X + 60);
  assert.equal(crownOf(taken(1)), DISC_X + 60);
});

test('the gull carries the disc with hanging legs, and the disc wobbles after a bump', () => {
  const calls = paint(riding());
  assertPlace(gullsOf(calls)[0], { x: DISC_X, y: FEET - 425 - 26 });
  assert.deepEqual([...legsOf(calls)], ['M-7 10V19M5 10V19']);
  assert.deepEqual([...legsOf(paint(crossing([{ kind: 'gull', x: 100 }])))], ['M-14 10L-26 14M-8 11L-20 16']);
  assert.equal(gullsOf(paint(flying())).length, 0);
  const dazed = flying({ time: 0.05, flight: { dazedUntil: 6 } });
  assertNear(angleOf(discsOf(paint(dazed))[0]), -0.1 + Math.sin(1.5) * 0.35, 'dazed');
  assertNear(angleOf(discsOf(paint(dazed, { isCalm: true }))[0]), -0.1, 'reduced motion');
});

test('the puffs show under the disc only while it is held and has push', () => {
  const puffs = (state, options) => callsTo(paint(state, options), 'stroke').filter(({ lineWidth, strokeStyle }) => lineWidth === 3.5 && strokeStyle === '#ffffff').length;
  assert.equal(puffs(flying({ isHeld: true })), 3);
  assert.deepEqual([flying(), flying({ isHeld: true, flight: { spin: 0 } }), flying({ isHeld: true, flight: { isLanding: true } })].map((state) => puffs(state)), [0, 0, 0]);
  assert.equal(puffs(flying({ isHeld: true }), { isCalm: true }), 0);
});

test('"Spinta" shrinks with the push and becomes "Finisce!", in red, at a fifth', () => {
  const { gauge } = layoutFrisbee(PHONE);
  const gaugeAt = (spin) => {
    const calls = paint(flying({ flight: { spin } }));
    const bars = [COLORS.green, COLORS.red].flatMap((color) => boxesOf(calls, color).map(([x, y, width]) => [color, x, y, width]));
    return { words: textsOf(calls).filter((text) => !text.endsWith(' m')), bars };
  };
  const bar = (color, width) => [[color, gauge.x + 74, gauge.y + 9, width]];
  assert.deepEqual(gaugeAt(0.7), { words: ['Spinta'], bars: bar(COLORS.green, 110 * 0.7) });
  assert.deepEqual(gaugeAt(0.21).words, ['Spinta']);
  assert.deepEqual(gaugeAt(0.2), { words: ['Finisce!'], bars: bar(COLORS.red, 22) });
  assert.deepEqual(gaugeAt(0), { words: ['Finisce!'], bars: [] });
  const text = callsTo(paint(flying(), { view: FLAT }), 'fillText').at(-1);
  assert.deepEqual([text.args[0], text.matrix], ['Spinta', [1, 0, 0, 1, 0, 0]]);
});

test('"Spinta" is there only while the disc flies', () => {
  const states = [waiting(), waiting({ phase: 'charging', force: 0.5 }), flying({ flight: { isLanding: true } }), caught(), waiting({ phase: 'over' })];
  states.forEach((state) => assert.ok(!textsOf(paint(state)).some((text) => ['Spinta', 'Finisce!'].includes(text)), state.phase));
});

test('there is a sign every ten metres from the start of the course, before the throw too', () => {
  const signs = (state, view) => callsTo(paint(state, { view }), 'fillText').filter(({ args }) => args[0].endsWith(' m')).map(({ args }) => args);
  assert.deepEqual(signs(waiting(), FLAT), [['10 m', 1096, 600]]);
  assert.deepEqual(signs(waiting(), PHONE), []);
  assert.deepEqual(signs(flying(), PHONE), [['30 m', 3096 - (FLOWN - DISC_X), 600]]);
  assert.deepEqual(signs(flying({ flight: { startX: 170 } }), PHONE), signs(flying(), PHONE));
  assert.deepEqual(signs(flying(), FLAT).map(([text]) => text), ['30 m', '40 m']);
});

test('the ring grows with the force around the disc in the hand and is whole beside the edge', () => {
  const ringOf = (state) => callsTo(paint(state), 'arc').filter(({ args }) => args[3] === -Math.PI / 2);
  const ring = ringOf(waiting({ phase: 'charging', force: 0.25 }));
  assert.equal(ring.length, 3);
  ring.forEach(({ args: [x, y] }) => assert.deepEqual([x, y], [96, FEET - 110]));
  assertNear(ring[2].args[4], 0, 'a quarter of a turn');
  assert.equal(ringOf(waiting()).length, 0);
  const calls = paint(waiting({ phase: 'charging', force: 0.5, hand: { x: 46, height: 60 } }));
  const index = calls.findIndex(({ name, args }) => name === 'arc' && args[3] === -Math.PI / 2);
  assert.ok(calls[index].args[2] + calls[index + 1].lineWidth / 2 <= 46 + 1e-6);
});

test('the stars won are shown in the middle after a catch, not in the long throw and not when there are none', () => {
  const wonIn = (state, view) => textsOf(paint(state, { view })).filter((text) => text.startsWith('+'));
  assert.deepEqual(wonIn(caught()), ['+6']);
  assert.deepEqual([wonIn(caught({ settings: { mode: 'long' } })), wonIn(caught({ flight: { stars: 0 } })), wonIn(flying())], [[], [], []]);
  [[PHONE, 190 - 146 / 2], [FLAT, 190], [viewOf([1050, 592]), 190]].forEach(([view, height]) => {
    const calls = paint(caught(), { view });
    const box = boxesOf(calls, '#ffffff').find(([, , , boxHeight]) => boxHeight === 64);
    assertNear(box[0] + box[2] / 2, parkView(view).width / 2, 'middle');
    assertNear(box[1], height, 'height');
    assert.ok(box[1] > parkView(view).top);
    assert.equal(starsOf(calls, view).length, 1);
  });
});

test('the cover closes from the right between two throws, and never with reduced motion', () => {
  const coverAt = (caughtFor, isCalm) => callsTo(paint(caught({ caughtFor }), { isCalm }), 'fillRect').filter(({ fillStyle }) => fillStyle === COLORS.cover).map(({ args }) => args);
  const { width, height, top } = parkView(PHONE);
  assert.deepEqual([coverAt(0.5), coverAt(COVER.from)], [[], []]);
  const [[half]] = coverAt((COVER.from + COVER.closed) / 2);
  assertNear(half, width / 2, 'half closed');
  [COVER.closed, COVER.end].forEach((caughtFor) => assert.deepEqual(coverAt(caughtFor), [[0, top, width, height]]));
  assert.deepEqual(coverAt(COVER.closed, true), []);
});

test('with reduced motion only what the player moves is moving', () => {
  const states = [waiting(), crossing(ONE_OF_EACH, { isHeld: true }), crossing([{ kind: 'tree', x: 60, isTaken: true, takenAt: 4.9 }]), riding(), caught({ caughtFor: 0.9 }), flying({ flight: { dazedUntil: 6 } })];
  states.forEach((state, index) => {
    const [now, later] = [state, { ...state, time: state.time + 0.37 }].map((each) => paint(each, { isCalm: true }));
    assert.deepEqual(now, later, `state ${index}`);
    assert.notDeepEqual(paint(state), paint({ ...state, time: state.time + 0.37 }), `state ${index} moves`);
  });
  const angleAt = (caughtFor) => angleOf(dogsOf(paint(caught({ caughtFor }), { isCalm: true }))[0]);
  assert.deepEqual([angleAt(0.1), angleAt(0.35)], [0, 0]);
});

test('the frisbee picture is there, and one that fails is undefined', async () => {
  const asked = [];
  let isMissing = false;
  globalThis.Image = class {
    set src(address) {
      asked.push(new URL(address));
      queueMicrotask(() => (isMissing ? this.onerror() : this.onload()));
    }
  };
  const loaded = await loadPictures();
  isMissing = true;
  const missing = await loadPictures();
  delete globalThis.Image;
  assert.ok(loaded.corner);
  assert.deepEqual(missing, { corner: undefined });
  asked.forEach((address) => assert.ok(existsSync(address), address.href));
});

test('frisbee is ready to be played and every pose has a picture', () => {
  assert.deepEqual(Object.keys(SPORT_PARTS.frisbee), Object.keys(SPORT_PARTS.basket));
  assert.equal(SPORT_PARTS.frisbee.texts, frisbeeTexts);
  ['ready', 'hold', 'win', 'spin', 'shock', 'run'].forEach((pose) => assert.ok(existsSync(new URL(`../site/${frisbeeTexts.picture(pose)}`, import.meta.url)), pose));
});
