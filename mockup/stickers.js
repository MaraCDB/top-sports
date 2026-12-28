const Stickers = (() => {
  const INK = "#23264d";
  const FULL = Math.PI * 2;
  const SIDE = 300;
  const DETAIL = 2;
  const BORDER = 9;
  const PET_UNITS = 275;
  const RUNNER = { width: 240, height: 264, centre: 120, sole: 242 };
  const FRAMES = { jump: 8, dizzy: 10, splash: 11, happy: 13 };
  const picture = (src) => Object.assign(new Image(), { src });
  const runnerSheet = picture("art/runner.webp");
  const keeperPictures = { ready: picture("art/keeper-ready.svg"), save: picture("art/keeper-save.svg") };
  const playerPictures = Object.fromEntries(Player.POSES.map((name) => [name, picture(Player.url(name))]));
  const KEEPER = { width: 180, height: 214, centre: 90, sole: 208 };
  const icons = Object.fromEntries(SPORTS.map(({ name, icon }) => [name, picture(`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>`)}`)]));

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

  const icon = (pen, name, x, y, size, angle = 0) => placed(pen, x, y, angle, () => pen.drawImage(icons[name], -size / 2, -size / 2, size, size));

  function keeper(pen, mood, x, y, scale, angle = 0) {
    placed(pen, x, y, angle, () => {
      pen.scale(scale, scale);
      pen.drawImage(keeperPictures[mood], -KEEPER.centre, -KEEPER.sole, KEEPER.width, KEEPER.height);
    });
  }

  function player(pen, pose, x, y, scale, angle = 0) {
    const { left, width, height, sole } = Player.BOX;
    placed(pen, x, y, angle, () => {
      pen.scale(scale, scale);
      pen.drawImage(playerPictures[pose], left, -sole, width, height);
    });
  }

  function crown(pen, x, y, size, angle = 0) {
    placed(pen, x, y, angle, () => {
      pen.scale(size, size);
      path(pen, "#ffc629", "M-30 0L-36-34L-16-18L0-42L16-18L36-34L30 0Z");
      disc(pen, 0, -10, 5, "#ee3b2b", 0);
      [[-36, -36], [0, -45], [36, -36]].forEach(([left, top]) => disc(pen, left, top, 5, "#ffe27a", 4));
    });
  }

  function heart(pen, x, y, size, angle = 0) {
    placed(pen, x, y, angle, () => {
      pen.scale(size, size);
      path(pen, "#ff5f7e", "M0 16C-26-2-18-20-7-18Q0-17 0-9Q0-17 7-18C18-20 26-2 0 16Z", 5 / size);
    });
  }

  function face(pen, x, y, size, mood) {
    placed(pen, x, y, 0, () => {
      pen.scale(size, size);
      [-1, 1].forEach((side) => {
        if (mood === "happy") line(pen, () => pen.arc(side * 15, 0, 7, Math.PI, FULL), 5);
        if (mood === "shocked") { disc(pen, side * 15, -2, 9, "#ffffff", 4); disc(pen, side * 15, -2, 3.5, INK, 0); }
        if (mood === "dizzy") line(pen, () => { pen.moveTo(side * 15 - 6, -8); pen.lineTo(side * 15 + 6, 4); pen.moveTo(side * 15 + 6, -8); pen.lineTo(side * 15 - 6, 4); }, 5);
        oval(pen, side * 27, 11, 6, 4, "#ff8f9c", 0);
      });
      if (mood === "happy") path(pen, "#a3273b", "M-9 9Q0 13 9 9Q8 22 0 22Q-8 22-9 9Z", 4);
      else oval(pen, 0, 17, 5, 7, "#a3273b", 4);
    });
  }

  function lattice(pen, x, y, width, height, step) {
    pen.save();
    pen.beginPath();
    pen.rect(x, y, width, height);
    pen.fillStyle = "#cfeaf7";
    pen.fill();
    pen.clip();
    line(pen, () => {
      for (let left = x - height; left < x + width; left += step) {
        pen.moveTo(left, y); pen.lineTo(left + height, y + height);
        pen.moveTo(left + height, y); pen.lineTo(left, y + height);
      }
    }, 3.5, "#ffffff");
    pen.restore();
  }

  function goal(pen, x, y, width, height, step = 22) {
    lattice(pen, x, y, width, height, step);
    const frame = () => { pen.moveTo(x, y + height); pen.lineTo(x, y); pen.lineTo(x + width, y); pen.lineTo(x + width, y + height); };
    line(pen, frame, 18);
    line(pen, frame, 9, "#ffffff");
  }

  function hoopBoard(pen) {
    box(pen, -82, -92, 164, 104, 12, "#ffffff", 6);
    box(pen, -34, -58, 68, 52, 5, "transparent", 6);
    line(pen, () => pen.roundRect(-34, -58, 68, 52, 5), 4, "#ee3b2b");
    line(pen, () => pen.ellipse(0, 16, 48, 13, 0, Math.PI, FULL), 13);
    line(pen, () => pen.ellipse(0, 16, 48, 13, 0, Math.PI, FULL), 6, "#ee3b2b");
  }

  function hoopNet(pen) {
    const strings = () => {
      [-46, -24, 0, 24, 46].forEach((left, index) => {
        if (index < 4) { pen.moveTo(left, 24); pen.lineTo(left * 0.62 + 16, 58); pen.lineTo(left * 0.5 + 6, 92); }
        if (index > 0) { pen.moveTo(left, 24); pen.lineTo(left * 0.62 - 16, 58); pen.lineTo(left * 0.5 - 6, 92); }
      });
    };
    line(pen, strings, 10);
    line(pen, strings, 4.5, "#ffffff");
    line(pen, () => pen.ellipse(0, 16, 48, 13, 0, 0, Math.PI), 15);
    line(pen, () => pen.ellipse(0, 16, 48, 13, 0, 0, Math.PI), 7, "#ee3b2b");
  }

  function skateboard(pen) {
    [-46, 46].forEach((left) => disc(pen, left, -10, 11, "#ffc629"));
    const board = () => { pen.moveTo(-88, -40); pen.quadraticCurveTo(-76, -24, -56, -24); pen.lineTo(56, -24); pen.quadraticCurveTo(76, -24, 88, -40); };
    line(pen, board, 17);
    line(pen, board, 8, "#e84f8a");
  }

  function sunglasses(pen) {
    line(pen, () => { pen.moveTo(-50, -10); pen.lineTo(50, -10); }, 9);
    [-1, 1].forEach((side) => {
      path(pen, "#23264d", side < 0 ? "M-44-12H-6Q-6 16-24 16Q-44 16-44-12Z" : "M44-12H6Q6 16 24 16Q44 16 44-12Z");
      line(pen, () => { pen.moveTo(side * 25 - 9, -2); pen.lineTo(side * 25, -7); }, 5, "#ffffff");
    });
  }

  function cannon(pen) {
    placed(pen, 0, -40, -0.62, () => {
      path(pen, "#4a5bb8", "M-46-26Q-66 0-46 26L62 32V-32Z", 6);
      box(pen, 54, -38, 20, 76, 7, "#ffc629", 6);
      box(pen, -18, -30, 14, 60, 4, "#ffc629", 5);
    });
    disc(pen, -8, -28, 30, "#c9824b", 6);
    disc(pen, -8, -28, 9, "#ffc629");
    line(pen, () => [0, 1, 2, 3].forEach((index) => { const angle = index * Math.PI / 4; pen.moveTo(-8 + Math.cos(angle) * 13, -28 + Math.sin(angle) * 13); pen.lineTo(-8 + Math.cos(angle) * 27, -28 + Math.sin(angle) * 27); pen.moveTo(-8 - Math.cos(angle) * 13, -28 - Math.sin(angle) * 13); pen.lineTo(-8 - Math.cos(angle) * 27, -28 - Math.sin(angle) * 27); }), 5);
  }

  function binoculars(pen) {
    box(pen, -12, -10, 24, 14, 4, "#5a6080");
    [-1, 1].forEach((side) => {
      disc(pen, side * 23, 0, 21, "#5a6080", 6);
      disc(pen, side * 23, 0, 13, "#a9dcff", 5);
      line(pen, () => pen.arc(side * 23, 0, 7, Math.PI, Math.PI * 1.5), 4, "#ffffff");
    });
  }

  function kite(pen) {
    line(pen, () => { pen.moveTo(0, 62); pen.bezierCurveTo(-36, 92, 34, 104, -6, 142); }, 5);
    [[-10, 88], [8, 116]].forEach(([left, top]) => path(pen, "#ffc629", `M${left} ${top}l-17-11v22zM${left} ${top}l17-11v22z`));
    path(pen, "#8a5fd0", "M0-66L-56-8L0 62Z", 6);
    path(pen, "#ff8fc0", "M0-66L56-8L0 62Z", 6);
    face(pen, 0, -4, 1.05, "shocked");
  }

  function tree(pen) {
    path(pen, "#a86a3a", "M-20 0Q-12-40-16-84H16Q12-40 22 0Z", 6);
    const leaves = [[-54, -108, 40], [54, -108, 40], [-34, -158, 44], [34, -158, 44], [0, -106, 48]];
    leaves.forEach(([left, top, radius]) => disc(pen, left, top, radius, "#3fae53", 11));
    leaves.forEach(([left, top, radius]) => disc(pen, left, top, radius, "#3fae53", 0));
    [[-58, -160], [14, -186]].forEach(([left, top]) => oval(pen, left, top, 13, 8, "#7dd377", 0));
    [[-70, -98], [68, -116], [44, -86]].forEach(([left, top]) => disc(pen, left, top, 8, "#ee3b2b", 4));
    face(pen, 0, -120, 1.2, "dizzy");
  }

  function globe(pen, x, y, radius) {
    disc(pen, x, y, radius, "#4fb4ee", 0);
    pen.save();
    pen.beginPath();
    pen.arc(x, y, radius, 0, FULL);
    pen.clip();
    pen.translate(x, y);
    pen.scale(radius / 80, radius / 80);
    path(pen, "#6ccb5f", "M-84-34Q-50-70-26-50Q-8-36-28-18Q-44-6-34 14Q-28 34-46 44Q-66 30-72 4Z");
    path(pen, "#6ccb5f", "M8-84Q46-70 72-40Q84-10 60-2Q40 4 36-18Q28-34 12-40Q-4-56 8-84Z");
    path(pen, "#6ccb5f", "M10 20Q34 8 52 24Q60 44 38 66Q20 70 14 48Z");
    pen.restore();
    line(pen, () => pen.arc(x, y, radius, 0, FULL), 6);
  }

  const DRAWINGS = {
    firstBaskets(pen) {
      placed(pen, 186, 108, 0.05, () => hoopBoard(pen));
      icon(pen, "Basket", 186, 132, 80, 0.3);
      placed(pen, 186, 108, 0.05, () => hoopNet(pen));
      player(pen, "win", 98, 278, 0.98, -0.1);
      star(pen, 230, 246, 22);
      star(pen, 52, 60, 17);
    },
    ballMountain(pen) {
      [[72, 230, -0.4], [228, 230, 0.8], [150, 234, 0.1]].forEach(([x, y, angle]) => icon(pen, "Basket", x, y, 98, angle));
      icon(pen, "Basket", 110, 170, 98, 0.9);
      icon(pen, "Basket", 190, 170, 98, -0.7);
      player(pen, "win", 150, 156, 0.6);
      crown(pen, 150, 40, 0.6);
      star(pen, 48, 120, 16);
      star(pen, 252, 120, 16);
    },
    cloudAim(pen) {
      player(pen, "shock", 92, 282, 0.92);
      icon(pen, "Basket", 214, 52, 76, 0.4);
      const puffs = [[166, 116, 28], [252, 116, 28], [190, 94, 30], [228, 96, 30], [210, 122, 32]];
      puffs.forEach(([x, y, radius]) => disc(pen, x, y, radius, "#ffffff", 12));
      puffs.forEach(([x, y, radius]) => disc(pen, x, y, radius, "#ffffff", 0));
      oval(pen, 210, 143, 40, 6, "#d3ecfb", 0);
      face(pen, 209, 106, 0.95, "shocked");
      [[196, 178], [212, 196], [230, 178]].forEach(([x, y]) => drop(pen, x, y, 0.8, 0));
    },
    delivery(pen) {
      placed(pen, 160, 272, -0.06, () => skateboard(pen));
      pet(pen, "tartaruga", 160, 246, 164, { armL: 2.4, armR: 2.4 }, 0.05);
      icon(pen, "Basket", 164, 56, 84, 0.5);
      speed(pen, [[22, 150, 40], [14, 186, 48], [26, 222, 34]]);
      star(pen, 254, 96, 16);
    },
    wholeTeam(pen) {
      pet(pen, "pappagallo", 150, 156, 108, { armL: 2.2, armR: 2.2 });
      icon(pen, "Basket", 150, 34, 46, 0.4);
      pet(pen, "gatto", 88, 202, 106, { armL: 2.2 });
      pet(pen, "coniglio", 212, 202, 100, { armR: 2.2 });
      pet(pen, "cane", 60, 278, 106);
      pet(pen, "criceto", 240, 278, 106);
      pet(pen, "tartaruga", 150, 280, 106, { armL: 1.6, armR: 1.6 });
    },
    fireBall(pen) {
      path(pen, "#ff7a2f", "M150 284C60 284 30 214 48 158C54 172 62 178 72 180C58 126 84 92 78 44C108 60 118 82 124 104C132 78 130 50 150 18C180 48 176 78 184 104C196 88 200 70 218 48C216 96 246 124 230 180C240 176 246 170 252 156C272 214 240 284 150 284Z", 6);
      path(pen, "#ffd23f", "M150 280C84 280 62 224 82 176C92 186 98 186 104 180C98 148 112 126 116 108C130 118 136 128 140 138C146 120 146 104 152 88C168 110 162 124 168 138C176 128 180 120 190 110C190 134 206 152 200 180C208 184 212 182 220 176C238 226 214 280 150 280Z", 0);
      icon(pen, "Basket", 150, 210, 136, 0.25);
      placed(pen, 150, 194, 0, () => sunglasses(pen));
      line(pen, () => pen.arc(154, 218, 22, 0.35, 2.2), 7);
    },
    firstGoals(pen) {
      goal(pen, 34, 60, 232, 176, 26);
      star(pen, 178, 152, 74, "#ffd23f", 11, 0.72);
      icon(pen, "Calcio", 178, 152, 104, 0.3);
      speed(pen, [[62, 206, 44], [82, 226, 34]]);
      star(pen, 72, 100, 15);
    },
    cannonGoals(pen) {
      placed(pen, 104, 274, 0, () => cannon(pen));
      [[176, 158, 20], [202, 182, 17], [160, 132, 15]].forEach(([x, y, radius]) => disc(pen, x, y, radius, "#f1f3fa"));
      icon(pen, "Calcio", 230, 92, 100, 0.4);
      speed(pen, [[142, 78, 26], [132, 100, 34]]);
      pet(pen, "criceto", 226, 278, 108, { armL: 2.4, armR: 2.4 });
      star(pen, 56, 108, 18);
      star(pen, 98, 66, 13);
    },
    lostGoal(pen) {
      goal(pen, 24, 62, 128, 92, 20);
      pet(pen, "coniglio", 178, 280, 164, { happy: 0.5, armL: 2.5, armR: 2.5, look: { x: 1, y: 0 } });
      placed(pen, 180, 176, 0.04, () => { pen.scale(0.85, 0.85); binoculars(pen); });
      icon(pen, "Calcio", 62, 236, 74, 0.6);
      pen.font = '400 62px "Bagel Fat One"';
      pen.textAlign = "center";
      placed(pen, 252, 92, 0.2, () => { pen.lineWidth = 12; pen.strokeStyle = INK; pen.strokeText("?", 0, 0); pen.fillStyle = "#ffd23f"; pen.fillText("?", 0, 0); });
    },
    keeperFriend(pen) {
      keeper(pen, "save", 150, 278, 1.14);
      icon(pen, "Calcio", 150, 216, 84, -0.2);
      heart(pen, 36, 152, 1.15, -0.3);
      heart(pen, 264, 156, 1.15, 0.3);
      heart(pen, 252, 214, 0.75, 0.1);
    },
    ballCaterpillar(pen) {
      const balls = [[52, 214, 72, 0.8], [104, 236, 76, 2], [158, 220, 80, 0.2], [198, 178, 86, 1.4]];
      balls.forEach(([x, y, size]) => [-12, 12].forEach((shift) => line(pen, () => { pen.moveTo(x + shift, y + size / 2 - 6); pen.lineTo(x + shift, y + size / 2 + 8); }, 9)));
      balls.forEach(([x, y, size, angle]) => icon(pen, "Calcio", x, y, size, angle));
      [-1, 1].forEach((side) => {
        line(pen, () => { pen.moveTo(206 + side * 16, 80); pen.quadraticCurveTo(206 + side * 20, 48, 206 + side * 38, 42); }, 7);
        disc(pen, 206 + side * 40, 40, 9, "#ff5f7e");
      });
      disc(pen, 206, 114, 54, "#8fdc5f", 6);
      face(pen, 206, 112, 1.35, "happy");
    },
    ballAvalanche(pen) {
      keeper(pen, "ready", 150, 238, 1.02);
      [[52, 188, 70, 0.2], [250, 190, 70, 1.1], [104, 208, 76, 0.7], [198, 208, 76, 2], [58, 244, 80, 1.6], [242, 244, 80, 0.4], [150, 238, 88, 0.1]].forEach(([x, y, size, angle]) => icon(pen, "Calcio", x, y, size, angle));
      icon(pen, "Calcio", 236, 62, 58, 1.3);
      star(pen, 48, 76, 16);
    },
    firstKilometre(pen) {
      box(pen, 214, 96, 14, 176, 4, "#a86a3a");
      placed(pen, 220, 74, 0.06, () => {
        box(pen, -52, -34, 104, 62, 10, "#ffffff", 6);
        pen.font = '400 38px "Bagel Fat One"';
        pen.textAlign = "center";
        pen.fillStyle = INK;
        pen.fillText("1 km", 0, 10);
      });
      pet(pen, "cane", 122, 268, 158, { walk: true, armL: 1, armR: 1 }, 0.1);
      icon(pen, "Frisbee", 130, 220, 84);
      speed(pen, [[16, 176, 30], [12, 208, 40], [22, 240, 28]]);
      dust(pen, 46, 264, 18);
    },
    worldTour(pen) {
      const orbit = (from, to) => {
        line(pen, () => pen.ellipse(150, 200, 124, 34, -0.2, from, to), 15);
        line(pen, () => pen.ellipse(150, 200, 124, 34, -0.2, from, to), 6, "#ffd23f");
      };
      orbit(Math.PI, FULL);
      globe(pen, 150, 200, 80);
      orbit(0.55, Math.PI);
      pet(pen, "cane", 150, 136, 118, { armL: 2.3, armR: 2.3 });
      icon(pen, "Frisbee", 246, 206, 74, -0.2);
      star(pen, 44, 104, 17);
      star(pen, 252, 82, 17);
    },
    starCatcher(pen) {
      [[72, 70, 26, 0], [146, 44, 30, 0], [226, 76, 26, 0], [110, 126, 28, 0], [190, 128, 30, 0], [52, 142, 18, 0], [252, 146, 18, 0]].forEach(([x, y, radius]) => star(pen, x, y, radius));
      icon(pen, "Frisbee", 150, 206, 208, 0.35);
      line(pen, () => { pen.moveTo(66, 258); pen.lineTo(48, 274); pen.moveTo(236, 256); pen.lineTo(254, 272); }, 7);
    },
    treeHit(pen) {
      placed(pen, 140, 280, 0.04, () => tree(pen));
      icon(pen, "Frisbee", 226, 122, 104, -0.5);
      star(pen, 60, 42, 13);
      star(pen, 218, 44, 15);
      [[52, 222, -0.5], [94, 246, 0.6], [214, 232, 0.4]].forEach(([x, y, angle]) => placed(pen, x, y, angle, () => path(pen, "#7dd377", "M0-14Q14 0 0 14Q-14 0 0-14Z")));
    },
    kiteHit(pen) {
      placed(pen, 126, 112, 0.24, () => { pen.scale(1.18, 1.18); kite(pen); });
      icon(pen, "Frisbee", 210, 128, 112, 0.6);
      line(pen, () => { pen.moveTo(196, 62); pen.lineTo(206, 40); pen.moveTo(226, 72); pen.lineTo(246, 56); }, 7);
      star(pen, 236, 226, 17);
    },
    flyingCatch(pen) {
      [[74, 254, 34], [228, 256, 30], [150, 264, 28]].forEach(([x, y, size]) => dust(pen, x, y, size));
      pet(pen, "cane", 154, 238, 164, { air: true, armL: 2.6, armR: 2.6 }, -0.08);
      icon(pen, "Frisbee", 142, 62, 112, -0.05);
      speed(pen, [[28, 176, 28], [24, 204, 34], [246, 180, 28], [246, 208, 34]]);
      star(pen, 44, 92, 18);
      star(pen, 254, 92, 18);
    },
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

  const pictures = [runnerSheet, ...Object.values(keeperPictures), ...Object.values(playerPictures), ...Object.values(icons)];
  const ready = Promise.all([...pictures.map((image) => image.decode()), document.fonts.load('62px "Bagel Fat One"')]);
  return { draw, ready };
})();
