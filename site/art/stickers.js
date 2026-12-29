import { SPORTS } from '../data.js';
import { FULL, INK, loadImages } from '../sports/scene.js';
import { playerUrl } from './player.js';
import {
  bananaPeel,
  binoculars,
  box,
  cannon,
  cone,
  crown,
  disc,
  drop,
  dust,
  face,
  globe,
  goal,
  heart,
  helmet,
  hoopBoard,
  hoopNet,
  hurdle,
  kite,
  line,
  oval,
  path,
  pet,
  placed,
  skateboard,
  speed,
  star,
  stripedBar,
  strokes,
  sunglasses,
  tree,
  tyre,
} from './sticker-parts.js';

const SIDE = 300;
const DETAIL = 2;
const BORDER = 9;
const BORDER_STEPS = 40;
const WON = { border: '#ffffff' };
const MISSING = { border: '#e9d8b6', fill: '#c4ac80' };
const RUNNER = { width: 240, height: 264, centre: 120, sole: 242 };
const KEEPER = { width: 180, height: 214, centre: 90, sole: 208 };
const PLAYER = { width: 220, height: 264, centre: 110, sole: 257 };
const FRAMES = { jump: 8, dizzy: 10, splash: 11, happy: 13 };

const iconUrl = (shapes) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`)}`;

const SOURCES = {
  ...Object.fromEntries(SPORTS.map(({ id, icon }) => [id, iconUrl(icon)])),
  runner: 'runner.webp',
  keeperReady: 'keeper-ready.svg',
  keeperSave: 'keeper-save.svg',
  playerWin: playerUrl('win'),
  playerShock: playerUrl('shock'),
};

function createStamps(pen, pictures) {
  const missing = new Set();

  function stamp(name, x, y, angle, draw) {
    const picture = pictures[name];
    if (picture) placed(pen, x, y, angle, () => draw(picture));
    else missing.add(name);
  }

  function figure(name, { width, height, centre, sole }, frame, x, y, scale, angle = 0) {
    stamp(name, x, y, angle, (picture) => {
      pen.scale(scale, scale);
      if (frame === null) pen.drawImage(picture, -centre, -sole, width, height);
      else pen.drawImage(picture, frame * width, 0, width, height, -centre, -sole, width, height);
    });
  }

  return {
    missing,
    icon: (sport, x, y, size, angle = 0) => stamp(sport, x, y, angle, (picture) => pen.drawImage(picture, -size / 2, -size / 2, size, size)),
    keeper: (name, ...place) => figure(name, KEEPER, null, ...place),
    player: (name, ...place) => figure(name, PLAYER, null, ...place),
    runner: (frame, ...place) => figure('runner', RUNNER, frame, ...place),
  };
}

