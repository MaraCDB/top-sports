const meadow = document.getElementById("court");
const pen = meadow.getContext("2d");
const messageBox = document.getElementById("message");
const INK = "#23264d";
const FULL = Math.PI * 2;
const STEP = 1 / 240;
const CHARGE_SECONDS = 1.25;
const WINDS = { none: 0, light: 14, strong: 26 };
const GROUND = { wall: 440, feet: 548 };
const SCENE = { width: 757, wall: 824, drift: 0.35 };
const HAND = { left: 46, right: 170, low: 60, high: 210 };
const DOG_PLACE = 285;
const PET_UNITS = 276;
const AFTER = { fetch: 0.75, throwBack: 1.35, end: 1.95 };
const HINT = "Tieni premuto e rilascia per lanciare";
const FLOWERS = ["#ffffff", "#ff8fc0", "#ffe45e"];
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const OUTCOMES = {
  acrobatic: (metres) => `Presa acrobatica! ${metres} metri`,
  caught: (metres) => `Preso al volo! ${metres} metri`,
  early: () => "Sbonk! Salto troppo presto: ora ha un cappello",
  late: () => "Sbonk! Un cappello nuovo: tocca un po' prima",
  weak: () => "Troppo piano: tieni premuto di più"
};

const loadPicture = (source) => Object.assign(new Image(), { src: source });
const sky = loadPicture("art/park-sky.webp");
const town = loadPicture("art/park-town.webp");

const totals = { made: 0, tries: 0, best: 0 };
let windName = "none";
let phase = "ready";
let clock = 0;
let charge = 0;
let hand = { x: 96, height: 110 };
let camera = 0;
let dogX = DOG_PLACE;
let flight = null;
let decidedAt = 0;
let view = { width: 390, height: 634, scale: 1 };

const say = (text) => { messageBox.textContent = text; };
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const force = () => { const lap = (charge / CHARGE_SECONDS) % 2; return lap > 1 ? 2 - lap : lap; };
const isCatch = (result) => result === "caught" || result === "acrobatic";

function followPointer(event) {
  const box = meadow.getBoundingClientRect();
  const ratio = meadow.width / box.width / view.scale;
  const lift = view.height / view.scale - 634;
  hand = {
    x: clamp((event.clientX - box.left) * ratio, HAND.left, HAND.right),
    height: clamp(GROUND.feet - ((event.clientY - box.top) * ratio - lift), HAND.low, HAND.high)
  };
}

function showScore() {
  document.getElementById("made").textContent = totals.made;
  document.getElementById("tries").textContent = totals.tries;
}

function prepare() {
  if (flight) dogX = flight.dog.x;
  flight = null;
  phase = "ready";
}

function press(event) {
  if (phase === "flying") {
    Throw.jump(flight);
    return;
  }
  if (phase !== "ready") return;
  if (event) followPointer(event);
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
  flight = Throw.launch({ force: force(), x: camera + hand.x, height: hand.height, dogX, wind: WINDS[windName], phase: Math.random() * FULL });
  phase = "flying";
  totals.tries += 1;
  showScore();
  say(flight.isWeak ? "" : "Quando il frisbee scende, tocca: salta!");
}

function cancelPress() {
  if (phase === "charging") phase = "ready";
}

function decide(result) {
  phase = "after";
  decidedAt = clock;
  const metres = Throw.metres(flight);
  const isRecord = isCatch(result) && metres > totals.best;
  say(OUTCOMES[result](metres) + (isRecord && totals.best ? ", nuovo record!" : ""));
  if (!isCatch(result)) return;
  totals.made += 1;
  totals.best = Math.max(totals.best, metres);
  showScore();
}

function settleDog(dt) {
  const { dog } = flight;
  if (flight.result === "weak") {
    dog.x += clamp(flight.x - dog.x, -260 * dt, 260 * dt);
    return;
  }
  if (dog.jumpedAt === null) return;
  const part = (flight.time - dog.jumpedAt + clock - decidedAt) / Throw.DOG.air;
  dog.y = Math.max(0, 4 * Throw.DOG.jump * part * (1 - part));
}

