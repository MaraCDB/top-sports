import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARGE_SECONDS, GOAL, MIN_PRESS, SECONDS, SHOTS, STEP, chargeForce, createMatchRules, describeEnding, isBetter, takeSteps } from '../site/rules.js';

const stages = [{ name: 'Fermo' }, { name: 'Su e giù' }, { name: 'Scatenato' }];
const difficulties = [{ id: 'easy', steps: [0, 1, 2] }, { id: 'hard', steps: [2, 2] }];
const rules = createMatchRules({ stages, difficulties });
const countShots = (match, total, isMade) => Array.from({ length: total }).forEach(() => rules.count(match, isMade));

test('shared numbers', () => {
  assert.deepEqual([STEP, MIN_PRESS, CHARGE_SECONDS, SECONDS, GOAL, SHOTS], [1 / 240, 0.12, 1.25, 120, 5, 10]);
});

test('the charge rises, falls and starts over', () => {
  assert.equal(chargeForce(0), 0);
  assert.equal(chargeForce(0.625), 0.5);
  assert.equal(chargeForce(1.25), 1);
  assert.equal(chargeForce(1.875), 0.5);
  assert.equal(chargeForce(2.5), 0);
  assert.equal(chargeForce(3.125), 0.5);
});

test('a long frame is cut to a tenth of a second of steps', () => {
  assert.equal(takeSteps(0, 3).steps, 24);
  assert.ok(takeSteps(0, 3).owed < STEP);
});

test('what is left of a step is owed to the next frame', () => {
  const first = takeSteps(0, STEP * 1.5);
  assert.equal(first.steps, 1);
  assert.ok(Math.abs(first.owed - STEP / 2) < 1e-12);
  assert.equal(takeSteps(first.owed, STEP * 0.6).steps, 1);
});

test('a new match starts empty on the first difficulty', () => {
  assert.deepEqual(rules.create('balls'), { mode: 'balls', stage: 0, difficulty: difficulties[0], made: 0, shots: [], seconds: 120, isRunning: false });
});

test('count keeps every shot and only the made ones score', () => {
  const match = rules.create('balls');
  rules.count(match, true);
  rules.count(match, false);
  assert.deepEqual(match.shots, [true, false]);
  assert.equal(match.made, 1);
});

test('a level is over at five made shots, not at five tries', () => {
  const match = rules.create('stages');
  countShots(match, 6, false);
  countShots(match, 4, true);
  assert.equal(rules.isOver(match), false);
  rules.count(match, true);
  assert.equal(rules.isOver(match), true);
});

test('ten shots end the match whatever their result', () => {
  const match = rules.create('balls');
  countShots(match, 9, false);
  assert.equal(rules.isOver(match), false);
  rules.count(match, false);
  assert.equal(rules.isOver(match), true);
});

test('the two-minute clock waits for isRunning and stops at zero', () => {
  const match = rules.create('minutes');
  rules.tick(match, 10);
  assert.equal(match.seconds, 120);
  match.isRunning = true;
  rules.tick(match, 119);
  assert.equal(rules.isOver(match), false);
  rules.tick(match, 5);
  assert.equal(match.seconds, 0);
  assert.equal(rules.isOver(match), true);
});

test('the clock runs only in the two-minute mode', () => {
  const match = rules.create('balls');
  match.isRunning = true;
  rules.tick(match, 10);
  assert.equal(match.seconds, 120);
});

test('the last level is the last one of the sport', () => {
  assert.equal(rules.isLastStage(rules.create('stages', { stage: 1 })), false);
  assert.equal(rules.isLastStage(rules.create('stages', { stage: 2 })), true);
});

test('in levels the motion is the one of the level', () => {
  assert.equal(rules.motion(rules.create('stages', { stage: 1 })), stages[1]);
});

