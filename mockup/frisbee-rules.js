const PICTURE_SIZE = 300;
const DOG_POSES = {
  ready: { foot: 282, pet: { armL: 0.8, armR: 0.8, mouth: 0.5, look: { x: 1, y: -1 } }, disc: { x: 214, y: 52, tilt: -0.3, size: 2.2 } },
  hold: { foot: 282, pet: { armL: 0.8, armR: 0.8, mouth: 0.5, look: { x: 1, y: -1 } }, disc: { x: 214, y: 52, tilt: -0.3, size: 2.2 } },
  run: { foot: 276, turn: 0.12, pet: { walk: true, armL: 1.4, armR: 0.5, mouth: 0.5, look: { x: 1, y: -1 } }, disc: { x: 230, y: 40, tilt: -0.2, size: 2.2 } },
  win: { foot: 284, pet: { armL: 2.3, armR: 2.3, mouth: 0.5 }, disc: { x: 150, y: 62, tilt: 0, size: 2.6 } },
  spin: { foot: 268, turn: -0.12, pet: { air: true, armL: 2.6, armR: 2.6, mouth: 0.5 }, disc: { x: 128, y: 50, tilt: -0.14, size: 2.6 } },
  shock: { foot: 282, turn: 0.1, pet: { happy: 0.3, mouth: 0.8, armL: 2.3, armR: 2.3, look: { x: -1, y: 0 } }, disc: { x: 58, y: 258, tilt: -0.5, size: 2 } }
};

/** Draws the disc centred on the point given, 50 pixels wide at size 1. */
function drawFlyingDisc(pen, x, y, tilt, size = 1) {
  const oval = (top, rx, ry, fill) => { pen.beginPath(); pen.ellipse(0, top, rx, ry, 0, 0, Math.PI * 2); pen.fillStyle = fill; pen.fill(); };
  pen.save();
  pen.translate(x, y);
  pen.rotate(tilt);
  pen.scale(size, size);
  if (Treats.isOn) {
    Treats.doughnut(pen);
    pen.restore();
    return;
  }
  oval(0, 25, 9, "#e5342b");
  pen.lineWidth = 3;
  pen.strokeStyle = "#23264d";
  pen.stroke();
  oval(-2.5, 15, 4.2, "#ffc629");
  pen.restore();
}

/** Returns a picture of the dog with its disc, as an address for an image element. */
const dogPicture = (() => {
  const drawn = {};
  return (name) => {
    if (drawn[name]) return drawn[name];
    const { foot, pet, disc, turn = 0 } = DOG_POSES[name];
    const canvas = Object.assign(document.createElement("canvas"), { width: PICTURE_SIZE, height: PICTURE_SIZE });
    const pen = canvas.getContext("2d");
    pen.save();
    pen.translate(PICTURE_SIZE / 2 - 8, foot);
    pen.rotate(turn);
    pen.scale(0.72, 0.72);
    Art.pet(pen, "cane", Art.KINDS.cane.pal[0], { t: 0, happy: 1, squash: 0, look: { x: 0, y: 0 }, ...pet });
    pen.restore();
    drawFlyingDisc(pen, disc.x, disc.y, disc.tilt, disc.size);
    drawn[name] = canvas.toDataURL();
    return drawn[name];
  };
})();

