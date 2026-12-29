# Top-Sports: piano di costruzione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

28 dicembre 2026. Stato: **approvato da Mara il 29 dicembre 2026**.

**Obiettivo:** costruire in `site/` il gioco definitivo con basket, calcio, corsa e frisbee, che salva i progressi, si usa in Telefono e in Console e funziona senza rete.

**Architettura:** una pagina sola a moduli ES. Le regole e la fisica sono pure e si provano in Node. Uno sport comunica solo con eventi: figurine e suoni li ascoltano. Lo stato di una partita sta in `match.js`, il disegno in `scene.js`.

**Tecnologie:** JavaScript, canvas 2D, Web Audio, `node --test`, ESLint 9. Nessuna dipendenza in produzione, nessun passaggio di costruzione.

**Documento di design:** `docs/superpowers/specs/2026-12-28-top-sports-design.md`. Si legge insieme a questo piano: "sezione N" vuol dire sempre una sezione di quel documento.

La divisione in 21 compiti, le interfacce e le "Attenzioni" sono scelte di Claude. L'ordine delle sei parti è di Mara.

## Le sei parti, in breve

| Parte | Compiti | Che cosa prova Mara alla fine |
|---|---|---|
| 1. Base e basket | 1-8 | tutto il percorso fino al basket, in Telefono e per la prima volta in Console |
| 2. Calcio | 9-10 | il calcio nelle due misure, col prato disegnato dal codice |
| 3. Corsa | 11-13 | prima il nuovo cielo da solo, poi la corsa |
| 4. Frisbee | 14-15 | il frisbee nelle due misure, col gabbiano nuovo |
| 5. Album e premi | 16-17 | le figurine vinte davvero, gli annunci, i quattro premi |
| 6. Installazione e resto | 18-21 | icone, scheda, gioco senza rete, telefono vero |

**Dopo ogni parte il lavoro si ferma** finché Mara non ha provato e detto sì. I quattro sport escono insieme: fino alla parte 4 gli sport non ancora pronti hanno il cartoncino spento con la scritta "Presto".

## Vincoli validi per ogni compito

- Testi in italiano; codice, file e identificatori in inglese. Si scrive "livello", mai "tappa".
- Nessun commento nel codice, tranne la documentazione delle funzioni pubbliche.
- Percorsi relativi. Niente dipendenze in produzione. `site/` non importa niente da `mockup/`.
- `../top-pop`, `../fiori`, `../top-pet`, `../rosmarino` si leggono e non si modificano.
- Porte da non usare né fermare: 4173, 4178, 5196, 5197, 5199; la 5210 è del mockup. Il gioco usa la **5211**.
- Se un numero di questo piano e uno del mockup non coincidono, vale il mockup, tranne dove il documento dice che cambia.
- File puri: `rules.js`, `progress.js`, `save.js`, `data.js`, `sports/*/rules.js`, `sports/*/physics.js`, `sports/*/match.js`. Niente `window`, `document`, `localStorage`, `Date`, `performance`, `Math.random`. Il caso arriva come `random: () => number` tra 0 e 1.
- Solo `storage.js` e `frame.js` toccano `localStorage`.
- Pulsanti di almeno 44x44 pixel, fuoco sempre visibile, niente informazioni solo col colore o solo col suono.
- Rendere pubblico il repo, pubblicare, aggiornare il server: solo dopo il sì di Mara.
- Mai Claude come co-autore nei commit.

## Come si lavora

- **Esecuzione:** superpowers:subagent-driven-development. Lo stesso agente fa codice, controllo e correzioni di un compito e passa al successivo finché resta sotto circa 120 mila token; poi se ne apre uno nuovo, informato sullo stato.
- **Ordine dentro un compito:** prima il codice, poi i test, senza ciclo rosso-verde. Vale il CLAUDE.md di Mara, non la skill.
- **Fine di un compito:** `node --test <file di test del compito>` ed `npx eslint <file toccati>` passano; poi commit locale. Un push non parte mai da qui.
- **Letture:** ogni compito dice quali file del mockup riprendere. Si leggono solo quelli.
- **Lavagna:** all'inizio di ogni parte si crea nel progetto SPO il suo compito, in inglese. SPO-2 (cornici) si chiude con la parte 1, SPO-3 (gabbiano) con la parte 4.

### Chiusura di una parte

I compiti "Chiusura" (8, 10, 13, 15, 17, 21) seguono questo elenco:

- [ ] `gate-runner` esegue `npm test` e `npm run lint`: tutto passa.
- [ ] Agente `browser` su `http://localhost:5211`: Telefono e Console a 1440x900 e a 1280x800, poi 390x844 e 844x390 senza cornice. Ogni pagina toccata: niente testo tagliato, niente elementi sovrapposti, niente errori in console, una partita intera col dito e una con la tastiera.
- [ ] Controllo del codice della parte con un agente che non l'ha scritto; correzioni.
- [ ] MEMORY.md, Archivist (`sport`) e lavagna aggiornati; diff controllato; commit e push.
- [ ] Messaggio a Mara: indirizzo, che cosa provare, che cosa non è stato verificato. **Stop fino al suo sì.** Le sue correzioni si fanno prima della parte successiva.

## Attenzioni (Review Focus)

Cinque situazioni che il documento non descrive e che un bambino incontrerà. Ognuna ha un test nel compito indicato.

1. **Il tocco che chiude un pannello non deve tirare.** La barra o il dito che preme "Avanti" non carica il tiro della partita che si apre sotto; la barra su un pulsante agisce una volta sola. (Compito 3)
2. **Due dita, o dito e tasto insieme.** Vale una pressione sola; alzare il secondo dito non fa partire il tiro. (Compito 3)
3. **Telefono girato o misura cambiata mentre si carica o la palla vola.** Stesso tiro, stesso esito. (Compiti 6 e 9)
4. **Un disegno che non arriva o l'audio rifiutato.** La partita va avanti con un colore piatto e senza suono, senza errori. (Compiti 4 e 7)
5. **Gioco installato e scheda del browser aperti insieme.** Chi scrive per ultimo non cancella figurine, animali, record e totali dell'altro. (Compito 2)

