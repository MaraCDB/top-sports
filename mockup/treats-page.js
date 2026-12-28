const CARDS = [
  { sport: "Basket", name: "Pallone anguria", page: "basket.html", draw: (pen) => { pen.translate(150, 105); pen.rotate(-0.15); Treats.watermelon(pen, 82); } },
  { sport: "Calcio", name: "Pallone polpetta", page: "football.html", draw: (pen) => { pen.translate(150, 105); Treats.meatball(pen, 82); } },
  { sport: "Frisbee", name: "Frisbee ciambella", page: "frisbee.html", draw: (pen) => { pen.translate(150, 105); pen.rotate(-0.22); pen.scale(4.7, 4.7); Treats.doughnut(pen); } },
  {
    sport: "Corsa",
    name: "Ostacoli gelato",
    page: "hurdles.html",
    draw: (pen) => {
      pen.translate(0, 158);
      pen.scale(2, 2);
      pen.save();
      pen.translate(75, 13);
      Treats.melted(pen, 128);
      pen.restore();
      [["cone", 32, 26, 30], ["hurdle", 68, 18, 44], ["tyres", 110, 40, 74]].forEach(([kind, x, width, height]) => {
        pen.save();
        pen.translate(x, 0);
        Treats.ICES[kind](pen, width, height);
        pen.restore();
      });
    }
  }
];

const list = document.getElementById("treats");
list.innerHTML = CARDS.map(({ sport, name, page }) => `<a href="${page}?mode=stages&treat" style="background: ${SPORTS.find((entry) => entry.name === sport).color}"><canvas width="600" height="420" aria-hidden="true"></canvas><b>${name}</b><span>Pagina ${sport} completa</span></a>`).join("");
list.querySelectorAll("canvas").forEach((canvas, index) => {
  const pen = canvas.getContext("2d");
  pen.scale(2, 2);
  CARDS[index].draw(pen);
});
