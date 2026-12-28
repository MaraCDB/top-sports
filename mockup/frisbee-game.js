const meadow = document.getElementById("court");
const pen = meadow.getContext("2d");
const messageBox = document.getElementById("message");
const INK = "#23264d";
const FULL = Math.PI * 2;
const STEP = 1 / 240;
const CHARGE_SECONDS = 1.25;
const GROUND = { wall: 440, feet: 556 };
const SCENE = { width: 757, wall: 824, drift: 0.4 };
const HAND = { left: 46, right: 170, low: 60, high: 210 };
const DOG_PLACE = 285;
const DISC_PLACE = { narrow: 96, wide: 250 };
const PET = { height: 82, units: 276 };
const STRIDE = 150;
const AFTER = { skip: 0.35, cover: 1.1, swap: 1.3, end: 1.5 };
const CHEER_SECONDS = 1.1;
const HINT = "Tieni premuto e rilascia per lanciare";
const asked = new URLSearchParams(location.search).get("mode");
const mode = Match.MODES.includes(asked) ? asked : "stages";
const FLOWERS = ["#ffffff", "#ff8fc0", "#ffe45e"];
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const TOUCHED = {
  tree: "Frusc! Dentro le foglie",
  kite: "Ops! Un aquilone",
  gull: "Passaggio gratis dal gabbiano!"
};

const loadPicture = (source) => Object.assign(new Image(), { src: source });
const sky = loadPicture("art/park-sky.webp");
const town = loadPicture("art/park-town.webp");

let match = Match.create(mode, { stage: Math.min(Scoreboard.read().stage, Match.STAGES.length - 1) });
let phase = "ready";
let clock = 0;
let charge = 0;
let isHeld = false;
let hand = { x: 96, height: 110 };
let camera = 0;
let flight = null;
let caughtAt = 0;
let view = { width: 390, height: 634, scale: 1, pixel: 1 };

const say = (text) => { messageBox.textContent = text; };
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const force = () => { const lap = (charge / CHARGE_SECONDS) % 2; return lap > 1 ? 2 - lap : lap; };

function followPointer(event) {
  const box = meadow.getBoundingClientRect();
  const ratio = meadow.width / box.width / view.scale;
  const lift = view.height / view.scale - 634;
  hand = {
    x: clamp((event.clientX - box.left) * ratio, HAND.left, HAND.right),
    height: clamp(GROUND.feet - ((event.clientY - box.top) * ratio - lift), HAND.low, HAND.high)
  };
}

const isWide = () => view.width / view.scale > 700;
const discPlace = () => (isWide() ? DISC_PLACE.wide : DISC_PLACE.narrow);

