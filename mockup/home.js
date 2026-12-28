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
  { name: "Basket", page: "basket.html", color: "#ff9f4d", icon: '<circle cx="50" cy="50" r="44" fill="#f47a2a"/><path d="M91.3 35A44 44 0 0 1 13.5 74.6Q66 82 91.3 35Z" stroke="none" fill="#23264d" opacity=".16"/><path d="M20 30Q27 19 39 15" stroke="#ffc08a" stroke-width="5" fill="none"/><path d="M41 7Q62 48 57 93M7 43Q52 34 92 62M17 21Q45 40 27 87M71 11Q66 38 94 47" fill="none" stroke-width="4"/><circle cx="50" cy="50" r="44" fill="none"/>' },
  { name: "Calcio", page: "football.html", color: "#7eda57", icon: '<circle cx="50" cy="50" r="44" fill="#fff"/><path d="M51.6 51.8L53.0 43.0L54.3 34.5L46.5 30.5L38.9 27.3L32.4 33.4L26.6 40.1L30.1 47.6L34.4 55.3L42.9 53.6ZM33.3 9.3L29.3 11.3L26.0 14.8L31.9 14.0L38.6 14.6L46.1 11.1L53.7 9.2L52.2 6.7L50.5 6.0L41.8 6.8ZM6.1 52.4L6.8 54.1L9.3 55.6L10.9 47.9L14.0 40.3L13.1 33.6L13.7 27.6L10.5 31.0L8.6 35.0L6.5 43.6ZM83.8 70.2L82.1 64.5L79.1 58.2L72.0 61.2L64.0 63.7L61.9 71.8L59.3 79.0L65.7 81.7L71.5 83.0L78.2 77.2ZM37.2 89.9L39.5 86.9L42.1 82.4L35.6 77.1L29.7 70.6L22.9 71.1L17.1 70.7L18.8 77.3L21.8 82.7L29.1 87.1ZM81.4 20.5L75.8 17.8L69.2 16.4L69.7 22.2L69.5 29.1L76.2 34.7L81.9 40.9L86.3 38.0L89.3 35.6L86.1 27.6ZM66.6 90.5L58.2 93.1L49.5 94.0L47.8 93.9L46.0 93.8L54.4 93.8L63.5 91.9L69.7 89.3L74.8 86.4L70.8 88.8ZM87.4 73.1L90.2 67.9L92.5 61.5L93.9 52.4L93.6 44.0L93.8 45.9L93.9 47.6L93.4 56.4L91.2 64.9L89.6 69.1Z" fill="#23264d" stroke-width="2"/><path d="M38.9 27.3L38.5 20.3L38.6 14.6M26.6 40.1L19.7 40.0L14.0 40.3M51.6 51.8L57.9 57.9L64.0 63.7M34.4 55.3L31.7 63.2L29.7 70.6M54.3 34.5L62.1 31.4L69.5 29.1M26.0 14.8L19.2 20.6L13.7 27.6M53.7 9.2L61.7 12.0L69.2 16.4M9.3 55.6L12.5 63.4L17.1 70.7M78.7 16.7L80.4 18.2L81.4 20.5M17.9 80.1L19.6 81.8L21.8 82.7M59.3 79.0L50.7 81.4L42.1 82.4M79.1 58.2L81.2 49.6L81.9 40.9M71.5 83.0L69.5 87.5L66.6 90.5M83.8 70.2L88.3 67.9L91.2 64.9M37.2 89.9L43.2 92.8L49.5 94.0M89.3 35.6L92.5 41.4L93.9 47.6" fill="none" stroke-width="3.4"/><path d="M91.3 35A44 44 0 0 1 13.5 74.6Q66 82 91.3 35Z" stroke="none" fill="#23264d" opacity=".16"/><circle cx="50" cy="50" r="44" fill="none"/>' },
  { name: "Corsa", page: "hurdles.html", color: "#ff7b72", icon: '<path d="M25 46V84M75 46V84" stroke-width="13"/><path d="M12 87H38M62 87H88" stroke-width="13"/><path d="M25 46V84M75 46V84M12 87H38M62 87H88" stroke="#b9c6dc" stroke-width="5"/><rect x="5" y="18" width="90" height="30" rx="7" fill="#fff"/><path d="M20 20H36L26 46H10ZM51 20H67L57 46H41ZM82 20H92V24L87 46H72Z" fill="#e0342a" stroke="none"/><path d="M8 40H92V43Q92 46 88 46H12Q8 46 8 43Z" fill="#23264d" opacity=".16" stroke="none"/><rect x="5" y="18" width="90" height="30" rx="7" fill="none"/>' },
  { name: "Frisbee", page: "frisbee.html", color: "#ffd23f", icon: '<g transform="rotate(-20 50 50)"><path d="M5 46V55C5 71 25 81 50 81S95 71 95 55V46Z" fill="#1c6fc4"/><ellipse cx="50" cy="46" rx="45" ry="25" fill="#35a3ee"/><ellipse cx="50" cy="45" rx="31" ry="15.5" fill="#1f86d8" stroke="none"/><ellipse cx="50" cy="47" rx="29" ry="13.5" fill="#4fc0f5" stroke="none"/><ellipse cx="50" cy="47" rx="16" ry="7" fill="#8fe3fb" stroke="none"/><path d="M13 41Q18 29 34 26" stroke="#c9f2ff" stroke-width="4.5" fill="none"/></g>' }
];

const sportLink = ({ name, page, color, icon }) => `<a href="${page}" style="background: ${color}"><svg viewBox="0 0 100 100" aria-hidden="true">${icon}</svg>${name}</a>`;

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
