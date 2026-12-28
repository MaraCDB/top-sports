const track = document.getElementById("court");
const pen = track.getContext("2d");
const messageBox = document.getElementById("message");
const INK = "#23264d";
const STEP = 1 / 240;
const CHEER_SECONDS = 1.1;
const asked = new URLSearchParams(location.search).get("mode");
const mode = Match.MODES.includes(asked) ? asked : "stages";
const RUNNER = { x: 96, cellWidth: 240, cellHeight: 264, scale: 0.46, centre: 120, sole: 242, stride: 118 };
const FRAMES = { up: 8, down: 9, stumble: 10, ready: 12, happy: 13 };
const GROUND = { wall: 440, track: 470, feet: 545, end: 582 };
const RIVAL = { feet: 499, scale: 0.8, shift: 40, clearance: 14, run: 48 };
const BOOST_SECONDS = 0.8;
const SUPER_STRENGTH = 0.65;
const SCENE = { width: 757, wall: 824, drift: 0.35 };
const HINT = "Tocca per partire, poi tocca per saltare. Tieni premuto: salto più lungo!";
const HITS = {
  cone: "Ops, il cono! Continua a correre",
  hurdle: "Ops, l'ostacolo! Continua a correre",
  tyres: Treats.isOn ? "Patatrac! Per la coppa tieni premuto" : "Patatrac! Per le gomme tieni premuto",
  puddle: Treats.isOn ? "Splash! Per il gelato sciolto tieni premuto" : "Splash! Per le pozzanghere tieni premuto",
  banana: "Che scivolone! Su, si riparte"
};
const messageFor = (hit) => (hit.kind === "surprise" ? Surprises.MESSAGES[hit.who] : HITS[hit.kind]);
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

const loadPicture = (source) => Object.assign(new Image(), { src: source });
const sky = loadPicture("art/park-sky.webp");
const town = loadPicture("art/park-town.webp");
const runnerSheet = loadPicture("art/runner.webp");

let match = Match.create(mode, { stage: Math.min(Scoreboard.read().stage, Match.STAGES.length - 1) });
let { race } = match;
let phase = "ready";
let cheeredFor = 0;
let view = { width: 390, height: 634, scale: 1 };

const say = (text) => { messageBox.textContent = text; };

function startMatch(settings) {
  match = Match.create(mode, settings);
  race = match.race;
  phase = "ready";
  say({ stages: Match.STAGES[match.stage].hint, race: race.rival && Sport.raceHint(race), minutes: HINT }[mode]);
  track.focus({ preventScroll: true });
}

function chooseDifficulty() {
  phase = "asking";
  Scoreboard.askDifficulty(mode, (difficulty) => startMatch({ difficulty }));
}

function chooseStart() {
  if (match.stage === 0) {
    startMatch();
    return;
  }
  phase = "asking";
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
  if (phase === "ready") {
    phase = "running";
    say("Via!");
    return;
  }
  if (phase === "running") Run.press(race);
}

function release() { Run.release(race); }

function update(dt) {
  if (phase === "cheering") {
    cheeredFor += dt;
    if (cheeredFor >= CHEER_SECONDS) endMatch();
    return;
  }
  if (phase !== "running") return;
  const hit = Run.step(race, dt);
  Match.tick(match);
  if (hit) say(messageFor(hit));
  if (!Match.isOver(match)) return;
  phase = "cheering";
  cheeredFor = 0;
  race.y = 0;
  say({ stages: "Traguardo!", race: race.rival && Sport.placing(race), minutes: "Tempo scaduto!" }[mode]);
}

function shape(fill, trace, width = 3) {
  pen.beginPath();
  trace();
  pen.fillStyle = fill;
  pen.fill();
  if (!width) return;
  pen.lineWidth = width;
  pen.strokeStyle = INK;
  pen.stroke();
}
const box = (x, y, width, height, radius, fill) => shape(fill, () => pen.roundRect(x, y, width, height, radius));
const oval = (x, y, rx, ry, fill, width) => shape(fill, () => pen.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2), width);

