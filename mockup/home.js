const stage = document.getElementById("stage");
const scene = document.getElementById("scene");
const logo = document.getElementById("logo");
const band = document.getElementById("band");
const bar = document.getElementById("bar");
const lab = document.getElementById("lab");
const home = document.getElementById("home");
const sports = document.getElementById("sports");
const fullScreen = document.getElementById("fullscreen");
const installed = matchMedia("(display-mode: fullscreen), (display-mode: standalone)");
const INK = "#23264d";
const SIZE = { width: 390, height: 600 };
const TOWN = { width: 390, height: 424 };
const HOME_WALL = 600;
const TALLEST_VIEW = 800;
const ROOFS = 245;
const KITE_ROOM = 60;
const LOGO_RATIO = 978 / 530;
const BESIDE_BUTTONS = 300;
const PLAY_ROOM = 84;
const CLOUD_OVERLAP = 14;
const SMALLEST_LOGO = 0.8;
const LOW_SPORTS = 270;
const SKY = { width: 757, height: 824, sun: 40, sunCloud: 190, split: 212, smallCloud: 331, hiddenLeft: 120, scale: 630 / 757 };
const SPORTS = [
  { name: "Basket", page: "basket.html", icon: '<circle r="20" fill="#f58a2c"/><path d="M-20 0H20M0-20V20M-14-14Q-3 0-14 14M14-14Q3 0 14 14" fill="none"/>' },
  { name: "Calcio", page: "football.html", icon: '<circle r="20" fill="#fff"/><path d="M0-8 8-2 5 7H-5L-8-2Z" fill="#23264d"/><path d="M0-8V-19M8-2 18-6M5 7 11 16M-5 7-11 16M-8-2-18-6"/>' },
  { name: "Corsa", page: "hurdles.html", icon: '<path d="M-15 18V-4M15 18V-4M-21 18H-9M9 18H21"/><rect x="-21" y="-16" width="42" height="14" rx="3" fill="#fff"/><path d="M-10-14V-4M10-14V-4" stroke="#ee3b2b" stroke-width="7"/>' },
  { name: "Frisbee", page: "frisbee.html", icon: '<g transform="rotate(-14)"><ellipse rx="21" ry="10" fill="#2e8fe0"/><ellipse cy="-2.5" rx="12" ry="4.5" fill="#5fd0ee" stroke="none"/></g>' }
];

const sportLink = ({ name, page, icon }) => `<a href="${page}"><svg viewBox="-24 -24 48 48" aria-hidden="true">${icon}</svg>${name}</a>`;

const skySlice = (id, from, height) => `<svg id="${id}" viewBox="0 ${from} ${SKY.width} ${height}" preserveAspectRatio="none"><image href="art/park-sky.webp" width="${SKY.width}" height="${SKY.height}"/></svg>`;

const homeSky = () => skySlice("sky-gap", SKY.split - 1, 2) + skySlice("sky-low", SKY.split, SKY.height - SKY.split) + skySlice("sky-high", 0, SKY.split);

function homeScene() {
  const top = HOME_WALL - TOWN.height;
  const tile = (index) => {
    const place = index % 2 ? `translate(${(index + 1) * TOWN.width} ${top}) scale(-1 1)` : `translate(${index * TOWN.width} ${top})`;
    return `<image href="art/park-town.webp" width="${TOWN.width + 0.5}" height="${TOWN.height}" preserveAspectRatio="none" transform="${place}"/>`;
  };
  return `<rect x="-600" y="-900" width="1600" height="1600" fill="#4bbde8"/>
    ${homeSky()}
    ${[-1, 0, 1].map(tile).join("")}
    <rect x="-600" y="${HOME_WALL}" width="1600" height="600" fill="#76c943"/>`;
}

function placeSlice(id, x, y, width, height) {
  const slice = document.getElementById(id);
  Object.entries({ x, y, width, height }).forEach(([name, value]) => slice.setAttribute(name, value));
}

