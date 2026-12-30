# Top-Sports: documento di design del gioco definitivo

28 dicembre 2026. Compito SPO-1. Stato: **approvato da Mara il 28 dicembre 2026**.

Aggiornato il 30 dicembre 2026 (compito 21, chiusura del gioco): corretti i punti superati dalle decisioni prese durante la costruzione.

Come leggerlo:

- **[Mara]**: deciso o approvato da Mara.
- **[Scelta di Claude]**: scelta mia, da correggere se non va.

Le decisioni nascono in `docs/consegna.md`. I numeri esatti (velocità, distanze, tempi, livelli) stanno nei file di `mockup/` citati qui: si riprendono da lì, non si riscrivono a memoria. Se questo documento e un numero del mockup non coincidono, vale il mockup, tranne dove qui è scritto che cambia.

## 1. Intento

Un gioco del Lab di Mara, da solo: un campetto di quartiere con quattro sport, cioè basket, calcio in porta, corsa a ostacoli e frisbee con un cane buffo. È per bambini dai 7 anni che sanno leggere. Si apre, si gioca un minuto o mezz'ora, si ride anche quando si sbaglia. [Mara]

Il mockup ha già risposto alla domanda "com'è bello giocarci?". Il gioco definitivo deve conservare quella sensazione e aggiungere ciò che manca: salvataggio, figurine e premi vinti davvero, suoni, due misure sul computer, installazione e uso senza rete.

### Obiettivi

1. I quattro sport si comportano come nel mockup approvato: stessi tiri, livelli, difficoltà e frasi.
2. Tutto ciò che il bambino fa conta per l'album, anche gli errori buffi.
3. Ogni pagina e ogni sport funzionano in Telefono, in Console e su un telefono vero.
4. Si installa e si gioca senza rete.
5. Le regole hanno test automatici.

### Fuori dal progetto

- Ingresso dentro Top Pop Ville: **non approvato**. Anche la porta (sezione 12) è rimandata finché Mara non decide.
- Musica, account, classifiche in rete, più giocatori, altre lingue.
- Nuovi sport, modalità, figurine o premi.

### Da evitare: il gioco è sbagliato se

- si può perdere, si aspetta davvero, compaiono monete, pubblicità o dati inviati;
- un'informazione passa solo dal colore o solo dal suono;
- torna una delle idee rifiutate nella sezione 7 della consegna;
- compaiono marchi, squadre, campionati veri o personaggi non originali;
- sulla home compare qualcosa in più di logo, "Gioca", "Torna al Lab" e schermo intero.

## 2. Vincoli

- Testi in italiano; codice, file e identificatori in inglese. Si scrive "livello", mai "tappa".
- Sito statico in `site/`, senza passaggio di costruzione e senza dipendenze in produzione. Percorsi relativi, tranne l'identità del gioco installato (sezione 13).
- `../top-pop`, `../fiori`, `../top-pet` e `../rosmarino` si leggono e non si modificano.
- Porte da non usare né fermare: 4173, 4178, 5196, 5197, 5199. Il mockup usa la 5210. Il gioco definitivo usa la **5211**. [Scelta di Claude]
- Rendere pubblico il repo, pubblicare e aggiornare il server: solo dopo il sì di Mara.
- `mockup/` resta nel repo come riferimento fino all'uscita, non viene pubblicato e non viene importato da `site/`.

## 3. Strade considerate

| Strada | Pro | Contro |
|---|---|---|
| **Una pagina sola a pezzi separati (scelta da Mara)** | schermo intero che non si chiude, cornice, suoni, salvataggio e album scritti una volta | serve un confine chiaro tra gli sport |
| Una pagina HTML per sport, come nel mockup | si riusa più codice com'è | il browser esce dallo schermo intero a ogni pagina, la cornice si ricarica, le parti comuni vanno collegate ovunque |
| Pagine del mockup dentro iframe | è la più veloce | tasti, suoni e figurine devono attraversare le pagine; resta il codice usa e getta |

## 4. Com'è fatto

Moduli ES, stessa struttura di `../rosmarino`.

