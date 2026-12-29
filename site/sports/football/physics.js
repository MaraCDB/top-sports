const GRAVITY = 9.8;
const PACE = 1.2;
const LONGEST_FLIGHT = 2.2;
const POST_HELP = 0.3;
const REBOUNDS = ['saved', 'post', 'bar'];

export const BALL = 0.28;
export const START = { x: 0, y: BALL, z: 0 };
export const CAMERA = { y: 3.3, z: -8.2 };
export const GOAL = { z: 6.8, half: 2.5, height: 2.9, depth: 1.1, post: 0.09 };
export const KEEPER = { half: 0.5, height: 1.9, z: 6.6 };

/** Creates a ball kicked from `x` straight towards `aimX` on the goal line; a shot just off a post is helped inside. */
export function launch(force, x, aimX) {
  const inside = GOAL.half - BALL - GOAL.post - 0.05;
  const beyond = Math.abs(aimX) - inside;
  const target = beyond > 0 && beyond < POST_HELP ? Math.sign(aimX) * inside : aimX;
  const vz = 4.2 + force * 6.8;
  return { ...START, x, vx: ((target - x) * vz) / GOAL.z, vy: Math.max(0, 4.2 + (force - 0.5) * 7.3), vz, time: 0, result: null };
}

function judge(ball, keeperX, keeperLift) {
  const side = Math.abs(ball.x);
  const reach = BALL * 0.8;
  if (Math.abs(ball.x - keeperX) < KEEPER.half + reach && ball.y < KEEPER.height + keeperLift + reach) return 'saved';
  const frame = BALL * 0.6 + GOAL.post;
  if (Math.abs(side - GOAL.half) < frame && ball.y < GOAL.height + frame) return 'post';
  if (Math.abs(ball.y - GOAL.height) < frame && side < GOAL.half) return 'bar';
  if (side > GOAL.half) return 'wide';
  return ball.y > GOAL.height ? 'high' : 'goal';
}

function moveOn(ball, dt) {
  ball.vy -= GRAVITY * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.y < BALL) {
    const isBouncing = ball.vy < -0.6;
    const slows = isBouncing ? 0.8 : 1 - dt * 0.5;
    ball.y = BALL;
    ball.vx *= slows;
    ball.vz *= slows;
    ball.vy = isBouncing ? -ball.vy * 0.55 : 0;
  }
  const netZ = GOAL.z + GOAL.depth - BALL;
  if (ball.result === 'goal' && ball.z > netZ) {
    ball.z = netZ;
    ball.vz = 0;
    ball.vx *= 0.2;
  }
}

/**
 * Moves the ball by `dt` seconds of play, which are also added to `ball.time`.
 * Returns the outcome only at the moment it is decided and keeps it in `ball.result`; a ball still short of the goal after 2.2 seconds is `weak`.
 */
export function step(ball, keeperX, dt, keeperLift = 0) {
  ball.time += dt;
  moveOn(ball, dt * PACE);
  if (ball.result) return null;
  if (ball.z >= KEEPER.z) ball.result = judge(ball, keeperX, keeperLift);
  else if (ball.time > LONGEST_FLIGHT) ball.result = 'weak';
  if (REBOUNDS.includes(ball.result)) {
    ball.z = KEEPER.z - 0.05;
    ball.vz *= -0.45;
    ball.vx = (ball.x - keeperX) * 1.5;
  }
  return ball.result;
}
