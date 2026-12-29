import { drawPetOfHeight, paintPath } from './pet.js';
import { paintBox, paintOval, paintShape } from './treats.js';

const FULL = Math.PI * 2;
const INK = '#23264d';
const PET_POSE = { t: 0.4, happy: 1, armL: 0.5, armR: 0.5 };

const paint = (pen, fill, trace, width = 5) => paintShape(pen, fill, trace, width);

/** Draws the line that `trace` adds to the path. */
export function line(pen, trace, width = 5, color = INK) {
  pen.beginPath();
  trace();
  pen.lineWidth = width;
  pen.strokeStyle = color;
  pen.stroke();
}

/** Draws straight strokes, each `[fromX, fromY, toX, toY]`. */
export function strokes(pen, marks, width, color) {
  const trace = () =>
    marks.forEach(([fromX, fromY, toX, toY]) => {
      pen.moveTo(fromX, fromY);
      pen.lineTo(toX, toY);
    });
  line(pen, trace, width, color);
}

/** A disc outlined in ink unless `width` is 0. */
export const disc = (pen, x, y, radius, fill, width) => paint(pen, fill, () => pen.arc(x, y, radius, 0, FULL), width);

/** An oval outlined in ink unless `width` is 0. */
export const oval = (pen, x, y, radiusX, radiusY, fill, width = 5) => paintOval(pen, fill, x, y, radiusX, radiusY, width);

/** A box with round corners from its upper left corner, outlined in ink. */
export const box = (pen, x, y, width, height, corners, fill, border = 5) => paintBox(pen, fill, x, y, width, height, corners, border);

/** The outline of an SVG path, inked unless `width` is 0. */
export const path = (pen, fill, outline, width = 5) => paintPath(pen, outline, fill, width);

/** Runs `drawing` with the origin moved to a point and turned. */
export function placed(pen, x, y, angle, drawing) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(angle);
  drawing();
  pen.restore();
}

/** A star, or a spiky burst with more `points`. */
export function star(pen, x, y, radius, fill = '#ffd23f', points = 5, depth = 0.48) {
  paint(pen, fill, () => {
    for (let index = 0; index < points * 2; index += 1) {
      const reach = index % 2 ? radius * depth : radius;
      const angle = (index * Math.PI) / points - Math.PI / 2;
      pen.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    }
    pen.closePath();
  });
}

/** A red and white bar, its upper middle on the origin. */
export function stripedBar(pen, width, height) {
  pen.save();
  pen.beginPath();
  pen.roundRect(-width / 2, 0, width, height, 6);
  pen.fillStyle = '#ffffff';
  pen.fill();
  pen.clip();
  pen.fillStyle = '#ee3b2b';
  for (let x = -width / 2 - 12; x < width / 2; x += 46) {
    pen.beginPath();
    pen.moveTo(x + 14, 0);
    pen.lineTo(x + 37, 0);
    pen.lineTo(x + 23, height);
    pen.lineTo(x, height);
    pen.fill();
  }
  pen.restore();
  paint(pen, 'transparent', () => pen.roundRect(-width / 2, 0, width, height, 6));
}

/** A track hurdle standing on the origin. */
export function hurdle(pen, width, height) {
  [-1, 1].forEach((side) => {
    box(pen, side * width * 0.36 - 5, -height + 14, 10, height - 18, 3, '#8f98b8');
    box(pen, side * width * 0.36 - 19, -9, 38, 10, 4, '#8f98b8');
  });
  pen.save();
  pen.translate(0, -height);
  stripedBar(pen, width, 30);
  pen.restore();
}

/** A cone standing on the origin. */
export function cone(pen) {
  path(pen, '#ff7a2f', 'M-22-8L-7-70Q0-76 7-70L22-8Z');
  path(pen, '#ffffff', 'M-17-28L-12.5-47L12.5-47L17-28Z');
  box(pen, -32, -10, 64, 12, 5, '#ff7a2f');
}