```
site/
  index.html  style.css  manifest.webmanifest  sw.js
  game.js        avvio, passaggio da una pagina all'altra, ciclo di gioco
  data.js        sport, figurine, premi, testi comuni
  rules.js       regole comuni delle modalità (da mockup/match.js)
  progress.js    eventi -> totali -> figurine -> premi
  save.js        correzione e preparazione del salvataggio
  storage.js     lettura e scrittura in localStorage
  controls.js    dito, mouse, tastiera e console -> gli stessi comandi
  sounds.js      i 24 suoni
  frame.js       Telefono, Console, nessuna cornice
  device.js      schermo intero, installazione, copia senza rete
  embed.js       modalità incorporata: rimandata, il file non esiste ancora
  screens/       home.js  sports.js  modes.js  match.js  album.js
                 panel.js  announce.js  dom.js
  sports/        index.js  shooting.js  scene.js  park.js  parti comuni a più sport
    basket/      match.js  rules.js  physics.js  scene.js  helpers.js
    football/    match.js  rules.js  physics.js  scene.js
    hurdles/     match.js  rules.js  physics.js  scene.js  surprises.js
                 obstacles.js  runner.js
    frisbee/     match.js  rules.js  physics.js  scene.js
                 disc.js  dog.js  gull.js  things.js
  art/           pet.js  player.js  stickers.js  sticker-parts.js  treats.js
                 sky.js  meadow.js  backdrop.js  immagini
  font/  icons/
test/
```

`rules.js`, `progress.js`, `save.js` e, dentro ogni sport, `rules.js` e `physics.js` sono **puri**: niente pagina, orologio, `localStorage` o `Math.random` diretto. Il caso arriva come funzione `random`. Solo `storage.js` e `frame.js` toccano `localStorage`: il primo per il salvataggio, il secondo per la misura scelta. Una regola ESLint lo controlla, come in `../rosmarino`.

### Il contratto di uno sport

Ogni sport offre alla pagina di gioco lo stesso oggetto. La pagina non sa quale sport sta mostrando.

| Parte | Significato |
|---|---|
| `createMatch({ mode, stage, difficulty, random, isCalm, hasTreat, emit })` | prepara una partita |
| `update(dt)` | avanza di un passo fisso di 1/240 di secondo, come nel mockup |
| `drawScene(pen, view, state, options)` | disegna lo stato della partita; non lo cambia mai |
| `press()`, `release()`, `cancel()` | premuto, rilasciato, annullato |
| `aim(x, y)`, `steer(direction, isDown)` | posizione del dito; frecce |
| `counter()`, `message()` | contatore in alto, frase in basso |
| `outcome()` | esito, appena è deciso e niente può più cambiarlo: la pagina lo salva subito, una volta sola |
| `result()` | lo stesso esito, quando finisce l'ultima animazione: si apre il pannello finale |

`emit(evento)` è l'unico modo in cui uno sport comunica ciò che è successo. Suoni e figurine ascoltano gli eventi: uno sport non suona, non salva e non conosce l'album.

### Pausa

- Se la pagina viene nascosta, la finestra perde il fuoco o arriva una pausa dalla città, il tasto premuto viene annullato (il mockup lo fa già con `blur`). [Mara, per il mockup]
- Se la pagina viene nascosta durante una partita, si apre un pannello "Pausa" con "Continua" ed "Esci". Il tempo resta fermo. [Scelta di Claude]

## 5. Pagine

Percorso: Home, "Gioca", scelta dello sport, scelta della modalità, eventuale difficoltà, partita, pannello finale. Aspetto e testi approvati nel mockup. [Mara]

| Pagina | Riferimento | Contenuto |
|---|---|---|
| Home | `index.html`, `home.*` | sfondo del basket, logo, "Gioca", schermo intero a destra e, sul telefono, "Torna al Lab" a sinistra (sul computer sta fuori dalla cornice). Nient'altro |
| Scelta dello sport | `home.js` (`#parco`) | sfondo del calcio, quattro cartoncini, "Scegli lo sport!", pulsante casa |
| Scelta della modalità | `modes.js`, `*-modes.html` | tre cartoncini col personaggio, "‹ Sport" |
| Partita | `scoreboard.js`, file di gioco | contatore in alto, scena, in basso "‹ Modi" con accanto la frase |
| Pannelli | `scoreboard.js` | difficoltà, "Riprendi" o "Ricomincia", pannello finale |
| Album | `album.*` | una pagina per sport, 6 figurine, "n di 6", linguette |

- **Album e altoparlante** stanno nella barra in alto della scelta dello sport e della scelta della modalità. Dalla scelta della modalità l'album si apre sulla pagina di quello sport. [Mara]
- Pannello finale: "Ancora" (oppure "Avanti" o "Ricomincia" nei livelli), "Cambia difficoltà" dove esiste, "Cambia modo", come in `scoreboard.js`. I pulsanti compaiono solo dopo 0,6 secondi senza pressioni: ogni nuova pressione fa ripartire l'attesa e una pressione tenuta la ferma. Durante l'attesa Esc e il tasto B della Console non fanno nulla, e una pressione iniziata prima che i pulsanti si vedano non ne preme nessuno. Così chi sta ancora toccando per giocare non salta il risultato. [Scelta di Claude]
- L'indirizzo della pagina non cambia durante il gioco. Il tasto Indietro del telefono torna alla pagina precedente del gioco, non esce subito. [Scelta di Claude]
- I pulsanti di prova del mockup ("Tutte vinte", "Album a metà", `?treat`) non esistono nel gioco definitivo.

