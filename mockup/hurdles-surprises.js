const Surprises = (() => {
  const INK = "#23264d";
  const FULL = Math.PI * 2;
  const PET_UNITS = 275;
  const PET_HEIGHT = 58;
  const RADIUS = 18;
  const APPROACH = 0.3;
  const DEPTH = 0.25;
  const FLIGHT = { first: 4, every: 11, seconds: 5 };
  const MESSAGES = {
    cane: "Ops, il cagnolino! Ti saluta e riparte",
    gatto: "Ops, il gattino! Fa un salto e riparte",
    coniglio: "Ops, il coniglietto! Ti saluta e riparte",
    criceto: "Ops, il criceto! Fa un salto e riparte",
    tartaruga: "Ops, la tartaruga! Con calma riparte",
    basketball: "Boing! Una palla da basket scappata",
    football: "Boing! Un pallone scappato dal campo",
    watermelon: "Un'anguria che rotola? Continua a correre",
    doughnut: "Una ciambella gigante! Continua a correre",
    paper: "Carta igienica in fuga! Continua a correre"
  };

  function paint(pen, fill, trace, width = 3) {
    pen.beginPath();
    trace();
    pen.fillStyle = fill;
    pen.fill();
    if (!width) return;
    pen.lineWidth = width;
    pen.strokeStyle = INK;
    pen.stroke();
  }
  const disc = (pen, x, y, radius, fill, width) => paint(pen, fill, () => pen.arc(x, y, radius, 0, FULL), width);

  function line(pen, trace, width = 2.5, color = INK) {
    pen.beginPath();
    trace();
    pen.lineWidth = width;
    pen.strokeStyle = color;
    pen.stroke();
  }

  const ROLLING = {
    basketball(pen) {
      disc(pen, 0, 0, RADIUS, "#f58a2c");
      line(pen, () => { pen.moveTo(-RADIUS, 0); pen.lineTo(RADIUS, 0); pen.moveTo(0, -RADIUS); pen.lineTo(0, RADIUS); });
      line(pen, () => pen.arc(-22, 0, 16, -0.9, 0.9));
      line(pen, () => pen.arc(22, 0, 16, Math.PI - 0.9, Math.PI + 0.9));
    },
    football(pen) {
      disc(pen, 0, 0, RADIUS, "#ffffff");
      const corner = (index, radius) => [Math.cos(index * FULL / 5) * radius, Math.sin(index * FULL / 5) * radius];
      paint(pen, INK, () => { [0, 1, 2, 3, 4].forEach((index) => pen.lineTo(...corner(index, 7))); pen.closePath(); }, 0);
      [0, 1, 2, 3, 4].forEach((index) => {
        line(pen, () => { pen.moveTo(...corner(index, 7)); pen.lineTo(...corner(index, 14)); }, 2);
        disc(pen, ...corner(index, 15), 3.4, INK, 0);
      });
    },
    watermelon(pen) {
      disc(pen, 0, 0, RADIUS, "#4fae4a");
      [-10, 0, 10].forEach((x) => line(pen, () => { pen.moveTo(x * 0.5, -15); pen.quadraticCurveTo(x * 1.7, 0, x * 0.5, 15); }, 4, "#24723a"));
      line(pen, () => { pen.moveTo(0, -RADIUS); pen.lineTo(4, -RADIUS - 6); }, 4);
    },
    doughnut(pen) {
      disc(pen, 0, 0, RADIUS, "#e0a35a");
      disc(pen, 0, 0, RADIUS - 3, "#ff8fc0", 0);
      disc(pen, 0, 0, 6, "#e2794f");
      ["#ffffff", "#ffc629", "#3f9fe0", "#ffffff", "#ffc629", "#3f9fe0"].forEach((color, index) => {
        const angle = index * FULL / 6;
        line(pen, () => { pen.moveTo(Math.cos(angle) * 9, Math.sin(angle) * 9); pen.lineTo(Math.cos(angle + 0.25) * 12.5, Math.sin(angle + 0.25) * 12.5); }, 2.8, color);
      });
    },
    paper(pen) {
      disc(pen, 0, 0, RADIUS, "#ffffff");
      disc(pen, 0, 0, 11, "#ffffff", 1.5);
      disc(pen, 0, 0, 6, "#c79a6b");
    }
  };

  function drawPaperTail(pen, time) {
    const wave = Math.sin(time * 9) * 3;
    const trace = () => { pen.moveTo(0, 16); pen.quadraticCurveTo(30, 17 + wave, 52, 15); pen.quadraticCurveTo(74, 12 - wave, 96, 15); };
    line(pen, trace, 9);
    line(pen, trace, 4.5, "#ffffff");
  }

  function drawRolling(pen, who, { distance, runnerX, feet, time, sinceHit }) {
    const bounce = sinceHit === null ? 0 : Math.min(1, sinceHit / 0.9);
    const x = runnerX + distance * (1 + APPROACH) + bounce * 130;
    const lift = bounce ? Math.sin(bounce * Math.PI) * 90 : Math.abs(Math.sin(distance / 45)) * 5;
    paint(pen, "#23264d33", () => pen.ellipse(x, feet + 1, RADIUS, 5, 0, 0, FULL), 0);
    pen.save();
    pen.translate(x, feet - RADIUS - lift);
    if (who === "paper") drawPaperTail(pen, time);
    pen.rotate(x / RADIUS);
    ROLLING[who](pen);
    pen.restore();
  }

  function drawPet(pen, who, height, pose) {
    pen.save();
    pen.scale(height / PET_UNITS, height / PET_UNITS);
    Art.pet(pen, who, Art.KINDS[who].pal[0], pose);
    pen.restore();
  }

  function drawAnimal(pen, who, { distance, runnerX, feet, time, sinceHit }) {
    const depth = Math.max(-100, Math.min(290, distance)) * DEPTH;
    const isHit = sinceHit !== null && sinceHit < 1.2;
    const lift = isHit ? Math.abs(Math.sin(Math.min(1, sinceHit / 0.6) * Math.PI)) * 24 : 0;
    const wave = Math.sin(time * 14) * 0.25;
    pen.save();
    pen.translate(runnerX + distance, feet - depth);
    paint(pen, "#23264d33", () => pen.ellipse(0, 1, 18, 5, 0, 0, FULL), 0);
    pen.translate(0, -lift);
    drawPet(pen, who, PET_HEIGHT * (1 - depth * 0.0025), { t: time, happy: 1, walk: !isHit, armL: 0.4, armR: isHit ? 2.4 + wave : 0.6 + wave, mouth: isHit ? 0.6 : 0, look: { x: isHit ? -1 : 0, y: 0 } });
    pen.restore();
  }

  /** Draws a surprise. It reaches the runner's lane exactly when the runner reaches it, whatever the speed. */
  function drawCrossing(pen, surprise, scene) {
    (surprise.rolls ? drawRolling : drawAnimal)(pen, surprise.who, scene);
  }

  /** Draws an animal that runs along the track, or stands cheering when it is not running. */
  function drawRunningPet(pen, who, { x, feet, lift, time, isRunning, height = PET_HEIGHT }) {
    pen.save();
    pen.translate(x, feet);
    paint(pen, "#23264d33", () => pen.ellipse(0, 1, height * 0.31, height * 0.09, 0, 0, FULL), 0);
    pen.translate(0, -lift);
    drawPet(pen, who, height, { t: time * 1.8, happy: 1, walk: isRunning, armL: isRunning ? 0.6 + Math.sin(time * 16) * 0.4 : 2.2, armR: isRunning ? 0.6 - Math.sin(time * 16) * 0.4 : 2.2, look: { x: isRunning ? 1 : 0, y: 0 } });
    pen.restore();
  }

  function drawBalloon(pen, time) {
    pen.rotate(Math.sin(time * 3) * 0.1);
    line(pen, () => { pen.moveTo(0, 30); pen.quadraticCurveTo(7, 52, 0, 76); }, 2);
    paint(pen, "#f8708c", () => { pen.moveTo(-6, 38); pen.lineTo(0, 30); pen.lineTo(6, 38); pen.closePath(); });
    paint(pen, "#f8708c", () => pen.ellipse(0, 0, 25, 31, 0, 0, FULL));
    paint(pen, "#ffffffc0", () => pen.ellipse(-9, -12, 4, 8, 0.5, 0, FULL), 0);
  }

  /** Draws the parrot or the balloon that now and then flies over the track, only to be looked at. */
  function drawFlyer(pen, time, width) {
    const since = time - FLIGHT.first;
    const age = since % FLIGHT.every;
    if (since < 0 || age > FLIGHT.seconds) return;
    const isParrot = Math.floor(since / FLIGHT.every) % 2 === 0;
    const flap = Math.sin(time * 20) * 0.8;
    pen.save();
    pen.translate(width + 50 - (width + 100) * age / FLIGHT.seconds, 230 + Math.sin(age * 2.4) * 22);
    if (isParrot) drawPet(pen, "pappagallo", 62, { t: time, happy: 1, armL: 1.5 + flap, armR: 1.5 + flap, look: { x: -1, y: 0 } });
    else drawBalloon(pen, time);
    pen.restore();
  }

  return { MESSAGES, drawCrossing, drawRunningPet, drawFlyer };
})();
