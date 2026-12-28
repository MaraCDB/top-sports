const Match = (() => {
  const STAGES = [
    { side: 0, lift: 0, pace: 0.55, name: "Canestro fermo", hint: "Metti la palla sotto il canestro, tieni premuto e rilascia!" },
    { side: 0, lift: 1, pace: 0.55, name: "Su e giù", hint: "Canestro più alto, un po' più di forza" },
    { side: 1, lift: 0, pace: 0.55, name: "Destra e sinistra", hint: "Metti la palla un po' avanti: il canestro arriva" },
    { side: 1, lift: 0, pace: 0.75, name: "Più svelto", hint: "Corre di più: metti la palla più avanti" },
    { side: 1, lift: 1, pace: 0.75, name: "Va dappertutto", hint: "Guarda dove va e se è alto o basso" },
    { side: 1, lift: 1, pace: 1, name: "Canestro scatenato", hint: "Occhio, non sta fermo un attimo!" }
  ];
  const LIVELIER_STEPS = 5;
  const GOAL = 5;
  const BALLS = 10;
  const SECONDS = 120;
  const MODES = ["stages", "balls", "minutes"];

  const create = (mode, stage = 0) => ({ mode, stage, made: 0, shots: [], seconds: SECONDS, isRunning: false });

  const progress = ({ mode, shots, seconds }) => (mode === "balls" ? shots.length / BALLS : 1 - seconds / SECONDS);

  /** The way the hoop moves at this point of the match. */
  const motion = (match) => STAGES[match.mode === "stages" ? match.stage : Math.min(LIVELIER_STEPS - 1, Math.floor(progress(match) * LIVELIER_STEPS))];

  /** Counts a shot as soon as its result is known. */
  function count(match, isMade) {
    match.shots.push(isMade);
    if (isMade) match.made += 1;
  }

  /** Runs the two-minute clock, which starts with the first press. */
  function tick(match, dt) {
    if (match.mode === "minutes" && match.isRunning) match.seconds = Math.max(0, match.seconds - dt);
  }

  const isOver = ({ mode, made, shots, seconds }) => ({ stages: made >= GOAL, balls: shots.length >= BALLS, minutes: seconds === 0 })[mode];
  const isLastStage = ({ stage }) => stage === STAGES.length - 1;

  return { BALLS, GOAL, MODES, STAGES, count, create, isLastStage, isOver, motion, tick };
})();
