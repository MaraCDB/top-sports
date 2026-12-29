import { drawSky, drawTown, enterPark } from '../../art/sky.js';
import { paintBox, paintShape } from '../../art/treats.js';
import { PARK, parkView } from '../park.js';
import { INK, loadImages } from '../scene.js';
import { TRACK } from './match.js';
import { drawObstacle, drawSplash } from './obstacles.js';
import { drawRunner, drawSmallRunner } from './runner.js';
import { drawFlyer, drawRunningPet } from './surprises.js';

const PARK_DRIFT = 0.35;
const LANE = { top: 470, middle: 506, bottom: 582, line: 5, markGap: 130 };
const RIVAL = { feet: 499, scale: 0.8, shift: 40, clearance: 14, run: 48 };
const RIVAL_HURDLE = { kind: 'hurdle', width: 18, height: 44 };
const FLAG = { top: 330, square: 13, rows: 4, columns: 6 };
const BOOST = { seconds: 0.8, superStrength: 0.65 };
const PROGRESS = { y: 96, left: 34, margins: 80 };
const SEEN = { left: 180, right: 20, rival: 120 };

/** Loads the picture of the town and the sheet with the frames of the runner; one that fails to load is left undefined. */
export const loadPictures = () => loadImages({ town: 'park-town.webp', runner: 'runner.webp' });

const isCrossing = ({ kind }) => kind === 'animal' || kind === 'rolling';
const middleOf = ({ x, width }) => x + width / 2;

function drawGround(pen, width, distance) {
  const paint = (color, x, y, across, height) => {
    pen.fillStyle = color;
    pen.fillRect(x, y, across, height);
  };
  paint('#6bbf3e', 0, PARK.wall, width, PARK.height - PARK.wall);
  paint('#e2794f', 0, LANE.top, width, LANE.bottom - LANE.top);
  [LANE.top, LANE.middle, LANE.bottom - LANE.line].forEach((y) => paint('#ffffff', 0, y, width, LANE.line));
  for (let x = -(distance % LANE.markGap); x < width; x += LANE.markGap) {
    paint('#cf6740', x, 488, 34, 4);
    paint('#cf6740', x + 60, 562, 44, 5);
  }
}

function drawFlag(pen, x) {
  const { top, square, rows, columns } = FLAG;
  const left = x + 4;
  paintBox(pen, '#ffffff', x - 3, top, 7, TRACK.feet - top, 3);
  for (let index = 0; index < rows * columns; index += 1) {
    const row = Math.floor(index / columns);
    const column = index % columns;
    paintShape(pen, (row + column) % 2 ? INK : '#ffffff', () => pen.rect(left + column * square, top + 4 + row * square, square, square));
  }
  paintShape(pen, 'transparent', () => pen.rect(left, top + 4, columns * square, rows * square), 3);
}

const inRivalLane = (obstacle) => ({ ...obstacle, ...(isCrossing(obstacle) && RIVAL_HURDLE), hitAt: null });

function drawRivalLane(pen, race, { toScreen, width, hasTreat }) {
  race.obstacles.forEach((obstacle) => {
    const middle = toScreen(middleOf(obstacle) + RIVAL.shift);
    if (middle < -SEEN.rival || middle > width + SEEN.rival) return;
    pen.save();
    pen.translate(middle, RIVAL.feet);
    pen.scale(RIVAL.scale, RIVAL.scale);
    pen.translate(0, -TRACK.feet);
    drawObstacle(pen, inRivalLane(obstacle), 0, { time: race.time, hasTreat });
    pen.restore();
  });
}

function rivalLift({ rival, obstacles }) {
  for (const obstacle of obstacles) {
    const { width, height } = inRivalLane(obstacle);
    const reach = (rival.x - middleOf(obstacle) - RIVAL.shift) / ((width * RIVAL.scale) / 2 + RIVAL.run);
    if (Math.abs(reach) < 1) return (1 - reach ** 4) * (height * RIVAL.scale + RIVAL.clearance);
  }
  return 0;
}

function drawRival(pen, { phase, race }, toScreen) {
  const { rival, time, finish } = race;
  drawRunningPet(pen, rival.who, { x: toScreen(rival.x), feet: RIVAL.feet, lift: rivalLift(race), time, isRunning: phase === 'running' && rival.x < finish });
}