const STAR_MARK = `<svg viewBox="-11 -11 22 22" aria-hidden="true"><path d="M0-9.5L2.9-3.6 9.3-2.7 4.7 1.8 5.8 8.2 0 5.2-5.8 8.2-4.7 1.8-9.3-2.7-2.9-3.6Z" fill="#ffc629" stroke="#23264d" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
const inMetres = (metres) => (metres === 1 ? "1 metro" : `${metres} metri`);
const inStars = (stars) => (stars === 1 ? "1 stella" : `${stars} stelle`);

const Sport = {
  key: "lab-sport-mockup-frisbee",
  page: "frisbee.html",
  modesPage: "frisbee-modes.html",
  count: inStars,
  mark: STAR_MARK,
  picture: dogPicture,
  difficultyHint: "Più è difficile, più il frisbee corre e più ostacoli trovi",
  allStagesDone: "Hai domato anche il volo scatenato",
  noneMade: "Il cane se la ride! Ci riprovi?",
  modes: [
    { mode: "stages", name: "A livelli", rule: "Prendi le stelle per passare di livello", pose: "ready", color: "#7eda57", badge: "1 · 2 · 3" },
    { mode: "long", name: "Lancio lungo", rule: "Un volo solo: quanti metri fai?", pose: "run", color: "#6cc6ff", badge: "1 volo" },
    { mode: "minutes", name: "2 minuti", rule: "Più stelle che puoi, batti il tuo record", pose: "win", color: "#ffd23f", badge: "2:00" }
  ],
  stages: [
    { goal: 20, name: "Prime stelle", hint: "Tieni premuto e rilascia per lanciare", course: { pace: 0.85, gap: 1.2, drain: 1, deck: ["stars", "rise", "dip"] } },
    { goal: 30, name: "Alberi", hint: "Arrivano gli alberi: passaci sopra", course: { pace: 0.9, gap: 1.2, drain: 1, deck: ["tree", "stars", "tree", "rise"] } },
    { goal: 40, name: "Aquiloni", hint: "Occhio agli aquiloni: passaci sotto", course: { pace: 0.95, gap: 1.2, drain: 1, deck: ["kite", "tree", "kite", "stars"] } },
    { goal: 50, name: "Vento", hint: "Le frecce bianche sono vento: ti porta su", course: { pace: 1, gap: 1.15, drain: 1.05, deck: ["breeze", "tree", "kite", "gate", "stars"] } },
    { goal: 60, name: "Gabbiano", hint: "Tocca il gabbiano: ti dà un passaggio", course: { pace: 1.1, gap: 1.05, drain: 1.1, deck: ["gull", "tree", "kite", "gate", "breeze", "tree"] } },
    { goal: 70, name: "Volo scatenato", hint: "Si vola fortissimo!", course: { pace: 1.3, gap: 0.95, drain: 1.2, deck: ["tree", "kite", "gate", "gate", "breeze", "gull"] } }
  ],
  difficulties: [
    { id: "easy", name: "Facile", course: { pace: 1, gap: 1.25, drain: 1, deck: ["tree", "kite", "stars", "breeze", "rise", "gull"] } },
    { id: "medium", name: "Medio", course: { pace: 1.2, gap: 1.05, drain: 1.25, deck: ["tree", "kite", "tree", "kite", "stars", "breeze", "gate", "gull"] } },
    { id: "hard", name: "Difficile", course: { pace: 1.4, gap: 0.9, drain: 1.5, deck: ["tree", "kite", "gate", "tree", "kite", "gate", "breeze", "gull"] } }
  ],
  counters: {
    stages: ({ stage, made }) => { const { goal } = Match.STAGES[stage]; return { label: `Livello ${stage + 1}, ${inStars(made)} su ${goal}`, html: `<b>Livello ${stage + 1}</b><span class="slots">${STAR_MARK}</span><b>${made}/${goal}</b>` }; },
    long: ({ made }) => ({ label: inMetres(made), html: `<b>${made} m</b>` })
  },
  showScore: (mode, score) => (mode === "long" ? `${score} m` : String(score)),
  titleOf: ({ mode, made }) => `${mode === "long" ? inMetres(made) : inStars(made)}!`
};

const Match = (() => {
  const { stages: STAGES, difficulties: DIFFICULTIES } = Sport;
  const MODES = Sport.modes.map(({ mode }) => mode);
  const SECONDS = 120;

  /** Prepares a match, with the course that every throw will cross. */
  function create(mode, { stage = 0, difficulty = DIFFICULTIES[0] } = {}) {
    const { course } = mode === "stages" ? STAGES[stage] : difficulty;
    return { mode, stage, difficulty, course, made: 0, seconds: SECONDS, isRunning: false, isCaught: false };
  }

  /** Brings the score up to date with the flight, given the stars just taken. */
  function count(match, flight, newStars) {
    if (match.mode === "long") match.made = Flight.metres(flight);
    else if (!isOver(match)) match.made += newStars;
    match.isCaught = Boolean(flight.result);
  }

  /** Runs the two-minute clock, which starts with the first press. */
  function tick(match, dt) {
    if (match.mode === "minutes" && match.isRunning) match.seconds = Math.max(0, match.seconds - dt);
  }

  const isOver = ({ mode, stage, made, seconds, isCaught }) => ({ stages: made >= STAGES[stage].goal, long: isCaught, minutes: seconds === 0 })[mode];
  const isLastStage = ({ stage }) => stage === STAGES.length - 1;

  return { DIFFICULTIES, MODES, STAGES, count, create, isLastStage, isOver, tick };
})();
