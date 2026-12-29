const SILENCE = 0.0001;
const ATTACK = 0.012;
const CHORDS = { low: [392, 494, 587], high: [523, 659, 784], highest: [523, 659, 784, 1047] };

const VOICES = {
  cat: [620, 880, 0.38],
  dog: [330, 210, 0.13],
  rabbit: [980, 1250, 0.12],
  hamster: [1200, 1560, 0.1],
  turtle: [260, 390, 0.3],
  parrot: [900, 1500, 0.26],
};

const cryRecipe = ([first, second, seconds]) => ({ tone }) => {
  tone(first, seconds * 0.5, { to: second, type: 'sawtooth', volume: 0.05 });
  tone(second, seconds * 0.7, { to: first * 0.8, at: seconds * 0.42, volume: 0.11 });
};

const RECIPES = {
  bounce: ({ tone, noise }) => [[0, 0.3], [0.3, 0.2], [0.5, 0.12]].forEach(([at, volume]) => {
    tone(240, 0.13, { to: 105, at, volume });
    noise(0.03, { from: 900, at, volume });
  }),
  net: ({ noise }) => {
    noise(0.26, { from: 5200, to: 1900, q: 0.8, volume: 0.3 });
    noise(0.18, { from: 3000, to: 1200, at: 0.12, volume: 0.2 });
  },
  rim: ({ tone, noise }) => {
    noise(0.03, { from: 2000, volume: 0.3 });
    tone(523, 0.16, { volume: 0.16 });
    tone(1310, 0.24, { type: 'sine', volume: 0.06 });
  },
  kick: ({ tone, noise }) => {
    tone(260, 0.12, { to: 90, volume: 0.36 });
    noise(0.05, { from: 1400, volume: 0.4 });
  },
  goal: ({ tone, noise }) => {
    noise(0.35, { from: 2600, to: 900, volume: 0.3 });
    tone(659, 0.14, { at: 0.12, volume: 0.1 });
    tone(988, 0.26, { at: 0.24, volume: 0.1 });
  },
  save: ({ tone, noise }) => {
    noise(0.08, { from: 700, volume: 0.6 });
    tone(200, 0.14, { to: 120, volume: 0.26 });
    tone(392, 0.16, { to: 311, at: 0.15, volume: 0.09 });
  },
  jump: ({ tone }) => tone(330, 0.2, { to: 760, type: 'sine', volume: 0.15 }),
  stumble: ({ tone, noise }) => [[430, 0], [330, 0.1], [240, 0.22]].forEach(([frequency, at]) => {
    tone(frequency, 0.11, { to: frequency * 0.7, at, volume: 0.2 });
    noise(0.04, { from: frequency * 4, at, volume: 0.24 });
  }),
  splash: ({ tone, noise }) => {
    noise(0.1, { from: 600, to: 2400, volume: 0.34 });
    noise(0.4, { from: 2600, to: 700, at: 0.07, volume: 0.28 });
    [[700, 0.26], [900, 0.35], [620, 0.45]].forEach(([frequency, at]) => tone(frequency, 0.07, { to: frequency * 1.7, at, type: 'sine', volume: 0.09 }));
  },
  slip: ({ tone }) => {
    tone(1100, 0.65, { to: 260, type: 'sine', volume: 0.13 });
    tone(230, 0.14, { to: 95, at: 0.66, volume: 0.3 });
    tone(520, 0.1, { to: 720, at: 0.84, volume: 0.08 });
  },
  throwing: ({ noise }) => noise(0.4, { from: 500, to: 2600, q: 1.4, volume: 0.36, swells: true }),
  star: ({ tone }) => {
    tone(1319, 0.1, { volume: 0.08 });
    tone(1976, 0.22, { at: 0.06, volume: 0.08 });
  },
  bump: ({ tone }) => {
    tone(260, 0.12, { to: 430, volume: 0.18 });
    tone(430, 0.24, { to: 170, at: 0.11, volume: 0.18 });
  },
  catching: ({ tone, noise }) => {
    noise(0.05, { from: 1600, volume: 0.4 });
    tone(330, 0.09, { to: 210, at: 0.1, type: 'sawtooth', volume: 0.07 });
    tone(350, 0.11, { to: 220, at: 0.25, type: 'sawtooth', volume: 0.07 });
  },
  gull: ({ tone }) => [0, 0.3].forEach((at) => {
    tone(820, 0.09, { to: 1350, at, type: 'sawtooth', volume: 0.07 });
    tone(1350, 0.2, { to: 760, at: at + 0.08, type: 'sawtooth', volume: 0.07 });
    tone(1350, 0.2, { to: 760, at: at + 0.08, volume: 0.09 });
  }),
  ...Object.fromEntries(Object.entries(VOICES).map(([animal, voice]) => [animal, cryRecipe(voice)])),
  success: ({ brass }) => {
    brass(CHORDS.low, 0, 0.12, 0.045);
    brass(CHORDS.high, 0.16, 0.6, 0.05);
  },
  sticker: ({ tone }) => CHORDS.highest.forEach((frequency, index) => tone(frequency, 0.2, { at: index * 0.09, volume: 0.09 })),
  fanfare: ({ brass }) => {
    [0, 0.13, 0.26].forEach((at) => brass(CHORDS.low, at, 0.11, 0.045));
    brass(CHORDS.highest, 0.4, 1.1, 0.05);
  },
};

