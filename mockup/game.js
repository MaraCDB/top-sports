const court = document.getElementById("court");
const pen = court.getContext("2d");
const messageBox = document.getElementById("message");
const INK = "#23264d";
const STEP = 1 / 240;
const CHARGE_SECONDS = 1.25;
const ZONE_HALF = 0.15;
const ZONE_SHIFT = 0.09;
const CAMERA = { y: 2.1, z: -3.2 };
const HAND = { side: 0.52, lowest: 1, highest: 1.9, aboveFinger: 46 };
const BALL_PACE = 1.4;
const SETTLING = 0.8;
const HOOP_HEIGHT = 2.5;
const SCENE = { ratio: 782 / 1264, baseline: 971 / 1264, baselineZ: 5.5 };
const REACH = { side: 0.8, height: 0.2 };
const asked = new URLSearchParams(location.search).get("mode");
const mode = Match.MODES.includes(asked) ? asked : "stages";

let match = Match.create(mode, { stage: Math.min(Scoreboard.read().stage, Match.STAGES.length - 1) });
let motion = { ...Match.motion(match) };
let phase = "ready";
let turn = 0;
let charge = 0;
let ball = null;
let comeback = null;
let flight = 0;
let hand = { ...Shot.START };
let netSwing = 0;
let hoop = { x: 0, y: HOOP_HEIGHT };
let view = { width: 390, height: 640, scale: 1 };

const scenery = new Image();
scenery.src = "art/court.webp";
const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const say = (text) => { messageBox.textContent = text; };
const force = () => { const lap = (charge / CHARGE_SECONDS) % 2; return lap > 1 ? 2 - lap : lap; };
const hoopAt = (angle) => ({ x: Math.sin(angle) * REACH.side * motion.side, y: HOOP_HEIGHT + Math.sin(angle * 0.75) * REACH.height * motion.lift });
const hoopOnArrival = () => hoopAt(turn + (motion.pace * Shot.travelTime(hoop.y, hand.y)) / BALL_PACE);
const findZone = () => Shot.perfectForce(hoopOnArrival().y) + ZONE_SHIFT;

const aimAhead = () => (hand.x * (Shot.HOOP_Z - CAMERA.z)) / -CAMERA.z;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

function followPointer(event) {
  const box = court.getBoundingClientRect();
  const ratio = court.width / box.width;
  const lift = event.pointerType === "mouse" ? 0 : HAND.aboveFinger * view.scale;
  const size = (850 * view.scale) / -CAMERA.z;
  const x = ((event.clientX - box.left) * ratio - view.width / 2) / size;
  const y = CAMERA.y - ((event.clientY - box.top) * ratio - lift - view.height * 0.44) / size;
  hand = { x: clamp(x, -HAND.side, HAND.side), y: clamp(y, HAND.lowest, HAND.highest), z: 0 };
}

function moveHoop(dt) {
  const goal = Match.motion(match);
  ["side", "lift", "pace"].forEach((name) => { motion[name] += (goal[name] - motion[name]) * SETTLING * dt; });
  turn += motion.pace * dt;
  hoop = hoopAt(turn);
}

function startMatch(settings) {
  match = Match.create(mode, settings);
  phase = "ready";
  say(Match.motion(match).hint);
  court.focus({ preventScroll: true });
}

function chooseDifficulty() {
  phase = "over";
  Scoreboard.askDifficulty(mode, (difficulty) => startMatch({ difficulty }));
}

function chooseStart() {
  if (match.stage === 0) {
    startMatch();
    return;
  }
  phase = "over";
  Scoreboard.askResume(match.stage, (stage) => startMatch({ stage }));
}

function endMatch() {
  phase = "over";
  const { difficulty } = match;
  const stage = Match.isLastStage(match) ? 0 : match.stage + 1;
  if (mode === "stages") Scoreboard.save({ stage });
  Scoreboard.finish(match, { onAgain: () => startMatch(mode === "stages" ? { stage } : { difficulty }), onDifficulty: chooseDifficulty });
}

function beginCharge() {
  phase = "charging";
  match.isRunning = true;
  charge = 0;
  say("");
}

function shoot() {
  const target = hoopOnArrival();
  ball = Shot.launch(force(), target, hand, aimAhead());
  ball.aim = { level: force(), gap: force() - findZone(), offset: target.x - aimAhead() };
  flight = 0;
  phase = "flying";
}

function explainMiss({ gap, offset }) {
  if (Math.abs(offset) > 0.42) return `Il canestro era più a ${offset > 0 ? "destra" : "sinistra"}`;
  if (Math.abs(gap) < ZONE_HALF + 0.03) return "Per un soffio!";
  return gap < 0 ? "Corto: serve più forza" : "Lungo: serve meno forza";
}

function press() {
  if (phase === "returning") endReturn();
  if (phase === "ready" && !Match.isOver(match)) beginCharge();
}

function release() {
  if (phase !== "charging") return;
  if (charge < 0.12) {
    phase = "ready";
    say("Tieni premuto più a lungo, poi rilascia");
    return;
  }
  shoot();
}

