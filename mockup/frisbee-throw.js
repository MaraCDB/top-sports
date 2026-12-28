const Flight = (() => {
  const METRE = 100;
  const LAUNCH = 0.8;
  const HEIGHT = { top: 425, catch: 88, tease: 165 };
  const SPIN = { star: 0.034, bump: 0.16, breeze: 0.18 };
  const RIDE_SECONDS = 2.4;
  const LANDING_SPEED = -330;
  const RADIUS = { disc: 17, star: 24, tree: 40, kite: 25, gull: 30 };
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  /**
   * Starts a flight. Force goes from 0 to 1; random returns numbers from 0 to 1.
   * The course says how fast the disc flies (pace), the seconds between two groups of things (gap) and which groups can come (deck)
   * and how quickly the push runs out (drain).
   */
  function launch({ force, x, height, dogX, course, random }) {
    return {
      random, course, startX: x, x, height, rise: 0, tilt: 0, time: 0,
      cruise: (245 + 45 * force) * course.pace, spin: 0.55 + 0.45 * force, speed: 0,
      launchTop: Math.max(height + 60, 235 + 60 * force), launchFrom: height,
      stars: 0, dazedUntil: 0, rideUntil: 0, isInBreeze: false, isLanding: false,
      things: [], nextX: x + 620, lastKind: "", benchX: x + 900, benches: [],
      dog: { x: dogX, y: 0 }, result: null
    };
  }

  const starArc = (x, height, bend) => [0, 1, 2, 3].map((index) => ({ kind: "star", x: x + index * 46, height: height + bend * Math.sin(index * Math.PI / 3) }));

  const starSlope = (x, height, climb) => [0, 1, 2, 3].map((index) => ({ kind: "star", x: x + index * 62, height: height + index * climb }));

  const PATTERNS = {
    tree: (x, random) => { const height = 125 + random() * 75; return [{ kind: "tree", x, height }, ...starArc(x - 69, height + 85, 32)]; },
    kite: (x, random) => { const height = 285 + random() * 110; return [{ kind: "kite", x, height, phase: random() * 6 }, ...starArc(x - 69, height - 95, -24)]; },
    gate: (x, random) => { const height = 120 + random() * 50; return [{ kind: "tree", x, height }, { kind: "kite", x: x + 20, height: height + 205, phase: random() * 6 }, { kind: "star", x: x + 10, height: height + 100 }]; },
    breeze: (x, random) => [{ kind: "breeze", x }, ...starArc(x + 60, 350 + random() * 30, 20)],
    stars: (x, random) => starArc(x, 210 + random() * 150, random() < 0.5 ? 45 : -45),
    rise: (x, random) => starSlope(x, 170 + random() * 40, 34),
    dip: (x, random) => starSlope(x, 330 + random() * 40, -34),
    gull: (x, random) => [{ kind: "gull", x, height: 240 + random() * 120 }]
  };

  function plant(flight) {
    while (flight.nextX < flight.x + 900) {
      const usable = flight.course.deck.filter((kind) => kind !== flight.lastKind);
      const kind = usable[Math.floor(flight.random() * usable.length)];
      flight.things.push(...PATTERNS[kind](flight.nextX, flight.random));
      flight.lastKind = kind;
      flight.nextX += Math.max(flight.speed, flight.cruise) * flight.course.gap + 60 + flight.random() * 90;
    }
    while (flight.benchX < flight.x + 900) {
      flight.benches.push(flight.benchX);
      flight.benchX += 650 + flight.random() * 700;
    }
    flight.things = flight.things.filter((thing) => thing.x > flight.x - 500);
    flight.benches = flight.benches.filter((x) => x > flight.x - 500);
  }

  /** Height of something in the air, with the slow sway of a kite. */
  const heightOf = (thing, time) => thing.height + (thing.kind === "kite" ? Math.sin(time * 1.6 + thing.phase) * 16 : 0);

  function touch(flight) {
    const events = [];
    flight.isInBreeze = false;
    if (flight.isLanding) return events;
    flight.things.forEach((thing) => {
      if (thing.isTaken) return;
      if (thing.kind === "breeze") {
        flight.isInBreeze ||= Math.abs(thing.x - flight.x) < 48;
        return;
      }
      const reach = RADIUS.disc + RADIUS[thing.kind];
      if (Math.hypot(thing.x - flight.x, heightOf(thing, flight.time) - flight.height) > reach) return;
      if (thing.kind === "star") {
        flight.stars += 1;
        flight.spin = Math.min(1, flight.spin + SPIN.star);
      } else if (thing.kind === "gull") {
        flight.rideUntil = flight.time + RIDE_SECONDS;
      } else {
        if (flight.time < flight.dazedUntil || flight.time < flight.rideUntil) return;
        flight.spin = Math.max(0, flight.spin - SPIN.bump);
        flight.dazedUntil = flight.time + 1;
        flight.rise = thing.kind === "tree" ? 190 : -120;
      }
      thing.isTaken = true;
      thing.takenAt = flight.time;
      events.push(thing.kind);
    });
    return events;
  }

  function moveDisc(flight, isHeld, dt) {
    const isRiding = flight.time < flight.rideUntil && !flight.isLanding;
    const pace = flight.cruise + Math.min(120, flight.time * 2.4);
    const goal = pace * (isRiding ? 1.5 : flight.time < flight.dazedUntil ? 0.7 : 1);
    flight.speed += (goal - flight.speed) * Math.min(1, dt * (flight.time < 0.3 ? 12 : 4));
    flight.x += flight.speed * dt;
    if (flight.time < LAUNCH) {
      const part = flight.time / LAUNCH;
      flight.height = flight.launchFrom + (flight.launchTop - flight.launchFrom) * Math.sin(part * Math.PI / 2);
      flight.tilt = -0.35 * (1 - part);
      return;
    }
    if (flight.isLanding) {
      flight.rise = Math.max(LANDING_SPEED, flight.rise - 1400 * dt);
      flight.height += flight.rise * dt;
      flight.tilt = 0.2;
      return;
    }
    if (isRiding) {
      flight.height += (330 + Math.sin(flight.time * 7) * 14 - flight.height) * Math.min(1, dt * 4);
      flight.rise = 0;
      flight.tilt = 0;
      return;
    }
    flight.spin = Math.max(0, flight.spin - flight.course.drain * (0.042 + Math.min(0.09, flight.time * 0.0017) + (flight.height > HEIGHT.top - 25 ? 0.07 : 0)) * dt);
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

  function moveDog(flight, dt) {
    const { dog } = flight;
    dog.x += clamp(flight.speed + (flight.x + 6 - dog.x) * 2.2, 60, Math.max(560, flight.speed + 140)) * dt;
    const reach = flight.time > LAUNCH ? clamp((HEIGHT.tease - flight.height) * 0.5, 0, 42) : 0;
    const bench = flight.benches.reduce((top, x) => {
      const part = (dog.x - x + 85) / 170;
      return part > 0 && part < 1 ? Math.max(top, 4 * 46 * part * (1 - part)) : top;
    }, 0);
    dog.y += (Math.max(reach, bench) - dog.y) * Math.min(1, dt * 16);
  }

  /** Moves everything by dt seconds. Returns the kinds of things touched in this step. */
  function step(flight, isHeld, dt) {
    flight.time += dt;
    plant(flight);
    moveDisc(flight, isHeld, dt);
    const events = touch(flight);
    moveDog(flight, dt);
    if (flight.time > LAUNCH && flight.height <= HEIGHT.catch) flight.result = flight.spin > 0 ? "low" : "spent";
    return events;
  }

  /** Ends the flight early: the disc glides down to the dog without touching anything else. */
  const land = (flight) => { flight.isLanding = true; flight.rideUntil = 0; };

  const metres = (flight) => Math.round((flight.x - flight.startX) / METRE);

  return { HEIGHT, LAUNCH, METRE, heightOf, land, launch, metres, step };
})();