## File aggiunti rispetto alla sezione 4

| File | Perché |
|---|---|
| `site/sports/<id>/match.js` | lo stato di una partita e i comandi, puri e provabili in Node; `scene.js` disegna soltanto |
| `site/sports/index.js` | elenco dei quattro sport con le loro parti: la pagina di gioco non ne conosce nessuno |
| `site/screens/panel.js` | i pannelli (difficoltà, ripresa, pausa, finale) |
| `site/art/backdrop.js` | appoggia uno sfondo alla linea del terreno |
| `tools/pictures.mjs` | converte e ripulisce le immagini con Chrome senza finestra; si usa solo in sviluppo |

---

# Parte 1. Base e basket

### Compito 1: progetto, regole comuni e testi

**File:** crea `package.json`, `eslint.config.js`, `site/rules.js`, `site/data.js`, `test/rules.test.js`, `test/data.test.js`. Riprendi `mockup/match.js`, `mockup/scoreboard.js`, `mockup/album.js`, `mockup/sports.js`; modello `../rosmarino/package.json` ed `eslint.config.js`.

**Produce:**
- `rules.js`: `STEP = 1/240`, `MIN_PRESS = 0.12`, `CHARGE_SECONDS = 1.25`, `SECONDS = 120`, `GOAL = 5`, `SHOTS = 10`.
- `chargeForce(seconds) -> number`: sale da 0 a 1 e ridiscende, all'infinito.
- `takeSteps(owed, elapsed) -> { steps, owed }`: passi interi da fare; al massimo 0,1 secondi arretrati per fotogramma.
- `createMatchRules({ stages, difficulties }) -> { count(match, isMade), create(mode, { stage, difficulty }), isLastStage(match), isOver(match), motion(match), tick(match, dt) }`, come `mockup/match.js`.
- `isBetter(mode, score, best) -> boolean`: in `race` vince il più basso, e `best` assente perde sempre.
- `describeEnding({ result, best, texts }) -> { pose, title, detail, button, isRecord }`, con le frasi di `scoreboard.js`.
- `data.js`: `SPORTS: { id, name, color, icon }[]` con id `basket`, `football`, `hurdles`, `frisbee`; `STICKERS: { id, sport, title, hint, goal, measure }[]`; `TREATS`; `stickersOf(sportId)`.
- Id delle figurine: i nomi dei disegni in `mockup/album.js` (`firstBaskets`, `ballMountain`, …). Id delle modalità: `stages`, `balls`, `minutes`, `race`, `long`. Id delle difficoltà: `easy`, `medium`, `hard`. Non cambiano più dopo l'uscita.

- [ ] Crea `package.json` (`"type": "module"`; `test`: `node --test`; `lint`: `eslint .`; `start`: `npx --yes serve -l 5211 site`; stesse dipendenze di sviluppo di Rosmarino) ed ESLint con le due regole di purezza dei vincoli, `mockup/` e `.superpowers/` esclusi.
- [ ] Scrivi `rules.js` e `data.js`. Nelle figurine del frisbee: "Vola per 5 km in tutto" e "Prendi 150 stelle".
- [ ] Test:

```js
assert.equal(chargeForce(0.625), 0.5); assert.equal(chargeForce(1.25), 1); assert.equal(chargeForce(1.875), 0.5);
assert.equal(takeSteps(0, 3).steps, 24);
assert.equal(isBetter('race', 30.1, 31.5), true); assert.equal(isBetter('race', 30.1, undefined), true); assert.equal(isBetter('balls', 7, 7), false);
assert.equal(STICKERS.length, 24); assert.equal(new Set(STICKERS.map(({ id }) => id)).size, 24);
assert.equal(STICKERS.find(({ id }) => id === 'starCatcher').goal, 150); assert.equal(STICKERS.find(({ id }) => id === 'worldTour').goal, 5000);
```

  e ancora: `isOver` a 5 canestri, a 10 tiri, a 0 secondi; il tempo dei "2 minuti" fermo finché `isRunning` è falso; `motion` che passa da un gradino al successivo durante la partita; le quattro uscite di `describeEnding` (record, primo record, zero, sotto il record) e l'ultimo livello.
- [ ] `npm install`, test, ESLint, commit `feat: add shared rules and texts`.

### Compito 2: salvataggio e conteggi

**File:** crea `site/save.js`, `site/progress.js`, `site/storage.js`, `test/save.test.js`, `test/progress.test.js`, `test/storage.test.js`.

**Usa:** `STICKERS`, `SPORTS`, `isBetter`.

**Produce:**
- Stato: `{ version: 1, isSoundOn, sports: { [sportId]: { stage, records, totals, animals, stickers, isTreatOn } } }`. `records` ha chiavi `${mode}-${difficulty}`. `isTreatOn` nasce `true`.
- Totali: basket `made, missed, returned, bestMatch`; calcio `made, off, saved, streak, bestStreak, bestMatch`; corsa `cleared, wrecked, bumped, splashes, slips`; frisbee `metres, stars, trees, kites, catches`.
- `save.js`: `SAVE_KEY = 'top-sports-v1'`, `createSave()`, `repairSave(raw)`, `mergeSaves(stored, current)`, `hasTreat(state, sportId)` (tutte e 6 le figurine e `isTreatOn`).
- `progress.js`: `applyEvent(state, sportId, event) -> { state, stickers, treat, previousRecord }`, senza modificare lo stato ricevuto. `stickers`: id appena vinti; `treat`: `true` quando si completa la pagina; `previousRecord`: `undefined` se l'evento non è `end`.
- `storage.js`: `createStorage({ storage, setTimer, clearTimer }) -> { read(), schedule(state), flush() }`: scrive al massimo ogni 400 millisecondi, rilegge e unisce prima di scrivere, non lancia mai errori.