function drawStreaks(pen, { slip, race }) {
  const strength = slip?.part === 'slide' ? 0.35 : race.boost;
  if (strength < 0.02) return;
  const count = Math.min(5, Math.ceil(strength / 0.07));
  pen.lineCap = 'round';
  for (let index = 0; index < count; index += 1) {
    const right = TRACK.runnerX - 34 - ((race.x * 0.6 + index * 23) % 26);
    const y = TRACK.feet - race.y - 16 - index * 18;
    pen.beginPath();
    pen.moveTo(right, y);
    pen.lineTo(right - 18 - strength * 60, y);
    [[INK, 8], ['#ffd23f', 4]].forEach(([color, thickness]) => {
      pen.strokeStyle = color;
      pen.lineWidth = thickness;
      pen.stroke();
    });
  }
}

function drawBoost(pen, { boosted, time }, isCalm) {
  const age = boosted ? time - boosted.at : Infinity;
  if (age > BOOST.seconds) return;
  const [text, size, color] = boosted.strength > BOOST.superStrength ? ['Super scatto!', 30, '#ffd23f'] : ['Scatto!', 23, '#ffffff'];
  const y = 392 - (isCalm ? 0 : age * 26);
  pen.font = `${size}px "Bagel Fat One", sans-serif`;
  pen.textAlign = 'center';
  pen.lineJoin = 'round';
  pen.lineWidth = 6;
  pen.strokeStyle = INK;
  pen.strokeText(text, TRACK.runnerX + 34, y);
  pen.fillStyle = color;
  pen.fillText(text, TRACK.runnerX + 34, y);
}

function drawProgress(pen, { rival, x, finish }, { scale, top, width }, sheet) {
  const { y, left, margins } = PROGRESS;
  const length = width * scale - margins;
  const along = (place) => left + Math.max(0, Math.min(1, place / finish)) * length;
  pen.save();
  pen.translate(0, top);
  pen.scale(1 / scale, 1 / scale);
  paintBox(pen, '#ffffff', left, y - 4, length, 8, 4);
  [['#ffffff', 8, -7], [INK, 15, -7], [INK, 8, 0], ['#ffffff', 15, 0]].forEach(([color, right, drop]) =>
    paintShape(pen, color, () => pen.rect(left + length + right, y + drop, 7, 7), 1),
  );
  drawRunningPet(pen, rival.who, { x: along(rival.x), feet: y - 3, time: 0, isRunning: false, height: 27 });
  drawSmallRunner(pen, sheet, { x: along(x), feet: y + 35, height: 36 });
  pen.restore();
}

/** Paints the whole canvas with the park, the track, the obstacles, the runner and her rival as `state` says; `state` is only read. */
export function drawScene(pen, view, state, { isCalm, hasTreat, pictures }) {
  const park = parkView(view);
  const { width } = park;
  const { race, phase } = state;
  const { rival, time, finish } = race;
  const isRunning = phase === 'running';
  const toScreen = (x) => x - race.x + TRACK.runnerX;

  function drawObstacles(isPassed) {
    race.obstacles.forEach((obstacle) => {
      const left = toScreen(obstacle.x);
      const right = left + obstacle.width;
      const isSeen = left < width + SEEN.right && right > -SEEN.left;
      if (isSeen && isPassed === (isCrossing(obstacle) && right < TRACK.runnerX)) drawObstacle(pen, obstacle, toScreen(middleOf(obstacle)), { time, hasTreat });
    });
  }

  drawSky(pen, view, { time: state.time, isCalm });
  if (pictures.town) drawTown(pen, view, pictures.town, isCalm ? 0 : race.x * PARK_DRIFT);
  pen.save();
  enterPark(pen, park);
  drawGround(pen, width, race.x);
  if (isRunning && !isCalm) drawFlyer(pen, time, width);
  if (toScreen(finish) < width + SEEN.right) drawFlag(pen, toScreen(finish));
  if (rival) {
    drawRivalLane(pen, race, { toScreen, width, hasTreat });
    drawRival(pen, state, toScreen);
  }
  drawObstacles(false);
  if (isRunning && !isCalm) drawStreaks(pen, state);
  drawRunner(pen, pictures.runner, state, isCalm);
  drawObstacles(true);
  drawSplash(pen, race, hasTreat);
  if (rival) {
    if (isRunning) drawBoost(pen, race, isCalm);
    drawProgress(pen, race, park, pictures.runner);
  }
  pen.restore();
}
