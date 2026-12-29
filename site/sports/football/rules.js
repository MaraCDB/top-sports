import { SPORTS } from '../../data.js';
import { createMatchRules } from '../../rules.js';

const STAGES = [
  { range: 0, trick: 0, pace: 0.8, reflex: 0, leap: 0, name: 'Portiere assonnato', hint: 'Sposta la palla, tieni premuto e rilascia: tira dritto!' },
  { range: 0.5, trick: 0, pace: 0.8, reflex: 0, leap: 0, name: 'Due passi', hint: "Si muove un po': tira dove non c'è" },
  { range: 1, trick: 0, pace: 0.8, reflex: 0.5, leap: 0, name: 'Da palo a palo', hint: "Aspetta che vada da una parte, poi tira dall'altra" },
  { range: 1, trick: 0, pace: 1.25, reflex: 0.9, leap: 0.25, name: 'Più svelto', hint: 'Corre di più: scegli bene il momento' },
  { range: 1, trick: 1, pace: 1.25, reflex: 1.2, leap: 0.45, name: 'Fa le finte', hint: 'Occhio, ogni tanto torna indietro!' },
  { range: 1, trick: 1, pace: 1.7, reflex: 1.4, leap: 0.5, name: 'Portiere scatenato', hint: 'Non sta fermo un attimo: prova un tiro alto!' },
];

const DIFFICULTIES = [
  { id: 'easy', name: 'Facile', steps: [0, 1, 1, 2, 2] },
  { id: 'medium', name: 'Medio', steps: [2, 2, 3, 3, 4] },
  { id: 'hard', name: 'Difficile', steps: [3, 4, 4, 5, 5] },
];

const { icon } = SPORTS.find(({ id }) => id === 'football');
const BALL_PICTURE = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -14 128 128" width="600" height="600" stroke="#23264d" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${icon}</svg>`)}`;
const KEEPER_READY = 'art/keeper-ready.svg';
const KEEPER_SAVE = 'art/keeper-save.svg';
const PICTURES = { ready: KEEPER_READY, hold: KEEPER_READY, shock: KEEPER_SAVE, run: KEEPER_SAVE, win: BALL_PICTURE, spin: BALL_PICTURE };

export const footballTexts = {
  modes: [
    { mode: 'stages', name: 'A livelli', rule: 'Ogni 5 gol aumenta la difficoltà', pose: 'ready', color: '#7eda57', badge: '1 · 2 · 3' },
    { mode: 'balls', name: '10 tiri', rule: 'Dieci tiri: quanti gol fai?', pose: 'spin', color: '#6cc6ff', badge: '× 10' },
    { mode: 'minutes', name: '2 minuti', rule: 'Più gol che puoi, batti il tuo record', pose: 'run', color: '#ffd23f', badge: '2:00' },
  ],
  difficulties: DIFFICULTIES,
  difficultyHint: 'Più è difficile, più il portiere è sveglio',
  stages: STAGES,
  allStagesDone: 'Hai fatto gol anche al portiere scatenato',
  noneMade: 'Che portiere! Ci riprovi?',
  fieldLabel: 'Porta: tieni premuto e rilascia per tirare',
  picture: (pose) => PICTURES[pose],
};

export const footballRules = createMatchRules({ stages: STAGES, difficulties: DIFFICULTIES });
