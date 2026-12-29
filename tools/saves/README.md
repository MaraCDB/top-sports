# Salvataggi di prova

Ogni file porta il gioco a un passo dalla pagina completa di uno sport: cinque figurine già vinte e la sesta che manca di un soffio. Servono per provare in fretta l'ultima figurina, il pannello e il premio.

**Attenzione: caricare un salvataggio di prova sostituisce i tuoi progressi in quel browser. Prima fai la copia (punto 1).**

| File | Che cosa fare per vincere la sesta figurina | Premio |
| --- | --- | --- |
| `basket.json` | Basket: sbaglia un tiro | Pallone anguria |
| `football.json` | Calcio: tira una palla fuori dalla porta | Pallone polpetta |
| `hurdles.json` | Corsa: non saltare e abbatti un ostacolo | Ostacoli gelato |
| `frisbee.json` | Frisbee: fai un lancio e aspetta che il cane prenda il disco | Frisbee ciambella |

Il premio si vede dalla partita dopo. Si accende e si spegne nell'album.

## 1. Fai la copia dei tuoi progressi

1. In Chrome, sul computer, apri http://localhost:5211 in una scheda sola e resta sulla prima pagina del gioco.
2. Premi F12 e scegli la scheda **Applicazione** (Application). Se non la vedi, è dietro le due freccine `»`.
3. A sinistra apri **Spazio di archiviazione locale** (Local storage) e clicca `http://localhost:5211`.
4. A destra cerca la riga `top-sports-v1`. Se non c'è, non hai ancora progressi da salvare. Per farla comparire tocca **Gioca**, poi due volte il pulsante dei suoni, e torna alla prima pagina.
5. Fai doppio clic sul testo nella colonna **Valore** (Value), premi Ctrl+A e poi Ctrl+C.
6. Apri il Blocco note, premi Ctrl+V e salva il file, per esempio come `i-miei-progressi.txt` sul desktop.

## 2. Carica un salvataggio di prova

1. Apri il file di prova con il Blocco note, premi Ctrl+A e poi Ctrl+C.
2. In Chrome fai doppio clic sul valore di `top-sports-v1`, premi Ctrl+A, Ctrl+V e poi Invio.
3. Ricarica la pagina con F5. Nell'album la pagina di quello sport ha cinque figurine.

## 3. Torna ai tuoi progressi

1. Torna alla prima pagina del gioco e aspetta un paio di secondi.
2. Apri `i-miei-progressi.txt`, premi Ctrl+A e poi Ctrl+C.
3. Incolla sul valore di `top-sports-v1` come al punto 2, premi Invio e ricarica con F5.

Se non avevi progressi, clicca la riga `top-sports-v1`, premi Canc e ricarica con F5: il gioco riparte da capo.
