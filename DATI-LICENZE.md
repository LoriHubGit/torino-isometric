# Licenze dei dati

Il **codice** di questo repository ha la sua licenza (file `LICENSE`). I **dati** in `docs/data` sono un'altra cosa: vengono da fonti diverse e ognuna ha le sue condizioni. Questo file le riassume, cartella per cartella. Non è una consulenza legale.

## Come sono tenuti separati

- I dati di **OpenStreetMap** (strisce, semafori, lampioni, binari, banchine, lato delle strade) stanno nei file dei quadrati e nei percorsi dei tram: sono un database derivato, offerto sotto **ODbL 1.0**. Chi li riusa cita "© OpenStreetMap contributors" e offre sotto ODbL le modifiche al database.
- I dati di **GTT** (nome, numero e linee delle fermate; linee, capolinea e orari; percorsi dei bus) stanno in file propri, in `docs/data/gtt/`, con le **condizioni GTT** accanto: solo uso non commerciale, con citazione e link. La pagina li riunisce agli altri mentre carica.
- I dati del **Comune di Torino** e della **Regione Piemonte** sono CC BY 4.0: si possono riusare, anche a scopo commerciale, citando la fonte, il link alla licenza e dicendo che sono stati elaborati.
- Le linee guida della OpenStreetMap Foundation ammettono di tenere insieme dati OSM e altri dati senza che l'ODbL passi ai secondi, se per ogni tipo di dato (strade, fermate, ecc.) tutti i dati sono OSM oppure nessuno lo è, e le due parti non si riferiscono a vicenda in modo da mescolarle (Collective Database Guideline, approvata dal consiglio OSMF il 17/06/2016; Horizontal Map Layers Guideline, 06/06/2014).

## Cosa resta mescolato (da sapere)

- **Pali delle fermate**: il punto GTT della fermata è stato spostato sul marciapiede o sulla banchina usando dati di OpenStreetMap e del Comune. La posizione finale è nei file dei quadrati (ODbL): è un prodotto derivato dalle due fonti e non si può separare. Nome e linee, che sono solo GTT, stanno in `gtt/`.
- **Percorsi dei tram**: appoggiati ai binari di OpenStreetMap; dove i binari mancano restano forma GTFS. Stanno in `mezzi-tram/` (ODbL).
- **Lampioni**: quelli di OpenStreetMap, più quelli messi dal programma dove mancano.

## Cartella per cartella

Vedi `docs/data/LICENZE.md` (tabella) e le note dentro `docs/data/gtt/` e `docs/data/mezzi-tram/`.

## Uso senza pubblicità, non commerciale

Questo sito non ha pubblicità né funzioni a pagamento, e non le avrà finché usa dati GTT.

## Stato di questa copia

**Lampioni senza Mapillary, rigenerati**: i lampioni di Mapillary non ci sono; in 165 file i buchi sono riempiti con lampioni generati dalle regole di `scripts/lampioni_mapillary.py` (solo OpenStreetMap), in 0 file i lampioni di Mapillary sono solo tolti.

**Dati GTT in file propri**: `docs/data/gtt/` (nomi e linee delle fermate, orari, percorsi dei bus: 5731 pezzi di percorso) con le condizioni GTT; `docs/data/mezzi-tram/` (449 pezzi di percorso dei tram, appoggiati ai binari di OpenStreetMap: ODbL). I pali delle fermate (posizione corretta con banchine e marciapiedi) restano nei file ODbL: vedi sopra.

Copia preparata il 14/12/2026.