const DRAWINGS = {
  firstBaskets(pen, { icon, player }) {
    placed(pen, 186, 108, 0.05, () => hoopBoard(pen));
    icon('basket', 186, 132, 80, 0.3);
    placed(pen, 186, 108, 0.05, () => hoopNet(pen));
    player('playerWin', 98, 278, 0.98, -0.1);
    star(pen, 230, 246, 22);
    star(pen, 52, 60, 17);
  },
  ballMountain(pen, { icon, player }) {
    [[72, 230, -0.4], [228, 230, 0.8], [150, 234, 0.1]].forEach(([x, y, angle]) => icon('basket', x, y, 98, angle));
    icon('basket', 110, 170, 98, 0.9);
    icon('basket', 190, 170, 98, -0.7);
    player('playerWin', 150, 156, 0.6);
    crown(pen, 150, 40, 0.6);
    star(pen, 48, 120, 16);
    star(pen, 252, 120, 16);
  },
  cloudAim(pen, { icon, player }) {
    player('playerShock', 92, 282, 0.92);
    icon('basket', 214, 52, 76, 0.4);
    const puffs = [[166, 116, 28], [252, 116, 28], [190, 94, 30], [228, 96, 30], [210, 122, 32]];
    puffs.forEach(([x, y, radius]) => disc(pen, x, y, radius, '#ffffff', 12));
    puffs.forEach(([x, y, radius]) => disc(pen, x, y, radius, '#ffffff', 0));
    oval(pen, 210, 143, 40, 6, '#d3ecfb', 0);
    face(pen, 209, 106, 0.95, 'shocked');
    [[196, 178], [212, 196], [230, 178]].forEach(([x, y]) => drop(pen, x, y, 0.8, 0));
  },
  delivery(pen, { icon }) {
    placed(pen, 160, 272, -0.06, () => skateboard(pen));
    pet(pen, 'turtle', 160, 246, 164, { armL: 2.4, armR: 2.4 }, 0.05);
    icon('basket', 164, 56, 84, 0.5);
    speed(pen, [[22, 150, 40], [14, 186, 48], [26, 222, 34]]);
    star(pen, 254, 96, 16);
  },
  wholeTeam(pen, { icon }) {
    pet(pen, 'parrot', 150, 156, 108, { armL: 2.2, armR: 2.2 });
    icon('basket', 150, 34, 46, 0.4);
    pet(pen, 'cat', 88, 202, 106, { armL: 2.2 });
    pet(pen, 'rabbit', 212, 202, 100, { armR: 2.2 });
    pet(pen, 'dog', 60, 278, 106);
    pet(pen, 'hamster', 240, 278, 106);
    pet(pen, 'turtle', 150, 280, 106, { armL: 1.6, armR: 1.6 });
  },
  fireBall(pen, { icon }) {
    path(pen, '#ff7a2f', 'M150 284C60 284 30 214 48 158C54 172 62 178 72 180C58 126 84 92 78 44C108 60 118 82 124 104C132 78 130 50 150 18C180 48 176 78 184 104C196 88 200 70 218 48C216 96 246 124 230 180C240 176 246 170 252 156C272 214 240 284 150 284Z', 6);
    path(pen, '#ffd23f', 'M150 280C84 280 62 224 82 176C92 186 98 186 104 180C98 148 112 126 116 108C130 118 136 128 140 138C146 120 146 104 152 88C168 110 162 124 168 138C176 128 180 120 190 110C190 134 206 152 200 180C208 184 212 182 220 176C238 226 214 280 150 280Z', 0);
    icon('basket', 150, 210, 136, 0.25);
    placed(pen, 150, 194, 0, () => sunglasses(pen));
    line(pen, () => pen.arc(154, 218, 22, 0.35, 2.2), 7);
  },
  firstGoals(pen, { icon }) {
    goal(pen, 34, 60, 232, 176, 26);
    star(pen, 178, 152, 74, '#ffd23f', 11, 0.72);
    icon('football', 178, 152, 104, 0.3);
    speed(pen, [[62, 206, 44], [82, 226, 34]]);
    star(pen, 72, 100, 15);
  },
  cannonGoals(pen, { icon }) {
    placed(pen, 104, 274, 0, () => cannon(pen));
    [[176, 158, 20], [202, 182, 17], [160, 132, 15]].forEach(([x, y, radius]) => disc(pen, x, y, radius, '#f1f3fa'));
    icon('football', 230, 92, 100, 0.4);
    speed(pen, [[142, 78, 26], [132, 100, 34]]);
    pet(pen, 'hamster', 226, 278, 108, { armL: 2.4, armR: 2.4 });
    star(pen, 56, 108, 18);
    star(pen, 98, 66, 13);
  },
  lostGoal(pen, { icon }) {
    goal(pen, 24, 62, 128, 92, 20);
    pet(pen, 'rabbit', 178, 280, 164, { happy: 0.5, armL: 2.5, armR: 2.5, look: { x: 1, y: 0 } });
    placed(pen, 180, 176, 0.04, () => {
      pen.scale(0.85, 0.85);
      binoculars(pen);
    });
    icon('football', 62, 236, 74, 0.6);
    pen.font = '400 62px "Bagel Fat One"';
    pen.textAlign = 'center';
    placed(pen, 252, 92, 0.2, () => {
      pen.lineWidth = 12;
      pen.strokeStyle = INK;
      pen.strokeText('?', 0, 0);
      pen.fillStyle = '#ffd23f';
      pen.fillText('?', 0, 0);
    });
  },
  keeperFriend(pen, { icon, keeper }) {
    keeper('keeperSave', 150, 278, 1.14);
    icon('football', 150, 216, 84, -0.2);
    heart(pen, 36, 152, 1.15, -0.3);
    heart(pen, 264, 156, 1.15, 0.3);
    heart(pen, 252, 214, 0.75, 0.1);
  },
  ballCaterpillar(pen, { icon }) {
    const balls = [[52, 214, 72, 0.8], [104, 236, 76, 2], [158, 220, 80, 0.2], [198, 178, 86, 1.4]];
    const legs = balls.flatMap(([x, y, size]) => [-12, 12].map((shift) => [x + shift, y + size / 2 - 6, x + shift, y + size / 2 + 8]));
    strokes(pen, legs, 9);
    balls.forEach(([x, y, size, angle]) => icon('football', x, y, size, angle));
    [-1, 1].forEach((side) => {
      const feeler = () => {
        pen.moveTo(206 + side * 16, 80);
        pen.quadraticCurveTo(206 + side * 20, 48, 206 + side * 38, 42);
      };
      line(pen, feeler, 7);
      disc(pen, 206 + side * 40, 40, 9, '#ff5f7e');
    });
    disc(pen, 206, 114, 54, '#8fdc5f', 6);
    face(pen, 206, 112, 1.35, 'happy');
  },
  ballAvalanche(pen, { icon, keeper }) {
    keeper('keeperReady', 150, 238, 1.02);
    const balls = [[52, 188, 70, 0.2], [250, 190, 70, 1.1], [104, 208, 76, 0.7], [198, 208, 76, 2], [58, 244, 80, 1.6], [242, 244, 80, 0.4], [150, 238, 88, 0.1]];
    balls.forEach(([x, y, size, angle]) => icon('football', x, y, size, angle));
    icon('football', 236, 62, 58, 1.3);
    star(pen, 48, 76, 16);
  },
  firstKilometre(pen, { icon }) {
    box(pen, 214, 96, 14, 176, 4, '#a86a3a');
    placed(pen, 220, 74, 0.06, () => {
      box(pen, -52, -34, 104, 62, 10, '#ffffff', 6);
      pen.font = '400 38px "Bagel Fat One"';
      pen.textAlign = 'center';
      pen.fillStyle = INK;
      pen.fillText('1 km', 0, 10);
    });
    pet(pen, 'dog', 122, 268, 158, { walk: true, armL: 1, armR: 1 }, 0.1);
    icon('frisbee', 130, 220, 84);
    speed(pen, [[16, 176, 30], [12, 208, 40], [22, 240, 28]]);
    dust(pen, 46, 264, 18);
  },
  worldTour(pen, { icon }) {
    const orbit = (from, to) => {
      line(pen, () => pen.ellipse(150, 200, 124, 34, -0.2, from, to), 15);
      line(pen, () => pen.ellipse(150, 200, 124, 34, -0.2, from, to), 6, '#ffd23f');
    };
    orbit(Math.PI, FULL);
    globe(pen, 150, 200, 80);
    orbit(0.55, Math.PI);
    pet(pen, 'dog', 150, 136, 118, { armL: 2.3, armR: 2.3 });
    icon('frisbee', 246, 206, 74, -0.2);
    star(pen, 44, 104, 17);
    star(pen, 252, 82, 17);
  },
  starCatcher(pen, { icon }) {
    [[72, 70, 26], [146, 44, 30], [226, 76, 26], [110, 126, 28], [190, 128, 30], [52, 142, 18], [252, 146, 18]].forEach(([x, y, radius]) => star(pen, x, y, radius));
    icon('frisbee', 150, 206, 208, 0.35);
    strokes(pen, [[66, 258, 48, 274], [236, 256, 254, 272]], 7);
  },
  treeHit(pen, { icon }) {
    placed(pen, 140, 280, 0.04, () => tree(pen));
    icon('frisbee', 226, 122, 104, -0.5);
    star(pen, 60, 42, 13);
    star(pen, 218, 44, 15);
    const leaves = [[52, 222, -0.5], [94, 246, 0.6], [214, 232, 0.4]];
    leaves.forEach(([x, y, angle]) => placed(pen, x, y, angle, () => path(pen, '#7dd377', 'M0-14Q14 0 0 14Q-14 0 0-14Z')));
  },
  kiteHit(pen, { icon }) {
    placed(pen, 126, 112, 0.24, () => {
      pen.scale(1.18, 1.18);
      kite(pen);
    });
    icon('frisbee', 210, 128, 112, 0.6);
    strokes(pen, [[196, 62, 206, 40], [226, 72, 246, 56]], 7);
    star(pen, 236, 226, 17);
  },
  flyingCatch(pen, { icon }) {
    [[74, 254, 34], [228, 256, 30], [150, 264, 28]].forEach(([x, y, size]) => dust(pen, x, y, size));
    pet(pen, 'dog', 154, 238, 164, { armL: 2.6, armR: 2.6 }, -0.08);
    icon('frisbee', 142, 62, 112, -0.05);
    speed(pen, [[28, 176, 28], [24, 204, 34], [246, 180, 28], [246, 208, 34]]);
    star(pen, 44, 92, 18);
    star(pen, 254, 92, 18);
  },
  jumps(pen, { runner }) {
    placed(pen, 158, 274, 0, () => hurdle(pen, 190, 82));
    speed(pen, [[34, 82, 34], [22, 112, 36], [40, 142, 26]]);
    runner(FRAMES.jump, 158, 196, 0.8, -0.08);
    star(pen, 252, 58, 20);
    star(pen, 268, 108, 12);
  },
  wreck(pen, { runner }) {
    dust(pen, 52, 246, 30);
    dust(pen, 250, 246, 30);
    placed(pen, 76, 222, -0.62, () => stripedBar(pen, 118, 28));
    placed(pen, 226, 200, 0.7, () => stripedBar(pen, 112, 28));
    runner(FRAMES.happy, 150, 218, 0.86);
    placed(pen, 149, 60, 0, () => {
      pen.scale(0.86, 0.86);
      helmet(pen);
    });
    tyre(pen, 112, 246, 29);
    tyre(pen, 176, 250, 25);
    placed(pen, 214, 262, 1.3, () => {
      pen.scale(0.8, 0.8);
      cone(pen);
    });
    star(pen, 46, 128, 14);
    star(pen, 254, 122, 14);
  },
  friends(pen) {
    pet(pen, 'rabbit', 150, 186, 114, { armL: 2.4, armR: 2.4 });
    pet(pen, 'dog', 72, 200, 128, { armL: 2.2 });
    pet(pen, 'cat', 228, 200, 128, { armR: 2.2 });
    pet(pen, 'turtle', 106, 274, 116);
    pet(pen, 'hamster', 194, 274, 116);
  },
  sorry(pen, { runner }) {
    star(pen, 162, 128, 104, '#ffd23f', 11, 0.7);
    star(pen, 162, 128, 72, '#fff3b8', 11, 0.7);
    runner(FRAMES.dizzy, 86, 266, 0.84);
    pet(pen, 'dog', 206, 264, 142, { happy: 0.3, mouth: 0.8, armL: 2.3, armR: 2.3, look: { x: -1, y: 0 } }, 0.16);
  },
  splash(pen, { runner }) {
    path(pen, '#5fc0f5', 'M36 246C18 190 30 168 22 134C52 156 62 180 74 200C78 160 72 132 92 104C106 140 108 168 116 196L186 196C194 168 196 140 210 104C230 132 224 160 228 200C240 180 250 156 280 134C272 168 284 190 266 246Z');
    oval(pen, 151, 246, 122, 30, '#3f9fe0');
    oval(pen, 128, 238, 70, 10, '#a9dcff', 0);
    runner(FRAMES.splash, 150, 246, 0.88);
    path(pen, '#8fd6ff', 'M62 262C54 238 60 226 56 210C74 220 82 234 90 246C96 232 96 222 106 210C116 226 116 238 122 250C134 240 140 232 152 226C156 240 164 244 172 252C178 238 180 226 192 212C202 226 202 236 208 248C216 234 226 222 244 212C240 228 246 240 238 262Q150 288 62 262Z');
    drop(pen, 52, 84, 1.1, -0.5);
    drop(pen, 254, 82, 1.1, 0.5);
    drop(pen, 28, 112, 0.8, -0.7);
  },
  slip(pen, { runner }) {
    oval(pen, 150, 264, 112, 14, '#cfd6ec', 0);
    placed(pen, 206, 238, -0.22, () => {
      pen.scale(0.92, 0.92);
      bananaPeel(pen);
    });
    runner(FRAMES.happy, 204, 204, 0.88, -0.74);
    speed(pen, [[112, 244, 26], [84, 262, 40]]);
    line(pen, () => pen.arc(150, 150, 118, -0.95, -0.15), 7);
    star(pen, 218, 62, 18);
    star(pen, 38, 206, 14);
  },
};