**Eventi, uguali per tutto il piano:**

| Sport | Eventi |
|---|---|
| tutti | `{ type: 'stageWon', stage }`, `{ type: 'end', mode, difficulty, score }` |
| basket | `bounce`, `score { made }`, `rim`, `miss`, `help { helper }` |
| calcio | `kick`, `goal { made }`, `saved`, `offTarget { outcome }` con `post`, `bar`, `wide`, `high`, `weak` |
| corsa | `jump`, `clear`, `hit { kind, who }` con `cone`, `hurdle`, `tyres`, `puddle`, `banana`, `animal`, `rolling`; `meet { animal }` |
| frisbee | `throw`, `star`, `tree`, `kite`, `gull`, `catch { metres }` |

`made` è il conto della partita in corso, questo punto compreso. Animali: `dog`, `cat`, `rabbit`, `hamster`, `turtle`, `parrot`; `balloon` aiuta ma non è un animale.

- [ ] Scrivi i tre file. `stageWon` salva `(stage + 1) % 6`. In `mergeSaves` figurine e animali si uniscono, record e totali tengono il migliore; livello, suono, premio acceso e fila in corso vengono da `current`.
- [ ] Test di `progress.js`: una tabella con una riga per ognuna delle 24 figurine, `[id, stato appena sotto, evento]`; con l'evento la figurina arriva, con un evento in meno no. In più:

```js
assert.deepEqual(applyEvent(fiveAnimals, 'basket', { type: 'help', helper: 'balloon' }).stickers, []);
assert.deepEqual(applyEvent(fourInARow, 'football', { type: 'goal', made: 1 }).stickers, ['ballCaterpillar']);
assert.equal(applyEvent(fourInARow, 'football', { type: 'saved' }).state.sports.football.totals.streak, 0);
assert.equal(applyEvent(fiveStickers, 'hurdles', { type: 'meet', animal: 'turtle' }).treat, true);
```

  e: una figurina già vinta non torna in `stickers`; `puddle` e `banana` non contano in `wrecked`; `rolling` non conta in `bumped`; un `end` con record peggiore lascia il record com'era.
- [ ] Test di `save.js`: vuoto, testo non JSON, versione sconosciuta, totale negativo o `NaN`, livello 9, figurina inventata; un campo rovinato torna al valore iniziale e gli altri restano; 100 canestri senza figurina la aggiungono.
- [ ] Test dell'attenzione 5: due stati partiti dallo stesso salvataggio, uno con `firstBaskets`, l'altro con `firstGoals`; dopo due scritture il salvataggio le ha entrambe.
- [ ] Test di `storage.js`: tre `schedule` in 400 millisecondi, una scrittura; `flush` scrive subito; con `setItem` che lancia un errore si continua.
- [ ] Commit `feat: add saving and sticker progress`.

### Compito 3: comandi e cornici

**File:** crea `site/controls.js`, `site/frame.js`, `test/controls.test.js`, `test/frame.test.js`. Riprendi `../fiori/site/frame.js` (soglie) e `../top-pet/site/cornice.js` (premuto e rilasciato).

**Produce:**
- `createControls({ send, isPlaying }) -> { pointerDown(id, point), pointerMove(id, point), pointerUp(id), pointerCancel(id), button(name, isDown, source), releaseAll() }`, senza pagina. `point = { x, y, isTouch }` nel riquadro del gioco; `name`: `up`, `down`, `left`, `right`, `a`, `b`; `source`: `keyboard`, `console`, `city`.
- `send(command)` riceve `{ type: 'press' | 'release' | 'cancel' | 'back' }`, `{ type: 'aim', point }`, `{ type: 'steer', direction, isDown }` in partita; `{ type: 'move', direction }`, `{ type: 'confirm' }`, `{ type: 'back' }` nelle pagine e nei pannelli.
- `connectControls(controls, { field, root, page })`: collega eventi del dito, tastiera, pulsanti `[data-button]` della console e `blur`.
- `nextFocus(rectangles, current, direction) -> number`.
- `frame.js`: `FRAME_KEY = 'top-sports.frame'`, `chooseFrame({ width, height, hasFinePointer, choice }) -> 'phone' | 'console' | 'none'`, `canSwitch({ width, height, hasFinePointer })`, `frameSize({ width, height }, frame) -> { width, height }` con le formule della sezione 8, `createFrame({ root, storage, onResize })`. `onResize({ width, height, isWide })` usa il riquadro del gioco; `isWide` è `width > height`.

- [ ] Scrivi `controls.js`. Una pressione appartiene a chi l'ha cominciata, dito o tasto: le altre si ignorano finché dura. `release` parte solo se `press` era partito. Barra spaziatrice: `preventDefault` su `keydown` e `keyup`, azione su `keydown`, ripetizioni ignorate.
- [ ] Scrivi `frame.js`; niente `transform: scale`.
- [ ] Test, con la lista dei comandi ricevuti:

```js
playing = false; controls.button('a', true, 'keyboard'); playing = true; controls.button('a', false, 'keyboard');
assert.deepEqual(sent, [{ type: 'confirm' }]);
controls.pointerDown(1, p); controls.pointerDown(2, p); controls.pointerUp(2);
assert.equal(typesOf(sent).includes('release'), false);
controls.pointerUp(1); assert.equal(typesOf(sent).filter((type) => type === 'release').length, 1);
```

  e: lo stesso col dito che chiude un pannello; dito più barra; `releaseAll` durante la carica manda `cancel` e spegne le frecce; ogni sorgente manda premuto e rilasciato; in partita `b` manda `back`, mai `press`.
- [ ] Test di `frame.js`:

