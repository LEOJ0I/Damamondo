---
name: llm-council
description: "Il consiglio dei 5 consiglieri: una decisione importante passa da 5 punti di vista diversi, che poi si giudicano a vicenda senza sapere chi ha scritto cosa, e alla fine un presidente tira le somme. Usala SOLO quando l'utente lo chiede esplicitamente: «chiedi al consiglio», «consiglio dei 5», «fai il council», «council this», «mettilo alla prova col consiglio». Costa molto (11 agenti): NON usarla da sola per le normali domande «cosa consigli?», «meglio X o Y?»; lì rispondi tu e, se la scelta è davvero grossa (per esempio come fare Damamondo Regni), proponi in una riga di chiedere al consiglio."
---

# Il consiglio dei 5 (LLM Council)

Una risposta sola può essere giusta o sbagliata, e non c'è modo di saperlo. Il consiglio fa passare la stessa domanda da cinque modi di pensare diversi, poi ognuno giudica le risposte degli altri senza sapere di chi sono, e alla fine un presidente scrive il verdetto: dove sono d'accordo, dove litigano, cosa fare.

Il metodo viene dall'LLM Council di Andrej Karpathy (https://github.com/karpathy/llm-council): lui usa modelli diversi, qui si usano sotto-agenti con modi di pensare diversi. Questa skill è scritta per Damamondo.

## Quando

Solo quando l'utente lo chiede. Va bene per le decisioni dove sbagliare costa: come fare una modalità nuova, quali regole cambiare, cosa fare prima, un dubbio grosso sul gioco o sui canali. Non serve per domande con una risposta sola, per scrivere testi o per riassunti.

## I cinque consiglieri

1. **Il Bastian contrario**: cerca cosa non funziona, cosa manca, cosa andrà storto. Non è pessimista: fa le domande scomode.
2. **Quello dei principi primi**: si chiede «qual è davvero il problema?». A volte la risposta migliore è «state facendo la domanda sbagliata».
3. **L'Allargatore**: cerca il di più che nessuno vede. Cosa succede se va ancora meglio del previsto? Cosa c'è accanto?
4. **L'Estraneo**: non sa niente del progetto e risponde solo a quello che legge. Vede le cose ovvie per chi c'è dentro ma oscure per un giocatore nuovo.
5. **Il Pratico**: vuole sapere solo se si può fare e qual è il primo passo. Se un'idea non ha un primo passo chiaro, lo dice.

Le tensioni: Bastian contrario contro Allargatore (rischi contro possibilità), Principi primi contro Pratico (ripensare tutto contro farlo subito); l'Estraneo tiene tutti onesti.

## Come si fa

### 1. Preparare la domanda
- Prima leggi in fretta il contesto utile: `IDEE.md` (le regole fisse e le decisioni già prese), i file che l'utente ha nominato, quello che serve alla domanda. Non più di qualche lettura.
- Riscrivi la domanda in modo neutro, con: la decisione, il contesto (dalle parole dell'utente e dai file), cosa c'è in gioco. Non mettere la tua opinione.
- Se la domanda è troppo vaga, fai UNA domanda all'utente, poi parti.

### 2. I cinque, tutti insieme
Lancia i 5 consiglieri in parallelo come sotto-agenti. Ognuno riceve il suo modo di pensare, la domanda preparata e questa consegna: «Rispondi dal tuo punto di vista, diretto e concreto. Non cercare l'equilibrio: gli altri coprono gli altri punti di vista. 150-300 parole, niente premesse.»

### 3. Il giudizio incrociato
Metti le 5 risposte in ordine casuale e chiamale A, B, C, D, E (senza dire chi le ha scritte). Lancia 5 nuovi sotto-agenti in parallelo; ognuno legge tutte e cinque e risponde, in meno di 200 parole:
1. Qual è la risposta più forte, e perché?
2. Quale ha il buco più grosso, e quale?
3. Cosa è sfuggito a TUTTE e cinque?

### 4. Il presidente
Un ultimo sotto-agente riceve la domanda, le 5 risposte (con i nomi dei consiglieri) e i 5 giudizi, e scrive il verdetto:
- **Dove il consiglio è d'accordo**: i punti a cui sono arrivati in tanti da soli.
- **Dove il consiglio litiga**: i veri disaccordi, con le due parti.
- **Cosa ha scoperto il giudizio incrociato**: quello che è saltato fuori solo nel passo 3.
- **La raccomandazione**: una risposta vera, non «dipende». Il presidente può dare ragione alla minoranza, se ha le ragioni migliori.
- **La prima cosa da fare**: una sola.

### 5. Il verdetto in chat
Mostra il verdetto in chat, in italiano, con quei cinque titoli, corto e facile da leggere. Niente file, a meno che l'utente lo chieda. Poi aggiungi in una o due righe la tua opinione, come sempre.

## Da ricordare
- I 5 consiglieri partono sempre insieme, e anche i 5 giudizi: in fila si influenzano.
- Nel giudizio incrociato le risposte sono sempre anonime.
- Il consiglio aiuta a decidere ma non decide: la decisione resta dell'utente, e le regole fisse di `IDEE.md` valgono sempre (spiegare prima, anteprima, salvare solo dopo l'ok).
