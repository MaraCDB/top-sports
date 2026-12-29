const JUMP = { speed: 380, gravity: 1400, heldGravity: 500, holdSeconds: 0.3, early: 0.12 };
const BODY = 15;
const EDGE = 4;
const PUDDLE_EDGE = 14;
const FORGIVEN_HEIGHT = 0.8;
const SLIP = { slide: 0.65, sit: 0.4, rise: 0.45, push: 0.8 };
const PACE_EASING = 3;
const FIRST_SECONDS = 2.4;
const GAP = { least: 400, extra: 130 };
const USUAL_ROOM = 540;
const KINDS = {
  cone: { width: 26, height: 30 },
  hurdle: { width: 18, height: 44 },
  tyres: { width: 40, height: 74 },
  puddle: { seconds: 0.58, height: 0 },
  banana: { width: 44, height: 0, recovery: 0.6 },
};
const BOOST = { most: 0.035, window: 0.2 };
const RIVAL = { headStart: 62, mostLead: 215, easing: 70, mostDelay: 58, rest: 60 };
const CROSSING = { width: 30, height: 40 };
const CROSSERS = {
  animal: ['dog', 'cat', 'rabbit', 'hamster', 'turtle'],
  rolling: ['basketball', 'football', 'watermelon', 'doughnut', 'paper'],
};

export const STUMBLE = { speed: 0.25, seconds: 0.9 };

const asShare = (value) => Math.max(0, Math.min(1, value));

function createCrossings(random, absent) {
  const waiting = { animal: [], rolling: [] };
  let kind = random() < 0.5 ? 'animal' : 'rolling';
  return () => {
    kind = kind === 'animal' ? 'rolling' : 'animal';
    if (!waiting[kind].length) waiting[kind] = CROSSERS[kind].filter((who) => who !== absent);
    const [who] = waiting[kind].splice(Math.floor(random() * waiting[kind].length), 1);
    return { kind, who, ...CROSSING };
  };
}

function createObstacles(sections, random, absent) {
  const nextCrossing = createCrossings(random, absent);
  const obstacles = [];
  sections.forEach(({ speed, kinds, opening = [], crossingEvery = 0, count, rhythm = GAP }) => {
    for (let index = 0; index < count; index += 1) {
      const previous = obstacles.at(-1);
      const isCrossing = crossingEvery > 0 && index % crossingEvery === crossingEvery - 1;
      const choices = kinds.filter((name) => name !== previous?.kind);
      const kind = opening[index] ?? choices[Math.floor(random() * choices.length)];
      const { width, seconds, height, recovery = 0 } = KINDS[kind];
      const obstacle = isCrossing ? nextCrossing() : { kind, width: width ?? seconds * speed, height };
      obstacles.push({ ...obstacle, speed, gap: rhythm.least + random() * rhythm.extra + (isCrossing ? 0 : recovery * speed), hitAt: null });
    }
  });
  return obstacles;
}

/**
 * Creates a race made of sections, each with its own speed, obstacles and count.
 * With `isEven` the course always has the same length, so that two times can be compared.
 * With a `rival` ({ who, seconds }) an animal runs too, changing speed when it is about to leave the screen, and late jumps give boosts that add up until a stumble.
 */
export function create(sections, { isEndless = false, isEven = false, rival = null } = {}, random) {
  const obstacles = createObstacles(sections, random, rival?.who);
  const total = (key) => obstacles.reduce((sum, obstacle) => sum + obstacle[key], 0);
  const stretch = isEven ? (obstacles.length * USUAL_ROOM - total('width')) / total('gap') : 1;
  const { speed } = sections[0];
  let end = speed * FIRST_SECONDS;
  obstacles.forEach((obstacle) => {
    obstacle.x = end;
    end += obstacle.width + obstacle.gap * stretch;
  });
  return {
    speed,
    obstacles,
    finish: isEndless ? Infinity : end,
    next: 0,
    cleared: 0,
    hits: 0,
    x: 0,
    y: 0,
    vy: 0,
    time: 0,
    held: false,
    heldFor: 0,
    askedAt: -Infinity,
    stumbledAt: -Infinity,
    slippedAt: -Infinity,
    done: false,
    rival: rival && { ...rival, x: RIVAL.headStart },
    boost: 0,
    leapSlack: Infinity,
    boosted: null,
  };
}

/** Tells which part of a slip the runner is in ("slide", "sit" or "rise") and how far along it is, from 0 to 1; null when she is not slipping. */
export function slipOf({ time, slippedAt }) {
  const since = time - slippedAt;
  if (since < SLIP.slide) return { part: 'slide', along: since / SLIP.slide };
  if (since < SLIP.slide + SLIP.sit) return { part: 'sit', along: (since - SLIP.slide) / SLIP.sit };
  if (since < SLIP.slide + SLIP.sit + SLIP.rise) return { part: 'rise', along: (since - SLIP.slide - SLIP.sit) / SLIP.rise };
  return null;
}

const SLIP_PACES = { slide: (along) => 1 + SLIP.push * (1 - along), sit: () => 0, rise: (along) => along };