function startMatch(settings) {
  match = Match.create(mode, settings);
  prepare();
  if (mode === "stages") say(Match.STAGES[match.stage].hint);
  meadow.focus({ preventScroll: true });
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

function prepare() {
  flight = null;
  camera = 0;
  phase = "ready";
  say(HINT);
}

function press(event) {
  isHeld = true;
  if (phase === "after" && !Match.isOver(match) && clock - caughtAt > AFTER.skip && clock - caughtAt < AFTER.cover) caughtAt = clock - AFTER.cover;
  if (phase !== "ready") return;
  if (event) followPointer(event);
  phase = "charging";
  charge = 0;
  match.isRunning = true;
  say("");
}

function release() {
  isHeld = false;
  if (phase !== "charging") return;
  if (charge < 0.12) {
    phase = "ready";
    say("Tieni premuto più a lungo, poi rilascia");
    return;
  }
  flight = Flight.launch({ force: force(), x: hand.x, height: hand.height, dogX: DOG_PLACE, course: match.course, random: Math.random });
  phase = "flying";
  say("Tieni premuto: sale. Lascia: scende");
}

function cancelPress() {
  isHeld = false;
  if (phase === "charging") phase = "ready";
}

function messageAtCatch() {
  if (Match.isOver(match) && mode !== "long") return mode === "stages" ? "Stelle prese tutte!" : "Tempo scaduto!";
  return flight.result === "low" ? "Preso! Era troppo vicino al cane" : "Preso! La spinta era finita";
}

function finish() {
  phase = "after";
  caughtAt = clock;
  say(messageAtCatch());
}

function update(dt) {
  clock += dt;
  if (phase === "asking" || phase === "over") return;
  Match.tick(match, dt);
  if (phase === "charging") charge += dt;
  if (phase === "flying") {
    const touched = Flight.step(flight, isHeld, dt);
    touched.forEach((kind) => { if (TOUCHED[kind]) say(TOUCHED[kind]); });
    Match.count(match, flight, touched.filter((kind) => kind === "star").length);
    if (Match.isOver(match) && !flight.isLanding && !flight.result) {
      Flight.land(flight);
      say(messageAtCatch());
    }
    camera = Math.max(camera, flight.x - discPlace() - Math.max(0, hand.x - discPlace()) * Math.max(0, 1 - flight.time));
    if (flight.result) finish();
  } else if (phase === "after") {
    const age = clock - caughtAt;
    const slow = Math.max(0, 1 - age / 0.7);
    flight.dog.x += flight.speed * slow * dt;
    camera += (flight.dog.x - 195 - camera) * Math.min(1, dt * 4);
    if (Match.isOver(match)) {
      if (age >= CHEER_SECONDS) endMatch();
    } else if (age >= AFTER.end || (calm.matches && age >= AFTER.cover)) prepare();
  } else if (Match.isOver(match)) endMatch();
}

function paint(fill, trace, width = 3) {
  pen.beginPath();
  trace();
  pen.fillStyle = fill;
  pen.fill();
  if (!width) return;
  pen.lineWidth = width;
  pen.strokeStyle = INK;
  pen.stroke();
}
const oval = (x, y, rx, ry, fill, width = 0, turn = 0) => paint(fill, () => pen.ellipse(x, y, rx, ry, turn, 0, FULL), width);

function rope(points, color, width) {
  const trace = () => { pen.beginPath(); pen.moveTo(points[0], points[1]); pen.quadraticCurveTo(...points.slice(2)); };
  pen.lineCap = "round";
  trace(); pen.lineWidth = width + 5; pen.strokeStyle = INK; pen.stroke();
  trace(); pen.lineWidth = width; pen.strokeStyle = color; pen.stroke();
}

function drawScenery(width, top) {
  if (!sky.naturalWidth || !town.naturalWidth) return;
  const scale = GROUND.wall / SCENE.wall;
  const tile = SCENE.width * scale;
  const offset = calm.matches ? 0 : camera * SCENE.drift;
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
  pen.fillStyle = "#ffffff59";
  pen.fillRect(0, -top, width, GROUND.wall + top);
}

function drawMeadow(width) {
  pen.fillStyle = "#76c943";
  pen.fillRect(0, GROUND.wall, width, 634 - GROUND.wall);
  const stripe = 120;
  pen.fillStyle = "#86d552";
  for (let index = Math.floor(camera / stripe) - 1; index * stripe - camera < width + 60; index += 1) {
    if (index % 2) continue;
    const x = index * stripe - camera;
    pen.beginPath();
    pen.moveTo(x + 30, GROUND.wall); pen.lineTo(x + 30 + stripe, GROUND.wall); pen.lineTo(x + stripe - 20, 634); pen.lineTo(x - 20, 634);
    pen.fill();
  }
  const gap = 74;
  for (let index = Math.floor(camera / gap) - 1; index * gap - camera < width + 20; index += 1) {
    const kind = Math.abs(index);
    const x = index * gap - camera;
    const y = [462, 600, 480, 616, 590][kind % 5];
    [0, 1, 2, 3, 4].forEach((petal) => oval(x + Math.cos(petal * FULL / 5) * 4.5, y + Math.sin(petal * FULL / 5) * 4.5, 3.6, 3.6, FLOWERS[kind % 3]));
    oval(x, y, 3, 3, "#ff9a2e");
  }
}

function drawDistances(width) {
  if (!flight) return;
  pen.textAlign = "center";
  pen.font = '400 15px "Bagel Fat One", sans-serif';
  const first = Math.max(1, Math.ceil((camera - flight.startX) / Flight.METRE / 10));
  for (let ten = first; ; ten += 1) {
    const x = flight.startX + ten * 10 * Flight.METRE - camera;
    if (x > width + 40) return;
    paint("#c98d4f", () => pen.rect(x - 3, 600, 6, 24), 2);
    paint("#fff8e6", () => pen.roundRect(x - 27, 582, 54, 25, 6), 2.5);
    pen.fillStyle = INK;
    pen.fillText(`${ten * 10} m`, x, 600);
  }
}

function drawDisc(x, y, tilt, size = 1) {
  drawFlyingDisc(pen, x, y, tilt, size);
}

function drawTree(x, height, shake) {
  const top = GROUND.feet - height;
  paint("#a86a3a", () => pen.rect(x - 8, top, 16, height - 4), 3);
  const sway = shake * Math.sin(clock * 34) * 5;
  const leaves = () => [[-22, 8, 25], [22, 8, 25], [0, -14, 28], [0, 14, 27]].forEach(([dx, dy, radius]) => { pen.moveTo(x + sway + dx + radius, top + dy); pen.arc(x + sway + dx, top + dy, radius, 0, FULL); });
  pen.beginPath(); leaves(); pen.lineWidth = 7; pen.strokeStyle = INK; pen.stroke();
  pen.beginPath(); leaves(); pen.fillStyle = "#2f9e4a"; pen.fill();
  oval(x + sway - 12, top - 18, 9, 6, "#5cc45f");
  [[-20, 12], [16, 0], [4, 24]].forEach(([dx, dy]) => oval(x + sway + dx, top + dy, 5, 5, "#e5342b", 2));
}

function drawKite(x, y) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(calm.matches ? 0.2 : 0.2 + Math.sin(clock * 2.2) * 0.1);
  pen.beginPath(); pen.moveTo(0, 34); pen.bezierCurveTo(-18, 52, 16, 64, -4, 88); pen.lineWidth = 2.5; pen.strokeStyle = INK; pen.stroke();
  [[-6, 53], [4, 70]].forEach(([dx, dy]) => paint("#ffc629", () => { pen.moveTo(dx, dy); pen.lineTo(dx - 9, dy - 6); pen.lineTo(dx - 9, dy + 6); pen.closePath(); pen.moveTo(dx, dy); pen.lineTo(dx + 9, dy - 6); pen.lineTo(dx + 9, dy + 6); pen.closePath(); }, 2));
  const half = (side, fill) => paint(fill, () => { pen.moveTo(0, -34); pen.lineTo(side * 26, -4); pen.lineTo(0, 34); pen.closePath(); }, 3);
  half(-1, "#8a5fd0"); half(1, "#ff8fc0");
  [-9, 9].forEach((dx) => oval(dx, -5, 3, 4, INK));
  pen.beginPath(); pen.arc(0, 4, 6, 0.2, Math.PI - 0.2); pen.lineWidth = 2.5; pen.stroke();
  pen.restore();
}