/** A tyre seen from the side. */
export function tyre(pen, x, y, radius) {
  disc(pen, x, y, radius, '#474c6b');
  disc(pen, x, y, radius * 0.72, '#5a6080', 0);
  disc(pen, x, y, radius * 0.45, '#ffc629');
}

/** A puff of dust. */
export function dust(pen, x, y, size) {
  const puffs = [[-0.8, 0.1, 0.55], [0.8, 0.1, 0.55], [0, -0.3, 0.75]];
  puffs.forEach(([left, top, radius]) => disc(pen, x + left * size, y + top * size, radius * size, '#f3e3c8'));
  puffs.forEach(([left, top, radius]) => disc(pen, x + left * size, y + top * size, radius * size - 2.5, '#f3e3c8', 0));
}

/** A builder's helmet, its rim on the origin. */
export function helmet(pen) {
  path(pen, '#ffc629', 'M-50 2C-50-62 50-62 50 2Z');
  path(pen, '#ffdf7a', 'M-12-46Q0-52 12-46L10 0L-10 0Z');
  box(pen, -60, -4, 124, 14, 7, '#ffc629');
}

/** A banana peel lying around the origin. */
export function bananaPeel(pen) {
  path(pen, '#ffd23f', 'M-6-30C-34-34-70-14-84 8Q-78 18-68 12C-50 0-32-4-14-2Z');
  path(pen, '#ffd23f', 'M6-30C34-34 70-14 84 8Q78 18 68 12C50 0 32-4 14-2Z');
  path(pen, '#fff3b8', 'M-16-26C-34-8-34 12-26 26Q-14 30-10 20C-8 8-2 0 4-8Z');
  path(pen, '#ffe27a', 'M16-26C34-8 34 12 26 26Q14 30 10 20C8 8 2 0-4-8Z');
  path(pen, '#ffd23f', 'M-18-22Q-14-44-6-56L8-56Q14-42 18-22Q0-10-18-22Z');
  path(pen, '#8a5a3c', 'M-7-54L-5-68L8-68L9-54Z');
}

/** A drop of water. */
export const drop = (pen, x, y, size, angle) =>
  placed(pen, x, y, angle, () => {
    pen.scale(size, size);
    path(pen, '#5fc0f5', 'M0-16C10-2 11 12 0 12C-11 12-10-2 0-16Z', 5 / size);
  });

/** The strokes behind something fast, each `[x, y, length]`. */
export const speed = (pen, marks) => strokes(pen, marks.map(([x, y, length]) => [x, y, x + length, y]), 7);

/** A crown, its base on the point. */
export function crown(pen, x, y, size, angle = 0) {
  placed(pen, x, y, angle, () => {
    pen.scale(size, size);
    path(pen, '#ffc629', 'M-30 0L-36-34L-16-18L0-42L16-18L36-34L30 0Z');
    disc(pen, 0, -10, 5, '#ee3b2b', 0);
    [[-36, -36], [0, -45], [36, -36]].forEach(([left, top]) => disc(pen, left, top, 5, '#ffe27a', 4));
  });
}

/** A heart. */
export function heart(pen, x, y, size, angle = 0) {
  placed(pen, x, y, angle, () => {
    pen.scale(size, size);
    path(pen, '#ff5f7e', 'M0 16C-26-2-18-20-7-18Q0-17 0-9Q0-17 7-18C18-20 26-2 0 16Z', 5 / size);
  });
}

/** A cartoon face: happy, shocked or dizzy. */
export function face(pen, x, y, size, mood) {
  placed(pen, x, y, 0, () => {
    pen.scale(size, size);
    [-1, 1].forEach((side) => {
      if (mood === 'happy') line(pen, () => pen.arc(side * 15, 0, 7, Math.PI, FULL), 5);
      if (mood === 'shocked') {
        disc(pen, side * 15, -2, 9, '#ffffff', 4);
        disc(pen, side * 15, -2, 3.5, INK, 0);
      }
      if (mood === 'dizzy') strokes(pen, [[side * 15 - 6, -8, side * 15 + 6, 4], [side * 15 + 6, -8, side * 15 - 6, 4]], 5);
      oval(pen, side * 27, 11, 6, 4, '#ff8f9c', 0);
    });
    if (mood === 'happy') path(pen, '#a3273b', 'M-9 9Q0 13 9 9Q8 22 0 22Q-8 22-9 9Z', 4);
    else oval(pen, 0, 17, 5, 7, '#a3273b', 4);
  });
}

