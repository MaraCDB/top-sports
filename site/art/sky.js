import { FULL, INK } from '../sports/scene.js';
import { paintShape } from './treats.js';

const WORLD = { height: 634, wall: 440, leastWidth: 390, leastHeight: 610 };
const TOWN = { width: 757, height: 824, roofs: 340 };
const UNITS = WORLD.wall / TOWN.height;
const TILE = TOWN.width * UNITS;
const COLORS = [[5, '#4cbee5'], [100, '#4ac1e8'], [200, '#51c2e7'], [300, '#83d9f5'], [360, '#a1e2f3'], [400, '#b0e9fa']];
const SIZE = { sky: 230, least: 1, most: 1.4 };
const SUN = { place: 0.27, height: 0.42, radius: 36, rays: 12, outline: 67 };

const CLOUDS = {
  big: {
    width: 286,
    height: 109,
    body: '#d4f2fb',
    light: '#ffffff',
    lumps: [[75, 76, 30], [146, 57, 53], [218, 75, 29]],
    base: [5, 77, 276, 32],
    traceLight(pen) {
      pen.moveTo(0, -5);
      pen.lineTo(0, 95);
      pen.quadraticCurveTo(38, 104, 64, 88);
      pen.quadraticCurveTo(88, 106, 110, 86);
      pen.quadraticCurveTo(122, 80, 132, 87);
      pen.quadraticCurveTo(142, 66, 166, 65);
      pen.quadraticCurveTo(188, 66, 193, 81);
      pen.quadraticCurveTo(232, 88, 233, 50);
      pen.lineTo(233, -5);
    },
  },
  long: {
    width: 252,
    height: 91,
    body: '#d4f2fb',
    light: '#ffffff',
    lumps: [[45, 62, 18], [90, 46, 41], [147, 57, 29], [185, 66, 25]],
    base: [5, 65, 242, 26],
    traceLight(pen) {
      pen.moveTo(75, -5);
      pen.lineTo(75, 8);
      pen.bezierCurveTo(55, 25, 64, 60, 94, 62);
      pen.quadraticCurveTo(104, 62, 113, 58);
      pen.quadraticCurveTo(124, 78, 146, 78);
      pen.quadraticCurveTo(162, 78, 171, 69);
      pen.quadraticCurveTo(192, 82, 216, 82);
      pen.quadraticCurveTo(236, 82, 252, 74);
      pen.lineTo(252, -5);
    },
  },
  small: {
    width: 124,
    height: 45,
    body: '#d9f3fc',
    light: '#eefaff',
    lumps: [[36, 30, 15], [62, 24, 20], [90, 30, 15]],
    base: [5, 30, 114, 15],
    traceLight(pen) {
      pen.moveTo(0, -5);
      pen.lineTo(0, 38);
      pen.quadraticCurveTo(24, 42, 42, 35);
      pen.quadraticCurveTo(62, 44, 78, 34);
      pen.quadraticCurveTo(98, 42, 124, 34);
      pen.lineTo(124, -5);
    },
  },
};
const CLOUD_SCALE = 0.48;
const LANES = [
  { kinds: ['small'], bottom: 0.2, speed: 4, spacing: 300, start: 0.55 },
  { kinds: ['small', 'big'], bottom: 0.96, speed: 5.5, spacing: 260, start: 0.8 },
  { kinds: ['long', 'small'], bottom: 0.7, speed: 7, spacing: 330, start: 0.4 },
];

const wrap = (value, span) => ((value % span) + span) % span;

/**
 * The world shared by the hurdles run and frisbee on a canvas of the given size in pixels: `scale` is pixels per unit,
 * `width` and `height` the units in sight, `top` the height of the upper edge. The wall is at 440, the bottom at 634.
 */
export function parkView({ width, height }) {
  const scale = Math.min(width / WORLD.leastWidth, height / WORLD.leastHeight);
  return { scale, width: width / scale, height: height / scale, top: WORLD.height - height / scale };
}

function cloudsIn({ kinds, bottom, speed, spacing, start }, time, { width, size, heightAt }) {
  const scale = CLOUD_SCALE * size;
  const widest = Math.max(...kinds.map((kind) => CLOUDS[kind].width)) * scale;
  const span = width + widest;
  const count = Math.max(1, Math.round(span / spacing / size));
  return Array.from({ length: count }, (_, index) => ({
    kind: kinds[index % kinds.length],
    x: wrap((start + index / count) * span + speed * time, span) - widest,
    y: heightAt(bottom),
    scale,
  }));
}

/**
 * Where things are in the sky after `time` seconds, in world units: the centre of the sun and the lower left corner of
 * each cloud.
 */
export function skyThings(time, view, isCalm) {
  const { width, top } = parkView(view);
  const sky = TOWN.roofs * UNITS - top;
  const size = Math.min(SIZE.most, Math.max(SIZE.least, sky / SIZE.sky));
  const heightAt = (place) => top + place * sky;
  const moment = isCalm ? 0 : time;
  return {
    sun: { x: SUN.place * width, y: heightAt(SUN.height), radius: SUN.radius * size },
    clouds: LANES.flatMap((lane) => cloudsIn(lane, moment, { width, size, heightAt })),
  };
}

