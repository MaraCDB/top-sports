import { GOAL, MIN_PRESS, SHOTS, chargeForce } from '../../rules.js';
import { basketRules, basketTexts } from './rules.js';
import {
  CAMERA,
  HELPERS,
  HOOP_Z,
  RETURN_LEAVE,
  RETURN_TRAVEL,
  START,
  launch,
  perfectForce,
  returnPose,
  step,
  stillHelper,
  travelTime,
} from './physics.js';

const HAND = { side: 0.52, lowest: 1, highest: 1.9, aboveFinger: 46 };
const FIELD = { width: 390, height: 610, focal: 850, horizon: 0.44 };
const WIDE_FIELD = { ...FIELD, height: 640 };
const STEERING_SPEED = { side: 0.7, height: 0.9 };
const HOOP_HEIGHT = 2.5;
const REACH = { side: 0.8, height: 0.2 };
const BALL_PACE = 1.4;
const SETTLING = 0.8;
const ZONE_SHIFT = 0.09;
const NEAR_GAP = 0.18;
const NEAR_OFFSET = 0.42;
const LONGEST_FLIGHT = 1.7;
const STILL_SECONDS = 1;
const NET_FADE = 1.6;

const BALL_MARK = '<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="9.5" fill="#ff8a1f" stroke="#23264d" stroke-width="2.5"/><path d="M-9 0H9M0-9V9M-6-7Q-1 0-6 7M6-7Q1 0 6 7" fill="none" stroke="#23264d" stroke-width="1.5"/></svg>';
const MISS_MARK = '<svg viewBox="-11 -11 22 22" aria-hidden="true"><path d="M-5-5L5 5M5-5L-5 5" stroke="#23264d" stroke-width="4" stroke-linecap="round"/></svg>';
const EMPTY_MARK = '<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="9" fill="none" stroke="#23264d80" stroke-width="2.5" stroke-dasharray="4 3"/></svg>';

const helperQueues = new WeakMap();

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const countBaskets = (made) => `${made} ${made === 1 ? 'canestro' : 'canestri'}`;
const formatClock = (seconds) => {
  const left = Math.ceil(seconds);
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
};
const drawSlots = (marks, total) =>
  `<span class="slots">${Array.from({ length: total }, (_, index) => (index < marks.length ? (marks[index] ? BALL_MARK : MISS_MARK) : EMPTY_MARK)).join('')}</span>`;

const COUNTERS = {
  stages: ({ stage, made }) => ({
    label: `Livello ${stage + 1}, ${countBaskets(made)} su ${GOAL}`,
    html: `<b>Livello ${stage + 1}</b>${drawSlots(Array(made).fill(true), GOAL)}`,
  }),
  balls: ({ shots, made }) => ({
    label: `${countBaskets(made)}, palloni rimasti ${SHOTS - shots.length}`,
    html: drawSlots(shots, SHOTS),
  }),
  minutes: ({ seconds, made }) => ({
    label: `${countBaskets(made)}, tempo ${formatClock(seconds)}`,
    html: `<b class="time">${formatClock(seconds)}</b><span class="slots">${BALL_MARK}</span><b>${made}</b>`,
  }),
};

function nextHelper(random) {
  let queue = helperQueues.get(random);
  if (!queue?.length) {
    queue = Object.keys(HELPERS);
    for (let last = queue.length - 1; last > 0; last -= 1) {
      const other = Math.floor(random() * (last + 1));
      [queue[last], queue[other]] = [queue[other], queue[last]];
    }
    helperQueues.set(random, queue);
  }
  return queue.pop();
}

function explainMiss({ gap, offset }) {
  if (Math.abs(offset) > NEAR_OFFSET) return `Il canestro era più a ${offset > 0 ? 'destra' : 'sinistra'}`;
  if (Math.abs(gap) < NEAR_GAP) return 'Per un soffio!';
  return gap < 0 ? 'Corto: serve più forza' : 'Lungo: serve meno forza';
}

