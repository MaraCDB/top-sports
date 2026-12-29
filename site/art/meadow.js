import { PARK, parkView } from '../sports/park.js';
import { INK } from '../sports/scene.js';
import { enterPark } from './sky.js';
import { paintOval, paintShape } from './treats.js';

const COLORS = { grass: '#84d150', rim: '#a2e36c', patch: '#8dd95a', blades: '#58ab45', sprig: '#5fb03f', heart: '#ffd34d' };
const PETALS = ['#ff9ec4', '#fff3ea', '#ff8f85'];
const EDGE = { height: 432, step: 10, rim: 7, line: 2 };
const MARGIN = 120;
const LAYERS = [
  { kinds: ['patch'], spacing: 210, from: 478, to: 612, least: 0.8, most: 1.3 },
  { kinds: ['tuft'], spacing: 96, isOnEdge: true, least: 0.7, most: 1 },
  { kinds: ['sprig'], spacing: 128, from: 456, to: 534, least: 0.8, most: 1.1 },
  { kinds: ['flower'], spacing: 236, from: 452, to: 474, least: 0.75, most: 0.9 },
  { kinds: ['tuft', 'flower'], spacing: 92, from: 598, to: 626, least: 1.1, most: 1.4 },
];

function chance(...seeds) {
  const value = Math.sin(seeds.reduce((total, seed, index) => total + seed * [127.1, 311.7, 74.7][index], 0)) * 43758.5453;
  return value - Math.floor(value);
}

/** The height of the upper edge of the meadow at `place` units from the start of the world: a gentle rise that never repeats. */
export const meadowEdge = (place) => EDGE.height + 4 * Math.sin(place / 118) + 2.5 * Math.sin(place / 47 + 1.3);

function thingsOf({ kinds, spacing, from, to, isOnEdge, least, most }, layer, camera, width) {
  const first = Math.floor((camera - MARGIN) / spacing);
  const last = Math.floor((camera + width + MARGIN) / spacing);
  return Array.from({ length: last - first + 1 }, (_, index) => {
    const slot = first + index;
    const place = (slot + 0.2 + 0.6 * chance(slot, layer, 0)) * spacing;
    return {
      kind: kinds[Math.abs(slot) % kinds.length],
      place,
      x: place - camera,
      y: isOnEdge ? meadowEdge(place) + 2 : from + (to - from) * chance(slot, layer, 1),
      size: least + (most - least) * chance(slot, layer, 2),
      petals: PETALS[Math.floor(chance(slot, layer, 3) * PETALS.length)],
    };
  });
}

/**
 * What grows on the meadow in sight when the camera is `camera` units from the start of the world, from the back to the
 * front. `place` is the spot in the world, which decides everything else; `x` and `y` are units on the screen of `parkView`.
 */
export function meadowThings(camera, view) {
  const { width } = parkView(view);
  const things = LAYERS.flatMap((layer, index) => thingsOf(layer, index, camera, width));
  const isFlat = ({ kind }) => kind === 'patch';
  return [...things.filter(isFlat), ...things.filter((thing) => !isFlat(thing)).sort((one, other) => one.y - other.y)];
}

const DRAWINGS = {
  patch(pen) {
    paintOval(pen, COLORS.patch, 0, 0, 78, 9);
  },
  tuft(pen) {
    paintOval(pen, COLORS.blades, 0, 0, 9, 2.5);
    paintShape(pen, COLORS.blades, () => {
      pen.moveTo(-9, 0);
      pen.quadraticCurveTo(-11, -6, -15, -9);
      pen.quadraticCurveTo(-8, -9, -5, -5);
      pen.quadraticCurveTo(-6, -12, -8, -16);
      pen.quadraticCurveTo(-1, -13, 0, -6);
      pen.quadraticCurveTo(2, -13, 7, -17);
      pen.quadraticCurveTo(5, -10, 5, -5);
      pen.quadraticCurveTo(9, -10, 14, -10);
      pen.quadraticCurveTo(10, -6, 9, 0);
    });
    pen.lineWidth = 1.7;
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    pen.strokeStyle = INK;
    pen.stroke();
  },
  sprig(pen) {
    pen.beginPath();
    [[-6, -5], [-1, -9], [5, -7]].forEach(([tip, height], index) => {
      pen.moveTo(index * 2 - 2, 0);
      pen.lineTo(tip, height);
    });
    pen.lineWidth = 1.8;
    pen.lineCap = 'round';
    pen.strokeStyle = COLORS.sprig;
    pen.stroke();
  },
  flower(pen, { petals }) {
    paintShape(pen, petals, () => {
      for (let petal = 0; petal < 5; petal += 1) {
        const turn = (petal * Math.PI * 2) / 5 - Math.PI / 2;
        const [across, down] = [Math.cos(turn), Math.sin(turn)];
        pen[petal ? 'lineTo' : 'moveTo'](across * 2 + down * 2, down * 2 - across * 2);
        pen.bezierCurveTo(across * 11 + down * 6, down * 11 - across * 6, across * 11 - down * 6, down * 11 + across * 6, across * 2 - down * 2, down * 2 + across * 2);
      }
      pen.closePath();
    }, 1.7);
    paintOval(pen, COLORS.heart, 0, 0, 2.4, 2.4);
  },
};

function traceEdge(pen, camera, width, drop) {
  const first = Math.floor(camera / EDGE.step) * EDGE.step;
  for (let place = first; place < camera + width + EDGE.step; place += EDGE.step) pen.lineTo(place - camera, meadowEdge(place) + drop);
}

/** Paints the meadow over the lower part of a canvas of `view` pixels, when the camera is `camera` units from the start of the world. */
export function drawMeadow(pen, view, camera) {
  const park = parkView(view);
  const fill = (color, drop) => paintShape(pen, color, () => {
    traceEdge(pen, camera, park.width, drop);
    pen.lineTo(park.width + EDGE.step, PARK.height);
    pen.lineTo(-EDGE.step, PARK.height);
    pen.closePath();
  });
  pen.save();
  enterPark(pen, park);
  fill(COLORS.rim, 0);
  fill(COLORS.grass, EDGE.rim);
  pen.beginPath();
  traceEdge(pen, camera, park.width, 0);
  pen.lineWidth = EDGE.line;
  pen.lineJoin = 'round';
  pen.strokeStyle = INK;
  pen.stroke();
  meadowThings(camera, view).forEach((thing) => {
    pen.save();
    pen.translate(thing.x, thing.y);
    pen.scale(thing.size, thing.size);
    DRAWINGS[thing.kind](pen, thing);
    pen.restore();
  });
  pen.restore();
}
