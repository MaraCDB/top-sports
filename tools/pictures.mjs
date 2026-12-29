import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const QUALITY = 0.85;
const GROUND_SAMPLE_ROW = 600;
const TYPES = { '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const PICTURES = [
  { source: 'basket-largo.jpg', target: 'court-wide.webp' },
  { source: 'calcio-largo.jpg', target: 'pitch-wide.webp' },
  {
    source: 'basket-largo.jpg',
    target: 'park-corner.webp',
    crop: [0, 160, 1493, 349],
    smoke: [[1105, 0, 95, 16], [1122, 16, 78, 2], [1033, 56, 8, 1], [359, 64, 28, 14]],
    openings: [
      [120, 45, 50, 32], [222, 60, 8, 14], [296, 74, 66, 24], [390, 78, 22, 22], [664, 112, 20, 6], [684, 80, 8, 38], [700, 20, 50, 36],
      [836, 75, 112, 42], [836, 117, 70, 70], [936, 117, 14, 16], [1020, 30, 50, 30], [1119, 14, 8, 20], [1258, 58, 34, 18],
    ],
    reach: 2,
    join: [[100, 100], [138, 135.5], [223, 219.5], [239.5, 241.5], [273, 270], [285, 284], [295.5, 298.5], [349, 349]],
    houseCorner: [['#23263c', 0, 46, 6, 11], ['#f1b9a8', 0, 48, 4, 7], ['#23263c', 0, 57, 2, 79], ['#3a2c40', 0, 221, 2, 19]],
  },
  { source: 'park-town.webp', target: 'park-town.webp', smoke: [[506, 311, 73, 44], [517, 355, 14, 1], [517, 356, 4, 9]] },
];

const ART = fileURLToPath(new URL('../site/art/', import.meta.url));
const ICONS = [
  { target: '../icons/icon-192.png', side: 192, logoWidth: 0.92 },
  { target: '../icons/icon-512.png', side: 512, logoWidth: 0.92 },
  { target: '../icons/icon-maskable-512.png', side: 512, logoWidth: 0.75 },
];
const ICON_COLOR = '#4fbfe6';
const RAYS = {
  path: 'M104 150 L-60 -120 L20 -120 Z M104 150 L80 -120 L140 -120 Z M104 150 L200 -120 L290 -120 Z M104 150 L340 -40 L340 50 Z M104 150 L340 130 L340 200 Z M104 150 L340 290 L340 400 Z M104 150 L240 420 L170 420 Z M104 150 L120 420 L70 420 Z M104 150 L10 420 L-70 420 Z M104 150 L-140 330 L-140 240 Z M104 150 L-140 180 L-140 110 Z M104 150 L-140 50 L-140 -40 Z',
  color: 'rgba(255,255,255,.2)',
  vertex: [104, 150],
  boxFaceWidth: 206,
};

const pageWith = (files, script) => {
  const images = files.map((file) => `<img src="data:${TYPES[extname(file)]};base64,${readFileSync(file).toString('base64')}">`);
  return `<!doctype html><meta charset="utf-8">${images.join('')}<pre id="out"></pre><script>${script}</script>`;
};

const iconScript = () => `
addEventListener('load', () => {
  const [logo] = document.images;
  const results = ${JSON.stringify(ICONS)}.map(({ side, logoWidth }) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = side;
    const pen = canvas.getContext('2d');
    pen.imageSmoothingQuality = 'high';
    pen.fillStyle = '${ICON_COLOR}';
    pen.fillRect(0, 0, side, side);
    pen.save();
    pen.translate(side / 2, side / 2);
    pen.scale(side / ${RAYS.boxFaceWidth}, side / ${RAYS.boxFaceWidth});
    pen.translate(${-RAYS.vertex[0]}, ${-RAYS.vertex[1]});
    pen.fillStyle = '${RAYS.color}';
    pen.fill(new Path2D('${RAYS.path}'));
    pen.restore();
    const width = side * logoWidth;
    const height = (width * logo.naturalHeight) / logo.naturalWidth;
    pen.drawImage(logo, (side - width) / 2, (side - height) / 2, width, height);
    return { width: side, height: side, ground: '${ICON_COLOR}', data: canvas.toDataURL('image/png') };
  });
  document.getElementById('out').textContent = JSON.stringify(results);
});
`;

