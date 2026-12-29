import { paintBox, paintOval } from '../../art/treats.js';
import { INK } from '../scene.js';
import { TRACK } from './match.js';
import { drawPeel } from './obstacles.js';

const SHEET = { width: 240, height: 264, centre: 120, sole: 242 };
const SCALE = 0.46;
const FRAMES = { up: 8, down: 9, stumble: 10, ready: 12, happy: 13 };
const STRIDE = { length: 118, frames: 8 };
const STUMBLE_FRAME_SECONDS = 0.14;
const SEAT = { crown: 46, waist: 188, drop: 40 };
const HEAD = { x: TRACK.runnerX + 10, y: TRACK.feet - 68 };
const SHADOW = '#23264d44';

function drawFrame(pen, sheet, frame, scale = SCALE, top = 0, bottom = SHEET.height) {
  const { width, centre, sole } = SHEET;
  pen.drawImage(sheet, frame * width, top, width, bottom - top, -centre * scale, (top - sole) * scale, width * scale, (bottom - top) * scale);
}

function drawStandIn(pen, scale) {
  pen.save();
  pen.scale(scale, scale);
  paintBox(pen, '#ee5a35', -26, -62, 52, 62, 14, 6);
  paintBox(pen, '#16a394', -36, -122, 72, 78, 20, 6);
  paintOval(pen, '#b0703f', 0, -160, 52, 48, 6);
  paintBox(pen, '#ffc629', -50, -190, 100, 16, 6, 5);
  pen.restore();
}

/** Draws the runner standing still with her feet on a point, `height` units tall. */
export function drawSmallRunner(pen, sheet, { x, feet, height }) {
  const scale = height / SHEET.height;
  pen.save();
  pen.translate(x, feet);
  if (sheet) drawFrame(pen, sheet, FRAMES.ready, scale);
  else drawStandIn(pen, scale);
  pen.restore();
}

function frameOf({ pose, race }, isCalm) {
  if (pose === 'run') return Math.floor((race.x / STRIDE.length) * STRIDE.frames) % STRIDE.frames;
  if (pose !== 'stumble' || isCalm) return FRAMES[pose];
  return FRAMES.stumble + (Math.floor((race.time - race.stumbledAt) / STUMBLE_FRAME_SECONDS) % 2);
}

function drawLeg(pen, points, turn) {
  pen.beginPath();
  points.forEach(([x, y]) => pen.lineTo(x, y));
  pen.lineCap = pen.lineJoin = 'round';
  [[INK, 14], ['#b0703f', 8]].forEach(([color, width]) => {
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.stroke();
  });
  pen.save();
  pen.translate(...points.at(-1));
  pen.rotate(turn);
  paintBox(pen, '#ffffff', -5, -13, 11, 20, 5);
  pen.restore();
}

function drawSeated(pen, sheet) {
  drawLeg(pen, [[4, -11], [24, -13], [40, -9]], 0.25);
  drawLeg(pen, [[4, -8], [22, -7], [42, -5]], -0.1);
  paintBox(pen, '#ee5a35', -12, -17, 32, 17, 8);
  pen.translate(0, SEAT.drop * SCALE);
  drawFrame(pen, sheet, FRAMES.stumble + 1, SCALE, SEAT.crown, SEAT.waist);
}

const SLIP_BODIES = {
  slide(pen, sheet, along, isCalm) {
    const start = Math.min(1, along / 0.2);
    pen.translate(26 * start, -9);
    pen.rotate(isCalm ? -0.3 : -start * 0.62 - Math.sin(along * 18) * 0.06);
    drawFrame(pen, sheet, FRAMES.happy);
  },
  sit: drawSeated,
  rise: (pen, sheet) => drawFrame(pen, sheet, FRAMES.stumble + 1),
};

const flight = (from, to, along, rise) => from + (to - from) * along - Math.sin(along * Math.PI) * rise;

function drawFlyingPeel(pen, { part, along }, isCalm) {
  const { runnerX, feet } = TRACK;
  if (part === 'sit') {
    const flown = isCalm ? 1 : Math.min(1, along / 0.6);
    drawPeel(pen, flight(runnerX + 26, HEAD.x, flown, 0), flight(feet - 1, HEAD.y, flown, 40), flown * Math.PI * 2);
  } else if (part === 'rise' && !isCalm) drawPeel(pen, HEAD.x - along * 190, flight(HEAD.y, feet - 30, along, 60), -along * 7);
}

function drawSlip(pen, sheet, slip, isCalm) {
  const { runnerX, feet } = TRACK;
  const { part, along } = slip;
  paintOval(pen, SHADOW, runnerX, feet + 1, part === 'rise' ? 25 : 34, 6);
  if (part === 'slide') drawPeel(pen, runnerX + 26, feet - 1);
  pen.save();
  pen.translate(runnerX, feet);
  SLIP_BODIES[part](pen, sheet, along, isCalm);
  pen.restore();
  drawFlyingPeel(pen, slip, isCalm);
}

/** Draws the runner in the pose of the match `state`, with her shadow; without her picture, a simple figure. */
export function drawRunner(pen, sheet, state, isCalm) {
  const { slip, race } = state;
  if (slip && sheet) {
    drawSlip(pen, sheet, slip, isCalm);
    return;
  }
  paintOval(pen, SHADOW, TRACK.runnerX, TRACK.feet + 1, 25 - Math.min(12, race.y * 0.11), 6);
  pen.save();
  pen.translate(TRACK.runnerX, TRACK.feet - race.y);
  if (sheet) drawFrame(pen, sheet, frameOf(state, isCalm));
  else drawStandIn(pen, SCALE);
  pen.restore();
}
