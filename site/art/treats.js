const FULL = Math.PI * 2;
const INK = '#23264d';

function stripe(pen, x) {
  const bend = (y) => x * Math.sqrt(1 - (y / 104) ** 2);
  const rows = [-100, -75, -50, -25, 0, 25, 50, 75, 100];
  const thick = (y, index) => (index % 2 ? 13 : 6) * (1 - Math.abs(y) / 130);
  pen.fillStyle = '#1f7a3d';
  pen.beginPath();
  rows.forEach((y, index) => pen.lineTo(bend(y) - thick(y, index), y));
  [...rows].reverse().forEach((y, index) => pen.lineTo(bend(y) + thick(y, index), y));
  pen.closePath();
  pen.fill();
}

/** Draws the watermelon ball, the basketball prize, centred on the origin. */
export function drawWatermelon(pen, radius) {
  pen.save();
  pen.scale(radius / 100, radius / 100);
  pen.fillStyle = '#5fc24f';
  pen.beginPath();
  pen.arc(0, 0, 100, 0, FULL);
  pen.fill();
  pen.save();
  pen.clip();
  [-88, -46, 0, 46, 88].forEach((x) => stripe(pen, x));
  pen.restore();
  pen.fillStyle = '#c9f2a8';
  pen.beginPath();
  pen.ellipse(-42, -52, 17, 9, -0.7, 0, FULL);
  pen.fill();
  pen.lineWidth = 10;
  pen.strokeStyle = INK;
  pen.beginPath();
  pen.arc(0, 0, 100, 0, FULL);
  pen.stroke();
  pen.restore();
}

/** Fills the shape that `trace` adds to the path and, when `line` is not 0, outlines it in ink with that width. */
export function paintShape(pen, fill, trace, line = 0) {
  pen.beginPath();
  trace();
  pen.fillStyle = fill;
  pen.fill();
  if (!line) return;
  pen.lineWidth = line;
  pen.lineJoin = 'round';
  pen.strokeStyle = INK;
  pen.stroke();
}

/** Paints an oval centred on a point, outlined in ink when `line` is not 0. */
export function paintOval(pen, fill, x, y, radiusX, radiusY, line = 0, turn = 0) {
  paintShape(pen, fill, () => pen.ellipse(x, y, radiusX, radiusY, turn, 0, FULL), line);
}

/** Paints a box with round corners from its upper left corner, outlined in ink unless `line` is 0. */
export function paintBox(pen, fill, x, y, width, height, corners, line = 3) {
  paintShape(pen, fill, () => pen.roundRect(x, y, width, height, corners), line);
}

function traceMeatball(pen) {
  const bumps = 11;
  pen.moveTo(95, 0);
  for (let bump = 1; bump <= bumps; bump += 1) {
    const end = (bump * FULL) / bumps;
    const middle = end - FULL / bumps / 2;
    pen.quadraticCurveTo(Math.cos(middle) * 110, Math.sin(middle) * 110, Math.cos(end) * 95, Math.sin(end) * 95);
  }
  pen.closePath();
}

function traceSauce(pen) {
  pen.moveTo(-120, -120);
  pen.lineTo(-120, 4);
  pen.quadraticCurveTo(-84, 30, -66, 0);
  pen.quadraticCurveTo(-50, -14, -40, 14);
  pen.quadraticCurveTo(-26, 58, -8, 18);
  pen.quadraticCurveTo(4, -8, 22, 10);
  pen.quadraticCurveTo(44, 44, 58, 4);
  pen.quadraticCurveTo(76, -22, 120, 8);
  pen.lineTo(120, -120);
  pen.closePath();
}

function paintTurned(pen, x, y, turn, paint) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  paint();
  pen.restore();
}

function paintLeaf(pen) {
  paintShape(pen, '#4fb544', () => {
    pen.moveTo(0, 6);
    pen.quadraticCurveTo(-26, -18, 0, -50);
    pen.quadraticCurveTo(26, -18, 0, 6);
  }, 6);
  pen.beginPath();
  pen.moveTo(0, -2);
  pen.lineTo(0, -32);
  pen.lineWidth = 4;
  pen.stroke();
}

