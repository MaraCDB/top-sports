const slot = (drawing, title, hint, progress) => ({ drawing, title, hint, progress });
const PAGES = {
  Basket: [
    slot("firstBaskets", "Primi canestri", "Fai 10 canestri", "6 di 10"),
    slot("ballMountain", "Cento canestri", "Fai 100 canestri", "42 di 100"),
    slot("cloudAim", "Mira alle nuvole", "Sbaglia 25 tiri", "17 di 25"),
    slot("delivery", "A domicilio", "Fatti riportare 10 palle", "8 di 10"),
    slot("wholeTeam", "Tutta la squadra", "Fatti aiutare da tutti", "4 di 6"),
    slot("fireBall", "Palla di fuoco", "10 canestri in una partita", "record 7")
  ],
  Calcio: [
    slot("firstGoals", "Primi gol", "Segna 10 gol", "9 di 10"),
    slot("cannonGoals", "Cannoniere", "Segna 100 gol", "38 di 100"),
    slot("lostGoal", "Dov'è la porta?", "Tira fuori 25 volte", "11 di 25"),
    slot("keeperFriend", "Amico portiere", "Fatti parare 25 tiri", "20 di 25"),
    slot("ballCaterpillar", "Cinque di fila", "Segna 5 gol di fila", "record 3"),
    slot("ballAvalanche", "Valanga di gol", "10 gol in una partita", "record 8")
  ],
  Corsa: [
    slot("jumps", "Cento salti", "Salta 100 ostacoli", "64 di 100"),
    slot("wreck", "Demolizioni", "Abbatti 25 ostacoli", "18 di 25"),
    slot("friends", "Che compagnia!", "Incontra tutti gli animali", "3 di 5"),
    slot("sorry", "Scusa!", "Scontrati 10 volte con gli animali", "7 di 10"),
    slot("splash", "Splash!", "Finisci in 10 pozzanghere", "4 di 10"),
    slot("slip", "Premio scivolone", "Scivola su 10 bucce di banana", "2 di 10")
  ],
  Frisbee: [
    slot("firstKilometre", "Un chilometro", "Vola per 1 km in tutto", "640 metri"),
    slot("worldTour", "Giro del mondo", "Vola per 10 km in tutto", "2 km"),
    slot("starCatcher", "Acchiappastelle", "Prendi 50 stelle", "33 di 50"),
    slot("treeHit", "Ciao, albero!", "Finisci su 10 alberi", "5 di 10"),
    slot("kiteHit", "Scusa, aquilone!", "Urta 10 aquiloni", "3 di 10"),
    slot("flyingCatch", "Presa al volo", "Fai prendere 50 dischi al cane", "28 di 50")
  ]
};
const HALF = [0, 1, 4];
const slots = document.getElementById("slots");
const count = document.getElementById("count");
const title = document.getElementById("title");
const tabs = document.getElementById("tabs");
const views = document.querySelectorAll("#views button");
const won = new Set();
let sport = "Corsa";

tabs.innerHTML = SPORTS.map(({ name, color, icon }) => `<a href="#${name}" aria-label="${name}" style="background: ${color}"><svg viewBox="0 0 100 100" aria-hidden="true">${icon}</svg></a>`).join("");
slots.innerHTML = '<li><button><canvas aria-hidden="true"></canvas><b></b><span></span></button></li>'.repeat(6);
const buttons = [...slots.querySelectorAll("button")];

function show(index) {
  const { drawing, title: name, hint, progress } = PAGES[sport][index];
  const isWon = won.has(drawing);
  const button = buttons[index];
  button.classList.toggle("is-won", isWon);
  button.querySelector("b").textContent = name;
  button.querySelector("span").textContent = isWon ? "Vinta!" : `${hint}: ${progress.replaceAll(" ", "\u00a0")}`;
  Stickers.draw(button.querySelector("canvas"), drawing, isWon);
  count.textContent = `${PAGES[sport].filter((sticker) => won.has(sticker.drawing)).length} di ${buttons.length}`;
}

function showSport() {
  const chosen = decodeURIComponent(location.hash.slice(1));
  if (PAGES[chosen]) sport = chosen;
  title.textContent = sport;
  document.querySelector("header").style.background = SPORTS.find(({ name }) => name === sport).color;
  tabs.querySelectorAll("a").forEach((tab) => {
    if (tab.hash === `#${sport}`) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  });
  buttons.forEach((button, index) => show(index));
}

function showView(view) {
  won.clear();
  Object.values(PAGES).flatMap((page) => page.filter((sticker, index) => view === "all" || HALF.includes(index))).forEach(({ drawing }) => won.add(drawing));
  views.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.view === view)));
  showSport();
}

buttons.forEach((button, index) => button.addEventListener("click", () => {
  const { drawing } = PAGES[sport][index];
  if (!won.delete(drawing)) won.add(drawing);
  show(index);
}));
views.forEach((button) => button.addEventListener("click", () => showView(button.dataset.view)));
window.addEventListener("hashchange", showSport);
Stickers.ready.then(() => showView("all"));