```js
assert.deepEqual(frameSize({ width: 1440, height: 900 }, 'phone'), { width: 404, height: 824 });
assert.deepEqual(frameSize({ width: 1440, height: 900 }, 'console'), { width: 1050, height: 656 });
assert.deepEqual(frameSize({ width: 1120, height: 560 }, 'console'), { width: 598, height: 374 });
assert.deepEqual(frameSize({ width: 560, height: 650 }, 'phone'), { width: 360, height: 574 });
```

  (pixel interi, arrotondati) e `chooseFrame` a 1440x900, 1280x800, 1120x650, 1120x560, 1119x600, 1440x559, senza mouse.
- [ ] Commit `feat: add controls and computer frames`.

### Compito 4: suoni

**File:** crea `site/sounds.js`, `test/sounds.test.js`. Riprendi `mockup/sounds.js` senza cambiare le ricette.

**Produce:** `SOUND_NAMES` (24), `soundFor(event) -> name | null`, `endingSound({ hasTreat, hasSticker, isSuccess }) -> name | null`, `createSounds({ AudioContext, random }) -> { play(name), turn(isOn), wake() }`.

- [ ] Porta le ricette in un modulo; `wake()` parte al primo tocco.
- [ ] Scrivi `soundFor` con la tabella della sezione 11: `post` e `bar` danno `rim`; `wide`, `high`, `weak` niente; `hit` con `puddle` dà `splash`, con `banana` dà `slip`, con `animal` il verso di `who`, altrimenti `stumble`; `help` dà il verso dell'aiutante, `balloon` niente.
- [ ] Test: ogni evento del compito 2 ha il suono atteso; ogni nome restituito è in `SOUND_NAMES`; `endingSound` con tutto vero dà `fanfare`, poi `sticker`, poi `success`.
- [ ] Test dell'attenzione 4: con `AudioContext` assente, che lancia un errore o con `resume()` rifiutato, `wake()` e `play('net')` non lanciano errori.
- [ ] Commit `feat: add the approved sounds`.

### Compito 5: pagine e ciclo di gioco

**File:** crea `site/index.html`, `site/style.css`, `site/game.js`, `site/screens/{home,sports,modes,match,panel}.js`, `site/sports/index.js`, `site/font/*` (caratteri e licenze da `../fiori/site/font/`), `site/art/{logo.webp,court.webp,pitch.webp,player.js}`, `test/game.test.js`, `test/screens.test.js`. Riprendi `mockup/{index.html,style.css,home.css,home.js,modes.js,basket-modes.css,scoreboard.js,player.js}`.

**Usa:** tutto ciò che producono i compiti 1-4.

**Produce:**
- `navigate(stack, action) -> stack`, puro. Pagine: `home`, `sports`, `modes { sport }`, `match { sport, mode, stage | difficulty }`, `album { sport }`. Azioni: `{ type: 'open', page }`, `{ type: 'back' }`.
- `createGame({ root, keeper, random, isEmbedded })`; `keeper` ha la forma di `createStorage`.
- `sports/index.js`: `SPORT_PARTS[sportId] = { texts, createMatch, toField, loadPictures, drawScene }`; uno sport non ancora pronto manca dall'elenco.
- `openPanel({ picture, title, detail, actions: { label, note, run }[] })`.
- **Contratto di `createMatch({ mode, stage, difficulty, random, isCalm, hasTreat, emit })`**, uguale per tutti: `state`, `update(dt)`, `press()`, `release()`, `cancel()`, `aim(x, y)`, `steer(direction, isDown)`, `counter() -> { label, html }`, `message() -> string`, `outcome() -> null | { isStage, isLastStage, score, title, remark, nextName }` appena l'esito è deciso e niente può più cambiarlo, `result()` con lo stesso valore quando finisce l'ultima animazione. Alla prima `outcome()` la pagina, non la partita, manda `stageWon` o `end`, una volta sola; il pannello si apre con `result()`. `aim` riceve coordinate del campo, calcolate da `toField(point, view)`, con `view = { width, height, isWide }`. `drawScene(pen, view, match.state, { isCalm, hasTreat, pictures })` non cambia mai lo stato. Con `isCalm`, `random` e i passi uguali il risultato è uguale in ogni misura.

- [ ] Scrivi navigazione e ciclo: passi da `takeSteps`, poi un solo disegno. Un evento passa in quest'ordine da `applyEvent`, `keeper.schedule`, suono.
- [ ] Tasto Indietro del telefono: ogni pagina aperta aggiunge una voce con `history.pushState` allo stesso indirizzo. Se il gioco è incorporato la cronologia non si tocca.
- [ ] Pausa: pagina nascosta o `b` in partita annullano la pressione e aprono "Pausa" con "Continua" ed "Esci"; il tempo arretrato si azzera. Perdere il fuoco annulla soltanto la pressione. A pagina nascosta o chiusa, `keeper.flush()`.
- [ ] Scrivi le pagine nelle due forme della sezione 8, scelte dal riquadro (`data-shape="tall"` o `"wide"`). Home: solo logo, "Gioca", schermo intero e, senza cornice, "Torna al Lab". Sul computer "Torna al Lab" sta fuori dalla cornice e nella home non si ripete. Porta a `https://lab.maramelchiori.it/`, nella stessa scheda. Album e altoparlante nelle barre di "sport" e "modalità"; fino al compito 16 il pulsante dell'album non si mostra.
- [ ] Contatore e frasi in zone `aria-live="polite"`, aggiornate solo quando cambiano.
- [ ] Test: `navigate` (avanti, indietro fino alla home, indietro dalla home fermo); il pannello finale di livelli, sfida e ultimo livello ha i pulsanti giusti; "Riprendi" compare solo con livello salvato oltre il primo; con uno sport finto che conta i passi, la pausa ne fa zero e dopo "Continua" non recupera il tempo perso.
- [ ] Commit `feat: add pages, panels and game loop`.

### Compito 6: basket, regole, fisica e partita

**File:** crea `site/sports/basket/{rules,physics,match}.js`, `test/basket.test.js`. Riprendi `mockup/{basket-rules,shot,game,ball-return}.js`.

