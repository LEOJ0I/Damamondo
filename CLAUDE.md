# Damamondo: istruzioni per Claude

Rispondi sempre in italiano, con parole semplici. Le idee e le decisioni del gioco sono in `IDEE.md`: leggila prima di
cambiare le regole o di proporre cose nuove.

## Regole fisse
- **Prima spiegare, poi fare.** Spiega bene ogni modifica prima di farla e di' sempre la tua opinione.
  «Non partire subito» = prima spiegare. «Dimmi solo» / «non fare niente» = solo rispondere, nessuna modifica.
- **Anteprima.** Mostra un'anteprima delle cose nuove (foto dal browser) e aspetta l'ok.
- **Salvare su GitHub solo dopo l'ok:** «vai pure», «salva pure» (anche «va bene», ma va letto nel contesto).
  Se l'utente dice «vai pure» per cominciare un lavoro, alla fine si salva direttamente (dopo le prove), e si mostra
  comunque l'anteprima.
  Niente Pull Request: le fa l'utente. Mai forzare il push; se il ramo è indietro, unire main.
- **Provare sempre:** `npm test` e `npm run test:browser`. Dopo modifiche al JS: `npm run pagine` (rifà regole.html,
  llms.txt, llms-full.txt, sw.js, js/version.js).
- **Il 🧪 Laboratorio è segreto:** mai nominarlo in llms.txt, llms-full.txt o nelle pagine pubbliche.
  Le idee nuove si provano prima nel Laboratorio.
- **Punti e prezzi:** i punti dell'Assedio e i prezzi delle truppe non si cambiano senza decidere insieme.
- **Nei testi:** «istantaneamente», mai «teletrasporto». «Damamondo» senza altro è la modalità normale, non il Classico.
- **Le regole sono quelle del gioco digitale:** nel sito e nel gioco niente carta, righello, perline o «da tavolo». Si dà del
  tu a chi legge e si usa la skill anti AI slop. Il regolamento da tavolo lo tiene l'utente: mai nel repository, mai nel sito.
- **La mappa:** i confini seguono fiumi e creste.
- **Scenari storici:** conta la storia vera; una truppa che c'era davvero si prende dalla sua epoca (DM.borrowTroop).
- **Lavori lunghi:** alla fine manda una notifica.
- **Edifici nuovi:** ogni volta che si aggiunge un edificio, di' anche se ha un limite (quanti per città) o no.
- Le decisioni nuove si scrivono in `IDEE.md`.

## Il progetto
- JavaScript senza framework, tutto in `globalThis.DM`; i file in `js/`, le prove in `tests/` (la lista è in
  `package.json`; i file caricati nelle prove sono in `tests/load.js`).
- Si gioca soprattutto sul telefono; online i telefoni si parlano tra loro (js/online.js).
- Le pagine generate (regole.html, llms.txt, llms-full.txt, sw.js) si cambiano da `tools/build-pages.js`, non a mano.
- Nella cartella `.claude/skills` ci sono le skills: il consiglio dei 5 (solo se l'utente lo chiede), anti AI slop,
  SEO audit, AI SEO, web design guidelines.