## 6. I quattro sport

### Regole comuni

- "A livelli": sei livelli, tentativi senza limite. Finito un livello si salva il successivo; dopo il sesto si riparte dal primo. Con un livello salvato oltre il primo, all'ingresso si sceglie "Riprendi" o "Ricomincia".
- Le altre modalità chiedono Facile, Medio o Difficile e tengono un record per ogni difficoltà. La difficoltà cresce ancora durante la partita.
- "2 minuti": il tempo parte al primo tocco e l'azione in corso finisce [Mara]. In dettaglio, come nel mockup [Scelta di Claude]:
  - basket e calcio: la palla già in volo finisce e conta; un tiro ancora in carica si annulla;
  - corsa: ci si ferma subito e la bambina torna a terra;
  - frisbee: il disco in volo scende, il cane lo prende e il volo conta.
- Una pressione più corta di 0,12 secondi non è un tiro né un lancio.
- **Le regole non dipendono dalla misura dello schermo.** Il campo è lo stesso in Telefono e in Console: in Console si vede più paesaggio intorno. Per questo livelli e record sono comuni alle due misure. [Scelta di Claude]
  - In corsa e frisbee, in Console gli ostacoli si vedono arrivare prima. Resta così: stesse regole nelle due misure e nessun limite a quanto si vede in avanti. La Console serve a mostrare il gioco ai clienti, il telefono viene prima di tutto perché il gioco andrà su Google Play. Niente iPhone e niente App Store; il pacchetto per Google Play si prepara solo quando lo dice Mara. [Mara, 29 dicembre 2026]

### Basket

File: `basket-rules.js`, `shot.js`, `game.js`, `ball-return.js`, `player.js`.

- Tenere premuto carica, rilasciare tira. La palla parte dal dito, nella parte bassa del campo. Forza ad anello intorno alla palla, senza zona verde.
- Il canestro in movimento non si ferma mai e resta sotto le nuvole.
- Modalità: "A livelli" (5 canestri), "10 palloni", "2 minuti".
- Dopo un errore un aiutante riporta la palla, tranne nei "2 minuti". Una pressione durante il ritorno lo chiude e comincia subito il tiro.
- Gli aiutanti sono 7: cane, gatto, coniglio, criceto, tartaruga, pappagallo e un palloncino. Escono a turno, senza ripetersi finché non sono usciti tutti.
- **Con "riduci movimento"**: nel mockup il ritorno non c'è, quindi due figurine sarebbero impossibili. Nel gioco definitivo l'aiutante appare fermo accanto alla palla già tornata, per circa un secondo. Conta come gli altri ritorni e una pressione lo chiude. [Scelta di Claude]

### Calcio

File: `football-rules.js`, `football-shot.js`, `football-game.js`.

- Si sposta la palla a destra o a sinistra, si tiene premuto, si rilascia, il tiro va dritto.
- Il portiere non si ferma mai; ai livelli alti scivola verso la palla e salta.
- Modalità: "A livelli" (5 gol), "10 tiri", "2 minuti".
- Esiti: gol, parato, palo, traversa, fuori e alto vengono da `football-shot.js`. "Troppo piano" lo decide `football-game.js`, quando dopo 2,2 secondi di volo non c'è ancora un esito. Nel gioco definitivo li decide tutti `physics.js`, così si provano con i test.

### Corsa a ostacoli

File: `hurdles-rules.js`, `hurdles-run.js`, `hurdles-game.js`, `hurdles-surprises.js`.

- Toccare fa saltare, tenere premuto allunga il salto. Un urto fa perdere solo un momento.
- Modalità: "A livelli" (si passa al traguardo), "Gara" (15 ostacoli, vince il tempo più basso), "2 minuti" (ostacoli saltati).
- Nella Gara il salto all'ultimo momento dà uno scatto; gli scatti si sommano e un inciampo li fa perdere. L'avversario resta sempre visibile, anche in Console.
- La buccia di banana usa lo "scivolone buffo" approvato, con 0,6 secondi liberi in più dopo.

### Frisbee

File: `frisbee-rules.js`, `frisbee-throw.js`, `frisbee-game.js`.

- Tenere premuto e rilasciare lancia; in volo tenere premuto fa salire, rilasciare fa planare. 100 pixel sono 1 metro.
- Modalità: "A livelli" (20, 30, 40, 50, 60, 70 stelle), "Lancio lungo" (un volo, metri), "2 minuti" (stelle su più lanci).
- Il cane è il disegno originale di Top-Pet, non di profilo, e prende sempre il disco.
- **Oggetti che spuntano dal nulla.** Il mockup piazza stelle, alberi e aquiloni fino a 900 unità davanti al disco. In Console se ne vedono circa 832, ma su un telefono girato in orizzontale (844x390) circa 1330: gli oggetti comparirebbero già dentro lo schermo. Nel gioco definitivo si piazzano fino a 2500 unità, uguale in ogni misura. Non si limita la vista, perché bisognerebbe ingrandire la scena e il disco uscirebbe in alto. La distanza tra un oggetto e l'altro resta quella approvata: un test lo controlla. [Scelta di Claude, misure calcolate dal codice]