**Produce:** `rules.js`: `basketTexts`, `basketRules`; `physics.js`: `launch(force, hoop, start, aimX)`, `step(ball, hoop, dt) -> boolean` (vero quando entra), `perfectForce(hoopY)`; `match.js`: `createMatch`, `toField`.

**Valori:** livelli `{side, lift, pace}`: (0,0,.55) (0,1,.55) (1,0,.55) (1,0,.75) (1,1,.75) (1,1,1). Difficoltà: facile [0,0,1,1,2], medio [2,2,3,3,4], difficile [3,4,4,5,5]. Mano: `x` ±0,52, `y` da 1 a 1,9; col dito la palla sta 46 unità sopra, col mouse no. Canestro 2,5 ±0,2, laterale ±0,8. Ritorno: 0,45 secondi di uscita e 1,6 di viaggio. Frecce: 0,7 al secondo in orizzontale e 0,9 in verticale, prima proposta da provare.

- [ ] Scrivi i tre file. Il canestro accumula la fase e si avvicina al moto nuovo senza salti. L'ordine degli aiutanti si mescola con `random`, senza ripetere finché non sono usciti tutti e 7.
- [ ] `help` parte quando il ritorno comincia. Con `isCalm` l'aiutante sta fermo accanto alla palla per 1 secondo e conta. Una pressione durante il ritorno lo chiude e comincia a caricare. Niente ritorno nei "2 minuti".
- [ ] Test con `random` fisso: `launch(perfectForce(2.5), …)` entra; forza 0 sbaglia e dà un solo `miss`; 0,11 secondi di pressione non tirano, 0,13 sì; a tempo scaduto la palla in volo conta e una carica in corso si annulla; il canestro non si ferma mai mentre si carica; 14 ritorni danno due volte ogni aiutante; con `isCalm` `help` arriva.
- [ ] Test dell'attenzione 3: stesso tiro con `toField` calcolato a 404x824 e, da metà carica, a 1050x656; stesso esito e stessi eventi.
- [ ] Commit `feat: add basketball rules and match`.

### Compito 7: basket, scena e sfondi

**File:** crea `tools/pictures.mjs`, `site/art/{backdrop.js,court-wide.webp,pitch-wide.webp,pet.js,treats.js}`, `site/sports/basket/{scene,helpers}.js`, `test/backdrop.test.js`. Riprendi il disegno da `mockup/{game,ball-return,treats}.js` e `mockup/art/pet.js`.

**Produce:**
- `placeBackdrop({ picture: { width, height, groundRow }, view, ground }) -> { x, y, width, height }` e `drawBackdrop(pen, picture, view, { ground, color })`: taglia il disegno alla linea del terreno e dipinge tutto il terreno sotto.
- `drawPet(pen, kind, pose)` con i nomi inglesi del compito 2; `art/pet.js` resta racchiuso, perché le sue variabili globali si scontrano con le altre.
- `node tools/pictures.mjs <cartella delle immagini di Mara>`.

**Valori:** immagini 1493x640; terreno alla riga 530 (basket) e 508 (calcio), nella scena a 0,75 e 0,63. Scala: `max(ground * view.height / groundRow, view.width / width)`, immagine centrata.

- [ ] Scrivi `tools/pictures.mjs`: una pagina temporanea con le immagini come `data:` in elementi `<img>`, un copione sincrono sull'evento `load`, Chrome con `--headless=new --dump-dom` e profilo temporaneo, risultato letto dal testo della pagina. Provato il 28 dicembre: funziona e dà 116 e 132 KB a qualità 0,85; con un copione asincrono la pagina si chiude prima della fine.
- [ ] Scrivi la scena: `court.webp` se il riquadro è verticale, `court-wide.webp` se è orizzontale, con le righe del campo disegnate dal codice. Colore del terreno: quello della riga 600 del disegno.
- [ ] Test: a 1050x656 il basket ha `x` -168, `y` 0, larghezza 1386; a 844x390 il calcio è largo 844 e parte da `y` -41 (arrotondati). `drawBackdrop` con un disegno mancante dipinge cielo e terreno piatti e non lancia errori (attenzione 4). `drawScene` su un `pen` finto lascia `state` identico.
- [ ] Guarda nel browser: il canestro resta sotto le nuvole dipinte, che arrivano al 20% dell'altezza, in tutto il suo movimento. Se le tocca, si abbassa la scena nel riquadro, non il canestro nelle regole.
- [ ] Commit `feat: draw the basketball court in both shapes`.

### Compito 8: chiusura della parte 1

- [ ] "Chiusura di una parte". In più: pulsanti della Console nel basket (frecce e tieni A), scelta della misura ricordata, finestra 1120x560 e 560x650.
- [ ] A Mara: primo sguardo alla Console, velocità delle frecce, sfondo orizzontale con le righe del codice, home e pagine nelle due misure.
- [ ] Dopo il suo sì: SPO-2 aggiornata; si chiude quando i quattro sport funzionano in Console.

---

# Parte 2. Calcio

### Compito 9: calcio, regole, fisica e partita

**File:** crea `site/sports/football/{rules,physics,match}.js`, `test/football.test.js`; aggiungi il calcio a `sports/index.js`. Riprendi `mockup/{football-rules,football-shot,football-game}.js`.

**Produce:** `footballTexts`, `footballRules`; `launch(force, x, aimX)`, `step(ball, keeperX, dt, keeperLift) -> null | 'goal' | 'saved' | 'post' | 'bar' | 'wide' | 'high' | 'weak'`; `createMatch`, `toField`.

**Valori:** livelli `{range, trick, pace, reflex, leap}`: (0,0,.8,0,0) (.5,0,.8,0,0) (1,0,.8,.5,0) (1,0,1.25,.9,.25) (1,1,1.25,1.2,.45) (1,1,1.7,1.4,.5). Difficoltà: facile [0,1,1,2,2], medio [2,2,3,3,4], difficile [3,4,4,5,5]. Mano ±1,45, portiere ±1,75. Pausa dopo il tiro: 0,75 secondi, 0,4 nei "2 minuti". Porta a 6,8, mezza larghezza 2,5, altezza 2,9. Frecce: 1,8 al secondo, da provare.

