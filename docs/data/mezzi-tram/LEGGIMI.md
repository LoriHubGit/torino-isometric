# Percorsi dei tram

I file `g_tram_*.json.gz` contengono la geometria dei percorsi dei tram, divisa in blocchi da 4 km. Dove ci sono i binari, il percorso del tram è appoggiato ai **binari di OpenStreetMap** (non è la forma GTFS originale): per questo questi file sono un database derivato da OpenStreetMap, offerto sotto **ODbL 1.0** (© OpenStreetMap contributors, https://www.openstreetmap.org/copyright). Dove i binari mancano resta la forma del percorso GTFS di GTT: quei pezzi non si sono potuti separare, e restano qui per prudenza.

Gli orari e le linee dei tram stanno in `../gtt/mezzi/corse.json.gz`, sotto le condizioni GTT (solo uso non commerciale): i due insiemi si collegano solo con il numero del percorso ("forma"), e i file dei percorsi non contengono orari. Vedi `../gtt/LICENZA-GTT.md` e `../LICENZE.md`.
