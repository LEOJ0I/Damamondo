# Damamondo: punto della situazione e idee per il futuro

Da leggere all'inizio di ogni chat nuova. Rispondere sempre in italiano.

## Regole fisse
- Provare con `npm test` e `npm run test:browser`.
- Dopo modifiche al JS: `npm run pagine`.
- Se cambiano le regole delle epoche: `npm run pdf` (Battaglia e Assedio sono solo nel Laboratorio, non nel PDF).
- Mostrare un'anteprima delle cose nuove e aspettare l'ok.
- Spiegare bene ogni modifica prima di farla; dire sempre la propria opinione.
- "Dimmi solo" / "non fare niente" = solo rispondere, nessuna modifica.
- Salvare su GitHub solo dopo "vai pure"; niente PR. Anche "va bene" vuol dire salvare, ma va letto nel contesto ("vai pure" è più chiaro).
- I punti dell'Assedio (e i prezzi delle truppe) non si cambiano senza decidere insieme. "Non partire subito" = prima spiegare.
- Nei testi del gioco "istantaneamente", mai "teletrasporto".
- Idee nuove nel 🧪 Laboratorio. I confini seguono fiumi e creste.
- Notifica alla fine dei lavori lunghi.

## Fatto (dicembre 2026)
- Assedio: chi difende compra le macchine; velocità piena dentro le mura; niente punti extra per il terreno; attacco ×0,8 se la città è già circondata.
- Quadrato, armatura, sigle visibili solo se sbloccate, velocità dei bot in Impostazioni.
- Danno ad area (Battaglia e Assedio), metà danno ai vicini, mai alle proprie truppe:
  Catapulta cerchio 2 cm (300/150), Trabucco 1 cm (400/200), Cannone ovale 1×2 cm dietro il bersaglio (500/250), Drago 1,5 cm (600/300).
- Assedio in collina: dentro le mura è Montagna, gittata doppia per chi tira da lontano.
- Bot che difende migliorato.

## Da decidere insieme
- FATTO: in collina le macchine non raddoppiano più la gittata (sulla collina della città, di chiunque siano).
- FATTO: bot che difende migliorato (compra più macchine: 2 nella piccola, 3-4 nella media; l'Ariete nemico solo quando è vicino alle mura;
  si ripara anche dal danno ad area; la guardia resta in piazza; se il nemico entra, tutti combattono).
