export const STEP = 1 / 240;
export const MIN_PRESS = 0.12;
export const CHARGE_SECONDS = 1.25;
export const SECONDS = 120;
export const GOAL = 5;
export const SHOTS = 10;

const MAX_BACKLOG = 0.1;

/** Force of a press held for some seconds: rises from 0 to 1 and falls back, forever. */
export function chargeForce(seconds) {
  const lap = (seconds / CHARGE_SECONDS) % 2;
  return lap > 1 ? 2 - lap : lap;
}

/** Turns the time passed since the last frame into whole fixed steps, keeping the rest. */
export function takeSteps(owed, elapsed) {
  const total = owed + Math.min(elapsed, MAX_BACKLOG);
  const steps = Math.floor(total / STEP);
  return { steps, owed: total - steps * STEP };
}

/** Builds the rules of the three ways to play, for a sport with its own stages and difficulties. */
export function createMatchRules({ stages, difficulties }) {
  const progress = ({ mode, shots, seconds }) => (mode === 'balls' ? shots.length / SHOTS : 1 - seconds / SECONDS);

  return {
    count(match, isMade) {
      match.shots.push(isMade);
      if (isMade) match.made += 1;
    },
    create: (mode, { stage = 0, difficulty = difficulties[0] } = {}) => ({ mode, stage, difficulty, made: 0, shots: [], seconds: SECONDS, isRunning: false }),
    isLastStage: ({ stage }) => stage === stages.length - 1,
    isOver: ({ mode, made, shots, seconds }) => ({ stages: made >= GOAL, balls: shots.length >= SHOTS, minutes: seconds === 0 })[mode],
    motion(match) {
      if (match.mode === 'stages') return stages[match.stage];
      const { steps } = match.difficulty;
      return stages[steps[Math.min(steps.length - 1, Math.floor(progress(match) * steps.length))]];
    },
    tick(match, dt) {
      if (match.mode === 'minutes' && match.isRunning) match.seconds = Math.max(0, match.seconds - dt);
    },
  };
}

/** Whether a score beats the record; in a race the lower time wins. A missing record is beaten by any time, and by any score above zero. */
export function isBetter(mode, score, best) {
  if (mode === 'race') return best === undefined || score < best;
  return score > (best ?? 0);
}

const describeStage = ({ result, stage, texts }) =>
  result.isLastStage
    ? { pose: 'spin', title: 'Tutti i livelli fatti!', detail: texts.allStagesDone, button: 'Ricomincia', isRecord: false }
    : { pose: 'win', title: `Livello ${stage + 1} superato!`, detail: `Adesso: ${result.nextName}`, button: 'Avanti', isRecord: false };

function describeChallenge({ result, best, texts, mode, difficultyName }) {
  const { score, title, remark } = result;
  const shownBest = best === undefined ? '' : (texts.showScore?.(mode, best) ?? String(best));
  const lead = remark ? `${difficultyName}, ${remark}` : difficultyName;
  const ending = (pose, phrase, isRecord = false) => ({ pose, title, detail: `${lead}. ${phrase}`, button: 'Ancora', isRecord });
  if (isBetter(mode, score, best)) return ending('win', best === undefined ? 'Ecco il tuo primo record!' : `Nuovo record! Prima era ${shownBest}`, true);
  if (score === 0) return ending('shock', texts.noneMade);
  return ending('spin', score === best ? `Come il tuo record: ${shownBest}` : `Il tuo record è ${shownBest}`);
}

/** Words and pose of the closing panel; `best` is the record held before this match. */
export function describeEnding(match) {
  return match.result.isStage ? describeStage(match) : describeChallenge(match);
}
