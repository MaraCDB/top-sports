import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const QUALITY = 0.85;
const GROUND_SAMPLE_ROW = 600;
const PICTURES = [
  { source: 'basket-largo.jpg', target: 'court-wide.webp' },
  { source: 'calcio-largo.jpg', target: 'pitch-wide.webp' },
];

const [folder] = process.argv.slice(2);
if (!folder) throw new Error('Usage: node tools/pictures.mjs <picture folder>');

const images = PICTURES.map(({ source }) => `<img src="data:image/jpeg;base64,${readFileSync(join(folder, source)).toString('base64')}">`);
const page = `<!doctype html><meta charset="utf-8">${images.join('')}<pre id="out"></pre><script>
addEventListener('load', () => {
  const results = [...document.images].map((image) => {
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const pen = canvas.getContext('2d');
    pen.drawImage(image, 0, 0);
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
    const { target } = PICTURES[index];
    writeFileSync(resolve(fileURLToPath(new URL('../site/art/', import.meta.url)), target), bytes);
    process.stdout.write(`${target}: ${width}x${height}, ${Math.round(bytes.length / 1024)} KB, ground ${ground}\n`);
  });
} finally {
  rmSync(workFolder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
