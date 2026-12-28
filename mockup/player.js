const Player = (() => {
  const BOX = { left: -110, top: -120, width: 220, height: 264, sole: 257 };
  const INK = "#23264d";
  const SKIN = "#f6c79f";
  const SHADE = "#dda27f";
  const HAIR = "#e8622c";
  const SHIRT = "#2f8fe6";
  const ROUND = 'stroke-linejoin="round" stroke-linecap="round"';
  const shape = (d, fill, width = 5) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" ${ROUND}/>`;
  const stroke = (d, color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" ${ROUND}/>`;
  const dot = (x, y, radiusX, radiusY, fill, width = 0) => `<ellipse cx="${x}" cy="${y}" rx="${radiusX}" ry="${radiusY}" fill="${fill}"${width ? ` stroke="${INK}" stroke-width="${width}"` : ""}/>`;
  const ball = (x, y, size) => `<svg x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" viewBox="0 0 100 100" stroke="${INK}" stroke-width="${440 / size}" ${ROUND}>${SPORTS.find(({ name }) => name === "Basket").icon}</svg>`;

  const ARMS = {
    down: { d: "M26 48Q46 60 44 82", hand: [44, 86] },
    hip: { d: "M26 48Q66 58 58 68Q50 80 36 80", hand: [35, 81] },
    up: { d: "M26 50Q60 36 62-8", hand: [62, -14] },
    point: { d: "M26 50Q60 40 66 2", hand: [66, -4], finger: true },
    hold: { d: "M26 50Q52 62 40 80", hand: [37, 80] },
    cheek: { d: "M26 52Q62 62 46 28", hand: [42, 22] },
    run: { d: "M26 50Q56 66 62 44", hand: [63, 38] }
  };

  function arm(name, side) {
    const { d, hand: [x, y], finger } = ARMS[name];
    const tip = finger ? `M${x} ${y}L${x + 2} ${y - 17}` : "M0 0";
    return `<g transform="scale(${side} 1)">${stroke(d, INK, 21)}${finger ? stroke(tip, INK, 14) : ""}${dot(x, y, 9, 9, SKIN, 4.5)}${stroke(d, SKIN, 12)}${finger ? stroke(tip, SKIN, 6) : ""}${dot(x, y, 7, 7, SKIN)}</g>`;
  }

  const EYES = {
    open: [-17, 17].map((x) => dot(x, 4, 7.5, 9.5, INK) + dot(x + 2.5, 0, 3, 3.6, "#fff") + dot(x - 2.5, 8, 1.6, 1.8, "#fff")).join(""),
    happy: stroke("M-26 8Q-17-9-8 8M8 8Q17-9 26 8", INK, 5),
    shocked: [-17, 17].map((x) => dot(x, 3, 10, 11.5, "#fff", 4) + dot(x, 3, 3.5, 4, INK)).join("")
  };
  const MOUTHS = {
    smile: stroke("M-8 18q8 9 16 0", INK, 3.5),
    laugh: shape("M-12 16Q0 19 12 16Q10 32 0 32T-12 16Z", "#a3283f", 3.5) + dot(0, 27, 6, 3, "#ff8d97"),
    round: dot(0, 24, 6, 7.5, "#a3283f", 3.5)
  };
  const POSES = {
    ready: { left: "hip", right: "down", eyes: "open", mouth: "smile" },
    spin: { left: "hip", right: "point", eyes: "open", mouth: "laugh" },
    win: { left: "up", right: "up", eyes: "happy", mouth: "laugh" },
    hold: { left: "hold", right: "hold", eyes: "open", mouth: "smile" },
    shock: { left: "cheek", right: "cheek", eyes: "shocked", mouth: "round" },
    run: { left: "run", right: "run", eyes: "open", mouth: "laugh", legs: "run" }
  };
  const IN_FRONT = ["hold", "cheek", "hip", "run"];

  const shoe = `${shape("M-9 0H9Q24 2 23 13H-10Z", "#fff", 4)}${stroke("M-7 9H20", "#ff9f4d", 4)}`;
  const leg = (x, angle, toe) => `<g transform="translate(${x} 98) rotate(${angle})"><rect x="-7" y="-4" width="14" height="32" rx="4" fill="${SKIN}" stroke="${INK}" stroke-width="4.5"/><rect x="-8" y="13" width="16" height="14" rx="4" fill="#fff" stroke="${INK}" stroke-width="4"/><g transform="translate(0 26) scale(${toe} 1)">${shoe}</g></g>`;
  const LEGS = {
    stand: leg(-15, 0, -1) + leg(15, 0, 1),
    run: leg(-15, 48, 1) + leg(15, -38, 1)
  };

  const curls = (list) => list.map(([x, y, radius]) => dot(x, y, radius, radius, HAIR, 9)).join("") + list.map(([x, y, radius]) => dot(x, y, radius, radius, HAIR)).join("");
  const BACK_CURLS = curls([[-42, -8, 15], [42, -8, 15], [-40, -32, 18], [40, -32, 18], [-22, -50, 19], [22, -50, 19], [0, -56, 19]]);
  const SHINE = stroke("M-46-36Q-44-44-36-45M-26-58Q-20-64-12-60M12-64Q18-68 25-62", "#ff9a5c", 5);

  const HEAD = `${BACK_CURLS}${SHINE}${dot(-43, 6, 8, 10, SKIN, 5)}${dot(43, 6, 8, 10, SKIN, 5)}${dot(0, 0, 43, 39, SHADE, 5)}<clipPath id="head"><ellipse rx="40.5" ry="36.5"/></clipPath><g clip-path="url(#head)">${dot(-4, -5, 43, 39, SKIN)}${stroke("M-44-19Q0-33 44-19", INK, 21)}${stroke("M-44-19Q0-33 44-19", "#ffffff", 12)}${dot(0, -46, 46, 16, HAIR)}${dot(-29, 18, 7.5, 4.8, "#ff6f82")}${dot(29, 18, 7.5, 4.8, "#ff6f82")}${[[-32, 13], [-25, 15], [25, 15], [32, 13]].map(([x, y]) => dot(x, y, 1.7, 1.7, "#b9683f")).join("")}</g>${stroke("M-43 0A43 39 0 0 1 43 0A43 39 0 0 1-43 0", INK, 5)}`;
  const TORSO = "M-22 34Q-32 60-30 86H30Q32 60 22 34Z";
  const BODY = `${shape("M-29 78H29L33 109H4L0 98L-4 109H-33Z", "#1f6fbd")}${stroke("M-26 86L-28 104M26 86L28 104", "#ffffff", 4)}${shape(TORSO, SHIRT)}<clipPath id="shirt"><path d="${TORSO}"/></clipPath><g clip-path="url(#shirt)">${stroke("M34 30Q24 60 32 90", "#2478c8", 18)}${stroke("M-32 82H32", "#ffffff", 5)}</g>${shape(TORSO, "none")}${shape("M-12 34Q0 48 12 34", SKIN, 4)}${stroke("M-5 54H7L-1 73", INK, 9)}${stroke("M-5 54H7L-1 73", "#ffffff", 4.5)}`;

  function svg(name) {
    const { left, right, eyes, mouth, legs = "stand" } = POSES[name];
    const arms = [[left, -1], [right, 1]];
    const drawn = (inFront) => arms.filter(([kind]) => IN_FRONT.includes(kind) === inFront).map(([kind, side]) => arm(kind, side)).join("");
    const cheeks = left === "cheek";
    const props = { ready: ball(56, 62, 50), spin: ball(69, -52, 56), hold: ball(0, 66, 58) }[name] ?? "";
    const front = drawn(true);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BOX.left} ${BOX.top} ${BOX.width} ${BOX.height}" width="${BOX.width * 3}" height="${BOX.height * 3}">${drawn(false)}${LEGS[legs]}${BODY}${name === "hold" ? "" : cheeks ? "" : front}${HEAD}${EYES[eyes]}${MOUTHS[mouth]}${props}${name === "hold" || cheeks ? front : ""}</svg>`;
  }

  const url = (name) => `data:image/svg+xml,${encodeURIComponent(svg(name))}`;
  return { BOX, POSES: Object.keys(POSES), url };
})();
