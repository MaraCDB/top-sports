import { drawPet } from '../../art/pet.js';
import { HELPERS } from './physics.js';

const INK = '#23264d';
const FULL = Math.PI * 2;
const PET_UNITS = 275;

function outlined(pen, fill, width = 0.025) {
  pen.fillStyle = fill;
  pen.fill();
  pen.lineWidth = width;
  pen.strokeStyle = INK;
  pen.stroke();
}

function drawAnimal(pen, kind, { time, isFreed }, side) {
  const { height, move } = HELPERS[kind];
  const wave = Math.sin(time * 14) * 0.25;
  const flap = Math.sin(time * 24) * 0.8;
  const isCarrying = !isFreed && (move === 'hop' || move === 'skate');
  const arms = { roll: [0.6 - wave, 0.6 + wave], fly: [1.5 + flap, 1.5 + flap] }[move] ?? [2.75, 2.75];
  const [armL, armR] = isFreed && move !== 'fly' ? [0.4, 2.4 + wave] : arms;
  pen.scale(height / PET_UNITS, height / PET_UNITS);
  drawPet(pen, kind, {
    t: time,
    happy: 1,
    armL,
    armR,
    walk: move === 'roll' || move === 'hop',
    mouth: isFreed ? 0.5 : 0,
    look: { x: isCarrying || isFreed ? 0 : -side, y: isCarrying ? -1 : 0 },
  });
}

function drawSkateboard(pen, time) {
  pen.lineCap = 'round';
  [-0.24, 0.24].forEach((x) => {
    pen.beginPath();
    pen.arc(x, -0.05, 0.05, 0, FULL);
    outlined(pen, '#ffc629');
    pen.beginPath();
    pen.moveTo(x, -0.05);
    pen.lineTo(x + Math.cos(time * 20) * 0.045, -0.05 + Math.sin(time * 20) * 0.045);
    pen.stroke();
  });
  pen.beginPath();
  pen.moveTo(-0.44, -0.2);
  pen.quadraticCurveTo(-0.38, -0.12, -0.28, -0.12);
  pen.lineTo(0.28, -0.12);
  pen.quadraticCurveTo(0.38, -0.12, 0.44, -0.2);
  pen.lineWidth = 0.09;
  pen.strokeStyle = INK;
  pen.stroke();
  pen.lineWidth = 0.045;
  pen.strokeStyle = '#e84f8a';
  pen.stroke();
}

function drawBalloon(pen, time) {
  pen.rotate(Math.sin(time * 4) * 0.08);
  pen.beginPath();
  pen.moveTo(0, 0.02);
  pen.quadraticCurveTo(0.05, 0.25, 0, 0.47);
  pen.lineWidth = 0.02;
  pen.strokeStyle = INK;
  pen.stroke();
  pen.beginPath();
  pen.moveTo(-0.05, 0.06);
  pen.lineTo(0, 0);
  pen.lineTo(0.05, 0.06);
  pen.closePath();
  outlined(pen, '#e84f6d');
  pen.beginPath();
  pen.ellipse(0, -0.24, 0.21, 0.25, 0, 0, FULL);
  outlined(pen, '#f8708c');
  pen.beginPath();
  pen.ellipse(-0.08, -0.33, 0.035, 0.065, 0.5, 0, FULL);
  pen.fillStyle = '#ffffffc0';
  pen.fill();
}

/** Draws the helper of a return with its feet on the given screen point, `point.size` pixels per metre. */
export function drawHelper(pen, { kind, side, helper }, point) {
  const { move } = HELPERS[kind];
  pen.save();
  pen.translate(point.x, point.y);
  pen.scale(point.size, point.size);
  pen.lineJoin = 'round';
  if (move !== 'fly') {
    pen.beginPath();
    pen.ellipse(0, 0, 0.32, 0.06, 0, 0, FULL);
    pen.fillStyle = '#23264d40';
    pen.fill();
  }
  if (move === 'skate') drawSkateboard(pen, helper.time);
  pen.translate(0, -helper.lift);
  if (kind === 'parrot' && side < 0 !== helper.isFreed) pen.scale(-1, 1);
  if (kind === 'balloon') drawBalloon(pen, helper.time);
  else drawAnimal(pen, kind, helper, side);
  pen.restore();
}
