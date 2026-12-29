const INK = '#23264d';
const FULL = Math.PI * 2;
const UNITS = 275;
const paths = {};

const PALETTES = {
  dog: ['#f4d7a4', '#fff7e6', '#9c5a2e', '#ff8f8f'],
  cat: ['#ff9d4d', '#fff0d8', '#e2702a', '#ffb9b0'],
  rabbit: ['#fff4ec', '#ffffff', '#e3c7bd', '#ffa3b5'],
  hamster: ['#f2b266', '#fffaf0', '#c97a35', '#ffa9b4'],
  turtle: ['#9bd45f', '#fff3c4', '#2f9e6b', '#ffc629'],
  parrot: ['#62c44c', '#ffe45e', '#2c8f45', '#ff9a2e'],
};

const BODY = 'M-60-10C-88-60-64-142 0-142C64-142 88-60 60-10C40 6-40 6-60-10Z';
const HEAD = 'M-100 8C-104-60-58-90 0-90C58-90 104-60 100 8C96 60 52 80 0 80C-52 80-96 60-100 8Z';

const pathOf = (data) => (paths[data] ??= new Path2D(data));

function oval(pen, x, y, radiusX, radiusY, turn = 0) {
  pen.beginPath();
  pen.ellipse(x, y, radiusX, radiusY, turn, 0, FULL);
}

function fillOval(pen, fill, x, y, radiusX, radiusY, turn) {
  pen.fillStyle = fill;
  oval(pen, x, y, radiusX, radiusY, turn);
  pen.fill();
}

const dot = (pen, x, y, radius, fill) => fillOval(pen, fill, x, y, radius, radius);

function outline(pen, width = 7) {
  pen.strokeStyle = INK;
  pen.lineWidth = width;
  pen.stroke();
}

/** Fills the outline written in the SVG path `data`, then draws it in ink when `width` is not 0. */
export function paintPath(pen, data, fill, width = 7) {
  const path = pathOf(data);
  pen.fillStyle = fill;
  pen.fill(path);
  if (!width) return;
  pen.strokeStyle = INK;
  pen.lineWidth = width;
  pen.stroke(path);
}

function rope(pen, data, color, width) {
  const path = pathOf(data);
  pen.strokeStyle = INK;
  pen.lineWidth = width + 13;
  pen.stroke(path);
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.stroke(path);
}

function mirrored(pen, draw) {
  [-1, 1].forEach((side) => {
    pen.save();
    pen.scale(side, 1);
    draw(side);
    pen.restore();
  });
}

function line(pen, ...points) {
  pen.beginPath();
  points.forEach(([x, y]) => pen.lineTo(x, y));
  pen.stroke();
}

function fillPolygon(pen, fill, ...points) {
  pen.fillStyle = fill;
  pen.beginPath();
  points.forEach(([x, y]) => pen.lineTo(x, y));
  pen.fill();
}

const TAILS = {
  cat: (pen, [body]) => rope(pen, 'M0 0C60 10 78-40 58-78C50-94 64-108 76-104', body, 17),
  dog: (pen, [, , shade]) => rope(pen, 'M0-6C36-10 52-34 50-62', shade, 17),
  rabbit(pen, [, belly]) {
    fillOval(pen, belly, 30, 2, 24, 23);
    outline(pen);
  },
  turtle: (pen, [body]) => paintPath(pen, 'M4-8Q40-14 58 14Q30 26 0 14Z', body),
  hamster(pen, [, , , detail]) {
    fillOval(pen, detail, 34, 8, 17, 13, 0.3);
    outline(pen);
  },
  parrot(pen, [body, , shade]) {
    paintPath(pen, 'M0-14Q48-4 74 44Q40 52 6 24Z', shade);
    paintPath(pen, 'M-6-4Q34 8 50 48Q20 52-6 28Z', body);
  },
};

function shell(pen, [, , shade, detail]) {
  fillOval(pen, detail, 0, -74, 104, 86);
  outline(pen);
  fillOval(pen, shade, 0, -74, 86, 69);
  outline(pen, 5);
  [-1, 1].forEach((side) => {
    [[62, -110, 97, -104], [70, -74, 103, -74], [62, -38, 96, -42]].forEach(([fromX, fromY, toX, toY]) => line(pen, [side * fromX, fromY], [side * toX, toY]));
  });
}