### Correzioni chieste da Mara "per dopo"

1. **Cielo di corsa e frisbee.**
   - Nel mockup `park-sky.webp` sta fermo. Quello che scorre è `park-town.webp`, disegnato una volta dritto e una volta allo specchio perché i bordi combacino. Dentro ha due uccelli e il fumo di un camino: scorrono con le case e una volta sì e una no sono al contrario. È questo il cielo che "si muove in modo strano".
   - L'aereo al contrario: la causa certa non è stata trovata. È dipinto in `park-sky.webp` con il muso a sinistra, mentre la bambina corre verso destra: è la spiegazione più probabile.
   - Nel gioco definitivo il cielo è uno sfondo fermo e pulito, disegnato dal codice con gli stessi colori. Nuvole e sole si ridisegnano a parte in `art/sky.js`, non ritagliati. Il sole sta fermo; le nuvole passano piano. Con "riduci movimento" stanno ferme. L'aereo non c'è più: tolto da Mara il 29 dicembre 2026.
   - Aquilone e uccelli non restano nel cielo: nel frisbee aquiloni e gabbiano sono cose da evitare o da toccare, e sullo sfondo confonderebbero. [Scelta di Claude]
   - Corsa: `park-town.webp` si usa in una copia senza uccelli e senza fumo, nelle stesse proporzioni (757x824), e continua a scorrere alternando dritto e specchio.
   - Frisbee: dietro c'è l'altro angolo del parco, `park-corner.webp`, ricavato dallo sfondo orizzontale del basket, e sotto un prato invece della pista. Scorre sempre dritto, mai allo specchio; in Console a volte le stesse case si vedono due volte e va bene così. [Mara, 29 dicembre 2026]
   - Mara ha approvato il cielo e il parco della corsa e lo sfondo del frisbee il 29 dicembre 2026.
2. **Pappagallo della corsa** grande la metà: `drawFlyer` in `hurdles-surprises.js`, da 62 a 31.
3. **Gabbiano**: si riprende `drawFlyingGull` approvato. Difetto da evitare: a 1280x800, alla massima altezza, l'ala toccava "Modi" per 0,11 secondi. Nel gioco definitivo l'ala non passa mai sotto pulsanti, contatore o "Spinta", in nessuna misura; si corregge la posizione degli elementi, non il volo. [Scelta di Claude]

## 7. Comandi

Dito, mouse, tastiera e pulsanti della console diventano gli stessi comandi in `controls.js`. La console manda **premuto e rilasciato** separati, come `../top-pet/site/cornice.js`: senza il rilascio non si può caricare il tiro.

| Dove | Frecce | A | B |
|---|---|---|---|
| Pagine e pannelli | spostano la scelta | conferma | torna indietro |
| Basket | spostano la palla: destra, sinistra, su, giù | tieni e rilascia per tirare | pausa |
| Calcio | spostano la palla: destra, sinistra | tieni e rilascia per tirare | pausa |
| Corsa | niente | salta; tenuto, salto lungo | pausa |
| Frisbee | niente | tieni e rilascia per lanciare, poi tieni per salire | pausa |

I comandi della tabella sono approvati [Mara]. Due dettagli sono [Scelta di Claude]:

- in partita B apre la pausa invece di uscire subito: un tasto premuto per sbaglio non deve buttare via una partita da 2 minuti;
- sulla tastiera le frecce sono frecce, la barra spaziatrice è A, Esc è B. Vale in ogni misura, come la barra spaziatrice del mockup.

Le frecce spostano la palla in modo continuo finché restano premute, negli stessi limiti del dito. La velocità la decide la prova di Mara. La scelta attiva nei menu ha un bordo ben visibile. Se la finestra perde il fuoco, tutti i tasti premuti vengono rilasciati.

## 8. Due misure sul computer e telefono vero

Modello: `../fiori/site/frame.js`. Numeri confermati da Mara.

| | Telefono | Console |
|---|---|---|
| Forma | verticale | orizzontale |
| Altezza | `min(100vh - 76px, 860px)` | `min(100vh - 186px, (100vw - 390px) / 1.6)` |
| Larghezza | 0,49 volte l'altezza, mai sotto 360 pixel | 1,6 volte l'altezza |
| Su 1440x900 | circa 404x824 | circa 1050x656 |