function update(dt) {
  clock += dt;
  if (phase === "charging") charge += dt;
  if (phase === "flying") {
    const result = Throw.step(flight, dt);
    if (result) decide(result);
  } else if (phase === "after") {
    settleDog(dt);
    if (clock - decidedAt > AFTER.end) prepare();
  }
  const goal = phase === "flying" && !flight.isWeak ? flight.x - 215 : (flight?.dog.x ?? dogX) - DOG_PLACE;
  if (phase !== "flying" || goal > camera) camera += (goal - camera) * Math.min(1, dt * 5);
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
const oval = (x, y, rx, ry, fill, width = 0) => paint(fill, () => pen.ellipse(x, y, rx, ry, 0, 0, FULL), width);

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
    const y = [462, 590, 480, 608, 575][kind % 5];
    [0, 1, 2, 3, 4].forEach((petal) => oval(x + Math.cos(petal * FULL / 5) * 4.5, y + Math.sin(petal * FULL / 5) * 4.5, 3.6, 3.6, FLOWERS[kind % 3]));
    oval(x, y, 3, 3, "#ff9a2e");
  }
}

function drawDistances(width) {
  if (!flight || flight.isWeak) return;
  pen.textAlign = "center";
  pen.font = '400 15px "Bagel Fat One", sans-serif';
  for (let metres = 10; metres <= 60; metres += 10) {
    const x = flight.startX + metres * Throw.METRE - camera;
    if (x < -40 || x > width + 40) continue;
    paint("#c98d4f", () => pen.rect(x - 3, 482, 6, 26), 2);
    paint("#fff8e6", () => pen.roundRect(x - 25, 460, 50, 25, 6), 2.5);
    pen.fillStyle = INK;
    pen.fillText(`${metres} m`, x, 478);
  }
}

function drawWind(width) {
  const strength = WINDS[windName];
  if (!strength || calm.matches) return;
  pen.strokeStyle = "#ffffffb0";
  pen.lineWidth = 3;
  pen.lineCap = "round";
  for (let index = 0; index < strength / 5; index += 1) {
    const x = width + 90 - ((clock * (90 + strength * 5) + index * 137) % (width + 180));
    const y = 210 + (index * 67) % 210;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.bezierCurveTo(x + 22, y - 9, x + 40, y + 9, x + 64, y);
    pen.stroke();
  }
}

function drawDisc(x, y, tilt, size = 1) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(tilt);
  pen.scale(size, size);
  oval(0, 0, 27, 9.5, "#2e8fe0", 3);
  oval(0, -2.5, 16, 4.5, "#5fd0ee");
  pen.restore();
}

function dogPose() {
  const hop = calm.matches ? 0 : Math.abs(Math.sin(clock * 6));
  if (phase === "ready" || phase === "charging") return { armL: 0.6 + hop * 0.5, armR: 0.6 + hop * 0.5, mouth: 0.5, look: { x: -1, y: -0.4 } };
  if (phase === "flying") {
    if (flight.dog.jumpedAt !== null) return { armL: 2.7, armR: 2.7, mouth: 1, look: { x: 0, y: -1 } };
    return { walk: true, armL: 0.8, armR: 0.8, mouth: 0.5, look: { x: flight.isWeak ? -1 : 0.6, y: -1 } };
  }
  const age = clock - decidedAt;
  if (age > AFTER.throwBack) return { armL: 0.6, armR: 2.5, look: { x: -1, y: 0 } };
  if (flight.result === "weak") return { walk: age < AFTER.fetch, armL: 0.6, armR: 0.6, look: { x: -1, y: 0.4 } };
  if (isCatch(flight.result)) return { armL: 2.3, armR: 2.3, look: { x: 0, y: 0 } };
  return { armL: 0.9, armR: 0.9, mouth: 0.35, look: { x: 0, y: -1 }, tilt: calm.matches ? 0 : Math.sin(age * 9) * 0.12 * Math.max(0, 1 - age) };
}

function dogTurn() {
  if (phase !== "after" || flight.result !== "acrobatic" || calm.matches) return 0;
  const left = Throw.DOG.air - (flight.time - flight.dog.jumpedAt);
  return Math.min(1, (clock - decidedAt) / left) * FULL;
}

/** Where the disc is while the dog has it: in the mouth or on the head. */
function discOnDog(age) {
  const scale = Throw.DOG.height / PET_UNITS;
  if (flight.result === "weak") return age < AFTER.fetch ? null : { up: 140 * scale, tilt: 0 };
  return isCatch(flight.result) ? { up: 140 * scale, tilt: 0 } : { up: 268 * scale, tilt: -0.12 };
}

