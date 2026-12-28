const court = document.getElementById("court");
const pen = court.getContext("2d");
const messageBox = document.getElementById("message");
const INK = "#23264d";
const STEP = 1 / 240;
const CHARGE_SECONDS = 1.25;
const BALL_PACE = 1.2;
const CAMERA = { y: 2.4, z: -6.8, horizon: 0.4 };
const HAND_SIDE = 1.33;
const KEEPER_SIDE = 1.75;
const PACES = { still: 0, slow: 0.8, medium: 1.2, fast: 1.7 };
const totals = { made: 0, tries: 0 };
const HINT = "Sposta la palla, tieni premuto e rilascia: tira dritto!";
const OUTCOMES = {
  goal: "Gol!",
  saved: "Parato! Tira dove il portiere non c'è",
  post: "Palo! Per un soffio",
  bar: "Traversa! Per un soffio",
  wide: "Fuori: resta tra i due pali",
  high: "Alta! Serve meno forza",
  weak: "Troppo piano: serve più forza"
};

let pace = "still";
let phase = "ready";
let turn = 0;
let charge = 0;
let ball = null;
let flight = 0;
let handX = 0;
let keeperX = 0;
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

function showScore() {
  document.getElementById("made").textContent = totals.made;
  document.getElementById("tries").textContent = totals.tries;
}

function press() {
  if (phase !== "ready") return;
  phase = "charging";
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
  totals.tries += 1;
  showScore();
  flight = 0;
  phase = "flying";
}

function cancelPress() {
  if (phase === "charging") phase = "ready";
}

function update(dt) {
  turn += dt * PACES[pace];
  keeperX = Math.sin(turn) * KEEPER_SIDE;
  if (phase === "charging") charge += dt;
  netSwing = Math.max(0, netSwing - dt * 1.6);
  if (phase !== "flying") return;
  flight += dt;
  const outcome = Kick.step(ball, keeperX, dt * BALL_PACE);
  if (outcome) {
    ball.decidedAt = flight;
    say(OUTCOMES[outcome]);
    if (outcome === "goal") {
      totals.made += 1;
      netSwing = 1;
      showScore();
    }
  }
  if (!ball.result && flight > 2.2) {
    ball.result = "weak";
    ball.decidedAt = flight;
    say(OUTCOMES.weak);
  }
  if (!ball.result || flight - ball.decidedAt < 0.75) return;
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
  const { width, height, scale } = view;
  pen.fillStyle = "#4fbfe6";
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = "#ffffff";
  [[0.2, 0.08, 26], [0.27, 0.06, 34], [0.35, 0.085, 24], [0.75, 0.125, 24], [0.83, 0.105, 32]].forEach(([x, y, r]) => {
    pen.beginPath(); pen.arc(width * x, height * y, r * scale, 0, 7); pen.fill();
  });
  const back = project(0, 0, 13);
  [["#ff9d6c", 0, 150], ["#ffdf85", 0.2, 115], ["#f9a8c9", 0.38, 170], ["#8fd3c7", 0.6, 125], ["#c3a6f0", 0.78, 160]].forEach(([color, left, tall]) => {
    pen.fillStyle = color;
    pen.fillRect(width * left, back.y - tall * scale, width * 0.24, tall * scale);
  });
  pen.fillStyle = "#7ccf4f";
  pen.fillRect(0, back.y - 16 * scale, width, height);
  pen.fillStyle = "#6fc044";
  [[-1.2, 0.6], [2.4, 4.2], [6, 7.8]].forEach(([near, far]) => {
    const top = project(0, 0, far).y;
    pen.fillRect(0, top, width, project(0, 0, near).y - top);
  });
  const { z } = Kick.GOAL;
  line([[-6, 0, z], [6, 0, z]], 4, "#ffffff");
  line([[-3.3, 0, z], [-3.3, 0, 4], [3.3, 0, 4], [3.3, 0, z]], 4, "#ffffff");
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
  const isCatching = ball && ball.result === "saved";
  const lift = isCatching ? 0.35 : 0;
  const at = (dx, dy) => [x + dx * size, y - dy * size];
  const limb = (points, width, color) => {
    pen.lineCap = "round";
    pen.lineJoin = "round";
    [[width * size + 5 * view.scale, INK], [width * size, color]].forEach(([thick, paint]) => {
      pen.beginPath();
      points.forEach((point) => pen.lineTo(...at(...point)));
      pen.lineWidth = thick; pen.strokeStyle = paint; pen.stroke();
    });
  };
  const disc = (dx, dy, radius, color) => {
    pen.beginPath(); pen.arc(...at(dx, dy), radius * size, 0, 7);
    pen.fillStyle = color; pen.fill();
    pen.lineWidth = 2.5 * view.scale; pen.strokeStyle = INK; pen.stroke();
  };
  pen.fillStyle = "#23264d40";
  pen.beginPath(); pen.ellipse(x, y, 0.55 * size, 0.1 * size, 0, 0, 7); pen.fill();
  const stride = Math.sin(turn * 9) * 0.07 * (PACES[pace] ? 1 : 0);
  limb([[-0.14, 0.7], [-0.2 - stride, 0.08]], 0.17, "#6a48b8");
  limb([[0.14, 0.7], [0.2 + stride, 0.08]], 0.17, "#6a48b8");
  limb([[-0.22, 1.12], [-0.5, 1.2 + lift]], 0.15, "#ffc629");
  limb([[0.22, 1.12], [0.5, 1.2 + lift]], 0.15, "#ffc629");
  limb([[0, 1.05], [0, 0.78]], 0.5, "#ffc629");
  disc(-0.54, 1.24 + lift, 0.13, "#ffffff");
  disc(0.54, 1.24 + lift, 0.13, "#ffffff");
  disc(0, height - 0.32, 0.31, "#f2b98c");
  pen.beginPath(); pen.arc(...at(0, height - 0.32), 0.31 * size, Math.PI, 0); pen.closePath();
  pen.fillStyle = "#e5342b"; pen.fill(); pen.stroke();
  pen.fillStyle = INK;
  [-0.11, 0.11].forEach((side) => { pen.beginPath(); pen.arc(...at(side, height - 0.4), 0.04 * size, 0, 7); pen.fill(); });
  pen.beginPath(); pen.arc(...at(0, height - 0.44), 0.09 * size, 0.2, Math.PI - 0.2); pen.lineWidth = 2 * view.scale; pen.stroke();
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

const paceButtons = document.querySelectorAll("#keeper-pace button");
function showPace() {
  paceButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.value === pace)));
}

paceButtons.forEach((button) => button.addEventListener("click", () => {
  pace = button.dataset.value;
  phase = "ready";
  ball = null;
  turn = 0;
  say(HINT);
  showPace();
  court.focus({ preventScroll: true });
}));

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
  draw();
  requestAnimationFrame(frame);
}
fitCanvas();
showPace();
showScore();
say(HINT);
requestAnimationFrame(frame);
