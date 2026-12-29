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

/** Fills the shape that `trace` adds to the path and, when `line` is not 0, outlines it in ink with that width. */
export function paintShape(pen, fill, trace, line = 0) {
  pen.beginPath();
  trace();
  pen.fillStyle = fill;
  pen.fill();
  if (!line) return;
  pen.lineWidth = line;
  pen.lineJoin = 'round';
  pen.strokeStyle = INK;
  pen.stroke();
}

function traceMeatball(pen) {
  const bumps = 11;
  pen.moveTo(95, 0);
  for (let bump = 1; bump <= bumps; bump += 1) {
    const end = (bump * FULL) / bumps;
    const middle = end - FULL / bumps / 2;
    pen.quadraticCurveTo(Math.cos(middle) * 110, Math.sin(middle) * 110, Math.cos(end) * 95, Math.sin(end) * 95);
  }
  pen.closePath();
}

function traceSauce(pen) {
  pen.moveTo(-120, -120);
  pen.lineTo(-120, 4);
  pen.quadraticCurveTo(-84, 30, -66, 0);
  pen.quadraticCurveTo(-50, -14, -40, 14);
  pen.quadraticCurveTo(-26, 58, -8, 18);
  pen.quadraticCurveTo(4, -8, 22, 10);
  pen.quadraticCurveTo(44, 44, 58, 4);
  pen.quadraticCurveTo(76, -22, 120, 8);
  pen.lineTo(120, -120);
  pen.closePath();
}

function paintTurned(pen, x, y, turn, paint) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  paint();
  pen.restore();
}

function paintLeaf(pen) {
  paintShape(pen, '#4fb544', () => {
    pen.moveTo(0, 6);
    pen.quadraticCurveTo(-26, -18, 0, -50);
    pen.quadraticCurveTo(26, -18, 0, 6);
  }, 6);
  pen.beginPath();
  pen.moveTo(0, -2);
  pen.lineTo(0, -32);
  pen.lineWidth = 4;
  pen.stroke();
}

/** Draws the meatball with tomato sauce, the football prize, centred on the origin. */
export function drawMeatball(pen, radius) {
  pen.save();
  pen.scale(radius / 100, radius / 100);
  paintShape(pen, '#b96a35', () => traceMeatball(pen));
  pen.save();
  pen.clip();
  [[-62, 38, 13, 8], [-14, 66, 15, 9], [42, 58, 11, 8], [70, 24, 9, 12], [-36, 80, 9, 6], [16, 88, 10, 6]].forEach(([x, y, width, height]) =>
    paintShape(pen, '#8d4a22', () => pen.ellipse(x, y, width, height, 0, 0, FULL)),
  );
  paintShape(pen, '#ea3d2f', () => traceSauce(pen), 7);
  paintShape(pen, '#ff9a86', () => pen.ellipse(-46, -48, 20, 9, -0.7, 0, FULL));
  [[-60, -14, 0.5], [58, -36, -0.6], [-4, -8, 1.2], [30, -72, 0.3]].forEach(([x, y, turn]) =>
    paintTurned(pen, x, y, turn, () => paintShape(pen, '#fff3c4', () => pen.roundRect(-11, -4, 22, 8, 3))),
  );
  pen.restore();
  [-0.55, 0.75].forEach((turn) => paintTurned(pen, 10, -40, turn, () => paintLeaf(pen)));
  pen.beginPath();
  traceMeatball(pen);
  pen.lineWidth = 10;
  pen.lineJoin = 'round';
  pen.strokeStyle = INK;
  pen.stroke();
  pen.restore();
}
