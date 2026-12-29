const EVERY_KIND = ['cone', 'hurdle', 'puddle', 'tyres', 'banana'];

const STAGES = [
  { speed: 210, count: 6, kinds: ['cone', 'hurdle', 'banana'], opening: ['cone', 'banana', 'hurdle'], name: 'Coni e bucce', hint: 'Tocca per partire, poi tocca per saltare!' },
  { speed: 225, count: 8, kinds: ['cone', 'hurdle', 'puddle', 'banana'], opening: ['cone', 'puddle'], name: 'Pozzanghere', hint: 'Tocca per partire! Per le pozzanghere tieni premuto' },
  { speed: 240, count: 10, kinds: EVERY_KIND, opening: ['hurdle', 'tyres', 'puddle'], name: 'Gomme alte', hint: 'Tocca per partire! Per le gomme tieni premuto' },
  { speed: 260, count: 12, kinds: EVERY_KIND, crossingEvery: 4, name: 'Chi attraversa?', hint: 'Tocca per partire! Occhio a chi attraversa' },
  { speed: 290, count: 14, kinds: EVERY_KIND, crossingEvery: 4, rhythm: { least: 350, extra: 200 }, name: 'Più veloce', hint: 'Tocca per partire! Adesso si corre di più' },
  { speed: 320, count: 16, kinds: EVERY_KIND, crossingEvery: 3, rhythm: { least: 330, extra: 240 }, name: 'Corsa scatenata', hint: 'Tocca per partire! Si va fortissimo' },
];

const DIFFICULTIES = [
  { id: 'easy', name: 'Facile', raceSpeed: 220, rival: { who: 'turtle', seconds: 40.5 }, steps: [0, 1, 2, 3] },
  { id: 'medium', name: 'Medio', raceSpeed: 265, rival: { who: 'cat', seconds: 31.5 }, steps: [2, 3, 4] },
  { id: 'hard', name: 'Difficile', raceSpeed: 320, rival: { who: 'rabbit', seconds: 25 }, steps: [4, 5] },
];

const RACE = { count: 15, kinds: EVERY_KIND, opening: EVERY_KIND.slice(0, 3), crossingEvery: 4 };
const STEP_COUNT = 10;
const LAST_STEP_COUNT = 120;

const COURSES = {
  stages: ({ stage }) => ({ sections: [STAGES[stage]] }),
  race: ({ difficulty: { raceSpeed, rival } }) => ({ sections: [{ ...RACE, speed: raceSpeed }], options: { isEven: true, rival } }),
  minutes: ({ difficulty: { steps } }) => ({
    sections: steps.map((stage, index) => ({ ...STAGES[stage], count: index < steps.length - 1 ? STEP_COUNT : LAST_STEP_COUNT })),
    options: { isEndless: true },
  }),
};

const picture = (name) => `art/runner-${name}.webp`;
const PICTURES = { ready: picture('ready'), hold: picture('ready'), win: picture('happy'), spin: picture('jump'), shock: picture('stumble'), run: picture('run') };

const showSeconds = (seconds) => `${seconds.toFixed(1).replace('.', ',')} secondi`;

export const hurdlesTexts = {
  modes: [
    { mode: 'stages', name: 'A livelli', rule: 'Ogni traguardo apre una corsa più difficile', pose: 'spin', color: '#ff9d8f', badge: '1 · 2 · 3' },
    { mode: 'race', name: 'Gara', rule: "Batti l'avversario e il tuo tempo", pose: 'run', color: '#6cc6ff', badge: '× 15' },
    { mode: 'minutes', name: '2 minuti', rule: 'Salta più ostacoli che puoi', pose: 'win', color: '#ffd23f', badge: '2:00' },
  ],
  difficulties: DIFFICULTIES,
  difficultyHint: 'Più è difficile, più si corre veloce',
  stages: STAGES,
  allStagesDone: 'Hai finito anche la corsa scatenata',
  noneMade: 'Che capitomboli! Ci riprovi?',
  fieldLabel: 'Pista: tocca per saltare, tieni premuto per un salto più lungo',
  showScore: (mode, score) => (mode === 'race' ? showSeconds(score) : String(score)),
  picture: (pose) => PICTURES[pose],
};

export const hurdlesRules = {
  /** The `sections` and `options` of the course to run, for the physics. */
  courseOf: ({ mode, stage, difficulty }) => COURSES[mode]({ stage, difficulty: DIFFICULTIES.find(({ id }) => id === difficulty) }),
  isLastStage: ({ stage }) => stage === STAGES.length - 1,
};
