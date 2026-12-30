# Consegna: Lab: Sport ("Top-sports")

Stato al 30 dicembre 2026. Raccoglie quello che Mara ha deciso provando i mockup. Serve a chi scrive il documento di design e poi il gioco definitivo.

I numeri esatti stanno nel codice di `mockup/`: se questo documento e il mockup approvato non coincidono, vale il mockup.

## 1. Che cosa è

Un gioco del Lab di Mara, da solo e non dentro un altro gioco: un campetto di quartiere con quattro sport, cioè basket, calcio in porta, corsa a ostacoli e frisbee con un cane buffo. I quattro sport escono insieme.

- Per bambini dai 7 anni che sanno leggere. Si gioca quando si vuole.
- Non si perde mai. Niente monete, attese vere, pubblicità, account o dati inviati.
- Testi in italiano. Codice, nomi dei file e identificatori in inglese.
- Nomi, personaggi e disegni originali: niente marchi, squadre o campionati veri. "Polly Pocket" è un marchio Mattel e non si usa.
- Nessuna informazione solo col colore o solo col suono. Si rispetta "riduci movimento". Pulsanti comodi per le dita.

## 2. A che punto siamo

| Parte | Stato |
|---|---|
| Home, scelta dello sport, scelta della modalità | approvate |
| Basket, calcio, corsa, frisbee: tiro, regole, tre modalità ciascuno | approvati |
| Pagine dell'album (24 figurine) e giocatore di basket | approvati |
| Quattro premi da mangiare | approvati |
| Buccia di banana nella corsa | approvata |
| Nome definitivo | "Top-Sports" |
| Documento di design (`docs/superpowers/specs/2026-12-28-top-sports-design.md`) | approvato il 28 dicembre 2026 |
| Piano di costruzione (`docs/superpowers/plans/2026-12-28-top-sports.md`) | approvato il 29 dicembre 2026 |
| Gioco definitivo | parte 1 (base e basket) approvata il 29 dicembre 2026; parte 2 (calcio) approvata il 29 dicembre 2026; parte 3 (corsa) approvata il 29 dicembre 2026; parte 4 (frisbee) e parte 5 (album, figurine e premi) costruite e controllate il 29 dicembre 2026, da provare con Mara; in linea dal 29 dicembre 2026 su <https://lab.maramelchiori.it/top-sports/>; parte 6: installazione, uso senza rete e aggiornamento automatico (compito 18) pubblicati il 30 dicembre 2026, da provare su un telefono vero; chiusura del gioco (compito 21) in corso; modalità incorporata (compito 20) rimandata finché Mara non decide su Top Pop Ville |

Il gioco non si inventa da capo: disegni, regole, livelli, tiro e pagine approvati si riprendono. Il codice del mockup però è nato come prova usa e getta, senza test: va riordinato e provato.

## 3. Percorso e pagine

Home, poi "Gioca", scelta dello sport, scelta della modalità, partita, pannello finale con "Ancora" e "Cambia modo".

- **Home:** sfondo del basket (`court.webp`), logo nel cielo sotto la nuvola col sole, "Gioca" sul campo e sempre dentro lo schermo, "Torna al Lab" in alto a sinistra, schermo intero in alto a destra. Nient'altro: personaggi, cancello, sentiero e prato aggiunti da Claude sono stati tolti o rifiutati.
- **Scelta dello sport:** sfondo del calcio senza righe dipinte, quattro cartoncini colorati sull'erba, etichetta bianca "Scegli lo sport!".
- **Scelta della modalità:** tre cartoncini col personaggio dello sport, che deve restare dentro il cartoncino. Dove serve, dopo si sceglie Facile, Medio o Difficile.
- **In partita:** contatore in alto, nessun pulsante di prova.

## 4. Gli sport

Regole comuni:

- Si scrive sempre "livello", mai "tappa".
- "A livelli": sei livelli, tentativi senza limite, livello salvato. Se c'è un livello salvato, all'ingresso si sceglie "Riprendi" o "Ricomincia".
- Le altre due modalità chiedono prima la difficoltà e tengono un record per ogni difficoltà. Nella partita la difficoltà cresce ancora da sola.
- Medio deve essere diverso da Facile dal primo secondo.
- Nei "2 minuti" il tempo parte al primo tocco e l'azione in corso finisce.

### Basket (approvato, d64613d)

