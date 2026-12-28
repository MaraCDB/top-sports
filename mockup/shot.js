const Shot = (() => {
  const GRAVITY = 9.8;
  const STEEPEST = Math.tan((58 * Math.PI) / 180);
  const START = { x: 0, y: 1, z: 0 };
  const HOOP_Z = 4.2;
  const RIM = 0.3;
  const RIM_TUBE = 0.02;
  const BALL = 0.15;
  const BOARD_Z = HOOP_Z + RIM + 0.08;
  const BOARD = { halfWidth: 0.72, below: 0.1, above: 0.75 };
  const SLOWEST = 6.4;
  const FASTEST = 9.4;
  const FORCE_HELP = 0.35;
  const SIDE_HELP = 0.45;

  /** Launch angle: flatter from higher up, so the ball stays on the screen and still drops into the hoop. */
  function launchAngle(startY) {
    return Math.atan(STEEPEST - (2 * (startY - START.y)) / HOOP_Z);
  }

  /** Speed that sends the ball through the middle of a hoop at the given height. */
  function perfectSpeed(hoopY, startY = START.y) {
    const angle = launchAngle(startY);
    const rise = HOOP_Z * Math.tan(angle) - (hoopY - startY);
    return Math.sqrt((GRAVITY * HOOP_Z ** 2) / (2 * Math.cos(angle) ** 2 * rise));
  }

  /** Position on the force bar, from 0 to 1, of the perfect shot. */
  function perfectForce(hoopY) {
    return (perfectSpeed(hoopY) - SLOWEST) / (FASTEST - SLOWEST);
  }

  /** Seconds a good shot needs to reach the hoop. */
  function travelTime(hoopY, startY) {
    return HOOP_Z / (perfectSpeed(hoopY, startY) * Math.cos(launchAngle(startY)));
  }

  /** Creates a ball flying from `start` towards `aimX`; near misses are gently corrected towards the hoop. */
  function launch(force, hoop, start = START, aimX = start.x) {
    const gap = SLOWEST + force * (FASTEST - SLOWEST) - perfectSpeed(hoop.y);
    const speed = perfectSpeed(hoop.y, start.y) + (Math.abs(gap) < FORCE_HELP ? gap * 0.3 : gap);
    const offset = hoop.x - aimX;
    const landing = aimX + (Math.abs(offset) < SIDE_HELP ? offset * 0.85 : 0);
    const angle = launchAngle(start.y);
    const forward = speed * Math.cos(angle);
    return { ...start, vx: ((landing - start.x) * forward) / HOOP_Z, vy: speed * Math.sin(angle), vz: forward, scored: false, touched: false };
  }

  function bounce(ball, nx, ny, nz, strength) {
    const towards = ball.vx * nx + ball.vy * ny + ball.vz * nz;
    if (towards >= 0) return;
    ball.vx -= (1 + strength) * towards * nx;
    ball.vy -= (1 + strength) * towards * ny;
    ball.vz -= (1 + strength) * towards * nz;
    ball.touched = true;
  }

  /** Moves the ball by one short time step and returns true at the moment it scores. */
  function step(ball, hoop, dt) {
    const previousY = ball.y;
    ball.vy -= GRAVITY * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;

    const isOnBoard = Math.abs(ball.x - hoop.x) < BOARD.halfWidth + BALL / 2 && ball.y > hoop.y - BOARD.below && ball.y < hoop.y + BOARD.above + BALL / 2;
    if (isOnBoard && ball.z + BALL > BOARD_Z && ball.z < BOARD_Z) {
      ball.z = BOARD_Z - BALL;
      bounce(ball, 0, 0, -1, 0.5);
    }

    const dx = ball.x - hoop.x;
    const dz = ball.z - HOOP_Z;
    const fromCenter = Math.hypot(dx, dz) || 0.0001;
    const nearest = { x: (dx / fromCenter) * RIM, z: (dz / fromCenter) * RIM };
    const away = { x: dx - nearest.x, y: ball.y - hoop.y, z: dz - nearest.z };
    const distance = Math.hypot(away.x, away.y, away.z) || 0.0001;
    if (!ball.scored && distance < BALL + RIM_TUBE) {
      const push = (BALL + RIM_TUBE - distance) / distance;
      ball.x += away.x * push;
      ball.y += away.y * push;
      ball.z += away.z * push;
      bounce(ball, away.x / distance, away.y / distance, away.z / distance, 0.4);
    }

    if (ball.y < BALL) {
      ball.y = BALL;
      ball.vx *= 0.8;
      ball.vz *= 0.8;
      ball.vy = Math.abs(ball.vy) * 0.62;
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

  return { BALL, BOARD, BOARD_Z, HOOP_Z, RIM, START, launch, perfectForce, step, travelTime };
})();
