import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeEnding } from '../site/rules.js';
import { difficultyPanel, endingPanel, openingChoice, pausePanel, resumePanel } from '../site/screens/panel.js';

const texts = {
  allStagesDone: 'Hai domato anche il canestro scatenato',
  noneMade: 'Che palla dispettosa! Ci riprovi?',
  difficultyHint: 'Più è difficile, più il canestro si muove',
  difficulties: [
    { id: 'easy', name: 'Facile' },
    { id: 'medium', name: 'Medio' },
    { id: 'hard', name: 'Difficile' },
  ],
  stages: [{ name: 'Canestro fermo' }, { name: 'Su e giù' }, { name: 'Destra e sinistra' }],
};

const labels = ({ actions }) => actions.map(({ label }) => label);

function panelAfter({ mode, stage, result }) {
  const ending = describeEnding({ result, best: undefined, texts, mode, stage, difficultyName: 'Medio' });
  return endingPanel({ ending, mode });
}

test('a won level offers the next one or another mode', () => {
  const result = { isStage: true, isLastStage: false, nextName: 'Su e giù' };
  assert.deepEqual(labels(panelAfter({ mode: 'stages', stage: 0, result })), ['Avanti', 'Cambia modo']);
});

test('the last level offers to start over or another mode', () => {
  const result = { isStage: true, isLastStage: true };
  assert.deepEqual(labels(panelAfter({ mode: 'stages', stage: 5, result })), ['Ricomincia', 'Cambia modo']);
});

test('a challenge offers another go, another difficulty or another mode', () => {
  const result = { isStage: false, score: 4, title: '4 canestri' };
  assert.deepEqual(labels(panelAfter({ mode: 'balls', result })), ['Ancora', 'Cambia difficoltà', 'Cambia modo']);
});

test('going on from a level is offered only when a level past the first is saved', () => {
  assert.equal(openingChoice({ mode: 'stages', stage: 0 }), 'start');
  assert.equal(openingChoice({ mode: 'stages', stage: 2 }), 'resume');
  assert.equal(openingChoice({ mode: 'balls', stage: 2 }), 'difficulty');
});

test('resuming restarts from the saved level or from the first', () => {
  const chosen = [];
  const panel = resumePanel({ texts, stage: 2, onChoose: (stage) => chosen.push(stage) });
  assert.deepEqual(labels(panel), ['Riprendi', 'Ricomincia']);
  assert.equal(panel.detail, "L'ultima volta: livello 3, destra e sinistra");
  panel.actions.forEach(({ run }) => run());
  assert.deepEqual(chosen, [2, 0]);
});

test('each difficulty shows its own record and picks itself', () => {
  const chosen = [];
  const panel = difficultyPanel({ texts, records: { 'balls-medium': 7 }, mode: 'balls', onChoose: (id) => chosen.push(id) });
  assert.deepEqual(panel.actions.map(({ note }) => note), [undefined, 'Record 7', undefined]);
  panel.actions.forEach(({ run }) => run());
  assert.deepEqual(chosen, ['easy', 'medium', 'hard']);
});

test('the pause offers to go on or to leave', () => {
  assert.deepEqual(labels(pausePanel({})), ['Continua', 'Esci']);
});