function drawDog() {
  const { x, y } = flight ? flight.dog : { x: dogX, y: 0 };
  const screenX = x - camera;
  const age = clock - decidedAt;
  const isWaiting = phase === "ready" || phase === "charging";
  const hop = isWaiting && !calm.matches ? Math.abs(Math.sin(clock * 6)) * 6 : 0;
  const isSquashed = phase === "after" && !isCatch(flight.result) && flight.result !== "weak" && age < 0.18;
  const scale = Throw.DOG.height / PET_UNITS;
  oval(screenX, GROUND.feet + 1, 24 - y * 0.1, 6, "#23264d44");
  pen.save();
  pen.translate(screenX, GROUND.feet - y - hop - Throw.DOG.height / 2);
  pen.rotate(dogTurn());
  pen.translate(0, Throw.DOG.height / 2);
  pen.save();
  pen.scale(scale, scale);
  Art.pet(pen, "cane", Art.KINDS.cane.pal[0], { t: clock, happy: 1, squash: isSquashed ? 0.12 : 0, ...dogPose() });
  pen.restore();
  const held = phase === "after" && age < AFTER.throwBack ? discOnDog(age) : null;
  if (held) drawDisc(0, -held.up, held.tilt, 0.85);
  pen.restore();
}

function drawFreeDisc() {
  if (phase === "ready" || phase === "charging") {
    drawDisc(hand.x, GROUND.feet - hand.height, -0.12);
    return;
  }
  const shadow = (height) => oval(flight.x - camera, GROUND.feet + 3, Math.max(9, 24 - height * 0.06), 4.5, "#23264d44");
  if (phase === "flying") {
    shadow(flight.height);
    drawDisc(flight.x - camera, GROUND.feet - flight.height, flight.tilt);
    return;
  }
  const age = clock - decidedAt;
  if (flight.result === "weak" && age < AFTER.fetch) {
    drawDisc(flight.x - camera, GROUND.feet - 4, 0);
    return;
  }
  if (age < AFTER.throwBack) return;
  const part = Math.min(1, (age - AFTER.throwBack) / (AFTER.end - AFTER.throwBack));
  const from = { x: flight.dog.x - camera, height: 60 };
  const height = from.height + (hand.height - from.height) * part + Math.sin(part * Math.PI) * 60;
  drawDisc(from.x + (hand.x - from.x) * part, GROUND.feet - height, -0.3 * Math.sin(part * Math.PI));
}

function drawStars() {
  if (phase !== "after" || flight.result !== "acrobatic") return;
  const age = clock - decidedAt;
  if (age > 0.9) return;
  const reach = calm.matches ? 60 : 30 + age * 70;
  pen.globalAlpha = Math.min(1, (0.9 - age) * 3);
  for (let index = 0; index < 7; index += 1) {
    const angle = index * FULL / 7 - 0.4;
    Art.star(pen, flight.dog.x - camera + Math.cos(angle) * reach, GROUND.feet - 150 + Math.sin(angle) * reach, 10, "#ffc629", 3);
  }
  pen.globalAlpha = 1;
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

function draw() {
  const width = view.width / view.scale;
  const height = view.height / view.scale;
  pen.setTransform(view.scale, 0, 0, view.scale, 0, (height - 634) * view.scale);
  drawScenery(width, Math.max(0, height - 634));
  drawMeadow(width);
  drawWind(width);
  drawDistances(width);
  drawDog();
  drawFreeDisc();
  drawStars();
  drawForceRing();
}

function fitCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  meadow.width = meadow.clientWidth * ratio;
  meadow.height = meadow.clientHeight * ratio;
  view = { width: meadow.width, height: meadow.height, scale: Math.min(meadow.width / 390, meadow.height / 610) };
  draw();
}

const windButtons = document.querySelectorAll("#wind button");
function showWind() {
  windButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.value === windName)));
}

windButtons.forEach((button) => button.addEventListener("click", () => {
  windName = button.dataset.value;
  prepare();
  say(HINT);
  showWind();
  meadow.focus({ preventScroll: true });
}));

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
  draw();
  requestAnimationFrame(frame);
}
fitCanvas();
showWind();
showScore();
say(HINT);
requestAnimationFrame(frame);