function feet(pen, kind, [body, belly, , detail], step) {
  const fill = { parrot: detail, turtle: body }[kind] ?? belly;
  [-1, 1].forEach((side) => {
    fillOval(pen, fill, side * 34, -5 + Math.min(0, side * step), 32, 16);
    outline(pen);
  });
}

function trunk(pen, kind, [body, belly, shade]) {
  paintPath(pen, BODY, body);
  pen.save();
  pen.clip(pathOf(BODY));
  pen.globalAlpha = 0.28;
  fillOval(pen, shade, 66, -40, 44, 96, 0.15);
  pen.globalAlpha = 1;
  fillOval(pen, belly, -3, -44, kind === 'parrot' ? 56 : 44, kind === 'parrot' ? 82 : 54);
  if (kind === 'turtle') {
    pen.strokeStyle = shade;
    pen.globalAlpha = 0.45;
    pen.lineWidth = 5;
    [-72, -50, -28].forEach((y) => {
      pen.beginPath();
      pen.moveTo(-36, y);
      pen.quadraticCurveTo(-3, y + 10, 32, y);
      pen.stroke();
    });
    pen.globalAlpha = 1;
  }
  pen.restore();
  pen.strokeStyle = INK;
  pen.lineWidth = 7;
  pen.stroke(pathOf(BODY));
}

function arm(pen, kind, [body, belly, shade], side, raise) {
  const isParrot = kind === 'parrot';
  pen.save();
  pen.scale(side, 1);
  pen.translate(56, -104);
  pen.rotate(-raise);
  rope(pen, isParrot ? 'M0 0Q14 26 6 56' : 'M0 0Q8 24 4 44', isParrot ? shade : body, isParrot ? 26 : 24);
  if (!isParrot) dot(pen, 4, 46, 10, belly);
  pen.restore();
}

const EARS = {
  cat: (pen, [body, , , detail]) =>
    mirrored(pen, () => {
      paintPath(pen, 'M22-78L80-132Q94-134 95-116L98-22Z', body);
      paintPath(pen, 'M50-82L79-108L84-54Z', detail, 0);
    }),
  rabbit: (pen, [body, , , detail], ear) =>
    mirrored(pen, (side) => {
      pen.translate(34, -70);
      pen.rotate(0.12 + ear * 2 + (side > 0 ? 0.1 : 0));
      paintPath(pen, 'M-22 6C-36-60-26-122 2-122C30-122 38-58 22 6Z', body);
      paintPath(pen, 'M-10-6C-18-58-12-98 2-98C16-98 20-56 10-6Z', detail, 0);
    }),
  hamster: (pen, [body, , , detail], ear) =>
    mirrored(pen, () => {
      pen.translate(64, -72);
      pen.rotate(ear * 1.5);
      dot(pen, 0, 0, 33, INK);
      dot(pen, 0, 0, 26, body);
      dot(pen, 1, 3, 16, detail);
    }),
  parrot(pen, [body, , shade]) {
    paintPath(pen, 'M34-70Q84-84 112-122Q62-136 14-86Z', shade);
    paintPath(pen, 'M8-78Q46-104 60-142Q12-138-8-84Z', body);
    paintPath(pen, 'M-18-78Q4-108 2-146Q-36-126-36-76Z', shade);
  },
};

const HEAD_MARKS = {
  cat(pen, [, , shade]) {
    [-22, 0, 22].forEach((x) => fillPolygon(pen, shade, [x - 7, -94], [x + 7, -94], [x * 0.8, x ? -60 : -50]));
    [-1, 1].forEach((side) => [4, 26].forEach((y) => fillPolygon(pen, shade, [side * 104, y - 6], [side * 104, y + 8], [side * 74, y + 4])));
  },
  dog: (pen, [, , shade]) => fillOval(pen, shade, 46, -10, 36, 42, 0.2),
  turtle(pen, [, , shade]) {
    pen.globalAlpha = 0.4;
    [[-20, -68, 13, 9], [12, -74, 15, 9], [38, -58, 9, 7]].forEach(([x, y, radiusX, radiusY]) => fillOval(pen, shade, x, y, radiusX, radiusY));
    pen.globalAlpha = 1;
  },
  hamster(pen, [, belly, shade]) {
    pen.fillStyle = shade;
    pen.beginPath();
    pen.moveTo(-20, -96);
    pen.lineTo(20, -96);
    pen.quadraticCurveTo(12, -50, 0, -26);
    pen.quadraticCurveTo(-12, -50, -20, -96);
    pen.fill();
    [-1, 1].forEach((side) => fillOval(pen, belly, side * 62, 46, 48, 40, -side * 0.25));
  },
  parrot(pen, [, belly, shade]) {
    fillOval(pen, belly, -66, 6, 44, 58, 0.12);
    fillOval(pen, belly, 14, 4, 54, 56, -0.12);
    fillOval(pen, belly, -22, 52, 66, 38);
    [[44, 52], [58, 38], [34, 64]].forEach(([x, y]) => fillOval(pen, shade, x, y, 5, 7, 0.5));
  },
};