test('the motion steps up as the ten shots are taken', () => {
  const match = rules.create('balls');
  assert.equal(rules.motion(match), stages[0]);
  countShots(match, 4, false);
  assert.equal(rules.motion(match), stages[1]);
  countShots(match, 6, false);
  assert.equal(rules.motion(match), stages[2]);
});

test('the motion steps up as the two minutes pass', () => {
  const match = rules.create('minutes');
  match.isRunning = true;
  assert.equal(rules.motion(match), stages[0]);
  rules.tick(match, 41);
  assert.equal(rules.motion(match), stages[1]);
  rules.tick(match, 100);
  assert.equal(rules.motion(match), stages[2]);
});

test('records: the higher number wins, in a race the lower time', () => {
  assert.equal(isBetter('race', 30.1, 31.5), true);
  assert.equal(isBetter('race', 32, 31.5), false);
  assert.equal(isBetter('race', 30.1, undefined), true);
  assert.equal(isBetter('balls', 8, 7), true);
  assert.equal(isBetter('balls', 7, 7), false);
  assert.equal(isBetter('balls', 1, undefined), true);
  assert.equal(isBetter('balls', 0, undefined), false);
});

const texts = { noneMade: 'Ci riprovi?', allStagesDone: 'Hai finito tutto' };
const end = (score, best, extra = {}) => describeEnding({ result: { isStage: false, score, title: `${score} su 10`, ...extra }, best, texts, mode: 'balls', difficultyName: 'Facile' });

test('ending with a beaten record', () => {
  assert.deepEqual(end(8, 6), { pose: 'win', title: '8 su 10', detail: 'Facile. Nuovo record! Prima era 6', button: 'Ancora', isRecord: true });
});

test('ending with the first record', () => {
  assert.deepEqual(end(3, undefined), { pose: 'win', title: '3 su 10', detail: 'Facile. Ecco il tuo primo record!', button: 'Ancora', isRecord: true });
});

test('the first record never asks the sport to write a missing one', () => {
  const showScore = (mode, score) => score.toFixed(1);
  const ending = describeEnding({ result: { isStage: false, score: 30.1, title: '30,1 secondi' }, texts: { ...texts, showScore }, mode: 'race', difficultyName: 'Medio' });
  assert.equal(ending.detail, 'Medio. Ecco il tuo primo record!');
});

test('ending with nothing made', () => {
  const expected = { pose: 'shock', title: '0 su 10', detail: 'Facile. Ci riprovi?', button: 'Ancora', isRecord: false };
  assert.deepEqual(end(0, undefined), expected);
  assert.deepEqual(end(0, 6), expected);
});

test('ending below or level with the record', () => {
  assert.deepEqual(end(4, 6), { pose: 'spin', title: '4 su 10', detail: 'Facile. Il tuo record è 6', button: 'Ancora', isRecord: false });
  assert.equal(end(6, 6).detail, 'Facile. Come il tuo record: 6');
});

test('a remark follows the difficulty and the sport writes its own scores', () => {
  const ending = describeEnding({
    result: { isStage: false, score: 30.1, title: '30,1 secondi', remark: 'nessun inciampo' },
    best: 31.5,
    texts: { ...texts, showScore: (mode, score) => `${mode} ${score}` },
    mode: 'race',
    difficultyName: 'Medio',
  });
  assert.equal(ending.detail, 'Medio, nessun inciampo. Nuovo record! Prima era race 31.5');
});

test('ending of a level and of the last one', () => {
  const level = (isLastStage) => describeEnding({ result: { isStage: true, isLastStage, nextName: 'Su e giù' }, texts, mode: 'stages', stage: 1 });
  assert.deepEqual(level(false), { pose: 'win', title: 'Livello 2 superato!', detail: 'Adesso: Su e giù', button: 'Avanti', isRecord: false });
  assert.deepEqual(level(true), { pose: 'spin', title: 'Tutti i livelli fatti!', detail: 'Hai finito tutto', button: 'Ricomincia', isRecord: false });
});
