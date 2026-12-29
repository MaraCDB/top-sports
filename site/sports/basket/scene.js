import { drawBackdrop } from '../../art/backdrop.js';
import { drawWatermelon } from '../../art/treats.js';
import { drawHelper } from './helpers.js';
import { courtView } from './match.js';
import { BALL, BOARD, BOARD_Z, CAMERA, HELPERS, HOOP_Z, RIM } from './physics.js';

const INK = '#23264d';
const FULL = Math.PI * 2;
const GROUND = '#e6864e';
const WIDE = { width: 1493, height: 640, groundRow: 530, ground: 0.75 };
const TALL = { width: 782, height: 1264, baseline: 971 };
const BASELINE_Z = 5.5;
const PAINTED = { middle: 391, horizon: 550, scale: 0.4874, line: '#fbdeca', key: '#578fbe' };

const loadImage = (name) =>
  new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(undefined);
    image.src = new URL(`../../art/${name}`, import.meta.url).href;
  });

/** Loads the two court pictures; one that fails to load is left undefined. */
export async function loadPictures() {
  const [court, courtWide] = await Promise.all([loadImage('court.webp'), loadImage('court-wide.webp')]);
  return { court, courtWide };
}

/** Paints the court lines on the ground, in the coordinates of the tall picture, whose horizon is the camera's. */
function drawCourtLines(pen, view, { scale, project }) {
  const eye = project(0, CAMERA.y, 0);
  pen.save();
  pen.translate(eye.x, eye.y);
  pen.scale(PAINTED.scale * scale, PAINTED.scale * scale);
  pen.translate(-PAINTED.middle, -PAINTED.horizon);
  pen.lineWidth = 7;
  pen.lineJoin = pen.lineCap = 'round';
  pen.strokeStyle = PAINTED.line;

  pen.fillStyle = PAINTED.key;
  pen.beginPath();
  [[245, 975], [540, 975], [589, 1109], [193, 1109]].forEach(([x, y]) => pen.lineTo(x, y));
  pen.closePath();
  pen.fill();
  pen.stroke();

  pen.beginPath();
  pen.moveTo(PAINTED.middle - view.width / scale, TALL.baseline);
  pen.lineTo(PAINTED.middle + view.width / scale, TALL.baseline);
  pen.moveTo(71, 975);
  pen.lineTo(20, 1050);
  pen.bezierCurveTo(-14, 1105, 60, 1150, 150, 1178);
  pen.bezierCurveTo(220, 1201, 300, 1215, 391, 1215);
  pen.bezierCurveTo(482, 1215, 562, 1201, 632, 1178);
  pen.bezierCurveTo(722, 1150, 796, 1105, 762, 1050);
  pen.lineTo(711, 975);
  pen.moveTo(194, 1110);
  pen.bezierCurveTo(180, 1140, 270, 1170, 391, 1170);
  pen.bezierCurveTo(512, 1170, 602, 1140, 588, 1110);
  [[203, 228, 1017, 14], [188, 208, 1052, 6], [174, 195, 1087, 6]].forEach(([from, to, y, height]) => {
    pen.fillStyle = PAINTED.line;
    pen.fillRect(from, y - height / 2, to - from, height);
    pen.fillRect(PAINTED.middle * 2 - to, y - height / 2, to - from, height);
  });
  pen.stroke();

  pen.setLineDash([28, 26]);
  pen.beginPath();
  pen.moveTo(200, 1106);
  pen.bezierCurveTo(240, 1074, 310, 1057, 391, 1057);
  pen.bezierCurveTo(472, 1057, 542, 1074, 582, 1106);
  pen.stroke();
  pen.restore();
}

function drawGround(pen, view, court, pictures) {
  const baseline = court.project(0, 0, BASELINE_Z).y;
  if (view.isWide) {
    drawBackdrop(pen, { ...WIDE, image: pictures.courtWide }, view, { ground: WIDE.ground, color: GROUND });
  } else if (pictures.court) {
    const tall = Math.max((view.width * TALL.height) / TALL.width, (baseline * TALL.height) / TALL.baseline, ((view.height - baseline) * TALL.height) / (TALL.height - TALL.baseline));
    const wide = (tall * TALL.width) / TALL.height;
    pen.drawImage(pictures.court, (view.width - wide) / 2, baseline - (tall * TALL.baseline) / TALL.height, wide, tall);
    return;
  } else {
    drawBackdrop(pen, undefined, view, { ground: (baseline - 8 * court.scale) / view.height, color: GROUND });
  }
  drawCourtLines(pen, view, court);
}

function drawPolygon(pen, { scale, project }, points, fill, line) {
  pen.beginPath();
  points.forEach(([x, y, z]) => {
    const spot = project(x, y, z);
    pen.lineTo(spot.x, spot.y);
  });
  pen.closePath();
  if (fill) {
    pen.fillStyle = fill;
    pen.fill();
  }
  pen.lineWidth = line * scale;
  pen.strokeStyle = INK;
  pen.stroke();
}

function drawHoopBack(pen, court, { x, y }) {
  const z = BOARD_Z;
  drawPolygon(pen, court, [[x - 0.45, 0, z + 0.2], [x + 0.45, 0, z + 0.2], [x + 0.35, 0.22, z + 0.2], [x - 0.35, 0.22, z + 0.2]], '#6a48b8', 3);
  [-0.3, 0.3].forEach((side) => {
    const wheel = court.project(x + side, 0.02, z + 0.1);
    pen.beginPath();
    pen.arc(wheel.x, wheel.y, 0.1 * wheel.size, 0, FULL);
    pen.fillStyle = INK;
    pen.fill();
  });
  drawPolygon(pen, court, [[x - 0.08, 0.2, z + 0.1], [x + 0.08, 0.2, z + 0.1], [x + 0.08, y, z + 0.1], [x - 0.08, y, z + 0.1]], '#8867d6', 3);
  const { halfWidth, below, above } = BOARD;
  drawPolygon(pen, court, [[x - halfWidth, y - below, z], [x + halfWidth, y - below, z], [x + halfWidth, y + above, z], [x - halfWidth, y + above, z]], '#ffffff', 4);
  drawPolygon(pen, court, [[x - 0.27, y + 0.12, z], [x + 0.27, y + 0.12, z], [x + 0.27, y + 0.52, z], [x - 0.27, y + 0.52, z]], null, 4);
}

