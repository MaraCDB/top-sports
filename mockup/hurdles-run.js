const Run = (() => {
  const JUMP = { speed: 380, gravity: 1400, heldGravity: 500, holdSeconds: 0.3, early: 0.12 };
  const BODY = 15;
  const FORGIVEN_HEIGHT = 0.8;
  const STUMBLE = { speed: 0.25, seconds: 0.9 };
  const PACE_EASING = 3;
  const GAP = { least: 400, extra: 130 };
  const USUAL_ROOM = 540;
  const KINDS = {
    cone: { width: 26, height: 30 },
    hurdle: { width: 18, height: 44 },
    tyres: { width: 40, height: 74 },
    puddle: { seconds: 0.58, height: 0 }
  };
  const SURPRISE = { width: 30, height: 40 };
  const ANIMALS = ["cane", "gatto", "coniglio", "criceto", "tartaruga"];
  const ROLLING = ["basketball", "football", "watermelon", "doughnut", "paper"];

  function createCrossings(random) {
    const everyone = [ANIMALS, ROLLING];
    const waiting = [[], []];
    let turn = random() < 0.5 ? 0 : 1;
    return () => {
      turn = 1 - turn;
      if (!waiting[turn].length) waiting[turn] = [...everyone[turn]];
      const [who] = waiting[turn].splice(Math.floor(random() * waiting[turn].length), 1);
      return { kind: "surprise", who, rolls: turn === 1, ...SURPRISE };
    };
  }

  /**
   * Creates a race made of sections, each with its own speed, obstacles and count.
   * With `isEven` the course always has the same length, so that two times can be compared.
   */
  function create(sections, { isEndless = false, isEven = false } = {}, random = Math.random) {
    const nextCrossing = createCrossings(random);
    const obstacles = [];
    sections.forEach(({ speed, kinds, opening = [], crossingEvery = 0, count, rhythm = GAP }) => {
      for (let index = 0; index < count; index += 1) {
        const previous = obstacles[obstacles.length - 1];
        const isCrossing = crossingEvery > 0 && index % crossingEvery === crossingEvery - 1;
        const choices = kinds.filter((name) => name !== previous?.kind);
        const kind = opening[index] ?? choices[Math.floor(random() * choices.length)];
        const obstacle = isCrossing ? nextCrossing() : { kind, width: KINDS[kind].width ?? KINDS[kind].seconds * speed, height: KINDS[kind].height };
        obstacles.push({ ...obstacle, speed, gap: rhythm.least + random() * rhythm.extra, hitAt: null });
      }
    });
    const total = (key) => obstacles.reduce((sum, obstacle) => sum + obstacle[key], 0);
    const stretch = isEven ? (obstacles.length * USUAL_ROOM - total("width")) / total("gap") : 1;
    const { speed } = sections[0];
    let x = speed * 2.4;
    obstacles.forEach((obstacle) => {
      obstacle.x = x;
      x += obstacle.width + obstacle.gap * stretch;
    });
    return { speed, obstacles, finish: isEndless ? Infinity : x, next: 0, cleared: 0, x: 0, y: 0, vy: 0, time: 0, held: false, heldFor: 0, askedAt: -1, stumbledAt: -9, hits: 0, done: false };
  }

  function leap(race) {
    race.vy = JUMP.speed;
    race.y = 0.01;
    race.heldFor = 0;
    race.askedAt = -1;
  }

  /** Starts a jump, or remembers the press for a moment when the runner is about to land. */
  function press(race) {
    race.held = true;
    if (race.y > 0) race.askedAt = race.time;
    else leap(race);
  }

  /** Ends the longer part of the jump. */
  function release(race) { race.held = false; }

  const pace = (race) => STUMBLE.speed + (1 - STUMBLE.speed) * Math.min(1, (race.time - race.stumbledAt) / STUMBLE.seconds);

  function touches(race, obstacle) {
    if (obstacle.hitAt !== null) return false;
    if (obstacle.kind === "puddle") return race.y === 0 && race.x > obstacle.x + 14 && race.x < obstacle.x + obstacle.width - 14;
    return race.y < obstacle.height * FORGIVEN_HEIGHT && race.x + BODY > obstacle.x + 4 && race.x - BODY < obstacle.x + obstacle.width - 4;
  }

  function moveBody(race, dt) {
    if (race.y === 0) return;
    const longer = race.held && race.vy > 0 && race.heldFor < JUMP.holdSeconds;
    race.heldFor += dt;
    race.vy -= (longer ? JUMP.heldGravity : JUMP.gravity) * dt;
    race.y = Math.max(0, race.y + race.vy * dt);
    if (race.y > 0) return;
    race.vy = 0;
    if (race.askedAt >= 0 && race.time - race.askedAt <= JUMP.early) leap(race);
  }

  /** Moves the race on by `dt` seconds. Returns the obstacle just hit, if any. */
  function step(race, dt) {
    if (race.done) return null;
    race.time += dt;
    const ahead = race.obstacles[race.next];
    if (ahead) race.speed += (ahead.speed - race.speed) * Math.min(1, PACE_EASING * dt);
    race.x += race.speed * pace(race) * dt;
    moveBody(race, dt);
    race.done = race.x >= race.finish;
    if (!ahead) return null;
    if (race.x - BODY > ahead.x + ahead.width) {
      race.next += 1;
      if (ahead.hitAt === null) race.cleared += 1;
      return null;
    }
    if (!touches(race, ahead)) return null;
    ahead.hitAt = race.time;
    race.stumbledAt = race.time;
    race.hits += 1;
    return ahead;
  }

  return { create, press, release, step, pace, STUMBLE };
})();
if (typeof module !== "undefined") module.exports = Run;
