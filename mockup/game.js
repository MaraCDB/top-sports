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
const PACES = { slow: 0.55, medium: 0.75, fast: 1 };
const HOOP_HEIGHT = 2.5;
const FLOOR = { baseline: 5.5, keyHalf: 0.75, keyEnd: 3.3, arcSide: 1.6, arcStart: 4.3, arcDepth: 2.05 };
const REACH = { side: 0.8, height: 0.2 };
const options = { motion: "still", pace: "slow" };
const totals = { made: 0, tries: 0 };
const HINTS = {
  still: "Metti la palla sotto il canestro, tieni premuto e rilascia!",
  vertical: "Canestro più alto, un po' più di forza",
  sideways: "Metti la palla un po' avanti: il canestro arriva",
  both: "Metti la palla un po' avanti: il canestro arriva"
};

let phase = "ready";
let clock = 0;
let charge = 0;
let ball = null;
let flight = 0;
let hand = { ...Shot.START };
let netSwing = 0;
let hoop = { x: 0, y: HOOP_HEIGHT };
let view = { width: 390, height: 640, scale: 1 };

const say = (text) => { messageBox.textContent = text; };
const force = () => { const lap = (charge / CHARGE_SECONDS) % 2; return lap > 1 ? 2 - lap : lap; };
const hoopAt = (time) => {
  const moves = (name) => options.motion === name || options.motion === "both";
  const turn = time * PACES[options.pace];
  return { x: moves("sideways") ? Math.sin(turn) * REACH.side : 0, y: moves("vertical") ? HOOP_HEIGHT + Math.sin(turn * 0.75) * REACH.height : HOOP_HEIGHT };
};
const hoopOnArrival = () => hoopAt(clock + Shot.travelTime(hoop.y, hand.y) / BALL_PACE);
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

function showScore() {
  const { made, tries } = totals;
  document.getElementById("made").textContent = made;
  document.getElementById("tries").textContent = tries;
}

function moveHoop(dt) {
  clock += dt;
  hoop = hoopAt(clock);
}

function beginCharge() {
  phase = "charging";
  charge = 0;
  say("");
}

function shoot() {
  const target = hoopOnArrival();
  ball = Shot.launch(force(), target, hand, aimAhead());
  ball.aim = { level: force(), gap: force() - findZone(), offset: target.x - aimAhead() };
  totals.tries += 1;
  showScore();
  flight = 0;
  phase = "flying";
}

function explainMiss({ gap, offset }) {
  if (Math.abs(offset) > 0.42) return `Il canestro era più a ${offset > 0 ? "destra" : "sinistra"}`;
  if (Math.abs(gap) < ZONE_HALF + 0.03) return "Per un soffio!";
  return gap < 0 ? "Corto: serve più forza" : "Lungo: serve meno forza";
}

function press() {
  if (phase === "ready") beginCharge();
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

function update(dt) {
  moveHoop(dt);
  if (phase === "charging") charge += dt;
  netSwing = Math.max(0, netSwing - dt * 1.6);
  if (phase !== "flying") return;
  flight += dt;
  if (Shot.step(ball, hoop, dt * BALL_PACE)) {
    totals.made += 1;
    netSwing = 1;
    showScore();
    say(ball.touched ? "Canestro!" : "Canestro pulito!");
  }
  const isOver = ball.scored ? ball.y < 0.4 : flight > 1.7;
  if (!isOver) return;
  if (!ball.scored) say(explainMiss(ball.aim));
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

function floorArc(centerZ, radiusX, radiusZ, from, to) {
  return Array.from({ length: 41 }, (_, i) => {
    const angle = from + ((to - from) * i) / 40;
    return [Math.cos(angle) * radiusX, 0, centerZ + Math.sin(angle) * radiusZ];
  });
}

function floorLine(points) {
  pen.beginPath();
  points.forEach(([x, y, z]) => { const p = project(x, y, z); pen.lineTo(p.x, p.y); });
  pen.lineWidth = 5 * view.scale;
  pen.lineJoin = "round";
  pen.strokeStyle = "#ffffff";
  pen.stroke();
}

function drawCourtLines() {
  const { baseline, keyHalf, keyEnd, arcSide, arcStart, arcDepth } = FLOOR;
  const key = [[-keyHalf, 0, baseline], [-keyHalf, 0, keyEnd], [keyHalf, 0, keyEnd], [keyHalf, 0, baseline]];
  shape(key, "#3f7fc4");
  floorLine([[-2.4, 0, baseline], [2.4, 0, baseline]]);
  floorLine(key);
  floorLine(floorArc(keyEnd, keyHalf, keyHalf * 0.8, Math.PI, Math.PI * 2));
  floorLine([[-arcSide, 0, baseline], ...floorArc(arcStart, arcSide, arcDepth, Math.PI, Math.PI * 2), [arcSide, 0, baseline]]);
}

function drawCourt() {
  const { width, height, scale } = view;
  pen.fillStyle = "#4fbfe6";
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = "#ffffff";
  [[0.2, 0.08, 26], [0.27, 0.06, 34], [0.35, 0.085, 24], [0.75, 0.125, 24], [0.83, 0.105, 32]].forEach(([x, y, r]) => {
    pen.beginPath(); pen.arc(width * x, height * y, r * scale, 0, 7); pen.fill();
  });
  const back = project(0, 0, 9);
  const houses = [["#ff9d6c", 0, 130], ["#ffdf85", 0.2, 95], ["#f9a8c9", 0.38, 150], ["#8fd3c7", 0.6, 105], ["#c3a6f0", 0.78, 140]];
  houses.forEach(([color, left, tall]) => {
    pen.fillStyle = color;
    pen.fillRect(width * left, back.y - tall * scale, width * 0.24, tall * scale);
    pen.fillStyle = "#ffffffb0";
    for (let row = 0; row < 2; row += 1) for (let column = 0; column < 2; column += 1) pen.fillRect(width * (left + 0.045 + column * 0.09), back.y - (tall - 18 - row * 34) * scale, width * 0.05, 18 * scale);
  });
  pen.fillStyle = "#7ccf4f";
  pen.fillRect(0, back.y - 14 * scale, width, height);
  shape([[-2.4, 0, -1.6], [2.4, 0, -1.6], [2.4, 0, 6.2], [-2.4, 0, 6.2]], "#e98a4b", 3);
  drawCourtLines();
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

function draw() {
  drawCourt();
  drawHoopBack();
  drawRim(0, Math.PI);
  const isInNet = ball && ball.y < hoop.y && ball.z > Shot.HOOP_Z - Shot.RIM;
  const spot = ball ?? hand;
  if (isInNet) drawBall(spot, flight * 5);
  drawNet();
  drawRim(Math.PI, Math.PI * 2);
  if (!isInNet) drawBall(spot, flight * 5 * (ball ? 1 : 0));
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

function showOptions() {
  document.querySelectorAll(".row button").forEach((button) => {
    button.setAttribute("aria-pressed", String(options[button.parentElement.dataset.option] === button.dataset.value));
  });
  showScore();
}

document.querySelectorAll(".row button").forEach((button) => button.addEventListener("click", () => {
  options[button.parentElement.dataset.option] = button.dataset.value;
  phase = "ready";
  ball = null;
  clock = 0;
  say(HINTS[options.motion]);
  showOptions();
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
showOptions();
say(HINTS.still);
requestAnimationFrame(frame);