- Cornice solo con mouse (`(hover: hover) and (pointer: fine)`) e finestra alta almeno 560 pixel.
- I pulsanti "Telefono" e "Console", in alto a destra, si vedono da 1120x650. Si parte da Telefono e la scelta si ricorda.
- Telefono chiede una finestra di almeno 560x650. Tra 560 e 650 pixel di altezza c'è solo Console, se la finestra è larga almeno 1120; altrimenti niente cornice. Sono le soglie di `../fiori/site/frame.js`.
- Su un telefono vero niente cornice: il gioco riempie lo schermo.
- La disposizione segue le misure del **riquadro del gioco**, non della finestra. Niente `transform: scale`.
- Cambiare misura durante una partita non la interrompe e non la ricomincia.

### L'aspetto Console è nuovo

**Mara non ha mai visto il gioco in Console**: sul computer il mockup è largo al massimo 520 pixel. Nelle finestre orizzontali alte fino a 560 pixel ha però già una disposizione larga per la scelta della modalità (`basket-modes.css`) e per l'album, fino a 860 pixel (`album.css`): si parte da quelle. Le formule sono decise, l'aspetto no. Quello che segue è il punto di partenza [Scelta di Claude]; diventa definitivo solo quando Mara lo ha provato, sport per sport.

```
Scelta dello sport                    Partita
+--------------------------------+    +--------------------------------+
| casa               album  audio|    |          [ contatore ]         |
|        Scegli lo sport!        |    |                                |
| +-----+ +-----+ +-----+ +-----+|    |     scena a tutta larghezza    |
| |     | |     | |     | |     ||    |                                |
| +-----+ +-----+ +-----+ +-----+|    |                                |
+--------------------------------+    | ‹ Modi   frase                 |
                                      +--------------------------------+

Modalità: tre cartoncini affiancati   Album: 3 figurine per riga, 2 righe
Pannelli: figura a sinistra, testo e pulsanti a destra
```

- La scena si scala sull'altezza, come già fa il codice del mockup, e lo spazio in più a destra e a sinistra mostra altro sfondo.
- `court.webp` (782x1264) e `pitch.webp` (757x1300) sono verticali. In una Console di 1050x656 `court.webp` diventa alta circa 1697 pixel: ne restano fuori circa 844 in alto e 261 in basso, e il campo dipinto risulta circa il doppio rispetto a canestro e palla. Resta allineata solo la linea di fondo. Nel calcio il disegno si adatta allo stesso modo. Sono calcoli fatti sul codice, non ancora visti in un browser.
- Per questo basket e calcio in Console usano due sfondi orizzontali nuovi, preparati e consegnati da Mara: `basket-largo.jpg` e `calcio-largo.jpg`, 1493x640. In Telefono restano quelli di oggi. [Mara]
  - Il campo arancione comincia alla riga 530, cioè all'83% dell'altezza; il prato alla riga 508, cioè al 79%. Misure prese sui pixel. Nel gioco il terreno comincia più in alto: al 75% della scena nel basket e al 63% nel calcio.
  - Quindi il codice appoggia il bordo del disegno a quell'altezza, taglia lì il disegno e dipinge tutto il terreno sotto. Le strisce in prospettiva del prato dipinto non si usano. [Scelta di Claude]
  - Con H altezza della scena, il disegno è largo circa 2,11 H nel basket e 1,85 H nel calcio: copre la Console (1,6 H). Su un telefono girato (844x390) si ingrandisce fino a riempire la larghezza: il basket perde in alto circa il 2% della scena, il calcio circa il 10%, e il sole del calcio resta tagliato. Provato solo con il disegno e un colore piatto, senza canestro né porta.
  - Le nuvole del basket arrivano al 20% circa dell'altezza, dove comincia il tabellone: si controlla nella prima parte che il canestro resti sotto.
  - Nessuna riga dipinta: in Console le righe del basket le disegna il codice, con la stessa forma e gli stessi colori di oggi, come fa già il calcio. Un disegno generato non le metterebbe mai nel punto giusto sotto il canestro. [Scelta di Claude]
- Un telefono vero girato in orizzontale usa la stessa disposizione larga. Il minimo giocabile è 598x360: la Console più piccola possibile, in una finestra di 1120x560, misura 598x374. [Scelta di Claude]
- In verticale il minimo è 360x560: il Telefono più piccolo possibile, in una finestra alta 650, misura 360x574. [Scelta di Claude]

## 9. Ricompense

### Figurine

Traguardi approvati da Mara: 24 figurine, sui **totali di tutte le partite e di tutte le modalità**, comprese le partite interrotte. Titoli e frasi da `mockup/album.js`, disegni da `mockup/stickers.js`. Due frasi del mockup hanno numeri vecchi: valgono **5 km** e **150 stelle**.

Che cosa conta, controllato nel codice del mockup. Le precisazioni sono [Scelta di Claude].

