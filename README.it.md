# Torino Isometric

**Tutta Torino in 3D, vista dall'alto come in un videogioco isometrico, dentro il browser.** Palazzi, strade, parchi, il Po, gli alberi, i tram: la città è costruita da dati pubblici, e i monumenti sono modellati uno per uno.

> 🚧 **Lavoro in corso (work in progress).** La mappa si può già esplorare tutta, ma ci sono errori e mancano cose che voglio aggiungere. Più sotto c'è l'elenco onesto di cosa c'è e cosa manca.

### [▶ Apri la mappa](https://lorihubgit.github.io/torino-isometric/)

English version: [README.md](README.md)

![Il centro di Torino visto dall'alto, con la Mole Antonelliana, il Teatro Regio e i Giardini Reali](docs/anteprima.png)

| La Mole Antonelliana | Il centro di notte |
|---|---|
| ![La Mole Antonelliana tra i palazzi](immagini/mole.png) | ![Il centro di Torino di notte, con la Mole Antonelliana illuminata](immagini/notte.png) |

## Cosa puoi fare

- **Esplorare**: trascina per spostarti, usa la rotella (o due dita) per lo zoom, il tasto destro per girare la vista.
- **Scoprire i luoghi**: le "i" gialle segnano 66 luoghi. Un clic apre la scheda con la sua storia.
- **Accendere la notte**: il tasto "Notte" accende finestre, lampioni e monumenti.
- **Cambiare lingua**: la mappa si apre in inglese; il tasto "IT" la mette in italiano.
- **Guardare i mezzi**: tram e bus girano per la città seguendo gli orari GTT.

Al primo avvio la mappa scarica i dati della città: serve qualche secondo e un browser recente. Va meglio su un computer.

## Come è fatta

L'immagine non è disegnata a mano e non la genera un'IA: è una vera scena 3D, che il tuo browser costruisce con i dati e disegna con pochi colori e i bordi scuri.

- **Circa 118.000 edifici**, con la forma e l'altezza della carta tecnica del Comune.
- **Circa 680.000 alberi**: dal censimento del Comune e dalle foto aeree; nei boschi e nei giardini alberati sono messi dal programma.
- **Il terreno vero**, con la collina e le rive del Po, dai dati della Regione Piemonte.
- **Strisce, semafori e binari** da OpenStreetMap.
- **Monumenti** ricostruiti guardando foto e misure. Sono interpretazioni, non rilievi.
- **I 34 quartieri** del Comune: allontanando lo zoom i loro nomi galleggiano sopra la città.

Alcune cose sono verosimili, non vere: le auto parcheggiate, le finestre dei palazzi comuni, i dettagli dei tetti e gran parte dei lampioni li mette il programma.

## A che punto è

**C'è già**
- Tutto il Comune di Torino, dal centro alla periferia.
- 66 luoghi con la loro scheda.
- Il giorno e la notte.
- Tram e bus, simulati sugli orari di un giorno feriale.

**Da migliorare**
- In alcune zone industriali mancano dei capannoni.
- Qualche strada in pendenza e qualche sottopasso hanno ancora difetti.
- La mappa può rallentare quando ci si sposta in fretta, soprattutto sui telefoni.

**Vorrei aggiungere**
- Tram e bus in diretta, con la posizione reale.
- Una città più animata, a partire dal fiume.
- Altri monumenti fatti a mano.

Hai visto un errore? Apri una [segnalazione](https://github.com/LoriHubGit/torino-isometric/issues): basta dire dov'è e cosa non va.

## Chi l'ha fatta e come

È un progetto di **Lorenzo Atzeni**. Il codice è stato scritto con agenti di intelligenza artificiale (Claude Code), diretti da me: ho scelto cosa costruire e ho corretto il risultato guardando la mappa.

L'idea viene da [Isometric Warsaw](https://bedirhanyildirim.com/pixel-art-map-of-warsaw/) di Bedirhan Yıldırım. Il suo codice non è pubblico e qui non è stato usato.

### A cosa è servito Jev, e a cosa no

[Jev](https://typesafe.ai) è un modello di decisione di TypeSafe: invece di scrivere testi, risponde a domande precise con un voto. L'ho usato per confrontare le immagini della mappa con foto aeree e foto vere. Tutti i controlli insieme sono costati meno di un dollaro.

**Dove ha aiutato: trovare dove guardare.** A novembre ha dato un voto a 113 posti del centro, e degli agenti IA hanno esaminato i 10 peggiori. Dietro quei voti bassi c'erano errori veri:

- un intero strato della carta del Comune non era mai stato caricato: mancavano 1.477 garage e piccoli edifici;
- i piloni del ponte Vittorio Emanuele I stavano nel fiume, a circa 70 metri dal ponte;
- molti tetti di tegole erano dipinti di grigio, come ardesia.

Una settimana dopo ha segnalato 17 monumenti. Tre erano davvero sbagliati (la stazione di Porta Nuova, le chiese gemelle di Piazza San Carlo, le torri di Palazzo Madama) e sono stati rifatti o corretti.

**Dove non ha aiutato: dire se una cosa è fatta bene.** L'abbiamo misurato su 24 monumenti fuori dal centro: Claude, guardando le immagini, aveva trovato un difetto in 10, e Jev ne ha segnalati solo 2. Dà anche molti falsi allarmi: di quei 17 monumenti, 9 andavano bene e 5 erano dubbi. Quindi un buon voto vuol dire "somiglia all'edificio giusto", non "è preciso". La base della nostra prima Mole Antonelliana era sbagliata e ha passato lo stesso il controllo finale; se n'è accorta una persona.

In breve: Jev è utile per scegliere dove guardare prima in una mappa grande. Per il giudizio finale servono misure, foto vere e occhi umani.

## Per chi vuole guardare il codice

Per provarla sul tuo computer servono Python e una connessione a internet:

```
cd docs
python -m http.server 8000
```

Poi apri http://localhost:8000/. Non basta un doppio clic su `index.html`: il browser bloccherebbe i dati.

| Cartella | Cosa contiene |
|---|---|
| `docs/` | La mappa pubblicata: `main.js` costruisce la scena con [three.js](https://threejs.org), i file `mon-*.js` sono i monumenti |
| `docs/data/` | I dati già pronti, divisi in quadrati da 1 km |
| `scripts/` | I programmi Python che hanno preparato i dati |
| `ricerca/` | I testi delle schede dei luoghi |

Gli script mostrano come sono nati i dati, ma non c'è un comando unico che rifà tutto: i file originali vanno scaricati dalle fonti.

## Licenze

Codice e dati hanno regole diverse.

| Cosa | Licenza |
|---|---|
| Codice (`docs/*.js`, `docs/index.html`, `scripts/`) | [MIT](LICENSE): puoi usarlo e modificarlo, lasciando il mio nome |
| Dati della mappa (`docs/data/`) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) per la parte OpenStreetMap, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.it) per Comune di Torino e Regione Piemonte |
| Percorsi dei tram (`docs/data/mezzi-tram/`) | ODbL 1.0 |
| Dati GTT (`docs/data/gtt/`) | **Solo uso non commerciale**, citando la fonte |

I dettagli sono in [DATI-LICENZE.md](DATI-LICENZE.md), le fonti con i link in [FONTI.md](FONTI.md).

Progetto personale e non ufficiale, senza pubblicità e senza parti a pagamento. Non è approvato dal Comune di Torino, dalla Regione Piemonte né da GTT.
