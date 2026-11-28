# Damamondo – idee, decisioni e cose da fare

Promemoria del progetto: cosa è deciso, cosa manca, le idee per il futuro. Da leggere all'inizio di ogni sessione di lavoro
e da aggiornare alla fine. (I segreti del gioco, come i codici delle mappe segrete, qui **non** si scrivono: il file è pubblico.)

## Regole di lavoro
- Le decisioni dell'autore valgono più del PDF originale. Le scelte grafiche sono provvisorie.
- Prima di mettere nel gioco una cosa nuova (carte, regole, grafica), proporla e aspettare l'ok.
- Le cose del Classico restano solo nel Classico, salvo decisione esplicita.
- Ogni modifica: prove (`npm test`, `npm run test:browser`), `npm run pagine`, `npm run pdf` se cambiano le regole, poi commit e push sul ramo di lavoro.

## Da fare (in ordine)
1. **Carte dei giri nel Damamondo di oggi** (decise, da programmare con effetti + animazioni), con interruttore **"Eventi: sì / no"** in Nuova partita.
   Si può fare un mazzo alla volta (prima 5 giri, poi 10 giri).
   - **Mazzo 5 giri** (12): grande pioggia (gittata −50% per 3 giri) · vento forte (Elicotteri e Aereo Carro a metà velocità) ·
     mare in tempesta (Navi e Nave Carro a metà velocità) · festa nazionale (ogni Capitale +20.000) ·
     nebbia fitta (niente Bombe, Superbombe e bacche per 3 giri) · notte senza luna (nessuno spara oltre 1 cm per 3 giri) ·
     ondata di caldo (per 3 giri la Banchisa diventa mare) · primavera (le Coltivazioni fanno subito una bacca) ·
     tempesta di sabbia (per 3 giri nel Deserto non si spara) · strade allagate (per 3 giri le strade non raddoppiano la velocità) ·
     fiera degli alchimisti (pozioni a metà prezzo per 3 giri) · carovana di mercanti (ogni Capitale riceve 1 punto di un minerale a caso).
   - **Mazzo 10 giri** (11): pioggia di meteoriti (per 3 giri tutti i veicoli costano metà soldi e metà minerali, e il Banco paga
     la metà i metalli: i meteoriti portano metalli) · terremoto (ogni edificio −2.000, anche le miniere) ·
     inverno gelido (fiumi e laghi diventano Banchisa per 3 giri) · età dell'oro (ogni Capitale +80.000) ·
     eruzione improvvisa (un vulcano a caso erutta subito) · corsa all'oro (per 3 giri il Banco paga il **triplo** un minerale a caso) ·
     vena ricchissima (tutte le miniere producono subito una quantità in più) · maremoto (edifici entro 1 cm dal mare −3.000, anche i Porti) ·
     epidemia (in ogni esercito muore il 10% dei Soldati) · aurora boreale (per 3 giri gittata doppia in Tundra e Glaciale) ·
     crollo del Banco (per 3 giri il Banco paga la metà tutti i minerali).
   - Scartata: "febbre della palude". Le carte dei biomi restano solo nel Classico.
2. **Bot** che usano criolite, congelamento, mura e miglioramenti (Damamondo di oggi); **bot del Classico** (oggi non ci sono).
3. **Multiplayer** con codice stanza (vedi idee sotto). Con il multiplayer: mine e Sottomarino anche nel Damamondo di oggi (nascosti davvero).
4. **Lingua inglese** (scelta "Lingua" nelle Impostazioni, parte con la lingua del telefono).
5. Fuori dal codice: sito su Bing Webmaster Tools (per ChatGPT), test con le AI, pubblicazione su itch.io.

## Da verificare giocando
- Classico: le carte dei biomi si pescano a ogni mossa dentro il bioma (anche più volte di fila): troppo punitivo? In alternativa solo a fine mossa.
- Mezzi da carico: Carro 3 mosse, Nave Carro 2, Aereo Carro 1 a turno, ognuna con tutta la velocità.
- Mura da 3.000 nel Damamondo di oggi (2.000 nel Classico).

## Idee per il futuro
- **Account e login**: con il multiplayer, accanto al nome del giocatore la medaglia 🥉🥈🥇 delle mappe segrete trovate.
  Serve un servizio esterno per gli account (il sito su GitHub Pages da solo non basta) e attenzione alla privacy:
  per i minori di 14 anni in Italia serve il consenso dei genitori; meglio chiedere solo un nome scelto dal giocatore, niente email se si può.
- Multiplayer per le AI: turni senza tempo limite, codice stanza semplice, in futuro mosse anche scritte a testo.
- Partita "per corrispondenza" (scambio del file di salvataggio) tra l'autore e Claude; partita tra Opus, Sonnet e Haiku (costa molto: con calma).
- Altre idee da valutare: obiettivi/trofei, modalità veloce (mappa piccola, 20 giri), campagna con missioni, video tutorial.
