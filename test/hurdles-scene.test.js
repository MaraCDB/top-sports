import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { MELTED_COLORS } from '../site/art/treats.js';
import { STEP } from '../site/rules.js';
import { TRACK, createMatch } from '../site/sports/hurdles/match.js';
import { hurdlesTexts } from '../site/sports/hurdles/rules.js';
import { drawScene, loadPictures } from '../site/sports/hurdles/scene.js';
import { SPORT_PARTS } from '../site/sports/index.js';
import { parkView } from '../site/sports/park.js';

globalThis.Path2D = class {
  constructor(outline) {
    this.outline = outline;
  }
};

const SIZES = [[404, 824], [392, 800], [1050, 656], [998, 614], [390, 844], [844, 390], [360, 574], [844, 326]];
const VIEWS = SIZES.map(([width, height]) => ({ width, height, isWide: width > height }));
const [TALL_VIEW] = VIEWS;
const PICTURES = { town: 'town', runner: 'runner' };
const RIVALS = { easy: 'turtle', medium: 'cat', hard: 'rabbit' };
const REACH = { left: 25, right: 35 };
const PEEL_COLOR = '#8a5a3c';
const PARROT_HEIGHT = 31;
const PET_UNITS = 275;
const PET_HEIGHT = 58;
const FRAME_WIDTH = 240;
const CONE_COLOR = '#ff7a2f';
const BALLOON_COLOR = '#f8708c';
const COATS = { dog: '#f4d7a4', cat: '#ff9d4d', rabbit: '#fff4ec', hamster: '#f2b266', turtle: '#9bd45f' };
const LANES = { runner: 545, rival: 499, rivalShift: 40, rivalScale: 0.8 };