function createKit(context, random) {
  const start = context.currentTime;
  const connect = (...nodes) => nodes.reduce((from, to) => from.connect(to));

  function envelope(from, seconds, volume, hold = 0) {
    const node = context.createGain();
    node.gain.setValueAtTime(SILENCE, from);
    node.gain.exponentialRampToValueAtTime(volume, from + ATTACK);
    if (hold) node.gain.setValueAtTime(volume, from + seconds * hold);
    node.gain.exponentialRampToValueAtTime(SILENCE, from + seconds);
    return node;
  }

  function tone(frequency, seconds, { to = frequency, at = 0, type = 'triangle', volume = 0.14 } = {}) {
    const from = start + at;
    const source = context.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(frequency, from);
    source.frequency.exponentialRampToValueAtTime(to, from + seconds);
    connect(source, envelope(from, seconds, volume), context.destination);
    source.start(from);
    source.stop(from + seconds + 0.02);
  }

  function noise(seconds, { from: low, to = low, at = 0, q = 1, volume = 0.12, swells = false }) {
    const from = start + at;
    const length = Math.floor(context.sampleRate * seconds);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const shape = swells ? (part) => Math.sin(part * Math.PI) : (part) => 1 - part;
    buffer.getChannelData(0).forEach((_, index, samples) => {
      samples[index] = (random() * 2 - 1) * shape(index / length);
    });
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(low, from);
    filter.frequency.exponentialRampToValueAtTime(to, from + seconds);
    const gain = context.createGain();
    gain.gain.value = volume;
    connect(source, filter, gain, context.destination);
    source.start(from);
  }

  function brass(notes, at, seconds, volume) {
    const from = start + at;
    notes.forEach((frequency) => {
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(700, from);
      filter.frequency.exponentialRampToValueAtTime(3400, from + 0.05);
      filter.frequency.exponentialRampToValueAtTime(1300, from + seconds);
      connect(filter, envelope(from, seconds, volume, 0.55), context.destination);
      [-5, 5].forEach((detune) => {
        const source = context.createOscillator();
        source.type = 'sawtooth';
        source.frequency.value = frequency;
        source.detune.value = detune;
        source.connect(filter);
        source.start(from);
        source.stop(from + seconds + 0.02);
      });
    });
  }

  return { tone, noise, brass };
}

export const SOUND_NAMES = Object.keys(RECIPES);

const EVENT_SOUNDS = {
  bounce: 'bounce',
  score: 'net',
  rim: 'rim',
  kick: 'kick',
  goal: 'goal',
  saved: 'save',
  jump: 'jump',
  throw: 'throwing',
  star: 'star',
  tree: 'bump',
  kite: 'bump',
  gull: 'gull',
  catch: 'catching',
};
const HIT_SOUNDS = { puddle: 'splash', banana: 'slip' };
const FRAME_OUTCOMES = ['post', 'bar'];

const cryOf = (animal) => (Object.hasOwn(VOICES, animal) ? animal : null);

/** Names the sound of a match event, or null when the event is silent. */
export function soundFor({ type, outcome, kind, who, helper }) {
  if (type === 'offTarget') return FRAME_OUTCOMES.includes(outcome) ? 'rim' : null;
  if (type === 'hit') return kind === 'animal' ? cryOf(who) : HIT_SOUNDS[kind] ?? 'stumble';
  if (type === 'help') return cryOf(helper);
  return EVENT_SOUNDS[type] ?? null;
}

/** Names the one sound of the ending panel: completed page first, then sticker, then success. */
export function endingSound({ hasTreat, hasSticker, isSuccess }) {
  if (hasTreat) return 'fanfare';
  if (hasSticker) return 'sticker';
  return isSuccess ? 'success' : null;
}

function quietly(action) {
  try {
    action()?.catch(() => {});
  } catch {
    return;
  }
}

/** Plays the sounds once `wake` has been called from a touch; a browser without audio stays silent. */
export function createSounds({ AudioContext = globalThis.AudioContext, random = Math.random } = {}) {
  let context = null;
  let isOn = true;

  function resume() {
    if (context.state === 'suspended') quietly(() => context.resume());
  }

  function wake() {
    quietly(() => {
      context ??= new AudioContext();
      if (isOn) resume();
    });
  }

  function play(name) {
    if (!isOn || !context) return;
    resume();
    quietly(() => {
      RECIPES[name]?.(createKit(context, random));
    });
  }

  function turn(on) {
    isOn = on;
    if (!context) return;
    if (on) resume();
    else quietly(() => context.suspend());
  }

  return { play, turn, wake };
}
