const Stickers = (() => {
  const INK = "#23264d";
  const FULL = Math.PI * 2;
  const SIDE = 300;
  const DETAIL = 2;
  const BORDER = 9;
  const PET_UNITS = 275;
  const RUNNER = { width: 240, height: 264, centre: 120, sole: 242 };
  const FRAMES = { jump: 8, dizzy: 10, splash: 11, happy: 13 };
  const runnerSheet = Object.assign(new Image(), { src: "art/runner.webp" });

  function paint(pen, fill, trace, width = 5) {
    pen.beginPath();
    trace();
    pen.fillStyle = fill;
    pen.fill();
    if (!width) return;
    pen.lineWidth = width;
    pen.strokeStyle = INK;
    pen.stroke();
  }

  function line(pen, trace, width = 5, color = INK) {
    pen.beginPath();
    trace();
    pen.lineWidth = width;
    pen.strokeStyle = color;
    pen.stroke();
  }

  const disc = (pen, x, y, radius, fill, width) => paint(pen, fill, () => pen.arc(x, y, radius, 0, FULL), width);
  const oval = (pen, x, y, rx, ry, fill, width) => paint(pen, fill, () => pen.ellipse(x, y, rx, ry, 0, 0, FULL), width);
  const box = (pen, x, y, width, height, radius, fill, border) => paint(pen, fill, () => pen.roundRect(x, y, width, height, radius), border);
  const path = (pen, fill, shape, width) => {
    const outline = new Path2D(shape);
    pen.fillStyle = fill;
    pen.fill(outline);
    if (width === 0) return;
    pen.lineWidth = width ?? 5;
    pen.strokeStyle = INK;
    pen.stroke(outline);
  };

  function placed(pen, x, y, angle, drawing) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(angle);
    drawing();
    pen.restore();
  }

  function runner(pen, frame, x, y, scale, angle = 0) {
    placed(pen, x, y, angle, () => {
      pen.scale(scale, scale);
      pen.drawImage(runnerSheet, frame * RUNNER.width, 0, RUNNER.width, RUNNER.height, -RUNNER.centre, -RUNNER.sole, RUNNER.width, RUNNER.height);
    });
  }

  function pet(pen, kind, x, y, height, pose = {}, angle = 0) {
    placed(pen, x, y, angle, () => {
      pen.scale(height / PET_UNITS, height / PET_UNITS);
      Art.pet(pen, kind, Art.KINDS[kind].pal[0], { t: 0.4, happy: 1, armL: 0.5, armR: 0.5, ...pose });
    });
  }

  function star(pen, x, y, radius, fill = "#ffd23f", points = 5, depth = 0.48) {
    paint(pen, fill, () => {
      for (let index = 0; index < points * 2; index += 1) {
        const reach = index % 2 ? radius * depth : radius;
        const angle = index * Math.PI / points - Math.PI / 2;
        pen.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
      }
      pen.closePath();
    });
  }

  function stripedBar(pen, width, height) {
    pen.save();
    pen.beginPath();
    pen.roundRect(-width / 2, 0, width, height, 6);
    pen.fillStyle = "#ffffff";
    pen.fill();
    pen.clip();
    pen.fillStyle = "#ee3b2b";
    for (let x = -width / 2 - 12; x < width / 2; x += 46) {
      pen.beginPath();
      pen.moveTo(x + 14, 0);
      pen.lineTo(x + 37, 0);
      pen.lineTo(x + 23, height);
      pen.lineTo(x, height);
      pen.fill();
    }
    pen.restore();
    paint(pen, "transparent", () => pen.roundRect(-width / 2, 0, width, height, 6));
  }

  function hurdle(pen, width, height) {
    [-1, 1].forEach((side) => {
      box(pen, side * width * 0.36 - 5, -height + 14, 10, height - 18, 3, "#8f98b8");
      box(pen, side * width * 0.36 - 19, -9, 38, 10, 4, "#8f98b8");
    });
    pen.save();
    pen.translate(0, -height);
    stripedBar(pen, width, 30);
    pen.restore();
  }

  function cone(pen) {
    path(pen, "#ff7a2f", "M-22-8L-7-70Q0-76 7-70L22-8Z");
    path(pen, "#ffffff", "M-17-28L-12.5-47L12.5-47L17-28Z");
    box(pen, -32, -10, 64, 12, 5, "#ff7a2f");
  }

  function tyre(pen, x, y, radius) {
    disc(pen, x, y, radius, "#474c6b");
    disc(pen, x, y, radius * 0.72, "#5a6080", 0);
    disc(pen, x, y, radius * 0.45, "#ffc629");
  }

  function dust(pen, x, y, size) {
    const puffs = [[-0.8, 0.1, 0.55], [0.8, 0.1, 0.55], [0, -0.3, 0.75]];
    puffs.forEach(([left, top, radius]) => disc(pen, x + left * size, y + top * size, radius * size, "#f3e3c8"));
    puffs.forEach(([left, top, radius]) => disc(pen, x + left * size, y + top * size, radius * size - 2.5, "#f3e3c8", 0));
  }

  function helmet(pen) {
    path(pen, "#ffc629", "M-50 2C-50-62 50-62 50 2Z");
    path(pen, "#ffdf7a", "M-12-46Q0-52 12-46L10 0L-10 0Z");
    box(pen, -60, -4, 124, 14, 7, "#ffc629");
  }

  function bananaPeel(pen) {
    path(pen, "#ffd23f", "M-6-30C-34-34-70-14-84 8Q-78 18-68 12C-50 0-32-4-14-2Z");
    path(pen, "#ffd23f", "M6-30C34-34 70-14 84 8Q78 18 68 12C50 0 32-4 14-2Z");
    path(pen, "#fff3b8", "M-16-26C-34-8-34 12-26 26Q-14 30-10 20C-8 8-2 0 4-8Z");
    path(pen, "#ffe27a", "M16-26C34-8 34 12 26 26Q14 30 10 20C8 8 2 0-4-8Z");
    path(pen, "#ffd23f", "M-18-22Q-14-44-6-56L8-56Q14-42 18-22Q0-10-18-22Z");
    path(pen, "#8a5a3c", "M-7-54L-5-68L8-68L9-54Z");
  }

  const drop = (pen, x, y, size, angle) => placed(pen, x, y, angle, () => {
    pen.scale(size, size);
    path(pen, "#5fc0f5", "M0-16C10-2 11 12 0 12C-11 12-10-2 0-16Z", 5 / size);
  });

  const speed = (pen, marks) => marks.forEach(([x, y, length]) => line(pen, () => { pen.moveTo(x, y); pen.lineTo(x + length, y); }, 7));

  const DRAWINGS = {
    jumps(pen) {
      placed(pen, 158, 274, 0, () => hurdle(pen, 190, 82));
      speed(pen, [[34, 82, 34], [22, 112, 36], [40, 142, 26]]);
      runner(pen, FRAMES.jump, 158, 196, 0.8, -0.08);
      star(pen, 252, 58, 20);
      star(pen, 268, 108, 12);
    },
    wreck(pen) {
      dust(pen, 52, 246, 30);
      dust(pen, 250, 246, 30);
      placed(pen, 76, 222, -0.62, () => stripedBar(pen, 118, 28));
      placed(pen, 226, 200, 0.7, () => stripedBar(pen, 112, 28));
      runner(pen, FRAMES.happy, 150, 218, 0.86);
      placed(pen, 149, 60, 0, () => { pen.scale(0.86, 0.86); helmet(pen); });
      tyre(pen, 112, 246, 29);
      tyre(pen, 176, 250, 25);
      placed(pen, 214, 262, 1.3, () => { pen.scale(0.8, 0.8); cone(pen); });
      star(pen, 46, 128, 14);
      star(pen, 254, 122, 14);
    },
    friends(pen) {
      pet(pen, "coniglio", 150, 186, 114, { armL: 2.4, armR: 2.4 });
      pet(pen, "cane", 72, 200, 128, { armL: 2.2 });
      pet(pen, "gatto", 228, 200, 128, { armR: 2.2 });
      pet(pen, "tartaruga", 106, 274, 116);
      pet(pen, "criceto", 194, 274, 116);
    },
    sorry(pen) {
      star(pen, 162, 128, 104, "#ffd23f", 11, 0.7);
      star(pen, 162, 128, 72, "#fff3b8", 11, 0.7);
      runner(pen, FRAMES.dizzy, 86, 266, 0.84);
      pet(pen, "cane", 206, 264, 142, { happy: 0.3, mouth: 0.8, armL: 2.3, armR: 2.3, look: { x: -1, y: 0 } }, 0.16);
    },
    splash(pen) {
      path(pen, "#5fc0f5", "M36 246C18 190 30 168 22 134C52 156 62 180 74 200C78 160 72 132 92 104C106 140 108 168 116 196L186 196C194 168 196 140 210 104C230 132 224 160 228 200C240 180 250 156 280 134C272 168 284 190 266 246Z");
      oval(pen, 151, 246, 122, 30, "#3f9fe0");
      oval(pen, 128, 238, 70, 10, "#a9dcff", 0);
      runner(pen, FRAMES.splash, 150, 246, 0.88);
      path(pen, "#8fd6ff", "M62 262C54 238 60 226 56 210C74 220 82 234 90 246C96 232 96 222 106 210C116 226 116 238 122 250C134 240 140 232 152 226C156 240 164 244 172 252C178 238 180 226 192 212C202 226 202 236 208 248C216 234 226 222 244 212C240 228 246 240 238 262Q150 288 62 262Z");
      drop(pen, 52, 84, 1.1, -0.5);
      drop(pen, 254, 82, 1.1, 0.5);
      drop(pen, 28, 112, 0.8, -0.7);
    },
    slip(pen) {
      oval(pen, 150, 264, 112, 14, "#cfd6ec", 0);
      placed(pen, 206, 238, -0.22, () => { pen.scale(0.92, 0.92); bananaPeel(pen); });
      runner(pen, FRAMES.happy, 204, 204, 0.88, -0.74);
      speed(pen, [[112, 244, 26], [84, 262, 40]]);
      line(pen, () => pen.arc(150, 150, 118, -0.95, -0.15), 7);
      star(pen, 218, 62, 18);
      star(pen, 38, 206, 14);
    }
  };

  const canvas = () => Object.assign(document.createElement("canvas"), { width: SIDE * DETAIL, height: SIDE * DETAIL });

  function tinted(source, color) {
    const copy = canvas();
    const pen = copy.getContext("2d");
    pen.drawImage(source, 0, 0);
    pen.globalCompositeOperation = "source-in";
    pen.fillStyle = color;
    pen.fillRect(0, 0, copy.width, copy.height);
    return copy;
  }

  function cutOut(pen, source, color) {
    const silhouette = tinted(source, color);
    for (let index = 0; index < 40; index += 1) {
      const angle = index * FULL / 40;
      pen.drawImage(silhouette, Math.cos(angle) * BORDER * DETAIL, Math.sin(angle) * BORDER * DETAIL);
    }
    pen.drawImage(silhouette, 0, 0);
  }

  /** Draws one sticker on its canvas: die-cut with a white border when won, a plain silhouette when still missing. */
  function draw(target, name, isWon) {
    const art = canvas();
    const artPen = art.getContext("2d");
    artPen.scale(DETAIL, DETAIL);
    artPen.lineCap = artPen.lineJoin = "round";
    DRAWINGS[name](artPen);
    Object.assign(target, { width: art.width, height: art.height });
    const pen = target.getContext("2d");
    cutOut(pen, art, isWon ? "#ffffff" : "#e9d8b6");
    pen.drawImage(isWon ? art : tinted(art, "#c4ac80"), 0, 0);
  }

  return { draw, ready: runnerSheet.decode() };
})();