function cancelPress() {
  if (phase === "charging") phase = "ready";
}

function endReturn() {
  ball = null;
  comeback = null;
  phase = "ready";
}

function bringBack(dt) {
  comeback.time += dt;
  if (BallReturn.isOver(comeback)) {
    endReturn();
    return;
  }
  if (!BallReturn.isLeaving(comeback)) return;
  ball.vx = comeback.side * 5;
  Shot.step(ball, hoop, dt * BALL_PACE);
}

function update(dt) {
  moveHoop(dt);
  Match.tick(match, dt);
  if (Match.isOver(match) && (phase === "ready" || phase === "charging")) endMatch();
  if (phase === "charging") charge += dt;
  netSwing = Math.max(0, netSwing - dt * 1.6);
  if (phase === "returning") bringBack(dt);
  if (phase !== "flying") return;
  flight += dt;
  if (Shot.step(ball, hoop, dt * BALL_PACE)) {
    Match.count(match, true);
    netSwing = 1;
    say(ball.touched ? "Canestro!" : "Canestro pulito!");
  }
  const isOver = ball.scored ? ball.y < 0.4 : flight > 1.7 || (ball.vy < 0 && ball.y < 1);
  if (!isOver) return;
  if (!ball.scored) {
    Match.count(match, false);
    say(explainMiss(ball.aim));
    if (mode !== "minutes" && !lessMotion.matches) {
      comeback = BallReturn.start(ball);
      phase = "returning";
      return;
    }
  }
  ball = null;
  phase = "ready";
}

function project(x, y, z) {
  const size = (850 * view.scale) / (z - CAMERA.z);
  return { x: view.width / 2 + x * size, y: view.height * 0.44 - (y - CAMERA.y) * size, size };
}

function shape(points, fill, line = 0) {
  pen.beginPath();
  points.forEach(([x, y, z]) => { const p = project(x, y, z); pen.lineTo(p.x, p.y); });
  pen.closePath();
  if (fill) { pen.fillStyle = fill; pen.fill(); }
  if (line) { pen.lineWidth = line * view.scale; pen.strokeStyle = INK; pen.stroke(); }
}

function drawCourt() {
  const { width, height } = view;
  pen.fillStyle = "#4fbfe6";
  pen.fillRect(0, 0, width, height);
  if (!scenery.complete) return;
  const baseline = project(0, 0, SCENE.baselineZ).y;
  const tall = Math.max(width / SCENE.ratio, baseline / SCENE.baseline, (height - baseline) / (1 - SCENE.baseline));
  const wide = tall * SCENE.ratio;
  pen.drawImage(scenery, (width - wide) / 2, baseline - tall * SCENE.baseline, wide, tall);
}

function drawHoopBack() {
  const { x, y } = hoop;
  const z = Shot.BOARD_Z;
  shape([[x - 0.45, 0, z + 0.2], [x + 0.45, 0, z + 0.2], [x + 0.35, 0.22, z + 0.2], [x - 0.35, 0.22, z + 0.2]], "#6a48b8", 3);
  [-0.3, 0.3].forEach((side) => {
    const wheel = project(x + side, 0.02, z + 0.1);
    pen.beginPath(); pen.arc(wheel.x, wheel.y, 0.1 * wheel.size, 0, 7); pen.fillStyle = INK; pen.fill();
  });
  shape([[x - 0.08, 0.2, z + 0.1], [x + 0.08, 0.2, z + 0.1], [x + 0.08, y, z + 0.1], [x - 0.08, y, z + 0.1]], "#8867d6", 3);
  const { halfWidth, below, above } = Shot.BOARD;
  shape([[x - halfWidth, y - below, z], [x + halfWidth, y - below, z], [x + halfWidth, y + above, z], [x - halfWidth, y + above, z]], "#ffffff", 4);
  shape([[x - 0.27, y + 0.12, z], [x + 0.27, y + 0.12, z], [x + 0.27, y + 0.52, z], [x - 0.27, y + 0.52, z]], null, 4);
}

function drawRim(from, to) {
  pen.beginPath();
  for (let i = 0; i <= 16; i += 1) {
    const angle = from + ((to - from) * i) / 16;
    const p = project(hoop.x + Math.cos(angle) * Shot.RIM, hoop.y, Shot.HOOP_Z + Math.sin(angle) * Shot.RIM);
    pen.lineTo(p.x, p.y);
  }
  pen.lineCap = "round";
  pen.lineWidth = 11 * view.scale; pen.strokeStyle = INK; pen.stroke();
  pen.lineWidth = 6 * view.scale; pen.strokeStyle = "#e5342b"; pen.stroke();
}

