import { paintOval } from '../../art/treats.js';
import { INK } from '../scene.js';

const STILL_FLAP = 0.5;
const FLAP_SPEED = 9;
const LEGS = { free: 'M-14 10L-26 14M-8 11L-20 16', carrying: 'M-7 10V19M5 10V19' };
const WING = 'M13 0C12 -26 -4 -46 -36 -56C-34 -44 -30 -36 -24 -30C-20 -18 -18 -8 -15 0Q0 10 13 0Z';
const WING_TIP = 'M-36 -56C-25 -53 -17 -49 -10 -43L-24 -30C-30 -36 -34 -44 -36 -56Z';
const BEAK = 'M34 -17Q46 -18 51 -9Q49 -5 45 -7Q40 -6 33 -7Z';
const BODY = 'M-46 -9Q-24 -10 0 -12C6 -31 36 -31 37 -12C37 0 27 6 17 9C0 16 -24 12 -46 5Q-39 -2 -46 -9Z';
const BELLY = 'M-50 4Q-10 9 38 -4V20H-50Z';

function fillPath(pen, outline, color, line) {
  const path = new Path2D(outline);
  pen.fillStyle = color;
  pen.fill(path);
  if (!line) return;
  pen.lineWidth = line;
  pen.stroke(path);
}

function drawWing(pen, x, color, flap) {
  pen.save();
  pen.translate(x, -7);
  pen.rotate((flap - 1) * 0.6);
  fillPath(pen, WING, color, 0);
  fillPath(pen, WING_TIP, '#5b6280', 0);
  pen.lineWidth = 3;
  pen.stroke(new Path2D(WING));
  pen.restore();
}

function drawLegs(pen, outline) {
  const legs = new Path2D(outline);
  [[INK, 7], ['#ff9a2e', 3]].forEach(([color, width]) => {
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.stroke(legs);
  });
  pen.strokeStyle = INK;
}

function drawBody(pen) {
  fillPath(pen, BODY, '#ffffff', 0);
  pen.save();
  pen.clip(new Path2D(BODY));
  fillPath(pen, BELLY, '#dbe4f5', 0);
  pen.restore();
  pen.lineWidth = 3;
  pen.stroke(new Path2D(BODY));
}

/** How far the wings are raised, from -1 to 1; with reduced motion they are still. */
export const flapAt = (time, isCalm) => (isCalm ? STILL_FLAP : Math.sin(time * FLAP_SPEED));

/** Draws the gull flying to the right, centred on a point, about 100 units long; when it carries the disc its legs hang down. */
export function drawGull(pen, x, y, { time, isCalm, isCarrying = false }) {
  const flap = flapAt(time, isCalm);
  pen.save();
  pen.translate(x, y);
  pen.strokeStyle = INK;
  pen.lineCap = pen.lineJoin = 'round';
  drawWing(pen, 10, '#aebbd6', flap);
  drawLegs(pen, isCarrying ? LEGS.carrying : LEGS.free);
  fillPath(pen, BEAK, '#ff9a2e', 2.5);
  drawBody(pen);
  paintOval(pen, INK, 26, -16, 3.4, 4.2);
  paintOval(pen, '#ffffff', 27.2, -17.6, 1.2, 1.4);
  paintOval(pen, '#ffb3c4', 20, -8, 3.6, 2.2);
  drawWing(pen, -6, '#c9d4ea', flap);
  pen.restore();
}