function drawBreeze(x) {
  const lift = calm.matches ? 0 : (clock * 130) % 70;
  paint("#ffffff66", () => pen.rect(x - 44, 90, 88, GROUND.feet - 90), 0);
  pen.lineCap = pen.lineJoin = "round";
  for (let y = GROUND.feet - 20 - lift; y > 100; y -= 70) {
    pen.beginPath(); pen.moveTo(x - 20, y); pen.lineTo(x, y - 20); pen.lineTo(x + 20, y);
    pen.lineWidth = 11; pen.strokeStyle = INK; pen.stroke();
    pen.lineWidth = 6; pen.strokeStyle = "#ffffff"; pen.stroke();
  }
}

function drawGull(x, y) {
  const flap = calm.matches ? 0.3 : Math.sin(clock * 11);
  const wing = (side) => rope([x, y - 2, x + side * 20, y - 24 - flap * 14, x + side * 42, y - 8 + flap * 14], "#ffffff", 9);
  wing(-1);
  oval(x, y, 24, 14, "#ffffff", 3);
  wing(1);
  oval(x + 22, y - 9, 11, 10, "#ffffff", 3);
  paint("#ff9a2e", () => { pen.moveTo(x + 31, y - 12); pen.lineTo(x + 45, y - 7); pen.lineTo(x + 31, y - 4); pen.closePath(); }, 2.5);
  oval(x + 25, y - 11, 2.2, 2.8, INK);
}

function drawBench(x) {
  const y = GROUND.feet - 4;
  [-24, 24].forEach((dx) => paint(INK, () => pen.rect(x + dx - 3, y - 22, 6, 24), 0));
  paint("#ff9a4d", () => pen.roundRect(x - 34, y - 28, 68, 9, 4), 3);
}

