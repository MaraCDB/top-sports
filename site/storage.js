import { SAVE_KEY, mergeSaves, repairSave } from './save.js';

const WRITE_DELAY = 400;

function openBrowserStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** Keeps the save in the browser; when the browser refuses, the game goes on without it. */
export function createStorage({ storage = openBrowserStorage(), setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  let pending = null;
  let timer = null;

  function read() {
    try {
      return repairSave(storage.getItem(SAVE_KEY));
    } catch {
      return repairSave(null);
    }
  }

  function flush() {
    if (timer !== null) clearTimer(timer);
    timer = null;
    if (!pending) return;
    try {
      storage.setItem(SAVE_KEY, JSON.stringify(mergeSaves(read(), pending)));
      pending = null;
    } catch {
      return;
    }
  }

  function schedule(state) {
    pending = state;
    timer ??= setTimer(flush, WRITE_DELAY);
  }

  return { read, schedule, flush };
}