/** Draws the meatball with tomato sauce, the football prize, centred on the origin. */
export function drawMeatball(pen, radius) {
  pen.save();
  pen.scale(radius / 100, radius / 100);
  paintShape(pen, '#b96a35', () => traceMeatball(pen));
  pen.save();
  pen.clip();
  [[-62, 38, 13, 8], [-14, 66, 15, 9], [42, 58, 11, 8], [70, 24, 9, 12], [-36, 80, 9, 6], [16, 88, 10, 6]].forEach(([x, y, width, height]) =>
    paintShape(pen, '#8d4a22', () => pen.ellipse(x, y, width, height, 0, 0, FULL)),
  );
  paintShape(pen, '#ea3d2f', () => traceSauce(pen), 7);
  paintShape(pen, '#ff9a86', () => pen.ellipse(-46, -48, 20, 9, -0.7, 0, FULL));
  [[-60, -14, 0.5], [58, -36, -0.6], [-4, -8, 1.2], [30, -72, 0.3]].forEach(([x, y, turn]) =>
    paintTurned(pen, x, y, turn, () => paintShape(pen, '#fff3c4', () => pen.roundRect(-11, -4, 22, 8, 3))),
  );
  pen.restore();
  [-0.55, 0.75].forEach((turn) => paintTurned(pen, 10, -40, turn, () => paintLeaf(pen)));
  pen.beginPath();
  traceMeatball(pen);
  pen.lineWidth = 10;
  pen.lineJoin = 'round';
  pen.strokeStyle = INK;
  pen.stroke();
  pen.restore();
}

const SPRINKLES = [
  [-16, -2, 0.5, '#ffffff'], [-10, -6, -0.4, '#ffe14d'], [-9, 2, 0.9, '#6cd4ff'], [0, -7.6, 0.2, '#ffffff'],
  [9, -6, 0.6, '#6cd4ff'], [16, -2.4, -0.5, '#ffe14d'], [9, 2.2, -0.7, '#ffffff'], [0, 3, 0.1, '#ffe14d'],
];

/** Draws a flying doughnut, the frisbee prize, centred on the origin and as wide as the disc. */
export function drawDoughnut(pen) {
  paintOval(pen, '#e9a552', 0, 1.5, 25, 10, 3);
  paintShape(pen, '#ff7fb6', () => {
    pen.moveTo(-23, -1);
    pen.bezierCurveTo(-20, -11.5, 20, -11.5, 23, -1);
    pen.quadraticCurveTo(21, 5, 16, 3.4);
    pen.quadraticCurveTo(12, 8.6, 7, 5.4);
    pen.quadraticCurveTo(1, 9.4, -5, 5.6);
    pen.quadraticCurveTo(-11, 8.4, -15, 3.6);
    pen.quadraticCurveTo(-21, 5, -23, -1);
  }, 1.6);
  paintOval(pen, INK, 0, -2.6, 7.5, 2.6);
  paintOval(pen, '#e9a552', 0, -1.6, 5.6, 1.4);
  SPRINKLES.forEach(([x, y, turn, color]) => paintOval(pen, color, x, y, 2.2, 0.95, 0, turn));
}

const SCOOPS = [{ fill: '#fff0c9', shine: '#ffffff' }, { fill: '#7a4a2c', shine: '#b07a52' }, { fill: '#ff8fb8', shine: '#ffd3e4' }];
export const MELTED_COLORS = ['#ff8fb8', '#fff0c9', '#8fe0c0', '#ffc629'];

function paintScoop(pen, { fill, shine }, x, y, radiusX, radiusY) {
  paintOval(pen, fill, x, y, radiusX, radiusY, 3);
  paintOval(pen, shine, x - radiusX * 0.4, y - radiusY * 0.4, radiusX * 0.24, radiusY * 0.18, 0, -0.5);
}

function paintCup(pen, width, height) {
  const reach = width / 2;
  paintShape(pen, '#45b7f0', () => {
    [[-reach, -height * 0.36], [reach, -height * 0.36], [reach - 8, 0], [-reach + 8, 0]].forEach(([x, y]) => pen.lineTo(x, y));
    pen.closePath();
  }, 3);
}

