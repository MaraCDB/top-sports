import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { runInNewContext } from 'node:vm';

const SITE = new URL('../site/', import.meta.url);
const SCOPE = 'https://lab.example/top-sports/';
const PUBLISHED = 'origin/main';
const source = readFileSync(new URL('sw.js', SITE), 'utf8');
const cacheNameOf = (worker) => worker.match(/const CACHE = '([^']+)'/)?.[1];
const currentCache = cacheNameOf(source);

const needsNewCache = ({ changedFiles, publishedWorker, worker }) =>
  changedFiles.length > 0 && publishedWorker !== null && cacheNameOf(publishedWorker) === cacheNameOf(worker);

function git(...parameters) {
  try {
    return execFileSync('git', parameters, { cwd: new URL('../', import.meta.url), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
}

const siteFiles = (folder = '') =>
  readdirSync(new URL(folder, SITE), { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? siteFiles(`${folder}${entry.name}/`) : [`${folder}${entry.name}`]));

async function offline() {
  throw new TypeError('offline');
}

function serverWith(version, filesBeforeFailure = Infinity) {
  let served = 0;
  return async ({ url }) => {
    served += 1;
    return served > filesBeforeFailure ? offline() : `${version} ${url}`;
  };
}

function startWorker({ cacheName = currentCache, fetch = offline, stores = new Map() } = {}) {
  const listeners = {};
  const added = [];
  const savedAtSkipWaiting = [];
  const copiesAtClaim = [];
  const addressOf = ({ url }) => new URL(url, SCOPE).href;
  const withoutQuery = (address) => address.split('?')[0];
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const entries = stores.get(name);
    return {
      async addAll(requests) {
        for (const request of requests) {
          added.push(request);
          await nextTurn();
          entries.set(addressOf(request), await fetch(request));
        }
      },
      async match(request, { ignoreSearch = false } = {}) {
        const comparable = ignoreSearch ? withoutQuery : (address) => address;
        return [...entries].find(([address]) => comparable(address) === comparable(addressOf(request)))?.[1];
      },
    };
  };
  const self = {
    addEventListener: (type, listener) => (listeners[type] = listener),
    registration: { scope: SCOPE },
    clients: { claim: async () => copiesAtClaim.push([...stores.keys()]) },
    skipWaiting: async () => savedAtSkipWaiting.push(stores.get(cacheName)?.size ?? 0),
  };
  const remove = async (name) => {
    await nextTurn();
    return stores.delete(name);
  };
  const caches = { open, keys: async () => [...stores.keys()], delete: remove };
  const Request = class {
    constructor(url, options) {
      Object.assign(this, { url, ...options });
    }
  };
  runInNewContext(source.replace(`'${currentCache}'`, `'${cacheName}'`), { self, caches, fetch, Request });
  async function send(type, request) {
    const waits = [];
    let answer;
    listeners[type]({ request, waitUntil: (promise) => waits.push(promise), respondWith: (promise) => (answer = promise) });
    const response = await answer;
    await Promise.all(waits);
    return response;
  }
  const get = (path, method = 'GET') => send('fetch', { method, url: new URL(path, SCOPE).href });
  return { send, get, added, stores, savedAtSkipWaiting, copiesAtClaim };
}

const answersOf = (worker) => Promise.all(worker.added.map(({ url }) => worker.get(url)));

test('the offline list is the whole content of site, downloaded past the browser cache', async () => {
  const worker = startWorker({ fetch: serverWith('saved') });
  await worker.send('install');
  const listed = worker.added.map(({ url }) => url);
  assert.deepEqual(listed.toSorted(), ['./', ...siteFiles().filter((file) => file !== 'sw.js')].toSorted());
  assert.ok(worker.added.every(({ cache }) => cache === 'reload'));
});

test('a new version deletes only the old copies of this game', async () => {
  const others = ['top-pet-1', 'top-pop-3', 'rosmarino-4', 'fiori-top-sports-1', 'top-sports'];
  const stores = new Map([...others, 'top-sports-0', currentCache].map((name) => [name, new Map()]));
  await startWorker({ stores }).send('activate');
  assert.match(currentCache, /^top-sports-\d+$/);
  assert.deepEqual([...stores.keys()], [...others, currentCache]);
});

test('a new version takes over by itself, once all its files are saved and the old copies are gone', async () => {
  const stores = new Map(['top-pet-1', 'top-sports-0'].map((name) => [name, new Map()]));
  const worker = startWorker({ stores, fetch: serverWith('saved') });
  await worker.send('install');
  assert.deepEqual(worker.savedAtSkipWaiting, [worker.added.length]);
  await worker.send('activate');
  assert.deepEqual(worker.copiesAtClaim, [['top-pet-1', currentCache]]);
});

test('without network the saved copy answers, whatever the query, and only inside this game', async () => {
  const worker = startWorker({ fetch: serverWith('saved', siteFiles().length) });
  await worker.send('install');
  assert.equal(await worker.get('./'), 'saved ./');
  assert.equal(await worker.get('./?offline'), 'saved ./');
  assert.equal(await worker.get('game.js?again'), 'saved game.js');
  assert.equal(await worker.get('https://lab.example/top-pet/game.js'), undefined);
  assert.equal(await worker.get('./', 'POST'), undefined);
});

test('with the network a changed file never enters the copy in use', async () => {
  let version = 'old';
  const requested = [];
  const worker = startWorker({
    async fetch({ url }) {
      requested.push(url);
      return `${version} ${url}`;
    },
  });
  await worker.send('install');
  version = 'new';
  requested.length = 0;
  assert.deepEqual(await answersOf(worker), worker.added.map(({ url }) => `old ${url}`));
  assert.deepEqual(requested, []);
});

test('a file outside the copy comes from the network and is not saved', async () => {
  const worker = startWorker({ fetch: serverWith('online') });
  await worker.send('install');
  const saved = worker.stores.get(currentCache).size;
  assert.equal(await worker.get('unlisted.js'), `online ${SCOPE}unlisted.js`);
  assert.equal(worker.stores.get(currentCache).size, saved);
});

test('an interrupted installation leaves the previous version whole, and a later one replaces it', async () => {
  const stores = new Map();
  const previous = startWorker({ stores, fetch: serverWith('old', siteFiles().length) });
  await previous.send('install');
  const oldAnswers = previous.added.map(({ url }) => `old ${url}`);
  const interrupted = startWorker({ stores, cacheName: 'top-sports-next', fetch: serverWith('new', 5) });
  await assert.rejects(interrupted.send('install'), /offline/);
  assert.deepEqual(interrupted.savedAtSkipWaiting, []);
  assert.deepEqual(await answersOf(previous), oldAnswers);
  const next = startWorker({ stores, cacheName: 'top-sports-next', fetch: serverWith('new', siteFiles().length) });
  await next.send('install');
  assert.deepEqual(await answersOf(previous), oldAnswers);
  await next.send('activate');
  assert.deepEqual([...stores.keys()], ['top-sports-next']);
  assert.deepEqual(await answersOf(next), next.added.map(({ url }) => `new ${url}`));
});

test('a new cache name is needed only when published files change under the same name', () => {
  const worker = (name) => `const CACHE = '${name}';`;
  const publication = { changedFiles: ['site/game.js'], publishedWorker: worker('top-sports-1'), worker: worker('top-sports-1') };
  assert.equal(needsNewCache(publication), true);
  assert.equal(needsNewCache({ ...publication, worker: worker('top-sports-2') }), false);
  assert.equal(needsNewCache({ ...publication, changedFiles: [] }), false);
  assert.equal(needsNewCache({ ...publication, publishedWorker: null }), false);
});

test('changes to the published site come with a new cache name', (context) => {
  if (git('rev-parse', '--verify', `${PUBLISHED}^{commit}`) === null) {
    context.skip(`git or ${PUBLISHED} is not available`);
    return;
  }
  const changedFiles = [git('diff', '--name-only', PUBLISHED, '--', 'site'), git('ls-files', '--others', '--exclude-standard', '--', 'site')].flatMap((list) =>
    list.split('\n').filter(Boolean),
  );
  assert.ok(
    !needsNewCache({ changedFiles, publishedWorker: git('show', `${PUBLISHED}:site/sw.js`), worker: source }),
    `site/ differs from ${PUBLISHED}: raise the number of CACHE in site/sw.js, now ${currentCache}. Changed: ${changedFiles.join(', ')}`,
  );
});

function openPage({ hasServiceWorker = true, hasController = true } = {}) {
  const page = readFileSync(new URL('index.html', SITE), 'utf8');
  const script = page.match(/<head>[\s\S]*?<script>([\s\S]*?)<\/script>[\s\S]*?<\/head>/)[1];
  const listeners = {};
  const serviceWorker = { controller: hasController ? {} : null, addEventListener: (type, listener) => (listeners[type] = listener) };
  let isStarted = false;
  let reloads = 0;
  runInNewContext(script, {
    navigator: hasServiceWorker ? { serviceWorker } : {},
    document: { querySelector: (selector) => (selector === '#game > *' && isStarted ? {} : null) },
    location: { reload: () => (reloads += 1) },
  });
  return {
    start: () => (isStarted = true),
    takeOver: () => listeners.controllerchange?.(),
    reloads: () => reloads,
  };
}

test('a new version that takes over before the game has started reloads the page', () => {
  const page = openPage();
  assert.equal(page.reloads(), 0);
  page.takeOver();
  assert.equal(page.reloads(), 1);
});

test('a new version that takes over once the game has started is left to the game', () => {
  const page = openPage();
  page.start();
  page.takeOver();
  assert.equal(page.reloads(), 0);
});

test('the first installation and a browser without service workers never reload a page that is loading', () => {
  for (const settings of [{ hasController: false }, { hasServiceWorker: false }]) {
    const page = openPage(settings);
    page.takeOver();
    assert.equal(page.reloads(), 0, JSON.stringify(settings));
  }
});

test('the page listens before anything can delay it, and leaves the game empty until it starts', () => {
  const page = readFileSync(new URL('index.html', SITE), 'utf8');
  assert.ok(page.indexOf('<script>') < page.indexOf('rel="stylesheet"'));
  assert.ok(page.includes('<div id="game"></div>'));
});

test('the manifest and the page point to files that exist, with relative paths and the same color', () => {
  const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', SITE), 'utf8'));
  const page = readFileSync(new URL('index.html', SITE), 'utf8');
  assert.deepEqual([manifest.name, manifest.short_name], ['Top-Sports', 'Top-Sports']);
  assert.deepEqual([manifest.id, manifest.start_url, manifest.scope], ['/top-sports/', './', './']);
  assert.equal(manifest.theme_color, page.match(/<meta name="theme-color" content="([^"]+)"/)[1]);
  assert.deepEqual(manifest.icons.map(({ sizes, purpose }) => [sizes, purpose]), [['192x192', undefined], ['512x512', undefined], ['512x512', 'maskable']]);
  for (const { src, sizes } of manifest.icons) {
    const png = readFileSync(new URL(src, SITE));
    assert.equal(png.toString('latin1', 1, 4), 'PNG', src);
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src);
  }
  const links = Object.fromEntries([...page.matchAll(/<link rel="([^"]+)" href="([^"]+)"/g)].map(([, rel, href]) => [rel, href]));
  assert.deepEqual(Object.keys(links).sort(), ['apple-touch-icon', 'icon', 'manifest', 'stylesheet']);
  for (const path of [...Object.values(links), ...manifest.icons.map(({ src }) => src)]) {
    assert.ok(!/^([a-z]+:|\/)/.test(path) && existsSync(new URL(path, SITE)), path);
  }
});
