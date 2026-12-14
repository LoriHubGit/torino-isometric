# Licenze dei dati, cartella per cartella

Il codice ha la sua licenza (file `LICENSE` nella radice); **non copre i dati**. Questa tabella dice cosa vale per ogni cartella di `docs/data/`. Dettagli e avvertenze: `DATI-LICENZE.md` nella radice del repository.

| Cartella o file | Cosa contiene | Licenza |
|---|---|---|
| `area.json.gz`, `quadrati/` | Edifici, strade, marciapiedi, verde, acqua, alberi, ponti, portici (Comune di Torino), strisce, semafori, lampioni e binari (OpenStreetMap), posizione dei pali delle fermate, oggetti generati da noi | Database derivato da OpenStreetMap: **ODbL 1.0**. Le parti del Comune e della Regione restano **CC BY 4.0** (citare, link, "elaborato"). Citazioni nel campo `crediti` di ogni file |
| `terreni/`, `lontano/` | Altezze del terreno (Regione Piemonte, DTM 5 m), edifici e alberi in versione semplificata per la vista da lontano, immagini del suolo | CC BY 4.0 (Regione e Comune) con parti derivate da OpenStreetMap: ODbL 1.0 |
| `mezzi-tram/` | Percorsi dei tram appoggiati ai binari di OpenStreetMap | **ODbL 1.0** (vedi `mezzi-tram/LEGGIMI.md`) |
| `gtt/` | Nome e linee delle fermate, orari delle corse, percorsi dei bus | **Condizioni GTT: solo uso non commerciale**, con citazione (vedi `gtt/LICENZA-GTT.md`). Non offerti sotto licenza aperta |

Regola pratica: per un uso non commerciale basta citare le fonti e tenere ODbL per la parte OpenStreetMap; per un uso commerciale non si può usare `gtt/`.
