const Kick = (() => {
  const GRAVITY = 9.8;
  const BALL = 0.28;
  const GOAL = { z: 6.8, half: 2.5, height: 2.9, depth: 1.1, post: 0.09 };
  const KEEPER = { half: 0.5, height: 1.9, z: 6.6 };
  const POST_HELP = 0.3;

  /** Creates a ball kicked from `x` that heads straight towards `aimX` on the goal line. */
  function launch(force, x, aimX) {
    const inside = GOAL.half - BALL - GOAL.post - 0.05;
    const beyond = Math.abs(aimX) - inside;
    const target = beyond > 0 && beyond < POST_HELP ? Math.sign(aimX) * inside : aimX;
    const vz = 4.2 + force * 6.8;
    return { x, y: BALL, z: 0, vx: ((target - x) * vz) / GOAL.z, vy: Math.max(0, 4.2 + (force - 0.5) * 7.3), vz, result: null };
  }

  /** Seconds the ball needs to reach the keeper, for a kick of the given force. */
  function travelTime(force) {
    return KEEPER.z / (4.2 + force * 6.8);
  }

  function judge(ball, keeperX, keeperLift) {
    const side = Math.abs(ball.x);
    const reach = BALL * 0.8;
    if (Math.abs(ball.x - keeperX) < KEEPER.half + reach && ball.y < KEEPER.height + keeperLift + reach) return "saved";
    const frame = BALL * 0.6 + GOAL.post;
    if (Math.abs(side - GOAL.half) < frame && ball.y < GOAL.height + frame) return "post";
    if (Math.abs(ball.y - GOAL.height) < frame && side < GOAL.half) return "bar";
    if (side > GOAL.half) return "wide";
    return ball.y > GOAL.height ? "high" : "goal";
  }

  /** Moves the ball by one short time step and returns the outcome at the moment it is decided. */
  function step(ball, keeperX, dt, keeperLift = 0) {
    ball.vy -= GRAVITY * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    if (ball.y < BALL) {
      ball.y = BALL;
      const slows = ball.vy < -0.6 ? 0.8 : 1 - dt * 0.5;
      ball.vx *= slows;
      ball.vz *= slows;
      ball.vy = ball.vy < -0.6 ? -ball.vy * 0.55 : 0;
    }
    if (ball.result === "goal" && ball.z > GOAL.z + GOAL.depth - BALL) {
      ball.z = GOAL.z + GOAL.depth - BALL;
      ball.vz = 0;
      ball.vx *= 0.2;
    }
    if (ball.result || ball.z < KEEPER.z) return null;
    ball.result = judge(ball, keeperX, keeperLift);
    if (["saved", "post", "bar"].includes(ball.result)) {
      ball.z = KEEPER.z - 0.05;
      ball.vz *= -0.45;
      ball.vx = (ball.x - keeperX) * 1.5;
    }
    return ball.result;
  }

  return { BALL, GOAL, KEEPER, launch, step, travelTime };
})();