const ICE_CREAMS = {
  cone(pen, width, height) {
    const reach = width / 2;
    paintShape(pen, '#ff8fb8', () => {
      pen.moveTo(-reach, 0);
      pen.quadraticCurveTo(-reach - 2, -12, -6, -12);
      pen.lineTo(6, -12);
      pen.quadraticCurveTo(reach + 2, -12, reach, 0);
      pen.closePath();
    }, 3);
    paintShape(pen, '#eeb25f', () => {
      pen.moveTo(-9, -9);
      pen.lineTo(0, -height);
      pen.lineTo(9, -9);
      pen.closePath();
    }, 3);
    pen.beginPath();
    [[-5, -11, 3, -21], [1, -11, 5, -16], [5, -11, -3, -21], [-1, -11, -5, -16]].forEach(([x, y, toX, toY]) => {
      pen.moveTo(x, y);
      pen.lineTo(toX, toY);
    });
    pen.lineWidth = 1.4;
    pen.strokeStyle = '#a9682a';
    pen.stroke();
  },
  hurdle(pen, width, height) {
    const paintLolly = (fill) => paintBox(pen, fill, -width / 2, -height, width, height - 10, [9, 9, 3, 3]);
    paintBox(pen, '#f1d29b', -3, -14, 6, 14, 2);
    paintLolly('#ff5a4e');
    pen.save();
    pen.clip();
    paintShape(pen, '#ffc629', () => pen.rect(-width, -height + 12, width * 2, 11));
    paintShape(pen, '#45b7f0', () => pen.rect(-width, -height + 23, width * 2, 14));
    pen.restore();
    paintBox(pen, '#ffffffb0', -width / 2 + 4, -height + 6, 3, 18, 2, 0);
    paintLolly('transparent');
  },
  tyres(pen, width, height) {
    const reach = width / 2;
    SCOOPS.forEach((scoop, index) => paintScoop(pen, scoop, 0, -height * [0.4, 0.6, 0.8][index], reach - 1 - index * 3, height * 0.17));
    paintOval(pen, '#e5342b', 0, -height + 1, 4.5, 4.5, 2.5);
    paintCup(pen, width, height);
    paintShape(pen, '#ffffff', () => pen.rect(-reach + 5, -height * 0.23, width - 10, 5));
  },
};

/** Draws the ice cream, the hurdles prize, that takes the place of a `cone`, a `hurdle` or the `tyres`: it stands on the origin with the same size. */
export const drawIceCream = (pen, kind, width, height) => ICE_CREAMS[kind](pen, width, height);

/** Draws the ice cream cup falling apart, `fallen` going from 0 to 1. */
export function drawSpilledCup(pen, width, height, fallen) {
  pen.save();
  pen.translate(-22 * fallen, -10 * fallen);
  pen.rotate(-1.5 * fallen);
  paintCup(pen, width, height);
  pen.restore();
  SCOOPS.forEach((scoop, index) => paintScoop(pen, scoop, (8 + index * 30) * fallen, -13 - height * [0.24, 0.44, 0.64][index] * (1 - fallen), 15, 12));
}

function traceMelted(pen, reach) {
  pen.moveTo(-reach, 1);
  pen.bezierCurveTo(-reach, -10, -reach * 0.62, -8, -reach * 0.46, -11);
  pen.bezierCurveTo(-reach * 0.2, -16, reach * 0.1, -9, reach * 0.34, -12);
  pen.bezierCurveTo(reach * 0.62, -15, reach, -9, reach, 1);
  pen.bezierCurveTo(reach, 11, reach * 0.66, 8, reach * 0.42, 12);
  pen.bezierCurveTo(reach * 0.14, 16, -reach * 0.12, 9, -reach * 0.4, 12);
  pen.bezierCurveTo(-reach * 0.72, 15, -reach, 10, -reach, 1);
  pen.closePath();
}

/** Draws a puddle of melted ice cream, `width` wide, centred on the origin. */
export function drawMeltedIceCream(pen, width) {
  const reach = width / 2;
  const [pink, cream, mint, yellow] = MELTED_COLORS;
  paintShape(pen, pink, () => traceMelted(pen, reach));
  pen.save();
  pen.clip();
  paintOval(pen, mint, -reach * 0.62, 6, reach * 0.36, 9);
  paintOval(pen, cream, reach * 0.04, -7, reach * 0.36, 8);
  paintOval(pen, yellow, reach * 0.66, 5, reach * 0.36, 10);
  [[-0.66, -5, 0.4, '#45b7f0'], [-0.3, 5, -0.5, '#ffffff'], [0.02, -5, 0.2, '#ff5a4e'], [0.2, 6, 0.6, '#45b7f0'], [0.52, -6, -0.4, '#ffffff'], [0.72, 4, 0.5, '#ff5a4e']].forEach(
    ([place, y, turn, fill]) => paintTurned(pen, reach * place, y, turn, () => paintBox(pen, fill, -4, -1.5, 8, 3, 1.5, 0)),
  );
  pen.restore();
  paintShape(pen, 'transparent', () => traceMelted(pen, reach), 3);
}