- [ ] Scrivi i tre file. `weak` ora lo decide `physics.js`, dopo 2,2 secondi di volo senza esito.
- [ ] Test: un tiro per ognuno dei sette esiti; ogni tiro dà un solo evento tra `goal`, `saved`, `offTarget`; il portiere non è mai fermo dal livello 2 in poi; fine dei "2 minuti" come nel basket; stesso tiro nelle due misure (attenzione 3).
- [ ] Commit `feat: add football rules and match`.

### Compito 10: calcio, scena e chiusura

**File:** crea `site/sports/football/scene.js`, `site/art/{keeper-ready,keeper-save}.svg`; estendi `test/backdrop.test.js`.

- [ ] Scrivi la scena: `pitch.webp` in verticale; in orizzontale `pitch-wide.webp` tagliata al muretto e prato dipinto dal codice, a strisce orizzontali di due verdi presi dal disegno, più chiare verso il fondo. Righe del campo come oggi.
- [ ] Test: `drawScene` non cambia lo stato, con e senza disegni.
- [ ] Guarda nel browser: la porta copre il centro tra il 44% e il 71% dell'altezza e si legge bene sopra gli alberi e la scuola; a 844x390 il sole dipinto è tagliato in alto. Se a Mara non piace, la proposta è coprirlo con una nuvola disegnata dal codice.
- [ ] Commit `feat: draw the football pitch`, poi "Chiusura di una parte".

---

# Parte 3. Corsa

### Compito 11: nuovo cielo e parco pulito

**File:** crea `site/art/{sky.js,park-town.webp}`, `test/sky.test.js`; estendi `tools/pictures.mjs`. Riferimento per le forme: `mockup/art/park-sky.webp`.

**Produce:** `skyThings(time, view, isCalm) -> { sun, clouds }` con le posizioni; `drawSky(pen, view, { time, isCalm })`; `townTiles(distance, view) -> { x, isMirrored }[]`.

**Valori:** sfumatura, su un'altezza di 824: 5 `#4cbee5`, 100 `#4ac1e8`, 200 `#51c2e7`, 300 `#83d9f5`, 360 `#a1e2f3`, da 400 in giù `#b0e9fa`. `park-town.webp` (757x824) ha già il cielo trasparente: basta cancellare un uccello (x 170-210, y 362-400), l'altro (x 474-506, y 310-325) e il fumo (x 506-578, y 311-357) senza toccare tetti e camini.

- [ ] Pulisci il parco e guarda il risultato ingrandito: niente residui, camini e grattacieli interi.
- [ ] Scrivi il cielo: sole fermo; nuvole a 4-8 unità al secondo. Niente aereo (tolto da Mara il 29 dicembre 2026), aquilone né uccelli.
- [ ] Test: il sole ha la stessa posizione in ogni momento; le nuvole rientrano da fuori dallo schermo; con `isCalm` niente si muove; `townTiles` copre tutta la larghezza a 404x824, 1050x656 e 844x390 e alterna dritto e specchio.
- [ ] Commit `feat: add the still sky`. **Mostra a Mara il cielo da solo, con il parco che scorre, e aspetta il suo sì** prima del compito 13. Il compito 12 può andare avanti.

### Compito 12: corsa, regole, fisica e partita

**File:** crea `site/sports/hurdles/{rules,physics,match}.js`, `test/hurdles.test.js`. Riprendi `mockup/{hurdles-rules,hurdles-run}.js` e la parte di gioco di `hurdles-game.js`.

**Produce:** `hurdlesTexts`, `hurdlesRules`; `create(sections, { isEndless, isEven, rival }, random)`, `press(race)`, `release(race)`, `step(race, dt) -> event[]`, `slipOf(race)`, `isFirst(race)`; `createMatch`, `toField`.

**Valori:** livelli, velocità 210/225/240/260/290/320 e ostacoli 6/8/10/12/14/16. Gara: 15 ostacoli, velocità 220/265/320, tartaruga 40,5 s, gatto 31,5, coniglio 25. Difficoltà nei "2 minuti": facile [0,1,2,3], medio [2,3,4], difficile [4,5]. Scatto: al massimo 0,035, finestra 0,2 s. Inciampo: 25% della velocità per 0,9 s. Scivolone: 0,65 + 0,4 + 0,45 s, spinta 0,8, 0,6 s liberi dopo.

- [ ] Scrivi i tre file, senza la variante del livello 1 di `hurdles-rules.js` riga 48. Nomi degli animali in inglese.
- [ ] Eventi: `clear` per ogni ostacolo superato senza toccarlo; `meet` per ogni animale che attraversa, saltato o urtato, e per l'avversario a gara finita. Allo scadere dei "2 minuti" ci si ferma subito e la bambina torna a terra.
- [ ] Test: il salto breve supera cono e ostacolo e non le gomme, quello lungo sì; uno scivolone costa sempre tempo rispetto a chi non scivola; gli scatti si sommano e un inciampo li azzera; l'avversario resta tra -58 e +215 unità dalla bambina per tutta la gara, con i tre animali, senza urti e con un urto a ogni ostacolo (sono i limiti `mostDelay` e `mostLead` del mockup; in 7200 gare simulate è andato da -57 a +200); vince il tempo più basso; una gara interrotta non dà `meet` per l'avversario; dopo la banana ci sono 0,6 secondi in più.
- [ ] Commit `feat: add hurdles rules and match`.

### Compito 13: corsa, scena e chiusura

**File:** crea `site/sports/hurdles/{scene,surprises}.js` e le cinque immagini `site/art/runner-*.webp`. Riprendi `mockup/{hurdles-game,hurdles-surprises}.js`.

