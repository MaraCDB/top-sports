import { drawPetOfHeight } from '../../art/pet.js';
import { paintOval } from '../../art/treats.js';
import { FULL } from '../scene.js';
import { drawDisc } from './disc.js';
import { MEADOW } from './match.js';

const HEIGHT = 82;
const HELD_DISC = { x: 0, y: -41.6, size: 0.85 };
const STRIDE = { length: 150, bounce: 9, sway: 0.07, lean: 0.1, beatsPerSecond: 13 };
const LEAP_FROM = 8;
const CHEER = { seconds: 0.7, jump: 78 };

function drawDogAt(pen, { x, lift, turn = 0, pose }, paintHeld) {
  paintOval(pen, '#23264d44', x, MEADOW.feet + 1, 24 - lift * 0.1, 6);
  pen.save();
  pen.translate(x, MEADOW.feet - lift - HEIGHT / 2);
  pen.rotate(turn);
  pen.translate(0, HEIGHT / 2);
  drawPetOfHeight(pen, 'dog', HEIGHT, { happy: 1, ...pose });
  paintHeld?.();
  pen.restore();
}

function drawWaiting(pen, time, isCalm) {
  const hop = isCalm ? 0 : Math.abs(Math.sin(time * 6));
  const arms = 0.6 + hop * 0.5;
  drawDogAt(pen, { x: MEADOW.dogX, lift: hop * 6, pose: { t: isCalm ? 0 : time, armL: arms, armR: arms, mouth: 0.5, look: { x: -1, y: -0.4 } } });
}

function drawRunning(pen, { dog }, { camera, isCalm }) {
  const beat = (dog.x / STRIDE.length) * FULL;
  const swing = Math.sin(beat);
  const isLeaping = dog.y > LEAP_FROM;
  const bounce = isLeaping || isCalm ? 0 : Math.abs(swing) * STRIDE.bounce;
  const arms = isLeaping ? { armL: 2.3, armR: 2.3 } : { armL: 0.9 + swing * 0.5, armR: 0.9 - swing * 0.5 };
  drawDogAt(pen, {
    x: dog.x - camera,
    lift: dog.y + bounce,
    turn: STRIDE.lean + (isCalm ? 0 : swing * STRIDE.sway),
    pose: { ...arms, t: beat / STRIDE.beatsPerSecond, walk: !isLeaping, mouth: 0.5, look: { x: 0.8, y: -0.8 } },
  });
}

function drawCheering(pen, { flight: { dog }, caughtFor, time }, { camera, isCalm, hasTreat }) {
  const part = Math.min(1, caughtFor / CHEER.seconds);
  const lift = isCalm ? 0 : 4 * CHEER.jump * part * (1 - part) + dog.y * (1 - part);
  drawDogAt(
    pen,
    { x: dog.x - camera, lift, turn: isCalm ? 0 : part * FULL, pose: { t: isCalm ? 0 : time, armL: 2.3, armR: 2.3, look: { x: 0, y: 0 } } },
    () => drawDisc(pen, HELD_DISC, hasTreat),
  );
}

/** Draws the dog of the match `state` with its shadow: it waits, runs after the disc or cheers with the disc in its paws. */
export function drawDog(pen, state, { camera, isCalm, hasTreat }) {
  const { flight, time } = state;
  if (!flight) drawWaiting(pen, time, isCalm);
  else if (flight.result) drawCheering(pen, state, { camera, isCalm, hasTreat });
  else drawRunning(pen, flight, { camera, isCalm });
}
