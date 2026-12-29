const SKY = '#4fbfe6';

/**
 * Where a wide picture goes on a canvas: its ground row on the line at `ground` (a fraction of the view height),
 * as large as that line or the view width asks, centred.
 */
export function placeBackdrop({ picture: { width, height, groundRow }, view, ground }) {
  const scale = Math.max((ground * view.height) / groundRow, view.width / width);
  return { x: (view.width - width * scale) / 2, y: ground * view.height - groundRow * scale, width: width * scale, height: height * scale };
}

/**
 * Paints the whole canvas: sky, then `picture` (`{ image, width, height, groundRow }`) down to its ground row,
 * then flat ground in `color` below. Without a picture only the two flat colours remain.
 */
export function drawBackdrop(pen, picture, view, { ground, color }) {
  const terrain = ground * view.height;
  pen.fillStyle = SKY;
  pen.fillRect(0, 0, view.width, terrain);
  if (picture?.image) {
    const box = placeBackdrop({ picture, view, ground });
    pen.drawImage(picture.image, 0, 0, picture.width, picture.groundRow, box.x, box.y, box.width, terrain - box.y);
  }
  pen.fillStyle = color;
  pen.fillRect(0, terrain, view.width, view.height - terrain);
}

/** Paints a tall picture (`{ image, width, height, baseline }`) over the whole canvas, centred, with its baseline row on the line at `baseline` pixels. */
export function drawTallBackdrop(pen, picture, view, baseline) {
  const scale = Math.max(view.width / picture.width, baseline / picture.baseline, (view.height - baseline) / (picture.height - picture.baseline));
  const width = picture.width * scale;
  pen.drawImage(picture.image, (view.width - width) / 2, baseline - picture.baseline * scale, width, picture.height * scale);
}
