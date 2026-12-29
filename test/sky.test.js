import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawSky, drawTown, parkView, skyThings, townTiles } from '../site/art/sky.js';

const VIEWS = [[404, 824], [1050, 656], [390, 844], [844, 390], [360, 520]].map(([width, height]) => ({ width, height }));
const TILE = (757 * 440) / 824;
const CLOUD_WIDTHS = { big: 286, long: 252, small: 124 };
const BANNER_END = 93;
const PROPELLER = 38.5;
const STEP = 0.5;
const MOMENTS = Array.from({ length: 1600 }, (_, index) => index * STEP);

function createPen() {
  const calls = [];
  const stops = [];
  const pen = new Proxy({}, {
    get: (_, name) => (...args) => {
      calls.push({ name, args });
      return { addColorStop: (...stop) => stops.push(stop) };
    },
    set: () => true,
  });
  return { calls, stops, pen };
}

const countOf = (calls, name) => calls.filter((call) => call.name === name).length;

test('the world keeps its bottom at 634 and shows at least 390 by 610 units', () => {
  VIEWS.forEach((view) => {
    const { scale, width, height, top } = parkView(view);
    assert.ok(width > 390 - 1e-6 && height > 610 - 1e-6);
    assert.ok(Math.abs(top + height - 634) < 1e-6);
    assert.ok(Math.abs(width * scale - view.width) < 1e-6 && Math.abs(height * scale - view.height) < 1e-6);
  });
});

test('the sun never moves and stays whole above the roofs', () => {
  VIEWS.forEach((view) => {
    const { top, width } = parkView(view);
    const { sun } = skyThings(0, view, false);
    MOMENTS.forEach((time) => assert.deepEqual(skyThings(time, view, false).sun, sun));
    assert.ok(sun.x - sun.radius > 0 && sun.x + sun.radius < width);
    assert.ok(sun.y - sun.radius > top && sun.y + sun.radius < (340 / 824) * 440);
  });
});

test('the plane always flies to the right and comes back from beyond the left side', () => {
  VIEWS.forEach((view) => {
    const { width } = parkView(view);
    let returns = 0;
    MOMENTS.slice(1).forEach((time) => {
      const before = skyThings(time - STEP, view, false).plane;
      const { x, scale, direction } = skyThings(time, view, false).plane;
      assert.equal(direction, 1);
      if (x > before.x) {
        assert.ok(Math.abs(x - before.x - 25 * STEP) < 1e-6);
        return;
      }
      returns += 1;
      assert.ok(before.x - BANNER_END * scale > width);
      assert.ok(x + PROPELLER * scale < 25 * STEP);
    });
    assert.ok(returns > 0);
  });
});

test('the clouds drift at 4 to 8 units a second and come back from out of sight', () => {
  VIEWS.forEach((view) => {
    const { width } = parkView(view);
    let returns = 0;
    MOMENTS.slice(1).forEach((time) => {
      const before = skyThings(time - STEP, view, false).clouds;
      skyThings(time, view, false).clouds.forEach(({ kind, x, scale }, index) => {
        const step = x - before[index].x;
        if (step > 0) {
          assert.ok(step >= 4 * STEP - 1e-6 && step <= 8 * STEP + 1e-6);
          return;
        }
        returns += 1;
        assert.ok(before[index].x > width - 8 * STEP);
        assert.ok(x + CLOUD_WIDTHS[kind] * scale < 8 * STEP);
      });
    });
    assert.ok(returns > 0);
  });
});

test('with reduced motion nothing moves and the whole plane is in sight', () => {
  VIEWS.forEach((view) => {
    const { width } = parkView(view);
    const still = skyThings(0, view, true);
    [1, 37.5, 400].forEach((time) => assert.deepEqual(skyThings(time, view, true), still));
    const { x, scale } = still.plane;
    assert.ok(x - BANNER_END * scale > 0 && x + PROPELLER * scale < width);
  });
});

test('the copies of the town cover the whole width and every other one is mirrored', () => {
  VIEWS.forEach((view) => {
    const { width } = parkView(view);
    [0, 0.3, 200.7, TILE, TILE + 0.01, 5000.5, 123456.7].forEach((distance) => {
      const tiles = townTiles(distance, view);
      assert.ok(tiles[0].x < 1e-6 && tiles[0].x > -TILE - 1e-6);
      assert.ok(tiles.at(-1).x + TILE > width - 1e-6);
      tiles.slice(1).forEach(({ x, isMirrored }, index) => {
        assert.ok(Math.abs(x - tiles[index].x - TILE) < 1e-6);
        assert.equal(isMirrored, !tiles[index].isMirrored);
      });
    });
    assert.equal(townTiles(0, view)[0].isMirrored, false);
    assert.equal(townTiles(TILE + 1, view)[0].isMirrored, true);
  });
});

test('the sky covers the whole canvas with its six colours and leaves the pen as it was', () => {
  VIEWS.forEach((view) => {
    const { pen, calls, stops } = createPen();
    drawSky(pen, view, { time: 12, isCalm: false });
    const { width, height, top } = parkView(view);
    assert.deepEqual(calls.find(({ name }) => name === 'fillRect').args, [0, top, width, height]);
    assert.deepEqual(stops.map(([place, color]) => [Math.round(place * 824), color]), [
      [5, '#4cbee5'], [100, '#4ac1e8'], [200, '#51c2e7'], [300, '#83d9f5'], [360, '#a1e2f3'], [400, '#b0e9fa'],
    ]);
    assert.equal(countOf(calls, 'save'), countOf(calls, 'restore'));
  });
});

test('the town is drawn once for each copy, down to the wall', () => {
  VIEWS.forEach((view) => {
    const { pen, calls } = createPen();
    drawTown(pen, view, 'town', 321.4);
    const pictures = calls.filter(({ name }) => name === 'drawImage');
    assert.equal(pictures.length, townTiles(321.4, view).length);
    pictures.forEach(({ args: [image, , top, , height] }) => assert.deepEqual([image, top, height], ['town', 0, 440]));
    assert.equal(countOf(calls, 'save'), countOf(calls, 'restore'));
  });
});