const DRAWINGS = {
  cone(width, height) {
    shape("#ff7a2f", () => { pen.moveTo(-8, -5); pen.lineTo(-3, -height); pen.lineTo(3, -height); pen.lineTo(8, -5); pen.closePath(); });
    shape("#ffffff", () => { pen.moveTo(-6.5, -12); pen.lineTo(-5, -20); pen.lineTo(5, -20); pen.lineTo(6.5, -12); pen.closePath(); }, 2);
    box(-width / 2, -6, width, 6, 2, "#ff7a2f");
  },
  hurdle(width, height) {
    box(-5, -height + 6, 5, height - 6, 1, "#8f98b8");
    box(-12, -5, 24, 5, 2, "#8f98b8");
    box(-9, -height, 18, 15, 3, "#ffffff");
    shape("#ee3b2b", () => pen.rect(-3, -height + 1.5, 6, 12), 0);
  },
  tyres(width, height) {
    const thick = height / 4;
    [0, 1, 2, 3].forEach((index) => {
      const shift = index % 2 ? 2 : -2;
      box(shift - width / 2, -thick * (index + 1), width, thick, 8, index % 2 ? "#5a6080" : "#474c6b");
      shape("#ffc629", () => pen.rect(shift - width / 2 + 9, -thick * (index + 1) + thick / 2 - 2, width - 18, 4), 0);
    });
  }
};

const PEEL = [
  ["#ffd23f", "M-6-30C-34-34-70-14-84 8Q-78 18-68 12C-50 0-32-4-14-2Z"],
  ["#ffd23f", "M6-30C34-34 70-14 84 8Q78 18 68 12C50 0 32-4 14-2Z"],
  ["#fff3b8", "M-16-26C-34-8-34 12-26 26Q-14 30-10 20C-8 8-2 0 4-8Z"],
  ["#ffe27a", "M16-26C34-8 34 12 26 26Q14 30 10 20C8 8 2 0-4-8Z"],
  ["#ffd23f", "M-18-22Q-14-44-6-56L8-56Q14-42 18-22Q0-10-18-22Z"],
  ["#8a5a3c", "M-7-54L-5-68L8-68L9-54Z"]
].map(([fill, outline]) => ({ fill, outline: new Path2D(outline) }));

function drawPeel(x, y, angle = 0) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(angle);
  pen.scale(0.32, 0.32);
  pen.lineJoin = "round";
  pen.lineWidth = 8;
  pen.strokeStyle = INK;
  PEEL.forEach(({ fill, outline }) => {
    pen.fillStyle = fill;
    pen.fill(outline);
    pen.stroke(outline);
  });
  pen.restore();
}

function drawObstacle(obstacle, screenX) {
  if (obstacle.kind === "banana") {
    if (obstacle.hitAt === null) drawPeel(screenX + obstacle.width / 2, GROUND.feet - 5);
    return;
  }
  if (obstacle.kind === "surprise") {
    const sinceHit = obstacle.hitAt === null ? null : race.time - obstacle.hitAt;
    Surprises.drawCrossing(pen, obstacle, { distance: screenX + obstacle.width / 2 - RUNNER.x, runnerX: RUNNER.x, feet: GROUND.feet, time: race.time, sinceHit });
    return;
  }
  const fallen = obstacle.hitAt === null ? 0 : Math.min(1, (race.time - obstacle.hitAt) / 0.3);
  if (obstacle.kind === "puddle") {
    const middle = screenX + obstacle.width / 2;
    if (Treats.isOn) {
      pen.save();
      pen.translate(middle, GROUND.feet);
      Treats.melted(pen, obstacle.width);
      pen.restore();
      return;
    }
    oval(middle, GROUND.feet, obstacle.width / 2, 13, "#3f9fe0");
    oval(middle - obstacle.width * 0.12, GROUND.feet - 3, obstacle.width * 0.27, 4, "#a9dcff", 0);
    return;
  }
  pen.save();
  oval(screenX + obstacle.width / 2, GROUND.feet + 1, obstacle.width * 0.65, 5, "#23264d33", 0);
  pen.translate(screenX + obstacle.width / 2 + fallen * 22, GROUND.feet - Math.sin(fallen * Math.PI) * 14);
  if (obstacle.kind === "tyres" && fallen && Treats.isOn) Treats.spill(pen, obstacle.width, obstacle.height, fallen);
  else if (obstacle.kind === "tyres" && fallen) {
    const thick = obstacle.height / 4;
    [0, 1, 2, 3].forEach((index) => {
      const reach = (index - 1.2) * 27 * fallen;
      const height = thick / 2 + 6 + index * thick * (1 - fallen);
      oval(reach, -height, 15, 15, index % 2 ? "#5a6080" : "#474c6b");
      oval(reach, -height, 6, 6, "#ffc629");
    });
  } else {
    pen.rotate(fallen * Math.PI / 2);
    if (Treats.isOn) Treats.ICES[obstacle.kind](pen, obstacle.width, obstacle.height);
    else DRAWINGS[obstacle.kind](obstacle.width, obstacle.height);
  }
  pen.restore();
}

