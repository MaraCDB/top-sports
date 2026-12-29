import { showSticker } from '../art/stickers.js';
import { SPORTS, TREATS, stickersOf } from '../data.js';
import { measureOf } from '../save.js';
import { element } from './dom.js';

const BEST_MEASURES = ['bestMatch', 'bestStreak'];
const FIXED_SPACE = '\u00a0';

function describeDistance(metres) {
  const whole = Math.floor(metres);
  if (whole < 1000) return `${whole} ${whole === 1 ? 'metro' : 'metri'}`;
  return `${String(Math.floor(whole / 100) / 10).replace('.', ',')} km`;
}

function describeProgress({ goal, measure }, reached) {
  if (BEST_MEASURES.includes(measure)) return `record ${reached}`;
  return measure === 'metres' ? describeDistance(reached) : `${reached} di ${goal}`;
}

/** What the album page of a sport shows; `treat` is null until the page is full. */
export function describeAlbum(state, sportId) {
  const sport = state.sports[sportId];
  const slots = stickersOf(sportId).map((sticker) => {
    const { id, title, hint, measure } = sticker;
    const isWon = sport.stickers.includes(id);
    const progress = describeProgress(sticker, measureOf(sport, measure)).replaceAll(' ', FIXED_SPACE);
    return { id, title, text: isWon ? 'Vinta!' : `${hint}: ${progress}`, isWon };
  });
  const won = slots.filter(({ isWon }) => isWon).length;
  return {
    title: SPORTS.find(({ id }) => id === sportId).name,
    count: `${won} di ${slots.length}`,
    slots,
    treat: won === slots.length ? { isOn: sport.isTreatOn } : null,
  };
}

function stickerSlot(document, { id, title, text, isWon }) {
  const canvas = element(document, 'canvas', { 'aria-hidden': 'true' });
  showSticker(canvas, id, isWon);
  return element(document, 'li', { className: isWon ? 'sticker is-won' : 'sticker' }, [canvas, element(document, 'b', {}, [title]), element(document, 'span', {}, [text])]);
}

function sportTab(document, { id, name, icon }, onPick) {
  const button = element(document, 'button', { type: 'button', className: 'tab', 'aria-label': name, innerHTML: `<svg viewBox="0 0 100 100" aria-hidden="true">${icon}</svg>` });
  button.addEventListener('click', () => onPick(id));
  return button;
}

/** Draws the album in `box`, open on `sport`; the tabs change the page without leaving it. */
export function showAlbum(box, { sport, describe, onBack, onTreat }) {
  const document = box.ownerDocument;
  let shown = sport;
  const back = element(document, 'button', { type: 'button', className: 'back' }, ['‹ Indietro']);
  const title = element(document, 'h1', { className: 'album-title' });
  const count = element(document, 'p', { className: 'album-count' });
  const tabs = SPORTS.map((each) => sportTab(document, each, showSport));
  const head = element(document, 'header', { className: 'album-head' }, [
    element(document, 'div', { className: 'top' }, [back, title, count]),
    element(document, 'nav', { className: 'tabs', 'aria-label': "Pagine dell'album" }, tabs),
  ]);
  const stickers = element(document, 'ul', { className: 'stickers' });
  const treatButton = element(document, 'button', { type: 'button', className: 'treat' });

  function showTreat({ treat }) {
    treatButton.hidden = !treat;
    if (!treat) return;
    treatButton.setAttribute('aria-pressed', String(treat.isOn));
    treatButton.replaceChildren(element(document, 'b', {}, [TREATS[shown]]), element(document, 'span', {}, [treat.isOn ? 'Premio acceso' : 'Premio spento']));
  }

  function showSport(chosen) {
    shown = chosen;
    const page = describe(shown);
    title.textContent = page.title;
    count.textContent = page.count;
    head.style.backgroundColor = SPORTS.find(({ id }) => id === shown).color;
    tabs.forEach((tab, index) => {
      const { id, color } = SPORTS[index];
      tab.style.backgroundColor = id === shown ? '#fff' : color;
      if (id === shown) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
    stickers.replaceChildren(...page.slots.map((slot) => stickerSlot(document, slot)));
    showTreat(page);
  }

  back.addEventListener('click', onBack);
  treatButton.addEventListener('click', () => {
    onTreat(shown);
    showTreat(describe(shown));
  });
  showSport(sport);
  box.replaceChildren(head, stickers, treatButton);
  return {};
}
