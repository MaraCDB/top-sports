import { clamp } from '../shooting.js';

const METRE = 100;
const LAUNCH_SECONDS = 0.8;
const HEIGHT = { top: 425, thin: 400, catch: 88, tease: 165 };
const SPIN = { star: 0.034, bump: 0.16, breeze: 0.18 };
const RIDE_SECONDS = 2.4;
const DAZED_SECONDS = 1;
const LANDING_SPEED = -330;
const RADIUS = { disc: 17, star: 24, tree: 40, kite: 25, gull: 30 };
const BREEZE_REACH = 48;
const ACCELERATION = { perSecond: 2.4, most: 120 };
const PLANTED_AHEAD = 2500;
const SPACED_AHEAD = 900;
const KEPT_BEHIND = 500;
const FIRST_GROUP = 620;
const FIRST_BENCH = 900;
const HALF_FORCE = 0.5;

const cruiseOf = (force, course) => (245 + 45 * force) * course.pace;

const starArc = (x, height, bend) => [0, 1, 2, 3].map((index) => ({ kind: 'star', x: x + index * 46, height: height + bend * Math.sin((index * Math.PI) / 3) }));

const starSlope = (x, height, climb) => [0, 1, 2, 3].map((index) => ({ kind: 'star', x: x + index * 62, height: height + index * climb }));

const GROUPS = {
  tree(x, random) {
    const height = 125 + random() * 75;
    return [{ kind: 'tree', x, height }, ...starArc(x - 69, height + 85, 32)];
  },
  kite(x, random) {
    const height = 285 + random() * 110;
    return [{ kind: 'kite', x, height, phase: random() * 6 }, ...starArc(x - 69, height - 95, -24)];
  },
  gate(x, random) {
    const height = 120 + random() * 50;
    return [
      { kind: 'tree', x, height },
      { kind: 'kite', x: x + 20, height: height + 205, phase: random() * 6 },
      { kind: 'star', x: x + 10, height: height + 100 },
    ];
  },
  breeze: (x, random) => [{ kind: 'breeze', x }, ...starArc(x + 60, 350 + random() * 30, 20)],
  stars: (x, random) => starArc(x, 210 + random() * 150, random() < 0.5 ? 45 : -45),
  rise: (x, random) => starSlope(x, 170 + random() * 40, 34),
  dip: (x, random) => starSlope(x, 330 + random() * 40, -34),
  gull: (x, random) => [{ kind: 'gull', x, height: 240 + random() * 120 }],
};

function speedWhenNear(x, { startX, cruise }) {
  const travelled = Math.max(0, x - SPACED_AHEAD - startX);
  const time = (Math.sqrt(cruise ** 2 + 2 * ACCELERATION.perSecond * travelled) - cruise) / ACCELERATION.perSecond;
  return cruise + Math.min(ACCELERATION.most, time * ACCELERATION.perSecond);
}

function plant(flight) {
  const { course, random, x } = flight;
  while (flight.nextX < x + PLANTED_AHEAD) {
    const usable = course.deck.filter((name) => name !== flight.lastGroup);
    const name = usable[Math.floor(random() * usable.length)];
    flight.things = [...flight.things.filter((thing) => thing.x > x - KEPT_BEHIND), ...GROUPS[name](flight.nextX, random)];
    flight.lastGroup = name;
    flight.nextX += speedWhenNear(flight.nextX, flight) * course.gap + 60 + random() * 90;
  }
  while (flight.benchX < x + PLANTED_AHEAD) {
    flight.benches = [...flight.benches.filter((bench) => bench > x - KEPT_BEHIND), flight.benchX];
    flight.benchX += 650 + random() * 700;
  }
}

/**
 * What the next throw will cross, ready to be drawn while the disc still waits at `x`; it serves one launch only.
 * `course` holds the pace of the disc, the seconds between two groups of things (`gap`), how fast the push runs out (`drain`)
 * and the groups that can come (`deck`). The groups are spaced for a throw of half force.
 */
export function prepareCourse({ x, course, random }) {
  const prepared = { course, random, startX: x, x, cruise: cruiseOf(HALF_FORCE, course), things: [], nextX: x + FIRST_GROUP, lastGroup: '', benches: [], benchX: x + FIRST_BENCH };
  plant(prepared);
  return prepared;
}

/** Starts a flight over a prepared course: `force` goes from 0 to 1, `random` returns numbers from 0 to 1. */
export function launch({ force, x, height, dogX, course, prepared, random }) {
  const { things, nextX, lastGroup, benches, benchX } = prepared;
  return {
    course,
    random,
    things,
    nextX,
    lastGroup,
    benches,
    benchX,
    startX: x,
    x,
    height,
    rise: 0,
    tilt: 0,
    time: 0,
    speed: 0,
    cruise: cruiseOf(force, course),
    spin: 0.55 + 0.45 * force,
    launchFrom: height,
    launchTop: Math.max(height + 60, 235 + 60 * force),
    stars: 0,
    dazedUntil: 0,
    rideUntil: 0,
    isInBreeze: false,
    isLanding: false,
    dog: { x: dogX, y: 0 },
    result: null,
  };
}

/** Height of a thing in the air after some seconds of flight, with the slow sway of a kite. */
export const heightOf = (thing, time) => thing.height + (thing.kind === 'kite' ? Math.sin(time * 1.6 + thing.phase) * 16 : 0);

/** Whether the gull is carrying the disc. */
export const isRiding = ({ time, rideUntil }) => time < rideUntil;

