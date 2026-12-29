const FULL = Math.PI * 2;
const INK = '#23264d';

function stripe(pen, x) {
  const bend = (y) => x * Math.sqrt(1 - (y / 104) ** 2);
  const rows = [-100, -75, -50, -25, 0, 25, 50, 75, 100];
  const thick = (y, index) => (index % 2 ? 13 : 6) * (1 - Math.abs(y) / 130);
  pen.fillStyle = '#1f7a3d';
  pen.beginPath();
  rows.forEach((y, index) => pen.lineTo(bend(y) - thick(y, index), y));
  [...rows].reverse().forEach((y, index) => pen.lineTo(bend(y) + thick(y, index), y));
  pen.closePath();
  pen.fill();
}

/** Draws the watermelon ball, the basketball prize, centred on the origin. */
export function drawWatermelon(pen, radius) {
  pen.save();
  pen.scale(radius / 100, radius / 100);
  pen.fillStyle = '#5fc24f';
  pen.beginPath();
  pen.arc(0, 0, 100, 0, FULL);
  pen.fill();
  pen.save();
  pen.clip();
  [-88, -46, 0, 46, 88].forEach((x) => stripe(pen, x));
  pen.restore();
  pen.fillStyle = '#c9f2a8';
  pen.beginPath();
  pen.ellipse(-42, -52, 17, 9, -0.7, 0, FULL);
  pen.fill();
  pen.lineWidth = 10;
  pen.strokeStyle = INK;
  pen.beginPath();
  pen.arc(0, 0, 100, 0, FULL);
  pen.stroke();
  pen.restore();
}
