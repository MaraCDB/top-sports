import { paintPath } from '../../art/pet.js';
import { MELTED_COLORS, drawIceCream, drawMeltedIceCream, drawSpilledCup, paintBox, paintOval, paintShape } from '../../art/treats.js';
import { TRACK } from './match.js';
import { drawCrossing } from './surprises.js';

const FALL_SECONDS = 0.3;
const SPLASH_SECONDS = 0.5;
const SPLASH_SIDES = [-70, -42, -15, 18, 45, 74];
const TYRES = [0, 1, 2, 3];
const tyreColor = (index) => (index % 2 ? '#5a6080' : '#474c6b');

const PEEL = [
  ['#ffd23f', 'M-6-30C-34-34-70-14-84 8Q-78 18-68 12C-50 0-32-4-14-2Z'],
  ['#ffd23f', 'M6-30C34-34 70-14 84 8Q78 18 68 12C50 0 32-4 14-2Z'],
  ['#fff3b8', 'M-16-26C-34-8-34 12-26 26Q-14 30-10 20C-8 8-2 0 4-8Z'],
  ['#ffe27a', 'M16-26C34-8 34 12 26 26Q14 30 10 20C8 8 2 0-4-8Z'],
  ['#ffd23f', 'M-18-22Q-14-44-6-56L8-56Q14-42 18-22Q0-10-18-22Z'],
  ['#8a5a3c', 'M-7-54L-5-68L8-68L9-54Z'],
];

/** Draws the banana peel centred on a point of the track. */
export function drawPeel(pen, x, y, angle = 0) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(angle);
  pen.scale(0.32, 0.32);
  pen.lineJoin = 'round';
  PEEL.forEach(([fill, outline]) => paintPath(pen, outline, fill, 8));
  pen.restore();
}

const paintCorners = (pen, fill, corners, line) =>
  paintShape(pen, fill, () => {
    corners.forEach(([x, y]) => pen.lineTo(x, y));
    pen.closePath();
  }, line);

const STANDING = {
  cone(pen, width, height) {
    paintCorners(pen, '#ff7a2f', [[-8, -5], [-3, -height], [3, -height], [8, -5]], 3);
    paintCorners(pen, '#ffffff', [[-6.5, -12], [-5, -20], [5, -20], [6.5, -12]], 2);
    paintBox(pen, '#ff7a2f', -width / 2, -6, width, 6, 2);
  },
  hurdle(pen, width, height) {
    paintBox(pen, '#8f98b8', -5, -height + 6, 5, height - 6, 1);
    paintBox(pen, '#8f98b8', -12, -5, 24, 5, 2);
    paintBox(pen, '#ffffff', -9, -height, 18, 15, 3);
    paintShape(pen, '#ee3b2b', () => pen.rect(-3, -height + 1.5, 6, 12));
  },
  tyres(pen, width, height) {
    const thick = height / TYRES.length;
    TYRES.forEach((index) => {
      const left = (index % 2 ? 2 : -2) - width / 2;
      const top = -thick * (index + 1);
      paintBox(pen, tyreColor(index), left, top, width, thick, 8);
      paintShape(pen, '#ffc629', () => pen.rect(left + 9, top + thick / 2 - 2, width - 18, 4));
    });
  },
};

function drawFallenTyres(pen, width, height, fallen) {
  const thick = height / TYRES.length;
  TYRES.forEach((index) => {
    const x = (index - 1.2) * 27 * fallen;
    const y = -(thick / 2 + 6 + index * thick * (1 - fallen));
    paintOval(pen, tyreColor(index), x, y, 15, 15, 3);
    paintOval(pen, '#ffc629', x, y, 6, 6, 3);
  });
}

function drawPuddle(pen, middle, width, hasTreat) {
  if (!hasTreat) {
    paintOval(pen, '#3f9fe0', middle, TRACK.feet, width / 2, 13, 3);
    paintOval(pen, '#a9dcff', middle - width * 0.12, TRACK.feet - 3, width * 0.27, 4);
    return;
  }
  pen.save();
  pen.translate(middle, TRACK.feet);
  drawMeltedIceCream(pen, width);
  pen.restore();
}

function drawStanding(pen, { kind, width, height }, middle, fallen, hasTreat) {
  paintOval(pen, '#23264d33', middle, TRACK.feet + 1, width * 0.65, 5);
  pen.save();
  pen.translate(middle + fallen * 22, TRACK.feet - Math.sin(fallen * Math.PI) * 14);
  if (kind === 'tyres' && fallen) {
    (hasTreat ? drawSpilledCup : drawFallenTyres)(pen, width, height, fallen);
  } else {
    pen.rotate((fallen * Math.PI) / 2);
    if (hasTreat) drawIceCream(pen, kind, width, height);
    else STANDING[kind](pen, width, height);
  }
  pen.restore();
}

/** Draws an obstacle with its middle at `middle` across the screen, `time` being the clock of the race; with `hasTreat` it is an ice cream. */
export function drawObstacle(pen, obstacle, middle, { time, hasTreat }) {
  const { kind, width, hitAt } = obstacle;
  if (kind === 'animal' || kind === 'rolling') drawCrossing(pen, obstacle, middle - TRACK.runnerX, time);
  else if (kind === 'puddle') drawPuddle(pen, middle, width, hasTreat);
  else if (kind !== 'banana') drawStanding(pen, obstacle, middle, hitAt === null ? 0 : Math.min(1, (time - hitAt) / FALL_SECONDS), hasTreat);
  else if (hitAt === null) drawPeel(pen, middle, TRACK.feet - 5);
}

/** Draws the drops around the runner for a moment after she steps in a puddle. */
export function drawSplash(pen, { obstacles, time }, hasTreat) {
  const puddle = obstacles.find(({ kind, hitAt }) => kind === 'puddle' && hitAt !== null && time - hitAt < SPLASH_SECONDS);
  if (!puddle) return;
  const age = time - puddle.hitAt;
  SPLASH_SIDES.forEach((side, index) => {
    const rise = Math.max(0, (150 + (index % 3) * 45) * age - 420 * age * age);
    paintOval(pen, hasTreat ? MELTED_COLORS[index % MELTED_COLORS.length] : '#5fb8f2', TRACK.runnerX + side * age * 1.8, TRACK.feet - 8 - rise, 5, 6, 2);
  });
}
