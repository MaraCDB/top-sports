const Scoreboard = (() => {
  const KEY = "lab-sport-mockup-basket";
  const VERSION = 1;
  const FRESH = { version: VERSION, stage: 0, balls: 0, minutes: 0 };
  const BALL = `<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="9.5" fill="#ff8a1f" stroke="#23264d" stroke-width="2.5"/><path d="M-9 0H9M0-9V9M-6-7Q-1 0-6 7M6-7Q1 0 6 7" fill="none" stroke="#23264d" stroke-width="1.5"/></svg>`;
  const MISS = `<svg viewBox="-11 -11 22 22" aria-hidden="true"><path d="M-5-5L5 5M5-5L-5 5" stroke="#23264d" stroke-width="4" stroke-linecap="round"/></svg>`;
  const EMPTY = `<svg viewBox="-11 -11 22 22" aria-hidden="true"><circle r="9" fill="none" stroke="#23264d80" stroke-width="2.5" stroke-dasharray="4 3"/></svg>`;
  const counter = document.getElementById("counter");
  const ending = document.getElementById("ending");
  const picture = document.getElementById("picture");
  const again = document.getElementById("again");
  let shown = "";

  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      return saved?.version === VERSION ? { ...FRESH, ...saved } : { ...FRESH };
    } catch {
      return { ...FRESH };
    }
  }

  function save(changes) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...read(), ...changes }));
    } catch {
      return;
    }
  }

  const baskets = (made) => `${made} ${made === 1 ? "canestro" : "canestri"}`;
  const clock = (seconds) => { const left = Math.ceil(seconds); return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; };
  const slots = (marks, total) => Array.from({ length: total }, (_, index) => (index < marks.length ? (marks[index] ? BALL : MISS) : EMPTY)).join("");

  const COUNTERS = {
    stages: ({ stage, made }) => ({ label: `Tappa ${stage + 1}, ${baskets(made)} su ${Match.GOAL}`, html: `<b>Tappa ${stage + 1}</b><span class="slots">${slots(Array(made).fill(true), Match.GOAL)}</span>` }),
    balls: ({ shots, made }) => ({ label: `${baskets(made)}, palloni rimasti ${Match.BALLS - shots.length}`, html: `<span class="slots">${slots(shots, Match.BALLS)}</span>` }),
    minutes: ({ seconds, made }) => ({ label: `${baskets(made)}, tempo ${clock(seconds)}`, html: `<b class="time">${clock(seconds)}</b><span class="slots">${BALL}</span><b>${made}</b>` })
  };

  /** Shows the counter at the top, touching the page only when it changes. */
  function show(match) {
    const { label, html } = COUNTERS[match.mode](match);
    if (label === shown) return;
    shown = label;
    counter.innerHTML = html;
    counter.setAttribute("aria-label", label);
  }

  function describeStage(match) {
    if (Match.isLastStage(match)) return { pose: "spin", title: "Tutte le tappe fatte!", detail: "Hai domato anche il canestro scatenato", button: "Ricomincia" };
    return { pose: "win", title: `Tappa ${match.stage + 1} superata!`, detail: `Adesso: ${Match.STAGES[match.stage + 1].name}`, button: "Avanti" };
  }

  function describeChallenge({ mode, made }) {
    const best = read()[mode];
    const isRecord = made > best;
    if (isRecord) save({ [mode]: made });
    const title = mode === "balls" ? `${made} su ${Match.BALLS}` : baskets(made);
    if (isRecord) return { pose: "win", title, detail: best ? `Nuovo record! Prima era ${best}` : "Ecco il tuo primo record!", button: "Ancora" };
    if (made === 0) return { pose: "shock", title, detail: "Che palla dispettosa! Ci riprovi?", button: "Ancora" };
    return { pose: "spin", title, detail: made === best ? `Come il tuo record: ${best}` : `Il tuo record è ${best}`, button: "Ancora" };
  }

  /** Opens the closing panel and calls onAgain when the player goes on. */
  function finish(match, onAgain) {
    const { pose, title, detail, button } = match.mode === "stages" ? describeStage(match) : describeChallenge(match);
    picture.src = Player.url(pose);
    document.getElementById("title").textContent = title;
    document.getElementById("detail").textContent = detail;
    again.textContent = button;
    again.onclick = () => { ending.hidden = true; onAgain(); };
    ending.hidden = false;
    ending.focus({ preventScroll: true });
  }

  return { finish, read, save, show };
})();
