import { paintBox, paintOval, paintShape } from '../../art/treats.js';
import { FULL, INK } from '../scene.js';
import { MEADOW } from './match.js';
import { heightOf } from './physics.js';
import { drawGull } from './gull.js';

const SIDE = 80;
const LEAVES = [[-22, 8, 25], [22, 8, 25], [0, -14, 28], [0, 14, 27]];
const APPLES = [[-20, 12], [16, 0], [4, 24]];
const SHAKE_FADE = 1.6;
const WIND = { reach: 44, top: 90, gap: 70, speed: 130, lowest: 20, highest: 100 };
const STAR = { points: 10, radius: 12 };

/** Draws a golden star with its outline, centred on a point. */
export function drawStar(pen, x, y, radius) {
  paintShape(pen, '#ffc629', () => {
    for (let point = 0; point < STAR.points; point += 1) {
      const turn = -Math.PI / 2 + (point * FULL) / STAR.points;
      const reach = point % 2 ? radius / 2 : radius;
      pen.lineTo(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach);
    }
    pen.closePath();
  }, 3);
}

function drawTree(pen, x, height, { shake, time }) {
  const top = MEADOW.feet - height;
  const crown = x + shake * Math.sin(time * 34) * 5;
  const traceLeaves = () => LEAVES.forEach(([across, down, radius]) => {
    pen.moveTo(crown + across + radius, top + down);
    pen.arc(crown + across, top + down, radius, 0, FULL);
  });
  paintShape(pen, '#a86a3a', () => pen.rect(x - 8, top, 16, height - 4), 3);
  pen.beginPath();
  traceLeaves();
  pen.lineWidth = 7;
  pen.strokeStyle = INK;
  pen.stroke();
  paintShape(pen, '#2f9e4a', traceLeaves);
  paintOval(pen, '#5cc45f', crown - 12, top - 18, 9, 6);
  APPLES.forEach(([across, down]) => paintOval(pen, '#e5342b', crown + across, top + down, 5, 5, 2));
}

function drawBow(pen, x, y) {
  paintShape(pen, '#ffc629', () => [-9, 9].forEach((side) => {
    pen.moveTo(x, y);
    pen.lineTo(x + side, y - 6);
    pen.lineTo(x + side, y + 6);
    pen.closePath();
  }), 2);
}

function drawKite(pen, x, y, { time, isCalm }) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(0.2 + (isCalm ? 0 : Math.sin(time * 2.2) * 0.1));
  pen.lineWidth = 2.5;
  pen.strokeStyle = INK;
  pen.beginPath();
  pen.moveTo(0, 34);
  pen.bezierCurveTo(-18, 52, 16, 64, -4, 88);
  pen.stroke();
  drawBow(pen, -6, 53);
  drawBow(pen, 4, 70);
  [[-26, '#8a5fd0'], [26, '#ff8fc0']].forEach(([side, color]) => paintShape(pen, color, () => {
    pen.moveTo(0, -34);
    pen.lineTo(side, -4);
    pen.lineTo(0, 34);
    pen.closePath();
  }, 3));
  [-9, 9].forEach((side) => paintOval(pen, INK, side, -5, 3, 4));
  pen.lineWidth = 2.5;
  pen.beginPath();
  pen.arc(0, 4, 6, 0.2, Math.PI - 0.2);
  pen.stroke();
  pen.restore();
}

function drawBreeze(pen, x, { time, isCalm }) {
  const lift = isCalm ? 0 : (time * WIND.speed) % WIND.gap;
  paintShape(pen, '#ffffff66', () => pen.rect(x - WIND.reach, WIND.top, WIND.reach * 2, MEADOW.feet - WIND.top));
  pen.lineCap = pen.lineJoin = 'round';
  for (let y = MEADOW.feet - WIND.lowest - lift; y > WIND.highest; y -= WIND.gap) {
    pen.beginPath();
    pen.moveTo(x - 20, y);
    pen.lineTo(x, y - 20);
    pen.lineTo(x + 20, y);
    [[INK, 11], ['#ffffff', 6]].forEach(([color, width]) => {
      pen.strokeStyle = color;
      pen.lineWidth = width;
      pen.stroke();
    });
  }
}

function drawBench(pen, x) {
  const seat = MEADOW.feet - 32;
  [-24, 24].forEach((side) => paintShape(pen, INK, () => pen.rect(x + side - 3, seat + 6, 6, 24)));
  paintBox(pen, '#ff9a4d', x - 34, seat, 68, 9, 4);
}

const shakeOf = ({ isTaken, takenAt }, flown) => (isTaken ? Math.max(0, 1 - (flown - takenAt) * SHAKE_FADE) : 0);

const DRAWINGS = {
  tree: (pen, thing, { x, flown, time, isCalm }) => drawTree(pen, x, thing.height, { shake: isCalm ? 0 : shakeOf(thing, flown), time }),
  kite: (pen, thing, { x, y, time, isCalm }) => drawKite(pen, x, y, { time, isCalm }),
  star: (pen, { isTaken }, { x, y }) => isTaken || drawStar(pen, x, y, STAR.radius),
  gull: (pen, { isTaken }, { x, y, time, isCalm }) => isTaken || drawGull(pen, x, y, { time, isCalm }),
};

/** Draws what the throw will cross or is crossing: the wind first, then the benches, then what flies or grows. */
export function drawThings(pen, { course, flight, time }, { camera, width, isCalm }) {
  const { things, benches } = flight ?? course;
  const flown = flight?.time ?? 0;
  const isNear = (place) => place - camera > -SIDE && place - camera < width + SIDE;
  const near = things.filter(({ x }) => isNear(x));
  near.filter(({ kind }) => kind === 'breeze').forEach(({ x }) => drawBreeze(pen, x - camera, { time, isCalm }));
  benches.filter(isNear).forEach((bench) => drawBench(pen, bench - camera));
  near.forEach((thing) => {
    const y = MEADOW.feet - (thing.kind === 'breeze' ? 0 : heightOf(thing, flown));
    DRAWINGS[thing.kind]?.(pen, thing, { x: thing.x - camera, y, flown, time, isCalm });
  });
}