const createLayer = (document, side) => Object.assign(document.createElement('canvas'), { width: side, height: side });

function tint(document, source, color) {
  const copy = createLayer(document, source.width);
  const pen = copy.getContext('2d');
  pen.drawImage(source, 0, 0);
  pen.globalCompositeOperation = 'source-in';
  pen.fillStyle = color;
  pen.fillRect(0, 0, copy.width, copy.height);
  return copy;
}

function drawBorder(pen, silhouette, width) {
  for (let index = 0; index < BORDER_STEPS; index += 1) {
    const angle = (index * FULL) / BORDER_STEPS;
    pen.drawImage(silhouette, Math.cos(angle) * width, Math.sin(angle) * width);
  }
}

/**
 * Draws a sticker on `canvas`: cut out with a white border when won, a plain silhouette otherwise.
 * The canvas becomes 300 pixels wide times `detail`: a lower one keeps a picture shown small sharp.
 * Returns the names of the pictures it needs and did not find in `pictures`; the rest of the drawing is there anyway.
 */
export function drawSticker(canvas, id, { isWon, pictures, detail = DETAIL }) {
  const document = canvas.ownerDocument;
  const { border, fill } = isWon ? WON : MISSING;
  const art = createLayer(document, Math.round(SIDE * detail));
  const artPen = art.getContext('2d');
  artPen.scale(detail, detail);
  artPen.lineCap = artPen.lineJoin = 'round';
  const stamps = createStamps(artPen, pictures);
  DRAWINGS[id](artPen, stamps);
  Object.assign(canvas, { width: art.width, height: art.height });
  const pen = canvas.getContext('2d');
  const silhouette = tint(document, art, border);
  const inside = isWon ? art : tint(document, art, fill);
  drawBorder(pen, silhouette, BORDER * detail);
  pen.drawImage(inside, 0, 0);
  [art, silhouette, inside].forEach((layer) => Object.assign(layer, { width: 0, height: 0 }));
  return [...stamps.missing];
}

const arrived = {};
const asked = {};

function askPicture(name) {
  asked[name] ??= loadImages({ [name]: SOURCES[name] }).then((loaded) => {
    if (loaded[name]) arrived[name] = loaded[name];
    else delete asked[name];
    return Boolean(loaded[name]);
  });
  return asked[name];
}

/** Draws a sticker at once with the pictures already here, and again when one of the others arrives. */
export function showSticker(canvas, id, isWon, detail) {
  const draw = () => drawSticker(canvas, id, { isWon, pictures: arrived, detail });
  draw().forEach(async (name) => {
    if (await askPicture(name)) draw();
  });
}
