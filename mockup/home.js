const stage = document.getElementById("stage");
const scene = document.getElementById("scene");
const logo = document.getElementById("logo");
const band = document.getElementById("band");
const bar = document.getElementById("bar");
const lab = document.getElementById("lab");
const fullScreen = document.getElementById("fullscreen");
const installed = matchMedia("(display-mode: fullscreen), (display-mode: standalone)");
const INK = "#23264d";
const SIZE = { width: 390, height: 600 };
const TOWN = { width: 390, height: 424 };
const HOME_WALL = 600;
const PATH_START = 590;
const TALLEST_VIEW = 800;
const ROOFS = 245;
const KITE_ROOM = 60;
const LOGO_RATIO = 978 / 530;
const BESIDE_BUTTONS = 300;
const PLAY_ROOM = 84;
const CLOUD_OVERLAP = 14;
const SMALLEST_LOGO = 0.8;
const SKY = { width: 757, height: 824, sun: 40, sunCloud: 190, split: 212, smallCloud: 331, hiddenLeft: 120, scale: 630 / 757 };
const PARK_WALL = 236;
const HAPPY_RUNNER = 13;

function petPicture(who, pose) {
  const canvas = Object.assign(document.createElement("canvas"), { width: 420, height: 420 });
  const pen = canvas.getContext("2d");
  pen.translate(210, 390);
  pen.scale(1.25, 1.25);
  Art.pet(pen, who, Art.KINDS[who].pal[0], { t: 0.4, happy: 1, ...pose });
  return canvas.toDataURL();
}

const PETS = {
  dog: petPicture("cane", { armL: 2.5, armR: 2.5, mouth: 0.6, look: { x: 0, y: -1 } }),
  cat: petPicture("gatto", { armL: 0.6, armR: 2.5, look: { x: 0, y: 0 } })
};
const PET_FEET = 390 / 420;

const pet = (who, x, feet, size) => `<ellipse cx="${x}" cy="${feet}" rx="${size * 0.22}" ry="${size * 0.05}" fill="${INK}" opacity=".25"/><image href="${PETS[who]}" x="${x - size / 2}" y="${feet - size * PET_FEET}" width="${size}" height="${size}"/>`;

function runner(x, feet, height, cell = HAPPY_RUNNER) {
  const width = height * 240 / 264;
  return `<ellipse cx="${x}" cy="${feet}" rx="${height * 0.2}" ry="${height * 0.04}" fill="${INK}" opacity=".25"/>
    <svg x="${x - width / 2}" y="${feet - height * 242 / 264}" width="${width}" height="${height}" viewBox="${cell * 240} 0 240 264"><image href="art/runner.webp" width="3360" height="264"/></svg>`;
}

const basketball = (x, y, size) => `<g transform="translate(${x} ${y}) scale(${size / 20})" fill="none" stroke="${INK}" stroke-width="3"><circle r="20" fill="#f58a2c"/><path d="M-20 0H20M0-20V20M-14-14Q-3 0-14 14M14-14Q3 0 14 14"/></g>`;
const football = (x, y, size) => `<g transform="translate(${x} ${y}) scale(${size / 20})" stroke="${INK}" stroke-width="3"><circle r="20" fill="#fff"/><path d="M0-8 8-2 5 7H-5L-8-2Z" fill="${INK}"/><path d="M0-8V-19M8-2 18-6M5 7 11 16M-5 7-11 16M-8-2-18-6"/></g>`;
const frisbee = (x, y, size) => `<g transform="translate(${x} ${y}) rotate(-14) scale(${size / 20})" stroke="${INK}" stroke-width="2.5"><ellipse rx="20" ry="8" fill="#2e8fe0"/><ellipse cy="-2" rx="12" ry="4" fill="#5fd0ee" stroke="none"/></g>`;

const skySlice = (id, from, height) => `<svg id="${id}" viewBox="0 ${from} ${SKY.width} ${height}" preserveAspectRatio="none"><image href="art/park-sky.webp" width="${SKY.width}" height="${SKY.height}"/></svg>`;

