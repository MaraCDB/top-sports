import { aimAhead, clamp, createShooting, pointToHand, projectField } from '../shooting.js';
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
const ZONE_SHIFT = 0.09;
const NEAR_GAP = 0.18;
const NEAR_OFFSET = 0.42;
const LONGEST_FLIGHT = 1.7;
const STILL_SECONDS = 1;

const BALL_MARK = '<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="9.5" fill="#ff8a1f" stroke="#23264d" stroke-width="2.5"/><path d="M-9 0H9M0-9V9M-6-7Q-1 0-6 7M6-7Q1 0 6 7" fill="none" stroke="#23264d" stroke-width="1.5"/></svg>';

const helperQueues = new WeakMap();

const countBaskets = (made) => `${made} ${made === 1 ? 'canestro' : 'canestri'}`;

const SPORT = {
  rules: basketRules,
  texts: basketTexts,
  counting: { mark: BALL_MARK, countMade: countBaskets, shotsLeft: 'palloni rimasti' },
  motionNames: ['side', 'lift', 'pace'],
  steeringSpeed: STEERING_SPEED,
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
export function courtView(view) {
  return projectField(view, view.isWide ? WIDE_FIELD : FIELD, CAMERA);
}

/** Turns a pointer position on the canvas into the place of the ball in the hand, which sits above a finger. */
export function toField(point, view) {
  const { scale, project } = courtView(view);
  const lift = point.isTouch ? HAND.aboveFinger * scale : 0;
  return pointToHand({ x: point.x, y: point.y - lift }, project, CAMERA);
}

/**
 * A basketball match: `state` is what the scene draws, `emit` receives the events of the play.
 * `outcome()` is known as soon as the match is over and no shot is still open, `result()` is the same once the last animation has ended.
 */
export function createMatch({ mode, stage, difficulty, random, isCalm, emit }) {
  const state = { phase: 'ready', hoop: { x: 0, y: HOOP_HEIGHT }, hand: { ...START }, ball: null, force: 0, netSwing: 0, comeback: null };
  let turn = 0;
  let flight = 0;
  let shot = null;

  const { match, motion, say, controls } = createShooting({ mode, stage, difficulty }, SPORT, state, {
    moveTarget: moveHoop,
    placeHand,
    shoot,
    isDecided: () => state.ball.scored,
    isStill: () => !state.netSwing,
    phases: { flying: fly, returning: bringBack },
  });

  const hoopAt = (angle) => ({ x: Math.sin(angle) * REACH.side * motion.side, y: HOOP_HEIGHT + Math.sin(angle * 0.75) * REACH.height * motion.lift });
  const hoopOnArrival = () => hoopAt(turn + (motion.pace * travelTime(state.hoop.y, state.hand.y)) / BALL_PACE);

  function moveHoop(dt) {
    turn += motion.pace * dt;
    state.hoop = hoopAt(turn);
  }

  function placeHand(x, y) {
    state.hand = { x: clamp(x, -HAND.side, HAND.side), y: clamp(y, HAND.lowest, HAND.highest), z: START.z };
  }

  function shoot(force) {
    const target = hoopOnArrival();
    const aimX = aimAhead(state.hand.x, HOOP_Z, CAMERA);
    shot = { gap: force - (perfectForce(target.y) + ZONE_SHIFT), offset: target.x - aimX };
    state.ball = { ...launch(force, target, state.hand, aimX), turn: 0 };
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
      say(state.ball.touched ? 'Canestro!' : 'Canestro pulito!');
      emit({ type: 'score', made: match.made });
    }
    const { ball } = state;
    ball.turn = flight * 5;
    const isDone = ball.scored ? ball.y < 0.4 : flight > LONGEST_FLIGHT || (ball.vy < 0 && ball.y < 1);
    if (!isDone) return;
    if (!ball.scored) {
      basketRules.count(match, false);
      say(explainMiss(shot));
      emit({ type: 'miss' });
      if (mode !== 'minutes') {
        startReturn();
        return;
      }
    }
    state.ball = null;
    state.phase = 'ready';
  }

  return {
    ...controls,
    press() {
      if (state.phase === 'returning') endReturn();
      controls.press();
    },
  };
}
