const Treats = (() => {
  const INK = "#23264d";
  const FULL = Math.PI * 2;
  const isOn = new URLSearchParams(location.search).has("treat");

  function shape(pen, fill, trace, width = 0) {
    pen.beginPath();
    trace();
    pen.fillStyle = fill;
    pen.fill();
    if (!width) return;
    pen.lineWidth = width;
    pen.lineJoin = "round";
    pen.strokeStyle = INK;
    pen.stroke();
  }

  const oval = (pen, x, y, rx, ry, fill, width, turn = 0) => shape(pen, fill, () => pen.ellipse(x, y, rx, ry, turn, 0, FULL), width);
  const box = (pen, x, y, width, height, radius, fill, border = 3) => shape(pen, fill, () => pen.roundRect(x, y, width, height, radius), border);

  function sized(pen, radius, drawing) {
    pen.save();
    pen.scale(radius / 100, radius / 100);
    drawing();
    pen.restore();
  }

  function stripe(pen, x) {
    const bend = (y) => x * Math.sqrt(1 - (y / 104) ** 2);
    const rows = [-100, -75, -50, -25, 0, 25, 50, 75, 100];
    const thick = (y, index) => (index % 2 ? 13 : 6) * (1 - Math.abs(y) / 130);
    shape(pen, "#1f7a3d", () => {
      rows.forEach((y, index) => pen.lineTo(bend(y) - thick(y, index), y));
      [...rows].reverse().forEach((y, index) => pen.lineTo(bend(y) + thick(y, index), y));
      pen.closePath();
    });
  }

  /** Draws a watermelon ball centred on the origin. */
  function watermelon(pen, radius) {
    sized(pen, radius, () => {
      oval(pen, 0, 0, 100, 100, "#5fc24f");
      pen.save();
      pen.clip();
      [-88, -46, 0, 46, 88].forEach((x) => stripe(pen, x));
      pen.restore();
      oval(pen, -42, -52, 17, 9, "#c9f2a8", 0, -0.7);
      shape(pen, "transparent", () => pen.arc(0, 0, 100, 0, FULL), 10);
    });
  }

  /** Draws a meatball with tomato sauce, centred on the origin. */
  function meatball(pen, radius) {
    sized(pen, radius, () => {
      const bumps = 11;
      const edge = () => {
        for (let index = 0; index <= bumps; index += 1) {
          const angle = index * FULL / bumps;
          const before = angle - FULL / bumps / 2;
          const at = [Math.cos(angle) * 95, Math.sin(angle) * 95];
          if (index === 0) pen.moveTo(...at);
          else pen.quadraticCurveTo(Math.cos(before) * 110, Math.sin(before) * 110, ...at);
        }
        pen.closePath();
      };
      shape(pen, "#b96a35", edge);
      pen.save();
      pen.clip();
      [[-62, 38, 13, 8], [-14, 66, 15, 9], [42, 58, 11, 8], [70, 24, 9, 12], [-36, 80, 9, 6], [16, 88, 10, 6]].forEach(([x, y, rx, ry]) => oval(pen, x, y, rx, ry, "#8d4a22"));
      shape(pen, "#ea3d2f", () => {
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
      }, 7);
      oval(pen, -46, -48, 20, 9, "#ff9a86", 0, -0.7);
      [[-60, -14, 0.5], [58, -36, -0.6], [-4, -8, 1.2], [30, -72, 0.3]].forEach(([x, y, turn]) => {
        pen.save();
        pen.translate(x, y);
        pen.rotate(turn);
        shape(pen, "#fff3c4", () => pen.roundRect(-11, -4, 22, 8, 3));
        pen.restore();
      });
      pen.restore();
      [-0.55, 0.75].forEach((turn) => {
        pen.save();
        pen.translate(10, -40);
        pen.rotate(turn);
        shape(pen, "#4fb544", () => { pen.moveTo(0, 6); pen.quadraticCurveTo(-26, -18, 0, -50); pen.quadraticCurveTo(26, -18, 0, 6); }, 6);
        shape(pen, "transparent", () => { pen.moveTo(0, -2); pen.lineTo(0, -32); }, 4);
        pen.restore();
      });
      shape(pen, "transparent", edge, 10);
    });
  }

  /** Draws a flying doughnut centred on the origin, as wide as the disc. */
  function doughnut(pen) {
    oval(pen, 0, 1.5, 25, 10, "#e9a552", 3);
    shape(pen, "#ff7fb6", () => {
      pen.moveTo(-23, -1);
      pen.bezierCurveTo(-20, -11.5, 20, -11.5, 23, -1);
      pen.quadraticCurveTo(21, 5, 16, 3.4);
      pen.quadraticCurveTo(12, 8.6, 7, 5.4);
      pen.quadraticCurveTo(1, 9.4, -5, 5.6);
      pen.quadraticCurveTo(-11, 8.4, -15, 3.6);
      pen.quadraticCurveTo(-21, 5, -23, -1);
    }, 1.6);
    oval(pen, 0, -2.6, 7.5, 2.6, "#23264d");
    oval(pen, 0, -1.6, 5.6, 1.4, "#e9a552");
    [[-16, -2, 0.5, "#ffffff"], [-10, -6, -0.4, "#ffe14d"], [-9, 2, 0.9, "#6cd4ff"], [0, -7.6, 0.2, "#ffffff"], [9, -6, 0.6, "#6cd4ff"], [16, -2.4, -0.5, "#ffe14d"], [9, 2.2, -0.7, "#ffffff"], [0, 3, 0.1, "#ffe14d"]].forEach(([x, y, turn, color]) => oval(pen, x, y, 2.2, 0.95, color, 0, turn));
  }

  function scoop(pen, x, y, rx, ry, fill, shine) {
    oval(pen, x, y, rx, ry, fill, 3);
    oval(pen, x - rx * 0.4, y - ry * 0.4, rx * 0.24, ry * 0.18, shine, 0, -0.5);
  }

  const SCOOPS = [["#fff0c9", "#ffffff"], ["#7a4a2c", "#b07a52"], ["#ff8fb8", "#ffd3e4"]];

  /** Ice creams that replace the obstacles, standing on the origin with the same sizes. */
  const ICES = {
    cone(pen, width, height) {
      shape(pen, "#ff8fb8", () => {
        pen.moveTo(-width / 2, 0);
        pen.quadraticCurveTo(-width / 2 - 2, -12, -6, -12);
        pen.lineTo(6, -12);
        pen.quadraticCurveTo(width / 2 + 2, -12, width / 2, 0);
        pen.closePath();
      }, 3);
      shape(pen, "#eeb25f", () => { pen.moveTo(-9, -9); pen.lineTo(0, -height); pen.lineTo(9, -9); pen.closePath(); }, 3);
      pen.beginPath();
      [[-5, -11, 3, -21], [1, -11, 5, -16], [5, -11, -3, -21], [-1, -11, -5, -16]].forEach(([x, y, toX, toY]) => { pen.moveTo(x, y); pen.lineTo(toX, toY); });
      pen.lineWidth = 1.4;
      pen.strokeStyle = "#a9682a";
      pen.stroke();
    },
    hurdle(pen, width, height) {
      box(pen, -3, -14, 6, 14, 2, "#f1d29b");
      box(pen, -width / 2, -height, width, height - 10, [9, 9, 3, 3], "#ff5a4e");
      pen.save();
      pen.clip();
      shape(pen, "#ffc629", () => pen.rect(-width, -height + 12, width * 2, 11));
      shape(pen, "#45b7f0", () => pen.rect(-width, -height + 23, width * 2, 14));
      pen.restore();
      box(pen, -width / 2 + 4, -height + 6, 3, 18, 2, "#ffffffb0", 0);
      box(pen, -width / 2, -height, width, height - 10, [9, 9, 3, 3], "transparent");
    },
    tyres(pen, width, height) {
      const reach = width / 2;
      SCOOPS.forEach(([fill, shine], index) => scoop(pen, 0, -height * [0.4, 0.6, 0.8][index], reach - 1 - index * 3, height * 0.17, fill, shine));
      oval(pen, 0, -height + 1, 4.5, 4.5, "#e5342b", 2.5);
      shape(pen, "#45b7f0", () => { pen.moveTo(-reach, -height * 0.36); pen.lineTo(reach, -height * 0.36); pen.lineTo(reach - 8, 0); pen.lineTo(-reach + 8, 0); pen.closePath(); }, 3);
      shape(pen, "#ffffff", () => pen.rect(-reach + 5, -height * 0.23, width - 10, 5));
    }
  };

  /** Draws the ice cream cup tumbling apart; fallen goes from 0 to 1. */
  function spill(pen, width, height, fallen) {
    pen.save();
    pen.translate(-22 * fallen, -10 * fallen);
    pen.rotate(-1.5 * fallen);
    shape(pen, "#45b7f0", () => { pen.moveTo(-width / 2, -height * 0.36); pen.lineTo(width / 2, -height * 0.36); pen.lineTo(width / 2 - 8, 0); pen.lineTo(-width / 2 + 8, 0); pen.closePath(); }, 3);
    pen.restore();
    SCOOPS.forEach(([fill, shine], index) => scoop(pen, (8 + index * 30) * fallen, -13 - height * [0.24, 0.44, 0.64][index] * (1 - fallen), 15, 12, fill, shine));
  }

  const MELTED = ["#ff8fb8", "#fff0c9", "#8fe0c0", "#ffc629"];

  /** Draws a puddle of melted ice cream centred on the origin, as wide as the obstacle. */
  function melted(pen, width) {
    const reach = width / 2;
    const edge = () => {
      pen.moveTo(-reach, 1);
      pen.bezierCurveTo(-reach, -10, -reach * 0.62, -8, -reach * 0.46, -11);
      pen.bezierCurveTo(-reach * 0.2, -16, reach * 0.1, -9, reach * 0.34, -12);
      pen.bezierCurveTo(reach * 0.62, -15, reach, -9, reach, 1);
      pen.bezierCurveTo(reach, 11, reach * 0.66, 8, reach * 0.42, 12);
      pen.bezierCurveTo(reach * 0.14, 16, -reach * 0.12, 9, -reach * 0.4, 12);
      pen.bezierCurveTo(-reach * 0.72, 15, -reach, 10, -reach, 1);
      pen.closePath();
    };
    shape(pen, MELTED[0], edge);
    pen.save();
    pen.clip();
    oval(pen, -reach * 0.62, 6, reach * 0.36, 9, MELTED[2]);
    oval(pen, reach * 0.04, -7, reach * 0.36, 8, MELTED[1]);
    oval(pen, reach * 0.66, 5, reach * 0.36, 10, MELTED[3]);
    [[-0.66, -5, 0.4, "#45b7f0"], [-0.3, 5, -0.5, "#ffffff"], [0.02, -5, 0.2, "#ff5a4e"], [0.2, 6, 0.6, "#45b7f0"], [0.52, -6, -0.4, "#ffffff"], [0.72, 4, 0.5, "#ff5a4e"]].forEach(([x, y, turn, fill]) => {
      pen.save();
      pen.translate(reach * x, y);
      pen.rotate(turn);
      box(pen, -4, -1.5, 8, 3, 1.5, fill, 0);
      pen.restore();
    });
    pen.restore();
    shape(pen, "transparent", edge, 3);
  }

  return { isOn, watermelon, meatball, doughnut, ICES, MELTED, melted, spill };
})();