const multiply = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
const MOVES = {
  translate: (x, y) => [1, 0, 0, 1, x, y],
  scale: (x, y) => [x, 0, 0, y, 0, 0],
  rotate: (angle) => [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0],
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
    return name === 'createLinearGradient' ? { addColorStop() {} } : undefined;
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

function paint(state, { view = TALL_VIEW, isCalm = false, hasTreat = false, pictures = PICTURES } = {}) {
  const { pen, calls } = createPen();
  drawScene(pen, view, state, { isCalm, hasTreat, pictures });
  return calls;
}

const callsTo = (calls, name) => calls.filter((call) => call.name === name);
const picturesDrawn = (calls, image) => callsTo(calls, 'drawImage').filter(({ args }) => args[0] === image);
const fillsOf = (calls, color) => callsTo(calls, 'fill').filter(({ fillStyle }) => fillStyle === color);
const hasFill = (calls, color) => fillsOf(calls, color).length > 0;
const petsOfHeight = (calls, height) => callsTo(calls, 'scale').filter(({ args }) => Math.abs(args[0] - height / PET_UNITS) < 1e-9);
const frameOf = (calls) => picturesDrawn(calls, 'runner')[0].args[1] / FRAME_WIDTH;
const angleOf = ({ matrix }) => Math.atan2(matrix[1], matrix[0]);

function placeOf({ matrix }) {
  const { scale, top } = parkView(TALL_VIEW);
  return { x: matrix[4] / scale, y: matrix[5] / scale + top };
}

function assertNear(actual, expected, label) {
  assert.ok(Math.abs(actual - expected) < 1e-6, `${label}: ${actual} instead of ${expected}`);
}

const start = (settings) => createMatch({ mode: 'stages', stage: 0, random: () => 0.5, isCalm: false, hasTreat: false, emit() {}, ...settings });

function stateOf({ settings, race, ...changes } = {}) {
  const { state } = start(settings);
  Object.assign(state, { phase: 'running', pose: 'run' }, changes);
  Object.assign(state.race, { x: 1000, time: 3, obstacles: [] }, race);
  return state;
}

const obstacle = (kind, ahead, changes) => ({ kind, who: null, x: 1000 + ahead, width: 30, height: 44, speed: 0, gap: 0, hitAt: null, ...changes });
const raceState = (difficulty, ahead, changes) =>
  stateOf({ settings: { mode: 'race', stage: undefined, difficulty }, race: { rival: { who: RIVALS[difficulty], seconds: 30, x: 1000 + ahead }, finish: 3000, ...changes } });

const CROSSINGS = {
  animal: ['dog', 'cat', 'rabbit', 'hamster', 'turtle'],
  rolling: ['basketball', 'football', 'watermelon', 'doughnut', 'paper'],
};
const crossing = Object.entries(CROSSINGS).flatMap(([kind, names]) => names.map((who) => ({ kind, who })));
const everyObstacle = [...['cone', 'hurdle', 'tyres', 'puddle', 'banana'].map((kind) => ({ kind })), ...crossing];
const slips = ['slide', 'sit', 'rise'].map((part) => stateOf({ pose: 'slip', slip: { part, along: 0.4 } }));

const EVERY_STATE = [
  ...['ready', 'cheering', 'over'].map((phase) => stateOf({ phase, pose: phase === 'ready' ? 'ready' : 'happy' })),
  ...['up', 'down'].map((pose) => stateOf({ pose, race: { y: 80 } })),
  stateOf({ pose: 'stumble', race: { stumbledAt: 2.8 } }),
  stateOf({ race: { finish: 1090, time: 6 } }),
  stateOf({ race: { time: 17 } }),
  stateOf({ settings: { mode: 'minutes', difficulty: 'easy' } }),
  ...slips,
  ...everyObstacle.flatMap(({ kind, who }) => [null, 2.8].map((hitAt) => stateOf({ race: { obstacles: [obstacle(kind, -60, { who, hitAt }), obstacle(kind, 90, { who, hitAt })] } }))),
  ...Object.keys(RIVALS).map((difficulty) => raceState(difficulty, 60, { boost: 0.3, boosted: { at: 2.8, strength: 0.9 }, obstacles: everyObstacle.map(({ kind, who }, index) => obstacle(kind, index * 40, { who })) })),
];

test('the run is drawn in every state, with and without pictures, and the state is left alone', () => {
  for (const view of [TALL_VIEW, VIEWS[5]]) {
    for (const options of [{}, { hasTreat: true }, { isCalm: true }, { pictures: {} }]) {
      EVERY_STATE.forEach((state) => {
        const before = structuredClone(state);
        const calls = paint(state, { view, ...options });
        assert.deepEqual(state, before);
        assert.equal(callsTo(calls, 'save').length, callsTo(calls, 'restore').length);
        assert.equal(callsTo(calls, 'drawImage').length > 0, !options.pictures);
        calls.forEach(({ name, args }) => args.forEach((value) => assert.ok(typeof value !== 'number' || Number.isFinite(value), `${name} ${args}`)));
      });
    }
  }
});

test('the rival is whole inside the screen when it is furthest behind and furthest ahead, in every size', () => {
  VIEWS.forEach((view) => {
    const { scale, top } = parkView(view);
    Object.keys(RIVALS).forEach((difficulty) => {
      [-58, 215].forEach((ahead) => {
        const x = TRACK.runnerX + ahead;
        const calls = paint(raceState(difficulty, ahead), { view });
        const isPlaced = ({ name, matrix }) => name === 'fill' && Math.abs(matrix[4] - x * scale) < 1e-6 && Math.abs(matrix[5] - (499 - top) * scale) < 1e-6;
        assert.ok(calls.some(isPlaced), `${RIVALS[difficulty]} at ${ahead}`);
        assert.ok((x - REACH.left) * scale > 0 && (x + REACH.right) * scale < view.width);
      });
    });
  });
});

test('the park scrolls slower than the track, and stands still with reduced motion', () => {
  const townAt = (x, isCalm) => picturesDrawn(paint(stateOf({ race: { x } }), { isCalm }), 'town')[0].matrix[4];
  const { scale } = parkView(TALL_VIEW);
  assert.ok(Math.abs(townAt(100, false) - townAt(200, false) - 35 * scale) < 1e-6);
  assert.equal(townAt(100, true), townAt(200, true));
});

test('with reduced motion nothing flies over the track, no streaks are drawn and the stumble has one frame', () => {
  const flying = stateOf({ race: { time: 17 } });
  assert.ok(hasFill(paint(flying), BALLOON_COLOR));
  assert.ok(!hasFill(paint(flying, { isCalm: true }), BALLOON_COLOR));
  const hasStreaks = (calls) => callsTo(calls, 'stroke').some(({ strokeStyle }) => strokeStyle === '#ffd23f');
  const boosted = raceState('easy', 60, { boost: 0.3 });
  assert.ok(hasStreaks(paint(boosted)));
  assert.ok(!hasStreaks(paint(boosted, { isCalm: true })));
  const framesOf = (isCalm) => new Set([2.98, 2.8].map((stumbledAt) => picturesDrawn(paint(stateOf({ pose: 'stumble', race: { stumbledAt } }), { isCalm }), 'runner')[0].args[1]));
  assert.equal(framesOf(false).size, 2);
  assert.equal(framesOf(true).size, 1);
});

test('the parrot is half as tall as an obstacle that crosses', () => {
  const scales = paint(stateOf({ race: { time: 6 } })).filter(({ name, args }) => name === 'scale' && args[0] === args[1]).map(({ args }) => args[0]);
  assert.ok(scales.some((scale) => Math.abs(scale - PARROT_HEIGHT / PET_UNITS) < 1e-9));
});

test('the runner rises from the track as high as her jump', () => {
  [0, 80].forEach((y) => {
    const { x, y: feet } = placeOf(picturesDrawn(paint(stateOf({ pose: 'up', race: { y } })), 'runner')[0]);
    assertNear(x, TRACK.runnerX, 'across');
    assertNear(feet, LANES.runner - y, `feet in a jump of ${y}`);
  });
});

test('every pose has its frame, and a stride goes through eight of them in order', () => {
  const poses = { ready: 12, up: 8, down: 9, stumble: 10, happy: 13 };
  Object.entries(poses).forEach(([pose, frame]) => assert.equal(frameOf(paint(stateOf({ pose, race: { stumbledAt: 2.95 } }))), frame, pose));
  const strideStart = 1180;
  const frames = Array.from({ length: 9 }, (_, index) => frameOf(paint(stateOf({ race: { x: strideStart + (index + 0.5) * 14.75 } }))));
  assert.deepEqual(frames, [0, 1, 2, 3, 4, 5, 6, 7, 0]);
});

test('an obstacle is drawn where it is hit, from one side of the screen to the other', () => {
  [-121, -20, 90, 290].forEach((ahead) => {
    const cones = fillsOf(paint(stateOf({ race: { obstacles: [obstacle('cone', ahead)] } })), CONE_COLOR);
    assert.ok(cones.length > 0, `cone at ${ahead}`);
    cones.map(placeOf).forEach(({ x, y }) => {
      assertNear(x, TRACK.runnerX + ahead + 15, 'middle of the cone');
      assertNear(y, LANES.runner, 'foot of the cone');
    });
  });
});

test('an obstacle that is hit falls on its side', () => {
  const angleAfter = (hitAt) => angleOf(fillsOf(paint(stateOf({ race: { obstacles: [obstacle('cone', 90, { hitAt })] } })), CONE_COLOR)[0]);
  assert.equal(angleAfter(null), 0);
  assert.ok(angleAfter(2.85) > 0.1 && angleAfter(2.85) < Math.PI / 2 - 0.1);
  assertNear(angleAfter(2), Math.PI / 2, 'angle of a fallen cone');
});

test('the peel is gone from the track after the slip', () => {
  const hasPeel = (hitAt) => hasFill(paint(stateOf({ race: { obstacles: [obstacle('banana', 90, { hitAt })] } })), PEEL_COLOR);
  assert.deepEqual([null, 1].map(hasPeel), [true, false]);
});

test('the animal that crosses is the one of the course, in front of the runner only once passed', () => {
  CROSSINGS.animal.forEach((who) => {
    const calls = paint(stateOf({ race: { obstacles: [obstacle('animal', 90, { who })] } }));
    assert.deepEqual(Object.keys(COATS).filter((animal) => hasFill(calls, COATS[animal])), [who]);
  });
  const isInFront = (ahead) => {
    const calls = paint(stateOf({ race: { obstacles: [obstacle('animal', ahead, { who: 'dog' })] } }));
    return calls.indexOf(fillsOf(calls, COATS.dog)[0]) > calls.indexOf(picturesDrawn(calls, 'runner')[0]);
  };
  assert.deepEqual([90, -80].map(isInFront), [false, true]);
});

test('the lines of the rolling things have flat ends', () => {
  const countRoundEnds = (obstacles) => callsTo(paint(stateOf({ race: { obstacles } })), 'stroke').filter(({ lineCap }) => lineCap === 'round').length;
  CROSSINGS.rolling.forEach((who) => assert.equal(countRoundEnds([obstacle('rolling', 90, { who })]), countRoundEnds([]), who));
});

test('the rival has the same obstacles in its lane, always standing, with a hurdle where someone crosses', () => {
  const calls = paint(raceState('easy', 60, { obstacles: [obstacle('cone', 90, { hitAt: 2 }), obstacle('animal', 190, { who: 'dog' })] }));
  const [cone] = fillsOf(calls, CONE_COLOR);
  const hurdles = fillsOf(calls, '#ee3b2b');
  assert.equal(hurdles.length, 1);
  [[cone, 90], [hurdles[0], 190]].forEach(([drawn, ahead]) => {
    const { x, y } = placeOf(drawn);
    assertNear(x, TRACK.runnerX + ahead + 15 + LANES.rivalShift, 'middle in the lane of the rival');
    assertNear(y, LANES.rival, 'foot in the lane of the rival');
    assert.equal(angleOf(drawn), 0);
  });
});

test('the rival rises over the obstacles of its lane and runs on the ground between them', () => {
  const liftAt = (ahead, height) => {
    const calls = paint(raceState('medium', ahead, { obstacles: [obstacle('tyres', 60, { width: 40, height })] }));
    return LANES.rival - placeOf(petsOfHeight(calls, PET_HEIGHT)[0]).y;
  };
  const middle = 60 + 20 + LANES.rivalShift;
  [30, 74].forEach((height) => {
    [-16, 0, 16].forEach((offset) => assert.ok(liftAt(middle + offset, height) > height * LANES.rivalScale, `${offset} from the middle, ${height} high`));
  });
  [-58, 215].forEach((ahead) => assertNear(liftAt(ahead, 74), 0, 'lift between obstacles'));
});

test('the bar of the race is 96 pixels from the top, with the runner and the rival where they are on the course', () => {
  VIEWS.forEach((view) => {
    [-58, 215].forEach((ahead) => {
      const calls = paint(raceState('hard', ahead), { view });
      const length = view.width - 80;
      const bar = callsTo(calls, 'roundRect').find(({ args }) => args[2] === length);
      assert.ok(bar, `bar in ${view.width}x${view.height}`);
      assert.deepEqual(bar.args.slice(0, 4), [34, 92, length, 8]);
      [1, 0, 0, 1, 0, 0].forEach((value, index) => assertNear(bar.matrix[index], value, 'pixels of the canvas'));
      const [, smallRunner] = picturesDrawn(calls, 'runner');
      const [smallRival] = petsOfHeight(calls, 27);
      assertNear(smallRunner.matrix[4], 34 + (length * 1000) / 3000, 'runner on the bar');
      assertNear(smallRival.matrix[4], 34 + (length * (1000 + ahead)) / 3000, 'rival on the bar');
    });
  });
});

test('the finish flag stands on the finish line once it is in sight', () => {
  const polesAt = (finish) => callsTo(paint(stateOf({ race: { finish } })), 'roundRect').filter(({ args }) => args[1] === 330).map(({ args }) => args[0]);
  assert.deepEqual(polesAt(1090), [TRACK.runnerX + 90 - 3]);
  assert.deepEqual(polesAt(3000), []);
});

test('a boost is told for a moment during the race, and its words stand still with reduced motion', () => {
  const wordsOf = (boosted, { isCalm, ...changes } = {}) =>
    callsTo(paint(Object.assign(raceState('easy', 60, { boosted }), changes), { isCalm }), 'fillText').map(({ args: [text, , y] }) => ({ text, y }));
  const textsOf = (...settings) => wordsOf(...settings).map(({ text }) => text);
  assert.deepEqual(textsOf({ at: 2.8, strength: 0.9 }), ['Super scatto!']);
  assert.deepEqual(textsOf({ at: 2.8, strength: 0.5 }), ['Scatto!']);
  assert.deepEqual(textsOf({ at: 2, strength: 0.9 }), []);
  assert.deepEqual(textsOf(null), []);
  assert.deepEqual(textsOf({ at: 2.8, strength: 0.9 }, { phase: 'cheering' }), []);
  const heights = (isCalm) => [2.9, 2.4].map((at) => wordsOf({ at, strength: 0.5 }, { isCalm })[0].y);
  const [early, late] = heights(false);
  assert.ok(late < early);
  assert.equal(new Set(heights(true)).size, 1);
});

test('nothing flies over the track during the final cheer', () => {
  assert.ok(!hasFill(paint(stateOf({ phase: 'cheering', pose: 'happy', race: { time: 17 } })), BALLOON_COLOR));
});

function bumpInto(kind) {
  const match = start();
  match.press();
  const { race } = match.state;
  race.next = race.obstacles.findIndex((each) => each.kind === kind);
  race.x = race.obstacles[race.next].x - 30;
  while (race.hits === 0) match.update(STEP);
  return match;
}

test('after a banana the match shows the three parts of the slip, then the run', () => {
  const match = bumpInto('banana');
  const parts = new Set();
  while (match.state.slip) {
    assert.equal(match.state.pose, 'slip');
    parts.add(match.state.slip.part);
    match.update(STEP);
  }
  assert.deepEqual([...parts], ['slide', 'sit', 'rise']);
  assert.equal(match.state.pose, 'run');
});

test('after a cone the runner stumbles for two thirds of a second, then runs', () => {
  const match = bumpInto('cone');
  let seconds = 0;
  while (match.state.pose === 'stumble') {
    seconds += STEP;
    match.update(STEP);
  }
  assert.equal(match.state.pose, 'run');
  assert.ok(Math.abs(seconds - 0.675) < 2 * STEP, `${seconds}`);
});

test('the treat turns obstacles, puddles and drops into ice cream, never the peel', () => {
  const cone = stateOf({ race: { obstacles: [obstacle('cone', 90)] } });
  const puddle = stateOf({ race: { obstacles: [obstacle('puddle', -10, { hitAt: 2.8 })] } });
  const banana = stateOf({ race: { obstacles: [obstacle('banana', 90)] } });
  assert.deepEqual([false, true].map((hasTreat) => hasFill(paint(cone, { hasTreat }), CONE_COLOR)), [true, false]);
  assert.deepEqual([false, true].map((hasTreat) => hasFill(paint(puddle, { hasTreat }), '#3f9fe0')), [true, false]);
  assert.deepEqual([false, true].map((hasTreat) => hasFill(paint(puddle, { hasTreat }), '#5fb8f2')), [true, false]);
  MELTED_COLORS.forEach((color) => assert.ok(hasFill(paint(puddle, { hasTreat: true }), color)));
  assert.deepEqual([false, true].map((hasTreat) => hasFill(paint(banana, { hasTreat }), PEEL_COLOR)), [true, true]);
});

test('the treat changes the words of two bumps and nothing of the course', () => {
  hurdlesTexts.stages.forEach((_, stage) => {
    const [plain, treat] = [false, true].map((hasTreat) => start({ stage, hasTreat }));
    assert.deepEqual(treat.state, plain.state);
    assert.equal(treat.message(), plain.message());
  });
  const messageAfter = (kind, hasTreat) => {
    const match = start({ stage: 2, hasTreat });
    match.press();
    const { race } = match.state;
    race.next = race.obstacles.findIndex((each) => each.kind === kind);
    race.x = race.obstacles[race.next].x - 30;
    for (let count = 0; count < 60; count += 1) match.update(STEP);
    return match.message();
  };
  assert.deepEqual(['tyres', 'puddle', 'hurdle'].map((kind) => messageAfter(kind, true)), [
    'Patatrac! Per la coppa tieni premuto', 'Splash! Per il gelato sciolto tieni premuto', "Ops, l'ostacolo! Continua a correre",
  ]);
  assert.deepEqual(['tyres', 'puddle'].map((kind) => messageAfter(kind, false)), ['Patatrac! Per le gomme tieni premuto', 'Splash! Per le pozzanghere tieni premuto']);
});

test('the clock of the sky moves before the start too', () => {
  const match = start();
  match.update(STEP);
  assert.equal(match.state.phase, 'ready');
  assert.equal(match.state.time, STEP);
  assert.equal(match.state.race.time, 0);
});

test('the hurdles pictures are all there, and one that fails is undefined', async () => {
  const asked = [];
  globalThis.Image = class {
    set src(address) {
      asked.push(new URL(address));
      queueMicrotask(() => (address.endsWith('runner.webp') ? this.onerror() : this.onload()));
    }
  };
  const pictures = await loadPictures();
  delete globalThis.Image;
  assert.deepEqual(Object.keys(pictures), Object.keys(PICTURES));
  assert.deepEqual(Object.values(pictures).map(Boolean), [true, false]);
  asked.forEach((address) => assert.ok(existsSync(address), address.href));
});

test('hurdles is ready to be played and every pose has a picture', () => {
  assert.deepEqual(Object.keys(SPORT_PARTS.hurdles), Object.keys(SPORT_PARTS.basket));
  assert.equal(SPORT_PARTS.hurdles.texts, hurdlesTexts);
  ['ready', 'hold', 'win', 'spin', 'shock', 'run'].forEach((pose) => assert.ok(existsSync(new URL(`../site/${hurdlesTexts.picture(pose)}`, import.meta.url)), pose));
});