Si tocca, si tiene premuto per caricare e si rilascia per tirare. Sul computer: mouse o barra spaziatrice. La palla parte dal dito o dal puntatore, in qualsiasi punto della parte bassa del campo.

- La forza è un anello intorno alla palla, senza zona verde: col canestro in movimento non serve.
- Il canestro in movimento **non si ferma mai**, né mentre si carica né mentre la palla vola. Resta sotto le nuvole.
- Modalità: "A livelli" (frase di Mara: "Ogni 5 canestri aumenta la difficoltà"), "10 palloni", "2 minuti".
- Dopo un errore un animale riporta la palla. Nei "2 minuti" no, perché rallenta: la palla torna subito.

### Calcio (approvato)

Come il basket: si sposta la palla a destra o a sinistra, si tiene premuto, si rilascia e il tiro va dritto. Il portiere non si ferma mai. Il campo disegna le sue righe e la porta sta avanti.

- Modalità: "A livelli" (5 gol per livello), "10 tiri", "2 minuti", con un portiere sempre più sveglio.
- La sola velocità non rendeva il gioco più difficile: il portiere scivola anche verso la palla e salta.

### Corsa a ostacoli (approvata, 757a308)

Si tocca per saltare; tenendo premuto il salto è più lungo. Un urto fa perdere solo un momento. Ogni tanto attraversano animali, palle o cose strane.

- Modalità: "A livelli" (si passa arrivando al traguardo), "Gara" (15 ostacoli, vince il tempo più basso), "2 minuti" (più ostacoli saltati).
- Nella Gara chi salta all'ultimo momento prende uno scatto. Gli scatti si sommano e un inciampo li fa perdere.
- L'avversario è un animale (tartaruga, gattino, coniglietto), ha gli stessi ostacoli e resta sempre visibile, sia davanti sia dietro.
- Buccia di banana, "scivolone buffo": scivola in avanti veloce con le braccia all'aria, si siede con la buccia in testa, si rialza. Perde circa 0,37 secondi e non ci guadagna mai. C'è dal livello 1, nella Gara e nei "2 minuti".

### Frisbee (approvato, 479e72b)

Si tiene premuto e si rilascia per lanciare. In volo si tiene premuto per salire e si rilascia per planare. Stelle e aria che sale ricaricano la "Spinta"; alberi e aquiloni ne tolgono. Il cane corre sotto e prende sempre il disco. 100 pixel sono 1 metro.

- Modalità: "A livelli" (20, 30, 40, 50, 60, 70 stelle), "Lancio lungo" (un volo solo, record in metri), "2 minuti" (stelle sommate su più lanci).
- Il cane resta il disegno originale di Top-Pet, anche mentre corre. Non importa se non è di profilo.

## 5. Ricompense

Tre cose insieme: album di figurine, oggetti speciali e record. Le figurine si vincono con traguardi sui **totali di tutte le partite**, compresi gli errori buffi.

Numeri approvati da Mara il 28 dicembre 2026.

| Basket | Calcio | Corsa | Frisbee |
|---|---|---|---|
| 10 canestri | 10 gol | 100 ostacoli saltati | 1 km in tutto |
| 100 canestri | 100 gol | 25 ostacoli abbattuti | 5 km in tutto |
| 25 tiri sbagliati | 25 tiri fuori | tutti e 5 gli animali incontrati | 150 stelle |
| 10 palle riportate | 25 tiri parati | 10 scontri con gli animali | 10 alberi |
| aiuto da tutti e 6 gli animali | 5 gol di fila | 10 pozzanghere | 10 aquiloni |
| 10 canestri in una partita | 10 gol in una partita | 10 bucce di banana ("Premio scivolone") | 50 dischi presi dal cane |

Titoli, frasi e disegni: `mockup/album.js` e `mockup/stickers.js`.

**Pagina completa:** quando la pagina di uno sport è piena si sblocca il suo oggetto speciale. Cambia solo l'aspetto, non il gioco.

- Basket: palla anguria, intera e senza fetta disegnata.
- Calcio: palla polpetta.
- Frisbee: ciambella.
- Corsa: gelati al posto degli ostacoli; la pozzanghera diventa gelato sciolto colorato.

