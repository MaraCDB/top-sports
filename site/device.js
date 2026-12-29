const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

/** True when the full-screen button makes sense: the browser allows it, and the game does not already fill the screen or live in another page. */
export const offersFullScreen = ({ enabled, embedded, installed, full }) => Boolean(enabled) && !embedded && !installed && !full;

/** True when the address says that the game is shown inside another page. */
export const isEmbedded = (hash) => hash === '#incorporato';

/**
 * Registers the offline copy of the game, unless the game is embedded, was opened from a local file or the browser has no service worker.
 * On the local server the copy would hide the latest changes, so there the address must ask for it with `?offline`. A refusal is ignored.
 */
export function saveForOffline({ embedded, protocol, hostname, search, serviceWorker }) {
  const isHidingChanges = LOCAL_HOSTS.includes(hostname) && !new URLSearchParams(search).has('offline');
  if (!embedded && !isHidingChanges && protocol.startsWith('http')) serviceWorker?.register('sw.js').catch(() => {});
}

/**
 * Brings a new version to a page that is already open. When a new worker replaces the one the page started with,
 * the page calls `flush` and `reload` once, as soon as `isFree()` is true: at that moment or at a later `apply()`.
 * `look()` asks for a new version; a refusal is ignored.
 */
export function createUpdates({ serviceWorker, isFree, flush, reload }) {
  let isControlled = Boolean(serviceWorker?.controller);
  let isOutdated = false;
  let isReloading = false;

  function apply() {
    if (!isOutdated || isReloading || !isFree()) return;
    isReloading = true;
    flush();
    reload();
  }

  async function look() {
    try {
      const registration = await serviceWorker?.getRegistration();
      await registration?.update();
    } catch {
      return;
    }
  }

  serviceWorker?.addEventListener('controllerchange', () => {
    isOutdated = isControlled;
    isControlled = true;
    apply();
  });

  return { apply, look };
}
