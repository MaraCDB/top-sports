import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ESLint } from 'eslint';

const eslint = new ESLint();

async function problemsIn(code, filePath) {
  const [{ messages }] = await eslint.lintText(code, { filePath });
  return messages.map(({ ruleId }) => ruleId);
}

const FORBIDDEN = [
  'globalThis.localStorage.clear();',
  'globalThis.document.title = "";',
  'globalThis.setTimeout(() => {}, 1);',
  'setTimeout(() => {}, 1);',
  'crypto.randomUUID();',
  'navigator.vibrate(1);',
  'window.scroll(0, 0);',
  'document.title = "";',
  'localStorage.clear();',
  'performance.now();',
  'Date.now();',
  'Math.random();',
];

test('a pure file cannot reach the browser, the clock or chance', async () => {
  for (const filePath of ['site/rules.js', 'site/save.js', 'site/sports/shooting.js', 'site/sports/park.js', 'site/sports/football/match.js']) {
    for (const code of FORBIDDEN) assert.ok((await problemsIn(`${code}\n`, filePath)).length > 0, `${filePath}: ${code}`);
  }
  assert.deepEqual(await problemsIn('structuredClone({});\n', 'site/progress.js'), []);
});

test('only the storage and the frame touch localStorage', async () => {
  const code = 'globalThis.localStorage.clear();\n';
  assert.deepEqual(await problemsIn(code, 'site/storage.js'), []);
  assert.deepEqual(await problemsIn(code, 'site/frame.js'), []);
  assert.deepEqual(await problemsIn(code, 'site/game.js'), ['no-restricted-properties']);
});
