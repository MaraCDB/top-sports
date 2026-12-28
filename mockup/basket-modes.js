const MODES = [
  { mode: "stages", name: "A tappe", rule: "Fai i canestri richiesti e passi alla tappa dopo", pose: "ready", color: "#7eda57", badge: "1 · 2 · 3" },
  { mode: "balls", name: "10 palloni", rule: "Dieci tiri: quanti ne segni?", pose: "hold", color: "#ff9f4d", badge: "× 10" },
  { mode: "minutes", name: "2 minuti", rule: "Più canestri che puoi, batti il tuo record", pose: "run", color: "#ffd23f", badge: "2:00" }
];

document.getElementById("modes").innerHTML = MODES.map(({ mode, name, rule, pose, color, badge }) => `<a href="basket.html?mode=${mode}" style="background: ${color}"><span class="picture"><img src="${Player.url(pose)}" alt=""></span><span class="words"><b>${name}</b><span>${rule}</span></span><i aria-hidden="true">${badge}</i></a>`).join("");