| Sport | Figurina | Si vince con | Che cosa conta |
|---|---|---|---|
| Basket | Primi canestri, Cento canestri | 10, 100 canestri | ogni canestro |
| | Mira alle nuvole | 25 tiri sbagliati | ogni tiro che non entra |
| | A domicilio | 10 palle riportate | ogni ritorno, **quando comincia**, palloncino compreso |
| | Tutta la squadra | aiuto da tutti e 6 gli animali | il palloncino non è un animale |
| | Palla di fuoco | 10 canestri in una partita | vedi sotto |
| Calcio | Primi gol, Cannoniere | 10, 100 gol | ogni gol |
| | Dov'è la porta? | 25 tiri fuori | ogni tiro né gol né parato: fuori, alto, palo, traversa, troppo piano |
| | Amico portiere | 25 tiri parati | ogni parata |
| | Cinque di fila | 5 gol di fila | la fila continua da una partita all'altra e tra le modalità; la ferma solo un tiro senza gol |
| | Valanga di gol | 10 gol in una partita | vedi sotto |
| Corsa | Cento salti | 100 ostacoli saltati | tutto ciò che si supera senza toccarlo, come il contatore dei "2 minuti" |
| | Demolizioni | 25 ostacoli abbattuti | coni, ostacoli e gomme; non pozzanghere, bucce, animali o palle |
| | Che compagnia! | tutti e 5 gli animali | cane, gatto, coniglio, criceto, tartaruga: vale chi attraversa, saltato o urtato, e l'avversario della Gara a gara finita |
| | Scusa! | 10 scontri con gli animali | solo animali che attraversano, non palle e cose che rotolano |
| | Splash!, Premio scivolone | 10 pozzanghere, 10 bucce | ogni volta che ci si finisce dentro o sopra |
| Frisbee | Un chilometro, Giro del mondo | 1 km, 5 km | metri di ogni volo, sommati alla presa del cane |
| | Acchiappastelle | 150 stelle | ogni stella presa |
| | Ciao, albero!, Scusa, aquilone! | 10 alberi, 10 aquiloni | ogni urto |
| | Presa al volo | 50 dischi presi dal cane | ogni presa |

- "10 canestri in una partita" e "10 gol in una partita": un livello finisce a 5, quindi si vincono con 10 su 10 oppure nei "2 minuti". I numeri approvati restano.
- Una figurina vinta non si perde mai, neanche se in futuro cambia un traguardo.
- La figurina non vinta mostra titolo, che cosa fare e a che punto si è ("42 di 100"), come nel mockup.

### Quando si annuncia una figurina [Mara]

1. Subito, durante la partita: una striscia sotto il contatore per circa 2,5 secondi, con il disegno piccolo e "Figurina vinta!", più il suono `sticker`. Non ferma il gioco e non riceve tocchi. In quel tempo può coprire un pezzo di scena, a volte per un attimo anche la palla o l'aquilone: va bene così. [Mara]
2. Alla fine: il pannello finale mostra le figurine vinte in quella partita.
3. Chi esce prima della fine le vede in un pannello uguale nella scelta della modalità.

### Premi

Pagina completa, premio sbloccato. Cambia solo l'aspetto, mai il gioco. [Mara]

| Basket | Calcio | Frisbee | Corsa |
|---|---|---|---|
| palla anguria, intera | palla polpetta | ciambella | gelati al posto degli ostacoli, pozzanghera di gelato sciolto |

- Disegni in `mockup/treats.js`. Nella corsa cambiano anche le frasi degli urti, come nel mockup, ma **non** gli ostacoli del livello 1: quella variante serviva solo per la prova.
- Il premio si annuncia nel pannello finale con il suono `fanfare`.
- Appena sbloccato è acceso. Nella pagina piena dell'album un pulsante lo accende e lo spegne; la scelta si ricorda. [Mara]

### Record

Uno per modalità a tempo o a tiri e per difficoltà, 24 in tutto. Regole e frasi in `scoreboard.js`. Nella Gara vince il tempo più basso, nelle altre il numero più alto.

## 10. Salvataggio

- Chiave `top-sports-v1`; la misura scelta sta a parte in `top-sports.frame`. Tutti i giochi del Lab hanno lo stesso indirizzo di base, quindi il prefisso è obbligatorio anche per la copia senza rete.
- Contenuto: versione, suono acceso o spento e, per ogni sport, livello salvato, record, totali, animali incontrati, figurine vinte, premio acceso o spento. In più, per l'album: basket, più canestri in una partita; calcio, più gol in una partita, fila di gol in corso e fila più lunga. Servono per "record 7" e "record 3" sulle figurine non ancora vinte. [Scelta di Claude]
- Si aggiorna a ogni evento e si scrive al massimo ogni 400 millisecondi, sempre anche quando la pagina viene nascosta o chiusa.
- Un salvataggio rovinato si corregge campo per campo: ciò che non è valido torna al valore iniziale, il resto rimane. Se i totali bastano per una figurina che manca, la figurina viene aggiunta senza annuncio.
- Se il browser blocca il salvataggio si gioca lo stesso.
- Gli identificativi di sport, figurine e record non si rinominano e non si riusano dopo l'uscita.
- I progressi del mockup non si importano. [Scelta di Claude]

