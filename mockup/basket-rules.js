const Sport = {
  key: "lab-sport-mockup-basket",
  page: "basket.html",
  modesPage: "basket-modes.html",
  count: (made) => `${made} ${made === 1 ? "canestro" : "canestri"}`,
  left: "palloni rimasti",
  mark: `<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="9.5" fill="#ff8a1f" stroke="#23264d" stroke-width="2.5"/><path d="M-9 0H9M0-9V9M-6-7Q-1 0-6 7M6-7Q1 0 6 7" fill="none" stroke="#23264d" stroke-width="1.5"/></svg>`,
  picture: (pose) => Player.url(pose),
  difficultyHint: "Più è difficile, più il canestro si muove",
  allStagesDone: "Hai domato anche il canestro scatenato",
  noneMade: "Che palla dispettosa! Ci riprovi?",
  modes: [
    { mode: "stages", name: "A livelli", rule: "Ogni 5 canestri aumenta la difficoltà", pose: "ready", color: "#7eda57", badge: "1 · 2 · 3" },
    { mode: "balls", name: "10 palloni", rule: "Dieci tiri: quanti ne segni?", pose: "hold", color: "#ff9f4d", badge: "× 10" },
    { mode: "minutes", name: "2 minuti", rule: "Più canestri che puoi, batti il tuo record", pose: "run", color: "#ffd23f", badge: "2:00" }
  ],
  stages: [
    { side: 0, lift: 0, pace: 0.55, name: "Canestro fermo", hint: "Metti la palla sotto il canestro, tieni premuto e rilascia!" },
    { side: 0, lift: 1, pace: 0.55, name: "Su e giù", hint: "Canestro più alto, un po' più di forza" },
    { side: 1, lift: 0, pace: 0.55, name: "Destra e sinistra", hint: "Metti la palla un po' avanti: il canestro arriva" },
    { side: 1, lift: 0, pace: 0.75, name: "Più svelto", hint: "Corre di più: metti la palla più avanti" },
    { side: 1, lift: 1, pace: 0.75, name: "Va dappertutto", hint: "Guarda dove va e se è alto o basso" },
    { side: 1, lift: 1, pace: 1, name: "Canestro scatenato", hint: "Occhio, non sta fermo un attimo!" }
  ],
  difficulties: [
    { id: "easy", name: "Facile", steps: [0, 0, 1, 1, 2] },
    { id: "medium", name: "Medio", steps: [2, 2, 3, 3, 4] },
    { id: "hard", name: "Difficile", steps: [3, 4, 4, 5, 5] }
  ]
};

const Match = createMatchRules(Sport);