function drawNet() {
  const depth = 0.42 + Math.sin(netSwing * 14) * 0.1 * netSwing;
  pen.lineWidth = 2.5 * view.scale;
  pen.strokeStyle = "#ffffff";
  pen.beginPath();
  for (let i = 0; i < 8; i += 1) {
    [-1, 1].forEach((turn) => {
      const top = Math.PI * (1 + i / 7);
      const low = top + turn * 0.4;
      const a = project(hoop.x + Math.cos(top) * Shot.RIM, hoop.y, Shot.HOOP_Z + Math.sin(top) * Shot.RIM);
      const b = project(hoop.x + Math.cos(low) * 0.19, hoop.y - depth, Shot.HOOP_Z + Math.sin(low) * 0.19);
      pen.moveTo(a.x, a.y); pen.lineTo(b.x, b.y);
    });
  }
  pen.stroke();
}

function drawBall({ x, y, z }, turn) {
  const shadow = project(x, 0, z);
  pen.fillStyle = "#23264d40";
  pen.beginPath(); pen.ellipse(shadow.x, shadow.y, Shot.BALL * shadow.size, Shot.BALL * shadow.size * 0.3, 0, 0, 7); pen.fill();
  const p = project(x, y, z);
  const r = Shot.BALL * p.size;
  pen.save();
  pen.translate(p.x, p.y);
  pen.rotate(turn);
  if (Treats.isOn) {
    Treats.watermelon(pen, r);
    pen.restore();
    return;
  }
  pen.beginPath(); pen.arc(0, 0, r, 0, 7);
  pen.fillStyle = "#ff8a1f"; pen.fill();
  pen.lineWidth = r * 0.1; pen.strokeStyle = INK; pen.stroke();
  pen.clip();
  pen.lineWidth = r * 0.07;
  pen.beginPath();
  pen.moveTo(-r, 0); pen.lineTo(r, 0); pen.moveTo(0, -r); pen.lineTo(0, r);
  pen.stroke();
  [-1.25, 1.25].forEach((side) => { pen.beginPath(); pen.arc(side * r, 0, r * 0.8, 0, 7); pen.stroke(); });
  pen.restore();
}

function drawForceRing() {
  if (phase !== "charging") return;
  const { x, y, size } = project(hand.x, hand.y, hand.z);
  const radius = Shot.BALL * size + 13 * view.scale;
  const top = -Math.PI / 2;
  const arc = (turn, color, width) => {
    pen.beginPath(); pen.arc(x, y, radius, top, top + turn);
    pen.lineWidth = width * view.scale; pen.strokeStyle = color; pen.stroke();
  };
  pen.lineCap = "butt";
  arc(Math.PI * 2, INK, 18);
  arc(Math.PI * 2, "#ffffff", 12);
  arc(Math.PI * 2 * force(), "#e5342b", 12);
}

function drawReturn() {
  const { ball: spot, helper } = BallReturn.pose(comeback, hand, Shot.BALL);
  const point = project(helper.x, helper.y, helper.z);
  const isOnGround = helper.y === 0;
  if (isOnGround) BallReturn.drawHelper(pen, comeback, point, helper.lift);
  drawBall(spot, spot.turn);
  if (!isOnGround) BallReturn.drawHelper(pen, comeback, point, helper.lift);
}

function draw() {
  const isHelped = comeback && !BallReturn.isLeaving(comeback);
  const spot = ball ?? hand;
  const turn = ball ? flight * 5 : 0;
  const isBehind = spot.z > Shot.BOARD_Z;
  const isInNet = !isBehind && ball && ball.y < hoop.y && ball.z > Shot.HOOP_Z - Shot.RIM;
  drawCourt();
  if (isBehind && !isHelped) drawBall(spot, turn);
  drawHoopBack();
  drawRim(0, Math.PI);
  if (isInNet && !isHelped) drawBall(spot, turn);
  drawNet();
  drawRim(Math.PI, Math.PI * 2);
  if (isHelped) drawReturn();
  else if (!isInNet && !isBehind) drawBall(spot, turn);
  drawForceRing();
}

function fitCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const { clientWidth, clientHeight } = court;
  court.width = clientWidth * ratio;
  court.height = clientHeight * ratio;
  view = { width: court.width, height: court.height, scale: Math.min(court.width / 390, court.height / 610) };
  draw();
}

court.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  court.setPointerCapture(event.pointerId);
  followPointer(event);
  press();
});
court.addEventListener("pointermove", (event) => { if (event.isPrimary) followPointer(event); });
court.addEventListener("pointerup", (event) => { if (event.isPrimary) release(); });
court.addEventListener("pointercancel", cancelPress);
court.addEventListener("contextmenu", (event) => event.preventDefault());
window.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || event.target.closest("button, a")) return;
  event.preventDefault();
  if (!event.repeat) press();
});
window.addEventListener("keyup", (event) => { if (event.code === "Space" && !event.target.closest("button, a")) release(); });
window.addEventListener("blur", cancelPress);
new ResizeObserver(fitCanvas).observe(court);

let last = performance.now();
let owed = 0;
function frame(now) {
  owed += Math.min((now - last) / 1000, 0.1);
  last = now;
  for (; owed >= STEP; owed -= STEP) update(STEP);
  Scoreboard.show(match);
  draw();
  requestAnimationFrame(frame);
}
fitCanvas();
if (mode === "stages") chooseStart();
else chooseDifficulty();
requestAnimationFrame(frame);
