import { SPORTS } from '../data.js';
import { element, icon } from './dom.js';

const CLOUD_TITLE_RISE = 28;
const LOW_SPORTS = 320;
const ROW_WIDTH = 480;
const PITCH = { width: 757, height: 1300, grass: 826, room: 222 };
const HOME_ICON = icon('<path d="M3 11.5 12 4l9 7.5M6 9.5V20h12V9.5M10 20v-5h4v5"/>');

function arrangePitch({ box, pitch, list }) {
  const width = box.clientWidth;
  const height = box.clientHeight;
  const size = Math.max(width / PITCH.width, height / PITCH.height);
  const grassTop = Math.min(PITCH.grass * size, height - Math.min(PITCH.room, (PITCH.height - PITCH.grass) * size));
  pitch.style.width = `${PITCH.width * size}px`;
  pitch.style.left = `${(width - PITCH.width * size) / 2}px`;
  pitch.style.top = `${grassTop - PITCH.grass * size}px`;
  list.style.top = `${grassTop - CLOUD_TITLE_RISE}px`;
  const isLow = height - grassTop < LOW_SPORTS;
  list.classList.toggle('is-row', isLow && width >= ROW_WIDTH);
  list.classList.toggle('is-low', isLow && width < ROW_WIDTH);
}

function sportButton(document, { id, name, color, icon: shapes }, { isReady, onPick }) {
  const picture = `<svg viewBox="0 0 100 100" aria-hidden="true">${shapes}</svg>`;
  const button = element(document, 'button', { type: 'button', className: 'sport', innerHTML: picture, disabled: !isReady });
  button.style.backgroundColor = color;
  const soon = isReady ? [] : [element(document, 'small', {}, ['Presto'])];
  button.append(element(document, 'span', {}, [name, ...soon]));
  button.addEventListener('click', () => onPick(id));
  return button;
}

/** Draws the choice of the sport in `box` and returns how to lay it out again. */
export function showSports(box, { parts, speaker, onHome, onPick }) {
  const document = box.ownerDocument;
  const pitch = element(document, 'img', { className: 'backdrop', src: 'art/pitch.webp', alt: '' });
  const home = element(document, 'button', { type: 'button', className: 'tag home', innerHTML: HOME_ICON, 'aria-label': 'Torna alla home' });
  home.addEventListener('click', onHome);
  const cards = SPORTS.map((sport) => sportButton(document, sport, { isReady: Boolean(parts[sport.id]), onPick }));
  const list = element(document, 'nav', { className: 'sports', 'aria-label': 'Sport' }, [element(document, 'h2', {}, ['Scegli lo sport!']), ...cards]);
  box.replaceChildren(pitch, list, element(document, 'div', { className: 'bar' }, [home, speaker]));
  return { layout: () => arrangePitch({ box, pitch, list }) };
}