function drawThings(width) {
  if (!flight) return;
  const near = (x) => x - camera > -80 && x - camera < width + 80;
  flight.things.filter((thing) => thing.kind === "breeze" && near(thing.x)).forEach((thing) => drawBreeze(thing.x - camera));
  flight.benches.filter(near).forEach((x) => drawBench(x - camera));
  flight.things.forEach((thing) => {
    if (!near(thing.x) || thing.kind === "breeze") return;
    const x = thing.x - camera;
    const y = GROUND.feet - Flight.heightOf(thing, flight.time);
    if (thing.kind === "tree") drawTree(x, thing.height, thing.isTaken && !calm.matches ? Math.max(0, 1 - (flight.time - thing.takenAt) * 1.6) : 0);
    if (thing.kind === "kite") drawKite(x, y);
    if (thing.isTaken) return;
    if (thing.kind === "star") Art.star(pen, x, y, 12, "#ffc629", 3);
    if (thing.kind === "gull") drawGull(x, y);
  });
}

/** Draws the dog from the side, running to the right, with the origin on the ground under its belly. */
function drawRunningDog(x, lift, travelled) {
  const beat = travelled / STRIDE * FULL;
  const isLeaping = lift > 8;
  const bounce = isLeaping || calm.matches ? 0 : Math.abs(Math.sin(beat)) * 9;
  const sway = calm.matches ? 0 : Math.sin(beat) * 0.07;
  const paws = isLeaping ? { armL: 2.3, armR: 2.3 } : { armL: 0.9 + Math.sin(beat) * 0.5, armR: 0.9 - Math.sin(beat) * 0.5 };
  drawPetDog(x, lift + bounce, { ...paws, t: beat / 13, walk: !isLeaping, mouth: 0.5, look: { x: 0.8, y: -0.8 } }, 0.1 + sway);
}

function drawPetDog(x, y, pose, turn = 0, disc = null) {
  const scale = PET.height / PET.units;
  oval(x, GROUND.feet + 1, 24 - y * 0.1, 6, "#23264d44");
  pen.save();
  pen.translate(x, GROUND.feet - y - PET.height / 2);
  pen.rotate(turn);
  pen.translate(0, PET.height / 2);
  pen.save();
  pen.scale(scale, scale);
  Art.pet(pen, "cane", Art.KINDS.cane.pal[0], { t: clock, happy: 1, squash: 0, ...pose });
  pen.restore();
  if (disc) drawDisc(0, -140 * scale, 0, 0.85);
  pen.restore();
}

function drawDog() {
  if (!flight) {
    const hop = calm.matches ? 0 : Math.abs(Math.sin(clock * 6));
    drawPetDog(DOG_PLACE, hop * 6, { armL: 0.6 + hop * 0.5, armR: 0.6 + hop * 0.5, mouth: 0.5, look: { x: -1, y: -0.4 } });
    return;
  }
  if (phase === "flying") {
    drawRunningDog(flight.dog.x - camera, flight.dog.y, flight.dog.x);
    return;
  }
  const part = Math.min(1, (clock - caughtAt) / 0.7);
  const jump = calm.matches ? 0 : 4 * 78 * part * (1 - part) + flight.dog.y * (1 - part);
  drawPetDog(flight.dog.x - camera, jump, { armL: 2.3, armR: 2.3, look: { x: 0, y: 0 } }, calm.matches ? 0 : part * FULL, true);
}

function drawFreeDisc() {
  if (phase === "after" || phase === "over") return;
  if (!flight) {
    drawDisc(hand.x, GROUND.feet - hand.height, -0.12);
    return;
  }
  const x = flight.x - camera;
  const y = GROUND.feet - flight.height;
  const isDazed = flight.time < flight.dazedUntil && !calm.matches;
  if (flight.time < flight.rideUntil) drawGull(x, y - 20);
  if (isHeld && flight.spin > 0 && !flight.isLanding && !calm.matches) {
    pen.lineCap = "round";
    pen.lineWidth = 3.5;
    pen.strokeStyle = "#ffffff";
    [-16, 0, 16].forEach((dx, index) => { const drop = 14 + ((clock * 60 + index * 7) % 14); pen.beginPath(); pen.moveTo(x + dx, y + drop); pen.lineTo(x + dx, y + drop + 8); pen.stroke(); });
  }
  drawDisc(x, y, flight.tilt + (isDazed ? Math.sin(clock * 30) * 0.35 : 0));
}

