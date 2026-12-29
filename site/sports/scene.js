export const INK = '#23264d';
export const FULL = Math.PI * 2;
const RING = { gap: 4, band: 18, fill: 2 / 3 };
const ART = new URL('../art/', import.meta.url);

const loadImage = (name) =>
  new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(undefined);
    image.src = new URL(name, ART).href;
  });

/** Loads the files of `site/art/`, or the data URLs, listed in `names` by key; a picture that fails to load is left undefined. */
export async function loadImages(names) {
  const pictures = await Promise.all(Object.entries(names).map(async ([key, name]) => [key, await loadImage(name)]));
  return Object.fromEntries(pictures);
}

/** Starts a path through points in metres, ready to be filled or stroked. */
export function tracePath(pen, project, points) {
  pen.beginPath();
  points.forEach(([x, y, z]) => {
    const spot = project(x, y, z);
    pen.lineTo(spot.x, spot.y);
  });
}

/** Draws the shadow of a ball on the ground, then the ball: `paint(pen, radius)` draws it centred on the origin. */
export function drawBall(pen, project, { x, y, z, turn = 0 }, { radius, paint }) {
  const shadow = project(x, 0, z);
  pen.fillStyle = '#23264d40';
  pen.beginPath();
  pen.ellipse(shadow.x, shadow.y, radius * shadow.size, radius * shadow.size * 0.3, 0, 0, FULL);
  pen.fill();
  const spot = project(x, y, z);
  pen.save();
  pen.translate(spot.x, spot.y);
  pen.rotate(turn);
  paint(pen, radius * spot.size);
  pen.restore();
}

/**
 * Draws the ring that fills with `force` around the ball in the hand.
 * With `fitWidth`, the width of the canvas, it gets thinner next to a side so that it stays whole.
 */
export function drawForceRing(pen, { scale, project }, { hand, force }, { radius, fitWidth }) {
  const { x, y, size } = project(hand.x, hand.y, hand.z);
  const inner = radius * size + RING.gap * scale;
  const room = fitWidth ? Math.min(x, fitWidth - x) : Infinity;
  const band = Math.min(RING.band * scale, room - inner);
  const top = -Math.PI / 2;
  const arc = (turn, color, width) => {
    pen.beginPath();
    pen.arc(x, y, inner + band / 2, top, top + turn);
    pen.lineWidth = width;
    pen.strokeStyle = color;
    pen.stroke();
  };
  pen.lineCap = 'butt';
  arc(FULL, INK, band);
  arc(FULL, '#ffffff', band * RING.fill);
  arc(FULL * force, '#e5342b', band * RING.fill);
}