function dogEars(pen, [, , shade], ear) {
  mirrored(pen, () => {
    pen.translate(66, -72);
    pen.rotate(ear * 2);
    paintPath(pen, 'M-8-4C40-30 74 18 60 78C52 104 26 98 20 70C16 38 10 22-8-4Z', shade);
  });
}

function face(pen, kind, palette) {
  const [body, belly, shade] = palette;
  const isParrot = kind === 'parrot';
  paintPath(pen, HEAD, body);
  pen.save();
  pen.clip(pathOf(HEAD));
  pen.globalAlpha = 0.24;
  fillOval(pen, shade, 92, 34, 54, 92, 0.3);
  pen.globalAlpha = 0.35;
  fillOval(pen, '#fff', -46, -62, 34, 13, -0.5);
  pen.globalAlpha = 1;
  HEAD_MARKS[kind]?.(pen, palette);
  if (!isParrot) fillOval(pen, belly, 0, 42, kind === 'turtle' ? 56 : 44, kind === 'turtle' ? 36 : 32);
  pen.globalAlpha = 0.42;
  if (isParrot) fillOval(pen, '#ff6f8b', 50, 24, 15, 10);
  else [-68, 68].forEach((x) => fillOval(pen, '#ff6f8b', x, 30, 17, 11));
  pen.globalAlpha = 1;
  pen.restore();
  pen.strokeStyle = INK;
  pen.lineWidth = 7;
  pen.stroke(pathOf(HEAD));
}

function openEye(pen, x, y, shineX) {
  fillOval(pen, INK, x, y, 17, 22);
  dot(pen, x - shineX * 6, y - 8, 7.5, '#fff');
  dot(pen, x + shineX * 5, y + 8, 3.6, '#fff');
}

function happyEye(pen, x, y) {
  pen.beginPath();
  pen.arc(x, y, 16, Math.PI + 0.2, -0.2);
  pen.stroke();
}

function eyes(pen, kind, { happy, mouth, look }) {
  const lookX = (look?.x || 0) * 7;
  const lookY = (look?.y || 0) * 6;
  const isSmiling = happy > 0.72 && !mouth;
  pen.strokeStyle = INK;
  pen.lineWidth = 8;
  if (kind !== 'parrot') {
    mirrored(pen, (side) => {
      if (isSmiling) happyEye(pen, 40, 8);
      else openEye(pen, 40 + side * lookX, lookY, side);
    });
    return;
  }
  [[-72, 0.72], [22, 1.06]].forEach(([x, width]) => {
    pen.save();
    pen.translate(x + lookX * 0.7, -4 + lookY);
    pen.scale(width, 1);
    if (isSmiling) happyEye(pen, 0, 8);
    else openEye(pen, 0, 0, 1);
    pen.restore();
  });
}

function beak(pen, [, , , detail], mouth) {
  pen.save();
  pen.translate(-26, 30);
  pen.rotate(-mouth * 0.5);
  paintPath(pen, `M-22-4Q-20 ${20 + mouth * 16}-2 ${22 + mouth * 14}Q14 ${18 + mouth * 8} 16-4Z`, mouth > 0.05 ? '#b8402a' : '#5a4f7a', 6);
  pen.restore();
  paintPath(pen, 'M-6-14Q12 4 2 30Q-10 36-26 36Q-38 40-42 62Q-46 68-52 62Q-74 32-64 6Q-52-22-24-24Q-12-22-6-14Z', detail, 6);
  pen.globalAlpha = 0.6;
  fillOval(pen, '#fff', -50, 8, 6, 13, 0.35);
  pen.globalAlpha = 1;
  dot(pen, -20, -6, 3.4, INK);
}

