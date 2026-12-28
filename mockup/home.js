const stage = document.getElementById("stage");
const scene = document.getElementById("scene");
const logo = document.getElementById("logo");
const band = document.getElementById("band");
const bar = document.getElementById("bar");
const lab = document.getElementById("lab");
const home = document.getElementById("home");
const sports = document.getElementById("sports");
const pitch = document.getElementById("pitch");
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
const LOW_SPORTS = 320;
const ROW_WIDTH = 480;
const TITLE_RISE = 28;
const SKY = { width: 757, height: 824, sun: 40, sunCloud: 190, split: 212, smallCloud: 331, hiddenLeft: 120, scale: 630 / 757 };
const PITCH = { width: 757, height: 1300, grass: 826, room: 222 };
const SPORTS = [
  { name: "Basket", page: "basket.html", color: "#ff9f4d", icon: '<circle r="21" fill="#e8672a"/><path d="M-21 0H21M0-21V21M-14-15.6Q-1.5 0-14 15.6M14-15.6Q1.5 0 14 15.6" fill="none"/>' },
  { name: "Calcio", page: "football.html", color: "#7eda57", icon: '<circle r="21" fill="#fff"/><path d="M0-8 7.6-2.5 4.7 6.5H-4.7L-7.6-2.5Z" fill="#23264d"/><path d="M0-8V-21M7.6-2.5 20-6.5M4.7 6.5 12.3 17M-4.7 6.5-12.3 17M-7.6-2.5-20-6.5"/>' },
  { name: "Corsa", page: "hurdles.html", color: "#ff7b72", icon: '<path d="M-13 18V-4M13 18V-4M-20 18H-7M7 18H20"/><rect x="-20" y="-17" width="40" height="14" rx="3" fill="#fff"/><path d="M-10.5-15.5H-3.5L-8.5-4.5H-15.5ZM5.5-15.5H12.5L7.5-4.5H.5Z" fill="#cf3320" stroke="none"/>' },
  { name: "Frisbee", page: "frisbee.html", color: "#d5eefb", icon: '<g transform="rotate(-14)"><ellipse rx="21" ry="11" fill="#2e8fe0"/><ellipse cy="-2.5" rx="12" ry="5" fill="#5fd0ee" stroke="none"/></g>' }
];

const sportLink = ({ name, page, color, icon }) => `<a href="${page}" style="background: ${color}"><svg viewBox="-24 -24 48 48" aria-hidden="true">${icon}</svg>${name}</a>`;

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
  placeSlice("sky-high", skyLeft, highTop, skyWidth, SKY.split * size);
  placeSlice("sky-gap", skyLeft, highBottom - 1, skyWidth, lowTop - highBottom + 2);
  placeSlice("sky-low", skyLeft, lowTop, skyWidth, (SKY.height - SKY.split) * size);
}

function arrangePitch() {
  const { clientWidth, clientHeight } = stage;
  const size = Math.max(clientWidth / PITCH.width, clientHeight / PITCH.height);
  const grassHeight = (PITCH.height - PITCH.grass) * size;
  const grassTop = Math.min(PITCH.grass * size, clientHeight - Math.min(PITCH.room, grassHeight));
  pitch.style.width = `${PITCH.width * size}px`;
  pitch.style.left = `${(clientWidth - PITCH.width * size) / 2}px`;
  pitch.style.top = `${grassTop - PITCH.grass * size}px`;
  sports.style.top = `${grassTop - TITLE_RISE}px`;
  const isLow = clientHeight - grassTop < LOW_SPORTS;
  sports.classList.toggle("is-row", isLow && clientWidth >= ROW_WIDTH);
  sports.classList.toggle("is-low", isLow && clientWidth < ROW_WIDTH);
}

function fitScene() {
  arrangePitch();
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
  pitch.hidden = !isPark;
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
