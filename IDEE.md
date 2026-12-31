# Damamondo: punto della situazione e idee per il futuro

Da leggere all'inizio di ogni chat nuova. Rispondere sempre in italiano.

## Regole fisse
- Provare con `npm test` e `npm run test:browser`.
- Dopo modifiche al JS: `npm run pagine`.
- Mostrare un'anteprima delle cose nuove e aspettare l'ok.
- Spiegare bene ogni modifica prima di farla; dire sempre la propria opinione.
- "Dimmi solo" / "non fare niente" = solo rispondere, nessuna modifica.
- Se "vai pure" arriva prima di cominciare un lavoro, alla fine si salva su GitHub direttamente (dopo le prove), con l'anteprima.
- Salvare su GitHub solo dopo "vai pure"; niente PR. Anche "va bene" vuol dire salvare, ma va letto nel contesto ("vai pure" è più chiaro).
- I punti dell'Assedio (e i prezzi delle truppe) non si cambiano senza decidere insieme. "Non partire subito" = prima spiegare.
- Nei testi del gioco "istantaneamente", mai "teletrasporto".
- Idee nuove nel 🧪 Laboratorio. I confini seguono fiumi e creste.
- Negli scenari storici (guerre, battaglie, assedi) conta la storia vera: se una truppa c'era davvero e nel gioco esiste in
  un'altra epoca, si prende da lì (DM.borrowTroop in js/historic.js: con la sua icona, non si compra nei negozi).
- Notifica alla fine dei lavori lunghi.
- Ogni volta che si aggiunge un edificio, dire anche se ha un limite (quanti per città) o no.

## Fatto (dicembre 2026)
- Assedio: chi difende compra le macchine; velocità piena dentro le mura; niente punti extra per il terreno; attacco ×0,8 se la città è già circondata.
- Quadrato, armatura, sigle visibili solo se sbloccate, velocità dei bot in Impostazioni.
- Danno ad area (Battaglia e Assedio), metà danno ai vicini, mai alle proprie truppe:
  Catapulta cerchio 2 cm (300/150), Trabucco 1 cm (400/200), Cannone ovale 1×2 cm dietro il bersaglio (500/250), Drago 1,5 cm (600/300).
- Assedio in collina: dentro le mura è Montagna, gittata doppia per chi tira da lontano.
- Bot che difende migliorato.
- **Strade più economiche** (20 dicembre), solo nel moderno (Damamondo normale e Regni): ogni tratto costa 10.000 soldi,
  200 kg di ferro (prima 2 t) e 50 kg d'oro (prima 100). Le epoche restano come sono.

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

- FATTO (26 dicembre, deciso insieme): 🥾 la marcia in Battaglia. Se non si vedono nemici entro 6 cm si muove a blocchi di 10 con una
  mossa sola anche chi tira da lontano (non le macchine, non nell'Assedio, non nelle Battaglie storiche). Partite medie tra bot:
  moderno da 49 a 36 giri, Polvere da sparo da 80 a 66 (a tempo scaduto 4 su 12, prima quasi tutte).
- FATTO (26 dicembre, deciso insieme): nell'Assedio chi difende ha il 55% nella media e il 50% nella grande (prima 60%; piccola 70%).
  Media, nelle tre epoche: attacco 30, difesa 41 (prima 23-49); l'Antichità resta difficile per chi attacca (6-18).
  Grande: ancora attacco 1, difesa 23, ma 22 su 24 finiscono per tempo scaduto, spesso con chi attacca in grande vantaggio.
  La marcia nell'Assedio non serve (provata: 6-12).
- FATTO (26 dicembre, deciso insieme): l'Assedio grande dura 75 giri (prima 50; con la palude 100).
- FATTO (26 dicembre): i bot che attaccano nell'Assedio si bloccavano (41 truppe ferme contro 1). Ora, se non ci sono macchine da guerra,
  alle mura sparano tutti, e quando le macchine si ingorgano davanti a un ponte la più avanti ha la precedenza (unjam in js/bot.js).
  Misure coi bot corretti (attacco-difesa, tre epoche antiche insieme): piccola 53-19, media 32-40, grande 15-20 (prima 1-23).
  DA DECIDERE: la piccola è troppo facile per chi attacca; l'Antichità media resta 7-17.
- FATTO (26 dicembre, deciso insieme): l'Assedio moderno, con le truppe normali (Soldato, Carrarmato, Elicottero). Stesse regole e misure:
  barriere di cemento (3.000), posti di blocco (1.500), bunker (4.500) al posto di mura, porte, torri. Le truppe di Regni (Fante
  anticarro, Medico, Lanciarazzi, Contraerea...) arrivano quando esce Regni.
  DECISO (28 dicembre): niente missili dai bunker.
- FATTO (28 dicembre, deciso insieme): nell'Assedio moderno il bot che difende compra Elicotteri con circa metà dei punti e Soldati col
  resto, senza bunker in più. Misure (attacco-difesa): piccola 32-40 (col Carrarmato 53-19), media 42-6, grande 8-0. Nella media e nella
  grande nessun acquisto basta: gli Elicotteri sparano a 4 cm, i Soldati a 1,5 (3 nel bunker), e chi difende perde quasi tutti i Soldati nei
  primi 10 giri.
- FATTO (29 dicembre, deciso insieme): nell'Assedio moderno chi difende ha i suoi punti (piccola 60%, media 65%, grande 82%; le epoche
  antiche non cambiano: 70%, 55%, 50%), e gli Elicotteri e i Carrarmati del bot che difende danno la caccia agli Elicotteri nemici. Il bot
  spende il 60% dei punti in Elicotteri. Misure (attacco-difesa): piccola 71-73 (col 65% 56-88), media 28-20, grande 14-18.
- FATTO (29 dicembre): i turni dei bot nell'Assedio sono più veloci (il più lungo della grande da 8 a 1,5 secondi): chi vede chi si
  calcola una volta sola. Le mosse sono le stesse di prima.
- FATTO (29 dicembre): i bot chiudono le battaglie. Due nemici a un soffio dalla portata restavano fermi fino all'ultimo giro (il passo
  troppo corto veniva annullato): ora il passo corto vale se porta a tiro. Nella Battaglia, dopo 4 giri senza che nessuno perda vita, i bot
  si vanno a cercare (una zona a testa, dalle più vicine e verso il centro). E i turni della Battaglia grande sono più veloci.
- MISURE prima dell'uscita (29 dicembre, bot contro bot, coi bot corretti):
  - Battaglia (1° - 2° giocatore): pari. Piccola 23-25 normale, 17-31 Antichità (su altre 96 partite 52-44), 28-20 Medioevo, 24-24 Polvere;
    media 11-13 normale, 41-31 Antichità, 38-34 Medioevo, 16-8 Polvere. Della grande ci sono poche partite.
  - Assedio (attacco-difesa) coi punti di oggi: piccola 91-53 moderno (col 65% 73-71), 25-23 Antichità, 34-14 Medioevo, 42-6 Polvere;
    media 20-16 moderno, 10-26 Antichità, 19-17 Medioevo, 16-20 Polvere; grande 12-8 moderno.
  - FATTO (31 dicembre, deciso insieme), i punti di chi difende per epoca: piccola moderno 65%, Antichità 70%, Medioevo e Polvere 85%;
    media moderno 70%, Antichità 45%, Medioevo 55%, Polvere 60%; grande moderno 82%, Antichità 40% (mai meno), Medioevo 45%, Polvere 50%.
