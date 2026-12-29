const CACHE = 'top-sports-1';
const FILES = [
  './', 'controls.js', 'data.js', 'device.js', 'frame.js', 'game.js', 'index.html', 'manifest.webmanifest', 'progress.js', 'rules.js', 'save.js', 'sounds.js', 'storage.js', 'style.css',
  'art/backdrop.js', 'art/court-wide.webp', 'art/court.webp', 'art/dog-ready.webp', 'art/dog-run.webp', 'art/dog-shock.webp', 'art/dog-spin.webp', 'art/dog-win.webp', 'art/keeper-ready.svg', 'art/keeper-save.svg', 'art/logo.webp', 'art/meadow.js', 'art/park-corner.webp', 'art/park-town.webp', 'art/pet.js', 'art/pitch-wide.webp', 'art/pitch.webp', 'art/player.js', 'art/runner-happy.webp', 'art/runner-jump.webp', 'art/runner-ready.webp', 'art/runner-run.webp', 'art/runner-stumble.webp', 'art/runner.webp', 'art/sky.js', 'art/sticker-parts.js', 'art/stickers.js', 'art/treats.js',
  'font/LICENZA-bagel-fat-one.txt', 'font/LICENZA-lexend.txt', 'font/bagel-fat-one.woff2', 'font/lexend.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'screens/album.js', 'screens/announce.js', 'screens/dom.js', 'screens/home.js', 'screens/match.js', 'screens/modes.js', 'screens/panel.js', 'screens/sports.js',
  'sports/index.js', 'sports/park.js', 'sports/scene.js', 'sports/shooting.js',
  'sports/basket/helpers.js', 'sports/basket/match.js', 'sports/basket/physics.js', 'sports/basket/rules.js', 'sports/basket/scene.js',
  'sports/football/match.js', 'sports/football/physics.js', 'sports/football/rules.js', 'sports/football/scene.js',
  'sports/frisbee/disc.js', 'sports/frisbee/dog.js', 'sports/frisbee/gull.js', 'sports/frisbee/match.js', 'sports/frisbee/physics.js', 'sports/frisbee/rules.js', 'sports/frisbee/scene.js', 'sports/frisbee/things.js',
  'sports/hurdles/match.js', 'sports/hurdles/obstacles.js', 'sports/hurdles/physics.js', 'sports/hurdles/rules.js', 'sports/hurdles/runner.js', 'sports/hurdles/scene.js', 'sports/hurdles/surprises.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith('top-sports-') && key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(CACHE).then(async (cache) => {
    const saved = await cache.match(request, { ignoreSearch: true });
    return saved ?? fetch(request);
  }));
});
