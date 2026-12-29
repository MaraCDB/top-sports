import { MIN_PRESS, chargeForce } from '../../rules.js';
import { parkView } from '../park.js';
import { clamp, createCounters } from '../shooting.js';
import { frisbeeRules, frisbeeTexts } from './rules.js';
import { land, launch, metres, prepareCourse, step } from './physics.js';

const HAND = { left: 46, right: 170, low: 60, high: 210 };
const FIRST_HAND = { x: 96, height: 110 };
const SKIP_FROM = 0.35;
const CHEER_SECONDS = 1.1;
const SLIDE_SECONDS = 0.7;
const PAN_RATE = 4;

/** Where the feet are and where the dog waits for the throw, in units of the park. */
export const MEADOW = { feet: 556, dogX: 285 };

/** Seconds after a catch when the cover starts to close, when it is closed and when the next throw is ready. */
export const COVER = { from: 1.1, closed: 1.3, end: 1.5 };

const STAR_MARK = '<svg viewBox="-11 -11 22 22" aria-hidden="true"><path d="M0-9.5L2.9-3.6 9.3-2.7 4.7 1.8 5.8 8.2 0 5.2-5.8 8.2-4.7 1.8-9.3-2.7-2.9-3.6Z" fill="#ffc629" stroke="#23264d" stroke-width="2.4" stroke-linejoin="round"/></svg>';

const HINT = 'Tieni premuto e rilascia per lanciare';
const TOUCHED = {
  tree: 'Frusc! Dentro le foglie',
  kite: 'Ops! Un aquilone',
  gull: 'Passaggio gratis dal gabbiano!',
};
const CAUGHT = {
  low: 'Preso! Era troppo vicino al cane',
  spent: 'Preso! La spinta era finita',
};

const inStars = (stars) => (stars === 1 ? '1 stella' : `${stars} stelle`);
const inMetres = (length) => (length === 1 ? '1 metro' : `${length} metri`);
const { minutes: countMinutes } = createCounters({ mark: STAR_MARK, countMade: inStars });

const MODES = {
  stages: {
    ending: 'Stelle prese tutte!',
    counter({ stage, made }) {
      const { goal } = frisbeeTexts.stages[stage];
      return { label: `Livello ${stage + 1}, ${inStars(made)} su ${goal}`, html: `<b>Livello ${stage + 1}</b><span class="slots">${STAR_MARK}</span><b>${made}/${goal}</b>` };
    },
    outcome: (match) => ({ isStage: true, isLastStage: frisbeeRules.isLastStage(match), nextName: frisbeeTexts.stages[match.stage + 1]?.name }),
  },
  long: {
    counter: ({ made }) => ({ label: inMetres(made), html: `<b>${made} m</b>` }),
    outcome: ({ made }) => ({ score: made, title: `${inMetres(made)}!` }),
  },
  minutes: {
    ending: 'Tempo scaduto!',
    counter: countMinutes,
    outcome: ({ made }) => ({ score: made, title: `${inStars(made)}!` }),
  },
};

/** Turns a pointer position on the canvas into units of the park: `x` from the left edge, `y` above the ground. */
export function toField({ x, y }, view) {
  const { scale, top } = parkView(view);
  return { x: x / scale, y: MEADOW.feet - top - y / scale };
}

/**
 * A frisbee match: `state` is what the scene draws, `emit` receives the events of the play.
 * `outcome()` is known as soon as the score cannot change any more, even with the last disc still coming down;
 * `result()` is the same once the dog has caught it and cheered.
 */