function openMouth(pen, mouth) {
  pen.save();
  oval(pen, 0, 46, 13 + mouth * 9, 5 + mouth * 19);
  pen.fillStyle = '#8c1f3d';
  pen.fill();
  pen.save();
  pen.clip();
  fillOval(pen, '#ff7d92', 0, 58 + mouth * 10, 14, 12);
  pen.restore();
  oval(pen, 0, 46, 13 + mouth * 9, 5 + mouth * 19);
  outline(pen, 6);
  pen.restore();
}

function closedMouth(pen, kind) {
  pen.strokeStyle = INK;
  pen.lineWidth = 6;
  pen.beginPath();
  pen.moveTo(-19, 36);
  pen.quadraticCurveTo(-13, 50, 0, 38);
  pen.quadraticCurveTo(13, 50, 19, 36);
  pen.stroke();
  if (kind === 'rabbit' || kind === 'hamster') {
    pen.fillStyle = '#fff';
    pen.fillRect(-7, 43, 14, 13);
    pen.lineWidth = 4;
    pen.strokeRect(-7, 43, 14, 13);
  }
}

function muzzle(pen, kind, palette, mouth) {
  if (kind === 'parrot') {
    beak(pen, palette, mouth);
    return;
  }
  if (mouth > 0.05) openMouth(pen, mouth);
  else closedMouth(pen, kind);
  if (kind === 'turtle') [-13, 13].forEach((x) => dot(pen, x, 26, 4.5, INK));
  else paintPath(pen, 'M-12 20Q0 12 12 20Q10 32 0 34Q-10 32-12 20Z', kind === 'dog' ? INK : '#f0637f', kind === 'dog' ? 0 : 5);
  if (kind === 'cat' || kind === 'hamster') {
    pen.strokeStyle = INK;
    pen.lineWidth = 4;
    [-1, 1].forEach((side) => [32, 44].forEach((y) => line(pen, [side * 56, y], [side * 98, y + (y - 38) * 1.4])));
  }
}

/**
 * Draws a pet standing on the origin, about 275 units tall, y growing downwards.
 * `pose` is `{ t, happy, armL, armR, walk, mouth, look: { x, y }, tilt }`.
 */
export function drawPet(pen, kind, pose) {
  const palette = PALETTES[kind];
  const { t, happy, armL, armR, walk, mouth = 0, look, tilt = 0 } = pose;
  const isParrot = kind === 'parrot';
  const wag = Math.sin(t * (4 + 6 * happy)) * (0.12 + 0.22 * happy);
  const breath = Math.sin(t * 2.6) * 0.012;
  const areArmsUp = Math.max(armL, armR) > 1.2;
  const drawArms = () => {
    arm(pen, kind, palette, -1, armL);
    arm(pen, kind, palette, 1, armR);
  };

  pen.save();
  pen.lineCap = pen.lineJoin = 'round';
  pen.scale(1 - breath, 1 + breath);
  pen.save();
  pen.translate(38, -34);
  pen.rotate(wag);
  TAILS[kind](pen, palette);
  pen.restore();
  if (kind === 'turtle') shell(pen, palette);
  feet(pen, kind, palette, walk ? Math.sin(t * 13) * 9 : 0);
  trunk(pen, kind, palette);
  if (!areArmsUp) drawArms();

  pen.save();
  pen.translate((look?.x || 0) * 7, -186 + (look?.y || 0) * 5);
  pen.rotate(tilt + (isParrot ? 0.1 : 0));
  const ear = Math.sin(t * 2.3) * 0.03 + (happy > 0.5 ? Math.sin(t * 11) * 0.05 : 0);
  EARS[kind]?.(pen, palette, ear);
  face(pen, kind, palette);
  if (kind === 'dog') dogEars(pen, palette, ear);
  eyes(pen, kind, { happy, mouth, look });
  muzzle(pen, kind, palette, mouth);
  pen.restore();

  if (areArmsUp) drawArms();
  pen.restore();
}

/** Draws a pet like `drawPet`, `height` tall in the units of the pen. */
export function drawPetOfHeight(pen, kind, height, pose) {
  pen.save();
  pen.scale(height / UNITS, height / UNITS);
  drawPet(pen, kind, pose);
  pen.restore();
}
