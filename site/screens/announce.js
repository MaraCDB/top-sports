import { showSticker } from '../art/stickers.js';
import { STICKERS } from '../data.js';
import { element } from './dom.js';

const SHOWN_SECONDS = 2.5;
const SMALL_DETAIL = 0.6;
const STRIP_DETAIL = 0.35;

/** The stickers won in a match: shown one after the other while it runs, and kept until the panel that lists them. */
export function createAnnouncements() {
  const waiting = [];
  let earned = [];
  let shownFor = 0;
  return {
    add(stickerIds) {
      waiting.push(...stickerIds);
      earned.push(...stickerIds);
    },
    update(dt) {
      if (!waiting.length) return;
      shownFor += dt;
      if (shownFor < SHOWN_SECONDS) return;
      waiting.shift();
      shownFor = 0;
    },
    current: () => waiting[0] ?? null,
    takeEarned() {
      const taken = earned;
      earned = [];
      return taken;
    },
  };
}

/** The small picture of a won sticker and its title. */
export function describeSticker(document, id, detail = SMALL_DETAIL) {
  const canvas = element(document, 'canvas', { className: 'small-sticker', 'aria-hidden': 'true' });
  showSticker(canvas, id, true, detail);
  return { canvas, title: STICKERS.find((sticker) => sticker.id === id).title };
}

/** The strip that announces a sticker during a match; `show` gets the id, or null for none. */
export function createStrip(document) {
  const node = element(document, 'div', { className: 'announcement', role: 'status' });
  return {
    node,
    show(id) {
      if (!id) return node.replaceChildren();
      const { canvas, title } = describeSticker(document, id, STRIP_DETAIL);
      const words = element(document, 'p', {}, [element(document, 'b', {}, ['Figurina vinta!']), ' ', element(document, 'span', {}, [title])]);
      node.replaceChildren(element(document, 'div', { className: 'strip' }, [canvas, words]));
    },
  };
}
