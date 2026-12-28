const FOOTBALL = SPORTS.find(({ name }) => name === "Calcio");
const FOOTBALL_BALL = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -14 128 128" width="600" height="600" stroke="#23264d" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${FOOTBALL.icon}</svg>`)}`;
const FOOTBALL_PICTURES = { ready: "art/keeper-ready.svg", hold: "art/keeper-ready.svg", win: FOOTBALL_BALL, spin: FOOTBALL_BALL, shock: "art/keeper-save.svg", run: "art/keeper-save.svg" };

const Sport = {
  key: "lab-sport-mockup-football",
  page: "football.html",
  modesPage: "football-modes.html",
  count: (made) => `${made} gol`,
  left: "tiri rimasti",
  mark: `<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="9.5" fill="#fff" stroke="#23264d" stroke-width="2.5"/><path d="M0-4.2L4-1.3L2.5 3.4H-2.5L-4-1.3Z" fill="#23264d"/><path d="M0-4V-9M4-1.3L8.5-3M2.5 3.4L5.5 7.5M-2.5 3.4L-5.5 7.5M-4-1.3L-8.5-3" stroke="#23264d" stroke-width="1.8"/></svg>`,
  picture: (pose) => FOOTBALL_PICTURES[pose],
  difficultyHint: "Più è difficile, più il portiere è sveglio",
  allStagesDone: "Hai fatto gol anche al portiere scatenato",
  noneMade: "Che portiere! Ci riprovi?",
  modes: [
    { mode: "stages", name: "A livelli", rule: "Ogni 5 gol aumenta la difficoltà", pose: "ready", color: "#7eda57", badge: "1 · 2 · 3" },
    { mode: "balls", name: "10 tiri", rule: "Dieci tiri: quanti gol fai?", pose: "spin", color: "#6cc6ff", badge: "× 10" },
    { mode: "minutes", name: "2 minuti", rule: "Più gol che puoi, batti il tuo record", pose: "run", color: "#ffd23f", badge: "2:00" }
  ],
  stages: [
    { range: 0, trick: 0, pace: 0.8, reflex: 0, leap: 0, name: "Portiere assonnato", hint: "Sposta la palla, tieni premuto e rilascia: tira dritto!" },
    { range: 0.5, trick: 0, pace: 0.8, reflex: 0, leap: 0, name: "Due passi", hint: "Si muove un po': tira dove non c'è" },
    { range: 1, trick: 0, pace: 0.8, reflex: 0.5, leap: 0, name: "Da palo a palo", hint: "Aspetta che vada da una parte, poi tira dall'altra" },
    { range: 1, trick: 0, pace: 1.25, reflex: 0.9, leap: 0.25, name: "Più svelto", hint: "Corre di più: scegli bene il momento" },
    { range: 1, trick: 1, pace: 1.25, reflex: 1.2, leap: 0.45, name: "Fa le finte", hint: "Occhio, ogni tanto torna indietro!" },
    { range: 1, trick: 1, pace: 1.7, reflex: 1.4, leap: 0.5, name: "Portiere scatenato", hint: "Non sta fermo un attimo: prova un tiro alto!" }
  ],
  difficulties: [
    { id: "easy", name: "Facile", steps: [0, 1, 1, 2, 2] },
    { id: "medium", name: "Medio", steps: [2, 2, 3, 3, 4] },
    { id: "hard", name: "Difficile", steps: [3, 4, 4, 5, 5] }
  ]
};

const Match = createMatchRules(Sport);