## 11. Suoni

I 24 suoni di `mockup/sounds.js`, approvati uno per uno. Effetti brevi creati dal codice, nessuna musica. [Mara] L'abbinamento agli eventi è [Scelta di Claude].

| Suono | Quando |
|---|---|
| `bounce`, `net`, `rim` | palla a terra; canestro; ferro o tabellone |
| `kick`, `goal`, `save`, `rim` | tiro; gol; parata; palo o traversa |
| `jump`, `stumble`, `splash`, `slip` | salto; urto con ostacoli e cose che rotolano; pozzanghera; banana |
| `throwing`, `star`, `bump`, `catching`, `gull` | lancio; stella; albero o aquilone; presa; passaggio del gabbiano |
| `cat`, `dog`, `rabbit`, `hamster`, `turtle`, `parrot` | l'animale urtato nella corsa o che riporta la palla nel basket. Il palloncino è muto |
| `success`, `sticker`, `fanfare` | livello superato o record; figurina; pagina completa |

- Se nel pannello finale ne servirebbero più d'uno, si sente solo il più importante: `fanfare`, poi `sticker`, poi `success`.
- L'altoparlante spegne tutto e la scelta si ricorda. Si parte accesi. Ogni suono ha sempre un segno visibile corrispondente.
- I suoni cominciano dopo il primo tocco, come vogliono i browser.

## 12. Dentro un altro gioco

**Rimandata il 30 dicembre 2026** (compito 20 del piano): serve solo se il gioco entra in Top Pop Ville, quindi si costruisce quando Mara lo decide. Il gioco pubblicato non ha niente di questa sezione.

Serve a non dover riaprire il codice in futuro. **Non** collega niente a Top Pop Ville.

- Si attiva con `index.html#incorporato` dentro un'altra pagina. Schema di `../fiori/integrazione/PROTOCOLLO.md`, prefisso `top-sports:`, versione 1.
- Dal gioco: `ready` (ripetuto ogni 500 millisecondi fino a `open`), `state` (al massimo ogni 400), `close` con lo stato finale, `error` (`version`, `open`, `state`).
- Dalla città: `open` (`state` o `null`, `sound`, `reducedMotion`), `key` (tasto e premuto o rilasciato), `pause`, `close`.
- Ognuno controlla origine e mittente. Niente `localStorage`, copia senza rete, schermo intero, cornice o altoparlante. "Torna al Lab" diventa "Torna in città". Uno stato rovinato viene corretto.
- La disposizione segue la forma del riquadro.
- `integrazione/` si scrive per ultima e contiene solo `PROTOCOLLO.md` e una pagina di prova. Ponte e script di copia arrivano se e quando Mara approva l'ingresso.

## 13. Installazione, senza rete, schermo intero, Lab

- `manifest.webmanifest`: nome e nome breve "Top-Sports", icone 192, 512 e 512 maskable, percorsi relativi, `display` come in `../rosmarino`. Le icone sono come le scatole dello scaffale: colore della scatola, 12 raggi e logo. [Mara, 29 dicembre 2026]
- Identità: `"id": "/top-sports/"` è l'unico valore non relativo del manifest e non si cambia più, perché per Chrome un `id` diverso è un'altra app. [Scelta di Claude]
- `sw.js`: copia di tutti i file, nome `top-sports-<numero>`, alzato a ogni modifica. Cancella solo le copie col proprio prefisso. Non si registra se il gioco è incorporato. Su `localhost` è spento, a meno che l'indirizzo abbia `?offline`. [Scelta di Claude]
- Aggiornamento automatico: il gioco si ricarica da solo soltanto dalla home, mai durante una partita, con un pannello aperto o a schermo intero. I limiti noti sono nella sezione 9 della consegna. [Scelta di Claude]
- Schermo intero: pulsante sulla home, nascosto se il gioco è già a schermo intero, installato, incorporato o se il browser non lo permette. Resta attivo passando da una pagina all'altra.
- "Torna al Lab" porta a `https://lab.maramelchiori.it/`, nella stessa scheda. Sul telefono sta nella home; sul computer sta fuori dalla cornice, come negli altri giochi, e nella home non si ripete.
- `publish.json`: `output: "site"`, scheda con `name: "Top-Sports"`, `logo: "assets/logo-card.webp"` (dal logo "TOP sports", al massimo 512 KB), `color`, `inDevelopment: false`: "in sviluppo" è stato tolto il 29 dicembre 2026 su richiesta di Mara. Il colore è `#4fbfe6`, l'azzurro del cielo del basket: il verde `#7eda57` del cartoncino del calcio è quasi uguale a quello di Top-Pet (`#7CCF4F`), che sullo scaffale sta proprio accanto. Scheda approvata da Mara il 29 dicembre 2026.
- Lo scaffale prevede già `top-sports`, dopo Top-Pet e prima di Top Parking, e mai prima di Top Pop Ville: `contabo-publisher` non si tocca.
- I caratteri "Bagel Fat One" e Lexend stanno in `site/font/` con le loro licenze, copiate da `../fiori/site/font/`.

