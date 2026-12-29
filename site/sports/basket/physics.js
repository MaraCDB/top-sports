const GRAVITY = 9.8;
const STEEPEST = Math.tan((55 * Math.PI) / 180);
const RIM_TUBE = 0.02;
const SLOWEST = 6;
const FASTEST = 9;
const FORCE_HELP = 0.35;
const SIDE_HELP = 0.45;

export const START = { x: 0, y: 1, z: 0 };
export const CAMERA = { y: 2.1, z: -3.2 };
export const HOOP_Z = 4.2;
export const RIM = 0.3;
export const BALL = 0.15;
export const BOARD_Z = HOOP_Z + RIM + 0.08;
export const BOARD = { halfWidth: 0.72, below: 0.1, above: 0.75 };

/** Launch angle: flatter from higher up, so the ball stays on the screen and still drops into the hoop. */
function launchAngle(startY) {
  return Math.atan(STEEPEST - (2 * (startY - START.y)) / HOOP_Z);
}

function perfectSpeed(hoopY, startY = START.y) {
  const angle = launchAngle(startY);
  const rise = HOOP_Z * Math.tan(angle) - (hoopY - startY);
  return Math.sqrt((GRAVITY * HOOP_Z ** 2) / (2 * Math.cos(angle) ** 2 * rise));
}

/** Position on the force bar, from 0 to 1, of the perfect shot. */
export function perfectForce(hoopY) {
  return (perfectSpeed(hoopY) - SLOWEST) / (FASTEST - SLOWEST);
}

/** Seconds of ball flight a good shot needs to reach the hoop. */
export function travelTime(hoopY, startY) {
  return HOOP_Z / (perfectSpeed(hoopY, startY) * Math.cos(launchAngle(startY)));
}

/** Creates a ball flying from `start` towards `aimX`; near misses are gently corrected towards the hoop. */
export function launch(force, hoop, start = START, aimX = start.x) {
  const gap = SLOWEST + force * (FASTEST - SLOWEST) - perfectSpeed(hoop.y);
  const speed = perfectSpeed(hoop.y, start.y) + (Math.abs(gap) < FORCE_HELP ? gap * 0.3 : gap);
  const offset = hoop.x - aimX;
  const landing = aimX + (Math.abs(offset) < SIDE_HELP ? offset * 0.85 : 0);
  const angle = launchAngle(start.y);
  const forward = speed * Math.cos(angle);
  return { ...start, vx: ((landing - start.x) * forward) / HOOP_Z, vy: speed * Math.sin(angle), vz: forward, scored: false, touched: false, grounded: false };
}

function reflect(ball, nx, ny, nz, strength) {
  const towards = ball.vx * nx + ball.vy * ny + ball.vz * nz;
  if (towards >= 0) return;
  ball.vx -= (1 + strength) * towards * nx;
  ball.vy -= (1 + strength) * towards * ny;
  ball.vz -= (1 + strength) * towards * nz;
  ball.touched = true;
}

/**
 * Moves the ball by one short time step and returns true at the moment it scores.
 * Sets `touched` on a rim or backboard hit and `grounded` on a floor hit.
 */
export function step(ball, hoop, dt) {
  const previousY = ball.y;
  ball.vy -= GRAVITY * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  const isOnBoard = Math.abs(ball.x - hoop.x) < BOARD.halfWidth + BALL / 2 && ball.y > hoop.y - BOARD.below && ball.y < hoop.y + BOARD.above + BALL / 2;
  if (isOnBoard && ball.z + BALL > BOARD_Z && ball.z < BOARD_Z) {
    ball.z = BOARD_Z - BALL;
    reflect(ball, 0, 0, -1, 0.5);
  }

  const dx = ball.x - hoop.x;
  const dz = ball.z - HOOP_Z;
  const fromCenter = Math.hypot(dx, dz) || 0.0001;
  const away = { x: dx - (dx / fromCenter) * RIM, y: ball.y - hoop.y, z: dz - (dz / fromCenter) * RIM };
  const distance = Math.hypot(away.x, away.y, away.z) || 0.0001;
  if (!ball.scored && distance < BALL + RIM_TUBE) {
    const push = (BALL + RIM_TUBE - distance) / distance;
    ball.x += away.x * push;
    ball.y += away.y * push;
    ball.z += away.z * push;
    reflect(ball, away.x / distance, away.y / distance, away.z / distance, 0.4);
  }

  if (ball.y < BALL) {
    ball.y = BALL;
    ball.vx *= 0.8;
    ball.vz *= 0.8;
    ball.vy = Math.abs(ball.vy) * 0.62;
    ball.grounded = true;
  }

  if (!ball.scored && previousY > hoop.y && ball.y <= hoop.y && fromCenter < RIM - 0.03) {
    ball.scored = true;
    ball.vx *= 0.2;
    ball.vz *= 0.2;
    ball.vy *= 0.45;
    return true;
  }
  return false;
}