Nel gioco definitivo figurine e premi si vincono giocando. Per provarli in fretta ci sono quattro salvataggi in `tools/saves/`, uno per sport, a un passo dalla pagina completa, con le istruzioni. Nel mockup si vedono soltanto; lì i premi si provano con `?treat` nell'indirizzo della partita.

## 6. Disegni e personaggi

- Gli sfondi sono immagini di Mara. Originali: `C:\Users\Mara\Workspace\_materiale\lab\Top Pop minigiochi\Top-Sport` (`basket.jpeg`, `calcio.jpeg`, `home.png`, `logo.jpeg`).
- Gli animali sono quelli di Top-Pet. Le persone sono nello stile di Rosmarino: portiere, bambina che corre, giocatore di basket.
- `park-sky.webp` e `park-town.webp` sono 757x824: non si deformano.
- Contorno `#23264d`. Caratteri "Bagel Fat One" e Lexend. Le licenze dei caratteri si copiano da `../fiori/site/font/`.

## 7. Provato e rifiutato

Non riproporre:

- canestro che si ferma quando si preme; tiro a due tocchi; zona verde o stella sulla barra della forza;
- palla che parte da un punto fisso; tiro troppo alto; canestro sopra le nuvole; campo che sembra una strada;
- frisbee "Lancia e salta" (noiosissimo, pochi metri); cane ridisegnato di profilo;
- cane preso dall'immagine generata; personaggi di KoKiWord;
- icone piatte nella scelta dello sport; sole e aereo deformati;
- aereo nel cielo di corsa e frisbee: ridisegnato e poi tolto del tutto (Mara, 29 dicembre 2026);
- avversario della corsa senza ostacoli o che sparisce dallo schermo;
- sole più basso nella Gara; ostacoli che in Console compaiono più tardi (Mara, 29 dicembre 2026);
- un premio ogni due figurine (al suo posto: pagina completa).

## 8. Da fare nel gioco definitivo

Richieste di Mara messe da parte "per dopo":

1. Corsa: il cielo si muove in modo strano e l'aereo appare al rovescio. Il cielo sta fermo; nuvole e altre cose che passano si disegnano a parte, senza ritagliarle dallo sfondo. Controllare anche il frisbee, che usa lo stesso cielo.
2. Corsa: pappagallo grande la metà (`drawFlyer` in `mockup/hurdles-surprises.js`, da 62 a 31). Fatto nella parte 3.
   Nella Gara la barra sta a 96 pixel dall'alto invece dei 114 del mockup, perché il sole nuovo è più in alto. In Telefono a 1280x800 copre ancora metà degli occhiali del sole, e sui telefoni con la pagina alta circa 740 pixel succede lo stesso (calcolato, non visto). Proposto di abbassare il sole solo nella Gara: Mara ha detto no il 29 dicembre 2026. Barra e sole restano così.
3. Frisbee: gabbiano ridisegnato e approvato da Mara il 28 dicembre 2026 (`drawFlyingGull` in `mockup/frisbee-rules.js`, si vede in `mockup/gull.html`). Va riportato nel gioco definitivo.
   Sotto il frisbee ci va un prato, non la pista della corsa, e dietro l'altro angolo del parco. Le immagini sono due: quella del calcio per la corsa, quella del basket (`basket-largo.jpg`) per il frisbee. Cielo e parco della corsa approvati da Mara il 29 dicembre 2026. Sfondo del frisbee approvato da Mara il 29 dicembre 2026, anche con le case che in Console a volte si vedono due volte (`site/art/park-corner.webp`, prato in `site/art/meadow.js`).
4. Due misure sul computer, le stesse degli altri giochi del Lab. Ogni pagina e ogni sport vanno disegnati e controllati in tutte e due (confermato da Mara il 28 dicembre 2026):
   - **Telefono**, verticale: altezza `min(100vh - 76px, 860px)`, larghezza 0,49 volte l'altezza, mai sotto 360 pixel. Su una finestra di 1440x900 lo schermo è circa 404x824.
   - **Console**, orizzontale: altezza `min(100vh - 186px, (100vw - 390px) / 1.6)`, larghezza 1,6 volte l'altezza. Su una finestra di 1440x900 lo schermo è circa 1050x656.
   - Si passa dall'una all'altra coi pulsanti "Telefono" e "Console" in alto a destra. Su un telefono vero niente cornice: il gioco riempie lo schermo.
   - Regole uguali nelle due misure, telefono prima di tutto. In Console gli ostacoli si vedono arrivare prima e va bene così. Mara, 29 dicembre 2026: "no fallo tutto uguale la console è per far vedere ai clienti che si può fare in diversi modi, dai priorità al funzionamento mobile che poi andrà pubblicato su store". Vale anche per il frisbee.
   - Store, deciso da Mara il 29 dicembre 2026: solo Google Play, niente iPhone e niente App Store di Apple ("solo Google Play per cominciare, abbiamo stabilito niente iphone niente apple store"). Il piano copre il gioco web installabile. Il pacchetto per lo store è un lavoro a parte: si fa solo quando lo dice Mara, insieme agli altri suoi giochi.