function drawSplash() {
  const splash = race.obstacles.find((obstacle) => obstacle.kind === "puddle" && obstacle.hitAt !== null && race.time - obstacle.hitAt < 0.5);
  if (!splash) return;
  const age = race.time - splash.hitAt;
  [-70, -42, -15, 18, 45, 74].forEach((side, index) => {
    const rise = (150 + (index % 3) * 45) * age - 420 * age * age;
    oval(RUNNER.x + side * age * 1.8, GROUND.feet - 8 - Math.max(0, rise), 5, 6, Treats.isOn ? Treats.MELTED[index % Treats.MELTED.length] : "#5fb8f2", 2);
  });
}

function drawFlag(screenX) {
  box(screenX - 3, 330, 7, GROUND.feet - 330, 3, "#ffffff");
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 6; column += 1) shape((row + column) % 2 ? INK : "#ffffff", () => pen.rect(screenX + 4 + column * 13, 334 + row * 13, 13, 13), 0);
  }
  shape("transparent", () => pen.rect(screenX + 4, 334, 78, 52));
}

function drawScenery(width, top) {
  if (!sky.naturalWidth || !town.naturalWidth) return;
  const scale = GROUND.wall / SCENE.wall;
  const tile = SCENE.width * scale;
  const offset = calm.matches ? 0 : race.x * SCENE.drift;
  pen.drawImage(sky, 0, 0, Math.max(width, tile), GROUND.wall);
  for (let index = Math.floor(offset / tile); index * tile - offset < width; index += 1) {
    pen.save();
    pen.translate(index * tile - offset, 0);
    if (index % 2) { pen.translate(tile, 0); pen.scale(-1, 1); }
    pen.drawImage(town, 0, 0, tile + 0.6, GROUND.wall);
    pen.restore();
  }
  pen.fillStyle = "#4bbde8";
  pen.fillRect(0, -top, width, top + 0.5);
}

function drawTrack(width, bottom) {
  pen.fillStyle = "#6bbf3e";
  pen.fillRect(0, GROUND.wall, width, bottom - GROUND.wall);
  pen.fillStyle = "#e2794f";
  pen.fillRect(0, GROUND.track, width, GROUND.end - GROUND.track);
  pen.fillStyle = "#ffffff";
  [GROUND.track, 506, GROUND.end - 5].forEach((y) => pen.fillRect(0, y, width, 5));
  const gap = 130;
  pen.fillStyle = "#cf6740";
  for (let x = -(race.x % gap); x < width; x += gap) {
    pen.fillRect(x, 488, 34, 4);
    pen.fillRect(x + 60, 562, 44, 5);
  }
}

function currentFrame() {
  if (phase === "ready" || phase === "asking") return FRAMES.ready;
  if (phase === "cheering" || phase === "over") return FRAMES.happy;
  const sinceStumble = race.time - race.stumbledAt;
  if (sinceStumble < Run.STUMBLE.seconds * 0.75) return FRAMES.stumble + (calm.matches ? 0 : Math.floor(sinceStumble / 0.14) % 2);
  if (race.y > 0) return race.vy > 0 ? FRAMES.up : FRAMES.down;
  return Math.floor((race.x / RUNNER.stride) * 8) % 8;
}

const SEAT = { crown: 46, waist: 188, drop: 40, head: { x: 10, y: -68 } };

function drawFrame(frame, top = 0, bottom = RUNNER.cellHeight) {
  const { cellWidth, centre, sole, scale } = RUNNER;
  pen.drawImage(runnerSheet, frame * cellWidth, top, cellWidth, bottom - top, -centre * scale, (top - sole) * scale, cellWidth * scale, (bottom - top) * scale);
}

function drawLeg(points, shoe) {
  const trace = () => { pen.beginPath(); points.forEach(([x, y]) => pen.lineTo(x, y)); };
  pen.lineCap = "round";
  pen.lineJoin = "round";
  [[INK, 14], ["#b0703f", 8]].forEach(([color, width]) => {
    trace();
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.stroke();
  });
  const [x, y] = points[points.length - 1];
  pen.save();
  pen.translate(x, y);
  pen.rotate(shoe);
  box(-5, -13, 11, 20, 5, "#ffffff");
  pen.restore();
}

