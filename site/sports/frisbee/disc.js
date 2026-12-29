import { drawDoughnut, paintOval } from '../../art/treats.js';
import { MEADOW } from './match.js';
import { isDazed, isRiding } from './physics.js';
import { drawGull } from './gull.js';

const WAITING_TILT = -0.12;
const GULL_ABOVE = 26;
const PUFFS = { sides: [-16, 0, 16], from: 14, travel: 14, length: 8, speed: 60, stagger: 7 };

/** Draws the disc centred on a point, 50 units wide at size 1; with the treat on it is a doughnut. */
export function drawDisc(pen, { x, y, tilt = 0, size = 1 }, hasTreat) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(tilt);
  pen.scale(size, size);
  if (hasTreat) {
    drawDoughnut(pen);
  } else {
    paintOval(pen, '#e5342b', 0, 0, 25, 9, 3);
    paintOval(pen, '#ffc629', 0, -2.5, 15, 4.2);
  }
  pen.restore();
}

function drawPuffs(pen, x, y, time) {
  pen.lineCap = 'round';
  pen.lineWidth = 3.5;
  pen.strokeStyle = '#ffffff';
  PUFFS.sides.forEach((side, index) => {
    const top = y + PUFFS.from + ((time * PUFFS.speed + index * PUFFS.stagger) % PUFFS.travel);
    pen.beginPath();
    pen.moveTo(x + side, top);
    pen.lineTo(x + side, top + PUFFS.length);
    pen.stroke();
  });
}

/** Draws the disc that waits in the hand or flies, with the gull that carries it; once the dog has caught it, nothing. */
export function drawFreeDisc(pen, { hand, flight, isHeld, time }, { camera, isCalm, hasTreat }) {
  if (!flight) {
    drawDisc(pen, { x: hand.x, y: MEADOW.feet - hand.height, tilt: WAITING_TILT }, hasTreat);
    return;
  }
  if (flight.result) return;
  const x = flight.x - camera;
  const y = MEADOW.feet - flight.height;
  const wobble = isDazed(flight) && !isCalm ? Math.sin(time * 30) * 0.35 : 0;
  if (isRiding(flight)) drawGull(pen, x, y - GULL_ABOVE, { time, isCalm, isCarrying: true });
  if (isHeld && flight.spin > 0 && !flight.isLanding && !isCalm) drawPuffs(pen, x, y, time);
  drawDisc(pen, { x, y, tilt: flight.tilt + wobble }, hasTreat);
}
