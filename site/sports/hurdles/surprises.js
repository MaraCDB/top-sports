import { drawPetOfHeight } from '../../art/pet.js';
import { paintOval, paintShape } from '../../art/treats.js';
import { FULL, INK } from '../scene.js';
import { TRACK } from './match.js';

const PET_HEIGHT = 58;
const RADIUS = 18;
const APPROACH = 0.3;
const DEPTH = 0.25;
const FLIGHT = { first: 4, every: 11, seconds: 5, height: 230, parrot: 31 };
const SHADOW = '#23264d33';
const SPRINKLES = ['#ffffff', '#ffc629', '#3f9fe0', '#ffffff', '#ffc629', '#3f9fe0'];
const CORNERS = [0, 1, 2, 3, 4];

const paintDisc = (pen, x, y, radius, fill, line = 3) => paintOval(pen, fill, x, y, radius, radius, line);

function drawLine(pen, trace, width = 2.5, color = INK) {
  pen.beginPath();
  trace();
  pen.lineCap = 'round';
  pen.lineWidth = width;
  pen.strokeStyle = color;
  pen.stroke();
}

const ROLLING = {
  basketball(pen) {
    paintDisc(pen, 0, 0, RADIUS, '#f58a2c');
    drawLine(pen, () => {
      pen.moveTo(-RADIUS, 0);
      pen.lineTo(RADIUS, 0);
      pen.moveTo(0, -RADIUS);
      pen.lineTo(0, RADIUS);
    });
    drawLine(pen, () => pen.arc(-22, 0, 16, -0.9, 0.9));
    drawLine(pen, () => pen.arc(22, 0, 16, Math.PI - 0.9, Math.PI + 0.9));
  },
  football(pen) {
    const corner = (index, radius) => [Math.cos((index * FULL) / 5) * radius, Math.sin((index * FULL) / 5) * radius];
    paintDisc(pen, 0, 0, RADIUS, '#ffffff');
    paintShape(pen, INK, () => CORNERS.forEach((index) => pen.lineTo(...corner(index, 7))));
    CORNERS.forEach((index) => {
      drawLine(pen, () => {
        pen.moveTo(...corner(index, 7));
        pen.lineTo(...corner(index, 14));
      }, 2);
      paintDisc(pen, ...corner(index, 15), 3.4, INK, 0);
    });
  },
  watermelon(pen) {
    paintDisc(pen, 0, 0, RADIUS, '#4fae4a');
    [-10, 0, 10].forEach((x) => drawLine(pen, () => {
      pen.moveTo(x * 0.5, -15);
      pen.quadraticCurveTo(x * 1.7, 0, x * 0.5, 15);
    }, 4, '#24723a'));
    drawLine(pen, () => {
      pen.moveTo(0, -RADIUS);
      pen.lineTo(4, -RADIUS - 6);
    }, 4);
  },
  doughnut(pen) {
    paintDisc(pen, 0, 0, RADIUS, '#e0a35a');
    paintDisc(pen, 0, 0, RADIUS - 3, '#ff8fc0', 0);
    paintDisc(pen, 0, 0, 6, '#e2794f');
    SPRINKLES.forEach((color, index) => {
      const angle = (index * FULL) / SPRINKLES.length;
      drawLine(pen, () => {
        pen.moveTo(Math.cos(angle) * 9, Math.sin(angle) * 9);
        pen.lineTo(Math.cos(angle + 0.25) * 12.5, Math.sin(angle + 0.25) * 12.5);
      }, 2.8, color);
    });
  },
  paper(pen) {
    paintDisc(pen, 0, 0, RADIUS, '#ffffff');
    paintDisc(pen, 0, 0, 11, '#ffffff', 1.5);
    paintDisc(pen, 0, 0, 6, '#c79a6b');
  },
};

function drawPaperTail(pen, time) {
  const wave = Math.sin(time * 9) * 3;
  const trace = () => {
    pen.moveTo(0, 16);
    pen.quadraticCurveTo(30, 17 + wave, 52, 15);
    pen.quadraticCurveTo(74, 12 - wave, 96, 15);
  };
  drawLine(pen, trace, 9);
  drawLine(pen, trace, 4.5, '#ffffff');
}