function traceRays(pen) {
  const turn = FULL / SUN.rays;
  const spot = (angle, reach) => [Math.cos(angle) * reach, Math.sin(angle) * reach];
  pen.moveTo(...spot(0.16, SUN.outline));
  for (let ray = 0; ray < SUN.rays; ray += 1) {
    const angle = 0.16 + ray * turn;
    pen.bezierCurveTo(...spot(angle + turn * 0.12, 43), ...spot(angle + turn * 0.7, 41), ...spot(angle + turn, SUN.outline));
  }
  pen.closePath();
}

function traceGlasses(pen) {
  pen.moveTo(-43, -1);
  pen.lineTo(-31, -11);
  pen.quadraticCurveTo(-12, -18, 6, -14);
  pen.quadraticCurveTo(22, -21, 40, -20);
  pen.lineTo(41, -14);
  pen.bezierCurveTo(39, 10, 14, 10, 10, -6);
  pen.quadraticCurveTo(6, -11, 2, -7);
  pen.bezierCurveTo(1, 14, -28, 14, -30, -5);
  pen.lineTo(-42, 2);
  pen.closePath();
}

function drawSun(pen, { x, y, radius }) {
  pen.save();
  pen.translate(x, y);
  pen.scale(radius / SUN.outline, radius / SUN.outline);
  paintShape(pen, '#fdb83e', () => traceRays(pen), 2.6);
  paintShape(pen, '#f9b934', () => pen.arc(0, 0, 41, 0, FULL));
  pen.save();
  pen.clip();
  paintShape(pen, '#ffe33d', () => pen.arc(-4, -5, 41, 0, FULL));
  pen.restore();
  pen.beginPath();
  pen.arc(0, 0, 41, 0, FULL);
  pen.lineWidth = 2.6;
  pen.strokeStyle = INK;
  pen.stroke();
  paintShape(pen, '#fff6c2', () => pen.ellipse(-22, -26, 8, 4, -0.75, 0, FULL));
  paintShape(pen, INK, () => traceGlasses(pen), 1.5);
  [[-20, 3], [-14, 4], [18, -2], [24, -2]].forEach(([left, bottom]) => {
    pen.beginPath();
    pen.moveTo(left, bottom);
    pen.lineTo(left + 6, bottom - 13);
    pen.lineWidth = 3;
    pen.strokeStyle = '#7c83b4';
    pen.stroke();
  });
  pen.beginPath();
  pen.moveTo(-2, 14);
  pen.quadraticCurveTo(7, 24, 16, 12);
  pen.lineWidth = 3;
  pen.lineCap = 'round';
  pen.strokeStyle = INK;
  pen.stroke();
  pen.restore();
}

function drawCloud(pen, { kind, x, y, scale }) {
  const { height, body, light, lumps, base, traceLight } = CLOUDS[kind];
  const [, , , thickness] = base;
  const shoulder = { x: thickness * 1.5, y: thickness * 0.6 };
  const foot = { x: thickness * 0.9, y: thickness * 0.4 };
  pen.save();
  pen.translate(x, y);
  pen.scale(scale, scale);
  pen.translate(0, -height);
  paintShape(pen, body, () => {
    pen.roundRect(...base, [shoulder, shoulder, foot, foot]);
    lumps.forEach(([centre, middle, radius]) => {
      pen.moveTo(centre + radius, middle);
      pen.arc(centre, middle, radius, 0, FULL);
    });
  });
  pen.clip();
  paintShape(pen, light, () => traceLight(pen));
  pen.restore();
}

function enterWorld(pen, { scale, top }) {
  pen.scale(scale, scale);
  pen.translate(0, -top);
}

/** Paints the still sky over a whole canvas of `view` pixels, then the sun and the clouds after `time` seconds. */
export function drawSky(pen, view, { time, isCalm }) {
  const world = parkView(view);
  const { sun, clouds } = skyThings(time, view, isCalm);
  pen.save();
  enterWorld(pen, world);
  const shade = pen.createLinearGradient(0, 0, 0, WORLD.wall);
  COLORS.forEach(([row, color]) => shade.addColorStop(row / TOWN.height, color));
  pen.fillStyle = shade;
  pen.fillRect(0, world.top, world.width, world.height);
  drawSun(pen, sun);
  clouds.forEach((cloud) => drawCloud(pen, cloud));
  pen.restore();
}

/** The copies of the town in sight when the park has scrolled by `distance` units: `x` is the left side of each, and every other one is mirrored. */
export function townTiles(distance, view) {
  const { width } = parkView(view);
  const first = Math.floor(distance / TILE);
  const count = Math.ceil((distance + width) / TILE) - first;
  return Array.from({ length: count }, (_, index) => ({ x: (first + index) * TILE - distance, isMirrored: (first + index) % 2 !== 0 }));
}

/** Paints the picture of the town, down to the wall, when the park has scrolled by `distance` units. */
export function drawTown(pen, view, image, distance) {
  const world = parkView(view);
  const overlap = 0.5 / world.scale;
  pen.save();
  enterWorld(pen, world);
  townTiles(distance, view).forEach(({ x, isMirrored }) => {
    pen.save();
    pen.translate(x + TILE / 2, 0);
    pen.scale(isMirrored ? -1 : 1, 1);
    pen.drawImage(image, -TILE / 2 - overlap, 0, TILE + 2 * overlap, WORLD.wall);
    pen.restore();
  });
  pen.restore();
}
