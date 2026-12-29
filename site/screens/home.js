import { element, icon } from './dom.js';

const LAB_URL = 'https://lab.maramelchiori.it/';
const LOGO_RATIO = 978 / 530;
const LOGO_MAX_WIDTH = 420;
const BESIDE_BUTTONS = 300;
const CLOUD_OVERLAP = 14;
const COURT = { width: 782, height: 1264, floor: 952, sunCloud: 192, roofs: 548, room: 125 };
const FULL_SCREEN_ICON = icon('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>');

function arrangeCourt({ box, court, logo, logoPicture, band, bar }) {
  const width = box.clientWidth;
  const height = box.clientHeight;
  const size = Math.max(width / COURT.width, height / COURT.height);
  const isCropped = COURT.height * size > height + 1;
  const floorTop = isCropped ? height - COURT.room : COURT.floor * size;
  court.style.width = `${COURT.width * size}px`;
  court.style.left = `${(width - COURT.width * size) / 2}px`;
  court.style.top = `${floorTop - COURT.floor * size}px`;
  const logoTop = isCropped ? bar.offsetTop : COURT.sunCloud * size - CLOUD_OVERLAP;
  const room = (isCropped ? floorTop - 12 : COURT.roofs * size) - logoTop;
  logo.style.top = `${logoTop}px`;
  logoPicture.style.width = `${Math.min(width - (isCropped ? BESIDE_BUTTONS : 20), LOGO_MAX_WIDTH, room * LOGO_RATIO)}px`;
  band.style.top = `${floorTop + (height - floorTop - band.offsetHeight) / 2}px`;
}

function offerFullScreen(button) {
  const document = button.ownerDocument;
  const window = document.defaultView;
  const installed = window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)');
  const refresh = () => {
    button.hidden = !document.fullscreenEnabled || Boolean(document.fullscreenElement) || installed.matches || window !== window.top;
  };
  button.addEventListener('click', () => document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}));
  document.addEventListener('fullscreenchange', refresh);
  installed.addEventListener('change', refresh);
  refresh();
  return () => {
    document.removeEventListener('fullscreenchange', refresh);
    installed.removeEventListener('change', refresh);
  };
}

/** Draws the home page in `box` and returns how to lay it out again and how to leave it. */
export function showHome(box, { isEmbedded, onPlay }) {
  const document = box.ownerDocument;
  const court = element(document, 'img', { className: 'backdrop', src: 'art/court.webp', alt: '' });
  const logoPicture = element(document, 'img', { src: 'art/logo.webp', alt: 'Top-Sports' });
  const logo = element(document, 'h1', { className: 'logo' }, [logoPicture]);
  const fullScreen = element(document, 'button', { type: 'button', className: 'tag fullscreen', innerHTML: FULL_SCREEN_ICON, 'aria-label': 'Schermo intero' });
  const lab = isEmbedded ? [] : [element(document, 'a', { className: 'tag home-lab', href: LAB_URL }, ['Torna al Lab'])];
  const bar = element(document, 'nav', { className: 'bar' }, [...lab, fullScreen]);
  const play = element(document, 'button', { type: 'button', className: 'play' }, ['Gioca']);
  const band = element(document, 'div', { className: 'band' }, [play]);
  play.addEventListener('click', onPlay);
  box.replaceChildren(court, logo, bar, band);
  return {
    layout: () => arrangeCourt({ box, court, logo, logoPicture, band, bar }),
    leave: offerFullScreen(fullScreen),
  };
}