**Valori:** mondo alto 634, ancorato in basso, con scala `min(larghezza / 390, altezza / 610)`: se ne vedono sempre almeno 390 unità in larghezza, e scalando solo sull'altezza in Telefono l'avversario uscirebbe dallo schermo. Bambina a `x` 96; muro 440, pista 470, piedi 545, fondo 582; il parco scorre a 0,35.

- [ ] Scrivi la scena sul cielo del compito 11. Pappagallo: `drawFlyer` da 62 a **31**.
- [ ] Test: `drawScene` non cambia lo stato; in tutte le misure l'avversario è tutto dentro lo schermo ai due estremi, -58 e +215.
- [ ] Commit `feat: draw the hurdles run`, poi "Chiusura di una parte". A Mara, in più: in Console gli ostacoli si vedono arrivare prima; è troppo facile? Se sì si limita quanto si vede in avanti, senza toccare le velocità.

---

# Parte 4. Frisbee

### Compito 14: frisbee, regole, fisica e partita

**File:** crea `site/sports/frisbee/{rules,physics,match}.js`, `test/frisbee.test.js`. Riprendi `mockup/{frisbee-rules,frisbee-throw}.js` e la parte di gioco di `frisbee-game.js`.

**Produce:** `frisbeeTexts`, `frisbeeRules`; `prepareCourse({ x, course, random })`, `launch({ force, x, height, dogX, course, prepared, random })`, `step(flight, isHeld, dt) -> kind[]`, `land(flight)`, `metres(flight)`; `createMatch`, `toField`.

**Valori:** stelle 20/30/40/50/60/70. Difficoltà: ritmo 1/1,2/1,4, distanza 1,25/1,05/0,9, consumo 1/1,25/1,5. 100 unità sono 1 metro. Lancio 0,8 s; altezza massima 425, presa 88. Posa degli oggetti: 2500 unità avanti invece di 900 (il numero compare due volte in `plant`).

- [ ] Scrivi i tre file. La distanza tra due gruppi nel mockup dipende dalla velocità al momento della posa. Posando più avanti si usa la velocità che il disco avrà a 900 unità dal gruppo:

```js
const travelled = Math.max(0, x - 900 - flight.startX);
const time = (Math.sqrt(flight.cruise ** 2 + 4.8 * travelled) - flight.cruise) / 2.4;
const speed = flight.cruise + Math.min(120, time * 2.4);
```

- [ ] Il primo gruppo sta a 620 unità dal disco, quindi in orizzontale è già dentro lo schermo: `prepareCourse` lo prepara durante l'attesa, con la velocità di un lancio a mezza forza, e il lancio usa quel percorso. Le distanze cambiano al massimo dell'8% rispetto a un lancio debole o forte. [Scelta di Claude, da far provare a Mara]
- [ ] Allo scadere dei "2 minuti" il disco in volo scende, il cane lo prende e il volo conta. Il limite di velocità del cane resta `max(560, velocità + 140)`.
- [ ] Test con 200 semi: senza gabbiano, i secondi medi tra un gruppo e l'altro restano entro il 10% di quelli del mockup, per ogni livello e difficoltà; nessun oggetto nasce a meno di 2000 unità dal disco dopo il lancio; il cane prende sempre il disco; ogni volo dà un solo `catch`; i metri di più voli si sommano; un urto con lo stesso albero conta una volta; il gabbiano dà `gull` e non danneggia; "Lancio lungo" finisce dopo un volo.
- [ ] Commit `feat: add frisbee rules and match`.

### Compito 15: frisbee, scena e chiusura

**File:** crea `site/sports/frisbee/scene.js`; estendi `test/frisbee.test.js`. Riprendi il disegno da `mockup/{frisbee-game,frisbee-rules}.js`.

**Produce:** `layoutFrisbee(view) -> { disc, dog, gauge, safeTop }`, puro: posizione del disco (96, oppure 250 se il mondo è più largo di 700), del cane (285), della "Spinta" e altezza libera sotto i pulsanti.

- [ ] Sfondo chiesto da Mara il 29 dicembre 2026: sotto il prato, dietro l'altro angolo del parco al posto di `park-town.webp`. L'immagine è quella del basket, `basket-largo.jpg` (confermato da Mara); quella del calcio resta alla corsa. Il cielo dell'immagine si toglie, con aquilone, uccelli, dirigibile e fumo: scorrono solo case e prato, il cielo resta quello di `sky.js`. Mara lo vede prima della scena.
- [ ] Scrivi la scena sul cielo del compito 11, con `drawFlyingGull` approvato e ali ferme con `isCalm`.
- [ ] Test: alla massima altezza (425) il rettangolo del gabbiano con le ali alzate non tocca "‹ Modi", contatore e "Spinta" a 404x824, 392x800, 1050x656, 844x390, 598x374 e 360x574. Se li tocca si sposta la disposizione, non il volo.
- [ ] Guarda nel browser: a 844x390 nessun oggetto compare dal nulla dentro lo schermo, neanche al lancio.
- [ ] Commit `feat: draw the frisbee park`, poi "Chiusura di una parte"; SPO-3 si chiude col sì di Mara sul gabbiano nel gioco, SPO-2 col sì sui quattro sport in Console.

---

# Parte 5. Album e premi

### Compito 16: album e premi

**File:** crea `site/screens/album.js`, `site/art/stickers.js`, `test/album.test.js`; completa `site/art/treats.js`. Riprendi `mockup/{album,stickers,treats}.js` e `album.css`.

**Produce:** `describeAlbum(state, sportId) -> { title, count, slots: { id, title, text, isWon }[], treat: null | { isOn } }`.

