import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describeEnding } from '../site/rules.js';
import { placeHome } from '../site/screens/home.js';
import { difficultyPanel, endingPanel, openEnding, openingChoice, pausePanel, prizesPanel, resumePanel } from '../site/screens/panel.js';
import { SPORT_PARTS } from '../site/sports/index.js';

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

test('only the final panel waits for quiet', () => {
  const others = [difficultyPanel({ texts, records: {}, mode: 'balls' }), resumePanel({ texts, stage: 1 }), pausePanel({}), prizesPanel({ prizes: { stickers: ['jumps'] } })];
  assert.equal(panelAfter({ mode: 'balls', result: { score: 4, title: '4 canestri' } }).waitsForQuiet, true);
  others.forEach(({ waitsForQuiet }) => assert.equal(waitsForQuiet, undefined));
});

test('the choices that wait for quiet are hidden, and only the wait hides them', () => {
  const style = readFileSync(new URL('../site/style.css', import.meta.url), 'utf8');
  assert.match(style, /\.choices\.is-waiting \{\s*visibility: hidden;/);
  assert.match(style, /\.choices\.after-quiet \{\s*animation: none;/);
});

test('the choice taken with the arrows has its ring only while it has the focus', () => {
  const style = readFileSync(new URL('../site/style.css', import.meta.url), 'utf8');
  const rings = style.match(/\.is-chosen\S*/g);
  assert.ok(rings.length > 0);
  rings.forEach((ring) => assert.equal(ring, '.is-chosen:focus'));
});

const homeIn = (width, height) => placeHome({ width, height, barTop: 12, barBottom: 58 });

test('the home logo stays large in a tall box that crops the picture a little', () => {
  for (const [width, height] of [[360, 574], [390, 553], [375, 553]]) {
    const { logo, floorTop } = homeIn(width, height);
    const bottom = logo.top + (logo.width * 530) / 978;
    assert.ok(logo.width > 270 && logo.width <= width - 20, `${width}x${height}: ${logo.width}`);
    assert.ok(logo.top >= 66 && bottom < floorTop, `${width}x${height}: ${logo.top}-${bottom}`);
  }
});

test('the home logo keeps its place in the other boxes', () => {
  const measured = { '360x684': [90, 340], '404x824': [111, 384], '390x844': [114, 370], '320x568': [72, 300], '844x390': [12, 420], '598x374': [12, 298], '1050x656': [12, 420], '768x1024': [12, 420] };
  for (const [box, expected] of Object.entries(measured)) {
    const { logo } = homeIn(...box.split('x').map(Number));
    assert.deepEqual([Math.round(logo.top), Math.round(logo.width)], expected, box);
  }
});

test('every playable sport tells a screen reader what its field is and how to play', () => {
  const fieldLabels = Object.values(SPORT_PARTS).map(({ texts: { fieldLabel } }) => fieldLabel);
  fieldLabels.forEach((label) => assert.match(label ?? '', /^[A-Z][a-z]+: (tieni premuto|tocca) /));
  assert.equal(new Set(fieldLabels).size, fieldLabels.length);
});
