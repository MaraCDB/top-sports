import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawMeadow, meadowEdge, meadowThings } from '../site/art/meadow.js';
import { PARK_CORNER, drawTown, townTiles } from '../site/art/sky.js';
import { parkView } from '../site/sports/park.js';

const VIEWS = [[404, 824], [1050, 656], [844, 390], [360, 640]].map(([width, height]) => ({ width, height }));
const CAMERAS = [0, 0.3, 517.4, 2239.5, 48210.7];
const LARGEST_REACH = 78 * 1.3;

function createPen() {
  const calls = [];
  const pen = new Proxy({}, { get: (_, name) => (...args) => { calls.push({ name, args }); }, set: () => true });
  return { calls, pen };
}

const countOf = (calls, name) => calls.filter((call) => call.name === name).length;

test('the copies of the park corner follow one another over the whole width, never mirrored', () => {
  VIEWS.forEach((view) => {
    const { width } = parkView(view);
    [...CAMERAS, PARK_CORNER.width, PARK_CORNER.width + 0.01].forEach((distance) => {
      const tiles = townTiles(distance, view, PARK_CORNER);
      assert.ok(tiles[0].x < 1e-6 && tiles[0].x > -PARK_CORNER.width - 1e-6);
      assert.ok(tiles.at(-1).x + PARK_CORNER.width > width - 1e-6);
      assert.ok(tiles.every(({ isMirrored }) => !isMirrored));
      tiles.slice(1).forEach(({ x }, index) => assert.ok(Math.abs(x - tiles[index].x - PARK_CORNER.width) < 1e-6));
    });
  });
});

test('the park corner keeps its proportions, stands on the wall line and reaches behind the meadow', () => {
  VIEWS.forEach((view) => {
    const { pen, calls } = createPen();
    drawTown(pen, view, 'corner', 321.4, PARK_CORNER);
    const pictures = calls.filter(({ name }) => name === 'drawImage');
    assert.equal(pictures.length, townTiles(321.4, view, PARK_CORNER).length);
    pictures.forEach(({ args: [image, , top, , height] }) => {
      assert.equal(image, 'corner');
      assert.ok(Math.abs(top + height - 440) < 1e-6);
      assert.ok(Math.abs(PARK_CORNER.width / height - 1493 / 349) < 1e-6);
    });
    assert.equal(countOf(calls, 'save'), countOf(calls, 'restore'));
  });
  for (let place = 0; place < 20000; place += 7) assert.ok(meadowEdge(place) > 420 && meadowEdge(place) < 440);
});

test('the meadow covers the canvas from its edge to the bottom', () => {
  VIEWS.forEach((view) => CAMERAS.forEach((camera) => {
    const { pen, calls } = createPen();
    drawMeadow(pen, view, camera);
    const { width } = parkView(view);
    const spots = calls.slice(0, calls.findIndex(({ name }) => name === 'fill')).filter(({ name }) => name === 'lineTo').map(({ args }) => args);
    const edge = spots.slice(0, -2);
    assert.ok(edge[0][0] <= 0 && edge.at(-1)[0] >= width);
    edge.forEach(([x, y]) => assert.ok(Math.abs(y - meadowEdge(x + camera)) < 1e-6));
    assert.deepEqual(spots.slice(-2).map(([, y]) => y), [634, 634]);
    assert.ok(spots.at(-2)[0] >= width && spots.at(-1)[0] <= 0);
    assert.equal(countOf(calls, 'save'), countOf(calls, 'restore'));
  }));
});

test('what grows on the meadow moves with the camera and never changes', () => {
  VIEWS.forEach((view) => CAMERAS.forEach((camera) => {
    const { width } = parkView(view);
    const step = 37.3;
    const now = meadowThings(camera, view);
    const later = meadowThings(camera + step, view);
    const shared = now.filter(({ x }) => x - step > -LARGEST_REACH && x < width + LARGEST_REACH);
    assert.ok(shared.length > 5);
    assert.deepEqual(meadowThings(camera, view), now);
    shared.forEach((thing) => {
      const same = later.find(({ kind, place, y }) => kind === thing.kind && place === thing.place && y === thing.y);
      assert.ok(same && Math.abs(thing.x - same.x - step) < 1e-6);
      assert.deepEqual([same.size, same.petals], [thing.size, thing.petals]);
    });
  }));
});

test('things enter and leave the meadow out of sight', () => {
  VIEWS.forEach((view) => {
    const { width } = parkView(view);
    const step = 4;
    let before = meadowThings(0, view);
    for (let camera = step; camera < 3000; camera += step) {
      const now = meadowThings(camera, view);
      const isIn = (list, { kind, place }) => list.some((thing) => thing.kind === kind && thing.place === place);
      now.filter((thing) => !isIn(before, thing)).forEach(({ x }) => assert.ok(x > width + LARGEST_REACH - step));
      before.filter((thing) => !isIn(now, thing)).forEach(({ x }) => assert.ok(x < step - LARGEST_REACH));
      before = now;
    }
  });
});

test('only faint grass grows where the dog runs', () => {
  VIEWS.forEach((view) => CAMERAS.forEach((camera) => {
    const inTheWay = meadowThings(camera, view).filter(({ y }) => y > 480 && y < 590);
    assert.ok(inTheWay.every(({ kind }) => kind === 'patch' || kind === 'sprig'));
  }));
});