Parti che mancano:

5. figurine, premi e record vinti davvero giocando, con salvataggio (fatto nella parte 5);
6. suoni, con un modo per spegnerli;
7. "Torna al Lab" e schermo intero funzionanti;
8. gioco installabile e utilizzabile senza rete (fatto nella parte 6, regole nella sezione 9; non ancora provato su un telefono Android vero);
9. test automatici;
10. scheda per lo scaffale del Lab, col logo "TOP sports" di Mara (fatta il 29 dicembre 2026: `publish.json` e `assets/logo-card.webp`).

## 9. Regole tecniche del Lab

Riferimenti da leggere e **non modificare**: `../fiori` (struttura, cornici, modalità incorporata, `integrazione/`), `../top-pet` e `../rosmarino` (installazione, `sw.js`, schermo intero).

- Sito statico in `site/`, senza build né dipendenze. Test con `node --test`. ESLint come in `../rosmarino`.
- `publish.json` con `output: "site"` e la scheda (`name`, `logo: "assets/logo-card.webp"`, `color`, `inDevelopment: false`: Mara ha fatto togliere "in sviluppo" il 29 dicembre 2026).
- Installabile: manifest, icone 192, 512 e 512 maskable, percorsi relativi.
  - **Identità:** `"id": "/top-sports/"` in `site/manifest.webmanifest` è l'unico valore non relativo e, dopo la pubblicazione, non si cambia più: per Chrome un `id` diverso è un'altra app. Non usare `"./"`: vale la radice del sito e dà la stessa identità a tutti i giochi del Lab che lo usano.
  - **Icone:** come le scatole dello scaffale, cioè colore della scatola, 12 raggi e logo (approvate da Mara il 29 dicembre 2026). Si rifanno con `node tools/pictures.mjs --icons`.
- Senza rete: `site/sw.js` salva tutti i file di `site/` in una copia chiamata `top-sports-<numero>`.
  - **A ogni pubblicazione che cambia `site/` si alza il numero di `CACHE` in `site/sw.js`**, altrimenti chi ha già aperto il gioco resta alla versione vecchia. Ogni file nuovo di `site/` va anche nell'elenco `FILES`. Se ci si dimentica, `test/offline.test.js` fallisce.
  - I moduli nuovi devono partire anche con l'`index.html` della versione precedente: una pagina aperta proprio durante l'aggiornamento può avere il vecchio `index.html` e i moduli nuovi. Se non vanno d'accordo, resta vuota finché non si riapre il gioco.
  - Su `localhost` la copia è spenta, così si vedono sempre le ultime modifiche. Per provarla si apre `http://localhost:5211/?offline`.
- Aggiornamento automatico: il gioco cerca una versione nuova quando la pagina torna visibile e si ricarica da solo soltanto dalla home, mai durante una partita, con un pannello aperto o a schermo intero.
  - Limite noto: se la versione nuova arriva proprio mentre la pagina si sta aprendo, la pagina può restare in parte vecchia fino all'apertura successiva. Lo script in testa a `site/index.html` corregge solo una parte di questi casi.
  - Limite noto: quando arriva una versione nuova, un tocco su "Gioca" nel secondo prima della ricarica va perso e si torna alla home. Può succedere una volta per ogni versione pubblicata, mai durante una partita.
  - Limite noto: se durante un aggiornamento si chiude una pagina del gioco nello stesso istante in cui se ne apre un'altra, quella nuova può restare vuota circa 30 secondi, poi si ricarica da sola. Visto solo in prove forzate, causa non trovata.