function drawSeated() {
  drawLeg([[4, -11], [24, -13], [40, -9]], 0.25);
  drawLeg([[4, -8], [22, -7], [42, -5]], -0.1);
  box(-12, -17, 32, 17, 8, "#ee5a35");
  pen.save();
  pen.translate(0, SEAT.drop * RUNNER.scale);
  drawFrame(FRAMES.stumble + 1, SEAT.crown, SEAT.waist);
  pen.restore();
}

const flight = (from, to, along, rise) => from + (to - from) * along - Math.sin(along * Math.PI) * rise;

function drawSlip({ part, along }) {
  const { x } = RUNNER;
  const { feet } = GROUND;
  const head = { x: x + SEAT.head.x, y: feet + SEAT.head.y };
  oval(x, feet + 1, part === "rise" ? 25 : 34, 6, "#23264d44", 0);
  if (part === "slide") drawPeel(x + 26, feet - 1);
  pen.save();
  pen.translate(x, feet);
  if (part === "slide") {
    const lean = calm.matches ? 0.3 : Math.min(1, along / 0.2) * 0.62 + Math.sin(along * 18) * 0.06;
    pen.translate(26 * Math.min(1, along / 0.2), -9);
    pen.rotate(-lean);
    drawFrame(FRAMES.happy);
  } else if (part === "sit") drawSeated();
  else drawFrame(FRAMES.stumble + 1);
  pen.restore();
  const fallen = calm.matches ? 1 : Math.min(1, along / 0.6);
  if (part === "sit") drawPeel(flight(x + 26, head.x, fallen, 0), flight(feet - 1, head.y, fallen, 40), fallen * Math.PI * 2);
  if (part === "rise" && !calm.matches) drawPeel(head.x - along * 190, flight(head.y, feet - 30, along, 60), -along * 7);
}

function drawRunner() {
  const slip = phase === "running" ? Run.slipOf(race) : null;
  if (slip && runnerSheet.naturalWidth) {
    drawSlip(slip);
    return;
  }
  oval(RUNNER.x, GROUND.feet + 1, 25 - Math.min(12, race.y * 0.11), 6, "#23264d44", 0);
  if (!runnerSheet.complete || !runnerSheet.naturalWidth) return;
  const { cellWidth, cellHeight, scale, centre, sole } = RUNNER;
  pen.drawImage(runnerSheet, currentFrame() * cellWidth, 0, cellWidth, cellHeight, RUNNER.x - centre * scale, GROUND.feet - race.y - sole * scale, cellWidth * scale, cellHeight * scale);
}

function drawStreaks() {
  const isSliding = Run.slipOf(race)?.part === "slide";
  if (calm.matches || (race.boost < 0.02 && !isSliding) || phase !== "running") return;
  const strength = isSliding ? 0.35 : race.boost;
  const count = Math.min(5, Math.ceil(strength / 0.07));
  pen.lineCap = "round";
  for (let index = 0; index < count; index += 1) {
    const length = 18 + strength * 60;
    const right = RUNNER.x - 34 - ((race.x * 0.6 + index * 23) % 26);
    const y = GROUND.feet - race.y - 16 - index * 18;
    pen.beginPath();
    pen.moveTo(right, y);
    pen.lineTo(right - length, y);
    pen.strokeStyle = INK;
    pen.lineWidth = 8;
    pen.stroke();
    pen.strokeStyle = "#ffd23f";
    pen.lineWidth = 4;
    pen.stroke();
  }
}

function drawOutlined(text, x, y, size, fill) {
  pen.font = `${size}px "Bagel Fat One", sans-serif`;
  pen.textAlign = "center";
  pen.lineJoin = "round";
  pen.lineWidth = 6;
  pen.strokeStyle = INK;
  pen.strokeText(text, x, y);
  pen.fillStyle = fill;
  pen.fillText(text, x, y);
}

function drawBoost() {
  const age = race.boosted ? race.time - race.boosted.at : Infinity;
  if (age > BOOST_SECONDS || phase !== "running") return;
  const isSuper = race.boosted.strength > SUPER_STRENGTH;
  const rise = calm.matches ? 0 : age * 26;
  drawOutlined(isSuper ? "Super scatto!" : "Scatto!", RUNNER.x + 34, 392 - rise, isSuper ? 30 : 23, isSuper ? "#ffd23f" : "#ffffff");
}

const inRivalLane = (obstacle) => (obstacle.kind === "surprise" ? { ...obstacle, kind: "hurdle", width: 18, height: 44, hitAt: null } : { ...obstacle, hitAt: null });
const middleInRivalLane = ({ x, width }) => x + width / 2 + RIVAL.shift;

