const court = document.getElementById("court");
const pen = court.getContext("2d");
const messageBox = document.getElementById("message");
const INK = "#23264d";
const STEP = 1 / 240;
const CHARGE_SECONDS = 1.25;
const BALL_PACE = 1.2;
const CAMERA = { y: 3.3, z: -8.2, horizon: 0.4 };
const HAND_SIDE = 1.45;
const GOAL_AREA = { half: 2.8, front: 4.4 };
const KEEPER_SIDE = 1.75;
const SETTLING = 0.8;
const PAUSE = { stages: 0.75, balls: 0.75, minutes: 0.4 };
const asked = new URLSearchParams(location.search).get("mode");
const mode = Match.MODES.includes(asked) ? asked : "stages";
const OUTCOMES = {
  goal: "Gol!",
  saved: "Parato! Tira dove il portiere non c'è",
  post: "Palo! Per un soffio",
  bar: "Traversa! Per un soffio",
  wide: "Fuori: resta tra i due pali",
  high: "Alta! Serve meno forza",
  weak: "Troppo piano: serve più forza"
};

const loadPicture = (source) => Object.assign(new Image(), { src: source });
const SCENE = { ratio: 757 / 1300, baseline: 900 / 1300 };
const scenery = loadPicture("art/pitch.webp");
const keeperPictures = { ready: loadPicture("art/keeper-ready.svg"), save: loadPicture("art/keeper-save.svg") };

let match = Match.create(mode, { stage: Math.min(Scoreboard.read().stage, Match.STAGES.length - 1) });
let motion = { ...Match.motion(match) };
let phase = "ready";
let turn = 0;
let charge = 0;
let ball = null;
let flight = 0;
let handX = 0;
let keeperX = 0;
let keeperLift = 0;
let dive = 0;
let netSwing = 0;
let view = { width: 390, height: 634, scale: 1 };

const say = (text) => { messageBox.textContent = text; };
const force = () => { const lap = (charge / CHARGE_SECONDS) % 2; return lap > 1 ? 2 - lap : lap; };
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const aimAhead = () => (handX * (Kick.GOAL.z - CAMERA.z)) / -CAMERA.z;

function followPointer(event) {
  const box = court.getBoundingClientRect();
  const x = (event.clientX - box.left - box.width / 2) * (court.width / box.width);
  handX = clamp((x * -CAMERA.z) / (850 * view.scale), -HAND_SIDE, HAND_SIDE);
}

