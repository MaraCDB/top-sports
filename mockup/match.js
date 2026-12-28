/** Builds the rules of the three ways to play, for a sport with its own stages and difficulties. */
const createMatchRules = ({ stages: STAGES, difficulties: DIFFICULTIES }) => {
  const GOAL = 5;
  const BALLS = 10;
  const SECONDS = 120;
  const MODES = ["stages", "balls", "minutes"];

  const create = (mode, { stage = 0, difficulty = DIFFICULTIES[0] } = {}) => ({ mode, stage, difficulty, made: 0, shots: [], seconds: SECONDS, isRunning: false });

  const progress = ({ mode, shots, seconds }) => (mode === "balls" ? shots.length / BALLS : 1 - seconds / SECONDS);

  /** The way the hoop or the keeper moves at this point of the match. */
  function motion(match) {
    const { steps } = match.difficulty;
    return STAGES[match.mode === "stages" ? match.stage : steps[Math.min(steps.length - 1, Math.floor(progress(match) * steps.length))]];
  }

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

  return { BALLS, DIFFICULTIES, GOAL, MODES, STAGES, count, create, isLastStage, isOver, motion, tick };
};