- Schermo intero sul telefono; nascosto se il gioco è installato, incorporato o se il browser non lo permette.
- `localStorage` con chiave propria e versione.
- Modalità incorporata: `postMessage` con prefisso proprio, versione 1 (ready, open, state, key, pause, close, error). Se incorporato, niente `localStorage` e il suono lo decide la città.
- `integrazione/` si scrive per ultima. L'ingresso dentro Top Pop Ville **non è approvato**.
- Scaffale: l'ordine del Lab prevede già questo gioco, con lo slug `top-sports`, dopo Top-Pet e prima di Top Parking. Finché il repo si chiama `top-sports` non serve toccare `contabo-publisher`.

Vincoli, parole di Mara:

- "Nessun codice definitivo prima del mio sì."
- "Non modificare ../top-pop, ../fiori e ../top-pet."
- "Porte da non usare né fermare: 4173, 4178, 5196, 5197, 5199. Scegline un'altra e controlla prima che sia libera." Il mockup usa la 5210.
- "Creare il repository remoto e pubblicare: chiedimelo prima. Mai Claude come co-autore nei commit." Dal 29 dicembre 2026 il repository è pubblico e il gioco è sullo scaffale: ogni push su `main` va in linea da solo in circa un minuto. Mara aveva detto sì al repository pubblico e allo scaffale il 29 dicembre 2026, con frisbee e adesivi pronti e controllati; la scheda (logo, `#4fbfe6`, "in sviluppo") è approvata lo stesso giorno. Sullo scaffale il gioco non va mai prima di Top Pop Ville. Aggiornare il server resta da chiedere.

## 10. Risposte di Mara alle ultime domande (28 dicembre 2026)

1. Nome: "Top-Sports" sullo scaffale, nel titolo e sotto l'icona. Il logo resta com'è. "Lab: ..." è solo il nome del suo spazio di lavoro.
2. Numeri delle figurine: approvati quelli della sezione 5, con due cambi nel frisbee già riportati lì. "Acchiappastelle" passa da 50 a 150 stelle, "Giro del mondo" da 10 a 5 km. `mockup/album.js` mostra ancora i numeri vecchi: qui vale questo documento.
3. Suoni: effetti brevi e buffi creati dal codice, senza musica, con un altoparlante per spegnerli. Si ascoltano in `mockup/sounds.html`. Approvati tutti e 24, gabbiano compreso.
4. Costruzione: una pagina sola a pezzi separati, uno per ogni sport, con cornice, suoni, salvataggio e album in comune.

## 11. Mappa del mockup

Avvio: `node mockup/serve.mjs`. Ogni file nuovo va aggiunto all'elenco `FILES` in `serve.mjs`, poi si riavvia, altrimenti risponde 404.

| File | Contenuto |
|---|---|
| `index.html`, `home.*` | home e scelta dello sport (`#parco`) |
| `modes.js`, `*-modes.html` | scelta della modalità |
| `match.js`, `scoreboard.js` | regole delle modalità, contatore e pannello finale |
| `basket-rules.js`, `shot.js`, `game.js`, `ball-return.js` | basket |
| `football-rules.js`, `football-shot.js`, `football-game.js` | calcio |
| `hurdles-rules.js`, `hurdles-run.js`, `hurdles-game.js`, `hurdles-surprises.js` | corsa |
| `frisbee-rules.js`, `frisbee-throw.js`, `frisbee-game.js` | frisbee |
| `album.*`, `stickers.js` | album e figurine |
| `treats.*`, `treats-page.js` | premi |
| `sounds.*`, `sounds-page.js` | suoni e pagina per ascoltarli |
| `gull.html`, `gull-page.js` | gabbiano da solo e col frisbee |
| `player.js`, `sports.js` | giocatore di basket, icone degli sport |
| `art/pet.js` | animali di Top-Pet, chiusi in una funzione per non scontrarsi con gli altri nomi |

Trappole già incontrate:

- Canestro e portiere accumulano la loro fase e si avvicinano piano al nuovo movimento: così un cambio di difficoltà non li fa saltare di colpo.
- Nel frisbee la velocità massima del cane deve superare quella del disco, altrimenti la presa avviene lontano da lui.
- Dopo una banana servono 0,6 secondi liberi in più, così l'ostacolo dopo si può sempre evitare.
- Le simulazioni non misurano i riflessi: la difficoltà la decide la prova di Mara.
- Claude non ha mai provato il gioco su un telefono vero.
