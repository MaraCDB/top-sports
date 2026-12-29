import { SECONDS } from '../../rules.js';
import { createCounters } from '../shooting.js';
import { hurdlesRules, hurdlesTexts } from './rules.js';
import { STUMBLE, create, isFirst, land, press, release, slipOf, step } from './physics.js';

const CHEER_SECONDS = 1.1;
const STUMBLE_SHOWN = 0.75;

/** The track in units of the scene: its height, the part that always fits, where the runner stays and where her feet are. */
export const TRACK = { height: 634, shownWidth: 390, shownHeight: 610, runnerX: 96, feet: 545 };

const HURDLE_MARK = '<svg viewBox="-11 -11 22 22" aria-hidden="true"><path d="M-6-2V9M6-2V9" stroke="#23264d" stroke-width="3" stroke-linecap="round"/><rect x="-10" y="-8" width="20" height="8" rx="2" fill="#fff" stroke="#23264d" stroke-width="2.5"/><path d="M-5-6.5H0L-3-1.5H-7ZM4-6.5H8L6-1.5H2Z" fill="#e0342a"/></svg>';

const HITS = {
  cone: 'Ops, il cono! Continua a correre',
  hurdle: "Ops, l'ostacolo! Continua a correre",
  tyres: 'Patatrac! Per le gomme tieni premuto',
  puddle: 'Splash! Per le pozzanghere tieni premuto',
  banana: 'Che scivolone! Su, si riparte',
  dog: 'Ops, il cagnolino! Ti saluta e riparte',
  cat: 'Ops, il gattino! Fa un salto e riparte',
  rabbit: 'Ops, il coniglietto! Ti saluta e riparte',
  hamster: 'Ops, il criceto! Fa un salto e riparte',
  turtle: 'Ops, la tartaruga! Con calma riparte',
  basketball: 'Boing! Una palla da basket scappata',
  football: 'Boing! Un pallone scappato dal campo',
  watermelon: "Un'anguria che rotola? Continua a correre",
  doughnut: 'Una ciambella gigante! Continua a correre',
  paper: 'Carta igienica in fuga! Continua a correre',
};
const RIVALS = { turtle: 'la tartaruga', cat: 'il gattino', rabbit: 'il coniglietto' };

const countMade = (made) => (made === 1 ? '1 ostacolo' : `${made} ostacoli`);
const describeStumbles = ({ hits }) => (hits === 0 ? 'senza inciampi' : hits === 1 ? '1 inciampo' : `${hits} inciampi`);
const describePlace = (race) => (isFirst(race) ? `Primo posto: ${RIVALS[race.rival.who]} arriva dopo` : `Secondo posto: vince ${RIVALS[race.rival.who]}`);
const timeOf = ({ time }) => Math.round(time * 10) / 10;
const secondsLeft = ({ time }) => Math.max(0, SECONDS - time);
const drawObstacles = ({ next, obstacles }) => `<span class="slots">${HURDLE_MARK}</span><b>${next}/${obstacles.length}</b>`;
const { minutes: countMinutes } = createCounters({ mark: HURDLE_MARK, countMade });

const MODES = {
  stages: {
    hint: ({ stage }) => hurdlesTexts.stages[stage].hint,
    isOver: ({ done }) => done,
    ending: () => 'Traguardo!',
    counter: (race, stage) => ({
      label: `Livello ${stage + 1}, ostacolo ${race.next} di ${race.obstacles.length}`,
      html: `<b>Livello ${stage + 1}</b>${drawObstacles(race)}`,
    }),
    outcome: (race, stage) => ({ isStage: true, isLastStage: hurdlesRules.isLastStage({ stage }), nextName: hurdlesTexts.stages[stage + 1]?.name }),
  },
  race: {
    hint: ({ race }) => `Contro ${RIVALS[race.rival.who]}! Salta all'ultimo momento: prendi lo scatto`,
    isOver: ({ done }) => done,
    ending: describePlace,
    counter: (race) => {
      const time = timeOf(race).toFixed(1).replace('.', ',');
      return { label: `Tempo ${time}, ostacolo ${race.next} di ${race.obstacles.length}`, html: `<b class="time">${time}</b>${drawObstacles(race)}` };
    },
    outcome: (race) => ({ score: timeOf(race), title: hurdlesTexts.showScore('race', timeOf(race)), remark: `${describeStumbles(race)}. ${describePlace(race)}` }),
  },
  minutes: {
    hint: () => 'Tocca per partire, poi tocca per saltare. Tieni premuto: salto più lungo!',
    isOver: (race) => secondsLeft(race) === 0,
    ending: () => 'Tempo scaduto!',
    counter: (race) => countMinutes({ seconds: secondsLeft(race), made: race.cleared }),
    outcome: (race) => ({ score: race.cleared, title: `${countMade(race.cleared)}!`, remark: describeStumbles(race) }),
  },
};

/** Where the track falls on a canvas of the given size: pixels per unit, units shown in width, and the unit at the top edge. */
export function trackView({ width, height }) {
  const scale = Math.min(width / TRACK.shownWidth, height / TRACK.shownHeight);
  return { scale, width: width / scale, top: TRACK.height - height / scale };
}

/** Turns a pointer position on the canvas into units ahead of the runner and above the ground; the match does not need it. */
export function toField({ x, y }, view) {
  const { scale, top } = trackView(view);
  return { x: x / scale - TRACK.runnerX, y: TRACK.feet - top - y / scale };
}

function poseOf({ phase, slip, race }) {
  if (phase === 'ready') return 'ready';
  if (phase !== 'running') return 'happy';
  if (slip) return 'slip';
  if (race.time - race.stumbledAt < STUMBLE.seconds * STUMBLE_SHOWN) return 'stumble';
  if (race.y > 0) return race.vy > 0 ? 'up' : 'down';
  return 'run';
}

/**
 * A hurdles match: `state` is what the scene draws, `emit` receives the events of the run.
 * `outcome()` is known at the finish line or when the clock stops, `result()` is the same once the runner has landed and cheered.
 */
export function createMatch({ mode, stage, difficulty, random, emit }) {
  const { sections, options } = hurdlesRules.courseOf({ mode, stage, difficulty });
  const race = create(sections, options, random);
  const state = { phase: 'ready', pose: 'ready', slip: null, race };
  const rules = MODES[mode];
  let message = rules.hint({ stage, race });
  let cheeredFor = 0;

  function report(event) {
    if (event.type === 'hit') message = HITS[event.who ?? event.kind];
    emit(event);
  }

  function run(dt) {
    step(race, dt).forEach(report);
    if (!rules.isOver(race)) return;
    state.phase = 'cheering';
    message = rules.ending(race);
  }

  function cheer(dt) {
    land(race, dt);
    cheeredFor += dt;
    if (cheeredFor >= CHEER_SECONDS) state.phase = 'over';
  }

  function outcome() {
    return state.phase === 'cheering' || state.phase === 'over' ? rules.outcome(race, stage) : null;
  }

  return {
    state,
    update(dt) {
      if (state.phase === 'running') run(dt);
      else if (state.phase === 'cheering') cheer(dt);
      state.slip = state.phase === 'running' ? slipOf(race) : null;
      state.pose = poseOf(state);
    },
    press() {
      if (state.phase === 'running') press(race).forEach(report);
      if (state.phase !== 'ready') return;
      state.phase = 'running';
      message = 'Via!';
    },
    release: () => release(race),
    cancel: () => release(race),
    aim() {},
    steer() {},
    counter: () => rules.counter(race, stage),
    message: () => message,
    outcome,
    result: () => (state.phase === 'over' ? outcome() : null),
  };
}