export function createMatch({ mode, stage, difficulty, random, isCalm, emit }) {
  const match = frisbeeRules.create(mode, { stage, difficulty });
  const course = frisbeeRules.courseOf(match);
  const words = MODES[mode];
  const state = { mode, phase: 'ready', time: 0, hand: FIRST_HAND, force: 0, isHeld: false, course: null, flight: null, caughtFor: 0, pan: null };
  let charge = 0;
  let message = '';

  const isOver = () => frisbeeRules.isOver(match);

  function prepare() {
    Object.assign(state, { phase: 'ready', flight: null, caughtFor: 0, pan: null, course: prepareCourse({ x: FIRST_HAND.x, course, random }) });
    message = HINT;
  }

  function stopCharging() {
    state.phase = 'ready';
    state.force = 0;
  }

  function wait() {
    if (isOver()) state.phase = 'over';
  }

  function chargeThrow(dt) {
    if (isOver()) {
      stopCharging();
      state.phase = 'over';
      return;
    }
    charge += dt;
    state.force = chargeForce(charge);
  }

  function throwDisc() {
    const { hand } = state;
    state.flight = launch({ force: chargeForce(charge), x: hand.x, height: hand.height, dogX: MEADOW.dogX, course, prepared: state.course, random });
    state.phase = 'flying';
    message = 'Tieni premuto: sale. Lascia: scende';
    emit({ type: 'throw' });
  }

  function report(kind) {
    message = TOUCHED[kind] ?? message;
    emit({ type: kind });
  }

  function fly(dt) {
    const { flight } = state;
    if (isOver() && !flight.isLanding) {
      land(flight);
      message = words.ending;
    }
    const touched = step(flight, state.isHeld, dt);
    touched.forEach(report);
    frisbeeRules.count(match, { stars: touched.filter((kind) => kind === 'star').length, metres: metres(flight), isCaught: Boolean(flight.result) });
    if (flight.result) finishFlight();
  }

  function finishFlight() {
    const { flight } = state;
    state.phase = 'caught';
    state.pan = { kept: 1, dogX: 0 };
    message = (isOver() && words.ending) || CAUGHT[flight.result];
    emit({ type: 'catch', metres: metres(flight) });
  }

  function cheer(dt) {
    const { flight, pan } = state;
    state.caughtFor += dt;
    flight.dog.x += flight.speed * Math.max(0, 1 - state.caughtFor / SLIDE_SECONDS) * dt;
    pan.dogX += (flight.dog.x - pan.dogX) * PAN_RATE * dt;
    pan.kept -= pan.kept * PAN_RATE * dt;
    if (isOver()) {
      if (state.caughtFor >= CHEER_SECONDS) state.phase = 'over';
    } else if (state.caughtFor >= (isCalm ? COVER.from : COVER.end)) {
      prepare();
    }
  }

  const PHASES = { ready: wait, charging: chargeThrow, flying: fly, caught: cheer };
  const outcome = () => (isOver() ? words.outcome(match) : null);

  prepare();
  if (mode === 'stages') message = frisbeeTexts.stages[stage].hint;

  return {
    state,
    update(dt) {
      state.time += dt;
      frisbeeRules.tick(match, dt);
      PHASES[state.phase]?.(dt);
    },
    press() {
      state.isHeld = true;
      if (isOver()) return;
      if (state.phase === 'caught' && state.caughtFor > SKIP_FROM) state.caughtFor = Math.max(state.caughtFor, COVER.from);
      if (state.phase !== 'ready') return;
      state.phase = 'charging';
      match.isRunning = true;
      charge = 0;
      message = '';
    },
    release() {
      state.isHeld = false;
      if (state.phase !== 'charging') return;
      stopCharging();
      if (charge >= MIN_PRESS) throwDisc();
      else message = 'Tieni premuto più a lungo, poi rilascia';
    },
    cancel() {
      state.isHeld = false;
      if (state.phase === 'charging') stopCharging();
    },
    aim(x, y) {
      if (state.phase !== 'ready' && state.phase !== 'charging') return;
      state.hand = { x: clamp(x, HAND.left, HAND.right), height: clamp(y, HAND.low, HAND.high) };
    },
    steer() {},
    counter: () => words.counter(match),
    message: () => message,
    outcome,
    result: () => (state.phase === 'over' ? outcome() : null),
  };
}