function drawRivalLane(toScreen, width) {
  race.obstacles.forEach((obstacle) => {
    const middle = toScreen(middleInRivalLane(obstacle));
    if (middle < -120 || middle > width + 120) return;
    const twin = inRivalLane(obstacle);
    pen.save();
    pen.translate(middle, RIVAL.feet);
    pen.scale(RIVAL.scale, RIVAL.scale);
    pen.translate(0, -GROUND.feet);
    drawObstacle(twin, -twin.width / 2);
    pen.restore();
  });
}

function drawRival(toScreen) {
  const { x: place, who } = race.rival;
  const jump = race.obstacles.map((obstacle) => {
    const { width, height } = inRivalLane(obstacle);
    return { reach: (place - middleInRivalLane(obstacle)) / (width * RIVAL.scale / 2 + RIVAL.run), top: height * RIVAL.scale + RIVAL.clearance };
  }).find(({ reach }) => Math.abs(reach) < 1);
  Surprises.drawRunningPet(pen, who, { x: toScreen(place), feet: RIVAL.feet, lift: jump ? (1 - jump.reach ** 4) * jump.top : 0, time: race.time, isRunning: phase === "running" && place < race.finish });
}

function drawProgress(width, top) {
  const unit = view.width / track.clientWidth / view.scale;
  const y = -top + 114 * unit;
  const left = 34 * unit;
  const length = width - 80 * unit;
  const along = (x) => left + Math.max(0, Math.min(1, x / race.finish)) * length;
  box(left, y - 4 * unit, length, 8 * unit, 4 * unit, "#ffffff");
  [0, 1, 2, 3].forEach((index) => shape(index % 3 ? INK : "#ffffff", () => pen.rect(left + length + (8 + index % 2 * 7) * unit, y + (Math.floor(index / 2) * 7 - 7) * unit, 7 * unit, 7 * unit), 1));
  Surprises.drawRunningPet(pen, race.rival.who, { x: along(race.rival.x), feet: y - 3 * unit, lift: 0, time: 0, isRunning: false, height: 27 * unit });
  if (!runnerSheet.naturalWidth) return;
  const { cellWidth, cellHeight } = RUNNER;
  const height = 36 * unit;
  const across = height * cellWidth / cellHeight;
  pen.drawImage(runnerSheet, FRAMES.ready * cellWidth, 0, cellWidth, cellHeight, along(race.x) - across / 2, y + 2 * unit, across, height);
}

const hasPassed = (obstacle, screenX) => obstacle.kind === "surprise" && screenX + obstacle.width < RUNNER.x;

function draw() {
  const width = view.width / view.scale;
  const height = view.height / view.scale;
  const top = Math.max(0, height - 634);
  pen.setTransform(view.scale, 0, 0, view.scale, 0, (height - 634) * view.scale);
  drawScenery(width, top);
  drawTrack(width, 634);
  if (!calm.matches && phase === "running") Surprises.drawFlyer(pen, race.time, width);
  const toScreen = (x) => x - race.x + RUNNER.x;
  if (toScreen(race.finish) < width + 20) drawFlag(toScreen(race.finish));
  const drawNear = (isPassed) => race.obstacles.forEach((obstacle) => {
    const screenX = toScreen(obstacle.x);
    if (screenX < width + 20 && screenX + obstacle.width > -90 && isPassed === hasPassed(obstacle, screenX)) drawObstacle(obstacle, screenX);
  });
  if (race.rival) {
    drawRivalLane(toScreen, width);
    drawRival(toScreen);
  }
  drawNear(false);
  drawStreaks();
  drawRunner();
  drawNear(true);
  drawSplash();
  if (!race.rival) return;
  drawBoost();
  drawProgress(width, top);
}

function fitCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  track.width = track.clientWidth * ratio;
  track.height = track.clientHeight * ratio;
  view = { width: track.width, height: track.height, scale: Math.min(track.width / 390, track.height / 610) };
  draw();
}

track.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  track.setPointerCapture(event.pointerId);
  press();
});
track.addEventListener("pointerup", (event) => { if (event.isPrimary) release(); });
track.addEventListener("pointercancel", release);
track.addEventListener("contextmenu", (event) => event.preventDefault());
window.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || event.target.closest("button")) return;
  event.preventDefault();
  if (!event.repeat) press();
});
window.addEventListener("keyup", (event) => { if (event.code === "Space" && !event.target.closest("button")) release(); });
window.addEventListener("blur", release);
new ResizeObserver(fitCanvas).observe(track);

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