- [ ] Scrivi l'album: una pagina per sport con linguette; 2 figurine per riga in verticale e 3 in orizzontale. Mostra il pulsante dell'album nelle barre; dalla modalità si apre sulla pagina di quello sport.
- [ ] Frasi non vinte: "42 di 100"; `fireBall` e `ballAvalanche` "record 7" da `bestMatch`, `ballCaterpillar` "record 3" da `bestStreak`; chilometri in metri sotto 1000, poi in km con la virgola. Vinta: "Vinta!".
- [ ] Pagina completa: pulsante che accende e spegne il premio, salvato. Collega `hasTreat` ai quattro sport; nella corsa cambiano anche le frasi degli urti, mai gli ostacoli.
- [ ] Test: i tre tipi di frase; "6 di 6"; il pulsante del premio solo con 6 figurine; premio spento e riacceso dopo `repairSave`; la stessa partita con e senza premio, a `random` uguale, dà gli stessi eventi.
- [ ] Commit `feat: add the sticker album and treats`.

### Compito 17: annunci e chiusura

**File:** crea `site/screens/announce.js`, `test/announce.test.js`; modifica `site/screens/{panel,modes}.js`, `site/game.js`.

**Produce:** `createAnnouncements() -> { add(stickerIds), update(dt), current(), takeEarned() }`.

- [ ] Striscia sotto il contatore per 2,5 secondi: disegno piccolo, "Figurina vinta!" e titolo. Non riceve tocchi (`pointer-events: none`), non copre la palla né la bambina. Due figurine insieme si mostrano una dopo l'altra.
- [ ] Pannello finale con le figurine della partita e, se la pagina è completa, il premio. Chi esce prima trova lo stesso pannello nella scelta della modalità, una volta sola. In entrambi si sente solo `endingSound`.
- [ ] Test: due figurine nello stesso istante durano 2,5 secondi ciascuna; `takeEarned` svuota la lista; una figurina vinta all'ultimo tiro sta nel pannello finale; in pausa la striscia non scorre.
- [ ] Commit `feat: announce stickers and treats`, poi "Chiusura di una parte". Mara riceve quattro salvataggi di prova, uno per sport, a un passo dalla pagina completa: stanno fuori da `site/`, in `tools/saves/`, con le istruzioni per caricarli.

---

# Parte 6. Installazione e resto

### Compito 18: installazione, senza rete, schermo intero

**File:** crea `site/{device.js,sw.js,manifest.webmanifest}`, `site/icons/{icon-192,icon-512,icon-maskable-512}.png`, `test/device.test.js`, `test/offline.test.js`; estendi `tools/pictures.mjs`. Modello: `../rosmarino/site/{device,sw}.js` e `test/offline.test.js`.

**Produce:** `offersFullScreen({ enabled, embedded, installed, full })`, `saveForOffline({ embedded, protocol, serviceWorker })`, `isEmbedded(hash)`.

- [ ] Prepara le icone dal logo e **mostrale a Mara prima di usarle**.
- [ ] Scrivi i file: copia `top-sports-1`; si cancellano solo le copie col prefisso `top-sports-`.
- [ ] Test, come in Rosmarino: elenco dei file uguale al contenuto di `site/`; numero della copia alzato se `site/` cambia; copie degli altri giochi intatte; installazione interrotta che lascia la versione di prima; manifest con percorsi relativi e file esistenti; schermo intero nascosto nei quattro casi della sezione 13.
- [ ] Browser: gioco aperto, rete spenta, pagina ricaricata, una partita per sport.
- [ ] Commit `feat: make the game installable and playable offline`.

### Compito 19: scheda del Lab

**File:** crea `publish.json`, `assets/logo-card.webp`; aggiorna `README.md` ed estendi `test/offline.test.js`.

- [ ] `publish.json`: `output` "site"; scheda "Top-Sports", `assets/logo-card.webp`, colore `#4fbfe6`, `inDevelopment: true`.
- [ ] Test: il file della scheda esiste e pesa al massimo 512 KB.
- [ ] **Mostra a Mara scheda e colore.** Non è verificato se `contabo-publisher` pubblichi da solo quando trova `publish.json`: controllalo leggendo soltanto, e fai il push di questo file solo dopo il sì di Mara.
- [ ] Commit `feat: add the Lab card`.

### Compito 20: modalità incorporata

**File:** crea `site/embed.js`, `integrazione/{PROTOCOLLO.md,prova.html}`, `test/embed.test.js`. Modello: `../fiori/site/embed.js` e `../fiori/integrazione/PROTOCOLLO.md`.

**Produce:** `createEmbed({ host, origin, setTimer, onOpen, onKey, onPause }) -> { keeper, receive(message), close() }`; `keeper` ha la forma di `createStorage` e manda `top-sports:state` invece di scrivere.

- [ ] Scrivi i messaggi della sezione 12, tutti con `type` e `version: 1`. `key` arriva come `{ key, down }` e passa da `controls.button(name, isDown, 'city')`; `pause` come `{ on }`.
- [ ] Incorporato: niente `localStorage`, copia senza rete, schermo intero, cornice, altoparlante; "Torna in città" al posto di "Torna al Lab"; suono e movimento li decide la città.
- [ ] Test: `ready` ogni 500 millisecondi fino a `open`; `state` al massimo ogni 400; origine o mittente sbagliati ignorati; versione sbagliata dà `error` `version`; stato rovinato corretto; `close` manda lo stato finale; `localStorage` che lancia un errore a ogni accesso non viene mai toccato.
- [ ] Controllo di sicurezza con `/security-review`, senza chiedere: riceve messaggi da un'altra pagina.
- [ ] Commit `feat: add the embedded mode`. Non collega niente a Top Pop Ville.

### Compito 21: chiusura del gioco

- [ ] Riduci movimento, nel browser: i quattro sport si giocano e nessuna figurina diventa impossibile. Tutto il gioco solo da tastiera.
- [ ] Rilettura del documento, sezione per sezione, contro il gioco; ciò che manca si costruisce o si dice a Mara.
- [ ] "Chiusura di una parte" sull'intero gioco.
- [ ] **Prova di Mara su un telefono vero**, che Claude non può fare: dito, suono, telefono girato, schermo intero, installazione, senza rete.
- [ ] Domande a Mara, una alla volta: repo pubblico, pubblicazione, aggiornamento del server, togliere "in sviluppo". `mockup/` resta fino all'uscita.
