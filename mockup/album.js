const PAGE = [
  { drawing: "jumps", title: "Cento salti", hint: "Salta 100 ostacoli", goal: 100, reached: 64 },
  { drawing: "wreck", title: "Demolizioni", hint: "Abbatti 25 ostacoli", goal: 25, reached: 18 },
  { drawing: "friends", title: "Che compagnia!", hint: "Incontra tutti gli animali", goal: 5, reached: 3 },
  { drawing: "sorry", title: "Scusa!", hint: "Scontrati 10 volte con gli animali", goal: 10, reached: 7 },
  { drawing: "splash", title: "Splash!", hint: "Finisci in 10 pozzanghere", goal: 10, reached: 4 },
  { drawing: "slip", title: "Premio scivolone", hint: "Scivola su 10 bucce di banana", goal: 10, reached: 2 }
];
const HALF = new Set(["jumps", "wreck", "splash"]);
const slots = document.getElementById("slots");
const count = document.getElementById("count");
const views = document.querySelectorAll("#views button");
const won = new Set(PAGE.map(({ drawing }) => drawing));

slots.innerHTML = PAGE.map(({ title }) => `<li><button><canvas aria-hidden="true"></canvas><b>${title}</b><span></span></button></li>`).join("");
const buttons = [...slots.querySelectorAll("button")];

function show(index) {
  const { drawing, hint, goal, reached } = PAGE[index];
  const isWon = won.has(drawing);
  const button = buttons[index];
  button.classList.toggle("is-won", isWon);
  button.querySelector("span").textContent = isWon ? "Vinta!" : `${hint}: ${reached}\u00a0di\u00a0${goal}`;
  Stickers.draw(button.querySelector("canvas"), drawing, isWon);
  count.textContent = `${won.size} di ${PAGE.length}`;
}

function showView(name) {
  won.clear();
  PAGE.filter(({ drawing }) => name === "all" || HALF.has(drawing)).forEach(({ drawing }) => won.add(drawing));
  views.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.view === name)));
  PAGE.forEach((sticker, index) => show(index));
}

buttons.forEach((button, index) => button.addEventListener("click", () => {
  const { drawing } = PAGE[index];
  if (!won.delete(drawing)) won.add(drawing);
  show(index);
}));
views.forEach((button) => button.addEventListener("click", () => showView(button.dataset.view)));
Stickers.ready.then(() => showView("all"));
