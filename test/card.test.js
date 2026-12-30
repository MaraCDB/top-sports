import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

const fromRoot = (path) => new URL(`../${path}`, import.meta.url);
const MAX_LOGO_BYTES = 512 * 1024;

test('the Lab card shows the approved name, color and ribbon', async () => {
  const { output, card } = JSON.parse(await readFile(fromRoot('publish.json'), 'utf8'));
  assert.equal(output, 'site');
  assert.deepEqual(card, { name: 'Top-Sports', logo: 'assets/logo-card.webp', color: '#4fbfe6', inDevelopment: false });
});

test('the published folder has a page and the card logo is a WebP picture within the size limit', async () => {
  const { output, card } = JSON.parse(await readFile(fromRoot('publish.json'), 'utf8'));
  assert.ok((await stat(fromRoot(`${output}/index.html`))).isFile());
  const logo = await readFile(fromRoot(card.logo));
  assert.ok(logo.length <= MAX_LOGO_BYTES);
  assert.equal(logo.toString('latin1', 0, 4), 'RIFF');
  assert.equal(logo.toString('latin1', 8, 12), 'WEBP');
});
