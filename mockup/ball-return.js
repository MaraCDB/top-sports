const BallReturn = (() => {
  const LEAVE = 0.45;
  const TRAVEL = 1.6;
  const HANDOVER = 0.62;
  const DEPTH = 2.5;
  const LINE = "#23264d";
  const PET_UNITS = 275;
  const HELPERS = {
    dog: { pet: "cane", height: 0.95, move: "roll" },
    cat: { pet: "gatto", height: 0.95, move: "roll" },
    rabbit: { pet: "coniglio", height: 0.85, move: "hop" },
    hamster: { pet: "criceto", height: 0.8, move: "hop" },
    turtle: { pet: "tartaruga", height: 0.85, move: "skate" },
    parrot: { pet: "pappagallo", height: 0.5, move: "fly" },
    balloon: { height: 0.49, move: "fly" }
  };
  const BOARD_TOP = 0.19;
  let waiting = [];

  const mix = (from, to, part) => from + (to - from) * part;

  function nextHelper() {
    if (!waiting.length) waiting = Object.keys(HELPERS).sort(() => Math.random() - 0.5);
    return waiting.pop();
  }

  /** Starts the return of a missed ball: it leaves on the side it was going, then a helper brings it back. */
  function start(ball) {
    return { kind: nextHelper(), side: ball.x >= 0 ? 1 : -1, time: 0 };
  }

  const isLeaving = (back) => back.time < LEAVE;
  const isOver = (back) => back.time > LEAVE + TRAVEL;

  function progress(time) {
    const part = Math.min(1, (time - LEAVE) / TRAVEL);
    return { carried: Math.min(1, part / HANDOVER), freed: Math.max(0, (part - HANDOVER) / (1 - HANDOVER)) };
  }

  function groundPose({ kind, side, time }, hand, radius) {
    const { height, move } = HELPERS[kind];
    const { carried, freed } = progress(time);
    const x = mix(side * 2, hand.x, carried) + side * freed ** 2 * 2.6;
    const lift = move === "hop" ? Math.abs(Math.sin(time * 11)) * 0.16 : 0;
    const base = move === "skate" ? BOARD_TOP : lift;
    const isRolling = move === "roll";
    const from = isRolling ? { x: hand.x - side * 0.34, y: radius } : { x: hand.x, y: base + height + radius * 0.8 };
    const rolledX = isRolling ? x - side * 0.34 : x;
    return {
      ball: {
        x: freed ? mix(from.x, hand.x, freed) : rolledX,
        y: mix(from.y, hand.y, freed) + Math.sin(freed * Math.PI) * 0.35,
        z: mix(DEPTH - 0.2, hand.z, freed),
        turn: isRolling ? -time * 7 * side : 0
      },
      helper: { x, y: 0, z: DEPTH, lift: base }
    };
  }

  function flyingPose({ kind, side, time }, hand, radius) {
    const { carried, freed } = progress(time);
    const isParrot = kind === "parrot";
    const arrive = 1 - (1 - carried) ** 2;
    const x = isParrot ? mix(side * 1.5, hand.x, arrive) : hand.x + Math.sin(time * 4) * 0.12 * (1 - carried);
    const y = mix(hand.y + (isParrot ? 0.7 : 1.9), hand.y, arrive);
    const z = 0.3 * (1 - carried);
    const gone = freed ** 2;
    return {
      ball: { x, y, z, turn: 0 },
      helper: { x: x + (isParrot ? side * gone * 1.6 : 0), y: y + (isParrot ? radius * 0.85 : 0.62) + gone * 1.8, z, lift: 0 }
    };
  }

  /** Position of the ball and of its helper, for a hand waiting at the given place. */
  const pose = (back, hand, radius) => (HELPERS[back.kind].move === "fly" ? flyingPose : groundPose)(back, hand, radius);

  function outlined(pen, fill, width = 0.025) {
    pen.fillStyle = fill; pen.fill();
    pen.lineWidth = width; pen.strokeStyle = LINE; pen.stroke();
  }

  function drawPet(pen, { kind, side, time }) {
    const { pet, height, move } = HELPERS[kind];
    const { freed } = progress(time);
    const wave = Math.sin(time * 14) * 0.25;
    const flap = Math.sin(time * 24) * 0.8;
    const isCarrying = !freed && (move === "hop" || move === "skate");
    const arms = { roll: [0.6 - wave, 0.6 + wave], fly: [1.5 + flap, 1.5 + flap] }[move] ?? [2.75, 2.75];
    const [armL, armR] = freed && move !== "fly" ? [0.4, 2.4 + wave] : arms;
    const scale = height / PET_UNITS;
    pen.scale(scale, scale);
    Art.pet(pen, pet, Art.KINDS[pet].pal[0], {
      t: time, happy: 1, armL, armR, walk: move === "roll" || move === "hop", mouth: freed ? 0.5 : 0,
      look: { x: isCarrying || freed ? 0 : -side, y: isCarrying ? -1 : 0 }
    });
  }

  function drawSkateboard(pen, time) {
    pen.lineCap = "round";
    [-0.24, 0.24].forEach((x) => {
      pen.beginPath(); pen.arc(x, -0.05, 0.05, 0, 7); outlined(pen, "#ffc629");
      pen.beginPath(); pen.moveTo(x, -0.05); pen.lineTo(x + Math.cos(time * 20) * 0.045, -0.05 + Math.sin(time * 20) * 0.045); pen.stroke();
    });
    pen.beginPath();
    pen.moveTo(-0.44, -0.2); pen.quadraticCurveTo(-0.38, -0.12, -0.28, -0.12); pen.lineTo(0.28, -0.12); pen.quadraticCurveTo(0.38, -0.12, 0.44, -0.2);
    pen.lineWidth = 0.09; pen.strokeStyle = LINE; pen.stroke();
    pen.lineWidth = 0.045; pen.strokeStyle = "#e84f8a"; pen.stroke();
  }

  function drawBalloon(pen, time) {
    pen.rotate(Math.sin(time * 4) * 0.08);
    pen.beginPath(); pen.moveTo(0, 0.02); pen.quadraticCurveTo(0.05, 0.25, 0, 0.47); pen.lineWidth = 0.02; pen.strokeStyle = LINE; pen.stroke();
    pen.beginPath(); pen.moveTo(-0.05, 0.06); pen.lineTo(0, 0); pen.lineTo(0.05, 0.06); pen.closePath(); outlined(pen, "#e84f6d");
    pen.beginPath(); pen.ellipse(0, -0.24, 0.21, 0.25, 0, 0, 7); outlined(pen, "#f8708c");
    pen.beginPath(); pen.ellipse(-0.08, -0.33, 0.035, 0.065, 0.5, 0, 7); pen.fillStyle = "#ffffffc0"; pen.fill();
  }

  /** Draws the helper with its feet on the given screen point, raised by lift metres. */
  function drawHelper(pen, back, point, lift) {
    const { move } = HELPERS[back.kind];
    pen.save();
    pen.translate(point.x, point.y);
    pen.scale(point.size, point.size);
    pen.lineJoin = "round";
    if (move !== "fly") {
      pen.beginPath(); pen.ellipse(0, 0, 0.32, 0.06, 0, 0, 7); pen.fillStyle = "#23264d40"; pen.fill();
    }
    if (move === "skate") drawSkateboard(pen, back.time);
    pen.translate(0, -lift);
    const isFacingRight = back.kind === "parrot" && (back.side < 0) !== (progress(back.time).freed > 0);
    if (isFacingRight) pen.scale(-1, 1);
    if (back.kind === "balloon") drawBalloon(pen, back.time);
    else drawPet(pen, back);
    pen.restore();
  }

  return { HELPERS, drawHelper, isLeaving, isOver, pose, start };
})();