export const RETURN_LEAVE = 0.45;
export const RETURN_TRAVEL = 1.6;
const HANDOVER = 0.62;
const HELPER_DEPTH = 2.5;
export const SKATEBOARD_TOP = 0.19;

export const HELPERS = {
  dog: { height: 0.95, move: 'roll' },
  cat: { height: 0.95, move: 'roll' },
  rabbit: { height: 0.85, move: 'hop' },
  hamster: { height: 0.8, move: 'hop' },
  turtle: { height: 0.85, move: 'skate' },
  parrot: { height: 0.5, move: 'fly' },
  balloon: { height: 0.49, move: 'fly' },
};

const mix = (from, to, part) => from + (to - from) * part;

function returnProgress(time) {
  const part = Math.min(1, (time - RETURN_LEAVE) / RETURN_TRAVEL);
  return { carried: Math.min(1, part / HANDOVER), freed: Math.max(0, (part - HANDOVER) / (1 - HANDOVER)) };
}

const gripAbove = (kind) => (kind === 'parrot' ? BALL * 0.85 : 0.62);

function groundPose({ kind, side, time }, hand) {
  const { height, move } = HELPERS[kind];
  const { carried, freed } = returnProgress(time);
  const x = mix(side * 2, hand.x, carried) + side * freed ** 2 * 2.6;
  const hop = move === 'hop' ? Math.abs(Math.sin(time * 11)) * 0.16 : 0;
  const lift = move === 'skate' ? SKATEBOARD_TOP : hop;
  const isRolling = move === 'roll';
  const from = isRolling ? { x: hand.x - side * 0.34, y: BALL } : { x: hand.x, y: lift + height + BALL * 0.8 };
  const carriedX = isRolling ? x - side * 0.34 : x;
  return {
    ball: {
      x: freed ? mix(from.x, hand.x, freed) : carriedX,
      y: mix(from.y, hand.y, freed) + Math.sin(freed * Math.PI) * 0.35,
      z: mix(HELPER_DEPTH - 0.2, hand.z, freed),
      turn: isRolling ? -time * 7 * side : 0,
    },
    helper: { x, y: 0, z: HELPER_DEPTH, lift, time, isFreed: freed > 0 },
  };
}

function flyingPose({ kind, side, time }, hand) {
  const { carried, freed } = returnProgress(time);
  const isParrot = kind === 'parrot';
  const arrive = 1 - (1 - carried) ** 2;
  const x = isParrot ? mix(side * 1.5, hand.x, arrive) : hand.x + Math.sin(time * 4) * 0.12 * (1 - carried);
  const y = mix(hand.y + (isParrot ? 0.7 : 1.9), hand.y, arrive);
  const z = 0.3 * (1 - carried);
  const gone = freed ** 2;
  return {
    ball: { x, y, z, turn: 0 },
    helper: { x: x + (isParrot ? side * gone * 1.6 : 0), y: y + gripAbove(kind) + gone * 1.8, z, lift: 0, time, isFreed: freed > 0 },
  };
}

/** Position of the ball and of its helper while a missed ball comes back to a hand waiting at the given place. */
export function returnPose(comeback, hand) {
  return (HELPERS[comeback.kind].move === 'fly' ? flyingPose : groundPose)(comeback, hand);
}

/** Place of a helper standing still next to a ball already back in the hand. */
export function stillHelper({ kind, side }, hand) {
  const { move } = HELPERS[kind];
  const pose = { time: 0, isFreed: true };
  if (move === 'fly') return { ...pose, x: hand.x, y: hand.y + gripAbove(kind), z: hand.z, lift: 0 };
  const behindHand = (hand.x * (HELPER_DEPTH - CAMERA.z)) / -CAMERA.z;
  return { ...pose, x: behindHand - Math.sign(hand.x || side) * 0.6, y: 0, z: HELPER_DEPTH, lift: move === 'skate' ? SKATEBOARD_TOP : 0 };
}
