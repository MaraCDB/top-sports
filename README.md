# Top-Sports

Gioco del Lab: un campetto con basket, calcio, corsa a ostacoli e frisbee. Si gioca su <https://lab.maramelchiori.it/top-sports/>.

Il gioco è in sviluppo e sta in `site/`: un sito statico, senza build. `publish.json` contiene la scheda per lo scaffale del Lab. Decisioni, idee scartate e cose da fare: [docs/consegna.md](docs/consegna.md).

## Avviare il gioco

```
npm install
npm start
```

Il gioco risponde su `http://localhost:5211/`. Prima di un commit: `npm test` e `npm run lint`.

## Provare i mockup

In `mockup/` ci sono le prove usa e getta con cui è stato deciso l'aspetto del gioco.

```
node mockup/serve.mjs
```

- Home: `http://localhost:5210/`
- Scelta dello sport: `http://localhost:5210/index.html#parco`
- Basket: `http://localhost:5210/basket-modes.html`
- Calcio: `http://localhost:5210/football-modes.html`
- Corsa a ostacoli: `http://localhost:5210/hurdles-modes.html`
- Frisbee: `http://localhost:5210/frisbee-modes.html`
- Album: `http://localhost:5210/album.html`
- Premi: `http://localhost:5210/treats.html`
