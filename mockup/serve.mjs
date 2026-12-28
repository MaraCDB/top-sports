import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

const PORT = Number(process.env.PORT) || 5210;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".webp": "image/webp", ".svg": "image/svg+xml" };
const FILES = new Set(["index.html", "home.css", "home.js", "basket.html", "basket.css", "match.js", "scoreboard.js", "art/logo.webp", "album.html", "album.css", "album.js", "treats.html", "treats.css", "treats.js", "treats-page.js", "gull.html", "gull-page.js", "sounds.html", "sounds.css", "sounds.js", "sounds-page.js", "stickers.js", "sports.js", "player.js", "basket-modes.html", "basket-modes.css", "modes.js", "basket-rules.js", "football-rules.js", "football-modes.html", "hurdles-surprises.js", "style.css", "shot.js", "game.js", "ball-return.js", "art/court.webp", "art/pitch.webp", "art/pet.js", "art/keeper-ready.svg", "art/keeper-save.svg", "hurdles.html", "hurdles-modes.html", "hurdles-rules.js", "art/runner-ready.webp", "art/runner-happy.webp", "art/runner-jump.webp", "art/runner-stumble.webp", "art/runner-run.webp", "hurdles-run.js", "hurdles-game.js", "art/runner.webp", "art/park-sky.webp", "art/park-town.webp", "football.html", "frisbee.html", "frisbee-throw.js", "frisbee-modes.html", "frisbee-rules.js", "frisbee-game.js", "football-shot.js", "football-game.js", "font/bagel-fat-one.woff2", "font/lexend.woff2"]);

createServer(async (request, response) => {
  const name = new URL(request.url, "http://localhost").pathname.slice(1) || "index.html";
  if (!FILES.has(name)) {
    response.writeHead(404).end();
    return;
  }
  const body = await readFile(new URL(name, import.meta.url));
  response.writeHead(200, { "Content-Type": TYPES[extname(name)], "Cache-Control": "no-store" }).end(body);
}).listen(PORT, "0.0.0.0", () => console.log(`http://localhost:${PORT}/`));
