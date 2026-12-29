import { createMatchRules } from '../../rules.js';

const STAGES = [
  { goal: 20, name: 'Prime stelle', hint: 'Tieni premuto e rilascia per lanciare', course: { pace: 0.85, gap: 1.2, drain: 1, deck: ['stars', 'rise', 'dip'] } },
  { goal: 30, name: 'Alberi', hint: 'Arrivano gli alberi: passaci sopra', course: { pace: 0.9, gap: 1.2, drain: 1, deck: ['tree', 'stars', 'tree', 'rise'] } },
  { goal: 40, name: 'Aquiloni', hint: 'Occhio agli aquiloni: passaci sotto', course: { pace: 0.95, gap: 1.2, drain: 1, deck: ['kite', 'tree', 'kite', 'stars'] } },
  { goal: 50, name: 'Vento', hint: 'Le frecce bianche sono vento: ti porta su', course: { pace: 1, gap: 1.15, drain: 1.05, deck: ['breeze', 'tree', 'kite', 'gate', 'stars'] } },
  { goal: 60, name: 'Gabbiano', hint: 'Tocca il gabbiano: ti dà un passaggio', course: { pace: 1.1, gap: 1.05, drain: 1.1, deck: ['gull', 'tree', 'kite', 'gate', 'breeze', 'tree'] } },
  { goal: 70, name: 'Volo scatenato', hint: 'Si vola fortissimo!', course: { pace: 1.3, gap: 0.95, drain: 1.2, deck: ['tree', 'kite', 'gate', 'gate', 'breeze', 'gull'] } },
];

const DIFFICULTIES = [
  { id: 'easy', name: 'Facile', course: { pace: 1, gap: 1.25, drain: 1, deck: ['tree', 'kite', 'stars', 'breeze', 'rise', 'gull'] } },
  { id: 'medium', name: 'Medio', course: { pace: 1.2, gap: 1.05, drain: 1.25, deck: ['tree', 'kite', 'tree', 'kite', 'stars', 'breeze', 'gate', 'gull'] } },
  { id: 'hard', name: 'Difficile', course: { pace: 1.4, gap: 0.9, drain: 1.5, deck: ['tree', 'kite', 'gate', 'tree', 'kite', 'gate', 'breeze', 'gull'] } },
];

const picture = (name) => `art/dog-${name}.webp`;
const PICTURES = { ready: picture('ready'), hold: picture('ready'), run: picture('run'), win: picture('win'), spin: picture('spin'), shock: picture('shock') };

export const frisbeeTexts = {
  modes: [
    { mode: 'stages', name: 'A livelli', rule: 'Prendi le stelle per passare di livello', pose: 'ready', color: '#7eda57', badge: '1 · 2 · 3' },
    { mode: 'long', name: 'Lancio lungo', rule: 'Un volo solo: quanti metri fai?', pose: 'run', color: '#6cc6ff', badge: '1 volo' },
    { mode: 'minutes', name: '2 minuti', rule: 'Più stelle che puoi, batti il tuo record', pose: 'win', color: '#ffd23f', badge: '2:00' },
  ],
  difficulties: DIFFICULTIES,
  difficultyHint: 'Più è difficile, più il frisbee corre e più ostacoli trovi',
  stages: STAGES,
  allStagesDone: 'Hai domato anche il volo scatenato',
  noneMade: 'Il cane se la ride! Ci riprovi?',
  picture: (pose) => PICTURES[pose],
  fieldLabel: 'Parco: tieni premuto e rilascia per lanciare, poi tieni premuto per salire',
  showScore: (mode, score) => (mode === 'long' ? `${score} m` : String(score)),
};

const { create, isLastStage, tick } = createMatchRules({ stages: STAGES, difficulties: DIFFICULTIES });

const COUNT = {
  stages(match, { stars }) {
    match.made = Math.min(STAGES[match.stage].goal, match.made + stars);
  },
  long(match, { metres }) {
    match.made = metres;
  },
  minutes(match, { stars }) {
    match.made += stars;
  },
};

export const frisbeeRules = {
  create: (mode, { stage, difficulty }) => ({ ...create(mode, { stage, difficulty: DIFFICULTIES.find(({ id }) => id === difficulty) }), isCaught: false }),
  /** The course that every throw of the match crosses, for the physics. */
  courseOf: ({ mode, stage, difficulty }) => (mode === 'stages' ? STAGES[stage] : difficulty).course,
  /** Brings the score up to date with the flight: the stars just taken, the metres so far, whether the dog has the disc. */
  count(match, progress) {
    COUNT[match.mode](match, progress);
    match.isCaught = progress.isCaught;
  },
  isOver: ({ mode, stage, made, seconds, isCaught }) => ({ stages: made >= STAGES[stage].goal, long: isCaught, minutes: seconds === 0 })[mode],
  isLastStage,
  tick,
};
