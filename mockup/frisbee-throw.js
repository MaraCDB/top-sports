const Throw = (() => {
  const RISE = 0.35;
  const WEAK = 0.2;
  const METRE = 26;
  const DOG = { height: 82, jump: 95, air: 0.56, rest: 0.5, lowest: 34, acrobatic: 86 };

  /** Starts a throw. Force goes from 0 to 1, wind is the sway of the disc in pixels. */
  function launch({ force, x, height, dogX, wind, phase }) {
    const isWeak = force < WEAK;
    return {
      isWeak, wind, phase, startX: x, startHeight: height,
      speed: isWeak ? 130 : 260 + 200 * force,
      seconds: isWeak ? 0.9 : 1.9 + 1.1 * force,
      top: isWeak ? height + 12 : 190 + 70 * force,
      time: 0, x, height, tilt: 0,
      dog: { x: dogX, y: 0, jumpedAt: null, landedAt: -1 },
      result: null
    };
  }

  function heightAt(flight, time) {
    const part = time / flight.seconds;
    if (part < RISE) return flight.startHeight + (flight.top - flight.startHeight) * Math.sin((part / RISE) * Math.PI / 2);
    const fall = Math.min(1, (part - RISE) / (1 - RISE));
    const sway = flight.wind * Math.sin(flight.phase + time * 6.5) * Math.sin(fall * Math.PI);
    return Math.max(0, flight.top * (1 - fall ** 1.6) + sway);
  }

  /** Makes the dog jump, unless it is already in the air or has just landed. */
  function jump(flight) {
    const { dog } = flight;
    if (flight.result || dog.jumpedAt !== null || flight.time - dog.landedAt < DOG.rest) return false;
    dog.jumpedAt = flight.time;
    return true;
  }

  function moveDog(flight, dt) {
    const { dog } = flight;
    if (!flight.isWeak) dog.x += Math.min(700, Math.max(0, flight.speed + (flight.x - dog.x) * 6)) * dt;
    if (dog.jumpedAt === null) return;
    const part = (flight.time - dog.jumpedAt) / DOG.air;
    dog.y = Math.max(0, 4 * DOG.jump * part * (1 - part));
    if (part < 1) return;
    dog.jumpedAt = null;
    dog.landedAt = flight.time;
  }

  function outcome(flight) {
    const { dog } = flight;
    if (flight.isWeak) return flight.height <= 0 ? "weak" : null;
    if (flight.time < flight.seconds * RISE || flight.height > DOG.height + dog.y) return null;
    if (dog.y >= DOG.acrobatic) return "acrobatic";
    if (dog.y >= DOG.lowest) return "caught";
    const isRising = dog.jumpedAt !== null && flight.time - dog.jumpedAt < DOG.air / 2;
    return dog.landedAt >= 0 || (dog.jumpedAt !== null && !isRising) ? "early" : "late";
  }

  /** Moves the disc and the dog. Returns the outcome in the step that decides it, otherwise null. */
  function step(flight, dt) {
    flight.time += dt;
    flight.x += flight.speed * dt;
    const before = flight.height;
    flight.height = heightAt(flight, flight.time);
    flight.tilt = Math.max(-0.5, Math.min(0.5, (before - flight.height) / dt / 500));
    moveDog(flight, dt);
    flight.result = outcome(flight);
    return flight.result;
  }

  const metres = (flight) => Math.round((flight.x - flight.startX) / METRE);

  return { DOG, METRE, jump, launch, metres, step };
})();