function speedOf(race) {
  const slip = slipOf(race);
  if (slip) return race.speed * SLIP_PACES[slip.part](slip.along);
  const recovered = Math.min(1, (race.time - race.stumbledAt) / STUMBLE.seconds);
  return race.speed * (1 + race.boost) * (STUMBLE.speed + (1 - STUMBLE.speed) * recovered);
}

const isDown = (race) => ['slide', 'sit'].includes(slipOf(race)?.part);

function slackOf(race) {
  const ahead = race.obstacles[race.next];
  if (!ahead) return Infinity;
  const room = ahead.x - race.x + (ahead.kind === 'puddle' ? PUDDLE_EDGE : EDGE - BODY);
  const rise = ahead.height * FORGIVEN_HEIGHT;
  const riseSeconds = (JUMP.speed - Math.sqrt(JUMP.speed ** 2 - 2 * JUMP.heldGravity * rise)) / JUMP.heldGravity;
  return Math.max(0, room / speedOf(race) - riseSeconds);
}

function addBoost(race) {
  const strength = 1 - race.leapSlack / BOOST.window;
  if (!race.rival || strength <= 0) return;
  race.boost += BOOST.most * strength;
  race.boosted = { at: race.time, strength };
}

function moveRival(race, dt) {
  const { rival, x, finish } = race;
  const ownSpeed = (finish - RIVAL.headStart) / rival.seconds;
  const eagerness = asShare((x + RIVAL.mostLead - rival.x) / RIVAL.easing);
  const hurry = asShare((x - rival.x) / RIVAL.mostDelay);
  const extraSpeed = Math.max(0, speedOf(race) - ownSpeed) * hurry;
  rival.x = Math.min(finish + RIVAL.rest, rival.x + (ownSpeed * eagerness + extraSpeed) * dt);
}

/** Whether the runner is ahead of her rival at the finish line. */
export const isFirst = ({ rival, finish }) => rival.x < finish;

function leap(race) {
  race.leapSlack = slackOf(race);
  race.vy = JUMP.speed;
  race.y = 0.01;
  race.heldFor = 0;
  race.askedAt = -Infinity;
  return [{ type: 'jump' }];
}

/** Starts a jump, or remembers the press for a moment when the runner is about to land. Returns the `jump` event when she leaves the ground. */
export function press(race) {
  if (isDown(race)) return [];
  race.held = true;
  if (race.y === 0) return leap(race);
  race.askedAt = race.time;
  return [];
}

/** Ends the longer part of the jump. */
export function release(race) {
  race.held = false;
}

function touches({ x, y }, { x: start, kind, width, height }) {
  if (height > 0) return y < height * FORGIVEN_HEIGHT && x + BODY > start + EDGE && x - BODY < start + width - EDGE;
  const edge = kind === 'puddle' ? PUDDLE_EDGE : EDGE;
  return y === 0 && x > start + edge && x < start + width - edge;
}

function moveBody(race, dt) {
  if (race.y === 0) return [];
  const isLonger = race.held && race.vy > 0 && race.heldFor < JUMP.holdSeconds;
  race.heldFor += dt;
  race.vy -= (isLonger ? JUMP.heldGravity : JUMP.gravity) * dt;
  race.y = Math.max(0, race.y + race.vy * dt);
  if (race.y > 0) return [];
  race.vy = 0;
  return race.time - race.askedAt <= JUMP.early ? leap(race) : [];
}

/** Brings the runner back to the ground once the race has stopped, without moving anything else. */
export function land(race, dt) {
  race.held = false;
  race.askedAt = -Infinity;
  moveBody(race, dt);
}

const meetingWith = ({ kind, who }) => (kind === 'animal' ? [{ type: 'meet', animal: who }] : []);

function pass(race, obstacle) {
  const isClear = obstacle.hitAt === null;
  race.next += 1;
  if (isClear) {
    race.cleared += 1;
    addBoost(race);
  }
  race.leapSlack = Infinity;
  return isClear ? [{ type: 'clear' }, ...meetingWith(obstacle)] : [];
}

function hit(race, obstacle) {
  const { kind, who } = obstacle;
  const isBanana = kind === 'banana';
  obstacle.hitAt = race.time;
  race.stumbledAt = isBanana ? -Infinity : race.time;
  race.slippedAt = isBanana ? race.time : -Infinity;
  race.hits += 1;
  race.boost = 0;
  race.boosted = null;
  return [{ type: 'hit', kind, who }, ...meetingWith(obstacle)];
}

function meetObstacle(race, ahead) {
  if (race.x - BODY > ahead.x + ahead.width) return pass(race, ahead);
  return ahead.hitAt === null && touches(race, ahead) ? hit(race, ahead) : [];
}

/** Moves the race on by `dt` seconds. Returns what happened: `jump`, `clear`, `hit` and `meet` events. */
export function step(race, dt) {
  if (race.done) return [];
  race.time += dt;
  const ahead = race.obstacles[race.next];
  if (ahead) race.speed += (ahead.speed - race.speed) * Math.min(1, PACE_EASING * dt);
  race.x += speedOf(race) * dt;
  if (race.rival) moveRival(race, dt);
  const events = moveBody(race, dt);
  if (ahead) events.push(...meetObstacle(race, ahead));
  race.done = race.x >= race.finish;
  if (race.done && race.rival) events.push({ type: 'meet', animal: race.rival.who });
  return events;
}
