# Dati di GTT: condizioni

I file di questa cartella contengono dati di **GTT S.p.A. – Gruppo Torinese Trasporti** (feed GTFS statico: fermate, linee, orari, percorsi), elaborati da noi:

- `fermate_info.json.gz`: numero, nome e linee (tram e bus) di ogni fermata, per quadrato.
- `mezzi/corse.json.gz`: linee, capolinea e orari di partenza delle corse di un giorno feriale tipo, già trasformati in "metri percorsi nel tempo".
- `mezzi/g_bus_*.json.gz`: i percorsi dei bus (la forma GTFS del percorso, spostata di 2 m a destra), divisi in blocchi da 4 km.

**Data source: GTT S.p.A. – Gruppo Torinese Trasporti ([www.gtt.to.it](https://www.gtt.to.it))**

## Condizioni di GTT

Dalla pagina ufficiale https://www.gtt.to.it/gtt_gtfs_license.html (letta il 13-14/12/2026):

1. Uso **non commerciale** (ricerca, scuola, progetti civici).
2. Ogni uso o ridistribuzione deve citare chiaramente la fonte (la riga in grassetto sopra), con il link al sito di GTT.
3. Niente applicazioni con pubblicità senza il permesso scritto di GTT.
4. I dati sono "così come sono"; GTT può cambiarli o sospendere l'accesso.

## Cosa vale per queste cartelle

- Questi file **non** sono offerti sotto una licenza aperta: valgono le condizioni di GTT, quindi **solo uso non commerciale**, con citazione. Non si possono rivendere, né usare in servizi a pagamento o con pubblicità.
- Questo sito non ha pubblicità né funzioni a pagamento, e non le avrà finché usa dati GTT.
- I mezzi sono **simulati** dagli orari di un giorno feriale (non in diretta), uguali per ogni giorno della settimana.
- Il resto dei dati (cartella `docs/data/` fuori da `gtt/`) ha altre licenze: vedi `docs/data/LICENZE.md`.
- Progetto non ufficiale: non approvato né sostenuto da GTT.