/** Draws the push left in the disc, in page pixels so that it keeps clear of the buttons. */
function drawSpin() {
  if (phase !== "flying" || flight.isLanding) return;
  const isLow = flight.spin <= 0.2;
  const [x, y] = isWide() ? [104, 16] : [10, 64];
  const room = isWide() ? document.getElementById("counter").offsetLeft - x - 94 : 110;
  const gauge = Math.max(40, Math.min(110, room));
  pen.save();
  pen.setTransform(view.pixel, 0, 0, view.pixel, 0, 0);
  paint("#ffffff", () => pen.roundRect(x, y, gauge + 86, 30, 12), 3);
  pen.fillStyle = INK;
  pen.textAlign = "left";
  pen.font = "600 14px Lexend, sans-serif";
  pen.fillText(isLow ? "Finisce!" : "Spinta", x + 10, y + 20);
  paint("#d9dbea", () => pen.roundRect(x + 74, y + 9, gauge, 12, 6), 2);
  if (flight.spin > 0.02) paint(isLow ? "#e5342b" : "#2f9e4a", () => pen.roundRect(x + 74, y + 9, Math.max(8, gauge * flight.spin), 12, 6), 2);
  pen.restore();
}

function drawCatch(width, top) {
  if (phase !== "after" || mode === "long" || flight.stars === 0) return;
  const middle = width / 2;
  const y = 190 - top / 2;
  const gain = `+${flight.stars}`;
  pen.textAlign = "left";
  pen.font = '400 38px "Bagel Fat One", sans-serif';
  const span = pen.measureText(gain).width + 48;
  const left = middle - span / 2;
  paint("#ffffff", () => pen.roundRect(left - 20, y, span + 40, 64, 24), 4);
  Art.star(pen, left + span - 18, y + 33, 17, "#ffc629", 3);
  pen.fillStyle = INK;
  pen.fillText(gain, left, y + 46);
}

function drawForceRing() {
  if (phase !== "charging") return;
  const arc = (sweep, color, width) => {
    pen.beginPath();
    pen.arc(hand.x, GROUND.feet - hand.height, 42, -Math.PI / 2, -Math.PI / 2 + sweep);
    pen.lineWidth = width;
    pen.strokeStyle = color;
    pen.stroke();
  };
  pen.lineCap = "butt";
  arc(FULL, INK, 18);
  arc(FULL, "#ffffff", 12);
  arc(FULL * force(), "#e5342b", 12);
}

function drawCover(width, height, top) {
  if (phase !== "after" || calm.matches) return;
  const age = clock - caughtAt;
  if (age < AFTER.cover) return;
  const part = Math.min(1, (age - AFTER.cover) / (AFTER.swap - AFTER.cover));
  pen.fillStyle = "#5a3fae";
  pen.fillRect(width * (1 - part), -top, width, height);
}

function draw() {
  const width = view.width / view.scale;
  const height = view.height / view.scale;
  const top = Math.max(0, height - 634);
  pen.setTransform(view.scale, 0, 0, view.scale, 0, (height - 634) * view.scale);
  drawScenery(width, top);
  drawMeadow(width);
  drawThings(width);
  drawDog();
  drawDistances(width);
  drawFreeDisc();
  drawForceRing();
  drawSpin();
  drawCatch(width, top);
  drawCover(width, height, top);
}

function fitCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  meadow.width = meadow.clientWidth * ratio;
  meadow.height = meadow.clientHeight * ratio;
  view = { width: meadow.width, height: meadow.height, scale: Math.min(meadow.width / 390, meadow.height / 610), pixel: meadow.width / meadow.clientWidth };
  draw();
}

meadow.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  meadow.setPointerCapture(event.pointerId);
  press(event);
});
meadow.addEventListener("pointermove", (event) => {
  const isTouchHover = event.pointerType === "touch" && phase !== "charging";
  if (event.isPrimary && !isTouchHover && (phase === "ready" || phase === "charging")) followPointer(event);
});
meadow.addEventListener("pointerup", (event) => { if (event.isPrimary) release(); });
meadow.addEventListener("pointercancel", cancelPress);
meadow.addEventListener("contextmenu", (event) => event.preventDefault());
window.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || event.target.closest("button")) return;
  event.preventDefault();
  if (!event.repeat) press();
});
window.addEventListener("keyup", (event) => { if (event.code === "Space" && !event.target.closest("button")) release(); });
window.addEventListener("blur", cancelPress);
new ResizeObserver(fitCanvas).observe(meadow);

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
say(HINT);
if (mode === "stages") chooseStart();
else chooseDifficulty();
requestAnimationFrame(frame);