const homeSky = () => skySlice("sky-gap", SKY.split - 1, 2) + skySlice("sky-low", SKY.split, SKY.height - SKY.split) + skySlice("sky-high", 0, SKY.split);

const parkSky = (top) => `<image href="art/park-sky.webp" x="-106" y="${top + 14}" width="630" height="685"/>`;

function town(wall, sky) {
  const top = wall - TOWN.height;
  const tile = (index) => {
    const place = index % 2 ? `translate(${(index + 1) * TOWN.width} ${top}) scale(-1 1)` : `translate(${index * TOWN.width} ${top})`;
    return `<image href="art/park-town.webp" width="${TOWN.width + 0.5}" height="${TOWN.height}" preserveAspectRatio="none" transform="${place}"/>`;
  };
  return `<rect x="-600" y="-900" width="1600" height="1600" fill="#4bbde8"/>
    ${sky}
    ${[-1, 0, 1].map(tile).join("")}
    <rect x="-600" y="${wall}" width="1600" height="600" fill="#76c943"/>`;
}

const path = (left, right) => `<path d="M${left}L${right}Z" fill="#dcc29a"/><path d="M${left}M${right}" fill="none" stroke="${INK}" stroke-width="2.5"/>`;


const homeScene = () => town(HOME_WALL, homeSky());

