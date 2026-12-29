import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { SOUND_NAMES, createSounds, endingSound, soundFor } from '../site/sounds.js';

const ANIMALS = ['dog', 'cat', 'rabbit', 'hamster', 'turtle', 'parrot'];

const EXPECTED = [
  [{ type: 'bounce' }, 'bounce'],
  [{ type: 'score', made: 1 }, 'net'],
  [{ type: 'rim' }, 'rim'],
  [{ type: 'miss' }, null],
  ...ANIMALS.map((helper) => [{ type: 'help', helper }, helper]),
  [{ type: 'help', helper: 'balloon' }, null],
  [{ type: 'kick' }, 'kick'],
  [{ type: 'goal', made: 1 }, 'goal'],
  [{ type: 'saved' }, 'save'],
  [{ type: 'offTarget', outcome: 'post' }, 'rim'],
  [{ type: 'offTarget', outcome: 'bar' }, 'rim'],
  [{ type: 'offTarget', outcome: 'wide' }, null],
  [{ type: 'offTarget', outcome: 'high' }, null],
  [{ type: 'offTarget', outcome: 'weak' }, null],
  [{ type: 'jump' }, 'jump'],
  [{ type: 'clear' }, null],
  ...['cone', 'hurdle', 'tyres', 'rolling'].map((kind) => [{ type: 'hit', kind }, 'stumble']),
  [{ type: 'hit', kind: 'puddle' }, 'splash'],
  [{ type: 'hit', kind: 'banana' }, 'slip'],
  ...ANIMALS.map((who) => [{ type: 'hit', kind: 'animal', who }, who]),
  [{ type: 'meet', animal: 'cat' }, null],
  [{ type: 'throw' }, 'throwing'],
  [{ type: 'star' }, 'star'],
  [{ type: 'tree' }, 'bump'],
  [{ type: 'kite' }, 'bump'],
  [{ type: 'gull' }, 'gull'],
  [{ type: 'catch', metres: 30 }, 'catching'],
  [{ type: 'stageWon', stage: 0 }, null],
  [{ type: 'end', mode: 'balls', difficulty: 'easy', score: 3 }, null],
];

function fakeAudio({ state = 'running', resume } = {}) {
  const audio = { created: 0, started: 0, resumed: 0, suspended: 0 };
  const parameter = () => ({
    value: 0,
    setValueAtTime(value) { assert.ok(value > 0); },
    exponentialRampToValueAtTime(value) { assert.ok(value > 0); },
  });
  const node = (extra) => ({
    connect: (to) => to,
    start() { audio.started += 1; },
    stop() {},
    ...extra,
  });
  audio.AudioContext = class {
    constructor() {
      audio.created += 1;
      this.state = state;
      this.currentTime = 0;
      this.sampleRate = 1000;
      this.destination = {};
    }
    createGain() { return node({ gain: parameter() }); }
    createOscillator() { return node({ frequency: parameter(), detune: parameter() }); }
    createBiquadFilter() { return node({ frequency: parameter(), Q: parameter() }); }
    createBufferSource() { return node(); }
    createBuffer(channels, length) {
      const samples = new Float32Array(length);
      return { getChannelData: () => samples };
    }
    resume() {
      audio.resumed += 1;
      return resume ? resume() : Promise.resolve();
    }
    suspend() {
      audio.suspended += 1;
      return Promise.resolve();
    }
  };
  return audio;
}

test('there are 24 sounds', () => {
  assert.equal(SOUND_NAMES.length, 24);
  assert.equal(new Set(SOUND_NAMES).size, 24);
});

test('every match event has its sound', () => {
  for (const [event, name] of EXPECTED) {
    assert.equal(soundFor(event), name, JSON.stringify(event));
    if (name) assert.ok(SOUND_NAMES.includes(name), name);
  }
});

test('the ending panel plays only the most important sound', () => {
  const all = { hasTreat: true, hasSticker: true, isSuccess: true };
  assert.equal(endingSound(all), 'fanfare');
  assert.equal(endingSound({ ...all, hasTreat: false }), 'sticker');
  assert.equal(endingSound({ ...all, hasTreat: false, hasSticker: false }), 'success');
  assert.equal(endingSound({ hasTreat: false, hasSticker: false, isSuccess: false }), null);
});

test('every sound can be written into the audio context', () => {
  const audio = fakeAudio();
  let draws = 0;
  const sounds = createSounds({ AudioContext: audio.AudioContext, random: () => { draws += 1; return 0.5; } });
  sounds.wake();
  for (const name of SOUND_NAMES) {
    const before = audio.started;
    sounds.play(name);
    assert.ok(audio.started > before, name);
  }
  assert.ok(draws > 0);
  assert.equal(audio.created, 1);
});

test('nothing sounds before the first touch or while sounds are off', () => {
  const audio = fakeAudio();
  const sounds = createSounds({ AudioContext: audio.AudioContext, random: () => 0.5 });
  sounds.play('net');
  sounds.turn(true);
  assert.equal(audio.created, 0);
  sounds.turn(false);
  sounds.wake();
  sounds.play('net');
  assert.equal(audio.started, 0);
  sounds.turn(true);
  sounds.play('net');
  assert.ok(audio.started > 0);
  const played = audio.started;
  sounds.turn(false);
  sounds.play('net');
  assert.equal(audio.started, played);
  assert.equal(audio.suspended, 1);
});

test('a suspended or interrupted context is resumed, but not while sounds are off', () => {
  for (const [state, resumed] of [['suspended', 1], ['interrupted', 1], ['running', 0]]) {
    const audio = fakeAudio({ state });
    const sounds = createSounds({ AudioContext: audio.AudioContext, random: () => 0.5 });
    sounds.turn(false);
    sounds.wake();
    assert.equal(audio.resumed, 0, state);
    sounds.turn(true);
    assert.equal(audio.resumed, resumed, state);
  }
});

test('a browser without working audio never stops the game', async () => {
  class Broken {
    constructor() { throw new Error('NotSupportedError'); }
  }
  const refusing = fakeAudio({ state: 'suspended', resume: () => Promise.reject(new Error('NotAllowedError')) });
  for (const AudioContext of [undefined, Broken, refusing.AudioContext]) {
    const sounds = createSounds({ AudioContext, random: () => 0.5 });
    assert.doesNotThrow(() => {
      sounds.wake();
      sounds.play('net');
      sounds.play(null);
      sounds.turn(false);
      sounds.turn(true);
    });
  }
  await nextTurn();
  assert.ok(refusing.resumed > 0);
});
