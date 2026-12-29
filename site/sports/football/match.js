import { aimAhead, clamp, createShooting, pointToHand, projectField } from '../shooting.js';
import { footballRules, footballTexts } from './rules.js';
import { CAMERA, GOAL, KEEPER, START, launch, step } from './physics.js';

const HAND_SIDE = 1.45;
const FIELD = { width: 390, height: 610, focal: 850, horizon: 0.4 };
const KEEPER_SIDE = 1.75;
const KEEPER_STRETCH = 0.3;
const DIVE_RETURN = 5;
const LIFT_SPEED = 3;
const PAUSE = { stages: 0.75, balls: 0.75, minutes: 0.4 };

const BALL_MARK = '<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="9.5" fill="#fff" stroke="#23264d" stroke-width="2.5"/><path d="M0-4.2L4-1.3L2.5 3.4H-2.5L-4-1.3Z" fill="#23264d"/><path d="M0-4V-9M4-1.3L8.5-3M2.5 3.4L5.5 7.5M-2.5 3.4L-5.5 7.5M-4-1.3L-8.5-3" stroke="#23264d" stroke-width="1.8"/></svg>';

const OUTCOMES = {
  goal: 'Gol!',
  saved: "Parato! Tira dove il portiere non c'è",
  post: 'Palo! Per un soffio',
  bar: 'Traversa! Per un soffio',
  wide: 'Fuori: resta tra i due pali',
  high: 'Alta! Serve meno forza',
  weak: 'Troppo piano: serve più forza',
};

const SPORT = {
  rules: footballRules,
  texts: footballTexts,
  counting: { mark: BALL_MARK, countMade: (made) => `${made} gol`, shotsLeft: 'tiri rimasti' },
  motionNames: ['range', 'trick', 'pace', 'reflex', 'leap'],
  steeringSpeed: { side: 1.8, height: 0 },
};

/** Where the pitch falls on a canvas of the given size: `project` turns a point in metres into pixels and pixels per metre. */
export function pitchView(view) {
  return projectField(view, FIELD, CAMERA);
}

/** Turns a pointer position on the canvas into metres where the ball waits; the match only follows `x`. */
export function toField(point, view) {
  return pointToHand(point, pitchView(view).project, CAMERA);
}

/**
 * A football match: `state` is what the scene draws, `emit` receives the events of the play.
 * `outcome()` is known as soon as the match is over and no shot is still open, `result()` is the same once the last animation has ended.
 */
export function createMatch({ mode, stage, difficulty, emit }) {
  const state = { phase: 'ready', keeper: { x: 0, lift: 0, turn: 0, range: 0 }, hand: { ...START }, ball: null, force: 0, netSwing: 0 };
  let dive = 0;
  let decidedAt = 0;

  const { match, motion, say, controls } = createShooting({ mode, stage, difficulty }, SPORT, state, {
    moveTarget: moveKeeper,
    placeHand,
    shoot,
    isDecided: () => state.ball.result !== null,
    isStill: () => !state.netSwing && !state.keeper.lift,
    phases: { flying: fly },
  });
  state.keeper.range = motion.range;

  function moveKeeper(dt) {
    const { keeper, ball } = state;
    const turn = keeper.turn + motion.pace * dt;
    const sway = Math.sin(turn) * (1 - 0.4 * motion.trick) + Math.sin(turn * 2.6) * 0.4 * motion.trick;
    const place = sway * KEEPER_SIDE * motion.range;
    if (!ball) {
      dive -= dive * Math.min(1, DIVE_RETURN * dt);
    } else if (!ball.result) {
      const arrival = ball.x + (ball.vx * (KEEPER.z - ball.z)) / Math.max(ball.vz, 1);
      dive += clamp(arrival - place - dive, -motion.reflex * dt, motion.reflex * dt);
    }
    const lift = ball && ball.y > KEEPER.height ? motion.leap : 0;
    state.keeper = {
      x: clamp(place + dive, -KEEPER_SIDE - KEEPER_STRETCH, KEEPER_SIDE + KEEPER_STRETCH),
      lift: keeper.lift + clamp(lift - keeper.lift, -LIFT_SPEED * dt, LIFT_SPEED * dt),
      turn,
      range: motion.range,
    };
  }

  function placeHand(x) {
    state.hand = { ...START, x: clamp(x, -HAND_SIDE, HAND_SIDE) };
  }

  function shoot(force) {
    state.ball = { ...launch(force, state.hand.x, aimAhead(state.hand.x, GOAL.z, CAMERA)), turn: 0 };
    emit({ type: 'kick' });
  }

  function settle(result) {
    const isGoal = result === 'goal';
    decidedAt = state.ball.time;
    say(OUTCOMES[result]);
    footballRules.count(match, isGoal);
    if (isGoal) {
      state.netSwing = 1;
      emit({ type: 'goal', made: match.made });
    } else {
      emit(result === 'saved' ? { type: 'saved' } : { type: 'offTarget', outcome: result });
    }
  }

  function fly(dt) {
    const { ball, keeper } = state;
    const result = step(ball, keeper.x, dt, keeper.lift);
    ball.turn = ball.time * 7;
    if (result) settle(result);
    if (!ball.result || ball.time - decidedAt < PAUSE[mode]) return;
    state.ball = null;
    state.phase = 'ready';
  }

  return controls;
}