function lattice(pen, x, y, width, height, step) {
  pen.save();
  pen.beginPath();
  pen.rect(x, y, width, height);
  pen.fillStyle = '#cfeaf7';
  pen.fill();
  pen.clip();
  const places = Array.from({ length: Math.ceil((width + height) / step) }, (_, index) => x - height + index * step);
  strokes(pen, places.flatMap((left) => [[left, y, left + height, y + height], [left + height, y, left, y + height]]), 3.5, '#ffffff');
  pen.restore();
}

/** A football goal with its net. */
export function goal(pen, x, y, width, height, step = 22) {
  lattice(pen, x, y, width, height, step);
  const frame = () => {
    pen.moveTo(x, y + height);
    pen.lineTo(x, y);
    pen.lineTo(x + width, y);
    pen.lineTo(x + width, y + height);
  };
  line(pen, frame, 18);
  line(pen, frame, 9, '#ffffff');
}

/** The backboard and the back half of the ring. */
export function hoopBoard(pen) {
  box(pen, -82, -92, 164, 104, 12, '#ffffff', 6);
  box(pen, -34, -58, 68, 52, 5, 'transparent', 6);
  line(pen, () => pen.roundRect(-34, -58, 68, 52, 5), 4, '#ee3b2b');
  line(pen, () => pen.ellipse(0, 16, 48, 13, 0, Math.PI, FULL), 13);
  line(pen, () => pen.ellipse(0, 16, 48, 13, 0, Math.PI, FULL), 6, '#ee3b2b');
}

/** The net and the front half of the ring. */
export function hoopNet(pen) {
  const strings = () => {
    [-46, -24, 0, 24, 46].forEach((left, index) => {
      if (index < 4) {
        pen.moveTo(left, 24);
        pen.lineTo(left * 0.62 + 16, 58);
        pen.lineTo(left * 0.5 + 6, 92);
      }
      if (index > 0) {
        pen.moveTo(left, 24);
        pen.lineTo(left * 0.62 - 16, 58);
        pen.lineTo(left * 0.5 - 6, 92);
      }
    });
  };
  line(pen, strings, 10);
  line(pen, strings, 4.5, '#ffffff');
  line(pen, () => pen.ellipse(0, 16, 48, 13, 0, 0, Math.PI), 15);
  line(pen, () => pen.ellipse(0, 16, 48, 13, 0, 0, Math.PI), 7, '#ee3b2b');
}

/** A skateboard with its wheels on the origin. */
export function skateboard(pen) {
  [-46, 46].forEach((left) => disc(pen, left, -10, 11, '#ffc629'));
  const board = () => {
    pen.moveTo(-88, -40);
    pen.quadraticCurveTo(-76, -24, -56, -24);
    pen.lineTo(56, -24);
    pen.quadraticCurveTo(76, -24, 88, -40);
  };
  line(pen, board, 17);
  line(pen, board, 8, '#e84f8a');
}

/** A pair of sunglasses. */
export function sunglasses(pen) {
  strokes(pen, [[-50, -10, 50, -10]], 9);
  [-1, 1].forEach((side) => {
    path(pen, '#23264d', side < 0 ? 'M-44-12H-6Q-6 16-24 16Q-44 16-44-12Z' : 'M44-12H6Q6 16 24 16Q44 16 44-12Z');
    strokes(pen, [[side * 25 - 9, -2, side * 25, -7]], 5, '#ffffff');
  });
}

