const RUNNER_PICTURES = { ready: "art/runner-ready.webp", hold: "art/runner-ready.webp", win: "art/runner-happy.webp", spin: "art/runner-jump.webp", shock: "art/runner-stumble.webp", run: "art/runner-run.webp" };
const EVERY_KIND = ["cone", "hurdle", "puddle", "tyres", "banana"];
const HURDLE_MARK = `<svg viewBox="-11 -11 22 22" aria-hidden="true"><path d="M-6-2V9M6-2V9" stroke="#23264d" stroke-width="3" stroke-linecap="round"/><rect x="-10" y="-8" width="20" height="8" rx="2" fill="#fff" stroke="#23264d" stroke-width="2.5"/><path d="M-5-6.5H0L-3-1.5H-7ZM4-6.5H8L6-1.5H2Z" fill="#e0342a"/></svg>`;
const inSeconds = (value) => value.toFixed(1).replace(".", ",");
const RIVALS = { tartaruga: "la tartaruga", gatto: "il gattino", coniglio: "il coniglietto" };
const stumbles = ({ hits }) => (hits === 0 ? "senza inciampi" : hits === 1 ? "1 inciampo" : `${hits} inciampi`);

const Sport = {
  key: "lab-sport-mockup-hurdles",
  page: "hurdles.html",
  modesPage: "hurdles-modes.html",
  count: (made) => (made === 1 ? "1 ostacolo" : `${made} ostacoli`),
  mark: HURDLE_MARK,
  picture: (pose) => RUNNER_PICTURES[pose],
  difficultyHint: "Più è difficile, più si corre veloce",
  allStagesDone: "Hai finito anche la corsa scatenata",
  noneMade: "Che capitomboli! Ci riprovi?",
  modes: [
    { mode: "stages", name: "A livelli", rule: "Ogni traguardo apre una corsa più difficile", pose: "spin", color: "#ff9d8f", badge: "1 · 2 · 3" },
    { mode: "race", name: "Gara", rule: "Batti l'avversario e il tuo tempo", pose: "run", color: "#6cc6ff", badge: "× 15" },
    { mode: "minutes", name: "2 minuti", rule: "Salta più ostacoli che puoi", pose: "win", color: "#ffd23f", badge: "2:00" }
  ],
  stages: [
    { speed: 210, count: 6, kinds: ["cone", "hurdle", "banana"], opening: ["cone", "banana", "hurdle"], name: "Coni e bucce", hint: "Tocca per partire, poi tocca per saltare!" },
    { speed: 225, count: 8, kinds: ["cone", "hurdle", "puddle", "banana"], opening: ["cone", "puddle"], name: "Pozzanghere", hint: "Tocca per partire! Per le pozzanghere tieni premuto" },
    { speed: 240, count: 10, kinds: EVERY_KIND, opening: ["hurdle", "tyres", "puddle"], name: "Gomme alte", hint: "Tocca per partire! Per le gomme tieni premuto" },
    { speed: 260, count: 12, kinds: EVERY_KIND, crossingEvery: 4, name: "Chi attraversa?", hint: "Tocca per partire! Occhio a chi attraversa" },
    { speed: 290, count: 14, kinds: EVERY_KIND, crossingEvery: 4, rhythm: { least: 350, extra: 200 }, name: "Più veloce", hint: "Tocca per partire! Adesso si corre di più" },
    { speed: 320, count: 16, kinds: EVERY_KIND, crossingEvery: 3, rhythm: { least: 330, extra: 240 }, name: "Corsa scatenata", hint: "Tocca per partire! Si va fortissimo" }
  ],
  difficulties: [
    { id: "easy", name: "Facile", raceSpeed: 220, rival: { who: "tartaruga", seconds: 40.5 }, steps: [0, 1, 2, 3] },
    { id: "medium", name: "Medio", raceSpeed: 265, rival: { who: "gatto", seconds: 31.5 }, steps: [2, 3, 4] },
    { id: "hard", name: "Difficile", raceSpeed: 320, rival: { who: "coniglio", seconds: 25 }, steps: [4, 5] }
  ],
  counters: {
    stages: ({ stage, race }) => ({ label: `Livello ${stage + 1}, ostacolo ${race.next} di ${race.obstacles.length}`, html: `<b>Livello ${stage + 1}</b><span class="slots">${HURDLE_MARK}</span><b>${race.next}/${race.obstacles.length}</b>` }),
    race: ({ race }) => ({ label: `Tempo ${inSeconds(race.time)}, ostacolo ${race.next} di ${race.obstacles.length}`, html: `<b class="time">${inSeconds(race.time)}</b><span class="slots">${HURDLE_MARK}</span><b>${race.next}/${race.obstacles.length}</b>` })
  },
  isBetter: (mode, score, best) => (mode === "race" ? !best || score < best : score > best),
  showScore: (mode, score) => (mode === "race" ? `${inSeconds(score)} secondi` : String(score)),
  titleOf: ({ mode, made }) => (mode === "race" ? `${inSeconds(made)} secondi` : `${Sport.count(made)}!`),
  remark: ({ race }) => (race.rival ? `${stumbles(race)}. ${Sport.placing(race)}` : stumbles(race)),
  placing: (race) => (Run.isFirst(race) ? `Primo posto: ${RIVALS[race.rival.who]} arriva dopo` : `Secondo posto: vince ${RIVALS[race.rival.who]}`),
  raceHint: ({ rival }) => `Contro ${RIVALS[rival.who]}! Salta all'ultimo momento: prendi lo scatto`
};

if (typeof Treats !== "undefined" && Treats.isOn) {
  Object.assign(Sport.stages[0], { kinds: EVERY_KIND, opening: ["cone", "puddle", "banana", "hurdle", "tyres"], hint: "Tocca per partire! Per coppa e gelato sciolto tieni premuto" });
}

const Match = (() => {
  const { stages: STAGES, difficulties: DIFFICULTIES } = Sport;
  const MODES = Sport.modes.map(({ mode }) => mode);
  const SECONDS = 120;
  const STEP_COUNT = 10;
  const LAST_STEP_COUNT = 120;
  const RACE = { count: 15, kinds: EVERY_KIND, opening: EVERY_KIND.slice(0, 3), crossingEvery: 4 };

  const COURSES = {
    stages: ({ stage }) => Run.create([STAGES[stage]]),
    race: ({ difficulty }) => Run.create([{ ...RACE, speed: difficulty.raceSpeed }], { isEven: true, rival: difficulty.rival }),
    minutes: ({ difficulty: { steps } }) => Run.create(steps.map((stage, index) => ({ ...STAGES[stage], count: index < steps.length - 1 ? STEP_COUNT : LAST_STEP_COUNT })), { isEndless: true })
  };

  /** Prepares a match and the course to run. */
  function create(mode, { stage = 0, difficulty = DIFFICULTIES[0] } = {}) {
    return { mode, stage, difficulty, race: COURSES[mode]({ stage, difficulty }), made: 0, seconds: SECONDS };
  }

  /** Brings the clock and the score up to date with the race. */
  function tick(match) {
    match.seconds = Math.max(0, SECONDS - match.race.time);
    match.made = match.mode === "race" ? Math.round(match.race.time * 10) / 10 : match.race.cleared;
  }

  const isOver = ({ mode, race, seconds }) => (mode === "minutes" ? seconds === 0 : race.done);
  const isLastStage = ({ stage }) => stage === STAGES.length - 1;

  return { DIFFICULTIES, MODES, STAGES, create, isLastStage, isOver, tick };
})();