## 14. Accessibilità

- "Riduci movimento" vale se lo chiede il sistema o la città. Si legge quando comincia la partita: chi cambia l'impostazione a metà vede l'effetto dalla partita dopo. [Scelta di Claude] Ogni sport resta giocabile e ogni figurina resta possibile. Dove il mockup ha già una versione calma, si riprende.
- Pulsanti di almeno 44x44 pixel. Tutto si fa anche da tastiera, con il fuoco sempre visibile.
- Contatore e frasi si leggono anche con un lettore di schermo, come nel mockup. La figurina vinta si riconosce dalla scritta "Vinta!", non solo dal colore.

## 15. Prove

`node --test` ed ESLint, come in `../rosmarino`. Non c'è passaggio di costruzione né TypeScript.

| Che cosa | Prove |
|---|---|
| Regole | modalità, livelli, difficoltà, fine partita, fine dei "2 minuti" sport per sport, record, Gara col tempo più basso |
| Fisica dei quattro sport | con `random` fisso: esiti del tiro, salti, scivolone che non fa mai guadagnare, scatti, volo, presa del cane |
| Figurine | un caso per ognuna delle 24, appena sotto e appena arrivati al traguardo; palloncino, fila tra partite, avversario della Gara |
| Riduci movimento | il ritorno fermo conta; tutte le 24 figurine raggiungibili |
| Salvataggio | vuoto, vecchio, rovinato, bloccato |
| Comandi | premuto e rilasciato da ogni fonte, rilascio quando la finestra perde il fuoco |
| Cornice | misure ai limiti: 1440x900, 1280x800, 1120x650, 1120x560, 560 di altezza, minimo di 360 |
| Senza rete | elenco dei file uguale al contenuto di `site/`, numero della copia alzato |
| Incorporato (rimandato, sezione 12) | messaggi, origine sbagliata, stato rovinato, nessun uso di `localStorage` |

In più, per ogni parte: controllo nel browser in Telefono e Console, a 1440x900 e 1280x800, e a misura di telefono (390x844 e 844x390). Le simulazioni non misurano i riflessi: **la difficoltà la decide la prova di Mara**. Claude non ha mai provato il gioco su un telefono vero: la prova di Mara è ancora da fare, anche se "in sviluppo" è già stato tolto.

## 16. Ordine di costruzione [Mara]

1. Base (pagine, cornici, comandi, suoni, salvataggio, conteggi) e basket.
2. Calcio.
3. Corsa, con il nuovo cielo.
4. Frisbee.
5. Album e premi.
6. Installazione, senza rete, scheda del Lab. La modalità incorporata è rimandata (sezione 12).

Mara prova ogni parte, in Telefono e in Console, prima che cominci la successiva. È stato così per le parti 1, 2 e 3; il 29 dicembre 2026 Mara ha chiesto di fare le parti 4 e 5 di seguito e di mettere subito la scatola sullo scaffale, per provarle poi dal telefono. I conteggi delle figurine partono dalla prima parte, così album e premi trovano già i dati. I quattro sport escono insieme.

## 17. Risposte di Mara e cose da provare

Il 28 dicembre 2026 Mara ha approvato: album e altoparlante nelle barre di scelta (sezione 5), comandi in Console (7), sfondi orizzontali (8), annuncio della figurina e premio che si spegne (9), ordine di costruzione (16).

Restano da vedere o provare, durante la costruzione:

1. i due sfondi orizzontali, già consegnati: l'inquadratura e il terreno dipinto dal codice (basket nella prima parte, calcio nella seconda);
2. l'aspetto in Console, sport per sport;
3. il nuovo cielo di corsa e frisbee;
4. le icone e il colore della scheda;
5. il gioco su un telefono vero.

## 18. Lasciato a chi costruisce

Nomi interni, divisione dei file dentro ogni parte, forma esatta del salvataggio, dettagli del passaggio tra le pagine, tempi delle piccole animazioni e misure fini della Console, sempre entro i limiti qui sopra e con la prova di Mara.
