const Scoreboard = (() => {
  const VERSION = 1;
  const FRESH = { version: VERSION, stage: 0 };
  const MISS = `<svg viewBox="-11 -11 22 22" aria-hidden="true"><path d="M-5-5L5 5M5-5L-5 5" stroke="#23264d" stroke-width="4" stroke-linecap="round"/></svg>`;
  const EMPTY = `<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="9" fill="none" stroke="#23264d80" stroke-width="2.5" stroke-dasharray="4 3"/></svg>`;
  const counter = document.getElementById("counter");
  const ending = document.getElementById("ending");
  const picture = document.getElementById("picture");
  const choices = document.getElementById("choices");
  let shown = "";

  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(Sport.key));
      return saved?.version === VERSION ? { ...FRESH, ...saved } : { ...FRESH };
    } catch {
      return { ...FRESH };
    }
  }

  function save(changes) {
    try {
      localStorage.setItem(Sport.key, JSON.stringify({ ...read(), ...changes }));
    } catch {
      return;
    }
  }

  const clock = (seconds) => { const left = Math.ceil(seconds); return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; };
  const slots = (marks, total) => Array.from({ length: total }, (_, index) => (index < marks.length ? (marks[index] ? Sport.mark : MISS) : EMPTY)).join("");

  const COUNTERS = {
    stages: ({ stage, made }) => ({ label: `Livello ${stage + 1}, ${Sport.count(made)} su ${Match.GOAL}`, html: `<b>Livello ${stage + 1}</b><span class="slots">${slots(Array(made).fill(true), Match.GOAL)}</span>` }),
    balls: ({ shots, made }) => ({ label: `${Sport.count(made)}, ${Sport.left} ${Match.BALLS - shots.length}`, html: `<span class="slots">${slots(shots, Match.BALLS)}</span>` }),
    minutes: ({ seconds, made }) => ({ label: `${Sport.count(made)}, tempo ${clock(seconds)}`, html: `<b class="time">${clock(seconds)}</b><span class="slots">${Sport.mark}</span><b>${made}</b>` }),
    ...Sport.counters
  };
  const isBetter = Sport.isBetter ?? ((mode, score, best) => score > best);
  const showScore = Sport.showScore ?? ((mode, score) => String(score));
  const titleOf = Sport.titleOf ?? (({ mode, made }) => (mode === "balls" ? `${made} su ${Match.BALLS}` : Sport.count(made)));
  const remarkOn = (match) => (Sport.remark ? `, ${Sport.remark(match)}` : "");

  /** Shows the counter at the top, touching the page only when it changes. */
  function show(match) {
    const { label, html } = COUNTERS[match.mode](match);
    if (label === shown) return;
    shown = label;
    counter.innerHTML = html;
    counter.setAttribute("aria-label", label);
  }

  function describeStage(match) {
    if (Match.isLastStage(match)) return { pose: "spin", title: "Tutti i livelli fatti!", detail: Sport.allStagesDone, button: "Ricomincia" };
    return { pose: "win", title: `Livello ${match.stage + 1} superato!`, detail: `Adesso: ${Match.STAGES[match.stage + 1].name}`, button: "Avanti" };
  }

  const recordKey = (mode, difficulty) => `${mode}-${difficulty.id}`;
  const bestOf = (mode, difficulty) => read()[recordKey(mode, difficulty)] ?? 0;

  function describeChallenge(match) {
    const { mode, made, difficulty } = match;
    const best = bestOf(mode, difficulty);
    const isRecord = isBetter(mode, made, best);
    if (isRecord) save({ [recordKey(mode, difficulty)]: made });
    const title = titleOf(match);
    const shownBest = showScore(mode, best);
    if (isRecord) return { pose: "win", title, detail: best ? `Nuovo record! Prima era ${shownBest}` : "Ecco il tuo primo record!", button: "Ancora" };
    if (made === 0) return { pose: "shock", title, detail: Sport.noneMade, button: "Ancora" };
    return { pose: "spin", title, detail: made === best ? `Come il tuo record: ${shownBest}` : `Il tuo record è ${shownBest}`, button: "Ancora" };
  }

  function open({ pose, title, detail, actions }) {
    picture.src = Sport.picture(pose);
    document.getElementById("title").textContent = title;
    document.getElementById("detail").textContent = detail;
    choices.replaceChildren(...actions.map(({ label, note = "", run }) => {
      const button = document.createElement("button");
      button.append(label);
      if (note) button.append(Object.assign(document.createElement("small"), { textContent: note }));
      button.addEventListener("click", () => { ending.hidden = true; run(); });
      return button;
    }));
    ending.hidden = false;
    ending.focus({ preventScroll: true });
  }

  const leave = () => { location.href = Sport.modesPage; };

  /** Asks how hard the match should be, showing the record of each choice. */
  function askDifficulty(mode, onChoice) {
    const actions = Match.DIFFICULTIES.map((difficulty) => {
      const best = bestOf(mode, difficulty);
      return { label: difficulty.name, note: best ? `Record ${showScore(mode, best)}` : "", run: () => onChoice(difficulty) };
    });
    open({ pose: "hold", title: "Quanto difficile?", detail: Sport.difficultyHint, actions });
  }

  /** Asks whether to go on from the level reached or start again from the first. */
  function askResume(stage, onChoice) {
    const actions = [
      { label: "Riprendi", note: `Livello ${stage + 1}`, run: () => onChoice(stage) },
      { label: "Ricomincia", note: "Dal livello 1", run: () => onChoice(0) }
    ];
    open({ pose: "hold", title: "Si riparte!", detail: `L'ultima volta: livello ${stage + 1}, ${Match.STAGES[stage].name.toLowerCase()}`, actions });
  }

  /** Opens the closing panel with what the player can do next. */
  function finish(match, { onAgain, onDifficulty }) {
    const isStages = match.mode === "stages";
    const { pose, title, detail, button } = isStages ? describeStage(match) : describeChallenge(match);
    const actions = [{ label: button, run: onAgain }, { label: "Cambia modo", run: leave }];
    if (!isStages) actions.splice(1, 0, { label: "Cambia difficoltà", run: onDifficulty });
    open({ pose, title, detail: isStages ? detail : `${match.difficulty.name}${remarkOn(match)}. ${detail}`, actions });
  }

  return { askDifficulty, askResume, finish, read, save, show };
})();