const FIELDS = [
  { name: "Basket", page: "basket.html", x: 94, pill: 396, art: `
    <path d="M42 292H146L176 376H12Z" fill="#ee9355" stroke="${INK}" stroke-width="3"/>
    <path d="M48 298H140L166 370H22Z M72 298 64 336H124L116 298 M64 336Q94 356 124 336" fill="none" stroke="#fff" stroke-width="3"/>
    <path d="M94 300V256" stroke="${INK}" stroke-width="8"/><path d="M94 300V256" stroke="#8f98b8" stroke-width="3"/>
    <rect x="66" y="222" width="56" height="38" rx="4" fill="#fff" stroke="${INK}" stroke-width="3"/><rect x="83" y="236" width="22" height="16" fill="none" stroke="#ee3b2b" stroke-width="3"/>
    <path d="M82 258 87 278H101L106 258M88 268H100" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M80 257H108" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M80 257H108" stroke="#ff7a2f" stroke-width="3.5" stroke-linecap="round"/>
    ${basketball(136, 350, 11)}` },
  { name: "Calcio", page: "football.html", x: 296, pill: 396, art: `
    <path d="M244 292H348L378 376H214Z" fill="#4fae3a" stroke="${INK}" stroke-width="3"/>
    <path d="M237 312H355L363 333H229Z M221 355H371L378 376H214Z" fill="#6cc84a"/>
    <path d="M250 298H342L368 370H224Z M268 298 262 324H330L324 298" fill="none" stroke="#fff" stroke-width="3"/>
    <path d="M264 300V254H328V300" fill="#ffffff80"/><path d="M275 254V298M286 254V298M296 254V298M306 254V298M317 254V298M264 266H328M264 278H328M264 289H328" stroke="#fff" stroke-width="1.5"/>
    <path d="M264 300V254H328V300" fill="none" stroke="${INK}" stroke-width="7"/><path d="M264 300V254H328V300" fill="none" stroke="#fff" stroke-width="3"/>
    ${football(296, 346, 11)}` },
  { name: "Corsa", page: "hurdles.html", x: 94, pill: 556, art: `
    <ellipse cx="94" cy="492" rx="84" ry="46" fill="#e2794f" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="94" cy="492" rx="69" ry="35" fill="none" stroke="#fff" stroke-width="2.5"/>
    <ellipse cx="94" cy="492" rx="54" ry="24" fill="#8bd755" stroke="#fff" stroke-width="3"/>
    ${[[34, 476], [150, 476], [132, 528]].map(([x, y]) => `<path d="M${x - 9} ${y}V${y - 17}M${x + 9} ${y}V${y - 17}" stroke="${INK}" stroke-width="3"/><rect x="${x - 13}" y="${y - 24}" width="26" height="10" rx="2" fill="#fff" stroke="${INK}" stroke-width="2.5"/><path d="M${x - 5} ${y - 23}V${y - 15}M${x + 5} ${y - 23}V${y - 15}" stroke="#ee3b2b" stroke-width="4"/>`).join("")}
    ${runner(80, 526, 84, 8)}` },
  { name: "Frisbee", page: "frisbee.html", x: 296, pill: 556, art: `
    <ellipse cx="296" cy="492" rx="82" ry="46" fill="#a9e06a" stroke="${INK}" stroke-width="3"/>
    ${[[240, 484], [258, 515], [350, 480], [342, 513], [276, 462]].map(([x, y], index) => `<circle cx="${x}" cy="${y}" r="5" fill="${index % 2 ? "#ff8fc0" : "#fff"}" stroke="${INK}" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="1.8" fill="#ffc629"/>`).join("")}
    ${pet("dog", 298, 526, 88)}
    <path d="M236 446Q262 416 296 424" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round"/><g class="float">${frisbee(312, 428, 19)}</g>` }
];

function fieldPoint({ name, page, x, pill, art }) {
  const label = `<text class="name" x="${x}" y="${pill + 6}">${name}</text>`;
  return `<a href="${page}" class="field">${art}
    <path d="M${x - 9} ${pill - 17}L${x} ${pill - 29}L${x + 9} ${pill - 17}" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <rect class="pill" x="${x - 62}" y="${pill - 19}" width="124" height="38" rx="19"/>${label}
    <rect x="${x - 88}" y="${pill - 176}" width="176" height="198" fill="transparent"/></a>`;
}

const parkScene = () => `${town(PARK_WALL, parkSky(PARK_WALL - TOWN.height))}
  ${path("149 234Q176 300 174 400Q172 500 154 700", "236 700Q218 500 216 400Q214 300 241 234")}
  ${FIELDS.map(fieldPoint).join("")}`;

const HOME_BAND = `<button id="play">Gioca</button>`;
const PARK_BAND = `<p role="status" id="hint">Benvenuto al parco! Tocca un campo per giocare</p><a class="link" href="#">Torna alla home</a>`;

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

function fitScene() {
  const fitted = Math.min(stage.clientWidth / SIZE.width, stage.clientHeight / SIZE.height);
  const scale = logo.hidden ? fitted : Math.max(fitted, stage.clientHeight / TALLEST_VIEW);
  const width = stage.clientWidth / scale;
  const height = stage.clientHeight / scale;
  scene.setAttribute("viewBox", `${(SIZE.width - width) / 2} ${SIZE.height - height} ${width} ${height}`);
  if (!logo.hidden) arrangeSky(scale, (SIZE.width - width) / 2, SIZE.height - height, width);
}

function show() {
  const isPark = location.hash === "#parco";
  document.body.classList.toggle("is-home", !isPark);
  logo.hidden = isPark;
  lab.hidden = isPark;
  scene.innerHTML = isPark ? parkScene() : homeScene();
  scene.toggleAttribute("inert", !isPark);
  band.innerHTML = isPark ? PARK_BAND : HOME_BAND;
  band.style.top = "";
  fitScene();
}

function offerFullScreen() {
  fullScreen.hidden = !document.fullscreenEnabled || Boolean(document.fullscreenElement) || installed.matches || window !== window.top;
}

async function enterPark() {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const { y, height } = scene.viewBox.baseVal;
    scene.style.transformOrigin = `50% ${(PATH_START - y) / height * 100}%`;
    await scene.animate({ transform: ["scale(1)", "scale(4)"] }, { duration: 650, easing: "ease-in" }).finished;
  }
  location.hash = "parco";
}

band.addEventListener("click", (event) => {
  if (event.target.id !== "play") return;
  event.target.disabled = true;
  enterPark();
});
fullScreen.addEventListener("click", () => document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {}));
document.addEventListener("fullscreenchange", offerFullScreen);
installed.addEventListener("change", offerFullScreen);
window.addEventListener("hashchange", show);
new ResizeObserver(fitScene).observe(stage);
offerFullScreen();
show();