/** A toy cannon aimed up to the right. */
export function cannon(pen) {
  placed(pen, 0, -40, -0.62, () => {
    path(pen, '#4a5bb8', 'M-46-26Q-66 0-46 26L62 32V-32Z', 6);
    box(pen, 54, -38, 20, 76, 7, '#ffc629', 6);
    box(pen, -18, -30, 14, 60, 4, '#ffc629', 5);
  });
  disc(pen, -8, -28, 30, '#c9824b', 6);
  disc(pen, -8, -28, 9, '#ffc629');
  const spokes = Array.from({ length: 8 }, (_, index) => (index * Math.PI) / 4);
  strokes(pen, spokes.map((angle) => [13, 27].flatMap((reach) => [-8 + Math.cos(angle) * reach, -28 + Math.sin(angle) * reach])), 5);
}

/** A pair of binoculars. */
export function binoculars(pen) {
  box(pen, -12, -10, 24, 14, 4, '#5a6080');
  [-1, 1].forEach((side) => {
    disc(pen, side * 23, 0, 21, '#5a6080', 6);
    disc(pen, side * 23, 0, 13, '#a9dcff', 5);
    line(pen, () => pen.arc(side * 23, 0, 7, Math.PI, Math.PI * 1.5), 4, '#ffffff');
  });
}

/** A shocked kite with its tail. */
export function kite(pen) {
  const tail = () => {
    pen.moveTo(0, 62);
    pen.bezierCurveTo(-36, 92, 34, 104, -6, 142);
  };
  line(pen, tail, 5);
  [[-10, 88], [8, 116]].forEach(([left, top]) => path(pen, '#ffc629', `M${left} ${top}l-17-11v22zM${left} ${top}l17-11v22z`));
  path(pen, '#8a5fd0', 'M0-66L-56-8L0 62Z', 6);
  path(pen, '#ff8fc0', 'M0-66L56-8L0 62Z', 6);
  face(pen, 0, -4, 1.05, 'shocked');
}

/** A dizzy tree standing on the origin. */
export function tree(pen) {
  path(pen, '#a86a3a', 'M-20 0Q-12-40-16-84H16Q12-40 22 0Z', 6);
  const leaves = [[-54, -108, 40], [54, -108, 40], [-34, -158, 44], [34, -158, 44], [0, -106, 48]];
  leaves.forEach(([left, top, radius]) => disc(pen, left, top, radius, '#3fae53', 11));
  leaves.forEach(([left, top, radius]) => disc(pen, left, top, radius, '#3fae53', 0));
  [[-58, -160], [14, -186]].forEach(([left, top]) => oval(pen, left, top, 13, 8, '#7dd377', 0));
  [[-70, -98], [68, -116], [44, -86]].forEach(([left, top]) => disc(pen, left, top, 8, '#ee3b2b', 4));
  face(pen, 0, -120, 1.2, 'dizzy');
}

/** The planet. */
export function globe(pen, x, y, radius) {
  disc(pen, x, y, radius, '#4fb4ee', 0);
  pen.save();
  pen.beginPath();
  pen.arc(x, y, radius, 0, FULL);
  pen.clip();
  pen.translate(x, y);
  pen.scale(radius / 80, radius / 80);
  path(pen, '#6ccb5f', 'M-84-34Q-50-70-26-50Q-8-36-28-18Q-44-6-34 14Q-28 34-46 44Q-66 30-72 4Z');
  path(pen, '#6ccb5f', 'M8-84Q46-70 72-40Q84-10 60-2Q40 4 36-18Q28-34 12-40Q-4-56 8-84Z');
  path(pen, '#6ccb5f', 'M10 20Q34 8 52 24Q60 44 38 66Q20 70 14 48Z');
  pen.restore();
  line(pen, () => pen.arc(x, y, radius, 0, FULL), 6);
}

/** A cheering pet standing on a point, `height` tall. */
export function pet(pen, kind, x, y, height, pose = {}, angle = 0) {
  placed(pen, x, y, angle, () => drawPetOfHeight(pen, kind, height, { ...PET_POSE, ...pose }));
}
