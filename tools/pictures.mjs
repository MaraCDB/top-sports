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
  { source: 'park-town.webp', target: 'park-town.webp', smoke: [[506, 311, 73, 44], [517, 355, 14, 1], [517, 356, 4, 9]] },
];

const [folder] = process.argv.slice(2);
if (!folder) throw new Error('Usage: node tools/pictures.mjs <picture folder>');

const pictures = PICTURES.filter(({ source }) => existsSync(join(folder, source)));
if (!pictures.length) throw new Error(`No known picture in ${folder}`);

const images = pictures.map(({ source }) => `<img src="data:${TYPES[extname(source)]};base64,${readFileSync(join(folder, source)).toString('base64')}">`);
const page = `<!doctype html><meta charset="utf-8">${images.join('')}<pre id="out"></pre><script>
const SMOKE = ${JSON.stringify(pictures.map(({ smoke }) => smoke ?? null))};
function keepWhatStandsOnTheGround(pen, { width, height }) {
  const pixels = pen.getImageData(0, 0, width, height);
  const isStanding = new Uint8Array(width * height);
  const waiting = [width * (height - 1)];
  while (waiting.length) {
    const spot = waiting.pop();
    if (isStanding[spot] || !pixels.data[spot * 4 + 3]) continue;
    isStanding[spot] = 1;
    const column = spot % width;
    if (column > 0) waiting.push(spot - 1);
    if (column < width - 1) waiting.push(spot + 1);
    if (spot >= width) waiting.push(spot - width);
    if (spot < width * (height - 1)) waiting.push(spot + width);
  }
  isStanding.forEach((isKept, spot) => { if (!isKept) pixels.data.fill(0, spot * 4, spot * 4 + 4); });
  pen.putImageData(pixels, 0, 0);
}
addEventListener('load', () => {
  const results = [...document.images].map((image, index) => {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const pen = canvas.getContext('2d');
    pen.drawImage(image, 0, 0);
    if (SMOKE[index]) {
      SMOKE[index].forEach((box) => pen.clearRect(...box));
      keepWhatStandsOnTheGround(pen, canvas);
    }
    const row = pen.getImageData(0, ${GROUND_SAMPLE_ROW}, canvas.width, 1).data;
    const ground = [0, 1, 2].map((channel) => {
      let total = 0;
      for (let index = channel; index < row.length; index += 4) total += row[index];
      return Math.round(total / canvas.width).toString(16).padStart(2, '0');
    });
    return { width: canvas.width, height: canvas.height, ground: '#' + ground.join(''), data: canvas.toDataURL('image/webp', ${QUALITY}) };
  });
  document.getElementById('out').textContent = JSON.stringify(results);
});
</script>`;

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
    writeFileSync(resolve(fileURLToPath(new URL('../site/art/', import.meta.url)), target), bytes);
    process.stdout.write(`${target}: ${width}x${height}, ${Math.round(bytes.length / 1024)} KB, ground ${ground}\n`);
  });
} finally {
  rmSync(workFolder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