/**
 * Where the court falls on a canvas of the given size: `project` turns a point in metres into pixels and pixels per metre.
 * A wide canvas shows it a little smaller, so that the board stays under the painted clouds and the force ring inside.
 */
export function courtView({ width, height, isWide }) {
  const field = isWide ? WIDE_FIELD : FIELD;
  const scale = Math.min(width / field.width, height / field.height);
  const project = (x, y, z) => {
    const size = (field.focal * scale) / (z - CAMERA.z);
    return { x: width / 2 + x * size, y: height * field.horizon - (y - CAMERA.y) * size, size };
  };
  return { scale, project };
}

/** Turns a pointer position on the canvas into the place of the ball in the hand, which sits above a finger. */
export function toField(point, view) {
  const { scale, project } = courtView(view);
  const eye = project(0, CAMERA.y, START.z);
  const lift = point.isTouch ? HAND.aboveFinger * scale : 0;
  return { x: (point.x - eye.x) / eye.size, y: CAMERA.y - (point.y - lift - eye.y) / eye.size };
}

/**
 * A basketball match: `state` is what the scene draws, `emit` receives the events of the play.
 * `outcome()` is known as soon as the match is over and no shot is still open, `result()` is the same once the last animation has ended.
 */
export function createMatch({ mode, stage, difficulty, random, isCalm, emit }) {
  const match = basketRules.create(mode, { stage, difficulty: basketTexts.difficulties.find(({ id }) => id === difficulty) });
  const motion = { ...basketRules.motion(match) };
  const state = { phase: 'ready', hoop: { x: 0, y: HOOP_HEIGHT }, hand: { ...START }, ball: null, force: 0, netSwing: 0, comeback: null };
  const steering = new Set();
  let message = motion.hint;
  let turn = 0;
  let charge = 0;
  let flight = 0;
  let shot = null;

  const hoopAt = (angle) => ({ x: Math.sin(angle) * REACH.side * motion.side, y: HOOP_HEIGHT + Math.sin(angle * 0.75) * REACH.height * motion.lift });
  const hoopOnArrival = () => hoopAt(turn + (motion.pace * travelTime(state.hoop.y, state.hand.y)) / BALL_PACE);

  function moveHoop(dt) {
    const goal = basketRules.motion(match);
    ['side', 'lift', 'pace'].forEach((name) => {
      motion[name] += (goal[name] - motion[name]) * SETTLING * dt;
    });
    turn += motion.pace * dt;
    state.hoop = hoopAt(turn);
  }

  function placeHand(x, y) {
    state.hand = { x: clamp(x, -HAND.side, HAND.side), y: clamp(y, HAND.lowest, HAND.highest), z: START.z };
  }

  function steerHand(dt) {
    if (!steering.size) return;
    const sideways = Number(steering.has('right')) - Number(steering.has('left'));
    const upwards = Number(steering.has('up')) - Number(steering.has('down'));
    placeHand(state.hand.x + sideways * STEERING_SPEED.side * dt, state.hand.y + upwards * STEERING_SPEED.height * dt);
  }

  function shoot() {
    const force = chargeForce(charge);
    const target = hoopOnArrival();
    const aimAhead = (state.hand.x * (HOOP_Z - CAMERA.z)) / -CAMERA.z;
    shot = { gap: force - (perfectForce(target.y) + ZONE_SHIFT), offset: target.x - aimAhead };
    state.ball = { ...launch(force, target, state.hand, aimAhead), turn: 0 };
    state.force = 0;
    state.phase = 'flying';
    flight = 0;
  }

  function moveBall(dt) {
    const { touched, grounded } = state.ball;
    const isScored = step(state.ball, state.hoop, dt * BALL_PACE);
    if (!touched && state.ball.touched) emit({ type: 'rim' });
    if (!grounded && state.ball.grounded) emit({ type: 'bounce' });
    return isScored;
  }

  function placeHelper() {
    const { comeback } = state;
    if (isCalm) {
      comeback.helper = stillHelper(comeback, state.hand);
    } else if (comeback.time >= RETURN_LEAVE) {
      const { ball, helper } = returnPose(comeback, state.hand);
      state.ball = ball;
      comeback.helper = helper;
    }
  }

  function startReturn() {
    state.comeback = { kind: nextHelper(random), side: state.ball.x >= 0 ? 1 : -1, time: 0, helper: null };
    state.phase = 'returning';
    if (isCalm) state.ball = null;
    placeHelper();
    emit({ type: 'help', helper: state.comeback.kind });
  }

  function endReturn() {
    state.ball = null;
    state.comeback = null;
    state.phase = 'ready';
  }

  function bringBack(dt) {
    const { comeback } = state;
    comeback.time += dt;
    if (comeback.time > (isCalm ? STILL_SECONDS : RETURN_LEAVE + RETURN_TRAVEL)) {
      endReturn();
      return;
    }
    if (!isCalm && comeback.time < RETURN_LEAVE) {
      state.ball.vx = comeback.side * 5;
      moveBall(dt);
    }
    placeHelper();
  }

  function fly(dt) {
    flight += dt;
    if (moveBall(dt)) {
      basketRules.count(match, true);
      state.netSwing = 1;
      message = state.ball.touched ? 'Canestro!' : 'Canestro pulito!';
      emit({ type: 'score', made: match.made });
    }
    const { ball } = state;
    ball.turn = flight * 5;
    const isDone = ball.scored ? ball.y < 0.4 : flight > LONGEST_FLIGHT || (ball.vy < 0 && ball.y < 1);
    if (!isDone) return;
    if (!ball.scored) {
      basketRules.count(match, false);
      message = explainMiss(shot);
      emit({ type: 'miss' });
      if (mode !== 'minutes') {
        startReturn();
        return;
      }
    }
    state.ball = null;
    state.phase = 'ready';
  }

  function outcome() {
    const isShotOpen = state.phase === 'flying' && !state.ball.scored;
    if (isShotOpen || !basketRules.isOver(match)) return null;
    if (mode === 'stages') {
      const isLastStage = basketRules.isLastStage(match);
      return { isStage: true, isLastStage, nextName: basketTexts.stages[match.stage + 1]?.name };
    }
    return { score: match.made, title: mode === 'balls' ? `${match.made} su ${SHOTS}` : countBaskets(match.made) };
  }

  return {
    state,
    update(dt) {
      moveHoop(dt);
      steerHand(dt);
      basketRules.tick(match, dt);
      if (basketRules.isOver(match) && (state.phase === 'ready' || state.phase === 'charging')) {
        state.phase = state.netSwing ? 'ready' : 'over';
        state.force = 0;
      }
      state.netSwing = Math.max(0, state.netSwing - dt * NET_FADE);
      if (state.phase === 'charging') {
        charge += dt;
        state.force = chargeForce(charge);
      } else if (state.phase === 'returning') {
        bringBack(dt);
      } else if (state.phase === 'flying') {
        fly(dt);
      }
    },
    press() {
      if (state.phase === 'returning') endReturn();
      if (state.phase !== 'ready' || basketRules.isOver(match)) return;
      state.phase = 'charging';
      match.isRunning = true;
      charge = 0;
      message = '';
    },
    release() {
      if (state.phase !== 'charging') return;
      if (charge >= MIN_PRESS) {
        shoot();
        return;
      }
      state.phase = 'ready';
      state.force = 0;
      message = 'Tieni premuto più a lungo, poi rilascia';
    },
    cancel() {
      if (state.phase !== 'charging') return;
      state.phase = 'ready';
      state.force = 0;
    },
    aim: placeHand,
    steer(direction, isDown) {
      if (isDown) steering.add(direction);
      else steering.delete(direction);
    },
    counter: () => COUNTERS[mode](match),
    message: () => message,
    outcome,
    result: () => (state.phase === 'over' ? outcome() : null),
  };
}
