const Run = (() => {
  const JUMP = { speed: 380, gravity: 1400, heldGravity: 500, holdSeconds: 0.3, early: 0.12 };
  const BODY = 15;
  const FORGIVEN_HEIGHT = 0.8;
  const STUMBLE = { speed: 0.25, seconds: 0.9 };
  const COUNT = 15;
  const GAP = { least: 400, extra: 130 };
  const KINDS = {
    cone: { width: 26, height: 30 },
    hurdle: { width: 18, height: 44 },
    tyres: { width: 40, height: 74 },
    puddle: { seconds: 0.58, height: 0 }
  };
  const SURPRISE = { width: 30, height: 40, turns: [5, 9, 12] };
  const ANIMALS = ["cane", "gatto", "coniglio", "criceto", "tartaruga"];
  const ROLLING = ["basketball", "football", "watermelon", "doughnut", "paper"];
  const OPENING = ["cone", "hurdle", "puddle", "tyres"];

  /** Creates a race. `speed` is in pixels per second, `random` returns numbers from 0 to 1. */
  function create(speed, random = Math.random) {
    const names = Object.keys(KINDS);
    const draw = (list) => list.splice(Math.floor(random() * list.length), 1)[0];
    const waiting = [[...ANIMALS], [...ROLLING]];
    if (random() < 0.5) waiting.reverse();
    const obstacles = [];
    let x = speed * 2.4;
    for (let index = 0; index < COUNT; index += 1) {
      const turn = SURPRISE.turns.indexOf(index);
      if (turn >= 0) {
        const { width, height } = SURPRISE;
        obstacles.push({ kind: "surprise", who: draw(waiting[turn % 2]), rolls: false, x, width, height, hitAt: null });
        obstacles[index].rolls = ROLLING.includes(obstacles[index].who);
        x += width + GAP.least + random() * GAP.extra;
        continue;
      }
      const previous = obstacles[index - 1];
      const choices = names.filter((name) => name !== previous?.kind);
      const kind = OPENING[index] ?? choices[Math.floor(random() * choices.length)];
      const width = KINDS[kind].width ?? KINDS[kind].seconds * speed;
      obstacles.push({ kind, x, width, height: KINDS[kind].height, hitAt: null });
      x += width + GAP.least + random() * GAP.extra;
    }
    return { speed, obstacles, finish: x + speed * 0.3, x: 0, y: 0, vy: 0, time: 0, held: false, heldFor: 0, askedAt: -1, stumbledAt: -9, hits: 0, done: false };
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

  /** Moves the race on by `dt` seconds. Returns the obstacle just hit, if any. */
  function step(race, dt) {
    if (race.done) return null;
    race.time += dt;
    race.x += race.speed * pace(race) * dt;
    if (race.y > 0) {
      const longer = race.held && race.vy > 0 && race.heldFor < JUMP.holdSeconds;
      race.heldFor += dt;
      race.vy -= (longer ? JUMP.heldGravity : JUMP.gravity) * dt;
      race.y = Math.max(0, race.y + race.vy * dt);
      if (race.y === 0) {
        race.vy = 0;
        if (race.askedAt >= 0 && race.time - race.askedAt <= JUMP.early) leap(race);
      }
    }
    race.done = race.x >= race.finish;
    const hit = race.obstacles.find((obstacle) => touches(race, obstacle));
    if (!hit) return null;
    hit.hitAt = race.time;
    race.stumbledAt = race.time;
    race.hits += 1;
    return hit;
  }

  return { create, press, release, step, pace, STUMBLE };
})();
if (typeof module !== "undefined") module.exports = Run;