- Prova bot contro bot (168 partite, città piccole e medie, senza le grandi): la difesa vince 94, l'attacco 74.
  Pianura 17-16, collina 32-25, fiume 13-20 (meglio l'attacco), palude 32-13 (meglio la difesa).
  Prima era: collina 51-6 per la difesa, pianura 2-31, fiume 0-33, palude 10-35.
- FATTO: "colpita anche 1 truppa vicina" (prima "colpite").
- Palude: la difesa vince 32-13, ma non per i giri (provato con un sesto in più invece di un terzo: 33-12, uguale; rimesso un terzo).
  Il bot che attacca si impantana nella palude: va migliorato perché scelga il lato asciutto e le giri intorno.
- FATTO: il bot che attacca non si impantana più. Erano due difetti: (1) una mossa rifiutata ("Lì non c'è posto")
  dopo uno sparo non si annullava e lasciava la truppa sovrapposta a un'altra, bloccata per sempre (era un difetto
  delle regole del movimento, non solo del bot: ora la truppa resta dov'era e la mossa non conta); (2) sulla riva di
  un fiume il bot non trovava la strada per il ponte. Nuove partite (168): l'attacco vince 91, la difesa 77.
  Pianura 22-11, collina 27-30, fiume 25-8, palude 17-28 (attacco-difesa). Prima palude 13-32.
- FATTO (deciso insieme): col fiume i giri normali (non più un terzo in più); in pianura chi difende ha il 10% di punti in più.
  Nuove partite (168, anche col bot che ora arriva a colpire): attacco 88, difesa 80.
  Pianura 12-21, collina 32-25, fiume 26-7, palude 18-27 (attacco-difesa).
1. DA DECIDERE: il fiume va ancora troppo all'attacco (26-7: togliere i giri non è servito, chi attacca vince presto);
   la pianura ora va un po' alla difesa (forse +5% invece di +10%).

- NUOVO: Battaglia, chi tira da lontano e chi vola vince troppo (bot contro bot: il Difensivo vince quasi sempre,
  l'Assalto perde quasi sempre, l'Assalto aereo di Damamondo 18-0). Capire se è il bot (attacca a ondate?) o le regole,
  prima di rimettere gli eserciti pronti.
  Provato: il bot ora carica tutto insieme quando i nemici che tirano da lontano sono vicini, ma non basta.
  Il problema sono le regole: un Balestriere costa 1 punto come un Fante ma vale molto di più
  (50 Fanti contro 50 Balestrieri: 0-12; 16 Cavalieri contro 48 Balestrieri: 0-12).
  Deciso di provare il Balestriere a 2 punti, ma prima misurato: non serve (anche 50 Fanti contro 25 Balestrieri: 0-12),
  quindi NON messo. Trovato invece un difetto del bot: chi combatte corpo a corpo si fermava 1,2 cm dal nemico
  e non colpiva mai (ora va dritto negli ultimi passi e colpisce). Il problema vero: con 10 mosse per turno
  e 20 Fanti, metà dei Fanti non si muove mai; i Balestrieri sparano senza muoversi. DA DECIDERE: una regola nuova
  (per esempio la «carica»: più truppe vicine si muovono insieme con una mossa sola).

## Prossimi passi, in ordine
1. Finire la Battaglia: FATTO numero di giri (Pochi, Normali, Tanti, Senza limite) e «📍 Schiera da solo».
   Eserciti pronti: decisi ma tolti per ora (vedi sotto), da rimettere quando la Battaglia è equilibrata. FATTO: Battaglia e Assedio online (col Laboratorio di chi crea la stanza).
   La ritirata: solo se Battaglia e Assedio entrano in Damamondo Regni.
   FATTO: ⏱️ tempo per turno online (Nessuno, 1, 2, 5 minuti; all'inizio 2): lo conta il telefono del capo; allo scadere
   il turno passa (le mosse fatte restano); per schierare il tempo è doppio e chi non ha schierato si schiera da solo.
2. Battaglie storiche: Termopili, Zama, Campaldino, Lepanto, Invincibile Armata, Waterloo.
4. Assedio più immersivo (Marzo, con gli assedi storici): vedi la sezione «Idea: l'Assedio più immersivo» qui sotto.
5. Assedi storici: Troia, Siracusa, Alesia, Gerusalemme 1099, Orléans, Vienna, Costantinopoli.
6. La Storia (Aprile): vedi la sezione «Idea: la Storia» qui sotto.
7. Due libri delle regole.
8. Damamondo Regni (da progettare più avanti). Idee raccolte: biomi marini, cibo, stagioni, forme di governo, religioni, culture, commercio, dinastie, lingue, video.

## Altro
- Le lingue: un aggiornamento al mese.
- Uscite a ritmo (Gennaio = Battaglia e Assedio).
- Il nuovo aspetto del gioco va fatto in una chat a parte.

## Idea: gli eserciti pronti (decisi insieme, da rimettere più avanti)
Per la piccola (50 punti); nella media ×2, nella grande ×4. Nomi generici. Niente Assedio per ora.
Si sceglie nel negozio durante lo schieramento: le truppe vanno nella riserva (quelle già in riserva tornano indietro).
- Damamondo: ⚖️ Equilibrato 1 Carrarmato, 1 Elicottero, 10 Soldati · 🛡️ Difensivo 1 Elicottero, 35 Soldati ·
  ⚔️ Assalto 1 Carrarmato, 25 Soldati · 🚁 Assalto aereo 3 Elicotteri, 5 Soldati
- Antichità: ⚖️ Equilibrato 1 Catapulta, 3 Cavalieri, 5 Legionari, 10 Arcieri, 10 Spadaccini ·
  🛡️ Difensivo 1 Catapulta, 13 Legionari, 16 Arcieri · ⚔️ Assalto 1 Elefante, 4 Cavalieri, 14 Spadaccini
- Medioevo: ⚖️ Equilibrato 1 Trabucco, 4 Cavalieri, 1 Mago, 12 Balestrieri, 15 Fanti ·
  🛡️ Difensivo 2 Trabucchi, 3 Maghi, 15 Balestrieri, 10 Fanti · ⚔️ Assalto 8 Cavalieri, 1 Mago, 5 Balestrieri, 18 Fanti ·
  🐉 Il Drago 1 Drago, 2 Maghi, 9 Fanti (un Drago solo: media 1 Drago, 2 Maghi, 5 Cavalieri, 1 Trabucco, 12 Balestrieri, 24 Fanti;
  grande 1 Drago, 4 Maghi, 15 Cavalieri, 3 Trabucchi, 35 Balestrieri, 49 Fanti)
- Polvere da sparo: ⚖️ Equilibrato 1 Cannone, 1 Mongolfiera, 5 Ussari, 5 Granatieri, 25 Moschettieri ·
  🛡️ Difensivo 2 Cannoni, 8 Granatieri, 30 Moschettieri · ⚔️ Assalto 1 Cannone, 12 Ussari, 8 Granatieri, 12 Moschettieri
- Prove bot contro bot (150 partite, piccola): Difensivo quasi sempre primo, Assalto quasi sempre ultimo, Assalto aereo 18-0,
  Drago 5-13. Ritocchi provati (più tiratori negli Assalti, 2 Elicotteri nell'Aereo): non cambiano quasi niente.
- Ritirata (idea per Regni): tutto l'esercito lascia il campo, si salvano le truppe nella propria zona di partenza.

## Idea: l'Assedio più immersivo (idee raccolte il 12 dicembre, regole ancora da decidere)
Le idee del giocatore:
- Torri sulle mura: si piazzano sulle mura della città, una truppa sopra per torre, con la gittata doppia.
- Città da costruire: dentro case, campi coltivati e altri edifici.

Le proposte di Claude:
- Per chi attacca:
  - Torre d'assedio: veicolo lento che porta truppe; quando arriva attaccato alle mura, chi c'è dentro scende oltre
    le mura senza abbatterle (bilancia le torri di chi difende).
  - Scale: la fanteria sale sulle mura, ma ci mette un turno intero e intanto è scoperta.
  - Petardo (Polvere da sparo): una carica da attaccare a una porta per farla saltare.
  - Bruciare i campi: si tolgono le scorte a chi difende.
- Per chi difende: fossato (rallenta chi arriva) e ponte levatoio sulle porte.
- Assedio per fame: con la città circondata, chi difende ha scorte per un certo numero di giri; granaio, campi e pozzo
  le allungano; quando finiscono, la città si indebolisce a ogni giro.
- La città costruita: ogni edificio deve servire a qualcosa nell'assedio.
  Case: formano le strade (si combatte strada per strada fino alla piazza). Campi e granaio: scorte.
  Pozzo: senza, le scorte finiscono prima. Caserma: i rinforzi entrano dentro la città.
  Prima città già pronte secondo il numero mappa, poi un editor per costruirle durante lo schieramento, con i punti.
- Aspetto e suoni: mura con crepe e macerie, la breccia resta visibile; fuoco e fumo; bandiere che cambiano colore
  quando si prende la piazza; suoni di massi, porte che si spaccano, corno e campane; una musica per l'assedio.
- Il racconto: la città ha un nome (per esempio «Rocca di Montefosco»); messaggi come «La porta nord cede!»;
  alla fine un cronista racconta l'assedio.

Ordine proposto:
1. Truppe sulle torri.
2. Torre d'assedio e scale (per bilanciare; meglio fare 1 e 2 insieme).
3. Assedio per fame.
4. Costruire la città (il lavoro più grande).

Da decidere:
- Le torri in più si comprano con i punti (per esempio 3 o 4 l'una), con un massimo per grandezza?
- Se la torre viene distrutta, la truppa sopra prende danno o muore?
- Chi sta sulla torre si può colpire col corpo a corpo da sotto?
- Salire e scendere costa una mossa?

## Idea: la Storia (decisa insieme il 13-15 dicembre, da fare nel 🧪 Laboratorio)
Il racconto della partita, scritto come un libro di storia, con i nomi che il giocatore dà a stati, città, edifici.
Esempio dell'idea del giocatore: «Durante una notte scura l'Impero di Venx fu attaccato da… e dovette ritirarsi sulle
montagne… dopo quasi un anno la capitale riuscì a sopravvivere con poco cibo… doveva solo riprendersi ciò che era suo…»

Deciso:
- In tutte le modalità, anche nel Classico (non cambia le regole, racconta soltanto); interruttore «📜 Scrivi la storia»
  in Nuova partita. Separata da Regni e fatta prima: in Regni poi diventa più ricca (carestie, inverni, rivolte, re).
- Senza intelligenza artificiale: frasi già pronte ma tante e variate, al passato, con parole di collegamento
  («però», «intanto», «non sprecò tempo»), così non sembra un elenco. Funziona offline e gratis.
- Regola d'oro: dice solo cose vere della partita («notte scura» solo se c'era la carta della notte, «poco cibo» solo se
  il cibo esiste, per esempio con l'assedio per fame).

Come funziona:
1. Il gioco registra gli eventi con i nomi: nasce uno stato e la sua capitale, fondazioni, primo scontro tra due stati,
   conquiste, cadute delle capitali, alleanze e tradimenti, eventi della mappa (vulcano, carte dei giri, mappe segrete),
   la vittoria.
2. Riconosce gli «episodi»: un attacco, una ritirata (verso dove: montagne, oltre il fiume, palude…), un assedio
   (nemici intorno a una città per tanti giri), una città che resiste, una riconquista.
3. Li racconta a capitoli, uno per guerra.
4. I giri diventano tempo vero: nel normale 1 giro = 1 stagione («nella primavera del secondo anno»; 4 giri = un anno);
   in Regni 1 giro = mezzo mese («nella seconda metà di marzo»).

Le guerre:
- Nel Damamondo normale non si dichiara guerra: una guerra comincia al primo sparo o alla prima conquista tra due stati,
  finisce quando uno viene eliminato o quando si alleano (consigliata; «Dichiara guerra / Fai la pace» = lavoro grande, dopo).
- A fine guerra chi ha vinto le dà un nome («La guerra del Fiume Rosso»); se non scrive niente o ha vinto un bot,
  il gioco ne propone uno («La guerra di Porto Ventoso», «La guerra dei 12 giri»). Il nome diventa il titolo del capitolo.

Dove si legge: bottone «📜 La storia» nel menu della partita; alla fine nel riassunto; si salva con la partita; online la
vedono tutti; più avanti un «Libro delle storie» nel profilo. Forse un filtro «solo le guerre» se diventa troppo lunga.

Esempio di cosa potrebbe uscire:
> «Nella primavera del secondo anno l'Impero di Venx fu attaccato dal Regno del Nord e dovette ritirarsi sulle montagne.
> Il Regno del Nord non sprecò tempo e cinse d'assedio Altavalle. Ma dopo quasi un anno di assedio Altavalle resisteva
> ancora, e il Regno del Nord dovette ritirarsi. Ora all'Impero di Venx restava solo una cosa da fare: riprendersi ciò
> che era suo…»

A passi: (1) il registro con i nomi; (2) il racconto a capitoli (attacchi, conquiste, capitali, vittorie);
(3) gli episodi ricchi (ritirate, assedi, resistenze, riconquiste), le stagioni e i posti della mappa.

In Regni (più avanti): dinastie e re (il giocatore è lo Stato), con soprannomi nati da cosa succede («il Saggio»,
«il Conquistatore», «il Breve»); personaggi come piccoli easter egg (il pittore che dipinge la vittoria, l'esploratrice,
il fornaio famoso, il predicatore contro le tasse come campanello d'allarme). Effetti sul gioco solo dove servono
davvero (per esempio la crisi di successione). Tutto finisce nella Storia.