function arrangeSky(scale, left, top, width) {
  const size = Math.max(SKY.scale, width / (SKY.width - SKY.hiddenLeft));
  const skyLeft = left - SKY.hiddenLeft * size;
  const skyWidth = SKY.width * size;
  const highTop = top + (bar.offsetTop + bar.offsetHeight + 8) / scale - SKY.sun * size;
  const underSun = (highTop + SKY.sunCloud * size - top) * scale - CLOUD_OVERLAP;
  const roofLine = stage.clientHeight - ROOFS * scale;
  const room = roofLine - underSun - PLAY_ROOM;
  const isShort = room < stage.clientHeight * 0.15;
  const logoTop = isShort ? bar.offsetTop : underSun;
  const lowestPlay = roofLine - band.offsetHeight;
  const cloudDepth = (SKY.smallCloud - SKY.split) * size * scale;
  const fullWidth = isShort
    ? Math.min(stage.clientWidth - BESIDE_BUTTONS, (stage.clientHeight - 130) * LOGO_RATIO)
    : Math.min(stage.clientWidth - 20, 420, room * LOGO_RATIO);
  const widthAboveCloud = (lowestPlay - cloudDepth - logoTop) * LOGO_RATIO;
  const logoWidth = widthAboveCloud < fullWidth * SMALLEST_LOGO ? fullWidth : Math.min(fullWidth, widthAboveCloud);
  logo.style.top = `${logoTop}px`;
  logo.firstElementChild.style.width = `${logoWidth}px`;
  const logoBottom = logoTop + logoWidth / LOGO_RATIO;
  const highBottom = highTop + SKY.split * size;
  const underLogo = Math.max(highBottom, top + logoBottom / scale - 8);
  const roofs = HOME_WALL - ROOFS;
  const lowTop = underLogo + KITE_ROOM > roofs ? roofs + KITE_ROOM : underLogo;
  const middle = (logoBottom + lowestPlay) / 2;
  const underCloud = (lowTop - top) * scale + cloudDepth + 6;
  band.style.top = `${underCloud > lowestPlay ? middle : Math.max(middle, underCloud)}px`;
  const sportsTop = isShort ? bar.offsetTop + bar.offsetHeight + 10 : underSun;
  sports.style.top = `${sportsTop}px`;
  const sportsHeight = roofLine - sportsTop - 8;
  sports.style.height = `${sportsHeight}px`;
  sports.classList.toggle("is-low", !isShort && sportsHeight < LOW_SPORTS);
  sports.classList.toggle("is-row", isShort);
  placeSlice("sky-high", skyLeft, highTop, skyWidth, SKY.split * size);
  placeSlice("sky-gap", skyLeft, highBottom - 1, skyWidth, lowTop - highBottom + 2);
  placeSlice("sky-low", skyLeft, lowTop, skyWidth, (SKY.height - SKY.split) * size);
}

function fitScene() {
  const fitted = Math.min(stage.clientWidth / SIZE.width, stage.clientHeight / SIZE.height);
  const scale = Math.max(fitted, stage.clientHeight / TALLEST_VIEW);
  const width = stage.clientWidth / scale;
  const height = stage.clientHeight / scale;
  scene.setAttribute("viewBox", `${(SIZE.width - width) / 2} ${SIZE.height - height} ${width} ${height}`);
  arrangeSky(scale, (SIZE.width - width) / 2, SIZE.height - height, width);
}

function show() {
  const isPark = location.hash === "#parco";
  document.body.classList.toggle("is-park", isPark);
  lab.hidden = isPark;
  home.hidden = !isPark;
  sports.hidden = !isPark;
}

function offerFullScreen() {
  fullScreen.hidden = !document.fullscreenEnabled || Boolean(document.fullscreenElement) || installed.matches || window !== window.top;
}

band.addEventListener("click", () => { location.hash = "parco"; });
fullScreen.addEventListener("click", () => document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {}));
document.addEventListener("fullscreenchange", offerFullScreen);
installed.addEventListener("change", offerFullScreen);
window.addEventListener("hashchange", show);
new ResizeObserver(fitScene).observe(stage);
scene.innerHTML = homeScene();
sports.insertAdjacentHTML("beforeend", SPORTS.map(sportLink).join(""));
offerFullScreen();
show();
fitScene();
