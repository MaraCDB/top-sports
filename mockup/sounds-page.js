const colorOf = (sport) => SPORTS.find(({ name }) => name === sport).color;
const GROUPS = [
  { title: "Basket", color: colorOf("Basket"), sounds: [["bounce", "Rimbalzo"], ["net", "Canestro"], ["rim", "Ferro"]] },
  { title: "Calcio", color: colorOf("Calcio"), sounds: [["kick", "Tiro"], ["goal", "Gol"], ["save", "Parata"]] },
  { title: "Corsa", color: colorOf("Corsa"), sounds: [["jump", "Salto"], ["stumble", "Inciampo"], ["splash", "Pozzanghera"], ["slip", "Buccia di banana"]] },
  { title: "Frisbee", color: colorOf("Frisbee"), sounds: [["throwing", "Lancio"], ["star", "Stella"], ["bump", "Albero o aquilone"], ["catching", "Presa del cane"], ["gull", "Gabbiano", 24]] },
  { title: "Animali", color: "#c9b6ff", sounds: [["cat", "Gattino"], ["dog", "Cagnolino"], ["rabbit", "Coniglietto"], ["hamster", "Criceto"], ["turtle", "Tartaruga"], ["parrot", "Pappagallino"]] },
  { title: "Feste", color: "#8fd8ff", sounds: [["success", "Livello superato o record"], ["sticker", "Figurina vinta"], ["fanfare", "Pagina completa e premio"]] }
];

const numbers = new Map(GROUPS.flatMap(({ sounds }) => sounds.filter(([, , number]) => !number)).map(([name], index) => [name, index + 1]));
const list = document.getElementById("sounds");
const speaker = document.getElementById("speaker");

list.innerHTML = GROUPS.map(({ title, color, sounds }) => `<section style="background: ${color}"><h2>${title}</h2><div>${sounds.map(([name, label, number = numbers.get(name)]) => `<button data-sound="${name}"><b>${number}</b>${label}</button>`).join("")}</div></section>`).join("");

list.addEventListener("click", ({ target }) => {
  const button = target.closest("button");
  if (button) Sounds.play(button.dataset.sound);
});

speaker.addEventListener("click", () => {
  const isOn = speaker.getAttribute("aria-pressed") !== "true";
  speaker.setAttribute("aria-pressed", String(isOn));
  Sounds.turn(isOn);
});