function drawRim(pen, { scale, project }, hoop, from, to) {
  pen.beginPath();
  for (let part = 0; part <= 16; part += 1) {
    const angle = from + ((to - from) * part) / 16;
    const spot = project(hoop.x + Math.cos(angle) * RIM, hoop.y, HOOP_Z + Math.sin(angle) * RIM);
    pen.lineTo(spot.x, spot.y);
  }
  pen.lineCap = 'round';
  pen.lineWidth = 11 * scale;
  pen.strokeStyle = INK;
  pen.stroke();
  pen.lineWidth = 6 * scale;
  pen.strokeStyle = '#e5342b';
  pen.stroke();
}

function drawNet(pen, { scale, project }, hoop, swing) {
  const depth = 0.42 + Math.sin(swing * 14) * 0.1 * swing;
  pen.lineWidth = 2.5 * scale;
  pen.strokeStyle = '#ffffff';
  pen.beginPath();
  for (let knot = 0; knot < 8; knot += 1) {
    const top = Math.PI * (1 + knot / 7);
    const from = project(hoop.x + Math.cos(top) * RIM, hoop.y, HOOP_Z + Math.sin(top) * RIM);
    [-0.4, 0.4].forEach((twist) => {
      const to = project(hoop.x + Math.cos(top + twist) * 0.19, hoop.y - depth, HOOP_Z + Math.sin(top + twist) * 0.19);
      pen.moveTo(from.x, from.y);
      pen.lineTo(to.x, to.y);
    });
  }
  pen.stroke();
}

function drawOrangeBall(pen, radius) {
  pen.beginPath();
  pen.arc(0, 0, radius, 0, FULL);
  pen.fillStyle = '#ff8a1f';
  pen.fill();
  pen.lineWidth = radius * 0.1;
  pen.strokeStyle = INK;
  pen.stroke();
  pen.clip();
  pen.lineWidth = radius * 0.07;
  pen.beginPath();
  pen.moveTo(-radius, 0);
  pen.lineTo(radius, 0);
  pen.moveTo(0, -radius);
  pen.lineTo(0, radius);
  pen.stroke();
  [-1.25, 1.25].forEach((side) => {
    pen.beginPath();
    pen.arc(side * radius, 0, radius * 0.8, 0, FULL);
    pen.stroke();
  });
}

function drawBall(pen, { project }, { x, y, z, turn = 0 }, hasTreat) {
  const shadow = project(x, 0, z);
  pen.fillStyle = '#23264d40';
  pen.beginPath();
  pen.ellipse(shadow.x, shadow.y, BALL * shadow.size, BALL * shadow.size * 0.3, 0, 0, FULL);
  pen.fill();
  const spot = project(x, y, z);
  pen.save();
  pen.translate(spot.x, spot.y);
  pen.rotate(turn);
  (hasTreat ? drawWatermelon : drawOrangeBall)(pen, BALL * spot.size);
  pen.restore();
}

function drawForceRing(pen, { scale, project }, { hand, force }) {
  const { x, y, size } = project(hand.x, hand.y, hand.z);
  const radius = BALL * size + 13 * scale;
  const top = -Math.PI / 2;
  const arc = (turn, color, width) => {
    pen.beginPath();
    pen.arc(x, y, radius, top, top + turn);
    pen.lineWidth = width * scale;
    pen.strokeStyle = color;
    pen.stroke();
  };
  pen.lineCap = 'butt';
  arc(FULL, INK, 18);
  arc(FULL, '#ffffff', 12);
  arc(FULL * force, '#e5342b', 12);
}

/** Paints the whole canvas with the court, the hoop, the ball and its helper as `state` says; `state` is only read. */
export function drawScene(pen, view, state, { hasTreat, pictures }) {
  const court = courtView(view);
  const { hoop, hand, ball, comeback } = state;
  const spot = ball ?? hand;
  const isHelped = Boolean(comeback?.helper);
  const isBehind = !isHelped && spot.z > BOARD_Z;
  const isInNet = !isHelped && !isBehind && ball !== null && ball.y < hoop.y && ball.z > HOOP_Z - RIM;
  const paintBall = () => drawBall(pen, court, spot, hasTreat);

  drawGround(pen, view, court, pictures);
  if (isBehind) paintBall();
  drawHoopBack(pen, court, hoop);
  drawRim(pen, court, hoop, 0, Math.PI);
  if (isInNet) paintBall();
  drawNet(pen, court, hoop, state.netSwing);
  drawRim(pen, court, hoop, Math.PI, FULL);
  if (isHelped) {
    const { helper, kind } = comeback;
    const point = court.project(helper.x, helper.y, helper.z);
    const isOnGround = HELPERS[kind].move !== 'fly';
    if (isOnGround) drawHelper(pen, comeback, point);
    paintBall();
    if (!isOnGround) drawHelper(pen, comeback, point);
  } else if (!isInNet && !isBehind) {
    paintBall();
  }
  if (state.phase === 'charging') drawForceRing(pen, court, state);
}