const pictureScript = (pictures) => `
const PICTURES = ${JSON.stringify(pictures)};
const SKY_NOISE = 18;
const HALO = 50;
const SOFT_EDGE = 2;
const LEAST_ALPHA = 0.1;
const JOIN_WIDTH = 24;
const apart = (one, other) => Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
function skyOfEachRow(colorAt, { width, height }) {
  let shade = colorAt(0, 0);
  return Array.from({ length: height }, (_, row) => {
    const near = Array.from({ length: width }, (_, column) => colorAt(column, row)).filter((color) => apart(color, shade) < SKY_NOISE);
    if (near.length > width / 50) shade = shade.map((_, channel) => near.reduce((total, color) => total + color[channel], 0) / near.length);
    return shade;
  });
}
function clearSky(pen, { width, height }, openings) {
  const pixels = pen.getImageData(0, 0, width, height);
  const source = pixels.data.slice();
  const colorAt = (column, row) => source.subarray((row * width + column) * 4, (row * width + column) * 4 + 3);
  const shades = skyOfEachRow((column, row) => [...colorAt(column, row)], { width, height });
  const isSky = new Uint8Array(width * height);
  const looksLikeSky = (column, row) => apart(colorAt(column, row), shades[row]) < SKY_NOISE;
  const waiting = Array.from({ length: width }, (_, column) => [column, 0]);
  openings.forEach(([left, top, across, down]) => {
    for (let spot = 0; spot < across * down; spot += 1) waiting.push([left + (spot % across), top + Math.floor(spot / across)]);
  });
  while (waiting.length) {
    const [column, row] = waiting.pop();
    if (column < 0 || row < 0 || column >= width || row >= height || isSky[row * width + column] || !looksLikeSky(column, row)) continue;
    isSky[row * width + column] = 1;
    waiting.push([column - 1, row], [column + 1, row], [column, row - 1], [column, row + 1]);
  }
  const around = (column, row) => {
    const spots = [];
    for (let y = Math.max(0, row - SOFT_EDGE); y <= Math.min(height - 1, row + SOFT_EDGE); y += 1) {
      for (let x = Math.max(0, column - SOFT_EDGE); x <= Math.min(width - 1, column + SOFT_EDGE); x += 1) spots.push([x, y]);
    }
    return spots;
  };
  const clean = (_, spot) => {
    if (isSky[spot]) {
      pixels.data.fill(0, spot * 4, spot * 4 + 4);
      return;
    }
    const column = spot % width;
    const row = Math.floor(spot / width);
    const neighbours = around(column, row);
    if (!neighbours.some(([x, y]) => isSky[y * width + x])) return;
    const shade = shades[row];
    const solid = neighbours.map(([x, y]) => colorAt(x, y)).reduce((best, color) => (apart(color, shade) > apart(best, shade) ? color : best));
    const color = colorAt(column, row);
    const alpha = [0, 1, 2].reduce((total, channel) => total + (color[channel] - shade[channel]) * (solid[channel] - shade[channel]), 0) / apart(solid, shade) ** 2;
    if (alpha < LEAST_ALPHA && apart(color, shade) < HALO) {
      isSky[spot] = 1;
      pixels.data.fill(0, spot * 4, spot * 4 + 4);
      return;
    }
    const mixed = [0, 1, 2].map((channel) => shade[channel] + alpha * (solid[channel] - shade[channel]));
    if (apart(color, mixed) > SKY_NOISE) return;
    pixels.data.set([...[0, 1, 2].map((channel) => shade[channel] + (color[channel] - shade[channel]) / alpha), alpha * 255], spot * 4);
  };
  isSky.forEach(clean);
  isSky.forEach(clean);
  pen.putImageData(pixels, 0, 0);
}
function keepWhatStandsOnTheGround(pen, { width, height }, reach) {
  const pixels = pen.getImageData(0, 0, width, height);
  const isStanding = new Uint8Array(width * height);
  const waiting = [width * (height - 1)];
  while (waiting.length) {
    const spot = waiting.pop();
    if (isStanding[spot] || !pixels.data[spot * 4 + 3]) continue;
    isStanding[spot] = 1;
    const column = spot % width;
    for (let step = 1; step <= reach; step += 1) {
      if (column >= step) waiting.push(spot - step);
      if (column < width - step) waiting.push(spot + step);
      if (spot >= width * step) waiting.push(spot - width * step);
      if (spot < width * (height - step)) waiting.push(spot + width * step);
    }
  }
  isStanding.forEach((isKept, spot) => { if (!isKept) pixels.data.fill(0, spot * 4, spot * 4 + 4); });
  pen.putImageData(pixels, 0, 0);
}
function joinEnds(pen, canvas, rows) {
  const before = document.createElement('canvas');
  before.width = canvas.width;
  before.height = canvas.height;
  before.getContext('2d').drawImage(canvas, 0, 0);
  for (let step = 0; step < JOIN_WIDTH; step += 1) {
    const pull = (1 - step / JOIN_WIDTH) / 2;
    [{ column: step, own: 1, other: 0 }, { column: canvas.width - 1 - step, own: 0, other: 1 }].forEach(({ column, own, other }) => {
      const moved = rows.map((pair) => pair[own] + (pair[other] - pair[own]) * pull);
      rows.slice(1).forEach((pair, index) => {
        const from = rows[index][own];
        pen.drawImage(before, column, from, 1, pair[own] - from, column, moved[index], 1, moved[index + 1] - moved[index]);
      });
    });
  }
}
addEventListener('load', () => {
  const results = [...document.images].map((image, index) => {
    const canvas = document.createElement('canvas');
    const { crop = [0, 0, image.naturalWidth, image.naturalHeight], smoke, openings, reach = 1, join, houseCorner = [] } = PICTURES[index];
    const [left, top, width, height] = crop;
    canvas.width = width;
    canvas.height = height;
    const pen = canvas.getContext('2d');
    pen.drawImage(image, -left, -top);
    if (openings) clearSky(pen, canvas, openings);
    if (smoke) {
      smoke.forEach((box) => pen.clearRect(...box));
      keepWhatStandsOnTheGround(pen, canvas, reach);
    }
    if (join) joinEnds(pen, canvas, join);
    houseCorner.forEach(([color, ...box]) => {
      pen.fillStyle = color;
      pen.fillRect(...box);
    });
    const row = pen.getImageData(0, Math.min(${GROUND_SAMPLE_ROW}, canvas.height - 1), canvas.width, 1).data;
    const ground = [0, 1, 2].map((channel) => {
      let total = 0;
      for (let index = channel; index < row.length; index += 4) total += row[index];
      return Math.round(total / canvas.width).toString(16).padStart(2, '0');
    });
    return { width: canvas.width, height: canvas.height, ground: '#' + ground.join(''), data: canvas.toDataURL('image/webp', ${QUALITY}) };
  });
  document.getElementById('out').textContent = JSON.stringify(results);
});
`;

