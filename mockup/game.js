const court = document.getElementById("court");
const pen = court.getContext("2d");
const messageBox = document.getElementById("message");
const INK = "#23264d";
const STEP = 1 / 240;
const CHARGE_SECONDS = 1.25;
const ZONE_HALF = 0.12;
const ZONE_SHIFT = 0.075;
const CAMERA = { y: 2.1, z: -3.2 };
const BALL_PACE = 1.4;
const PACES = { slow: 0.6, medium: 0.9, fast: 1.3 };
const options = { motion: "still", pace: "slow" };
const totals = { made: 0, tries: 0 };
const HINTS = {
  still: "Tieni premuto: la forza sale. Rilascia sulla stella!",
  vertical: "Segui la stella: si sposta con il canestro",
  sideways: "Tira un po' prima che il canestro arrivi al centro",
  both: "Stella e canestro si muovono: tira d'anticipo"
};

let phase = "ready";
let clock = 0;
let charge = 0;
let ball = null;
let flight = 0;
let netSwing = 0;
let hoop = { x: 0, y: 3 };
let view = { width: 390, height: 640, scale: 1 };

const say = (text) => { messageBox.textContent = text; };
const force = () => { const lap = (charge / CHARGE_SECONDS) % 2; return lap > 1 ? 2 - lap : lap; };
const hoopAt = (time) => {
  const moves = (name) => options.motion === name || options.motion === "both";
  const turn = time * PACES[options.pace];
  return { x: moves("sideways") ? Math.sin(turn) * 0.95 : 0, y: moves("vertical") ? 3 + Math.sin(turn * 0.75) * 0.42 : 3 };
};
const hoopOnArrival = () => hoopAt(clock + Shot.travelTime(hoop.y) / BALL_PACE);
const findZone = () => Shot.perfectForce(hoopOnArrival().y) + ZONE_SHIFT;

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
  ball = Shot.launch(force(), target);
  ball.aim = { level: force(), gap: force() - findZone(), late: target.x * Math.sign(target.x - hoop.x) };
  totals.tries += 1;
  showScore();
  flight = 0;
  phase = "flying";
}

function explainMiss({ gap, late }) {
  if (Math.abs(late) > 0.3) return late > 0 ? "Tardi: il canestro era già passato" : "Presto: il canestro non era ancora arrivato";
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

function drawCourt() {
  const { width, height, scale } = view;
  pen.fillStyle = "#4fbfe6";
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = "#ffffff";
  [[0.2, 0.16, 26], [0.27, 0.14, 34], [0.35, 0.165, 24], [0.75, 0.24, 24], [0.83, 0.22, 32]].forEach(([x, y, r]) => {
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
  shape([[-0.8, 0, 1.2], [0.8, 0, 1.2], [0.8, 0, 5], [-0.8, 0, 5]], "#d9713a");
  pen.fillStyle = "#ffffff";
  for (let z = 0.6; z < 4.2; z += 0.5) shape([[-0.045, 0, z], [0.045, 0, z], [0.045, 0, z + 0.25], [-0.045, 0, z + 0.25]], "#ffffff");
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

function drawStar(x, y, r) {
  pen.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const reach = i % 2 ? r * 0.45 : r;
    pen.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  pen.closePath();
  pen.fillStyle = "#ffc629"; pen.fill();
  pen.lineWidth = 2.5 * view.scale; pen.strokeStyle = INK; pen.stroke();
}

function drawForceBar() {
  const { width, height, scale } = view;
  const tall = 230 * scale;
  const wide = 34 * scale;
  const left = width / 2 + 116 * scale;
  const bottom = height - 24 * scale;
  const zone = findZone();
  pen.lineWidth = 4 * scale;
  pen.strokeStyle = INK;
  pen.fillStyle = "#ffffff";
  pen.beginPath(); pen.roundRect(left, bottom - tall, wide, tall, 12 * scale); pen.fill();
  pen.fillStyle = "#7ccf4f";
  pen.fillRect(left, bottom - tall * (zone + ZONE_HALF), wide, tall * ZONE_HALF * 2);
  if (phase === "charging" || phase === "flying") {
    const level = phase === "charging" ? force() : ball.aim.level;
    pen.fillStyle = "#e5342b99";
    pen.fillRect(left, bottom - tall * level, wide, tall * level);
    pen.fillStyle = INK;
    pen.fillRect(left - 10 * scale, bottom - tall * level - 3 * scale, wide + 20 * scale, 6 * scale);
  }
  pen.beginPath(); pen.roundRect(left, bottom - tall, wide, tall, 12 * scale); pen.stroke();
  [-ZONE_HALF, ZONE_HALF].forEach((edge) => {
    pen.beginPath(); pen.moveTo(left, bottom - tall * (zone + edge)); pen.lineTo(left + wide, bottom - tall * (zone + edge)); pen.stroke();
  });
  drawStar(left + wide + 18 * scale, bottom - tall * zone, 13 * scale);
}

function draw() {
  drawCourt();
  drawHoopBack();
  drawRim(0, Math.PI);
  const isInNet = ball && ball.y < hoop.y && ball.z > Shot.HOOP_Z - Shot.RIM;
  const spot = ball ?? Shot.START;
  if (isInNet) drawBall(spot, flight * 5);
  drawNet();
  drawRim(Math.PI, Math.PI * 2);
  if (!isInNet) drawBall(spot, flight * 5 * (ball ? 1 : 0));
  drawForceBar();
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
  press();
});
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
