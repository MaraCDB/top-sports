import { SPORTS, stickersOf } from './data.js';
import { isBetter } from './rules.js';

export const SAVE_KEY = 'top-sports-v1';
export const STAGE_COUNT = 6;

const VERSION = 1;
const DIFFICULTIES = ['easy', 'medium', 'hard'];
const FIVE_ANIMALS = ['dog', 'cat', 'rabbit', 'hamster', 'turtle'];

const describeFields = (modes, totals, animals = []) => ({
  recordKeys: modes.flatMap((mode) => DIFFICULTIES.map((difficulty) => `${mode}-${difficulty}`)),
  totals,
  animals,
});

export const SPORT_FIELDS = {
  basket: describeFields(['balls', 'minutes'], ['made', 'missed', 'returned', 'bestMatch'], [...FIVE_ANIMALS, 'parrot']),
  football: describeFields(['balls', 'minutes'], ['made', 'off', 'saved', 'streak', 'bestStreak', 'bestMatch']),
  hurdles: describeFields(['race', 'minutes'], ['cleared', 'wrecked', 'bumped', 'splashes', 'slips'], FIVE_ANIMALS),
  frisbee: describeFields(['long', 'minutes'], ['metres', 'stars', 'trees', 'kites', 'catches']),
};

const bySport = (build) => Object.fromEntries(SPORTS.map(({ id }) => [id, build(id)]));
const asObject = (value) => (value && typeof value === 'object' ? value : {});
const isAmount = (value) => Number.isFinite(value) && value >= 0;
const keepKnown = (list, allowed) => (Array.isArray(list) ? allowed.filter((item) => list.includes(item)) : []);
const union = (first, second) => [...new Set([...first, ...second])];

/** What a sport has reached so far in the measure of a sticker. */
export const measureOf = ({ totals, animals }, measure) => (measure === 'animals' ? animals.length : totals[measure]);

/** Ids of the stickers whose goal is reached and that are not in the album yet. */
export function earnedStickers(sportId, sport) {
  return stickersOf(sportId)
    .filter(({ id, goal, measure }) => !sport.stickers.includes(id) && measureOf(sport, measure) >= goal)
    .map(({ id }) => id);
}

const withEarnedStickers = (sportId, sport) => ({ ...sport, stickers: [...sport.stickers, ...earnedStickers(sportId, sport)] });

function repairSport(sportId, raw) {
  const fields = SPORT_FIELDS[sportId];
  const saved = asObject(raw);
  const records = asObject(saved.records);
  const totals = asObject(saved.totals);
  return withEarnedStickers(sportId, {
    stage: Number.isInteger(saved.stage) && saved.stage >= 0 && saved.stage < STAGE_COUNT ? saved.stage : 0,
    records: Object.fromEntries(fields.recordKeys.filter((key) => isAmount(records[key]) && records[key] > 0).map((key) => [key, records[key]])),
    totals: Object.fromEntries(fields.totals.map((name) => [name, isAmount(totals[name]) ? totals[name] : 0])),
    animals: keepKnown(saved.animals, fields.animals),
    stickers: keepKnown(saved.stickers, stickersOf(sportId).map(({ id }) => id)),
    isTreatOn: saved.isTreatOn !== false,
  });
}

/** The save of somebody who has never played. */
export function createSave() {
  return { version: VERSION, isSoundOn: true, sports: bySport((sportId) => repairSport(sportId)) };
}

/** Turns the stored text into a valid save: whatever is damaged goes back to its initial value. */
export function repairSave(raw) {
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    return createSave();
  }
  if (saved?.version !== VERSION) return createSave();
  const sports = asObject(saved.sports);
  return { version: VERSION, isSoundOn: saved.isSoundOn !== false, sports: bySport((sportId) => repairSport(sportId, sports[sportId])) };
}

function mergeRecords(stored, current) {
  const records = { ...current };
  Object.entries(stored).forEach(([key, record]) => {
    const [mode] = key.split('-');
    if (isBetter(mode, record, records[key])) records[key] = record;
  });
  return records;
}

const mergeSport = (sportId, stored, current) =>
  withEarnedStickers(sportId, {
    ...current,
    records: mergeRecords(stored.records, current.records),
    totals: Object.fromEntries(Object.entries(current.totals).map(([name, total]) => [name, name === 'streak' ? total : Math.max(total, stored.totals[name])])),
    animals: union(stored.animals, current.animals),
    stickers: union(stored.stickers, current.stickers),
  });

/** Joins what another tab stored with the current save, without losing anything won. */
export function mergeSaves(stored, current) {
  return { ...current, sports: bySport((sportId) => mergeSport(sportId, stored.sports[sportId], current.sports[sportId])) };
}

/** Whether a sport shows its treat: full album page and treat switched on. */
export function hasTreat(state, sportId) {
  const { stickers, isTreatOn } = state.sports[sportId];
  return isTreatOn && stickersOf(sportId).every(({ id }) => stickers.includes(id));
}

/** Switches the treat of a sport on or off, from the next match started. */
export function switchTreat(state, sportId) {
  const sport = state.sports[sportId];
  return { ...state, sports: { ...state.sports, [sportId]: { ...sport, isTreatOn: !sport.isTreatOn } } };
}
