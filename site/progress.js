import { stickersOf } from './data.js';
import { isBetter } from './rules.js';
import { SPORT_FIELDS, STAGE_COUNT, earnedStickers } from './save.js';

const HIT_TOTALS = { cone: 'wrecked', hurdle: 'wrecked', tyres: 'wrecked', puddle: 'splashes', banana: 'slips', animal: 'bumped' };

function addAnimal(sportId, { animals }, animal) {
  if (SPORT_FIELDS[sportId].animals.includes(animal) && !animals.includes(animal)) animals.push(animal);
}

function breakStreak(totals, outcome) {
  totals[outcome] += 1;
  totals.streak = 0;
}

const COUNTERS = {
  basket: {
    score({ totals }, { made }) {
      totals.made += 1;
      totals.bestMatch = Math.max(totals.bestMatch, made);
    },
    miss({ totals }) {
      totals.missed += 1;
    },
    help(sport, { helper }) {
      sport.totals.returned += 1;
      addAnimal('basket', sport, helper);
    },
  },
  football: {
    goal({ totals }, { made }) {
      totals.made += 1;
      totals.streak += 1;
      totals.bestStreak = Math.max(totals.bestStreak, totals.streak);
      totals.bestMatch = Math.max(totals.bestMatch, made);
    },
    saved: ({ totals }) => breakStreak(totals, 'saved'),
    offTarget: ({ totals }) => breakStreak(totals, 'off'),
  },
  hurdles: {
    clear({ totals }) {
      totals.cleared += 1;
    },
    hit({ totals }, { kind }) {
      const total = HIT_TOTALS[kind];
      if (total) totals[total] += 1;
    },
    meet: (sport, { animal }) => addAnimal('hurdles', sport, animal),
  },
  frisbee: {
    catch({ totals }, { metres }) {
      totals.metres += metres;
      totals.catches += 1;
    },
    star({ totals }) {
      totals.stars += 1;
    },
    tree({ totals }) {
      totals.trees += 1;
    },
    kite({ totals }) {
      totals.kites += 1;
    },
  },
};

function keepRecord(sportId, { records }, { mode, difficulty, score }) {
  const key = `${mode}-${difficulty}`;
  const previousRecord = records[key];
  if (SPORT_FIELDS[sportId].recordKeys.includes(key) && isBetter(mode, score, previousRecord)) records[key] = score;
  return previousRecord;
}

/** Counts what happened in a match and says which stickers, treat and old record come out of it. */
export function applyEvent(state, sportId, event) {
  const next = structuredClone(state);
  const sport = next.sports[sportId];
  let previousRecord;
  if (event.type === 'end') previousRecord = keepRecord(sportId, sport, event);
  else if (event.type === 'stageWon') sport.stage = (event.stage + 1) % STAGE_COUNT;
  else COUNTERS[sportId][event.type]?.(sport, event);

  const stickers = earnedStickers(sportId, sport);
  sport.stickers.push(...stickers);
  const treat = stickers.length > 0 && sport.stickers.length === stickersOf(sportId).length;
  return { state: next, stickers, treat, previousRecord };
}