- FATTO (31 dicembre, deciso insieme): nella Battaglia (non nell'Assedio e nelle battaglie storiche) chi resta solo con truppe che non
  possono colpire ha perso (Mongolfiera, Mago). I bot fanno volare la Mongolfiera vicino ai Cannoni.
  Misure dopo (attacco-difesa): Polvere piccola 22-26, media 10-11, grande 6-6; Medioevo piccola 25-23; Antichità grande col 40% 7-13.
  Battaglia della Polvere (1° - 2°): media 12-8 senza tempo scaduto (prima 10 su 24), grande 4-2 con 3 su 6 a tempo scaduto.
- FATTO (31 dicembre, da una partita dell'utente: Antichità grande, mappa 2925, vinta in attacco al giro 34): i bot dell'Assedio.
  - Chi difende: se il nemico entra, le truppe più vicine alla piazza ci vanno, anche dalle torri (prima restavano lassù). Le macchine no.
  - Chi attacca: entrato e più forte di chi sta vicino alla piazza, ci manda le 6 truppe più vicine (prima girava per la città fino al
    tempo scaduto, anche con 15 truppe contro 1).
  - Il bot con l'esercito dell'utente vinceva 1 volta su 8 sulla stessa mappa: contava come giocava lui (Catapulte sulla collina
    davanti alle mura, 8 cm invece di 4). La regola delle colline resta, ora è scritta nelle regole.
  - Misure dopo (attacco-difesa): piccola 26-22 moderno, 28-20 Antichità, 24-24 Medioevo, 23-25 Polvere; media 13-7, 10-10, 12-8, 15-5;
    grande 9-3, 4-8, 7-5, 7-5.
  - Deciso insieme: nella media chi difende sale di 5 punti nel moderno (dal 65% al 70%: da 28-16 a 23-21) e nella Polvere (dal 55% al
    60%: da 29-15 a 20-24), perché adesso il bot che attacca sa prendere la piazza.
- FATTO (31 dicembre, deciso insieme): **Battaglia e Assedio sono aperti a tutti**, in locale e nel Multiplayer, senza Laboratorio.
  - Le regole sono nel menu Regole, in regole.html (anche nell'indice) e nei file per le AI.
  - La prima volta un riquadro di 4 righe dice come si compra, come si schiera e come si vince (`js/aiuto.js`); si vede una volta sola
    per la Battaglia e una per l'Assedio, poi le righe restano nella scheda Aiuto della partita.
  - Restano nel Laboratorio: Regni, guerra e pace, Storia, mappa nuova e battaglie storiche (a febbraio). Niente trofei per ora.
  - Manca: la lettera nella Posta con la foto, dopo che l'utente ha provato una Battaglia e un Assedio dal telefono.
- FATTO (31 dicembre): le regole di Battaglia e Assedio riscritte, più corte e in ordine di gioco (compri, ti schieri, combatti, vinci).
  Sono anche sul sito (vedi l'apertura, qui sotto).
- FATTO (26 dicembre): mentre giocano solo i bot, il pulsante «Pausa» veniva rifatto a ogni mossa (ogni 0,4 secondi) e qualche tocco andava
  perso. Ora resta lo stesso pulsante e cambia solo il messaggio.
- DECISO (26 dicembre): la cavalleria resta com'è (al giocatore piace e la usa). Gli eserciti pronti si rimettono più avanti, con le
  battaglie storiche.
- FATTO (26 dicembre, deciso insieme): il bilanciamento di Battaglia.
  - Catapulta, Trabucco e Cannone: al massimo una ogni 50 punti (1 piccola, 2 media, 4 grande); sulle colline niente gittata
    doppia. Prima 4 macchine vincevano 9 volte su 10. Non vale nell'Assedio e nelle Battaglie storiche.
  - I bot Normale e Difficile si radunano fuori tiro e caricano insieme (il Facile no): battono i bot di prima circa 6 volte
    su 10, nel Medioevo 8.
  - La cavalleria fa danno doppio a chi tira da lontano e alle macchine (anche nell'Assedio, non contro il quadrato). Resta debole:
    un esercito con metà dei punti in cavalleria perde quasi sempre (2 punti invece di 3-4 non bastano). (26 dicembre: resta così.)
  - No al limite degli Elicotteri e no a più punti per chi difende. Nell'Assedio chi attacca non ha punti extra oltre a quelli
    (controllato: 50 contro 35 nella piccola, 40 a chi difende in pianura).
- FATTO (26 dicembre, idea del giocatore): 🛣️ «Sposta lungo le strade» è un pannello suo: «Manda da qui» o «Porta qui» (anche
  da tutti in un colpo), filtri (Città, Miniere, Altri, e ogni minerale), Miniere col colore del Banco, quanto (tutto o metà).
- FATTO (26 dicembre): le strade conquistate restano, in tutte le modalità con le strade. La strada è di chi ha tutti e due gli
  edifici; se sono di due giocatori è grigia e non la usa nessuno. Sparisce solo con l'edificio o il ponte distrutto.
- FATTO (26 dicembre): Caccia ed Elicotteri nell'hangar della Portaerei si riparano del 10% a giro, come in un Aeroporto.
- FATTO (26 dicembre, idee del giocatore): le città si leggono col loro nome anche quando l'ha fatto il gioco (fumetto, pannello, Banco,
  strade, coloni, notizie; un solo punto: DM.siteNick in js/game.js); nel negozio c'è 🔎 la ricerca (per nome o per gruppo).
- FATTO (26 dicembre, idea del giocatore): il Lanciarazzi multiplo mostra la gittata come un mortaio: due cerchi, e quello in mezzo
  (sotto 1,5 cm) è dove non può sparare. Si vede appena lo scegli e, più marcato, quando premi Spara; anche dentro l'assedio.
- FATTO (26 dicembre): le mezze tonnellate delle Miniere di Regni si leggono in kg («400 kg», prima «0 t»).
- NUOVO: Battaglia, chi tira da lontano e chi vola vince troppo (bot contro bot: il Difensivo vince quasi sempre,
  l'Assalto perde quasi sempre, l'Assalto aereo di Damamondo 18-0). Capire se è il bot (attacca a ondate?) o le regole,
  prima di rimettere gli eserciti pronti.
  Provato: il bot ora carica tutto insieme quando i nemici che tirano da lontano sono vicini, ma non basta.
  Il problema sono le regole: un Balestriere costa 1 punto come un Fante ma vale molto di più
  (50 Fanti contro 50 Balestrieri: 0-12; 16 Cavalieri contro 48 Balestrieri: 0-12).
  Deciso di provare il Balestriere a 2 punti, ma prima misurato: non serve (anche 50 Fanti contro 25 Balestrieri: 0-12),
  quindi NON messo. Trovato invece un difetto del bot: chi combatte corpo a corpo si fermava 1,2 cm dal nemico
  e non colpiva mai (ora va dritto negli ultimi passi e colpisce). Il problema vero: con 10 mosse per turno
  e 20 Fanti, metà dei Fanti non si muove mai; i Balestrieri sparano senza muoversi.
  FATTO la «carica» (deciso insieme): nel gruppo, chi combatte corpo a corpo (anche la cavalleria, non le macchine), vicino
  (entro 1 cm), fino a 10, si muove con UNA mossa; la strada è lunga al massimo quanto la velocità in pianura del più lento.
  Non nell'Assedio. Anche i bot caricano. Termopili: Persiani 6, Greci 2 (prima 5-3), i Persiani si muovono quasi tutti.
  MA i Fanti perdono ancora sempre contro i Balestrieri (50 contro 25: 0-12; 12 Cavalieri contro 48 Balestrieri: 0-12).
  Il motivo vero: i Balestrieri sono più veloci dei Fanti (1,5 contro 1,2) e ogni turno arretrano di un passo e sparano;
  i Fanti non li raggiungono mai. Provata la carica che corre (×1,5): quasi niente (1-11). DA DECIDERE una regola su chi
  tira da lontano (per esempio: chi si muove spara meno lontano o a metà danno; chi ha un nemico addosso non spara).
  Provato (solo nelle prove, il gioco non cambia) il Fante più veloce: a 1,5 i 50 Fanti battono 25 Balestrieri 9-3,
  ma a parità di numero vincono ancora i Balestrieri (50-50: 2-10; 30-30: 0-12); a 1,8 come a 1,5.
  DECISO: il Fante del Medioevo va a 1,5 dappertutto (come il Balestriere, anche negli altri biomi);
  il Balestriere costa 2 punti solo in Battaglia e Assedio. La carica: entro 1 cm (non 2). Regole rifatte.

## Prossimi passi, in ordine
1. Finire la Battaglia: FATTO numero di giri (Pochi, Normali, Tanti, Senza limite) e «📍 Schiera da solo».
   Eserciti pronti: decisi ma tolti per ora (vedi sotto), da rimettere quando la Battaglia è equilibrata. FATTO: Battaglia e Assedio online (col Laboratorio di chi crea la stanza).
   La ritirata: solo se Battaglia e Assedio entrano in Damamondo Regni.
   FATTO: ⏱️ tempo per turno online (Nessuno, 1, 2, 5 minuti; all'inizio 2): lo conta il telefono del capo; allo scadere
   il turno passa (le mosse fatte restano); per schierare il tempo è doppio e chi non ha schierato si schiera da solo.
2. Battaglie storiche: Termopili, Zama, Campaldino, Waterloo; Lepanto e Invincibile Armata per ultime (sul mare).
   FATTO le Termopili (js/historic.js, solo Laboratorio): campo 40 × 28 disegnato a mano (mare, rupi che non si passano,
   tre porte, muro dei Focesi con la porta dei Greci, l'Asopo con 2 ponti, il sentiero di Anopea che si apre ai Persiani
   al giro 8). Persiani 76 truppe (36 Arcieri, 24 Spadaccini di cui 10 Immortali, 10 Legionari, 6 Cavalieri), Greci 33.
   Vittoria: i Greci tenendo fino al giro 40; i Persiani con 15 truppe oltre la Porta di levante o eliminando i Greci.
   Racconto all'inizio, «📜 la storia vera» alla fine. Nella Macchina del tempo con due filtri (Tipo ed Epoca),
   anche online (ognuno sceglie la sua parte). Bot contro bot (8 partite): Persiani 5, Greci 3, sempre all'ultimo.
   Nomi delle truppe: quelli normali dell'Antichità.
   FATTO Zama (202 a.C.): pianura 40 × 28 con colline basse agli angoli. Romani 50 truppe (10 Veliti = Arcieri,
   30 Legionari in manipoli con 3 corridoi, 4 + 6 Cavalieri di Lelio e Massinissa), Cartaginesi 51 (3 Elefanti davanti
   ai corridoi, mercenari, Cartaginesi, 12 veterani, 3 + 3 Cavalieri). Vittoria normale della Battaglia.
   🎺 Le trombe (DECISO: 5 colpi, solo a Zama): ogni colpo dei Romani spaventa l'Elefante; al 5º va in panico per 2 giri,
   non obbedisce e all'inizio del turno cartaginese scappa 2,5 cm verso est travolgendo chi trova (400 danni, anche ai
   Cartaginesi). Al massimo 2 panici per Elefante. Bot contro bot: senza trombe Cartaginesi 6-0; panico senza limite
   Romani 6-0; una volta sola 2-12; al massimo 2 volte 8-8 (16 partite).
   FATTO Waterloo (18 giugno 1815, Polvere da sparo): Francesi a ovest (40 Moschettieri, 10 Granatieri = la Guardia,
   12 Ussari, 6 Cannoni), Alleati a est dietro la cresta di Mont-Saint-Jean e nelle 3 fattorie con le mura (Hougoumont,
   La Haye Sainte, Papelotte; porta degli Alleati), 2 Cannoni sulla cresta. Regole: la cresta è bassa (niente gittata
   doppia), 🌧️ fango nei primi 3 giri (Cannoni fermi, cavalleria a metà e senza carica), 🥁 colonne francesi (i
   Moschettieri francesi vicini si muovono come nella carica), Prussiani al giro 24 dal bosco di Paris (20 Mo, 4 Us,
   2 Cn, degli Alleati), «La Garde recule!» (senza Guardia vincono gli Alleati), Francesi vincono con 10 truppe oltre
   la linea gialla. Bot contro bot: Francesi circa 1 su 4 (senza colonne e con 4 Cannoni alleati: sempre Alleati).
   Da fare più avanti: Campaldino, poi quelle sul mare. Idea: un terreno «Collina» solo per le Battaglie (più dolce
   della Montagna, disegnato verde).
4. Assedio più immersivo: vedi la sezione «Idea: l'Assedio più immersivo» qui sotto. FATTO: truppe sulle torri,
   torri in più, scale, torre d'assedio e petardo (Polvere). Fossato e ponte levatoio: insieme alla città da costruire.
   Aspetto, suoni e racconto: nella chat apposta per il design (vedi «L'aspetto del gioco» in fondo).
5. Assedi storici: Troia, Siracusa, Alesia, Gerusalemme 1099, Orléans, Vienna, Costantinopoli.
   Ordine deciso: Gerusalemme → Costantinopoli → Vienna → Troia.
   FATTO Gerusalemme 1099 (js/historic.js, tipo «assedio», solo Laboratorio): le mura disegnate a mano (un poligono, porte
   e torri coi nomi; la Torre di Davide con 9.000 di vita), la valle del Cedron (rupi), la valle di Hinnom (pendio), il Monte Sion.
   59 Crociati contro 30 Fatimidi, 30 giri (arriva l'esercito egiziano). Si vince solo tenendo la piazza del Santo Sepolcro.
   Al giro 10 due Torri d'assedio (6.000 di vita) ai campi di Goffredo e Raimondo; il fuoco greco (ferma la torre 1 giro,
   il giro dopo non riprende fuoco). Bot contro bot: i Crociati vincono circa 6 volte su 10, quasi sempre agli ultimi giri.
   FATTO Costantinopoli 1453 (Medioevo + Arcieri, Cannoni e Grande Bombarda presi in prestito): le mura di Teodosio
   (fossato, muro esterno, muro interno più forte: vita 7.500, torri 9.000). Regole: Grande Bombarda un giro sì e uno no;
   al giro 12 le navi sbarcano 6 Arcieri (senza Cannoni) sulla riva del Corno d'Oro; la Kerkoporta aperta in un giro
   segreto tra il 15 e il 25; se muore Giustiniani i 6 Balestrieri genovesi si ritirano. Bot: i cannoni tirano prima
   alle mura, la fanteria aspetta fuori tiro finché non c'è un varco. Tra bot circa 2 vittorie ottomane su 3, tardi.
   Idea da decidere: le riparazioni notturne delle mura (per i Bizantini).
   FATTO Vienna 1683 (Polvere da sparo, senza prestiti): fortezza a stella di 8 bastioni, fossato asciutto, rivellino
   davanti alla Porta del Castello, Danubio, Kahlenberg, colline per le batterie ottomane (gittata doppia), tenda di Kara
   Mustafa. Ottomani 58 (30 Moschettieri, 12 Ussari, 6 Granatieri, 4 Cannoni, 6 Petardieri), Viennesi 25 (16
   Moschettieri, 4 Granatieri, 4 Cannoni: 2 sulle punte dei bastioni dell'attacco e 2 di riserva in città, Starhemberg =
   un Ussaro normale). Le mine (3 turni fermo accanto al muro, il pezzo salta, 150 di danno entro 1,2 cm; visibili; un
   Viennese dentro le mura entro 1 cm la trova), Sobieski al giro 28 dal Kahlenberg (12 Ussari alati, 10 Moschettieri,
   2 Cannoni, gli Ussari alati caricano insieme), la vittoria (Santo Stefano 2 turni / giro 40 / la tenda di Kara
   Mustafa). Bot: la fanteria ottomana aspetta che i cannoni aprano una breccia, poi va dritta a Santo Stefano; i
   Viennesi in città si riparano a est e difendono la piazza. Tra bot circa metà e metà, quasi sempre dopo Sobieski.
   Niente dissenteria, niente Tartari.
   Le scritte dei posti (in tutte le battaglie storiche) si disegnano sopra muri e truppe; «Santo Stefano» sta sopra
   il cerchio della piazza (16 dicembre).
   Assedio (deciso): sulle torri salgono anche le macchine da guerra (gittata doppia come le truppe; non l'Ariete);
   nello schieramento chi difende mette una truppa direttamente su una torre libera toccandola.
6. La Storia (Aprile): vedi la sezione «Idea: la Storia» qui sotto.
7. Due libri delle regole.
8. Damamondo Regni (esce per tutti **verso maggio 2027**; vedi «Il piano di Regni»). Idee raccolte: biomi marini, cibo, stagioni, forme di governo, religioni, culture, commercio, dinastie, lingue, video.

## I biomi delle mappe nuove (deciso il 17 dicembre, generatore 6)
Meno biomi lenti, più posto per le città. Su 20 mappe, quanta terra ha ogni bioma (prima → adesso):

| Bioma | Prima | Adesso |
|---|---|---|
| Alta montagna | 17% | 9% |
| Banchisa | 16% | 12,5% |
| Montagna | 16% | 15% |
| Pianura | 16% | 29,5% |
| Palude | 10% | 4% |
| Giungla | 8% | 6% |
| Glaciale | 6% | 7,5% |
| Tundra | 6% | 8% |
| Deserto | 5% | 6,5% |

- Vale per tutte le modalità, nelle partite nuove (generatore 6, i numeri sono in `DM.GEN6` in js/map.js).
- Le partite salvate tengono la loro mappa; gli scenari restano col generatore 5; le mappe segrete non cambiano.
- La mappa del simbolo (il 6 e il 999999999999999) e lo sfondo del menu restano col generatore 5, uguali all'icona.

## Altro
- I file per le AI (llms.txt, llms-full.txt) si rifanno da soli con `npm run pagine`. Il 16 dicembre: in llms.txt la
  modalità normale si chiama «la modalità normale» (prima «la modalità di sempre»: le AI la chiamavano Classico), il
  Classico ha le sue differenze scritte chiare. Il 🧪 Laboratorio resta segreto: non va scritto nei file per le AI.
- Le lingue: un aggiornamento al mese.
- Uscite a ritmo (Gennaio = Battaglia e Assedio).
  DECISO (29 dicembre), il piano di gennaio: escono insieme Battaglia e Assedio, in Damamondo, Antichità, Medioevo e Polvere da sparo, in
  tutte e tre le grandezze. Restano nel Laboratorio Regni, guerra e pace, Storia e mappa nuova; le battaglie storiche escono a febbraio.
  Niente trofei per ora. I passi: 1) ultimo controllo dell'equilibrio (fatto, i punti si decidono insieme); 2) regole riscritte, più corte e
  in ordine di gioco (fatto); 3) apertura per tutti, in Nuova partita e online (prima ci vuole l'ok del giocatore); 4) un aiuto la prima volta;
  5) lettera nella Posta, sito e file per le AI; 6) prova col Laboratorio spento, poi il giocatore gioca una Battaglia e un Assedio dal
  telefono, e solo dopo si pubblica.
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

## Idea: l'Assedio più immersivo (idee raccolte il 12 dicembre)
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

Deciso e FATTO (16 dicembre), punti 1 e 2 insieme:
- Torri in più: chi difende le fa nello schieramento su un pezzo di muro, 3 punti l'una, senza un massimo.
- Una truppa a piedi per torre, gittata doppia (non si somma alla collina); da fuori metà danno, il corpo a corpo
  da sotto non arriva (solo dalla scala o da dentro le mura). Salire e scendere costano una mossa.
- Torre distrutta: chi c'è sopra cade dentro le mura e perde metà della vita.
- Scale: fanteria di chi attacca entro 0,8 cm dal muro; prende mossa e sparo del turno, scoperta; il turno dopo scavalca.
- Torre d'assedio: solo chi attacca, 6 punti, vita 3.000, lenta come l'Ariete, 6 truppe a piedi; attaccata alle mura
  le fa scendere dentro la città.
- Bot contro bot (168 assedi): chi attacca vince il 60% (prima il 63%); nelle città medie il 37% (prima il 54%).
- Fame e città da costruire: si fanno nell'Assedio dopo, quando avremo deciso come funzionano in Damamondo Regni.
- Petardo (FATTO 16 dicembre): il Petardiere (solo Polvere da sparo, chi attacca, 3 punti, vita 120) lo attacca a una
  porta (mossa e sparo); se chi difende lo uccide nel suo turno non scoppia; al turno dopo si accende la miccia e alla
  fine di quel turno la porta salta (100 di danno a chi è entro 1 cm, di tutti e due). Solo le porte.
- Fossato e ponte levatoio: si fanno insieme alla città da costruire.

## L'aspetto del gioco (chat del design: disegni, colori, schermate)
Lavora sul ramo claude/optimistic-cannon-x7k1mh. Cambia solo come si vede il gioco, non le regole.

Assedio, primo giro (FATTO 16 dicembre, approvato e salvato su GitHub):
- File nuovo js/siegeart.js: solo disegno. In siege.js un solo ritocco: DM.siegeWallPlan, la pianta delle mura
  com'era all'inizio (le regole non cambiano).
- Crepe: un pezzo di muro, porta o torre sotto 3/4 della vita ha 1 crepa, sotto metà 2 (e i primi sassi ai piedi),
  sotto un quarto 3 e manca un pezzo del bordo. Le porte hanno crepe e schegge di legno.
- La breccia resta: dove un pezzo è crollato restano i due monconi, i sassi sparsi e la terra annerita; della porta
  anche le assi spezzate; della torre più macerie. Si ricava dalla pianta, quindi resta anche dopo un salvataggio e online.
- Fuoco e fumo: brucia la porta sotto il 60% (è di legno), il muro e la torre sotto il 30%; dalla breccia sale un filo
  di fumo (dalla porta saltata ancora fiamme). La città: un fuoco in più ogni 11% di vita persa (al massimo 8),
  e se è distrutta un grande incendio.
- Bandiere: su ogni torre, col colore di chi difende; quella grande della piazza (accanto alla città) prende il colore
  di chi attacca appena lui tiene la piazza; se la città cade, tutte col colore di chi ha vinto.
- Fiamme, fumo e bandiere si muovono (sul canvas delle animazioni); con le animazioni spente si disegnano ferme.

Assedio, secondo giro (FATTO 16 dicembre, approvato e salvato su GitHub):
- Il crollo animato (js/fx.js): quando un pezzo di muro, porta o torre cade, trema, affonda e sparisce in una nuvola
  di polvere; i sassi (della porta le assi) volano dai due lati; lo schermo trema un po' (di più per una torre).
  Vale anche per i muri del gioco Classico. DECISO: il crollo e i suoni dei muri (colpo e crollo) valgono dappertutto,
  non solo nell'Assedio del Laboratorio.
  Corretto (23 dicembre): online e dopo «Annulla» a ogni mossa crollavano (animazione e suono) tutti i muri; ora i muri
  si riconoscono dal numero e crolla solo quello caduto davvero.
  Lo stesso per ponti e strade: online ripartiva l'animazione di tutti; ora si riconoscono da dove stanno.
- La scala: una scala di legno vera dalla truppa fino in cima al muro.
- La scala rifatta (approvata): si disegna SOPRA la pedina (un po' trasparente, col bordo scuro),
  da fuori fino a dentro le mura, grande quanto la pedina; tolto il segno 🪜 (ripeteva la stessa cosa).
- La torre d'assedio: un disegno nuovo (torre di assi con i merli, il ponte alzato e le ruote); quando tocca le mura
  si vede il ponte abbassato di assi tra la torre e il muro.
- Il Petardiere: un disegno nuovo (col tricorno e il petardo nero con la miccia accesa).
- La città con le case vere dentro le mura: DECISO di aspettare. Si disegna quando la «città da costruire» sarà nelle
  regole (case, strade, campi, granaio, pozzo, caserma), così il disegno segue come funziona davvero.

Assedio, i suoni (FATTO 16 dicembre, approvati e salvati su GitHub; i preferiti: i crolli). Fatti dal browser come gli altri (js/sfx.js):
- Colpo sul muro: un tonfo sordo con la polvere; sulla porta: una botta di legno che rimbomba.
- Il muro che crolla: botta, rombo e sassi che rotolano (la torre più forte); la porta che si spacca: schiocco e assi.
- Il petardo: ora si vede e si sente lo scoppio sulla porta (prima il gioco lo segnava ma le animazioni non lo usavano).
- Il corno di guerra quando finisce lo schieramento e comincia l'assedio.
- Le campane a martello quando chi attacca arriva a tenere la piazza; a festa, più lente, quando la città cade.
- Idea per dopo: una musica apposta per l'assedio; il crepitio del fuoco.

Ridisegno di tutto il gioco (deciso il 16 dicembre): si parte dalla scelta del kit, che dà lo stile (schede col disegno
e poche righe chiare); poi il negozio con lo stesso stile, poi le altre schermate.
- Scelta del kit (FATTO 16 dicembre, versione B scelta tra due anteprime; salvato su GitHub dopo l'anteprima nel gioco):
  file nuovo js/kitcards.js. Cinque riquadri col disegno (la città nello stile del kit e, nel tondo, una sua truppa;
  nelle epoche antiche la truppa di quell'epoca), si tocca un riquadro e sotto compare la sua scheda (una frase e
  le cose con cui si comincia, con le icone); il pulsante «Scegli …» resta sempre in vista. Il riquadro in basso
  diventa grande mentre si sceglie. Zombie e Classico (un kit solo) restano come prima.
  Attenzione: i disegni sono anche gli stili che si vincono coi trofei dei kit (da cambiare se confonde).
- Il resto del gioco (FATTO 23 dicembre, a mano libera: le regole e i comandi non sono cambiati):
  - **Tre colori, un compito ciascuno:** l'oro è quello che si preme, il blu mare è quello che è scelto o acceso, il resto
    è pannello e testo. I pulsanti hanno uno spessore e quando li premi scendono. Vale anche per le schermate future.
  - **Il carattere dei titoli** è Changa One (fonts/, licenza libera, sta nel telefono: funziona senza internet). I testi
    restano col carattere del telefono.
  - **Lo sfondo del menu è una partita vera** giocata dai bot (img/menu-alto.webp e menu-largo.webp, si rifà con
    `node tools/make-menu-bg.js`). Sopra ci sono la stella dell'icona e il titolo.
  - **La mappa:** disegnata tre volte più fine, con le linee del mare attorno alle coste come nelle carte nautiche.
    I territori hanno il bordo pieno e morbido; le regole guardano sempre le caselle di prima.
    I confini tra i biomi sono linee lisce, anche nelle mappe premio del Classico (a matita e pergamena).
    DECISO (23 dicembre): per adesso niente sfumatura di colore tra un bioma e l'altro. Provata in foto, leggera e forte:
    sul confine si capisce meno in che bioma sta una truppa.
  - **Il negozio:** il disegno di ogni truppa, poi vita, danno, gittata e velocità, poi i costi.
  - **Il fumetto** di truppe ed edifici ha la barra della vita.
  - **Le partite salvate** hanno il ritratto della mappa (js/minimap.js): sta solo nel telefono, al massimo uno ogni 20 secondi.
  - **La fine della partita** (deciso e fatto il 23 dicembre, js/finale.js) ha una schermata sua, in tutte le modalità tranne
    il tutorial (lì parla il Generale):
    - la festa: la mappa si allontana dalla Capitale di chi ha vinto, coriandoli del suo colore, il nome in grande.
      Se vincono gli zombi: niente coriandoli, sfondo verde e le ondate superate;
    - il film (js/film.js): i territori che crescono e si restringono, turno per turno, e le Capitali che cadono. Dura tra i 5
      e i 13 secondi e si può rivedere. È registrato a parte, in questo telefono: nei salvataggi, nei file e online non c'è.
      Una partita cominciata prima del 23 dicembre, o aperta da un file, ha solo i turni giocati da lì in poi.
      In Battaglia non c'è (non ci sono territori): al suo posto le truppe rimaste sulla mappa;
    - la classifica: prima chi ha vinto, poi chi ha più terra (in Battaglia chi ha più punti in campo), in fondo gli eliminati;
    - la foto da mandare: col menu di condivisione del telefono, o scaricata.
    «Mappa» la chiude e si guarda la mappa come prima; «Schermata finale» nel riquadro la riapre. Con le animazioni spente
    è tutto fermo e il film parte solo se lo tocchi.
  - **Nuova partita:** «Inizia» resta sempre in vista in basso. Nelle Regole c'è «↑ Indice» per tornare su.
  - **Il kit:** sugli schermi bassi i cinque riquadri stanno su una riga e il riquadro non copre più la barra col ☰.
  - **Telefono in orizzontale:** titolo a sinistra e pulsanti a destra, tutto in uno schermo.
  - Stessa grafica per regole.html, l'immagine del link (anteprima.png), le icone e la pagina leoj0i.github.io.

## Idea: la Storia (decisa insieme il 13-15 dicembre, da fare nel 🧪 Laboratorio)
Il racconto della partita, scritto come un libro di storia, con i nomi che il giocatore dà a stati, città, edifici.
Esempio dell'idea del giocatore: «Durante una notte scura l'Impero di Venx fu attaccato da… e dovette ritirarsi sulle
montagne… dopo quasi un anno la capitale riuscì a sopravvivere con poco cibo… doveva solo riprendersi ciò che era suo…»

Deciso:
- Nel Damamondo normale e nel Classico (non cambia le regole, racconta soltanto); interruttore «📜 Scrivi la storia»
  in Nuova partita. Non nello Zombie (si gioca da soli contro le ondate), non in Battaglia e Assedio (lì una partita è un
  giorno solo e c'è già il loro racconto: l'introduzione, i messaggi, «📜 la storia vera»). (Deciso il 16 dicembre.) Separata da Regni e fatta prima: in Regni poi diventa più ricca (carestie, inverni, rivolte, re).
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
4. I giri diventano tempo vero: 1 giro = mezzo mese (circa 15 giorni), uguale nel normale, nel Classico e in Regni
   («nella seconda metà di marzo»; 6 giri = una stagione, 24 giri = un anno). La partita comincia a marzo dell'anno 1.
   Nella Macchina del tempo resta 1 giro = 3 mesi (le date e le notizie sono quelle vere). (Deciso il 16 dicembre;
   prima era 1 giro = 1 stagione.)

Le guerre (deciso il 16 dicembre, prima nel 🧪 Laboratorio, nel normale e nel Classico, non nello Zombie):
- All'inizio della partita nessuno è in guerra: bisogna dichiararla (un bottone, vale subito). Finché non c'è guerra due
  stati non possono spararsi, conquistarsi o entrare negli edifici l'uno dell'altro. Attaccare un alleato o rompere la
  pace senza dichiarare guerra non si può.
- La pace (un trattato) si fa solo se tutti e due accettano. Anche le alleanze sono trattati.
- I bot dichiarano guerra a tutti al primo giro e non accettano la pace (come già non accettano le alleanze).
- **In 👑 Regni no (FATTO il 23 dicembre, js/pace.js):** i bot cominciano in pace con tutti.
  - Dal giro 12 (Facile 18, Difficile 8) un bot può dichiarare guerra a **un vicino alla volta** (città entro 25 cm; più
    lontano solo se vicino non c'è nessuno), 20% a giro. Sceglie chi è vicino e debole: all'inizio vuole 1,4 volte la sua
    forza, poi si accontenta sempre di meno (mai sotto 0,7). La forza = truppe che combattono, città e un quarto dei soldi.
  - Accetta la pace dopo almeno 4 giri di guerra se sta perdendo (forza sotto 0,8), se combatte con più stati (sotto 1,1)
    o se la guerra dura da 12 giri e non è molto più forte (sotto 1,5). Se dice di no spiega il perché.
  - Quando perde di brutto (sotto la metà) la pace la propone lui. Dopo la pace non ti attacca per 10 giri.
  - **Alleanze coi bot (DECISE e FATTE il 26 dicembre, js/botallea.js):**
    - Accetta subito: nemico in comune, o un vicino 2,5 volte più forte di lui. Indeciso (è in guerra e tu no, o un vicino 1,6 volte
      più forte): chiede soldi (10.000-30.000, passano subito), minerali (quelli che hai o che scavi; si scaricano in un suo
      edificio qualsiasi entro 12 giri, anche in più viaggi: il Deposito non serve) o di entrare nella sua guerra.
    - Dice di no: siete in guerra, l'hai tradito, sei 3 volte più forte (o troppo debole), non gli serve. Dice sempre il perché.
    - Da alleato: se qualcuno ti dichiara guerra entra in guerra entro 2 giri (se ha almeno metà della forza del nemico) e manda le
      truppe contro i nemici entro 5 cm dalle tue città. Se la guerra la dichiari tu non è obbligato.
    - Quando è nei guai propone lui l'alleanza (al massimo ogni 12 giri allo stesso stato); i bot si alleano anche tra loro.
    - Se non gli serve più (dopo almeno 15 giri) avvisa e va via 3 giri dopo. Un'alleanza coi bot è in due; con almeno 5
      stati in gioco può arrivare a 3 (deciso il 26 dicembre: ne restano fuori almeno 2, e deve andare bene al bot che c'è già).
    - Tradimento = lasciarlo mentre è in guerra, o dichiarargli guerra entro 10 giri dall'uscita: 40 giri senza alleanza con lui, e
      gli altri bot si fidano di meno. Uscire quando è in pace non è un tradimento.
    - Se restano solo alleati il bot accetta di vincere insieme (due bot alleati rimasti soli vincono).
    - Misurato: con 4 bot in 60-80 giri nascono 2-3 alleanze. Idea per dopo: i matrimoni tra famiglie reali.
- Una guerra comincia con la dichiarazione e finisce quando uno viene eliminato o con la pace (o un'alleanza).
- I nomi: il gioco mette subito un nome (alla guerra, alla pace, all'alleanza, per esempio con le città: «La guerra di
  Porto Ventoso», «La pace di Altavalle», «Il patto di Altavalle»); chi ha vinto (o chi ha firmato) può cambiarlo quando
  vuole dalla Storia. Online la partita non aspetta nessuno. Il nome della guerra diventa il titolo del capitolo.
- Cambia le regole: quando esce dal Laboratorio va nel regolamento.
- FATTO (16 dicembre, 🧪 Laboratorio): in Nuova partita «🧪 Guerra e pace» (Sì/No, anche online col Laboratorio del capo;
  non nello Zombie, nella Macchina del tempo, in Battaglia e Assedio). Nella Capitale, sotto «Altro», il riquadro «⚔️ Guerra
  e pace»: con chi sei in guerra e in pace, «Dichiara guerra» (chiede conferma) e «Proponi la pace». Senza guerra non si
  spara, non si bombarda, non si conquista, niente arrembaggio e le mine non scoppiano. Un'alleanza finisce la guerra;
  chi esce da un'alleanza è in pace. I nomi delle guerre e delle paci arrivano con la Storia.

FATTO, passi 1 e 3 (16 dicembre, 🧪 Laboratorio): in Nuova partita «🧪 📜 Scrivi la storia» (Sì/No, anche online col
Laboratorio del capo; non nello Zombie, nella Macchina del tempo, in Battaglia e Assedio). Il gioco registra: l'inizio
(gli stati e le capitali), le città fondate, prese, distrutte, la nuova capitale, l'inizio delle guerre (con 🧪 Guerra e
pace la dichiarazione; senza, il primo colpo tra due stati), le battaglie (almeno 3 truppe perse in un turno; tante di
fila diventano «una lunga serie di battaglie»), alleanze, uscite dalle alleanze, paci, gli stati sconfitti, la vittoria.
Le città senza nome prendono un nome inventato (Altavalle, Roccasole; sul mare «Porto …»); se il giocatore ha dato un
nome si usa il suo. Il racconto: un capitolo per ogni anno («Il primo anno», «Il secondo anno»…; deciso il 16 dicembre, meglio di un
capitolo per guerra perché con tanti stati le guerre si accavallano), date a mezzo mese, «Passò più di un anno senza
grandi fatti». Ogni guerra ha un nome: la prima città presa o distrutta, se no la capitale di chi è attaccato (un nome
già usato da un'altra guerra non si riusa; tra gli stessi due stati «la seconda guerra di…»); la fine la ripete
(«Generale Rosso vinse la guerra di Altaquercia»).
Si legge col bottone 📜 in alto e alla fine («📜 Leggi la storia della partita»); si salva con la partita.
FATTO anche il passo 2 (16 dicembre), gli episodi: l'assedio (almeno 3 truppe nemiche, più dei difensori, entro 2,5
dalla città per almeno 4 giri = 2 mesi; «Ancora una volta … fu assediata»), la città che resiste (gli assedianti se ne
vanno: «resistette per 9 mesi»), la città che cade dopo l'assedio («Dopo 3 mesi di assedio, … cadde»), la riconquista
(una città che era già stata sua), la ritirata dopo una battaglia persa (le truppe rimaste si allontanano: verso una
sua città, oltre il fiume, verso le montagne, nelle paludi, nella giungla, nel deserto…). I bot quasi non si ritirano:
le ritirate escono soprattutto con le persone.
FATTO anche i nomi (16 dicembre, deciso insieme): guerre, paci, alleanze e battaglie hanno un nome del gioco («La guerra
di Altaquercia», «La pace di Roccasole», «Il patto di Fonteverde», «La battaglia del fiume»: la città più vicina, se no il
fiume o il bioma; «La seconda battaglia di…»). Si cambia dalla finestra 📜, riquadro «✏️ I nomi», nel proprio turno:
- una guerra finita con uno stato eliminato: decide da solo chi ha vinto;
- una guerra in corso o finita con la pace: si vota tra chi la combatte (i due stati e i loro alleati); arriva la
  richiesta come per le alleanze; chi propone conta come sì; passa se dice di sì più della metà (in due: tutti e due;
  2 contro 2 non basta); una proposta alla volta, la nuova toglie la vecchia;
- paci e alleanze: votano chi le ha firmate; battaglie: decide da solo chi l'ha vinta;
- i bot non votano (se l'unica persona sei tu, decidi da solo); gli stati eliminati non votano;
- a partita finita (non online) chi ha vinto può ancora cambiare i nomi delle sue vittorie;
- un nome nuovo lo sanno tutti (notizia 📜); stesso filtro delle parolacce dei nomi degli stati; fino a 40 lettere.
Le regole (16 dicembre): nel Regolamento, solo col Laboratorio acceso, i capitoli «⚔️ Guerra e pace 🧪» (G.1-G.6) e
«📜 La Storia 🧪» (T.1-T.7); mai in regole.html, llms.txt e llms-full.txt (c'è una prova che lo controlla).
Nel racconto: «scoppiava la Guerra delle Paludi», «la guerra «Tempesta»» se il nome non dice cos'è.
Gli eroi (FATTO il 16 dicembre): una truppa diventa eroe se abbatte almeno 5 truppe nemiche, se è l'unica a difendere
una città assediata che resiste, o se è la più vicina quando si prende una capitale. Nome a caso secondo l'epoca (le
persone nome e cognome, nel Medioevo «da» un posto; niente truppe donne, deciso il 16 dicembre; i mezzi un nome di battaglia
come «Tuono»). Si vede toccando la truppa (⭐) e nella Storia; se viene abbattuto «cadde in battaglia». Nessun effetto
sul gioco. Regola T.7. In una partita coi bot vengono 3-6 eroi. Se cade subito dopo la frase che lo racconta:
«Ma poco dopo cadde in battaglia» (navi «fu affondata», elicotteri e aerei «fu abbattuto»), senza ripetere il nome.
Online (FATTO il 16 dicembre, in modo più semplice): in Damamondo la mappa è aperta, quindi la Storia è una sola,
uguale per tutti, e racconta solo quello che tutti possono vedere: i Sottomarini nascosti non contano negli assedi e
non diventano eroi; le truppe saltate su una mina non sono una battaglia. Se un giorno arriva una modalità con la
nebbia vera (forse Regni), lì si farà la storia di ognuno.

Dove si legge: bottone «📜 La storia» nel menu della partita; alla fine nel riassunto; si salva con la partita; più avanti
un «Libro delle storie» nel profilo.
La finestra in ordine (chiesta dall'utente il 23 dicembre): ogni anno è una tendina («Anno 1 · giri 1-20 · 17 fatti»; all'inizio è
aperto solo l'ultimo, «Apri tutti» li apre tutti); dentro, la data e un fatto per riga con la sua icona e gli stati col loro
colore. In alto i filtri, che restano fissi mentre si scorre: ⚔️ Guerre, 💥 Battaglie, 🏙️ Città, 🤝 Alleanze e paci,
🎖️ Eroi, 👑 Il regno (se ne accendono più di uno; si vedono solo quelli che hanno qualcosa) e i fatti di uno stato solo. Coi
filtri accesi gli anni sono tutti aperti e quelli vuoti spariscono. Le frasi sono le stesse di prima: cambia solo come si leggono.
«✏️ I nomi» sta in una tendina in fondo. Una città presa vale sia per le guerre sia per le città, un assedio per battaglie e città.
Online (deciso il 16 dicembre): durante la partita ognuno legge solo la storia di quello che ha visto (niente segreti
svelati: eserciti nascosti, tesori, nebbia); alla fine tutti leggono la storia intera.
Le lingue: prima solo in italiano; nelle altre lingue arriva un po' alla volta (tante frasi da tradurre).

I nomi (deciso il 16 dicembre):
- Subito: stati, città, edifici (si possono già nominare), guerre, paci, alleanze.
- Con gli episodi ricchi (passo 3): i nomi degli eserciti («L'Armata del Nord si ritirò sulle montagne»).
- Gli eroi (nel normale e nel Classico): una truppa che fa qualcosa di speciale (ne elimina tante, resiste da sola, prende
  una capitale) riceve un nome a caso, secondo l'epoca, ed entra nella Storia («Il soldato Marco Bellini difese da solo
  il ponte di Altavalle per tre stagioni»).
- Solo in Regni, facoltativo: i nomi di tutte le truppe. Le persone (Soldati, Cavalieri…) hanno nomi generati a caso,
  i mezzi (Carrarmati, Elicotteri, Navi…) li sceglie il giocatore.
- I nomi scritti dai giocatori passano dallo stesso filtro dei nomi di oggi (online li vedono tutti).

Esempio di cosa potrebbe uscire:
> «Nella primavera del secondo anno l'Impero di Venx fu attaccato dal Regno del Nord e dovette ritirarsi sulle montagne.
> Il Regno del Nord non sprecò tempo e cinse d'assedio Altavalle. Ma dopo quasi un anno di assedio Altavalle resisteva
> ancora, e il Regno del Nord dovette ritirarsi. Ora all'Impero di Venx restava solo una cosa da fare: riprendersi ciò
> che era suo…»

A passi: (0) dichiarare guerra e fare la pace (nel Laboratorio); (1) il registro con i nomi; (2) il racconto a capitoli
(attacchi, conquiste, capitali, vittorie); (3) gli episodi ricchi (ritirate, assedi, resistenze, riconquiste), le stagioni,
i posti della mappa, gli eserciti con i nomi e gli eroi.

In Regni (più avanti): dinastie e re (il giocatore è lo Stato), con soprannomi nati da cosa succede («il Saggio»,
«il Conquistatore», «il Breve»); personaggi come piccoli easter egg (il pittore che dipinge la vittoria, l'esploratrice,
il fornaio famoso, il predicatore contro le tasse come campanello d'allarme). Effetti sul gioco solo dove servono
davvero (per esempio la crisi di successione). Tutto finisce nella Storia.

## Damamondo Regni: cos'è (deciso il 16 dicembre)
- È la modalità più immersiva: il secondo obiettivo di Damamondo. Partita semi-infinita o infinita, che imita la vita
  vera: ognuno crea il suo mondo, con le sue politiche e la sua storia, insieme agli amici.
- Non c'è sempre un vincitore: si gioca per far vivere il proprio regno, non solo per eliminare gli altri.
- Non è pensato per più persone sullo stesso telefono: si gioca in tante sessioni, ognuno sul suo dispositivo.
  Serve un posto dove il mondo resta salvato anche quando tutti hanno chiuso l'app (oggi l'online è tra telefoni
  collegati insieme): è la scelta tecnica di base, da pensare presto.
- Restare neutrali (come la Svizzera) è un modo vero di giocare: per far crescere l'economia, per accontentare il
  popolo, o perché ci si diverte a disegnare le proprie città.
- Tante novità per renderlo immersivo: cibo, città custom, culture, religioni, personaggi importanti, dinastie e re,
  e il resto delle idee raccolte (punto 8 dei prossimi passi, e «In Regni» nella sezione della Storia).
- Le città custom: si entra nella città con lo zoom e si decide dove vanno le costruzioni. Si possono disegnare anche
  durante i turni degli altri (così nessuno aspetta), ma i cambiamenti diventano veri solo all'inizio del proprio
  turno.
- Si comincia dallo zoom e dal cibo (deciso il 16 dicembre). Lo zoom funziona ovunque sulla mappa, non solo sugli
  edifici. Campi e allevamenti sono edifici piccoli (si vedono solo con lo zoom; senza zoom si vede la campagna
  colorata) e si possono mettere dove si vuole, anche lontano dalle città. Gli edifici grandi (miniere,
  accampamenti, porti) restano come oggi.
- Il consiglio dei 5 (16 dicembre) aveva pensato a partite di una sera sullo stesso telefono e con un vincitore:
  quella parte del verdetto non vale. Vale l'idea che Regni deve dare scelte nuove, non solo cose da guardare.

### Il cibo in Regni (dalla chat del 15-16 dicembre)
Deciso:
- Regni ha popolazione, cibo, stagioni e forse le rivolte (peste e morale no). Ogni numero nuovo deve cambiare una
  scelta del giocatore, se no è un dato inutile.
- Edifici pagati solo con i soldi (niente materiali). La città arriva con Case e Campi di base; si pagano Granaio,
  Pozzo, Mercato, Caserma, Tempio, Torri e i livelli in più.
- Ogni bioma ha il suo cibo, come le miniere.
- Infiltrazioni fredde (quinto bioma marino): piccole chiazze nel mare profondo, lontano dalla costa. Danno cozze e
  molluschi, un cibo pregiato. Si raccolgono con una stazione di pesca, che le navi nemiche possono attaccare.
  Da decidere: vale il doppio per sfamare, oppure si vende caro?
- 1 giro = mezzo mese: 6 giri = una stagione, 24 giri = un anno.

Proposte (da decidere):
- La popolazione: ogni città ha i suoi abitanti; la rendita dipende da quanti sono. Reclutare costa abitanti (per
  esempio un Soldato 1.000). Chi conquista una città ne prende parte della gente; le bombe ne uccidono una parte.
- Il cibo si produce coi Campi (di più in Pianura, meno in Palude e Deserto) e coi porti (pesca). Lo mangiano la gente
  (la città cresce solo se c'è cibo) e le truppe (così l'esercito non può essere infinito). Si tiene nelle città e si
  trasporta coi Carri. (Claude il 16 dicembre: meglio una scorta unica del regno; un campo produce solo se è nel
  proprio territorio, non in terra nemica o occupata. Da decidere.)
- Un solo totale di cibo, con un bonus per la varietà: più tipi = la gente cresce più in fretta o meno rivolte. Sullo
  schermo il totale e le iconcine dei tipi. Cibi: Pianura grano (pane), Montagna patate, Palude riso, Giungla frutta,
  Deserto datteri, mare e porti pesce, infiltrazioni fredde cozze.
- Campi: tanto cibo, ma d'inverno niente (raccolto in estate e autunno); se il nemico ci passa sopra il raccolto si
  rovina. Allevamenti: meno cibo ma uguale tutto l'anno; occupano più spazio; il nemico può razziare gli animali.
  Pesca: media, tutto l'anno, meno con le tempeste d'inverno; le navi nemiche la bloccano.
  Animali: Pianura mucche, Montagna pecore e capre, Deserto cammelli e capre, Tundra renne, vicino alle città maiali e
  galline. Ogni cibo nuovo conta per la varietà.
- Le stagioni: d'inverno i Campi non producono e nella Tundra ci si muove più piano.
- L'assedio per fame viene da solo: una città circondata non riceve cibo, mangia le scorte (il Granaio le allunga);
  finite quelle, la gente cala e le truppe dentro si indeboliscono. Chi attacca può bruciare i campi.
- Le rivolte: una città affamata o appena conquistata può ribellarsi e diventare neutrale.
- Legno e pietra (in Regni non c'è il dado: si possono avere più materiali, anche rari): proposta B leggera, pochi
  materiali solo per gli edifici più grandi. Da decidere, perché va contro «edifici solo coi soldi».
- Città custom col cibo dentro (case = gente, campi = cibo, granai = scorte per l'inverno).
- Il trasporto (deciso il 16 dicembre): restano sempre le strade, come oggi (spostano istantaneamente soldi,
  materiali e cibo tra gli edifici collegati). Proposta per gli edifici piccoli (campi, allevamenti): un campo vicino
  a una strada o a un edificio collegato conta come collegato (i contadini portano il raccolto a piedi). Le distanze
  delle regole si misurano sempre in cm della mappa normale, non di quella con lo zoom: la distanza giusta (circa
  0,5 cm della mappa?) si decide quando si vede quanto è grande un campo. Un campo lontano da tutto produce lo
  stesso, ma il cibo resta lì finché non arriva una strada o un Carro; se la strada è tagliata il cibo resta nei
  campi e il nemico può razziarlo.

### Lo zoom di Regni (primo passo FATTO il 16 dicembre, nel 🧪 Laboratorio)
- Nel Laboratorio, in ogni partita sulla mappa, c'è il bottone 🔍 sotto i +/−: apre la mappa vista da vicino (20 volte
  più grande, si può avvicinare o allontanare un po'). Si entra e si esce con un'animazione che oscura un attimo.
- Da vicino si vedono il terreno dettagliato (alberi, pini, sassi, neve, dune, canne, onde), le città con case,
  vie e piazza col palazzo, le miniere, gli accampamenti con le tende, i porti col molo, le strade e le truppe.
- Per ora si guarda soltanto: niente costruzioni e le truppe non si muovono da vicino.
- Le stagioni si fanno tutte insieme (non solo l'inverno), più avanti.
- Prossimo passo: decidere quanto è grande un campo e la distanza dalla strada guardando lo zoom, poi «🌾 Costruisci».
- Deciso il 16 dicembre: 👑 Regni è una modalità vera in «Nuova partita» (solo col 🧪 Laboratorio, anche online),
  con l'Epoca da scegliere. Il 🔍 c'è solo in Regni. In Regni niente Battaglia e Assedio come tipo di partita.
- Campo 0,15 × 0,10 cm, allevamento 0,20 × 0,15 cm (cm della mappa normale). Distanza dalla strada: 0,3 o 0,5 cm,
  da decidere con la foto di prova.

## Le regole (deciso il 22 dicembre)
- Nel sito e nel gioco ci sono **solo le regole digitali**. Via tutto quello che serviva per giocare sulla carta: fogli A4,
  righello, segnalini, foglietti per i Sottomarini e le mine, colpi estratti a mano. Il dado lo tira il gioco.
- Damamondo è un «gioco di strategia», non più «da tavolo» (titoli, descrizioni, immagine di anteprima).
- Il regolamento da tavolo lo tiene l'utente: non va né nel repository né nel sito.
- Tolti il PDF del regolamento e `npm run pdf`: restano la pagina regole.html e il menu Regole.
- **Tono:** si dà del tu, frasi normali, niente burocratese (skill anti AI slop). Le tabelle e i numeri degli articoli restano.
- Le regole delle epoche stanno nei loro capitoli: per esempio il corpo a corpo e le macchine da assedio contro le mura
  non sono più nel regolamento normale, dove quelle truppe non esistono.
- Fatto: Damamondo normale, Classico, Antichità, Medioevo, Polvere da sparo e Zombie. I capitoli del 🧪 Laboratorio (Battaglia,
  Assedio, Battaglie storiche, guerra e pace, Storia) si riscrivono quando escono dal Laboratorio.
- Le tabelle delle epoche escono da un posto solo, `DM.ruleBook` in js/rules.js, e mostrano solo le truppe di quell'epoca: quelle
  del Laboratorio (Grande Bombarda e simili) restano segrete. Ogni epoca dice anche quanto vale una truppa in un esercito,
  quanto porta, quanto brucia e che cosa le fanno le bacche.
- Il Classico ha i suoi limiti di movimenti e spari, scritti nel suo capitolo; lì la Superbomba vale 5 spari.

## Il menu (deciso il 16 dicembre)
- Le epoche non sono più nella «Modalità»: si scelgono nella card «Epoca» (Moderna, Antichità, Medioevo, Polvere da
  sparo), in Damamondo e in Regni, come «Tipo di partita» per Guerra, Battaglia e Assedio.
- Col 🧪 Laboratorio guerra e pace e la Storia ci sono sempre (non si possono togliere), tranne Zombie, Macchina del
  tempo, Battaglia e Assedio.

### 🌾 Costruisci in Regni (FATTO il 17 dicembre, nel 🧪 Laboratorio)
- Nello zoom di 👑 Regni, nel tuo turno: «🌾 Costruisci» → Campo (2.000 soldi, 0,15 × 0,10 cm) o Allevamento
  (3.000 soldi, 0,20 × 0,15 cm). Il campo "fantasma" sta al centro dello schermo e si trascina la mappa sotto; si
  gira da solo lungo la strada più vicina (↻ per girarlo). Bordo verde = collegato, arancione = non collegato (il
  cibo resterà lì), rosso = non si può (col motivo). Mentre costruisci si vede la zona collegata in verde chiaro.
- Collegato: entro **0,3 cm** (deciso il 17 dicembre) da una tua strada o dal bordo di un tuo edificio.
- Solo nel tuo territorio; non su acqua, Alta montagna, ghiaccio e lava; non sopra case, edifici, strade, ponti,
  muri o altri campi. I soldi si prendono dal tuo edificio più vicino e da quelli collegati a lui con le strade.
- Toccando un campo si vede di chi è e se è collegato; il tuo si può togliere (senza rimborso).
- Un edificio nuovo costruito sopra un campo lo fa sparire. Gli alberi sotto i campi spariscono (disboscato).
- Da lontano i campi sono macchie di campagna colorata.
- Cosa si coltiva: Pianura grano, Montagna patate, Palude riso, Giungla frutta, Deserto datteri, Vulcanico uva (le
  vigne); nella Tundra niente campi. Cosa si alleva: Pianura mucche, Montagna pecore e capre, Deserto cammelli e
  capre, Tundra renne, Palude bufali, Giungla galline; vicino a una tua Città o alla Capitale maiali e galline; sul
  Vulcanico niente allevamenti. **Deciso il 17 dicembre:** in Tundra, Deserto e Palude anche vicino alle città resta
  l'animale del posto (renne, cammelli e capre, bufali: niente maiali). Le renne e anche i **bufali** danno più cibo
  (10 t invece di 6, e un campo non collegato ne tiene 15 invece di 10).
- In Regni non ci sono le Coltivazioni con le bacche né il Concime (ci sono i Campi). Nel Damamondo normale bacche e
  pozioni restano. In Regni le pozioni poco realistiche (Congelamento, Ignifuga, Velocità, Stipendio+) si tolgono
  quando si fa l'economia del cibo; alcune diventano cose vere: Curatruppe → Medici, Curacittà → Muratori, Concime →
  concime per i campi; Miglioracittà non serve (la città si costruisce). Se siamo indecisi: il consiglio dei 5.
- Da pensare: Regni nel Medioevo ha ancora la magia (Maghi e Drago)?
- I bot costruiscono campi da soli (2 a turno, fino a 8 per la Capitale e 4 per Città).

### 🍞 Il cibo e 🗓️ le stagioni in Regni (FATTO il 17 dicembre, nel 🧪 Laboratorio; numeri del consiglio dei 5)
- Le stagioni (regole e disegni: vedi sotto «Le stagioni fatte bene»). Si comincia a **marzo dell'anno 1**; 2 giri = 1 mese, 6 giri = una
  stagione (🌸 primavera mar-mag, ☀️ estate giu-ago, 🍂 autunno set-nov, ❄️ inverno dic-feb). Si vede in alto vicino al Giro.
- **Abitanti:** Capitale 6.000, Città 3.000, Accampamento 300. **Ognuno mangia 15 kg a giro** (deciso dall'utente:
  il cibo dipende dagli abitanti, città per città): la Capitale 90 t, la Città 45 t. Le truppe 5 t a giro.
- **Campo:** 8 t a giro in primavera, 20 in estate, 32 in autunno, 0 d'inverno (cambiato il 17 dicembre, vedi sotto; Montagna ×0,8, Palude ×1,2,
  Vulcanico ×1,1; Giungla 14 e Deserto 10 tutto l'anno). **Allevamento:** 6 t a giro (8 in primavera; le renne della
  Tundra 10 t, deciso il 17 dicembre). **Pesca:** con le Reti da pesca (dal 17 dicembre il Porto non pesca più: vedi i biomi marini).
- Un campo non collegato tiene il cibo fino a un massimo: Campo 30 t, Allevamento 10 t (renne 15 t); il resto si
  perde. Così serve collegarlo (o il Carro), e il Granaio avrà senso.
- La città nasce con **8 giri di scorta** (nei primi 12 giri ne tiene 8, poi 6) e con i **Campi di base** gratis (Capitale 2 Campi + 1 Allevamento, Città
  1 + 1; dove il Campo non si può, come nella Tundra, un Allevamento). Una scorta tiene al massimo 6 giri: il resto va perso
  (il Granaio, da fare, terrà di più).
- Le città collegate dalle strade mettono il cibo insieme. Un campo non collegato tiene il cibo lì (arriverà quando
  lo colleghi; il Carro che lo va a prendere è da fare). Se un nemico sta sopra il tuo campo, il raccolto è suo.
- **Fame:** la città senza cibo perde il 5% degli abitanti a giro (fino a un decimo) e la rendita scende con gli
  abitanti.
- **Crescita:** la città (anche Capitale e Accampamento) cresce dell'1% a giro solo se ha la scorta piena e in quel
  giro avanza cibo. **Nessun limite di abitanti**: il limite è il cibo. Con più gente la rendita sale, ma più piano
  (il doppio degli abitanti = una volta e mezza i soldi).
- Idea per dopo: un Accampamento che arriva a 3.000 abitanti diventa Città da solo.
- Più avanti, con la contentezza del popolo (e le classi sociali), con la fame scende anche quella.
- Le truppe vicino a una tua città o a una tua strada mangiano dalla città; lontane hanno una scorta per 6 giri, poi
  non recuperano più vita (dal 22 dicembre: prima perdevano un decimo della vita a giro).
- Avviso 3 giri prima dell'inverno se la scorta è bassa. D'inverno ci si muove più piano (vedi sotto).
- **In Regni niente pozioni** (deciso dall'utente: tutte nascoste per ora); più avanti cose vere: Medici, Muratori.
- Da fare: Granaio, Pozzo, Mercato (le cozze si vendono), il Carro che porta il cibo dei campi lontani, la
  contentezza, le stagioni disegnate.

### 🗓️ Le stagioni fatte bene (dalla chat del 13-15 dicembre; FATTO il 17 dicembre, nel 🧪 Laboratorio)
**Deciso (chat del 13-15 dicembre):** 1 giro = mezzo mese, 6 giri = una stagione, 24 giri = un anno. Si comincia a
marzo dell'anno 1 (primavera), il primo inverno arriva verso il giro 19. La stagione è la stessa su tutta la mappa.

**Cosa fa ogni stagione:**
- 🌸 **Primavera:** si semina, i campi danno poco; nascono gli animali piccoli (gli allevamenti danno di più).
- ☀️ **Estate:** i campi crescono; la stagione buona per la guerra.
- 🍂 **Autunno:** il raccolto, i campi danno il massimo.
- ❄️ **Inverno:** niente raccolto; si vive di scorte e di allevamenti; il pesce e le patate di Montagna diventano
  preziosi; in Montagna, Tundra e sui ghiacci ci si muove più piano.

**I numeri (decisi il 17 dicembre):**
| | 🌸 Primavera | ☀️ Estate | 🍂 Autunno | ❄️ Inverno |
|---|---|---|---|---|
| Campo (a giro) | 8 t | 20 t | 32 t | 0 (patate di Montagna 6 t) |
| Allevamento | 8 t | 6 t | 6 t | 6 t |
| Renne della Tundra | 12 t | 10 t | 10 t | 10 t |
| Reti da pesca (acque basse) | 12 t | 12 t | 12 t | 6 t |
In un anno il Campo dà quanto prima (360 t), ma tutto spostato verso l'autunno: chi non mette da parte, d'inverno
soffre. Giungla (14 t) e Deserto (10 t) restano uguali tutto l'anno.
- **Scorta all'inizio:** la città nasce con 8 giri di scorta, e nei primi 12 giri la scorta tiene fino a 8 giri
  (dopo 6; il Granaio 18). Così il primo inverno si può passare.
- **La velocità d'inverno** (solo le truppe di terra, sopra la velocità del bioma che c'è già): Tundra, Montagna e
  Alta montagna ×0,75; Glaciale ×0,5.
- **I disegni:** nello zoom la primavera ha i prati più verdi con tanti fiori e i campi seminati (terra con le file
  verdi); l'estate i campi gialli e l'erba un po' secca; l'autunno gli alberi arancioni, l'erba dorata e i campi
  mietuti; l'inverno la neve sui prati, sulle montagne e sui pini, gli alberi spogli e i campi bianchi. Sulla mappa
  normale una velatura leggera: bianca d'inverno, dorata d'autunno.

**Proposte (da decidere):** la legge Razionamento (si mangia meno, il popolo è meno contento); la Storia con le date
vere; più avanti Regni attraverso le epoche.
**Da tenere d'occhio:** con 24 giri all'anno la popolazione cresce piano; l'inverno di 6 giri si deve sentire ma non
punire troppo.

### 🏗️ Gli edifici di Regni (proposta del 17 dicembre; la prima e la seconda ondata FATTE il 17 dicembre nel 🧪 Laboratorio)
- Regola comune: si pagano solo coi soldi; uno per tipo in ogni città; si mettono dallo zoom vicino al centro della
  città (come i campi, ma più piccoli); chi conquista la città li prende; se la città è distrutta spariscono.
- Prima il sistema «🏗️ Costruisci in città» nello zoom, provato con la prima ondata. Prezzi di Claude, da decidere.
- **Prima ondata (il cibo):** Granaio (8.000: la scorta tiene 18 giri invece di 6), Pozzo (5.000: la città cresce
  del 2% invece dell'1%; in un assedio le scorte durano di più), Mercato (10.000: vende da solo il cibo che avanza,
  per esempio 1 soldo ogni 10 kg; le cozze care).
- **Seconda ondata:** ~~Medici~~ (tolto il 17 dicembre: c'è la truppa Medico, vedi «Le truppe nuove»), Muratori
  (8.000: riparano un po' città ed edifici collegati, costruire costa il 20% in meno; al posto di Curacittà),
  Caserma (12.000: si schiera anche con la città circondata, truppe nuove più forti), **Mura** (idea del giocatore:
  in Regni non più un edificio grande ma pezzi piccoli messi dallo zoom, per esempio 1.000 l'uno, lasciando le porte
  sulle strade; il nemico deve romperne uno per entrare; nel Damamondo normale restano come sono).
- **Terza ondata (con contentezza, classi sociali e religioni):** Tempio (idea del giocatore: rende più probabile
  che nella città nasca una religione; più templi, più probabilità; il nome cambia con l'epoca), Carcere e Patibolo
  (idea del giocatore; proposta: il Carcere calma piano, il Patibolo in fretta ma pesa sulle classi in modo diverso,
  per esempio contenti Mercanti e Nobili, scontenti Contadini e Lavoratori; nel gioco solo l'edificio, niente
  scene), Torri (con l'Assedio dentro Regni).
- ~~Le Case arrivano con la città: solo disegno, nessun limite di abitanti (il limite è il cibo).~~ Cambiato con la
  seconda ondata: ora c'è il limite degli abitanti, fatto dai Quartieri (vedi sotto).
- Decisi il 17 dicembre: **niente livelli** (un edificio per tipo in ogni città; si aggiungono più avanti se servono).
  **Le epoche cambiano solo nome e disegno**, non cosa fa l'edificio. **Il Mercato vende soltanto** il cibo che
  avanza (50 soldi la tonnellata dal 22 dicembre, prima 100), **non compra**: chi vuole comprare cibo fa scambi con gli altri giocatori (da
  fare: il Carro che porta il cibo, anche negli edifici degli altri).
- FATTO (prima ondata): in «🌾 Costruisci» ci sono anche 🏚️ Granaio (8.000), 🪣 Pozzo (5.000) e 🛒 Mercato
  (10.000). Si mettono dentro una tua Città o Capitale (si vede il cerchio verde), fuori dalla piazza e non sopra le
  strade; le case sotto lasciano il posto. Toccandoli si vede cosa fanno; si possono togliere (senza rimborso). Chi
  conquista la città li prende; se la città sparisce spariscono. Il nome nel fumetto della città. I bot, quando hanno
  i loro campi, si fanno il Granaio. Il Pozzo nell'assedio (scorte che durano di più) arriva con l'assedio in Regni.
- Proposta: ogni edificio piace a una classe (Mercato ai Mercanti, Caserma ai Nobili, Granaio ai Contadini).
- Domande aperte: il Mercato vende anche altro oltre al cibo?

- **🥫 La Dispensa (deciso e FATTO il 18 dicembre, idea del giocatore):** il Granaio si chiama **Dispensa** (tiene
  tutto il cibo, non solo il grano; «Magazzino» no, perché si confondeva col Deposito degli scambi). Tiene un numero
  fisso, **500 t**, e **non ha più il limite** di 4 (le città grandi ne fanno di più; il freno sono lo spazio in città
  e il prezzo). La scorta di base resta 6 giri di quello che la città mangia (8 nei primi 12 giri), ma il gioco la
  scrive **in tonnellate** nel fumetto della città: «🌾 Scorta: 1.200 t su 2.040 t (base 540 t + 🥫 3 Dispense ×
  500 t)». Sotto il nome della città restano i giri («🌾 8»: quanto dura il cibo). Le partite salvate trovano i loro
  Granai come Dispense, con la regola nuova. Da tenere d'occhio: se le città diventano impossibili da affamare
  nell'assedio, si rimette un limite.
#### La seconda ondata (decisa e FATTA il 17 dicembre, nel 🧪 Laboratorio; js/citta.js e js/regni.js)
Il limite di ogni edificio (quanti in una città), come ha chiesto il giocatore:

| Edificio | Prezzo | Limite | Cosa fa |
|---|---|---|---|
| 🏘️ Quartiere | 3.000 | senza limite (solo lo spazio) | un blocco di 8 case: il limite degli abitanti sale di 1.000 |
| 🥫 Dispensa (prima «Granaio») | 8.000 | **senza limite** (dal 18 dicembre) | la scorta tiene **500 t in più** |
| 🪣 Pozzo | 5.000 | max 1 | la città cresce del 2% a giro invece dell'1% |
| 🛒 Mercato | 10.000 | max 1 | non vende più da solo: vendi tu dal Municipio (vedi sotto) |
| 🔧 Officina | 8.000 | **max 3** | ogni Officina ripara a ogni giro 500 alla città, 200 agli edifici collegati e alle mura; costruire in quella città costa il 20% in meno (una volta sola, non si somma) |
| 🪖 Caserma | 12.000 | max 1 | riposo: le tue truppe (e degli alleati, anche i mezzi) entro 1 cm recuperano il 10% della vita a giro; dalla città ti schieri fino a 1,5 cm. **Niente veterani** (deciso dal giocatore) |
| 🧱 Mura della città | 1.000 a pezzo | nessun numero: lo decide l'anello (~20 pezzi in una Città, ~28 nella Capitale) | 1.500 di vita a pezzo |
| 📐 Ampliamento | 25.000, poi +5.000 ogni volta, + materiali | senza limite | la zona della città +25%, +5.000 di vita |

- **Il limite degli abitanti** (idea del giocatore): la Capitale parte con 8 Quartieri (8.000), la Città con 4
  (4.000), gli Accampamenti fissi a 1.000. Arrivata al limite la città smette di crescere (il cibo resta nella
  scorta); una città che è già sopra il limite non perde gente. All'inizio Claude proponeva una casa da 3.000: il
  giocatore ha visto che le case di partenza erano più di 30, così con 3.000 si compra un blocco di 8 case.
- **Tutti gli edifici della città si spostano gratis** (anche i Quartieri di partenza), sempre dentro la loro città.
- **📐 Ampliamento** (la pozione Miglioracittà di Damamondo, in Regni fatta davvero): dal Municipio nello zoom.
  25.000 + 5.000 per ogni ampliamento già fatto (il giocatore: «dopo un po' costa di più, ma non troppo»), più
  diamanti 50 + platino 100 (o diamanti 50 + argento 200). Lo sconto dell'Officina vale sui soldi.
- **🛒 Il Mercato a mano** (deciso dal giocatore): tocchi il Municipio nello zoom: «🧺 Vendi 10 t» o «🧺 Vendi il
  resto» (tiene 3 giri di scorta). 50 soldi la tonnellata (dal 22 dicembre, prima 100), le cozze il triplo. Quando la scorta è piena il cibo in
  più si perde, e il gioco te lo dice.
- **🧱 Le Mura della città** (idea del giocatore): pezzi sull'anello al bordo della città, messi dallo zoom; dove
  passa una strada il pezzo è una **Porta** (le tue truppe passano, i nemici no). Anello chiuso = città **murata**
  (dove c'è l'acqua conta come chiuso). «⭕ Chiudi l'anello» mette tutti i pezzi che mancano. Dopo un Ampliamento le
  mura vanno sull'anello nuovo, più largo, e restano dei buchi da chiudere. Chi conquista la città prende le mura; se
  la città sparisce, crollano. Le mura vecchie da 1 cm restano come sono.
- **Campi e Allevamenti dentro le città** (deciso dal giocatore): dove vuoi, basta non coprire la piazza e non stare a
  cavallo del giro delle mura (o tutto dentro o tutto fuori). Un Campo rimasto sul giro dopo un Ampliamento blocca
  quel pezzo di muro finché non lo sposti.
- **🔧 Meccanico** (truppa, idea del giocatore, come il Medico ma per i mezzi): vita 100, a piedi, non spara;
  ripara 300 a giro ai mezzi di terra (Carri, Carrarmati, Lanciarazzi, Contraerea) entro 1 cm, al posto del colpo.
  8.000 + 1 t di ferro; senza limite; nasce nelle Città, Capitale e Accampamenti. I bot ne prendono ~1 ogni 5 mezzi.
- **⚓✈️ Riparazione nei Porti e negli Aeroporti**: le navi ferme dentro un tuo Porto e gli aerei dentro un tuo
  Aeroporto recuperano il 10% della vita a giro, da sole.
- I bot fanno Quartieri quando la città è quasi piena, vendono al Mercato quando la scorta è grande, fanno l'Officina
  se la città è rovinata, la Caserma nella Capitale, il secondo Granaio nelle città grandi e chiudono l'anello di mura
  se c'è un nemico vicino.
- Scartati: la Caserma che fa i veterani; i Muratori (ora si chiamano **Officina**, deciso dal giocatore).

#### 🔷 La forma della città e le mura vecchie (decise e FATTE il 17 dicembre, nel 🧪 Laboratorio; js/forma.js)
- **Le mura vecchie restano** (idea del giocatore: «si vede l'espansione della città, la sua storia»): dopo un
  Ampliamento o una forma nuova le mura che c'erano restano dove sono, con le Porte e i buchi. I buchi si possono ancora
  chiudere (nello zoom l'anello vecchio è la linea gialla); il nemico che rompe le mura nuove trova ancora quelle
  vecchie. Ogni pezzo si può **🔨 abbattere gratis**. Così le «mura interne» vengono da sole, crescendo.
- **Il confine della città** (dove si mettono gli edifici della città, e dove vanno le mura) non è più sempre un
  cerchio. Dal Municipio nello zoom, «🔷 Forma»: si sceglie dalla lista (⭕ cerchio, ⬜ quadrato, ▭ rettangolo,
  🔺 triangolo, ⬟ pentagono, ⬡ esagono, 🥚 ovale) e si gira con ↻, oppure **✏️ si disegna col dito sulla mappa**
  (idea del giocatore: così vedi quanto è grande). Lo spazio è sempre lo stesso.
- **Il disegno**: il gioco raddrizza le righe tremolanti, **tiene le curve vere** (lisce, come col compasso),
  riconosce le forme (quasi un quadrato → un quadrato preciso), al massimo **20 lati** (deciso dal giocatore: 12 erano
  pochi; una curva conta un lato). Non vanno: le righe che si incrociano (un 8), i pezzi troppo stretti per un
  Quartiere, la piazza fuori, meno del 40%. Mentre disegni vedi la percentuale.
- **La tolleranza** (decisa dal giocatore): fino al **110%** va bene (ti sei sbagliato un po'); più grande no: «📏
  Rimpicciolisci» (stessa forma) o «✏️ Ridisegna». Più piccola: il gioco chiede «ti avanza ancora il 20%, la vuoi
  tenere così?». **Lo spazio che avanza non si perde**: l'Ampliamento aggiunge sempre il 25% giusto, e lo riprendi
  cambiando forma.
- **Il prezzo** (deciso dal giocatore): la prima forma gratis, poi ogni cambio **30.000**. Gli altri edifici della città
  devono stare dentro la forma nuova (se no «spostalo prima»); i **Quartieri si spostano da soli** se c'è posto.
- **🌊 Sul mare conta solo la terra** (idea del giocatore: metà città sprecata in acqua): la città si allarga sulla
  terra finché lo spazio per costruire è quello giusto (al massimo 1,6 volte più larga). Il lato sul mare non ha
  bisogno di mura.
- Le mura seguono la forma: sui lati dritti pezzi dritti, negli angoli si spezzano, sulle curve seguono la curva.
- I bot tengono il cerchio.
- Nello zoom il confine delle tue città si vede sempre (tratteggio bianco leggero), deciso dal giocatore.

### ⛪ Religioni, culture, classi sociali e governo (idee della chat del 14-15 dicembre, da decidere)
Le idee sono del giocatore, il «come» è una proposta di Claude. Da fare nell'ultima fase di Regni, dopo popolazione,
cibo e stagioni, perché si appoggiano su contentezza e rivolte.

**Religioni**
- Inventate, mai religioni vere.
- Nascono da sole a caso durante la partita (come in WorldBox): in una città nasce una religione con un nome
  inventato (per esempio «il Culto di Velaro») e 2 caratteristiche pescate da una lista bilanciata (per esempio «più
  pesca», «truppe più coraggiose»). Il Tempio rende più probabile che nasca.
- Si diffondono da sole verso le città vicine, anche quelle degli altri.
- **Più religioni insieme** (idea del giocatore, deciso il 17 dicembre): ogni città ha le sue religioni in percentuale,
  come le culture (per esempio «70% Culto di Velaro, 30% Via delle Stelle»), e così anche lo stato. Dove ce n'è già
  una, una religione nuova nasce **difficilmente** (proposta: un quarto della probabilità, ancora meno se quella che
  c'è supera l'80%): possibile, ma raro. I 🙏 Sacerdoti sono quelli della religione più grande della città; con tante
  religioni si arrabbiano un po', ma non con la legge Tolleranza.
- **Passo 1 FATTO il 23 dicembre, `js/religioni.js`** (solo nell'epoca di oggi di Regni):
  - Dal giro 10 ogni città ha l'1% a giro di far nascere una religione (3% col Tempio); un quarto dove ce n'è già una, un
    decimo se quella supera l'80%. **Nessun limite** a quante ce ne sono (deciso dal giocatore: basta la probabilità bassa).
    Il nome è inventato; lo può cambiare chi ha la città dove è nata.
  - **2 doni a caso** (deciso dal giocatore: non si scelgono): Raccolto campi +5%, Mare pesca +10%, Coraggio danno +5%,
    Protezione vita della città +10%, Offerte soldi +5%, Famiglia crescita +25%, Pace rabbia −5, Pellegrini coloni in metà
    tempo. La più diffusa dà i doni interi, le altre metà; sotto il 20% niente; lo stesso dono conta una volta sola.
  - Parte dal 10%. La più diffusa sale di 1 a giro (2 col Tempio) tra chi non crede a niente, e di un quarto tra chi crede in
    altro. Entro 10 cm arriva nelle città vicine, anche straniere: mezzo punto a giro, 1 con la strada. I coloni la portano.
  - Una religione straniera **non si può fermare** (deciso dal giocatore). La religione non chiama la rivolta.
  - La religione del regno è quella con più seguaci; dove la più diffusa è un'altra, rabbia fino a +10.
  - 🕯️ Tempio: 15.000 soldi, massimo 1 per città. Il simbolo è la candela, che non è di nessuna religione vera.
  - **Passo 2 FATTO il 23 dicembre: i 🙏 Sacerdoti**, la sesta classe, solo nelle città dove i credenti superano il 20%
    (partono da 60). Contenti: Tempio +10, religione del regno sopra il 60% in quella città +10, Cultura unica +10. Scontenti:
    Tolleranza −10, Integrazione −10, un'altra religione sopra il 20% −10 (non con la Tolleranza), fame −30.
    - Sopra 80 la religione più diffusa lì va al doppio, sotto 30 a metà (in città e verso le città vicine).
    - Se si ribellano loro: **proteste**, +10 di rabbia nelle città dello stesso regno entro 10 cm per 4 giri, senza ribelli.
      Finiscono prima se la rabbia della città esce dal rosso. Più proteste vicine non si sommano.
- (Prima proposta, sostituita: religioni legate ai biomi, scelte dal menu: Culto del Mare, della Terra, della
  Montagna, del Cielo.)

**Culture**
- La cultura la sceglie il giocatore all'inizio (con il pulsante «A caso»; i bot la prendono a caso) e le dà un nome.
- Culture inventate, mai legate a popoli veri. Ognuna ha un pro e un contro: Prolifica (più figli, ma mangia di più);
  Laboriosa (più produzione, ma la popolazione cresce piano); Mercantile (vende i minerali al Banco il 20% più caro e
  guadagna di più dalle rotte commerciali, ma l'esercito costa di più); Guerriera (truppe più forti, meno
  produzione); Marinara (navi e pesca migliori, più lenta a terra); Contadina (più cibo, meno soldi).
- I popoli conquistati tengono la loro cultura. Più culture = meno unità e più rivolte, ma anche un vantaggio (più
  commercio e idee, come la varietà del cibo): il gioco non deve dire che essere diversi è un male.
- Nelle città conquistate la tua cultura sale piano da sola.
- Leggi collegate: Tolleranza (tutti contenti, unità lenta) oppure Cultura unica imposta (unità veloce, più rivolte).
- 🧳 I Coloni: gruppi di abitanti da spostare da una città all'altra (usano gli abitanti veri delle città). Nelle tue
  città diffondono la tua cultura; nelle città degli altri, se la tua cultura supera circa il 30%, quando attacchi ti
  aiutano da dentro (difese più deboli, porte che si aprono, o una rivolta a tuo favore). Ci vogliono tanti giri; il
  padrone può espellerli, ma la sua città diventa meno contenta; non funziona su una Capitale molto unita. Una
  «guerra silenziosa».
- Quando arrivano coloni stranieri, il padrone della città **sceglie se accoglierli**. Se dice sì guadagna abitanti,
  una caratteristica della loro cultura e magari soldi pagati per entrare, ma nella sua città cresce la cultura di chi
  li ha mandati. Se dice no non rischia niente e non guadagna niente. (La legge Integrazione li fa ambientare prima.)

**🎭 Culture e coloni: decise il 23 dicembre** (un passo alla volta; prima di tutto solo nell'epoca di oggi di Regni)
- **Passo 1, la cultura: FATTO** (`js/cultura.js`). All'inizio del primo turno si sceglie una cultura e il nome del popolo
  (vuoto = a caso); i bot a caso. Due giocatori possono avere la stessa cultura: restano due popoli diversi.
  - 👶 Prolifica: crescita doppia, si mangia +10%. ⚒️ Laboriosa: miniere +10%, crescita la metà. 💰 Mercantile: Banco +20%,
    truppe +10% di prezzo (solo i soldi). ⚔️ Guerriera: danno +10%, miniere −10%. ⛵ Marinara: navi e pesca +10%, a piedi
    −10% di velocità. 🌾 Contadina: campi +10%, soldi −10%.
  - I bonus valgono **città per città**. La cultura più diffusa dà tutto il pro e tutto il contro; le altre **sopra il 20%**
    metà del pro e nessun contro; lo stesso tipo conta una volta sola. Per le truppe conta la città dove nascono.
  - Una città conquistata tiene la sua cultura: la tua sale di 1 punto a giro; nelle tue città di 1 punto ogni 4 giri.
  - Più il popolo è diverso, più la rabbia sale (fino a +15). Con due culture sopra il 20% i Mercanti +5.
- **Passo 2, le leggi: FATTO** (23 dicembre). Non si possono avere insieme.
  - 🤝 Tolleranza: rabbia per la cultura a metà; la tua cultura sale a metà velocità; tutte le classi +3, ma solo nelle
    città con più culture (se no sarebbe un premio gratis per chi ne ha una sola).
  - 📜 Cultura unica: la tua sale il doppio più in fretta, Nobili +10; rabbia +10 nelle città conquistate finché non sono
    tutte della tua cultura.
  - Integrazione: vedi il passo 4. I Sacerdoti: vedi le religioni.
- **Passo 3, i coloni nel proprio regno — FATTO il 23 dicembre, `js/coloni.js`; idea del giocatore:** coloni e immigrati sono **lo stesso gruppo**, cambia
  solo il nome. Un gruppo = 500 abitanti veri; portano la cultura (e più avanti la religione) più diffusa nella città da
  cui partono. Camminano **da soli**, senza Carri, e non si possono attaccare: 1 giro ogni 5 cm, la metà con la strada,
  il doppio col mare, minimo 1. Un gruppo ogni 3 giri per città; ne restano almeno 1.500; dove arrivano serve posto.
  Se all'arrivo la città è assediata, in rivolta, piena o ha cambiato padrone, tornano indietro.
  Un gruppo in viaggio non si richiama. Se in città la cultura più diffusa è un'altra, l'arrivo dà +5 di rabbia per 3 giri.
  Da una città assediata o in rivolta non parte nessuno. Dal passo 3 dei bot li mandano anche loro.
- **Passo 4, i coloni negli altri regni — FATTO il 23 dicembre, `js/coloni.js`:** il padrone risponde **prima** della
  partenza. Se accoglie guadagna abitanti, 10.000 soldi (li paga **chi manda i coloni**, dalla cassa della città di
  partenza; tornano indietro col gruppo) e, sopra il 20%, metà del pro della loro cultura. Non si mandano a chi è in guerra
  con te; se la guerra scoppia durante il viaggio, tornano indietro.
  - I **bot** accettano solo in pace, se c'è posto e se la cultura del gruppo lì resta al 30% o meno; dal passo 3 dicono di no anche se lì la
    gente è nervosa o ha fame. In Regni
    i bot cominciano in pace, quindi si può davvero (dal 23 dicembre).
  - 📣 **Chiama la rivolta** (sopra il 30%): 1 Soldato ribelle ogni 500 coloni non integrati, al massimo 20. Non si calma con
    le buone: vanno battuti. Se resistono 3 giri la città passa a chi li ha mandati e i ribelli diventano suoi Soldati. Una
    volta battuti non si ribellano più: servono gruppi nuovi. Mai nella Capitale, nella Tregua, nei 6 giri di calma, contro
    un alleato o contro chi è senza Capitale. Vale solo per i coloni del popolo di chi li manda.
  - 🏛️ **Integrazione:** a ogni giro **ogni gruppo** ha il 5% di integrarsi: da lì conta come il popolo del padrone (meno
    rabbia, niente pro). Chi li ha mandati non lo vede. Mercanti +10, Nobili −10. Se i non integrati sono meno della metà,
    la rivolta fallisce subito.
  - Il padrone per ora non può espellere i coloni.
- Le religioni useranno lo stesso sistema.

**Classi sociali** (la contentezza cambia per classe; **decise il 17 dicembre: 5 classi**)

| Classe | Cosa fa | Se è scontenta |
|---|---|---|
| 🌾 Contadini | il cibo | meno cibo |
| ⚒️ Lavoratori | miniere ed edifici | sciopero, miniere ferme |
| 💰 Mercanti | soldi e commercio (Deposito, rotte, cultura Mercantile, Repubblica dei mercanti) | meno soldi |
| ⚔️ Guerrieri | le truppe | truppe più deboli, e alla fine diserzione (qualche truppa se ne va) |
| 👑 Nobili | terre, corte e governo: **stanno a casa, non vanno in guerra** | meno tasse, e alla fine colpo di stato |

- I Guerrieri sono un'idea del giocatore (prima l'esercito era dei Nobili): così ogni classe ha il suo ruolo.
- **Idea del giocatore (17 dicembre): una sesta classe, i 🙏 Sacerdoti** (nome deciso: «sacerdoti» c'erano in tante
  religioni antiche, Egitto, Roma, Maya; «Clero» no, perché fa pensare alla Chiesa cristiana). Si lega alle religioni e al Tempio;
  contenta = la religione si diffonde e il regno è più unito; scontenta = proteste nelle piazze, la religione si
  diffonde più piano e le altre classi si arrabbiano un po' anche loro. Da fare insieme alle religioni.
- **La contentezza si mostra con barre più faccine:** una barra per classe, colorata (verde, giallo, rosso), con la
  faccina in fondo: 😀 sopra il 60%, 😐 tra il 30% e il 60%, 😠 sotto il 30%. La barra dice quanto, la faccina dice
  a colpo d'occhio com'è messa.
- **Cosa fa salire e scendere la contentezza** (deciso il 17 dicembre):

| Classe | Sale con… | Scende con… |
|---|---|---|
| 🌾 Contadini | tanto cibo, campi, Dispense piene | fame, campi presi dal nemico, Razionamento |
| ⚒️ Lavoratori | Case, Officine, città che crescono | tasse alte, troppe miniere per pochi abitanti |
| 💰 Mercanti | Mercato, Deposito, scambi fatti, pace | guerre lunghe, Carri distrutti |
| ⚔️ Guerrieri | vittorie, Caserma, città conquistate | sconfitte, truppe perse, fame |
| 👑 Nobili | Municipio, città grandi, regno che si allarga | città perse, tasse basse, rivolte |
| 🙏 Sacerdoti | Tempio, la tua religione diffusa, la legge Cultura unica | Tolleranza, Integrazione, religioni straniere in città |

  La fame fa scendere tutte le classi, ma i Contadini e i Guerrieri più delle altre. (Più le leggi: vedi la tabella
  delle leggi.)
- **La contentezza è per città** (deciso il 17 dicembre): le 6 barre stanno nel pannello di ogni città; nella
  schermata del regno si vede la media.
- Una classe molto scontenta fa scoppiare la rivolta: così le rivolte hanno una causa chiara (vedi sotto).
- **😀 FATTO il 19 dicembre (passo 1, solo in Regni, js/contenti.js; i numeri sono proposte di Claude accettate
  dal giocatore):** ogni Città e Capitale ha le barre delle 5 classi (i 🙏 Sacerdoti arrivano con le religioni), da
  0 a 100. Ogni classe ha un **livello giusto**: 50 più i punti qui sotto. A ogni turno del padrone la barra si
  avvicina di **5** al livello giusto (con la fame scende di **10**). Una città nuova parte a **60**, una appena
  conquistata a **30**. 😀 sopra 60, 😐 tra 30 e 60, 😠 sotto 30.
  - 🌾 Contadini: scorta per almeno 4 giri +10; ogni Campo o Allevamento della città +2 (massimo +10); Dispensa +5;
    campo preso o distrutto dal nemico −10 (6 giri); fame −40.
  - ⚒️ Lavoratori: posto nei Quartieri (abitanti sotto l'80% del limite) +10; ogni Officina +5 (massimo +10); la
    città cresce +5; Quartieri pieni −10; fame −30.
  - 💰 Mercanti: Mercato +10; un Deposito nel regno +5; pace (nessuna battaglia da 8 giri) +10; guerra lunga (si
    combatte da più di 8 giri) −15; un Carro distrutto −10 (6 giri); fame −30.
  - ⚔️ Guerrieri: Caserma +10; una vittoria negli ultimi 6 giri +10; una città conquistata +15 (12 giri); più truppe
    perse che distrutte negli ultimi 6 giri −15; fame −40.
  - 👑 Nobili: la Capitale +10; città grande (più di 5.000 abitanti) +10; il regno ha preso una città negli ultimi
    12 giri +10; una città persa −20 (12 giri); fame −30.
  - Per tutti: città sotto assedio −10; appena conquistata −20 (12 giri). Le tasse arrivano con le leggi.
  - **😠 (sotto 30):** Contadini −25% di cibo dai campi; Lavoratori: Officine e Miniere a metà; Mercanti: il Mercato
    vende −25%; Guerrieri: le truppe che nascono lì −10% di danno per 6 giri; Nobili: la città dà −15% di soldi.
  - **Sopra 80: il premio del 10%** della stessa cosa (deciso il 19 dicembre: il giocatore non era sicuro, per non
    dare troppo; il premio resta piccolo e arriva solo **sopra 80**, non già col 😀 sopra 60).
  - Si vede: nel fumetto della città le 5 barrette con la faccina (e i guai, se ci sono); in «Altro» le barre con
    le ragioni («+10 Mercato · +10 pace») e l'effetto; nel pannello 💰 la media del regno. Solo per le città tue e
    degli alleati.
  - I bot non ci pensano ancora (si allenano alla fine di Regni).
- **🔥 FATTO il 19 dicembre (passo 2, solo in Regni):** la **rabbia** della città = 100 meno la media delle classi;
  +20 appena conquistata (12 giri), +10 lontana dalla Capitale (più di 15 cm), +10 sotto assedio. Sopra **70** è
  rossa (messaggio «🔥 la rabbia è alta»); da lì, col passo 4, partiranno i «⚠️ Disordini». Si vede nel fumetto
  (🔥 con la barretta) e in «Altro» con le ragioni.
  - **🔒 Carcere:** 10.000 soldi, **uno per città** (si mette dallo zoom con «Costruisci»): la rabbia scende di 15 per
    sempre, nessuna classe si arrabbia.
  - **⚖️ Patibolo:** 5.000 soldi, **uno per città**: una volta ogni 8 giri il bottone «⚖️ Giustizia» nel fumetto della
    città: rabbia −25 per 8 giri; Mercanti e Nobili +10, Contadini e Lavoratori −10 (sul livello giusto, per 8 giri).
    Nel gioco solo l'edificio, niente scene.

**🔥 La rivolta** (ideata il 17 dicembre)
- **Da dove nasce:** ogni città ha la sua barra della **rabbia**. Sale con le classi scontente della città e con le
  cose di quella città: la fame, essere appena conquistata, una cultura diversa dalla tua, la lontananza dalla
  Capitale, un assedio per fame. Una città lontana, conquistata e affamata si arrabbia prima della Capitale.
- **Quasi inaspettata, ma non ingiusta:** quando la rabbia entra nel rosso arriva l'avviso «⚠️ Disordini a …»
  (magari con un personaggio: «Il predicatore Barno parla contro le tasse nelle piazze»). Da lì la rivolta può
  scoppiare **dopo 1, 2 o 3 giri, a caso**: almeno 1 giro per reagire c'è sempre, ma non sai quanto tempo hai.
- **Quando scoppia:** nella città compaiono i **ribelli**, truppe vere di un colore a parte (circa 1 Soldato ogni 500
  abitanti). La città non produce più (niente soldi, niente cibo dai campi). Se i ribelli restano padroni della città
  per 3 giri, la città **diventa indipendente** (per ora neutrale).
- **Come si spegne:** **con la forza** (batti i ribelli: subito, ma quella classe si arrabbia ancora di più e le altre
  città lo vedono) oppure **con le buone** (togli la legge che dà fastidio, abbassi le tasse, mandi cibo col Carro:
  se la rabbia esce dal rosso, dopo 2 giri i ribelli tornano a casa da soli).
- **Ogni classe si ribella a modo suo** (si fa subito):
  🌾 Contadini: la rivolta con i ribelli in città; ⚒️ Lavoratori: prima lo sciopero (miniere ferme), poi la rivolta;
  💰 Mercanti: se ne vanno (molti meno soldi, niente ribelli armati); 🙏 Sacerdoti: proteste che fanno salire la
  rabbia nelle città vicine; ⚔️ Guerrieri: ammutinamento (alcune tue truppe passano ai ribelli); 👑 Nobili: colpo di
  stato nella Capitale (il governo cambia da solo e le leggi si azzerano, ma **non perdi mai il regno**).
- **La Capitale** non diventa mai indipendente: lì al massimo il colpo di stato.
- **Riprendersi una città ribelle:** come una città qualsiasi (se ha le mura, con l'Assedio).
- **La rivolta dei coloni:** lo Stato che ha mandato i coloni, se la sua cultura nella città supera il 30%, può dare
  l'ordine con «📣 Chiama la rivolta». I ribelli sono dalla sua parte e, se vincono, la città **passa a lui**. Più
  avanti (con gli stati fantoccio) potrà anche farla diventare uno stato alleato.
- **Per ora i ribelli li comanda un bot.** Più avanti (dopo tutto, vedi il piano di Regni): online compare un posto
  libero «🔥 I Ribelli di …» che un giocatore vero può prendere entrando nella stanza (si parte da come si rientra
  dopo essersi scollegati); sullo stesso telefono il gioco chiede «Chi comanda i ribelli? 🤖 Bot / 🙋 Un giocatore
  nuovo»; se i ribelli vincono, la città diventa il suo stato e gioca come gli altri (può anche riprendersi le città
  del suo vecchio stato). Un giocatore nuovo potrà anche entrare come rivoluzionario in una città molto arrabbiata.
- La fame fa scendere la contentezza (vedi il cibo).
- **Passo 1 FATTO il 22 dicembre** (`js/rivolta.js`), con queste decisioni nuove:
  - 🕊️ **Tregua:** nei 4 giri dopo la conquista di una città non può scoppiare niente (una città presa parte da circa
    90 di rabbia: senza Tregua ogni conquista porterebbe a una rivolta).
  - 🛡️ **Presidio:** ogni truppa di terra che combatte, dentro la città, toglie 5 di rabbia (al massimo 20). I Carri,
    le navi e gli aerei non contano.
  - Con la forza: la classe scende di 15 in quella città e di 5 nelle altre. Finita una rivolta, 6 giri di calma.
  - I ribelli sono al massimo 20; restano in città e sparano alle truppe del padrone che hanno a tiro. Una città
    indipendente non attacca nessuno: risponde solo a chi l'ha attaccata negli ultimi 6 giri.
  - Mentre la gente si calma, i 3 giri per l'indipendenza si fermano. Non si stacca nemmeno l'ultima città di chi è
    senza Capitale.
  - Dal 23 dicembre succede anche nelle città dei **bot**: adesso le sanno calmare (vedi il passo 2 dei bot).
  - **Passo 2 FATTO il 22 dicembre: ogni classe a modo suo** (si ribella la più arrabbiata):
    - ⚒️ **Lavoratori:** 3 giri di sciopero (ferme le Officine e le Miniere vicine), poi i ribelli.
    - 💰 **Mercanti:** se ne vanno. Rendita e Mercato a metà per almeno 6 giri, e comunque fino alla prossima rendita
      (arriva ogni 10 giri: se no spesso non si sentirebbe). Niente ribelli.
    - ⚔️ **Guerrieri:** ammutinamento, un terzo (almeno 1) delle truppe di terra che combattono entro 2 cm passa ai
      ribelli. Con le buone tornano dal padrone. Se lì non ci sono truppe, arrivano i Soldati ribelli.
    - 👑 **Nobili:** nella Capitale colpo di stato: via tutte le leggi, 2 giri senza produrre e senza fare leggi, poi
      Nobili a 80 in tutto il regno. Nelle altre città arrivano i ribelli. Con la legge Privilegi dei Nobili niente
      colpo di stato: tocca alla classe più arrabbiata dopo di loro.
    - Più avanti: il cambio di famiglia reale (dinastie), Sacerdoti e coloni (religioni e culture), i bot.
  - I ribelli sono già uno «stato» a parte: più avanti può diventare un giocatore vero o un bot.

**📜 Le leggi e il governo** (chat del 14-15 dicembre; l'idea è del giocatore, «leggi e ideologia dello stato»; le
leggi sono state **decise il 17 dicembre** (tabella sotto) e le prime 6 **FATTE il 19 dicembre**; il governo è ancora
da decidere)

*L'idea*
- Governo e leggi accontentano qualcuno e scontentano qualcun altro: non c'è la scelta giusta in assoluto, devi
  scegliere chi tenere contento a seconda di cosa ti serve. Ti senti un re che deve tenere insieme il regno.
- Ogni legge è uno scambio: un vantaggio e un prezzo.
- Solo 3 leggi attive alla volta, per non riempire il gioco di numeri.

*Le leggi proposte*
- ⚔️ **Leva obbligatoria:** più truppe e più economiche, ma meno lavoratori.
- 💰 **Tasse alte:** più soldi, ma la gente è meno contenta.
- 🍞 **Razionamento:** si mangia meno, ma la gente si arrabbia (deciso: vale tutto l'anno, vedi la tabella).
- 🛤️ **Libero commercio:** prezzi migliori, ma i lavoratori sono meno contenti.
- 🏗️ **Lavori pubblici:** edifici più economici, ma servono più soldi ogni giro.
- 🤝 **Tolleranza:** tutti sono contenti, ma l'unità del regno cresce piano (la cultura nelle città conquistate cambia
  più lentamente).
- 📜 **Cultura unica imposta:** l'unità cresce più in fretta, ma i popoli conquistati si arrabbiano e le rivolte
  aumentano. (Nella storia: Roma tollerava i culti dei popoli conquistati e resse a lungo; gli imperi che imponevano
  tutto avevano spesso rivolte.)
- 🏛️ **Integrazione:** i coloni stranieri accolti prendono più in fretta la cultura della città che li accoglie. Il
  rischio cala, ma anche un po' dei loro vantaggi (vedi i Coloni).
- Proposte di Claude (17 dicembre, da decidere): Tolleranza e Cultura unica sono il contrario una dell'altra, quindi
  non si possono avere attive insieme.

*Le leggi con bonus e prezzi* (**decise il 17 dicembre**, numeri da provare nel 🧪 Laboratorio). Ogni legge dà un
bonus vero e ha un prezzo: chi si arrabbia, e a volte un costo in più.

| Legge | Cosa ti dà | Cosa costa | Contenti | Scontenti |
|---|---|---|---|---|
| ⚔️ Leva obbligatoria | truppe a piedi −20% sul prezzo (deciso insieme) | −10% di produzione nelle miniere | Guerrieri | Lavoratori, Contadini |
| 💰 Tasse alte | +25% di soldi | — | nessuno | Mercanti, Lavoratori |
| 🍞 Razionamento | tutto l'anno si mangia il 25% in meno (la scorta dura di più) | la popolazione cresce più piano | nessuno | Contadini, Guerrieri |
| 🛤️ Libero commercio | il Mercato vende il cibo e il Banco i minerali il 20% più cari | — | Mercanti | Lavoratori |
| 🏗️ Lavori pubblici | edifici −25% | 500 soldi ogni giro per ogni città | Lavoratori | Nobili |
| 🤝 Tolleranza | la rabbia delle città conquistate sale più piano | la tua cultura si diffonde più piano | tutti un po' | Sacerdoti |
| 📜 Cultura unica | la tua cultura si diffonde il doppio più in fretta | più rabbia nelle città conquistate | Sacerdoti, Nobili | le città conquistate |
| 🏛️ Integrazione | i coloni accolti prendono subito la cultura della città; ogni giro (5%) un gruppo può integrarsi | i coloni integrati non danno più la caratteristica della loro cultura; i coloni non pagano per entrare | Mercanti | Sacerdoti, Nobili |

- **👑 Privilegi dei Nobili** (deciso il 19 dicembre: nessuna delle prime leggi accontentava i Nobili, e i Nobili
  scontenti fanno il colpo di stato; presa dalla storia vera: prima della Rivoluzione francese i nobili non pagavano
  le tasse): ti dà i Nobili contenti; costa il 10% di soldi in meno dalle città (i Nobili non pagano); contenti i
  Nobili, scontenti Contadini e Lavoratori.
- **📜 FATTO il 19 dicembre (passo 3, solo in Regni, js/contenti.js):** le prime 6 leggi: Leva obbligatoria, Tasse
  alte, Razionamento, Libero commercio, Lavori pubblici, Privilegi dei Nobili. **Al massimo 3** in vigore. Una legge
  approvata **entra in vigore il giro dopo** (idea del giocatore); una legge tolta si rimette **dopo 6 giri**.
  Contenti **+10**, scontenti **−10** sul livello giusto (le Tasse alte **−15**: danno tanto e non accontentano
  nessuno). Si cambiano dal pannello 💰 col bottone «📜 Leggi» (in 👑 Monarchia le cambi tu da solo, subito).
  Tolleranza e Cultura unica sono arrivate il 23 dicembre con le culture, Integrazione coi coloni negli altri regni. I bot usano le leggi dal 23 dicembre.
- **I coloni integrati** (idea del giocatore) non ubbidiscono più allo Stato che li ha mandati: quando quello chiama
  la rivolta, si ribellano solo i non integrati (se sono meno della metà dei coloni, la rivolta fallisce subito). Il
  padrone della città lo vede («🏛️ 3 gruppi di coloni su 5 si sono integrati»); chi li ha mandati no, lo scopre solo
  quando chiama la rivolta: conviene chiamarla presto. Integrati, diventano abitanti normali.

*🏛️ Il governo: deciso il 23 dicembre, in due passi (vale questo; più sotto le idee di partenza)*
- **Passo 1 FATTO (js/governo.js): i quattro governi e il cambio.** Si parte in Monarchia. Si cambia **dal giro 24**, poi
  ogni 24 giri. Vale subito, ma per 3 giri ci sono disordini: rabbia +15 in tutte le città.
  - 👑 Monarchia: Nobili +10. ⚔️ Governo militare: Guerrieri +10, Contadini e Mercanti −10, truppe −10% di soldi.
    🏛️ Repubblica: Contadini e Lavoratori +10, Nobili −10. 💰 Repubblica dei mercanti: Mercanti +10, Lavoratori −10, Banco +15%.
  - Colpo di stato: Monarchia → resta, ma cambia la dinastia; Governo militare → Monarchia; Repubbliche → Governo
    militare, ma solo se la media del regno è sotto 50. Non fa ripartire l'attesa dei 24 giri.
  - I cambi finiscono nella Storia. I bot cambiano governo dal 23 dicembre (vedi il passo 3 dei bot).
- **Passo 2 FATTO: Parlamento, decreto, elezioni**, solo nelle due Repubbliche.
  - Il Parlamento vota le leggi nuove e la guerra **che dichiari tu**. Togliere una legge è sempre libero; se ti attaccano
    ti difendi subito.
  - Un voto per classe, con la media del regno: sopra 60 sì, sotto 30 no, in mezzo sì solo se la proposta le piace (la guerra
    piace a Guerrieri e Nobili). I Sacerdoti votano se sono in almeno una città. I Mercanti contano doppio nella loro
    Repubblica. A pari voti passa. Il voto si vede prima di proporre.
  - ⚡ Decreto d'urgenza: si fa lo stesso, ma tutte le classi −10 per 6 giri; più decreti si sommano.
  - Elezioni ogni 24 giri dal cambio di governo (avviso 3 giri prima): con la media sotto 50 si perdono, e per 6 giri niente
    leggi nuove, nemmeno col decreto (la guerra sì, col voto).

*Chi può cambiare le leggi (dipende dal governo)*
- Le ideologie di oggi (tipo comunismo o fascismo) no, perché fanno sembrare il gioco di parte. Ci sono le forme di
  governo storiche: Monarchia, Repubblica, Governo militare, Repubblica dei mercanti (come Venezia).
- 👑 **Monarchia** e ⚔️ **Governo militare:** cambi le leggi da solo, subito. Il rischio sono le rivolte e i colpi di
  stato.
- 🏛️ **Repubblica** e 💰 **Repubblica dei mercanti** (idea del giocatore: in Repubblica non sei più capo assoluto):
  le decisioni grandi passano dal Parlamento (o Senato): cambiare una legge, alzare le tasse, dichiarare guerra. Il
  Parlamento vota secondo la contentezza delle classi sociali: se sono contente approvano quasi tutto, se sono
  arrabbiate dicono no. Elezioni una volta all'anno (24 giri): se perdi, per qualche giro il governo è debole e puoi
  fare meno cose, ma non perdi mai il regno. Il decreto d'urgenza scavalca il Parlamento, ma tutti diventano meno
  contenti.
- Cambiare governo si può, ma costa qualche giro di disordini.
- **Si parte sempre in 👑 Monarchia** (deciso il 17 dicembre: il gioco si chiama Regni, ci sono re e dinastie).
- **Il colpo di stato cambia la famiglia reale** (idea del giocatore, 17 dicembre): i Nobili scontenti fanno il colpo
  di stato nella Capitale e sale al trono una casata nuova («⚔️ Colpo di stato! La casata dei Velari è caduta: ora
  regna Orsino I della casata dei Montebruno»), con la sua caratteristica. Le leggi si azzerano, un paio di giri di
  disordini, ma il regno resta tuo (il giocatore è lo Stato). Poi i Nobili tornano contenti, così non si ripete
  subito. Finisce nella Storia. In Repubblica (niente re) il colpo di stato porta al ⚔️ Governo militare.
- Proposta di Claude (da decidere col governo): la Repubblica dei mercanti è troppo uguale alla Repubblica; darle
  qualcosa di suo (nel Parlamento contano di più i Mercanti, un bonus al commercio).
- **Niente altri governi:** quelli di oggi (comunismo, fascismo…) no; se ne riparla forse con Regni attraverso le
  epoche, arrivati all'epoca moderna.

*Quando:* le leggi si appoggiano su contentezza, classi sociali e rivolte (vedi il piano di Regni: si ideano insieme).

**Nomi**
- In Regni dai il nome anche a cultura, eserciti («l'Armata del Nord») e mezzi (navi, carrarmati). Le truppe a piedi
  hanno un nome a caso. I nomi sono facoltativi; online serve un filtro per le parolacce.

**Il rischio**
- Troppi numeri (governo, leggi, 5 classi, popolazione, cibo, stagioni): per questo solo 3 leggi e una barra con la
  faccina per classe. I bot hanno imparato a usarlo il 23 dicembre (passi 2 e 3 dei bot).

### 🛒 Il Carro con il cibo (FATTO il 17 dicembre, nel 🧪 Laboratorio)
- In Regni un mezzo che porta merci (Carro, Nave Carro…) porta anche il cibo: 1 punto di carico = 2 t, un Carro pieno
  40 t. «Carica cibo» dalla scorta di una tua città; «Scarica cibo» in una tua città o in quella di un altro
  giocatore (regalo o scambio), fin dove ci sta la scorta (il resto resta sul Carro).
- «🌾 Carica dai campi»: un tuo mezzo entro 0,3 cm da un tuo campo non collegato prende il cibo che c'è dentro.
- Le truppe lontane da casa con un tuo mezzo carico di cibo entro 1 cm mangiano da lì (5 t a giro) e non consumano la
  loro scorta: un esercito con il Carro dei viveri sta via più a lungo; se il nemico prende il Carro, prende il cibo.

### 🏛️ Il Municipio (FATTO il 17 dicembre, nel 🧪 Laboratorio)
- CORRETTO (31 dicembre): i campi collegati (e le truppe che mangiano vicino alla città) seguono il confine vero della città, non più il
  cerchio di quando è nata. L'Aeroporto dentro la città non conta più per conto suo: dove stava la piazza si può costruire. Se cambiando
  forma un campo resta scollegato, il gioco lo dice.
- Ogni Città ha il suo Municipio e la Capitale il suo Palazzo (Castello nel Medioevo, Reggia nell'Antichità): arriva
  gratis con la città, non si compra un secondo e non si toglie. Per ora fa solo da piazza (più avanti: leggi e
  Parlamento).
- Nello zoom lo tocchi e «↔️ Sposta»: dentro la città, la piazza e le vie lo seguono, le case si rifanno intorno.
  Gratis la prima volta, poi 2.000 soldi. Gli edifici della città stanno fuori dalla piazza.
- Per le regole la città resta dov'è (truppe, strade e distanze contano dal punto di sempre): cambia com'è fatta
  dentro. Se un giorno ci sarà l'assedio dentro la città, la piazza da difendere sarà quella nuova.

### 🏪 Il Deposito e lo scambio sicuro (FATTO il 17 dicembre, nel 🧪 Laboratorio)
- Decisi il 17 dicembre: allo scambio non vanno solo i Carri ma **qualunque truppa che porta cose** (nella Moderna
  tutte tranne i Soldati: Carro, Nave Carro, Aereo Carro, Nave, Sottomarino, Elicottero, Carrarmato). L'Aereo Carro
  solo se c'è un Aeroporto entro 1 cm dal Deposito; le navi arrivano entro 1 cm (il Deposito sulla costa).
  Il Deposito è un **edificio grande** (sulla mappa, come un Accampamento): **15.000 soldi**, vita 5.000, **al
  massimo 3** a testa, solo in Regni; non ha rendita e non tiene la tua merce (serve solo agli scambi).
- FATTO: nel Deposito «🤝 Scambi»: scegli con chi, quale tua truppa carica mandi (dai tutto il suo carico) e cosa
  vuoi (soldi, cibo o un materiale, e quanto). L'altro, nel suo turno, accetta scegliendo una sua truppa che porta
  quello che hai chiesto, o rifiuta. I bot rispondono subito: accettano se gli conviene (prezzi del Banco, il cibo
  200 soldi la tonnellata) e hanno una truppa pronta vicino a un loro edificio con la merce.
- Le truppe dello scambio vanno da sole (dritte, girando gli ostacoli), non contano nelle mosse; se le muovi o
  spari, lo scambio salta (al ritorno tornano solo libere); i bot non le toccano; niente carichi a mano. Al Deposito
  la merce resta bloccata; quando ci sono tutte e due si scambia e tornano da sole alla città più vicina, poi le
  scarichi tu. Se una truppa sparisce o scoppia la guerra lo scambio salta e la merce torna a chi l'aveva portata;
  se il Deposito è conquistato o distrutto la merce dentro è persa. Se una truppa non trova la strada per 3 giri,
  lo scambio salta.
- In Regni i bot cominciano in pace (dal 23 dicembre), quindi si scambia con loro finché non scoppia una guerra.
- Le idee del 15 dicembre (qui sotto) restano: le rotte commerciali, il filtro parolacce.

#### Le idee della chat del 15 dicembre (tutto da decidere)
Le idee sono del giocatore, il «come» è una proposta di Claude. Nel riassunto si chiamava «Mercato» (prima «deposito
di scambio»): deciso il 17 dicembre di chiamarlo **Deposito**, perché il Mercato è l'edificio della città che vende
il cibo in più. Solo in Regni (il normale si gioca anche su carta: i Carri che vanno da soli non si possono fare).
- **Perché:** nel Damamondo normale si può già scambiare (un Carro scarica soldi e materiali negli edifici degli
  altri), ma si basa sulla fiducia, si fa a mano e quasi nessuno lo nota. Lo scambio istantaneo era già stato
  rifiutato: la merce viaggia sempre davvero, con Carri e navi.
- **Lo scambio sicuro:** 1) la proposta: scegli un giocatore e proponi per esempio «500 ferro per 20.000 soldi»
  (anche il cibo); l'altro accetta o rifiuta (anche i bot); si sceglie in quale Deposito incontrarsi. 2) Il viaggio:
  tutti e due mandano i Carri con la merce. 3) Chi arriva per primo scarica e la merce resta bloccata (nessuno dei
  due la può prendere). 4) Quando arrivano tutti e due le merci si scambiano e ognuno riporta a casa sul suo Carro
  la merce dell'altro. 5) Se un Carro viene distrutto lo scambio salta e la merce nel Deposito torna a chi l'aveva
  portata; anche al ritorno i Carri si possono attaccare (conviene scortarli).
- **I Carri dello scambio non contano nel limite di mosse** (idea del giocatore), con regole contro gli imbrogli: si
  muovono da soli verso il punto d'incontro; portano solo la merce dello scambio, niente truppe; non combattono; se
  li prendi in mano per fare altro tornano a contare come mosse e lo scambio salta.
- **Il Deposito** (edificio grande sulla mappa, proposta 15.000 soldi): il punto d'incontro; si può costruire anche
  vicino al confine; lo può usare chi non è in guerra con te; si può attaccare (se un nemico lo conquista o lo
  distrugge, la merce bloccata dentro è persa). Da qui partono le rotte commerciali; la cultura Mercantile ci
  guadagna di più.
- **Le rotte commerciali** (dopo lo scambio sicuro): uno scambio che si ripete da solo, un Carro o una nave fa avanti
  e indietro finché uno dei due non lo interrompe; si può attaccare lungo la strada (pirateria e blocchi navali).
- ~~Filtro parolacce per i nomi: un'opzione all'inizio della partita, online la sceglie chi crea la partita~~:
  **cambiato e FATTO il 18 dicembre** (idea del giocatore): nelle ⚙️ Impostazioni personali c'è «🤬 Nascondi le
  parolacce» (acceso all'inizio). Vale solo per la chat e solo su quel telefono: chi lo spegne le vede, chi lo tiene
  acceso vede ★★★ anche se chi scrive l'ha spento. Link e numeri di telefono sono nascosti sempre, per tutti. Nei nomi
  di città, stati (e più avanti eserciti e navi) le parolacce restano **sempre vietate** («una città che si chiama
  così è poco realistica»).

### 🌊 I biomi marini di Regni (idea del giocatore e del cugino, chat del 14 dicembre; FATTI il 17 dicembre, nel 🧪 Laboratorio)
Prima il mare era tutto uguale, la terra aveva tanti biomi. Regola: ogni bioma nuovo deve cambiare qualcosa nel gioco,
non solo il colore. Regni è la modalità complicata e immersiva: **7 biomi**, ognuno con un ruolo diverso.
**Solo in Regni** (deciso il 17 dicembre): la mappa delle altre modalità non cambia. I biomi si calcolano dalla mappa
che c'è già (js/mare.js). Il Fiume e la Banchisa restano come sono.

| Bioma | Dove | Cosa fa |
|---|---|---|
| 🏖️ Acque basse | entro 1 cm dalla costa | le navi grandi (da carico, Vascello) ×0,6; il Sottomarino si vede; Reti 12 t |
| 🌊 Mare profondo | il resto | tutte le navi ×1,2; il Sottomarino è nascosto; 4 t |
| 🪸 Barriera corallina | chiazze nelle acque basse vicino a Giungla e Deserto | navi ×0,5 e -200 di vita a giro; Reti 16 t; non si costruisce niente **tranne le Reti** (deciso il 19 dicembre: prima erano vietate anche le Reti, e il «moltissimo pesce» non serviva a niente) |
| 🌿 Foresta di alghe (prima «Posidonia», nome cambiato il 17 dicembre) | chiazze nelle acque basse vicino a Pianura e Montagna | Reti 8 t, +1 ogni giro intatta, fino a 18 (deciso dall'utente: 18); i colpi dal mare agli edifici vicini (entro 1 cm) fanno **più** danni, ×1,25 (deciso dall'utente); una battaglia in mare o una costruzione lì vicino la rovina: si riparte da 8 |
| 🦪 Infiltrazioni fredde | 3-6 chiazze nel profondo, si vedono, sparpagliate in mari diversi (17 dicembre: prima potevano finire vicine) | la Stazione di pesca: 10 t di cozze a giro |
| 🌋 Sorgenti idrotermali | 2-4 chiazze nel profondo, **nascoste**, sparpagliate anche loro | le trova un Sottomarino che passa entro 1 cm (nelle epoche senza: una nave); le vede solo chi le ha trovate; sopra la Miniera sottomarina |
| 🪨 Scogliere | tratti di costa: quasi sempre su Montagna, Alta montagna e Glaciale, spesso nella Tundra (i fiordi), qualche volta in Pianura e Deserto | niente Porto; le navi entro 0,3 cm perdono 200 di vita a giro (non nel tuo Porto) |

D'inverno la pesca è la metà. Fiumi e laghi: Reti 6 t.
- Le scogliere solo su Montagna non c'erano quasi mai (nelle nostre mappe le montagne stanno all'interno): per questo
  anche Glaciale, Tundra e, più rare, Pianura e Deserto. In Damamondo si scende dalle navi solo dentro un tuo Porto,
  quindi «non si sbarca» vuol dire «niente Porto lì»: per invadere bisogna trovare una spiaggia, come in Normandia.
- **Il Porto dentro la città** (deciso il 19 dicembre): in Regni non basta più essere a 0,2 cm dall'acqua; il
  confine della città, quello che si vede nello zoom, deve **toccare l'acqua** (mare, fiume o lago). Il Porto va
  sul punto d'acqua della città più vicino al centro (ma non su scogliere o corallo). Fuori da Regni resta 0,2 cm.
- **Il Porto** è uguale a Damamondo normale: non pesca più (deciso dall'utente). Si pesca con:
  - **🎣 Reti da pesca** (piccole, 3.000 soldi): ferme come un campo, si mettono dallo zoom in acqua davanti alla tua
    costa (entro 1 cm dal tuo territorio). Il pesce arriva con le strade come quello dei campi; se no resta nelle
    Reti (fino a 20 t) e lo prende un Carro o una Nave Carro. Anche sul corallo (deciso il 19 dicembre).
  - **🦪 Stazione di pesca** (grande, 15.000 soldi): sopra un'Infiltrazione fredda. Le barche portano le cozze al tuo
    Porto più vicino collegato a una città.
  - **⛏️ Miniera sottomarina** (grande, 15.000 soldi, deciso dall'utente tra 10.000 e 15.000): sopra una sorgente che
    hai trovato; il dado sceglie rame (1-3), argento (4-5) o oro (6), con le quantità delle miniere, ogni 5 giri.
  - La Stazione e la Miniera si vedono e si possono attaccare. Si prendono con le navi: una tua nave entro 0,6 cm e
    nessun suo difensore entro 2 cm. Per questo serve una flotta per difenderle (si combatte in mare anche lontano
    dalle città).
- **Le cozze** (deciso dall'utente): un cibo caro, sfamano come il resto (non di più) ma servono per la varietà del
  cibo (quando la faremo: le città che le mangiano sono già segnate). Se avanzano, il Mercato le vende al triplo.
- I disegni: nello zoom acque basse chiare, profondo scuro, corallo turchese con i rametti rosa e arancioni, la
  Foresta di alghe verde scuro con i nastri, le infiltrazioni con le cozze e le bollicine, le sorgenti (solo se le hai
  trovate) con i camini e il fumo nero, le scogliere grigie con le rocce. Sulla mappa normale le sfumature.
- **Per dopo:** il petrolio con le piattaforme sulle piane abissali del profondo; forse i noduli di manganese.
- **In sospeso** (solo idee): nessuno.
- **Scartati:** Mangrovie (sarebbero una Banchisa calda), Laguna, Corrente marina, Mare in burrasca, Estuario,
  Montagne sottomarine, mare con fondo roccioso. (Le «Foreste di alghe» erano scartate perché simili alla Posidonia:
  ora la Posidonia si chiama così.)

### ⚔️ Le truppe nuove di Regni (chat del 12-13 dicembre; FATTE il 17 dicembre, nel 🧪 Laboratorio, js/truppe.js)
**Da dove viene:** il Damamondo moderno aveva poche truppe (Soldato, Carrarmato, Elicottero, navi e mezzi che
portano). In Regni servono scelte vere: ogni truppa deve avere qualcosa che la batte (**sasso-carta-forbice**):
i mezzi temono i Fanti anticarro, chi vola teme Contraerea e Caccia, i Fanti temono Soldati, Carrarmati e Lanciarazzi.

**Deciso:**
- **Solo in Regni**, solo nell'epoca moderna. Nel Damamondo normale non cambia niente (e le truppe nuove non vanno
  nelle regole pubbliche né in llms.txt).
- **Niente munizioni** (troppo complicato da seguire sul telefono).
- **Il Carrarmato in Regni:** vita 3.500 (invece di 5.000) e colpisce 2 truppe (1.500 + 750). Prezzo uguale.
- **Il Medico al posto della pozione Curatruppe** (e al posto dell'edificio Medici, tolto).
- **I gradi** (proposta B, FATTA il 17 dicembre): dopo 3 colpi la truppa diventa ⭐ Veterano (+10% vita e danno), dopo
  8 🌟 Élite (+25%). Una stellina sul pallino (argento Veterano, oro Élite) e un messaggio quando succede. Vale per
  tutte le truppe di Regni. **Cambiata il 18 dicembre: vedi «🎖️ I gradi nuovi» qui sotto (da fare).**

**🎖️ I gradi nuovi (decisi il 18 dicembre, nella chat a voce; da fare, solo in Regni)**
- **Perché:** con 3 colpi diventavano veterane quasi tutte le truppe che combattono. Nella vita reale il **veterano**
  è chi ha combattuto **a lungo**; l'**élite** sono le truppe scelte (come le forze speciali). Nel gioco l'Élite resta
  il gradino sopra il Veterano, ma molto più difficile: così si capisce subito la scala recluta → veterano → élite,
  senza edifici nuovi (un'Accademia che addestra a pagamento: idea per più avanti; la Caserma continua a non fare
  veterani).
- **⭐ Veterano:** almeno **24 giri di servizio** (1 anno, contati da quando la truppa è comprata) **e** la sua
  **impresa** (vedi la tabella). Stare fermi in Caserma per un anno non basta.
- **🌟 Élite:** solo un Veterano, dopo **altri 24 giri** (48 in tutto) **e** l'impresa più grande. Rarissima.
- I bonus restano: +10% vita e danno il Veterano, +25% l'Élite. La stellina e il messaggio restano.
- **Ogni truppa si guadagna il grado facendo il suo mestiere.** Chi non ha un mestiere chiaro usa la **regola
  generale**: aver combattuto in tanti giri diversi (un giro conta se la truppa ha sparato o è stata colpita).
- I numeri delle imprese sono proposte di Claude, da provare nel 🧪 Laboratorio (con i bot, come per le truppe):

| Truppa | Impresa per ⭐ Veterano | Impresa per 🌟 Élite |
|---|---|---|
| Soldato | regola generale: ha combattuto in 5 giri | ha combattuto in 15 giri ed è sopravvissuto con meno di metà vita |
| 🚀 Fante anticarro | ha distrutto 2 mezzi | ne ha distrutti 5 |
| ⚕️ Medico | ha curato 1.000 di vita | ne ha curata 3.000 |
| Carrarmato leggero | incursioni veloci: ha distrutto 3 truppe | ne ha distrutte 8 |
| Carrarmato | ha distrutto 3 truppe | ne ha distrutte 8 |
| Carrarmato pesante | sfondare: 5.000 di danno a edifici, mura o ponti | 15.000 |
| Lanciarazzi multiplo | ha colpito 20 truppe (ogni truppa colpita conta) | 60 |
| Contraerea | ha abbattuto 2 truppe che volano | 5 |
| ✈️ Caccia | ha abbattuto 2 aerei o elicotteri | 5 |
| 💣 Bombardiere | 10.000 di danno a edifici, mura o ponti | 30.000 |
| Elicottero | sostegno sotto il fuoco: 5 sbarchi di truppe entro 3 cm da un nemico, o 3 truppe distrutte | 15 sbarchi, o 8 truppe |
| Sottomarino | ha affondato 2 navi | 5 |
| ⚓ Nave | regola generale: ha combattuto in 5 giri | 15 giri e sopravvissuta con meno di metà vita |
| 🚤 Corvetta (quando arriva) | ha affondato 1 Sottomarino | 3 |
| 🛡️ Corazzata (quando arriva) | ha bombardato: 10.000 di danno a città, coste o mura | 30.000 |
| 🛫 Portaerei (quando arriva) | i suoi aerei, decollati da lei, hanno distrutto 5 truppe | 15 |

- Carro, Nave Carro e Aereo Carro non combattono: niente gradi.
- Le truppe già Veterane o Élite nelle partite salvate restano come sono.
- Nel fumetto della truppa si vede a che punto è: «⭐ Veterano: 18/24 giri · 1/2 mezzi distrutti».
- **FATTO il 18 dicembre (solo in Regni):** i gradi nuovi al posto dei vecchi (3 e 8 colpi) con tutte le imprese
  della tabella; le truppe comprate prima di Regni contano dal giro in cui la partita è diventata Regni.
- **Il Lanciarazzi non salta il turno** (non convinceva): invece non può tirare a chi è a meno di 1,5 cm (regola di
  Claude, scelta dal giocatore). Così ha bisogno di qualcuno davanti che lo protegga.
- **Il Caccia fa 200 a terra** (non 0). **Il Carrarmato leggero ha anche lui il colpo su 2 truppe.**
- **Il Bombardiere:** bombardamento a tappeto su 3 truppe (deciso il 17 dicembre).

| Truppa | Vita | Danno | Gittata | Velocità | Costo |
|---|---|---|---|---|---|
| 🚀 Fante anticarro | 100 | 70, ×8 contro i mezzi (560) | 1,5 | come il Soldato | 10.000 + 2 t rame, 2 t piombo |
| ⚕️ Medico | 100 | non spara: cura 50 a giro chi va a piedi entro 1 cm (lui compreso); usa lo sparo del turno | – | come il Soldato | 8.000 + 1 t rame |
| Carrarmato leggero | 2.000 | 800 su 2 truppe (800 + 400) | 2 | 1,5 × Carrarmato | 70.000 + 2 t ferro, 800 l petrolio, 5 t piombo |
| Carrarmato (Regni) | 3.500 | 1.500 su 2 truppe (1.500 + 750) | 2 | uguale | uguale (125.000 …) |
| Carrarmato pesante | 6.000 | 2.500 su 2 truppe (2.500 + 1.250) | 2,5 | 0,7 × Carrarmato | 200.000 + 2 t titanio, 2.500 l petrolio, 15 t piombo |
| Lanciarazzi multiplo | 1.000 | 600 su 4 truppe; non sotto 1,5 cm | 5 | come il Carrarmato | 90.000 + 2 t ferro, 1.000 l petrolio, 12 t piombo |
| Contraerea | 1.500 | 1.000 a chi vola, 50 a terra | 4 | come il Carrarmato | 60.000 + 1,5 t ferro, 800 l petrolio, 8 t piombo |
| ✈️ Caccia | 2.500 | 1.000 a chi vola, 200 a terra | 4 | 10 (velocissimo) | 100.000 + 1 t titanio, 2.000 l petrolio, 6 t piombo |
| 💣 Bombardiere | 2.500 | 400 su 3 truppe (bombardamento a tappeto), ×5 a edifici, mura e ponti (2.000) | 2 | 6 | 150.000 + 1,5 t titanio, 3.000 l petrolio, 10 t piombo |

- Fanti anticarro, Medici, Carrarmati, Lanciarazzi e Contraerea si comprano in Capitale, Città e Accampamenti;
  **Caccia e Bombardiere nell'Aeroporto** e nascono dentro l'Aeroporto.
- ~~Caccia e Bombardiere tornano all'Aeroporto se sono troppo lontani (6 e 10 cm), senza Aeroporto precipitano~~:
  **tolto il 17 dicembre** (al giocatore non convinceva: il Caccia era legato all'Aeroporto e inutile; l'Elicottero
  non aveva la regola). Ora si comprano e nascono solo nell'Aeroporto (serve la pista, il nemico ha un motivo per
  attaccarlo), poi vanno dove vogliono, come l'Elicottero. Scartata anche l'Intercettazione del Caccia (senza il limite
  non serve; si può aggiungere più avanti).
- Il Medico cura solo chi va a piedi (Soldati, Fanti anticarro, Medici), suoi o alleati; non cura i mezzi.
- I bot comprano le truppe nuove guardando i nemici: tanti mezzi → Fanti anticarro; chi vola → Contraerea (e Caccia se
  hanno un Aeroporto); tanti fanti → Lanciarazzi; poi Medici e Carrarmati leggeri (il Difficile anche i pesanti e i
  Bombardieri).
- **Prove dei bot (17 dicembre):** 5 partite di 70 giri senza errori. In Regni i bot comprano pochi mezzi perché i
  soldi sono pochi (succedeva anche prima); comprano soprattutto Soldati, Medici e qualche Fante anticarro, e con i
  Medici restano vive quasi il triplo delle truppe. Duelli a parità di soldi (400.000): i Fanti anticarro battono tutti
  i mezzi ma perdono coi Soldati; il Lanciarazzi batte Soldati e Fanti da lontano ma perde col Carrarmato vicino; la
  Contraerea batte gli Elicotteri; il Carrarmato pesante batte quello normale 26 a 14; il leggero pareggia quasi.
  Il Caccia (3 per 360.000) perdeva contro 5 Elicotteri: **deciso il 17 dicembre** prezzo 100.000 e vita 2.500 (un
  misto delle due proposte). Il Bombardiere: vita 2.500 e colpisce 3 truppe. Nuovi duelli: 4 Caccia battono sempre
  5 Elicotteri e 2 Bombardieri, perdono con la Contraerea e i Carrarmati; il Bombardiere resta debole contro le truppe
  (il suo lavoro sono città, mura e ponti: 4.000 a turno in due).

**Seconda ondata delle truppe:** Medico e Bombardiere FATTI subito (il giocatore ha chiesto di farli insieme).
Portaerei e Genio più avanti (il Genio con le Mura a pezzi). **Centrale nucleare:** dopo.

**🚢 Le navi nuove di Regni (decise il 17 dicembre; i prezzi si decidono insieme; solo in Regni, nel Damamondo
normale le navi restano come sono).** Come i carrarmati (leggero, normale, pesante), più una speciale:

| Nave | Il suo compito | Vita | Danno | Gittata | Velocità |
|---|---|---|---|---|---|
| 🚤 Corvetta (nave leggera) | caccia ai Sottomarini: li vede entro 2 cm anche nel mare profondo e fa ×3 contro di loro | 1.500 | 300 | 2,5 | 1,5 × Nave |
| ⚓ Nave (c'è già) | tuttofare | 3.500 | 500 | 3 | uguale |
| 🛡️ Corazzata (nave pesante) | bombarda coste, città e mura (×2 a edifici e mura); **debole contro Sottomarini e Bombardieri** (riceve il doppio) | 7.000 | 1.000 | 4 | 0,6 × Nave |
| 🛫 Portaerei | un aeroporto che si muove: porta **6 Caccia + 3 Elicotteri** che decollano e atterrano (i Bombardieri no: quelli veri sono troppo grandi); se affonda, affondano anche gli aerei sopra | 7.000 | 100 contro tutti | 3 | 0,8 × Nave (più veloce della Corazzata, come nella realtà) |

- La vita di Corazzata e Portaerei è uguale (7.000), deciso dal giocatore: 8.000 era «come una città».
- Perché è vero: le portaerei corrono (circa 55 km/h, controvento per far decollare gli aerei), le vecchie corazzate
  erano più lente; le corazzate sono sparite perché aerei e sottomarini le affondavano (la Prince of Wales e la
  Repulse nel 1941, la Yamato nel 1945).
- **Prezzi, punti e quando (decisi insieme il 17 dicembre; si fanno dopo l'Assedio):**

| Nave | Soldi | Materiali | Punti cose | Punti truppa |
|---|---|---|---|---|
| 🚤 Corvetta | 8.000 | 300 l di petrolio, 2 t di rame, 1 t di piombo | 5 | 50 |
| ⚓ Nave (c'è già) | 15.000 | 500 l di petrolio, 3 t di rame, 2 t di piombo | 10 | 200 |
| 🛡️ Corazzata | 60.000 | 3 t di ferro, 2.000 l di petrolio, 10 t di piombo | 5 | 50 |
| 🛫 Portaerei | 150.000 | 2 t di titanio, 3 t di ferro, 3.000 l di petrolio, 5 t di piombo | 20 | 200 + hangar |

  - La Portaerei ha **due spazi separati**: l'hangar (6 Caccia + 3 Elicotteri, che decollano e atterrano e non usano i
    punti truppa) e la stiva normale (un Elicottero nella stiva conta 15 come sempre). Gli aerei si comprano a parte:
    piena costa più di 1 milione, per questo «se affonda, affondano anche gli aerei» pesa davvero.
  - La Corazzata ha poco spazio (piena di cannoni e corazza): per portare un esercito c'è la Nave o la Nave Carro.
  - I numeri si controllano nel 🧪 Laboratorio con le prove dei bot, come col Caccia.
- **🔱 Il Sottomarino contro le navi (deciso il 18 dicembre, nella chat a voce; da fare, solo in Regni):** nella realtà
  il sottomarino nasce per affondare navi. Tiene i suoi **500 di danno** di base e fa **1.000 contro tutte le navi**
  (×2). È l'unico bonus nuovo: niente altri bonus per non riempire il gioco di tabelle. Si lega alla Corazzata già
  debole contro i Sottomarini. Partire da 1.000 e provarlo coi bot nel 🧪 Laboratorio (se è poco, ×3 = 1.500). Nel
  Damamondo normale il Sottomarino resta com'è.
  - **Deciso il 18 dicembre:** fa 1.000 anche contro gli altri Sottomarini. I bonus **non si sommano**: la Corazzata
    da un Sottomarino prende 1.000 (non 2.000), da un Bombardiere il doppio come detto.
- **FATTO il 18 dicembre (solo in Regni):** 🔱 Sottomarino ×2 contro tutte le navi; 🚤 Corvetta, 🛡️ Corazzata e
  🛫 Portaerei nel Porto, coi numeri e i prezzi delle tabelle sopra. La Portaerei: gli aerei atterrano toccandola
  entro 1 cm («🛬 atterra») e decollano col bottone «Fai scendere» («🛫 decolla»); i Caccia e gli Elicotteri che
  decollano da lei contano per la sua impresa. Se affonda, affondano anche gli aerei dell'hangar.
  - **I punti degli eserciti e delle flotte in Regni (decisi insieme il 18 dicembre, FATTI; tetto sempre 100):**
    Carrarmato leggero 10, Contraerea 10, Caccia 10, Bombardiere 20 (a terra e in flotta), Carrarmato pesante 25,
    Aereo Carro 50, Corvetta 10, Corazzata 30, Portaerei 40; Elicottero 15, Nave 20 e Nave Carro 35 restano.
    🔱 **I Sottomarini vanno in gruppo tra loro** (i «branchi di lupi» della Seconda guerra mondiale), 15 punti l'uno:
    al massimo 6, cioè 6.000 alle navi in un giro (con 10 punti sarebbero stati 10.000, troppi). Mai con altre navi.
    Tutto solo in Regni: nel Damamondo normale i punti e il Sottomarino da solo restano come prima.
  - **Il sonar (deciso il 18 dicembre):** in Regni solo la Corvetta ha il sonar, di **2 cm** (prima era 1,5); la ⚓ Nave
    non lo ha più (nel Damamondo normale la Nave tiene il suo sonar di 2 cm).
  - Dal 23 dicembre le comprano e le usano anche i bot (vedi il passo 4 dei bot).

### 🗺️ Il piano di Regni (deciso il 17 dicembre)
1. Le truppe nuove (FATTO).
2. Gli edifici della seconda ondata: Muratori, Caserma, Mura a pezzi (l'edificio Medici è tolto).
3. L'Assedio dentro Regni (vedi sotto): è già tutto deciso, si costruisce per primo.
3b. (FATTO il 18 dicembre) Subito dopo l'Assedio, tutto insieme: 🚢 le navi nuove (Corvetta, Corazzata, Portaerei), 🎖️ i gradi nuovi
   (Veterano ed Élite) e 🔱 il Sottomarino che fa 1.000 contro le navi.
3c. **(deciso il 19 dicembre, cambia l'ordine del 18) Si va avanti con Regni**: Carcere e Patibolo, contentezza,
   leggi e rivolta, culture, religioni, governo e dinastie. Il 🗺️ generatore 7 e ⚖️ i kit (anche i ⛵ Navigatori)
   si fanno **alla fine, prima di allenare i bot** (punto 6). Vedi «🗺️ Il generatore 7 e ⚖️ i kit» qui sotto.
3d. **La lista del 20 dicembre** (l'utente ha giocato una partita in Regni coi bot).
   **FATTO il 22 dicembre:**
   - La carta del terremoto (e del maremoto) dice quanti edifici per tipo («Miniera ×40») e scorre: OK si vede sempre.
   - Sulla strada raddoppiano tutte le truppe di terra di Regni (prima solo Soldato e Carrarmato), mai il Carro; si può
     toccare anche un punto in mezzo alla strada, non solo un edificio.
   - Medico, Meccanico e Fante anticarro non lasciano più un Soldato quando muoiono.
   - Ponti in Regni: sul livello 2 passa anche il Carro; sul livello 1 nessun mezzo (nemmeno quelli nuovi). Fuori da
     Regni il Carro resta come prima.
   - Una truppa che si fermava sul bordo del ponte non ripartiva più: corretto in tutte le modalità.
   - **Cassa unica:** in Regni Porto e Aeroporto dentro una città usano la cassa della città. Quello che si costruisce
     dentro una città lo paga la città, anche se lì vicino c'è un altro edificio.
   - Via i pezzi di muro e il loro miglioramento dal negozio di Regni (le mura si fanno dallo zoom).
   - Carro, Nave Carro e Aereo Carro (Damamondo normale e Regni): il petrolio serve anche nell'opzione col titanio
     (500 kg, 1 t, 2,5 t, come nell'opzione col ferro).
   - Il Carrarmato leggero si compra anche con 500 kg di titanio al posto delle 2 t di ferro.
   **C'era già:** il cibo passa con le strade (le città collegate lo mettono insieme); 1 punto di carico = 2 t di cibo.
   **FATTO il 22 dicembre, seconda parte (decisa con l'utente; tutto solo in Regni):**
   - 🍞 **Fame delle truppe:** nessuna punizione. Chi mangia recupera il **5% della vita a giro**, chi non mangia no.
     Vicino a una Caserma, nel Porto o nell'Aeroporto resta il 10% (i due non si sommano).
   - 🍽️ **Varietà del cibo:** +5 di contentezza per ogni tipo oltre il primo, le cozze +10, al massimo +20, per tutte e
     5 le classi. Un tipo conta se è arrivato in città negli ultimi 8 giri. Il cibo portato dal Carro non conta come tipo.
   - 🗑️ **Demolire** (in «Altro», con conferma): gratis e senza rimborso; non le Città e la Capitale; non con una
     truppa nemica entro 3 cm, di terra, di mare o aerea (se no chi sta per perdere un edificio lo cancella apposta).
     Quelle che adesso non si vedono, come il Sottomarino nascosto, non contano.
   - 💰 **Il cibo si vende a 50 soldi a tonnellata** (prima 100), le cozze sempre al triplo (150). Per i bot, negli
     scambi, il cibo vale 100 (prima 200): resta il doppio del Mercato.
   - ⛺ **Accampamenti:** Dispensa e Caserma intorno alle tende (entro 0,3 cm). **Limite: una per tipo in ogni
     Accampamento.** Niente Pozzo: gli abitanti di un Accampamento non danno soldi e mangiano. Se diventa Città restano.
   - 🌍 **Terremoto e maremoto** danneggiano ma non distruggono: lasciano sempre almeno 500 di vita.
   - ⛏️ **Miniera, Porto e Aeroporto dentro il confine di una città** sono collegati da soli e usano la cassa della
     città. I Campi no: quelli vogliono la strada.
   - 🔧 L'Officina resta com'è.
   **🃏 Carte degli eventi per Regni: FATTE il 22 dicembre** (`js/eventi.js`, un mazzo solo per Regni; le altre modalità
   tengono le loro carte). Decisioni:
   - Ogni carta esce solo nella sua stagione e solo se sulla mappa c'è quello che serve (deserto, ghiacci, vulcani,
     navi…); la stessa carta non esce due volte di fila. Il maltempo (pioggia, vento, tempesta, nebbia, notte, sabbia,
     strade, neve, aurora) dura **1 giro**, le altre cose 3 giri.
   - Tolte: Primavera e Fiera degli alchimisti. Al loro posto Buon raccolto (campi +50%) e Fiera dei mercanti (cibo al
     doppio, Mercanti +10).
   - Nuove: Nevicata (d'inverno al posto della pioggia), Carestia (campi a metà), Profughi (500 abitanti in una città),
     Predicatore (rabbia +15 in una città per 6 giri).
   - Rifatte: Festa (contentezza +10, niente soldi), Età dell'oro (niente a chi ha la Capitale in rivolta), Epidemia
     (−10% degli abitanti nelle città, −5% col Pozzo; non tocca le truppe), Terremoto (entro 10 cm da un punto, mura
     comprese), Vena (anche Miniere sottomarine, non quelle in sciopero), Meteoriti (sconta tutti i mezzi), Ondata di
     caldo (solo d'estate; gli edifici sul ghiaccio perdono 2.000), Inverno gelido (solo d'inverno; alla fine chi è sul
     fiume torna a riva).
   - La lava non cancella più una città di Regni: la lascia abbandonata, come l'Assedio.
   - Nelle altre epoche di Regni restano le carte dell'epoca; Festa e Predicatore come sopra solo nell'epoca di oggi.
   **🌦️ Gli effetti delle carte, rifatti il 23 dicembre** (`js/cardfx.js`; valgono per tutte le modalità). All'utente
   piacevano poco soprattutto quelli che restano mentre si gioca (sabbia, mare mosso e altri). Decisioni:
   - **Il terreno cambia davvero, sotto le truppe.** Col gelo i fiumi si disegnano come Banchisa, col caldo la Banchisa
     diventa mare con le lastre alla deriva, col mare in tempesta il mare è più scuro (anche fuori dalla mappa, così non si
     vede il taglio), con la sabbia il Deserto è più scuro e pieno di dune. Cambia solo il disegno (`DM.weatherMap`): le
     regole guardano sempre la mappa vera. Prima ghiaccio e caldo coprivano truppe ed edifici: era un errore.
   - **Sopra si muove solo il leggero:** onde che si rompono e schiuma sulla costa, nuvole di sabbia e mulinelli, tende
     dell'aurora, banchi di nebbia, foglie nel vento, luci che tremolano di notte, cerchi d'acqua sulle strade allagate.
   - **Le truppe si leggono sempre:** nebbia, sabbia e ombre si diradano attorno a truppe ed edifici. Mai attorno a quello
     che chi guarda non può vedere (sottomarini nascosti), se no la nebbia direbbe dove sono.
   - Con le animazioni spente resta solo il terreno cambiato. Quando si muove solo il tempo bastano 30 disegni al secondo.
   - Rifatte anche tutte le animazioni brevi delle carte: figure grandi uguali a ogni ingrandimento, e quella dei Profughi
     e del Predicatore guarda la città giusta.
   - **La tempesta** rallenta a metà **tutte** le navi, anche i Sottomarini. La regola era già così: la carta nominava solo
     Navi e Navi Carro, adesso il testo è giusto.
4. Contentezza e classi sociali, leggi e rivolta: **ideate tutte a parole il 17 dicembre** (sono tre pezzi dello
   stesso meccanismo: ogni legge fa arrabbiare qualche classe, e le classi arrabbiate fanno le rivolte). Si
   costruiscono dopo l'Assedio: prima contentezza e leggi insieme, poi la rivolta. (Il 17 dicembre per un momento
   erano state messe prima dell'Assedio; poi sono cresciute e si è deciso di fare prima l'Assedio, che era già pronto.)
5. Culture, religioni, leggi, governo, dinastie.
6. Prima dei bot: 🗺️ il generatore 7 (la mappa nuova) e ⚖️ i kit (i ⛵ Navigatori più deboli e gli altri kit).
   Poi i bot che sanno fare tutto (imparano sulle mappe definitive) e una partita di prova; con loro si controllano
   gli altri kit con le partite tra bot.
- **Uscita per tutti: verso maggio 2027** (deciso in un'altra chat, ricordato il 18 dicembre). Prima esce dal
  🧪 Laboratorio; online col Laboratorio si può già giocare (si possono fare partite di prova con gli amici). Le idee
  «dopo tutto» (giocatori nuovi a metà partita, stati fantoccio, rivoluzionari) possono arrivare dopo l'uscita.
- La città customizzata «non manca tanto»: non è più un lavoro grande a parte.
- Le rotte commerciali: non ancora.
- **🏆 Le classifiche** (idea del giocatore, decisa il 17 dicembre): un pulsante «🏆 Classifiche» vicino a «📜 La
  storia». Schede in alto, sotto la classifica dal primo all'ultimo col numero e una freccia ⬆️⬇️ rispetto al giro
  prima. 🏰 Stati: più ricco, più popoloso, più grande (territorio), più città, esercito più forte, più cibo.
  🏙️ Città: più popolosa, più ricca, più contenta, più arrabbiata, più cibo in scorta. 🙏 Religioni: più seguaci, in
  più città. 🎭 Culture: più persone, in più città. 👑 Re: regno più lungo, più città conquistate. Filtri: «Tutti» /
  «Solo le mie», i primi 5 / tutta la lista. **Online:** la posizione la vedono tutti, il numero esatto solo per le
  cose tue e dei tuoi alleati. La prima parte (stati e città: numeri che ci sono già) è piccola e si può fare quando
  si vuole; Religioni, Culture e Re quando arrivano quelle cose.
  **FATTE il 23 dicembre, tutte e cinque le schede** (`js/classifiche.js`, prove in `tests/classifiche.test.js`; solo in
  Regni). Scelte di Claude, confermate dal giocatore:
  - Si aprono dal bottone 📜 in alto: dentro ci sono «📜 La storia» e «🏆 Classifiche» (un bottone in più in alto non ci
    sta sul telefono). Anche a partita finita, con un bottone suo.
  - Il lucchetto 🔒 sui numeri degli altri vale sempre, non solo online (così è come le notizie dei regni). Le religioni
    non sono di nessuno: il numero lo vedono tutti. A partita finita, o guardando solo bot, si vede tutto.
  - Il nome di un sovrano straniero lo sa solo chi ha i coloni nella sua Capitale (sopra il 20%); gli altri leggono «Un
    sovrano di …». Restano in classifica anche i sovrani morti, col soprannome.
  - A pari merito stessa posizione. Se sei fuori dai primi 5, la tua riga si vede lo stesso in fondo.
  - La freccia confronta con l'inizio del giro prima. L'esercito è la somma del danno delle truppe; i soldi sono solo
    quelli nelle casse (non i materiali). Nelle altre epoche di Regni ci sono solo Stati e Città.
  - Mentre la finestra è aperta gli avvisi normali aspettano (coprivano le schede); passano le richieste, la chat e «Tocca
    a te».
- **Dopo tutto il resto (idee del giocatore, 17 dicembre):** giocatori nuovi che arrivano durante la partita (i
  giocatori aumentano); gli stati fantoccio; un rivoluzionario che prova a fare la rivoluzione in uno stato che c'è
  già, per fare il suo stato o ricreare quello che c'era. Per questo la rivolta va pensata già in modo che una città
  ribelle, più avanti, possa diventare un giocatore nuovo (un bot) invece che solo neutrale.

**L'Assedio dentro Regni (deciso il 17 dicembre):** le battaglie **non** sono forzate (in Regni non si gioca una
Battaglia a parte ogni volta che due eserciti si incontrano). L'Assedio invece sì, per l'immersione: **una città con le
Mura si conquista solo vincendo l'Assedio**, giocato con le truppe vere che sono lì vicino e le mura vere, più corto
della modalità, e le perdite restano anche dopo; se l'attaccante perde, si ritira. Le città senza mura si conquistano
come adesso. Va un po' adattato rispetto alla modalità Assedio.

**⚔️ Come si gioca l'Assedio in Regni (deciso il 17 dicembre, da fare):**
- **Prima** si fanno gli eserciti visti da vicino nello zoom forte (pedine come nella Battaglia), **poi** l'Assedio.
- **Si gioca nello zoom forte, non è uno scenario nuovo.** Intorno alla città assediata c'è una **zona delimitata**
  (la città più 3 cm): chi ci sta dentro fa parte dell'assedio. Se scorri verso un altro posto, vedi solo il bordo
  della zona.
- **Parte da solo:** quando una truppa di terra **finisce la mossa** entro 3 cm da una città nemica (in guerra) con
  un anello di mura chiuso (anche le mura vecchie). Arriva una notifica a tutti e due. Chi passa soltanto non fa
  partire niente.
- **Non blocca la partita e non ha un limite di giri:** resta aperto per più turni. Nel tuo turno entrare in un
  assedio costa **1 mossa** della mappa grande, e dentro hai un tot di **mosse e spari** per quel turno (un altro
  assedio costa un'altra mossa). Intanto continui a giocare anche nella mappa grande.
- **Quante mosse e spari:** si usa la scala **media** della modalità Assedio, per tutte le città (anche la Capitale):
  **20 mosse e 20 spari** a turno in ogni assedio. (Piccola 10: troppo poche per un esercito vero; grande 40: turni
  troppo lunghi sul telefono.)
- **Dentro la zona** le truppe si muovono solo nello zoom; nella mappa grande si vedono come un unico grande esercito.
- **Chi è assediato** può rispondere o ignorare l'assedio e continuare la sua partita. **Niente difesa automatica.**
- **Come finisce:**
  - chi attacca **conquista la piazza e la tiene per 2 giri** (è ancora sua all'inizio del suo turno per 2 volte di
    fila) → prende la città; così chi difende ha 2 turni per riprenderla;
  - chi attacca **distrugge il Municipio** → prende la città, ma deve comprare un Municipio nuovo;
  - chi attacca **si ritira** o **non ha più truppe nella zona** → l'assedio finisce, la città resta a chi difende.
- **Rinforzi:** tutti possono mandarne (anche chi difende, da un'altra città). Entrano nello zoom dal lato da cui
  arrivano sulla mappa grande.
- **Terzi giocatori:** se entri nella zona ti arriva un avviso («Attenzione: stai entrando in un assedio. Sicuro di
  voler passare di qua?») e scegli se confermare o annullare. Se confermi, entri anche tu: puoi passare oltre, aiutare
  qualcuno o fare il guastafeste. **Se spari a qualcuno con cui eri in pace, diventa guerra.**
- **Più assedi** possono essere aperti nello stesso momento.
- **Le perdite restano** sulla mappa grande, anche i danni alle mura.
- **L'assedio per fame** (quello che c'è già) continua a funzionare insieme.
- **Il bot** deve saper attaccare e difendere negli assedi.
- **FATTO il passo 1 (18 dicembre), nel 🧪 Laboratorio:** nello zoom ogni truppa ha la sua pedina. Un esercito sta in
  file intorno al suo punto, girate verso dove stava andando (fermo: verso nord): davanti i fanti, poi chi tira da
  lontano, poi medici e meccanici, poi i mezzi e in fondo l'artiglieria. Nessuna pedina finisce in acqua (le navi a
  terra): cerca il posto libero più vicino. Sopra c'è il cartello «⚔️ Esercito N · quante truppe». Toccando una pedina
  si legge chi è, di chi è, quanta vita ha e in che esercito sta. Per ora si guardano soltanto: mosse e spari col passo 2.
- **Col passo 2 (deciso il 18 dicembre):** sotto le pedine ferite c'è una **barretta della vita** (verde, gialla, rossa),
  così nell'assedio si vede subito chi sta per cadere. Le pedine sane non ce l'hanno. Niente nomi sopra le pedine (il
  giocatore non li vuole: basta il disegno, e toccando la pedina si legge il nome).
- **FATTO la prima parte del passo 2 (18 dicembre), nel 🧪 Laboratorio** (`js/assedio.js`): l'assedio parte da solo
  quando una tua truppa di terra finisce la mossa entro 3 cm da una città nemica (non alleata, non in pace) con un
  anello di mura chiuso; chi difende riceve l'avviso. Le tue truppe della zona entrano nell'assedio: gli eserciti si
  sciolgono (dentro ogni truppa va per conto suo) e chi è lontano va sulla **linea d'assedio, a 0,2 cm dal bordo
  della città** (4 cm da vicino), dal lato da cui arriva. Nello zoom: «⚔️ Entra nell'assedio» costa 1 mossa della
  mappa grande, poi 20 mosse e 20 spari; ogni truppa si muove una volta e spara una volta, con le misure della
  Battaglia ma in cm da vicino (un Soldato va 1,5 cm da vicino = 0,075 cm della mappa). Tocchi una tua truppa: il
  cerchio bianco è fin dove va, quello rosso fin dove spara; poi tocchi dove va, una truppa nemica o un pezzo di mura.
  Le mura e le porte nemiche fermano chi passa; dietro le mura metà danno e niente corpo a corpo. La barretta della
  vita sotto i feriti. Il bordo della zona è un cerchio rosso tratteggiato. Sulla mappa grande le truppe dell'assedio
  sono un unico esercito col numero e non si muovono né sparano; la mossa che fa partire l'assedio non si annulla.
  Per ora: un assedio finisce solo se chi attacca non ha più truppe dentro (il resto con la seconda e la terza
  parte). Dal 23 dicembre negli assedi entrano anche i bot (vedi il passo 5 dei bot).
- **Corretto il 23 dicembre:** l'assedio partiva anche per truppe ferme (due città nemiche a meno di 3 cm: bastava muovere un
  Carro lontano). Adesso lo fa partire solo una truppa che si è mossa in quel turno, come dice la regola.
- **🏛️ Il Municipio, le rovine e le città abbandonate (deciso il 18 dicembre, da fare col passo 2; solo in Regni):**
  - **La vita della città è la vita del Municipio** (10.000; il Palazzo della Capitale 20.000; +5.000 per ogni
    Ampliamento, come oggi). Truppe e bombe sulla mappa grande colpiscono il Municipio.
  - **A 0 la città non sparisce: diventa abbandonata.** Non produce niente: niente cibo, niente soldi, niente truppe,
    non si costruisce. Case, edifici e mura restano; la scorta resta ferma; la gente resta ma non cresce. Resta
    abbandonata **finché qualcuno non compra un Municipio nuovo** (nessun limite di giri).
  - **Di chi diventa:** di chi ha distrutto il Municipio, **solo se ha una truppa di terra entro 1 cm**; se l'ha
    distrutto da lontano (per esempio solo con le bombe), la città resta al vecchio padrone, abbandonata.
  - **Il Municipio nuovo:** lo compra solo chi possiede la città, toccando la piazza nello zoom: **25.000 soldi** +
    argento 250 e ferro 100 (oppure platino 100 e ferro 100), da una città collegata con le strade o portati da un Carro
    (quella abbandonata non ha niente). Torna con la vita piena (Ampliamenti compresi).
  - **Il Palazzo della Capitale distrutto:** la Capitale si sposta come oggi; la vecchia diventa una città abbandonata
    e, ricomprata, ha un Municipio normale.
  - **Nella Storia:** «Tolosa è stata abbandonata», «Tolosa rinasce», e quando una città cambia padrone così.
  - Fuori da Regni non cambia niente: la città a 0 sparisce come adesso.
- **🎯 Nello zoom si mirano anche gli edifici** (deciso il 18 dicembre, passo 2): campi, allevamenti, reti, Quartieri e
  gli altri edifici della città, oltre a truppe, mura e Municipio. Ogni colpo è uno dei 20 spari, col danno normale
  della truppa. **La vita di ogni edificio è metà del suo prezzo:** Campo 1.000, Allevamento 1.500, Reti 1.500,
  Quartiere 1.500, Pozzo 2.500, Dispensa 4.000, Officina 4.000, Mercato 5.000, Caserma 6.000.
  - Le «case» sono i **Quartieri** (quelli da 1.000 abitanti): un Quartiere distrutto uccide la gente che ci viveva
    (fino a 1.000 abitanti) e la città ha 1.000 posti in meno.
  - Un edificio distrutto resta come **rovina**: non funziona ma si vede; chi possiede la città lo **ricostruisce a
    metà prezzo** toccando la rovina.
- **💣 Le bombe sulla mappa grande colpiscono anche gli edifici** (deciso il 18 dicembre): la Bomba colpisce il
  Municipio come oggi, più **un edificio a caso lì vicino** con metà danno; la Superbomba colpisce **tutto quello che
  sta nella sua area** (1,5 cm), edifici compresi.
- **FATTO il resto del passo 2 (18 dicembre), nel 🧪 Laboratorio:**
  - **Si gioca come sulla mappa grande:** tocchi una tua truppa e si apre il fumetto (danno, gittata, quanto va lì,
    🦶 Muovi, 🎯 Spara, 👥 Gruppo, ✕ Lascia). Col **👥 Gruppo** (come nella Battaglia) tocchi le tue truppe per
    aggiungerle o toglierle, «➕ Quelle vicine», «➕ Stesso tipo», poi un tocco è la meta di tutti (in formazione)
    oppure «🎯 Sparano tutte» sul bersaglio; ognuna conta una mossa o uno sparo.
  - **Bersagli:** truppe, mura, edifici (vita = metà prezzo, barretta della vita quando sono colpiti) e il
    Municipio (barretta sopra la piazza). Dietro le mura metà danno. Gli edifici distrutti restano **rovine** grigie
    con la croce: toccandole «🔨 Ricostruisci» (metà prezzo) o «🧹 Togli» (gratis); sopra una rovina non si costruisce.
  - **Municipio a 0:** la città resta, abbandonata (🏚️, grigia anche sulla mappa grande), e diventa di chi l'ha
    distrutta solo se ha una truppa di terra entro 1 cm. Abbandonata: niente soldi, cibo, truppe, bombe, pozioni,
    Ampliamenti o edifici nuovi; la gente e la scorta restano ferme; l'Officina non la ripara. Toccando la piazza nello
    zoom: «🏛️ Municipio nuovo» (25.000 + argento 250 e ferro 100, oppure platino 100 e ferro 100). Nella Storia:
    abbandonata e rinata. Una città abbandonata non diventa Capitale.
  - **Bombe:** la Bomba colpisce anche un edificio nemico a caso entro 0,3 cm (metà danno), la Superbomba tutti gli
    edifici nella sua area.
  - **Come finisce:** chi attacca che ha una truppa di terra nella piazza (senza difensori dentro) e ce l'ha ancora
    all'inizio del suo turno per **2 volte di fila** prende la città (chi difende riceve l'avviso 🔔 la prima volta);
    il Municipio distrutto chiude l'assedio; «🏳️ Ritirati» nello zoom: le truppe escono dall'assedio e restano dove
    sono (non ci rientrano da sole finché non escono dalla zona); senza più truppe di chi attacca finisce.
  - **Rinforzi:** le truppe di chi attacca che arrivano nella zona entrano da sole, dal lato da cui arrivano; quelle
    di chi difende entrano con «⚔️ Entra» (anche dopo, se è già dentro). **Terzi giocatori:** la prima mossa dentro
    la zona dà l'avviso «⚠️ Attenzione: stai entrando in un assedio…»; toccando di nuovo lo stesso punto si entra.
    **Più assedi** insieme: uno per città.
  - Nessun edificio nuovo (quindi nessun limite nuovo).
- **🚪 Porte e 🗼 Torri sulle mura della città (decise e FATTE il 18 dicembre, nel 🧪 Laboratorio; idea del giocatore):**
  - **Le mura fermano tutti, anche le tue truppe** (sulla mappa grande e nello zoom): si passa solo dalle **Porte**,
    le tue e quelle degli alleati. Così ha senso avere più Porte nella stessa città. Se tocchi un punto fuori (o
    dentro) e c'è un tuo muro in mezzo, la truppa va da sola alla Porta più comoda e passa di lì. Anche i viaggi
    sulle strade passano le mura solo dove c'è una Porta.
  - **Una Porta arriva da sola** quando chiudi l'anello: sulla strada che porta più lontano (senza strade, verso il
    tuo edificio più vicino). Non più una Porta per ogni strada. Le partite salvate tengono le Porte che hanno.
  - Tocchi un pezzo di mura (🌾 Costruisci → 🧱 Mura): **«🚪 Porta» gratis** (750 di vita, metà di un muro: è il punto
    debole), «🧱 Muro» per farla tornare un pezzo di mura (gratis); **«🗼 Torre» per 1.000 soldi** (2.000 in tutto col
    muro; 3.000 di vita, il doppio). Una Torre non torna muro: si abbatte (gratis, i soldi non tornano).
  - **Nell'assedio** una tua truppa che tira da lontano (anche le macchine da guerra; non il corpo a corpo) vicino a
    una tua Torre libera fa «🗼 Sali» (una mossa): una per Torre, **gittata doppia**, chi le spara da fuori fa metà
    danno (è dietro le mura). Muovendosi scende. Se la Torre crolla, cade giù.
  - **Nessun limite** né per le Porte né per le Torri: il limite sono i pezzi di mura che hai.
- **Il passo 3 (i bot negli assedi) si fa alla fine di Regni** (deciso il 18 dicembre): insieme a tutto il resto dei
  bot di Regni, così si allenano una volta sola con tutte le regole ferme. Dal bot della modalità Assedio si prendono
  le idee (corpo a corpo alle porte e alle mura, chi tira resta dietro, i difensori dal lato del nemico), non il
  codice. **FATTO il 23 dicembre:** vedi il passo 5 dei bot (`js/botassedio.js`).
- **I passi:** 1) gli eserciti visti da vicino nello zoom; 2) l'assedio completo (zona, mosse e spari, come finisce,
  rinforzi, terzi giocatori, più assedi insieme), con anteprime a metà; 3) il bot che sa assediare e difendere.
- **La Battaglia in Regni:** per ora no (deciso il 17 dicembre). Gli eserciti che si incontrano combattono sulla mappa
  grande come adesso. Dopo il passo 2 se ne riparla: con lo stesso sistema della zona si potrebbe fare una battaglia
  in campo aperto **a scelta** («⚔️ Combattiamo qui»), mai obbligatoria.

### 🗺️ Il generatore 7 e ⚖️ i kit (chat del 18 dicembre; da fare)
**Quando (deciso il 19 dicembre; il 18 si era detto «subito», poi il giocatore ha preferito andare avanti con
Regni):** tutto **alla fine di Regni, prima di allenare i bot**. Le cose di Regni che vengono prima (Carcere,
contentezza, leggi, rivolta, culture) lavorano su città e regioni, non sulla forma precisa delle coste, e i confini
si calcolano da soli su ogni mappa: col generatore 7 basta ricontrollare qualche partita. Conta solo che i bot
imparino sulle mappe definitive e che i kit si bilancino con quei bot.
1. 🗺️ **Il generatore 7** (la mappa nuova).
2. ⚖️ **I kit:** i ⛵ Navigatori FATTI (qui sotto); gli altri con le partite tra bot, quando i bot sanno spendere.
3. 🤖 **I bot** che sanno fare tutto: il passo 1 («far crescere i bot») è FATTO, vedi qui sotto.

**⛵ I Navigatori: FATTO il 22 dicembre (deciso dal giocatore).** Erano il kit più forte: un esercito pronto dal primo
giro. Ora sono il **kit esploratore**, in tutte le modalità con i kit:
| | Prima | Adesso |
|---|---|---|
| Moderna | 15 Soldati, 4 Navi, 1 Elicottero, 10 Accampamenti, 2 Aeroporti | 7 Soldati, 1 Nave, **1 Nave Carro**, 1 Elicottero, 3 Accampamenti, 1 Aeroporto |
| Antichità | 10 Spadaccini, 5 Arcieri, 2 Legionari, 2 Cavalieri, 4 Triremi, 10 Accampamenti | 4 Spadaccini, 2 Arcieri, 1 Legionario, 1 Cavaliere, 1 Trireme, **1 Nave da carico**, 3 Accampamenti |
| Medioevo | 10 Fanti, 5 Balestrieri, 2 Cavalieri in armatura, 4 Drakkar, 10 Accampamenti | 5 Fanti, 2 Balestrieri, 1 Cavaliere in armatura, 1 Drakkar, **1 Cocca**, 3 Accampamenti |
| Polvere da sparo | 10 Moschettieri, 5 Granatieri, 2 Ussari, 4 Fregate, 10 Accampamenti | 5 Moschettieri, 2 Granatieri, 1 Ussaro, 1 Fregata, **1 Galeone da carico**, 3 Accampamenti |
Soldi (20.000) e Porti (12) uguali.
- **Prove (partite tra bot, 5 kit insieme, stesso peso a territorio, esercito, città e soldi; giusto = 20%):** prima
  Navigatori 26, Mercanti 21, Tribù 20, Minatori 19, Maghi 14; dopo Minatori 23, Tribù 21, Mercanti 20, Navigatori 20,
  Maghi 16. Attenzione a come si conta: dando tanti punti a ogni città i Mercanti sembravano troppo forti solo perché
  ne hanno una in più in partenza.
- **I 💰 Mercanti restano così per adesso (deciso il 22 dicembre).** Si ricontrollano con Minatori e Maghi quando i bot
  sapranno spendere (oggi tengono fermo più di un milione). Dubbio: una persona con 650.000 soldi può comprare 130
  Miniere al primo giro; se sono troppi, l'idea è 500.000 soldi tenendo la Città.
- **Ricontrollati coi bot che sanno spendere (22 dicembre, 12 partite, 40 giri):** Tribù 23, Navigatori 21, Minatori 20,
  Mercanti 20, Maghi 16. I Mercanti non sono troppo forti; i più deboli sono i 🧙 Maghi (forse perché i bot usano poco
  le pozioni: da guardare nel passo dei kit).
- **💰 Soldi di partenza di Maghi e Minatori: FATTO il 23 dicembre (deciso dal giocatore).** Maghi da 30.000 a 50.000,
  Minatori da 5.000 a 10.000, in tutte le epoche e anche in Regni. In Regni
  (stesse 12 partite di sopra): Tribù 24, Navigatori 21, Minatori 19, Maghi 18, Mercanti 17. I Maghi hanno più città
  (da 4,1 a 5,7) e un esercito più grande di quasi metà. In Damamondo normale (24 partite, 30 giri) i Maghi passano da
  15 a 18, i Minatori da 23 a 21.

**🤖 I bot in Regni, passo 1 «far crescere i bot»: FATTO il 22 dicembre (deciso dal giocatore; `js/botregni.js`).**
Solo in Regni; nelle altre modalità i bot sono identici a prima. Non hanno regole speciali: fanno solo quello che può
fare anche una persona.
1. **Tengono i minerali che servono** (argento, platino e ferro per le Città, ferro e oro per le strade, rame e piombo
   per i fanti). Quanti, dipende dai soldi: un bot povero vende di più.
2. **Miniere dove può uscire il minerale che manca.** Prima ferro e oro, perché senza strade i minerali restano nelle
   Miniere. Se il minerale è lontano, un soldato va a prendere quella terra. Una Miniera sta dentro il confine della
   città, così è già collegata. Se un fiume taglia la strada, il bot fa un ponte.
3. **Città nuove**, ad almeno 2,6 cm dalle altre e con la terra per i campi. Al massimo (Capitale compresa): Facile 3,
   Normale 7, Difficile 10; Normale e Difficile fino a 3 in più se hanno milioni fermi.
4. **Non tengono soldi fermi:** altre truppe, Quartieri, edifici, Ampliamento, mura. Contano anche quanti campi servono
   alla gente e alle truppe, e li mettono pure intorno alle Miniere collegate.
5. **Guardie:** Normale 2 in Capitale e 1 per Città, Difficile 3 e 2, Facile 1 in Capitale. Se arriva un nemico
   combattono anche loro.
- **I turni non si allungano troppo:** vendite, acquisti, strade e lavori in città si vedono con un messaggio solo.
- **Un errore vecchio corretto:** in pace il bot credeva che i nemici fossero oltre il mare e teneva il suo unico Carro
  fermo al porto.
- **Prima e dopo (8 partite, 32 bot Normale, 45 giri):**
  | | Prima | Adesso |
  |---|---|---|
  | Città (in media) | 1,2 | 6,0 |
  | Bot con una città sola | 81% | 3% |
  | Truppe | 9 | 40 |
  | Campi | 20 | 87 |
  | Soldi fermi | 1.789.000 | 1.266.000 |
- **Resta da migliorare:** dopo il giro 40 circa metà dei bot ha ancora più di un milione. I motivi visti: finiscono
  rame, piombo o petrolio (niente minerali, niente truppe); hanno già le truppe che si sono dati come tetto (50 Normale,
  80 Difficile); i soldi stanno in città non ancora collegate alla Capitale.
- **I passi dopo (da decidere):** i passi 2, 3, 4 e 5 sono fatti (qui sotto); resta da ricontrollare i kit.

**🤖 I bot in Regni, passo 2 «contentezza, leggi e rivolte»: FATTO il 23 dicembre (deciso dal giocatore; `js/botpopolo.js`).**
1. **Contentezza:** il bot guarda la rabbia di ogni città e costruisce quello che manca alla classe che sta peggio. Se non
   basta: Carcere, Patibolo con la Giustizia, più guardie in città (e un soldato va dove mancano).
2. **Quando si muove:** Facile solo oltre 70 di rabbia, cioè coi Disordini già cominciati; Normale oltre 55; Difficile oltre
   45, e guarda anche dove sta andando la rabbia.
3. **Leggi:** al massimo 1 Facile, 2 Normale, 3 Difficile. Le riguarda ogni 12, 8 o 6 giri, e prima solo se una città sta per
   esplodere. Con tante Miniere sceglie Libero commercio, in guerra la Leva, con la fame il Razionamento.
4. **Rivolte:** scoppiano anche nelle città dei bot, con le stesse regole delle persone. Il bot combatte i ribelli in casa sua
   e può riprendere le città indipendenti entro 12 cm dalle sue.
- **Fatti privati:** le leggi, la rabbia e la Giustizia di un bot non compaiono nei messaggi del turno (le notizie si sanno coi
  coloni, come per le persone). Si vedono gli edifici e, per tutti, le rivolte.
- **Prove:** in partite normali le rivolte sono rare (2 in 4 partite coi Normali, 4 coi Facili). Facendo arrabbiare apposta
  tutte le città al giro 24 (12 partite, Normale): da 106 rivolte a 58, città perse da 27 a 18. Le leggi cambiano in media una
  volta ogni 6 giri. Kit (12 partite): Tribù 25, Navigatori 21, Minatori 20, Maghi 18, Mercanti 16.

**🤖 I bot in Regni, passo 3 «coloni e governo»: FATTO il 23 dicembre (deciso dal giocatore; `js/botpopolo.js`).**
1. **Coloni in casa:** dalle città piene a quelle con poca gente o con un popolo diverso. Mai dove si ha fame, e niente gente
   nuova in una città conquistata che è già arrabbiata. Un gruppo a turno (Difficile 2).
2. **Coloni fuori:** solo in pace, entro 5 giri di viaggio e con più di 80.000 soldi; ogni 24 giri Facile, 12 Normale, 8
   Difficile. A una persona lo **chiede**, e allo stesso regno al massimo una volta ogni 14 giri.
3. **Le risposte:** un bot dice di no se la cultura di chi arriva lì supererebbe il 30%, o se lì la gente è nervosa o ha
   fame. In quel caso dice solo «non è il momento»: il perché è un fatto suo.
4. **Governo:** Difficile dal giro 24, Normale 28, Facile 48. Militare per chi fa tante guerre, Repubblica dei mercanti per chi
   ha tante Miniere, Repubblica con la gente contenta. Cambia solo se conviene di parecchio e se le città reggono i disordini.
5. **Parlamento ed elezioni valgono anche per i bot:** in Repubblica una guerra o una legge può essere bocciata.
- I bot non chiamano ancora la rivolta dei loro coloni (📣) e non usano il decreto d'urgenza.
- **Prove (Normale, 4 partite, 45 giri):** circa 34 gruppi mandati fuori e 17 dentro; alla fine 7 Repubbliche dei mercanti, 4
  militari, 3 Repubbliche, 2 Monarchie. Kit (12 partite): Tribù 23, Navigatori 21, Minatori 20, Maghi 19, Mercanti 17.

**🤖 I bot in Regni, passo 4 «le navi nuove»: FATTO il 23 dicembre (deciso dal giocatore; `js/botnavi.js`).**
1. **Corvetta:** se negli ultimi 12 giri si è visto un Sottomarino nemico (Facile 1, Normale 2, Difficile 3). Gli dà la caccia;
   se non ce ne sono fa la scorta alla Corazzata.
2. **Corazzata:** Normale con più di 350.000 soldi, Difficile 250.000, solo coi nemici oltre il mare. Colpisce prima le città.
   Scappa dai Bombardieri, e dai Sottomarini se è senza Corvetta.
3. **Sottomarini:** solo contro chi ha navi; in branco fino a 6, prima le navi grandi.
4. **Portaerei:** solo Difficile con più di 1.600.000 soldi. Sta al largo; gli aerei decollano, colpiscono e tornano.
5. **Porto:** lo fanno dentro una città sul mare, o collegano con una strada quello che hanno: se no i soldi non ci arrivano.
6. Le navi molto rovinate tornano nel Porto a ripararsi. Chi risparmia per una nave grande, coi nemici solo oltre il mare, non
   compra Carrarmati. Al massimo 8 Navi normali a testa. Facile usa solo la Corvetta.
- I bot contano solo i Sottomarini che hanno visto: quelli nascosti non li sanno, come una persona.
- **Prove (Normale, 8 partite, 45 giri):** comprate 54 Navi, 23 Sottomarini, 12 Corvette e 3 Corazzate (prima 13 Navi e 2
  Sottomarini). Danni delle navi agli edifici: da 64.000 a 193.000. Le Corazzate sono rare perché vogliono 2.000 l di petrolio
  e pochi bot ne hanno tanto; la Portaerei nelle partite normali non si è vista. Con soldi e materiali regalati (Difficile,
  4 partite): 8 Corazzate e 2 Portaerei. Kit (12 partite): Tribù 22, Maghi 21, Minatori 20, Navigatori 19, Mercanti 17.

**🤖 I bot in Regni, passo 5 «gli assedi»: FATTO il 23 dicembre (deciso dal giocatore; `js/botassedio.js`).**
1. **Quando attaccano:** solo se hanno abbastanza forza (Normale il doppio dei difensori entro 3 cm, Difficile 1,3 volte) e
   qualcosa che apra il varco più in fretta di quanto l'Officina ripari. Facile non attacca mai le città murate. Insieme al
   massimo 1 assedio Normale, 2 Difficile. Un soldato solo non comincia un assedio.
2. **Come attaccano:** tutti sullo stesso pezzo di mura; se non ci arrivano ne scelgono un altro. Aperto il varco entrano, i
   più robusti davanti, e tengono la piazza; se non riescono tirano al Municipio.
3. **Quando si ritirano:** con meno di un terzo della forza di chi difende (Difficile 6 decimi), dopo 25 giri, se non riescono
   ad aprire il varco o se arriva la pace. Poi per 10 giri non ci riprovano.
4. **Come difendono:** dal lato del nemico, uno sempre in piazza quando c'è un varco, truppe comprate dentro la città, Torri
   (Facile 0, Normale 2, Difficile 4) con chi tira sopra, aiuti dagli eserciti vicini (Normale 6 cm, Difficile 14).
5. **Dopo:** ricomprano il Municipio e, se sono ricchi, le rovine. Le mura non si rifanno finché dura l'assedio.
6. **Cosa si vede:** tra bot un messaggio solo per turno. Se c'è di mezzo una persona lo zoom si apre da solo sulla città,
   largo abbastanza da vedere tutti, e alla fine si richiude. Chi lo chiude col dito non se lo vede riaprire in quel turno; con
   «Più veloce» si resta sulla mappa. Online lo zoom da solo si apre solo sul telefono che fa giocare i bot.
- Nessun edificio nuovo, nessun prezzo cambiato, stesse mosse e stessi spari delle persone.
- **Prove (6 partite, 50 giri):** Normale 5 assedi voluti (prima 23, quasi tutti partiti per sbaglio e lasciati lì), Torri da 0
  a 29. Difficile 5 assedi e 100 Torri. In queste partite nessuna città è caduta in un assedio: chi difende si rinforza, o
  arriva la pace. Negli assedi preparati apposta (2 Carrarmati e 6 Soldati contro 3 Soldati) la città cade in 11-13 giri.
  Tempo per turno uguale a prima. Kit (12 partite): Tribù 22, Minatori 21, Navigatori 20, Mercanti 19, Maghi 18.

**🏰 Le Capitali più vicine: FATTO il 22 dicembre (deciso dal giocatore).** Distanza minima **8 cm da 3 giocatori in su e
12 cm in 2** (prima 10 e 15). Sotto gli 8 no: un Elicottero si muove di 4 e spara a 4, colpirebbe una Capitale alla prima
mossa. A 8 cm ci stanno di solito 15-17 Capitali (nel caso peggiore 10).
- **Più avanti (idea del giocatore):** più giocatori nella stessa partita (Claude propone fino a 8, i colori ci sono già)
  e giocatori che entrano a metà partita; un pezzo c'è già: cedere un territorio a un giocatore nuovo.

**🗺️ Il generatore 7 (per tutte le partite nuove, provato prima nel 🧪 Laboratorio; le partite salvate e gli
scenari tengono la loro mappa; i biomi vanno bene così e si mettono sopra come adesso):**
- **Coste meno tonde:** più seghettate come nelle cartine vere, ma non troppo (sembra strano). A due livelli: curve
  grandi (golfi e sporgenze) e un seghettato piccolo solo sulla costa. Si sceglie tra 3 prove (poco, medio, tanto).
- **Le «tante isole»:** prendere spunto **dal foglio in basso a sinistra della mappa originale (quello disegnato dal
  giocatore)**: isole di grandezze diverse (medie con le montagne e un lago nel mezzo, tante piccole intorno, qualcuna
  lunga), a gruppi e non sparse come polvere. Solo uno spunto: nel frattempo sono arrivati tanti biomi nuovi.
- **Le forme nuove** (come «timbri» sopra il continente): 🏞️ penisole (le preferite del giocatore: con una cresta di
  montagne nel mezzo, come l'Italia; in Regni strategiche), 🪨 promontori, 🌊 golfi e baie, ↔️ stretti e canali,
  🏝️ arcipelaghi. **Mai troppo grandi o irrealistiche:** ognuna ha una grandezza minima e massima e un numero
  massimo per mappa. Numeri di partenza (mappa 60 × 42): penisola 4-8 cm × 1,5-3 (1-3 per mappa), promontorio
  1-3 cm (2-5), golfo 3-6 cm (1-3), baia 1-2 cm (2-5), stretto largo 0,5-1,5 cm (0-2).
- **Fiumi e laghi (il difetto di oggi, nel Damamondo normale e nel Classico; in Regni c'è uguale):** oggi fiumi e
  laghi sono messi «a caso» sopra la terra e non sanno dove sono il mare e le montagne. Per questo a volte un lago
  nasce attaccato al mare (40-70% del bordo sul mare), un pezzo di fiume resta su un'isola chiuso dal mare, e
  qualche lago viene enorme. Nel generatore 7: i laghi stanno almeno a 1 cm dal mare, con una grandezza massima
  (3-4 cm) e più piccoli di oggi; se un lago tocca il mare diventa una baia o un golfo. I **fiumi veri** nascono in
  montagna o in collina e scendono fino al mare o a un lago, senza pezzi staccati (così anche i confini sono più
  sensati).
- **Da controllare:** le strade e la navigazione dei bot con stretti e penisole; le capitali sempre abbastanza
  lontane e con spazio intorno.
- **Come si prova:** un foglio con 12 mappe una accanto all'altra, per vedere subito se qualcosa viene troppo grande,
  troppo strano o tutto uguale.

**🗺️ A che punto siamo col generatore 7 (cominciato il 22 dicembre, `js/mappa7.js`): nel 🧪 LABORATORIO, da provare giocando**
- I passi: (1) il foglio con 12 mappe per scegliere il seghettato (4 mappe, ognuna con coste poco, medio e tanto
  seghettate); (2) si sistemano fiumi, laghi e isole e si fa un altro foglio; (3) nel 🧪 Laboratorio, e il giocatore la
  prova giocando; (4) solo dopo il suo ok diventa la mappa di tutte le partite nuove.
- C'è già dentro tutto (masse di terra, forme nuove, montagne a catena, laghi, fiumi), ma senza Laboratorio le partite
  nuove usano ancora il generatore 6: il 7 parte solo se una mappa ha `gen: 7`. Il seghettato è `opts.jag` (0 poco, 1 medio, 2 tanto).
- Terra: poche isole ~40%, medie ~28%, tante ~22% (come prima). Laghi: nessuno a meno di 1 cm dal mare.
- **I laghi in piano (idea del giocatore, 22 dicembre, guardando una mappa in 3D):** un lago non sta mai metà in montagna e
  metà in pianura. O è tutto in basso, o è un laghetto di montagna piccolo dentro una conca, con le Montagne tutto
  intorno. I fiumi non vanno mai in salita. Le montagne sono catene lunghe e strette, non macchie tonde.
- **Seghettato: MEDIO (deciso dal giocatore il 22 dicembre).** Fatti i passi 1, 2 e 3.
- **Nel Laboratorio:** in «Nuova partita» c'è la scelta «🧪 Mappa» (Nuova / Quella di prima), che parte su Nuova; vale in
  Damamondo, epoche, Regni, Zombie e Classico (generata), e anche nel Multiplayer col Laboratorio del capo. Senza
  Laboratorio non cambia niente. Finché è in prova, se il generatore viene ritoccato le partite salvate con la mappa
  nuova possono non corrispondere più: per una partita lunga conviene aspettare.
- **I bot sulla mappa nuova:** mettono il Porto solo nel mare vero (almeno 40 cm² d'acqua collegata, mai in un lago) e le
  Navi seguono una rotta che gira intorno a penisole e isole. Sulle mappe vecchie e negli scenari i bot restano uguali.
- **Resta il passo 4:** dopo l'ok del giocatore, accenderla per tutte le partite nuove.
- Quando si accende: lo stesso numero di mappa darà una mappa diversa da prima. Restano uguali le partite salvate, gli
  scenari, le mappe segrete, la mappa originale e quella del simbolo.

### 👑 Dinastie, re e personaggi (chat del 15 dicembre; da fare)
**Deciso:**
- Le dinastie si tengono. Il dubbio del giocatore («per avere una dinastia il re, cioè io, deve morire: è strano»)
  si risolve così: **il giocatore non è il re, è lo Stato** (il regno, la casata). I sovrani sono personaggi che si
  succedono, e vengono scritti nella Storia.
- I personaggi si tengono, e non tutti devono avere effetti: possono essere piccoli easter egg per capire come sta il
  popolo e cosa fa, per rendere tutto più immersivo. Stessa cosa per re e dinastie. Gli effetti solo dove servono davvero.

**👑 Le dinastie: decise e FATTE il 23 dicembre (js/dinastie.js; vale questo, sotto restano le idee di partenza)**
- In Monarchia regna un re o una regina (metà e metà) di una **dinastia** (la parola «casata» non piace al giocatore; nel
  pannello c'è la «Famiglia reale»). Il nome della dinastia esce a caso e si può cambiare. I nomi dei sovrani sono nobili,
  diversi da quelli dei soldati, coi numeri (Ottone II).
- Regna **da 40 a 100 giri**, senza sapere quanto; il primo regna già da 0-30 giri a inizio partita. Prima dei 40 giri può
  morire giovane: **0,2% a giro** (circa 1 su 13), apposta raro. Niente avvisi speciali e niente avvisi agli altri: solo la
  riga normale del turno, e la Storia.
- 8 caratteristiche: Saggio (tutte +3), Generoso (Contadini e Lavoratori +5), Costruttore (edifici −10% di soldi), Diplomatico
  (Mercanti e Nobili +5), Guerriero (danno +5%, Mercanti −5), Avaro (soldi delle città +10%, Contadini −5), Crudele (rabbia
  −10, tutte −3), Festaiolo (tutte +5, soldi delle città −10%).
- Figli: 5% a giro, al massimo 2, adulti dopo 12 giri. L'erede è il primo; col secondo Nobili −10 per 6 giri. Erede bambino:
  reggenza, la caratteristica non vale e Nobili −5. Nessun erede: crisi, rabbia +15 per 3 giri, poi una dinastia nuova.
- Governo militare: un generale. Repubblica: un Console. Repubblica dei mercanti: un Doge. Quando muoiono ne arriva un altro,
  senza crisi; con le elezioni perse cambia il capo. Il colpo di stato in Monarchia cambia la dinastia.
- Soprannomi alla morte: il Breve (prima dei 40 giri), il Conquistatore (2 o più città prese), l'Odiato (una rivolta),
  l'Amato (media del regno 65 o più), se no la caratteristica («il Saggio»). Sovrani e dinastie finiscono nella Storia.

**🎨 I personaggi del popolo: decisi e FATTI il 23 dicembre (js/personaggi.js)**
- **Nessun effetto:** raccontano e avvisano. Una riga all'inizio del turno, al massimo una a giro, tono semplice e spiritoso.
- ⚠️ Gli avvisi vengono prima di tutto: una classe tra 30 e 40 che sta scendendo; uno ogni 6 giri per classe.
- 🎉 Se no, 15% a giro, una frase che nasce da quello che succede (pane, vittorie, guerra, pace, principi, stagioni, leggi,
  governo, porto…). Mai la stessa due volte di fila; con la fame o la rivolta in città niente scherzi.
- 🌟 Chi ha un mestiere (forno, arte, bottega, invenzioni, mare, feste) può tornare dopo almeno 15 giri, e allora entra nella
  Storia (al massimo uno ogni 24 giri). Se la città è persa, il personaggio resta là.
- Personaggi e notizie della dinastia li legge **solo il padrone**, anche online (DM.tellOnly). I bot non hanno personaggi.
- Generali e inventori con un bonus: per ora no, il sovrano fa già quella parte.

**❤️ La vita di ogni truppa di un esercito: FATTA il 26 dicembre (in tutte le modalità)**
- Toccando un esercito si vede la vita di ogni truppa, le più rovinate per prime, e quella totale. Dopo uno sparo si legge anche
  quanto ha perso ognuna e quali sono affondate o distrutte.
- Perché: 5 Navi (17.500 di vita in tutto) contro 3 Corvette, 5 Caccia e 1 Bombardiere (3.100 danni a giro) sembravano non
  morire mai, perché i colpi vanno a caso su tutte. Era giusto così, ma non si vedeva.
- «🎯 Concentra il fuoco» (scegliere di colpire la più rovinata): **no**, deciso dal giocatore. I colpi restano a caso.

**🗣️ Le lingue inventate: decise e FATTE il 25-26 dicembre (js/lingue.js, prove in tests/lingue.test.js)**
- Ogni popolo di Regni ha la sua lingua, scelta insieme alla cultura: sei stili di suoni (dolce, duro, cantato, antico,
  secco, misterioso), con 🎲 se ne prova un'altra. **46 parole**, nuove a ogni partita. Nessun bonus: solo atmosfera.
- I nomi delle città nascono dalle parole e vogliono dire qualcosa («Vorkadag» = Città della strada). Anche sovrani, dinastie e
  religioni nuove prendono nomi così. Se il nome lo scrive il giocatore resta il suo, con le lettere del popolo.
- Dal 26 dicembre anche i **popoli** («Skold» = mare; mai una fine all'italiana: deciso dal giocatore), i **personaggi** («il
  fornaio Kelun») e gli **eroi di guerra** (nome e cognome; sui mezzi una parola: «Skar»). Le partite già cominciate non cambiano.
- **🌳 L'albero genealogico** (idea del giocatore, FATTO il 26 dicembre): nella Famiglia reale, una riga per generazione (sovrani, fratelli,
  figli, erede), e sotto le dinastie cadute. Nelle partite già cominciate parte dal sovrano di adesso. Non ci sono mogli e mariti: nel gioco
  non esistono ancora.
- **✏️ Il nome delle truppe** (idea del giocatore, FATTO il 26 dicembre): si cambia nome a eroi, Veterani ed Élite, ma **solo se non sono
  persone** (navi, mezzi, macchine, aerei, animali), nel proprio turno: tocchi la truppa e premi ✏️ Nome. Gli eroi lo cambiano anche nella Storia;
  un Veterano che poi diventa eroe tiene il nome che gli hai dato.
- **⌨️ Le tue lettere** (idea del giocatore): dove si dà un nome (popolo, città, stato, dinastia, religione, guerre) si può aprire la
  tastiera con le lettere del proprio popolo. Il nome si salva con le lettere nostre, così lo leggono tutti.
- **L'alfabeto cambia a ogni partita**; dentro la partita no. Si vede sul cartello nello zoom, nel pannello della città e nel
  vocabolario («🗣️ La nostra lingua»), sempre vicino al nome normale. Pronuncia scritta («VÒR-ka-dag») e bottone 🔊.
- **🔊 La voce** (26 dicembre, quella italiana sembrava strana): ogni stile lo legge una voce straniera del telefono, con le
  parole scritte apposta per lei: dolce italiana, duro tedesca, cantato finlandese, antico spagnola, secco turca, misterioso
  tedesca più bassa e lenta. Il tono cambia un po' da popolo a popolo. Se la voce manca resta l'italiana; il vocabolario dice quale usa.
- **La lingua cambia ogni 50 giri circa** (da 40 a 60; il giocatore ha scelto 50 e non 10): un suono diventa un altro in
  tutte le parole insieme, e se in una città gli stranieri passano il 20% arriva una loro parola, di solito quella in cui sono
  bravi (Marinara: mare, nave, porto). Le città già fondate tengono il nome vecchio. Il vocabolario mostra il viaggio della parola.
- **🔒 L'Accademia della lingua** ferma suoni e parole: è un bottone, non un edificio, gratis, si riapre quando si vuole.
- **⭐ Tienila:** la lingua resta nel telefono (al massimo 12) e si riusa nelle altre partite, con le stesse parole e lettere.
- Una città conquistata tiene il nome di prima; il padrone nuovo può darle un nome nella sua lingua.
- Com'è cambiata la lingua di un altro popolo lo sa chi ha coloni sopra il 20% nella sua Capitale.
- Più avanti: dialetti e lingue figlie (con le rivolte comandate dai giocatori), coloni che si integrano prima se le lingue si
  somigliano, lettere disegnate col dito.

**👀 Chi sa cosa succede negli altri regni: deciso (idea del giocatore) e FATTO il 23 dicembre (js/notizie.js)**
- Le notizie di una **città** (classi arrabbiate, disordini, scioperi, proteste, fame, religioni) le legge il padrone e chi
  lì ha **coloni non integrati sopra il 20%** della gente. Quelle del **regno** (morte del re, eredi, elezioni, leggi) chi li
  ha nella **Capitale**. Scala: **20% sai, 30% puoi chiamare la rivolta**.
- Restano per tutti: guerre, rivolte scoppiate, colpi di stato, cambi di governo, città che cambiano padrone.
- I personaggi li legge solo il padrone. La Storia segue la stessa regola; a fine partita si svela tutto a tutti.
- Il padrone vede nella città «👀 … sa cosa succede qui». Si difende rifiutando i coloni o con Integrazione.
- Si leggono all'inizio del proprio turno («👀 I tuoi coloni a … raccontano: …»), al massimo 12 notizie.
- Il nome per ora resta **coloni** (il giocatore pensava anche a «immigrati» o «migranti»: si può ancora cambiare).

**Come (proposte di Claude, da decidere):**
- Ogni sovrano ha una caratteristica (per esempio «saggio»: popolo più contento; «guerriero»: truppe più forti). Quando
  muore sale l'erede; se è un bambino c'è la reggenza; se manca l'erede scoppia una crisi di successione (uno dei pochi
  effetti veri). Esempio: «Re Arvo II il Saggio è morto dopo 12 anni di regno. Sale al trono sua figlia Lenna.»
- I soprannomi nascono da cosa succede: «il Conquistatore» (tante città prese), «il Saggio» (popolo contento),
  «il Breve» (muore presto).
- In Repubblica il capo non eredita: viene eletto (si lega a elezioni e Parlamento, vedi governo e classi sociali).
- I personaggi: piccoli messaggi ogni tanto, con un nome, che raccontano il popolo:
  🎨 «Il pittore Lavio da Orba ha dipinto la grande vittoria di Venx» (dopo una battaglia vinta);
  🧭 «L'esploratrice Mira Solenne è tornata dalle Terre del Nord con racconti di ghiacci infiniti» (hai esplorato la Tundra);
  🍞 «Il fornaio Tullo è diventato famoso: tutti vogliono il suo pane» (tanto grano e popolo contento);
  😠 «Il predicatore Barno parla contro le tasse nelle piazze di Venx»: un campanello d'allarme, una classe sta
  diventando scontenta. Non cambia niente, ma avvisa prima, in modo più bello di una barra che scende.
- Personaggi con effetto, forse: generali (bonus all'esercito), inventori (scoperte prima), mercanti, esploratori.
- Tutto finisce nella Storia, che diventa una cronaca vera: «Sotto il regno di Arvo II il Saggio, Venx conobbe anni di
  pace e di pane. Fu sua figlia Lenna la Conquistatrice a portare la guerra oltre il fiume Orba…»
- Quando: insieme alla contentezza e al governo (i personaggi raccontano proprio quelle cose).

**Più avanti:** Regni «attraverso le epoche» (dall'Antichità a oggi, con il calendario a secoli): lì le dinastie
diventano quasi necessarie, perché un re che vive 2.500 anni sarebbe strano.
