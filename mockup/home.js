const stage = document.getElementById("stage");
const logo = document.getElementById("logo");
const band = document.getElementById("band");
const bar = document.getElementById("bar");
const lab = document.getElementById("lab");
const home = document.getElementById("home");
const sports = document.getElementById("sports");
const pitch = document.getElementById("pitch");
const court = document.getElementById("court");
const fullScreen = document.getElementById("fullscreen");
const installed = matchMedia("(display-mode: fullscreen), (display-mode: standalone)");
const LOGO_RATIO = 978 / 530;
const BESIDE_BUTTONS = 300;
const CLOUD_OVERLAP = 14;
const LOW_SPORTS = 320;
const ROW_WIDTH = 480;
const TITLE_RISE = 28;
const PITCH = { width: 757, height: 1300, grass: 826, room: 222 };
const COURT = { width: 782, height: 1264, floor: 952, sunCloud: 192, roofs: 548, room: 125 };

const sportLink = ({ name, page, color, icon }) => `<a href="${page}" style="background: ${color}"><svg viewBox="0 0 100 100" aria-hidden="true">${icon}</svg>${name}</a>`;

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

function arrangeCourt() {
  const { clientWidth, clientHeight } = stage;
  const size = Math.max(clientWidth / COURT.width, clientHeight / COURT.height);
  const isCropped = COURT.height * size > clientHeight + 1;
  const floorTop = isCropped ? clientHeight - COURT.room : COURT.floor * size;
  const top = floorTop - COURT.floor * size;
  court.style.width = `${COURT.width * size}px`;
  court.style.left = `${(clientWidth - COURT.width * size) / 2}px`;
  court.style.top = `${top}px`;
  const logoTop = isCropped ? bar.offsetTop : COURT.sunCloud * size - CLOUD_OVERLAP;
  const room = (isCropped ? floorTop - 12 : COURT.roofs * size) - logoTop;
  const logoWidth = Math.min(clientWidth - (isCropped ? BESIDE_BUTTONS : 20), 420, room * LOGO_RATIO);
  logo.style.top = `${logoTop}px`;
  logo.firstElementChild.style.width = `${logoWidth}px`;
  band.style.top = `${floorTop + (clientHeight - floorTop - band.offsetHeight) / 2}px`;
}

function fitScene() {
  arrangePitch();
  arrangeCourt();
}

function show() {
  const isPark = location.hash === "#parco";
  document.body.classList.toggle("is-park", isPark);
  lab.hidden = isPark;
  home.hidden = !isPark;
  sports.hidden = !isPark;
  pitch.hidden = !isPark;
  court.hidden = isPark;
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
sports.insertAdjacentHTML("beforeend", SPORTS.map(sportLink).join(""));
offerFullScreen();
show();
fitScene();
