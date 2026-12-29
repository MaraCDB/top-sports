import { GOAL, MIN_PRESS, SHOTS, chargeForce } from '../rules.js';

const SETTLING = 0.8;
const NET_FADE = 1.6;

const MISS_MARK = '<svg viewBox="-11 -11 22 22" aria-hidden="true"><path d="M-5-5L5 5M5-5L-5 5" stroke="#23264d" stroke-width="4" stroke-linecap="round"/></svg>';
const EMPTY_MARK = '<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="9" fill="none" stroke="#23264d80" stroke-width="2.5" stroke-dasharray="4 3"/></svg>';

/** Keeps a value between two limits. */
export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

const formatClock = (seconds) => {
  const left = Math.ceil(seconds);
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
};

/** The counters at the top of a match, one for each mode: `mark` is the picture of a point, `countMade` puts the points into words. */
export function createCounters({ mark, countMade, shotsLeft }) {
  const drawSlots = (marks, total) =>
    `<span class="slots">${Array.from({ length: total }, (_, index) => (index < marks.length ? (marks[index] ? mark : MISS_MARK) : EMPTY_MARK)).join('')}</span>`;

  return {
    stages: ({ stage, made }) => ({
      label: `Livello ${stage + 1}, ${countMade(made)} su ${GOAL}`,
      html: `<b>Livello ${stage + 1}</b>${drawSlots(Array(made).fill(true), GOAL)}`,
    }),
    balls: ({ shots, made }) => ({
      label: `${countMade(made)}, ${shotsLeft} ${SHOTS - shots.length}`,
      html: drawSlots(shots, SHOTS),
    }),
    minutes: ({ seconds, made }) => ({
      label: `${countMade(made)}, tempo ${formatClock(seconds)}`,
      html: `<b class="time">${formatClock(seconds)}</b><span class="slots">${mark}</span><b>${made}</b>`,
    }),
  };
}

/**
 * Where a field falls on a canvas of the given size: `field` holds the units that must fit, the focal length and the horizon.
 * `project` turns a point in metres into pixels and pixels per metre.
 */
export function projectField({ width, height }, field, camera) {
  const scale = Math.min(width / field.width, height / field.height);
  const project = (x, y, z) => {
    const size = (field.focal * scale) / (z - camera.z);
    return { x: width / 2 + x * size, y: height * field.horizon - (y - camera.y) * size, size };
  };
  return { scale, project };
}

/** Turns a point of the canvas into metres on the plane of the hand. */
export function pointToHand({ x, y }, project, camera) {
  const eye = project(0, camera.y, 0);
  return { x: (x - eye.x) / eye.size, y: camera.y - (y - eye.y) / eye.size };
}

/** Where a shot straight ahead from the hand arrives, at the given depth, as seen by the camera. */
export const aimAhead = (handX, depth, camera) => (handX * (depth - camera.z)) / -camera.z;

/**
 * The part of a match shared by the sports where a press charges a shot.
 * `sport` holds what never changes: `rules`, `texts`, `counting` (`mark`, `countMade`, `shotsLeft`), `motionNames`, `steeringSpeed`.
 * `play` holds the moves of one match: `moveTarget(dt)`, `placeHand(x, y)`, `shoot(force)`, `isDecided()` for the ball in flight,
 * `isStill()` once every animation has ended, and `phases` with the step of each further phase.
 * `state` needs `phase`, `hand`, `force` and `netSwing`. `controls` is what the page uses, `motion` eases towards the difficulty of the moment.
 */
export function createShooting({ mode, stage, difficulty }, sport, state, play) {
  const { rules, texts, counting, motionNames, steeringSpeed } = sport;
  const match = rules.create(mode, { stage, difficulty: texts.difficulties.find(({ id }) => id === difficulty) });
  const motion = { ...rules.motion(match) };
  const counters = createCounters(counting);
  const steering = new Set();
  let message = motion.hint;
  let charge = 0;

  const say = (text) => {
    message = text;
  };

  function settleMotion(dt) {
    const goal = rules.motion(match);
    motionNames.forEach((name) => {
      motion[name] += (goal[name] - motion[name]) * SETTLING * dt;
    });
  }

  function steerHand(dt) {
    if (!steering.size) return;
    const sideways = Number(steering.has('right')) - Number(steering.has('left'));
    const upwards = Number(steering.has('up')) - Number(steering.has('down'));
    play.placeHand(state.hand.x + sideways * steeringSpeed.side * dt, state.hand.y + upwards * steeringSpeed.height * dt);
  }

  function stopCharging() {
    state.phase = 'ready';
    state.force = 0;
  }

  function outcome() {
    const isShotOpen = state.phase === 'flying' && !play.isDecided();
    if (isShotOpen || !rules.isOver(match)) return null;
    if (mode === 'stages') return { isStage: true, isLastStage: rules.isLastStage(match), nextName: texts.stages[match.stage + 1]?.name };
    return { score: match.made, title: mode === 'balls' ? `${match.made} su ${SHOTS}` : counting.countMade(match.made) };
  }

  const controls = {
    state,
    update(dt) {
      settleMotion(dt);
      play.moveTarget(dt);
      steerHand(dt);
      rules.tick(match, dt);
      if (rules.isOver(match) && (state.phase === 'ready' || state.phase === 'charging')) {
        stopCharging();
        if (play.isStill()) state.phase = 'over';
      }
      state.netSwing = Math.max(0, state.netSwing - dt * NET_FADE);
      if (state.phase === 'charging') {
        charge += dt;
        state.force = chargeForce(charge);
      } else {
        play.phases[state.phase]?.(dt);
      }
    },
    press() {
      if (state.phase !== 'ready' || rules.isOver(match)) return;
      state.phase = 'charging';
      match.isRunning = true;
      charge = 0;
      say('');
    },
    release() {
      if (state.phase !== 'charging') return;
      stopCharging();
      if (charge >= MIN_PRESS) {
        play.shoot(chargeForce(charge));
        state.phase = 'flying';
      } else {
        say('Tieni premuto più a lungo, poi rilascia');
      }
    },
    cancel() {
      if (state.phase === 'charging') stopCharging();
    },
    aim: play.placeHand,
    steer(direction, isDown) {
      if (isDown) steering.add(direction);
      else steering.delete(direction);
    },
    counter: () => counters[mode](match),
    message: () => message,
    outcome,
    result: () => (state.phase === 'over' ? outcome() : null),
  };

  return { match, motion, say, controls };
}
