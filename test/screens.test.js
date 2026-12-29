import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeEnding } from '../site/rules.js';
import { difficultyPanel, endingPanel, openEnding, openingChoice, pausePanel, resumePanel } from '../site/screens/panel.js';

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

test('back from the difficulties after a match returns to its ending, and back from there leaves', () => {
  const shown = [];
  const done = [];
  const ending = describeEnding({ result: { score: 4, title: '4 su 10' }, best: 9, texts, mode: 'balls', difficultyName: 'Medio' });
  openEnding({
    ask: (panel, back) => shown.push({ panel, back }),
    ending,
    mode: 'balls',
    texts,
    records: { 'balls-medium': 9 },
    onAgain: () => done.push('again'),
    onChoose: (id) => done.push(id),
    onLeave: () => done.push('leave'),
  });
  shown[0].panel.actions[1].run();
  assert.equal(shown[1].panel.title, 'Quanto difficile?');
  shown[1].back();
  assert.equal(shown[2].panel.title, '4 su 10');
  assert.deepEqual(labels(shown[2].panel), labels(shown[0].panel));
  assert.deepEqual(done, []);
  shown[1].panel.actions[0].run();
  shown[2].back();
  assert.deepEqual(done, ['easy', 'leave']);
});