/** Whether the disc still wobbles after a bump. */
export const isDazed = ({ time, dazedUntil }) => time < dazedUntil;

/** Metres flown so far. */
export const metres = ({ x, startX }) => Math.round((x - startX) / METRE);

function isReached(flight, thing) {
  const reach = RADIUS.disc + RADIUS[thing.kind];
  return Math.abs(thing.x - flight.x) <= reach && Math.hypot(thing.x - flight.x, heightOf(thing, flight.time) - flight.height) <= reach;
}

function bump(flight, rise) {
  flight.spin = Math.max(0, flight.spin - SPIN.bump);
  flight.dazedUntil = flight.time + DAZED_SECONDS;
  flight.rise = rise;
}

const TOUCH = {
  star(flight) {
    flight.stars += 1;
    flight.spin = Math.min(1, flight.spin + SPIN.star);
  },
  gull(flight) {
    flight.rideUntil = flight.time + RIDE_SECONDS;
  },
  tree: (flight) => bump(flight, 190),
  kite: (flight) => bump(flight, -120),
};

const isHarmful = ({ kind }) => kind === 'tree' || kind === 'kite';

function touch(flight) {
  flight.isInBreeze = !flight.isLanding && flight.things.some(({ kind, x }) => kind === 'breeze' && Math.abs(x - flight.x) < BREEZE_REACH);
  if (flight.isLanding) return [];
  const touched = [];
  for (const thing of flight.things) {
    if (thing.isTaken || thing.kind === 'breeze' || !isReached(flight, thing)) continue;
    if (isHarmful(thing) && (isDazed(flight) || isRiding(flight))) continue;
    TOUCH[thing.kind](flight);
    thing.isTaken = true;
    thing.takenAt = flight.time;
    touched.push(thing.kind);
  }
  return touched;
}

function moveAhead(flight, dt) {
  const pace = flight.cruise + Math.min(ACCELERATION.most, flight.time * ACCELERATION.perSecond);
  const goal = pace * (isRiding(flight) ? 1.5 : isDazed(flight) ? 0.7 : 1);
  flight.speed += (goal - flight.speed) * Math.min(1, dt * (flight.time < 0.3 ? 12 : 4));
  flight.x += flight.speed * dt;
}

function climbFromHand(flight) {
  const part = flight.time / LAUNCH_SECONDS;
  flight.height = flight.launchFrom + (flight.launchTop - flight.launchFrom) * Math.sin((part * Math.PI) / 2);
  flight.tilt = -0.35 * (1 - part);
}

function comeDown(flight, dt) {
  flight.rise = Math.max(LANDING_SPEED, flight.rise - 1400 * dt);
  flight.height += flight.rise * dt;
  flight.tilt = 0.2;
}

function rideTheGull(flight, dt) {
  flight.height += (330 + Math.sin(flight.time * 7) * 14 - flight.height) * Math.min(1, dt * 4);
  flight.rise = 0;
  flight.tilt = 0;
}

function glide(flight, isHeld, dt) {
  const drain = 0.042 + Math.min(0.09, flight.time * 0.0017) + (flight.height > HEIGHT.thin ? 0.07 : 0);
  flight.spin = Math.max(0, flight.spin - flight.course.drain * drain * dt);
  if (flight.isInBreeze) flight.spin = Math.min(1, flight.spin + SPIN.breeze * dt);
  const push = flight.isInBreeze ? 1300 : isHeld && flight.spin > 0 ? 900 : -620;
  flight.rise = clamp(flight.rise + push * dt, -185, flight.isInBreeze ? 270 : 205);
  flight.height += flight.rise * dt;
  if (flight.height > HEIGHT.top) {
    flight.height = HEIGHT.top;
    flight.rise = Math.min(0, flight.rise);
  }
  flight.tilt = -flight.rise / 520;
}

function moveDisc(flight, isHeld, dt) {
  moveAhead(flight, dt);
  if (flight.time < LAUNCH_SECONDS) climbFromHand(flight);
  else if (flight.isLanding) comeDown(flight, dt);
  else if (isRiding(flight)) rideTheGull(flight, dt);
  else glide(flight, isHeld, dt);
}

function moveDog(flight, dt) {
  const { dog } = flight;
  dog.x += clamp(flight.speed + (flight.x + 6 - dog.x) * 2.2, 60, Math.max(560, flight.speed + 140)) * dt;
  const stretch = flight.time > LAUNCH_SECONDS ? clamp((HEIGHT.tease - flight.height) * 0.5, 0, 42) : 0;
  const leap = flight.benches.reduce((highest, bench) => {
    const part = (dog.x - bench + 85) / 170;
    return Math.max(highest, 4 * 46 * part * (1 - part));
  }, 0);
  dog.y += (Math.max(stretch, leap) - dog.y) * Math.min(1, dt * 16);
}

/**
 * Moves the flight by dt seconds and returns the kinds of things touched: `star`, `tree`, `kite`, `gull`.
 * When the dog catches the disc `flight.result` becomes `low`, or `spent` if the push had run out.
 */
export function step(flight, isHeld, dt) {
  flight.time += dt;
  plant(flight);
  moveDisc(flight, isHeld, dt);
  const touched = touch(flight);
  moveDog(flight, dt);
  if (flight.time > LAUNCH_SECONDS && flight.height <= HEIGHT.catch) flight.result = flight.spin > 0 ? 'low' : 'spent';
  return touched;
}

/** Ends the flight early: the disc glides down to the dog and touches nothing else. */
export function land(flight) {
  flight.isLanding = true;
  flight.rideUntil = 0;
}
