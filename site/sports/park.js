/** The world shared by the hurdles run and frisbee, in units: its height, the line where the wall meets the ground, the part that always fits. */
export const PARK = { height: 634, wall: 440, leastWidth: 390, leastHeight: 610 };

/**
 * The part of the park in sight on a canvas of the given size in pixels: `scale` is pixels per unit,
 * `width` and `height` the units in sight, `top` the height of the upper edge, negative on a tall canvas.
 */
export function parkView({ width, height }) {
  const scale = Math.min(width / PARK.leastWidth, height / PARK.leastHeight);
  return { scale, width: width / scale, height: height / scale, top: PARK.height - height / scale };
}
