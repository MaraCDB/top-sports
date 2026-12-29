import { drawBackdrop, drawTallBackdrop } from '../../art/backdrop.js';
import { drawMeatball } from '../../art/treats.js';
import { FULL, INK, drawBall, drawForceRing, loadImages, tracePath } from '../scene.js';
import { pitchView } from './match.js';
import { BALL, GOAL, KEEPER } from './physics.js';

const WIDE = { width: 1493, height: 640, groundRow: 508 };
const TALL = { width: 757, height: 1300, baseline: 900 };
const WALL_Z = 11.8;
const GOAL_AREA = { half: 2.8, front: 4.4 };
const GRASS = { depth: 5 / 3, glow: 9, greens: [{ tone: '101 42%', light: 49 }, { tone: '89 56%', light: 57 }] };
const NET = { color: '#ffffffc0', columns: 10, rows: 6 };
const KEEPER_BOX = { left: -90, top: -208, width: 180, height: 214, body: 187 };
const FIFTH = FULL / 5;

/** Loads the two pitch pictures and the two of the keeper; one that fails to load is left undefined. */
export const loadPictures = () =>
  loadImages({ pitch: 'pitch.webp', pitchWide: 'pitch-wide.webp', keeperReady: 'keeper-ready.svg', keeperSave: 'keeper-save.svg' });

function drawLine(pen, { scale, project }, points, width, color) {
  tracePath(pen, project, points);
  pen.lineCap = pen.lineJoin = 'round';
  pen.lineWidth = width * scale;
  pen.strokeStyle = color;
  pen.stroke();
}

function drawGrass(pen, view, { project }) {
  const wall = project(0, 0, WALL_Z).y;
  for (let index = 0, top = wall; top < view.height; index += 1, top = project(0, 0, WALL_Z - index * GRASS.depth).y) {
    const { tone, light } = GRASS.greens[index % 2];
    const farness = (view.height - top) / (view.height - wall);
    pen.fillStyle = `hsl(${tone} ${(light + GRASS.glow * farness).toFixed(1)}%)`;
    pen.fillRect(0, top, view.width, view.height - top);
  }
}

function drawPitchLines(pen, view, pitch) {
  const { z } = GOAL;
  const { half, front } = GOAL_AREA;
  const side = view.width / pitch.project(0, 0, z).size;
  drawLine(pen, pitch, [[-side, 0, z], [side, 0, z]], 4, '#ffffff');
  drawLine(pen, pitch, [[-half, 0, z], [-half, 0, front], [half, 0, front], [half, 0, z]], 4.5, '#ffffff');
  const spot = pitch.project(0, 0, 0);
  pen.beginPath();
  pen.ellipse(spot.x, spot.y, spot.size * 0.13, spot.size * 0.05, 0, 0, FULL);
  pen.fillStyle = '#ffffff';
  pen.fill();
}

function drawGround(pen, view, pitch, pictures) {
  if (!view.isWide && pictures.pitch) {
    drawTallBackdrop(pen, { ...TALL, image: pictures.pitch }, view, pitch.project(0, 0, GOAL.z).y);
  } else {
    const picture = view.isWide ? { ...WIDE, image: pictures.pitchWide } : undefined;
    drawBackdrop(pen, picture, view, { ground: pitch.project(0, 0, WALL_Z).y / view.height, color: '#6bb349' });
    drawGrass(pen, view, pitch);
  }
  drawPitchLines(pen, view, pitch);
}

function drawNet(pen, pitch, swing) {
  const { z, half, height, depth } = GOAL;
  const back = z + depth + Math.sin(swing * 14) * 0.25 * swing;
  for (let column = 0; column <= NET.columns; column += 1) {
    const x = -half + (half * 2 * column) / NET.columns;
    drawLine(pen, pitch, [[x, height, z], [x, height, back], [x, 0, back]], 1.5, NET.color);
  }
  for (let row = 0; row <= NET.rows; row += 1) {
    const y = (height * row) / NET.rows;
    drawLine(pen, pitch, [[-half, y, z], [-half, y, back], [half, y, back], [half, y, z]], 1.5, NET.color);
  }
}

function drawFrame(pen, pitch) {
  const { z, half, height } = GOAL;
  const frame = [[-half, 0, z], [-half, height, z], [half, height, z], [half, 0, z]];
  drawLine(pen, pitch, frame, 13, INK);
  drawLine(pen, pitch, frame, 8, '#ffffff');
}

function drawKeeper(pen, { project }, keeper, picture) {
  const { x, y, size } = project(keeper.x, 0, KEEPER.z);
  pen.fillStyle = '#23264d40';
  pen.beginPath();
  pen.ellipse(x, y, 0.5 * size, 0.09 * size, 0, 0, FULL);
  pen.fill();
  if (!picture) return;
  const { left, top, width, height, body } = KEEPER_BOX;
  const unit = (KEEPER.height * size) / body;
  const step = Math.sin(keeper.turn * 9) * keeper.range;
  pen.save();
  pen.translate(x, y - (Math.abs(step) * 0.06 + keeper.lift) * size);
  pen.rotate(step * 0.05);
  pen.drawImage(picture, left * unit, top * unit, width * unit, height * unit);
  pen.restore();
}

function drawPatch(pen, x, y, radius, spin) {
  pen.beginPath();
  for (let corner = 0; corner < 5; corner += 1) {
    const angle = spin + corner * FIFTH;
    pen.lineTo(x + Math.sin(angle) * radius, y - Math.cos(angle) * radius);
  }
  pen.closePath();
  pen.fill();
}

function drawLeatherBall(pen, radius) {
  pen.beginPath();
  pen.arc(0, 0, radius, 0, FULL);
  pen.fillStyle = '#ffffff';
  pen.fill();
  pen.save();
  pen.clip();
  pen.fillStyle = pen.strokeStyle = INK;
  pen.lineWidth = radius * 0.07;
  drawPatch(pen, 0, 0, radius * 0.36, 0);
  for (let seam = 0; seam < 5; seam += 1) {
    const angle = seam * FIFTH;
    const x = Math.sin(angle) * radius;
    const y = -Math.cos(angle) * radius;
    pen.beginPath();
    pen.moveTo(x * 0.36, y * 0.36);
    pen.lineTo(x * 0.75, y * 0.75);
    pen.stroke();
    drawPatch(pen, x, y, radius * 0.34, angle + Math.PI);
  }
  pen.restore();
  pen.beginPath();
  pen.arc(0, 0, radius, 0, FULL);
  pen.lineWidth = radius * 0.1;
  pen.strokeStyle = INK;
  pen.stroke();
}

/** Paints the whole canvas with the pitch, the goal, the keeper and the ball as `state` says; `state` is only read. */
export function drawScene(pen, view, state, { hasTreat, pictures }) {
  const pitch = pitchView(view);
  const { hand, ball, keeper } = state;
  const isInGoal = ball?.result === 'goal';
  const isBehind = ['high', 'wide'].includes(ball?.result);
  const paintBall = () => drawBall(pen, pitch.project, ball ?? hand, { radius: BALL, paint: hasTreat ? drawMeatball : drawLeatherBall });

  drawGround(pen, view, pitch, pictures);
  if (isBehind) paintBall();
  drawNet(pen, pitch, state.netSwing);
  if (isInGoal) paintBall();
  drawFrame(pen, pitch);
  drawKeeper(pen, pitch, keeper, ball?.result === 'saved' ? pictures.keeperSave : pictures.keeperReady);
  if (!isInGoal && !isBehind) paintBall();
  if (state.phase === 'charging') drawForceRing(pen, pitch, state, { radius: BALL, fitWidth: view.width });
}
