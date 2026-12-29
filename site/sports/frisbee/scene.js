import { drawMeadow } from '../../art/meadow.js';
import { PARK_CORNER, drawSky, drawTown, enterPark } from '../../art/sky.js';
import { paintBox, paintShape } from '../../art/treats.js';
import { parkView } from '../park.js';
import { INK, drawForceRing, loadImages } from '../scene.js';
import { drawFreeDisc } from './disc.js';
import { drawDog } from './dog.js';
import { COVER, MEADOW } from './match.js';
import { drawStar, drawThings } from './things.js';

const PARK_DRIFT = 0.4;
const DISC = { narrow: 96, wide: 250, wideFrom: 700, movesFrom: 360 };
const DOG_AFTER_CATCH = 195;
const COUNTER = { bottom: 56, width: 220, margin: 10 };
const GAUGE = { top: 16, height: 30, label: 74, end: 12, least: 40, most: 110, gap: 8 };
const GULL = { nose: 55, highest: 84 };
const LOW_SPIN = 0.2;
const SIGN = { units: 1000, metres: 10, side: 40 };
const RING_RADIUS = 29;
const CATCH_TOP = 190;

/** Loads the picture of the houses behind the meadow; if it fails to load it is left undefined. */
export const loadPictures = () => loadImages({ corner: 'park-corner.webp' });

/**
 * Where things go on a canvas of `view` pixels: `disc` and `dog` are the places on the screen, in units of the park, of the
 * disc in flight and of the dog that waits; `gauge` is the box of the "Spinta" with the length of its `bar`, and `safeTop`
 * the first height free under the counter, both in pixels. The gauge is halfway between the gull at its highest and the
 * counter, or under the counter where there is no room. On a canvas at least 360 pixels wide the disc moves left as much as
 * the gull at its highest needs to stay clear of the counter.
 */
export function layoutFrisbee(view) {
  const { scale, width, top } = parkView(view);
  const counterLeft = view.width - COUNTER.margin - COUNTER.width;
  const isGullBesideCounter = view.width >= DISC.movesFrom && (GULL.highest - top) * scale < COUNTER.bottom;
  const usualDisc = width > DISC.wideFrom ? DISC.wide : DISC.narrow;
  const disc = isGullBesideCounter ? Math.min(usualDisc, counterLeft / scale - GULL.nose) : usualDisc;
  const safeTop = COUNTER.bottom + GAUGE.gap;
  const frame = GAUGE.label + GAUGE.end;
  const from = (disc + GULL.nose) * scale + GAUGE.gap;
  const to = counterLeft - GAUGE.gap;
  const isBeside = to - from - frame >= GAUGE.least;
  const bar = isBeside ? Math.min(GAUGE.most, to - from - frame) : GAUGE.most;
  const box = { width: frame + bar, height: GAUGE.height, bar };
  const gauge = isBeside ? { ...box, x: (from + to - box.width) / 2, y: GAUGE.top } : { ...box, x: view.width - COUNTER.margin - box.width, y: safeTop };
  return { disc, dog: MEADOW.dogX, gauge, safeTop };
}

function cameraOf({ hand, flight, pan }, disc) {
  if (!flight) return 0;
  const camera = Math.max(0, flight.x - disc - Math.max(0, hand.x - disc) * Math.max(0, 1 - flight.time));
  return pan ? pan.kept * camera + pan.dogX - (1 - pan.kept) * DOG_AFTER_CATCH : camera;
}

function drawSigns(pen, start, camera, width) {
  const first = Math.max(1, Math.ceil((camera - start - SIGN.side) / SIGN.units));
  const last = Math.floor((camera + width - start + SIGN.side) / SIGN.units);
  pen.textAlign = 'center';
  pen.font = '15px "Bagel Fat One", sans-serif';
  for (let sign = first; sign <= last; sign += 1) {
    const x = start + sign * SIGN.units - camera;
    paintShape(pen, '#c98d4f', () => pen.rect(x - 3, 600, 6, 24), 2);
    paintBox(pen, '#fff8e6', x - 27, 582, 54, 25, 6, 2.5);
    pen.fillStyle = INK;
    pen.fillText(`${sign * SIGN.metres} m`, x, 600);
  }
}

function drawRing(pen, { hand, force }, width) {
  const project = (x, y) => ({ x, y: MEADOW.feet - y, size: 1 });
  drawForceRing(pen, { scale: 1, project }, { hand: { x: hand.x, y: hand.height }, force }, { radius: RING_RADIUS, fitWidth: width });
}

function drawGauge(pen, { spin }, { x, y, width, height, bar }) {
  const isLow = spin <= LOW_SPIN;
  paintBox(pen, '#ffffff', x, y, width, height, 12);
  pen.fillStyle = INK;
  pen.textAlign = 'left';
  pen.font = '600 14px Lexend, sans-serif';
  pen.fillText(isLow ? 'Finisce!' : 'Spinta', x + 10, y + 20);
  paintBox(pen, '#d9dbea', x + GAUGE.label, y + 9, bar, 12, 6, 2);
  if (spin > 0.02) paintBox(pen, isLow ? '#e5342b' : '#2f9e4a', x + GAUGE.label, y + 9, Math.max(8, bar * spin), 12, 6, 2);
}

function drawStarsWon(pen, stars, { width, top }) {
  const y = CATCH_TOP + Math.min(0, top) / 2;
  const text = `+${stars}`;
  pen.textAlign = 'left';
  pen.font = '38px "Bagel Fat One", sans-serif';
  const span = pen.measureText(text).width + 48;
  const left = (width - span) / 2;
  paintBox(pen, '#ffffff', left - 20, y, span + 40, 64, 24, 4);
  drawStar(pen, left + span - 18, y + 33, 17);
  pen.fillStyle = INK;
  pen.fillText(text, left, y + 46);
}

function drawCover(pen, caughtFor, { width, height, top }) {
  const part = Math.min(1, (caughtFor - COVER.from) / (COVER.closed - COVER.from));
  if (part <= 0) return;
  pen.fillStyle = '#5a3fae';
  pen.fillRect(width * (1 - part), top, width, height);
}

/** Paints the whole canvas with the park, the course, the dog and the disc as `state` says; `state` is only read. */
export function drawScene(pen, view, state, { isCalm, hasTreat, pictures }) {
  const park = parkView(view);
  const { width } = park;
  const { mode, phase, course, flight, caughtFor } = state;
  const { disc, gauge } = layoutFrisbee(view);
  const camera = cameraOf(state, disc);
  const look = { camera, width, isCalm, hasTreat };

  drawSky(pen, view, { time: state.time, isCalm });
  if (pictures.corner) drawTown(pen, view, pictures.corner, isCalm ? 0 : camera * PARK_DRIFT, PARK_CORNER);
  drawMeadow(pen, view, camera);
  pen.save();
  enterPark(pen, park);
  drawThings(pen, state, look);
  drawDog(pen, state, look);
  drawSigns(pen, course.startX, camera, width);
  drawFreeDisc(pen, state, look);
  if (phase === 'charging') drawRing(pen, state, width);
  if (phase === 'caught') {
    if (mode !== 'long' && flight.stars) drawStarsWon(pen, flight.stars, park);
    if (!isCalm) drawCover(pen, caughtFor, park);
  }
  pen.restore();
  if (phase === 'flying' && !flight.isLanding) drawGauge(pen, flight, gauge);
}