function drawRolling(pen, who, distance, time, sinceHit) {
  const bounce = Math.min(1, sinceHit / 0.9);
  const x = TRACK.runnerX + distance * (1 + APPROACH) + bounce * 130;
  const lift = bounce ? Math.sin(bounce * Math.PI) * 90 : Math.abs(Math.sin(distance / 45)) * 5;
  paintOval(pen, SHADOW, x, TRACK.feet + 1, RADIUS, 5);
  pen.save();
  pen.translate(x, TRACK.feet - RADIUS - lift);
  if (who === 'paper') drawPaperTail(pen, time);
  pen.rotate(x / RADIUS);
  ROLLING[who](pen);
  pen.restore();
}

function drawAnimal(pen, who, distance, time, sinceHit) {
  const depth = Math.max(-100, Math.min(290, distance)) * DEPTH;
  const isHit = sinceHit > 0 && sinceHit < 1.2;
  const lift = isHit ? Math.sin(Math.min(1, sinceHit / 0.6) * Math.PI) * 24 : 0;
  const wave = Math.sin(time * 14) * 0.25;
  pen.save();
  pen.translate(TRACK.runnerX + distance, TRACK.feet - depth);
  paintOval(pen, SHADOW, 0, 1, 18, 5);
  pen.translate(0, -lift);
  drawPetOfHeight(pen, who, PET_HEIGHT * (1 - depth * 0.0025), {
    t: time,
    happy: 1,
    walk: !isHit,
    armL: 0.4,
    armR: (isHit ? 2.4 : 0.6) + wave,
    mouth: isHit ? 0.6 : 0,
    look: { x: isHit ? -1 : 0, y: 0 },
  });
  pen.restore();
}

/**
 * Draws an animal or a rolling thing whose middle is `distance` units ahead of the runner.
 * It reaches her lane exactly when she reaches it, whatever the speed.
 */
export function drawCrossing(pen, { kind, who, hitAt }, distance, time) {
  const draw = kind === 'rolling' ? drawRolling : drawAnimal;
  draw(pen, who, distance, time, hitAt === null ? 0 : time - hitAt);
}

/** Draws an animal that runs along the track, or stands with its arms up when it is not running. */
export function drawRunningPet(pen, who, { x, feet, lift = 0, time, isRunning, height = PET_HEIGHT }) {
  const swing = Math.sin(time * 16) * 0.4;
  pen.save();
  pen.translate(x, feet);
  paintOval(pen, SHADOW, 0, 1, height * 0.31, height * 0.09);
  pen.translate(0, -lift);
  drawPetOfHeight(pen, who, height, {
    t: time * 1.8,
    happy: 1,
    walk: isRunning,
    armL: isRunning ? 0.6 + swing : 2.2,
    armR: isRunning ? 0.6 - swing : 2.2,
    look: { x: isRunning ? 1 : 0, y: 0 },
  });
  pen.restore();
}

function drawBalloon(pen, time) {
  pen.rotate(Math.sin(time * 3) * 0.1);
  drawLine(pen, () => {
    pen.moveTo(0, 30);
    pen.quadraticCurveTo(7, 52, 0, 76);
  }, 2);
  paintShape(pen, '#f8708c', () => {
    pen.moveTo(-6, 38);
    pen.lineTo(0, 30);
    pen.lineTo(6, 38);
    pen.closePath();
  }, 3);
  paintOval(pen, '#f8708c', 0, 0, 25, 31, 3);
  paintOval(pen, '#ffffffc0', -9, -12, 4, 8, 0, 0.5);
}

/** Draws the parrot or the balloon that now and then flies over a track `width` units wide, only to be looked at. */
export function drawFlyer(pen, time, width) {
  const since = time - FLIGHT.first;
  const age = since % FLIGHT.every;
  if (since < 0 || age > FLIGHT.seconds) return;
  const isParrot = Math.floor(since / FLIGHT.every) % 2 === 0;
  const arm = 1.5 + Math.sin(time * 20) * 0.8;
  pen.save();
  pen.translate(width + 50 - ((width + 100) * age) / FLIGHT.seconds, FLIGHT.height + Math.sin(age * 2.4) * 22);
  if (isParrot) drawPetOfHeight(pen, 'parrot', FLIGHT.parrot, { t: time, happy: 1, armL: arm, armR: arm, look: { x: -1, y: 0 } });
  else drawBalloon(pen, time);
  pen.restore();
}