function moveKeeper(dt) {
  const goal = Match.motion(match);
  ["range", "trick", "pace", "reflex", "leap"].forEach((name) => { motion[name] += (goal[name] - motion[name]) * SETTLING * dt; });
  turn += motion.pace * dt;
  const sway = Math.sin(turn) * (1 - 0.4 * motion.trick) + Math.sin(turn * 2.6) * 0.4 * motion.trick;
  const place = sway * KEEPER_SIDE * motion.range;
  const isWatching = phase === "flying" && !ball.result;
  if (isWatching) {
    const gap = ball.x + (ball.vx * (Kick.KEEPER.z - ball.z)) / Math.max(ball.vz, 1) - place - dive;
    dive += clamp(gap, -motion.reflex * dt, motion.reflex * dt);
  } else if (phase !== "flying") dive -= dive * Math.min(1, 5 * dt);
  const lift = phase === "flying" && ball.y > Kick.KEEPER.height ? motion.leap : 0;
  keeperLift += clamp(lift - keeperLift, -3 * dt, 3 * dt);
  keeperX = clamp(place + dive, -KEEPER_SIDE - 0.3, KEEPER_SIDE + 0.3);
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

function press() {
  if (phase !== "ready" || Match.isOver(match)) return;
  phase = "charging";
  match.isRunning = true;
  charge = 0;
  say("");
}

function release() {
  if (phase !== "charging") return;
  if (charge < 0.12) {
    phase = "ready";
    say("Tieni premuto più a lungo, poi rilascia");
    return;
  }
  ball = Kick.launch(force(), handX, aimAhead());
  flight = 0;
  phase = "flying";
}

function cancelPress() {
  if (phase === "charging") phase = "ready";
}

function settle(outcome) {
  ball.result = outcome;
  ball.decidedAt = flight;
  say(OUTCOMES[outcome]);
  Match.count(match, outcome === "goal");
  if (outcome === "goal") netSwing = 1;
}

function update(dt) {
  moveKeeper(dt);
  Match.tick(match, dt);
  if (Match.isOver(match) && (phase === "ready" || phase === "charging")) endMatch();
  if (phase === "charging") charge += dt;
  netSwing = Math.max(0, netSwing - dt * 1.6);
  if (phase !== "flying") return;
  flight += dt;
  const outcome = Kick.step(ball, keeperX, dt * BALL_PACE, keeperLift);
  if (outcome) settle(outcome);
  if (!ball.result && flight > 2.2) settle("weak");
  if (!ball.result || flight - ball.decidedAt < PAUSE[mode]) return;
  ball = null;
  phase = "ready";
}

function project(x, y, z) {
  const size = (850 * view.scale) / (z - CAMERA.z);
  return { x: view.width / 2 + x * size, y: view.height * CAMERA.horizon - (y - CAMERA.y) * size, size };
}

function trace(points) {
  pen.beginPath();
  points.forEach(([x, y, z]) => { const p = project(x, y, z); pen.lineTo(p.x, p.y); });
}

function line(points, width, color) {
  trace(points);
  pen.lineCap = "round";
  pen.lineJoin = "round";
  pen.lineWidth = width * view.scale;
  pen.strokeStyle = color;
  pen.stroke();
}

function drawField() {
  const { width, height } = view;
  pen.fillStyle = "#6fc044";
  pen.fillRect(0, 0, width, height);
  const { z } = Kick.GOAL;
  const baseline = project(0, 0, z).y;
  const tall = Math.max(width / SCENE.ratio, baseline / SCENE.baseline, (height - baseline) / (1 - SCENE.baseline));
  const wide = tall * SCENE.ratio;
  if (scenery.complete) pen.drawImage(scenery, (width - wide) / 2, baseline - tall * SCENE.baseline, wide, tall);
  const { half, front } = GOAL_AREA;
  line([[-6, 0, z], [6, 0, z]], 4, "#ffffff");
  line([[-half, 0, z], [-half, 0, front], [half, 0, front], [half, 0, z]], 4.5, "#ffffff");
  const spot = project(0, 0, 0);
  pen.beginPath();
  pen.ellipse(spot.x, spot.y, spot.size * 0.13, spot.size * 0.05, 0, 0, 7);
  pen.fillStyle = "#ffffff";
  pen.fill();
}

function drawNet() {
  const { z, half, height, depth } = Kick.GOAL;
  const back = z + depth + Math.sin(netSwing * 14) * 0.25 * netSwing;
  for (let i = 0; i <= 10; i += 1) {
    const x = -half + (half * 2 * i) / 10;
    line([[x, height, z], [x, height, back], [x, 0, back]], 1.5, "#ffffffc0");
  }
  for (let i = 0; i <= 6; i += 1) {
    const y = (height * i) / 6;
    line([[-half, y, z], [-half, y, back], [half, y, back], [half, y, z]], 1.5, "#ffffffc0");
  }
}

function drawFrame() {
  const { z, half, height } = Kick.GOAL;
  const frame = [[-half, 0, z], [-half, height, z], [half, height, z], [half, 0, z]];
  line(frame, 13, INK);
  line(frame, 8, "#ffffff");
}

function drawKeeper() {
  const { height, z } = Kick.KEEPER;
  const { x, y, size } = project(keeperX, 0, z);
  const picture = ball?.result === "saved" ? keeperPictures.save : keeperPictures.ready;
  const unit = (height * size) / 187;
  const step = Math.sin(turn * 9) * motion.range;
  pen.fillStyle = "#23264d40";
  pen.beginPath(); pen.ellipse(x, y, 0.5 * size, 0.09 * size, 0, 0, 7); pen.fill();
  if (!picture.complete) return;
  pen.save();
  pen.translate(x, y - (Math.abs(step) * 0.06 + keeperLift) * size);
  pen.rotate(step * 0.05);
  pen.drawImage(picture, -90 * unit, -208 * unit, 180 * unit, 214 * unit);
  pen.restore();
}

function drawBall({ x, y, z }, roll) {
  const shadow = project(x, 0, z);
  pen.fillStyle = "#23264d40";
  pen.beginPath(); pen.ellipse(shadow.x, shadow.y, Kick.BALL * shadow.size, Kick.BALL * shadow.size * 0.3, 0, 0, 7); pen.fill();
  const p = project(x, y, z);
  const r = Kick.BALL * p.size;
  pen.save();
  pen.translate(p.x, p.y);
  pen.rotate(roll);
  if (Treats.isOn) {
    Treats.meatball(pen, r);
    pen.restore();
    return;
  }
  pen.beginPath(); pen.arc(0, 0, r, 0, 7);
  pen.fillStyle = "#ffffff"; pen.fill();
  pen.save();
  pen.clip();
  pen.fillStyle = INK;
  const patch = (cx, cy, radius, spin) => {
    pen.beginPath();
    for (let i = 0; i < 5; i += 1) pen.lineTo(cx + Math.sin(spin + i * 1.2566) * radius, cy - Math.cos(spin + i * 1.2566) * radius);
    pen.closePath(); pen.fill();
  };
  patch(0, 0, r * 0.36, 0);
  pen.lineWidth = r * 0.07; pen.strokeStyle = INK;
  for (let i = 0; i < 5; i += 1) {
    const angle = i * 1.2566;
    const [dx, dy] = [Math.sin(angle), -Math.cos(angle)];
    pen.beginPath(); pen.moveTo(dx * r * 0.36, dy * r * 0.36); pen.lineTo(dx * r * 0.75, dy * r * 0.75); pen.stroke();
    patch(dx * r, dy * r, r * 0.34, angle + Math.PI);
  }
  pen.restore();
  pen.beginPath(); pen.arc(0, 0, r, 0, 7);
  pen.lineWidth = r * 0.1; pen.strokeStyle = INK; pen.stroke();
  pen.restore();
}

function drawForceRing() {
  if (phase !== "charging") return;
  const { x, y, size } = project(handX, Kick.BALL, 0);
  const radius = Kick.BALL * size + 13 * view.scale;
  const arc = (sweep, color, width) => {
    pen.beginPath(); pen.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + sweep);
    pen.lineWidth = width * view.scale; pen.strokeStyle = color; pen.stroke();
  };
  pen.lineCap = "butt";
  arc(Math.PI * 2, INK, 18);
  arc(Math.PI * 2, "#ffffff", 12);
  arc(Math.PI * 2 * force(), "#e5342b", 12);
}

function draw() {
  const spot = ball ?? { x: handX, y: Kick.BALL, z: 0 };
  const roll = ball ? flight * 7 : 0;
  const isInGoal = ball?.result === "goal";
  const isBehind = ["high", "wide"].includes(ball?.result);
  drawField();
  if (isBehind) drawBall(spot, roll);
  drawNet();
  if (isInGoal) drawBall(spot, roll);
  drawFrame();
  drawKeeper();
  if (!isInGoal && !isBehind) drawBall(spot, roll);
  drawForceRing();
}

function fitCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  court.width = court.clientWidth * ratio;
  court.height = court.clientHeight * ratio;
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
  if (event.code !== "Space" || event.target.closest("button")) return;
  event.preventDefault();
  if (!event.repeat) press();
});
window.addEventListener("keyup", (event) => { if (event.code === "Space" && !event.target.closest("button")) release(); });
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