const [choice] = process.argv.slice(2);
if (!choice) throw new Error('Usage: node tools/pictures.mjs <picture folder> | --icons');

const isIcons = choice === '--icons';
const pictures = isIcons ? ICONS : PICTURES.filter(({ source }) => existsSync(join(choice, source)));
if (!pictures.length) throw new Error(`No known picture in ${choice}`);

const page = isIcons ? pageWith([join(ART, 'logo.webp')], iconScript()) : pageWith(pictures.map(({ source }) => join(choice, source)), pictureScript(pictures));

const workFolder = mkdtempSync(join(tmpdir(), 'top-sports-pictures-'));
try {
  const pageFile = join(workFolder, 'page.html');
  writeFileSync(pageFile, page);
  const dom = execFileSync(
    CHROME,
    ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${join(workFolder, 'profile')}`, '--dump-dom', pathToFileURL(pageFile).href],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  const [, json] = dom.match(/<pre id="out">([^<]+)<\/pre>/) ?? [];
  if (!json) throw new Error('Chrome closed the page before the pictures were ready');
  JSON.parse(json).forEach(({ width, height, ground, data }, index) => {
    const bytes = Buffer.from(data.split(',')[1], 'base64');
    const { target } = pictures[index];
    writeFileSync(resolve(ART, target), bytes);
    process.stdout.write(`${target}: ${width}x${height}, ${Math.round(bytes.length / 1024)} KB, ground ${ground}\n`);
  });
} finally {
  rmSync(workFolder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
