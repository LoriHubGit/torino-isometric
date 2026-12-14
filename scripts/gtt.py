"""Fermate ufficiali di GTT dal file GTFS (il formato standard di fermate, linee e orari).

Licenza: solo usi non commerciali, con la citazione "Data source: GTT S.p.A. – Gruppo Torinese Trasporti"
e un link a https://www.gtt.to.it (pagina gtt_gtfs_license.html, letta il 07/11/2026).
Lorenzo ha confermato il 07/11/2026 che la mappa non ha uso commerciale.
"""
import collections
import csv
import glob
import io
import math
import os
import zipfile

import requests

from utm import ll2utm

URL = "https://www.gtt.to.it/open_data/gtt_gtfs.zip"
# Tipi di mezzo del formato GTFS. La metropolitana corre sotto terra: niente palina in strada.
TRAM, METRO, BUS = "0", "1", "3"


def _tabella(z, nome):
    with z.open(nome) as f:
        yield from csv.DictReader(io.TextIOWrapper(f, encoding="utf-8-sig"))


def carica(grezzi):
    """Apre l'archivio di GTT; se manca lo scarica.
    17/11/2026: se nella cartella c'è una copia con la data nel nome (gtt_gtfs_AAAA-MM-GG.zip) si usa la più recente
    (oggi quella del 15/11/2026: nel quadrato stesse fermate della copia del 05/11, ricerca/gtt_16-11.md)."""
    cartella = os.path.join(grezzi, "gtt_gtfs")
    datate = sorted(glob.glob(os.path.join(cartella, "gtt_gtfs_????-??-??.zip")))
    percorso = datate[-1] if datate else os.path.join(cartella, "gtt_gtfs.zip")
    if not os.path.exists(percorso):
        os.makedirs(cartella, exist_ok=True)
        r = requests.get(URL, timeout=180, headers={"User-Agent": "Mappa-Torino-Pixel/0.1"})
        r.raise_for_status()
        with open(percorso, "wb") as f:
            f.write(r.content)
    print("GTT: file", os.path.basename(percorso))
    return zipfile.ZipFile(percorso)


def fermate_area(grezzi, e0, n0, lato, scarto):
    """Fermate dentro l'area, con posizione, numero, nome, linee e tipo di mezzo.

    "scarto" è lo stesso spostamento misurato per OpenStreetMap: GTT e OpenStreetMap usano lo stesso
    sistema di coordinate (07/11/2026: scarto mediano tra le due, senza spostamento, 0,23 m est, -0,43 m nord).
    17/11/2026: per ogni fermata anche le linee divise per mezzo ("linee_per_mezzo": tipo GTFS -> linee) e la
    direzione di marcia ("marcia", angolo in radianti, est = 0, nord = pi/2): quella del percorso (shape) con più
    corse che si fermano lì, nel suo tratto più vicino alla fermata. Serve a mettere il palo sul marciapiede a destra."""
    z = carica(grezzi)
    rotte = {r["route_id"]: r for r in _tabella(z, "routes.txt")}
    corsa = {}
    for v in _tabella(z, "trips.txt"):
        r = rotte[v["route_id"]]
        corsa[v["trip_id"]] = (r["route_type"], r["route_short_name"].strip(), v.get("shape_id", ""))
    zona = {}
    for f in _tabella(z, "stops.txt"):
        e, n = ll2utm(float(f["stop_lat"]), float(f["stop_lon"]))
        x, y = e - e0 + scarto[0], n - n0 + scarto[1]
        if 0 <= x <= lato and 0 <= y <= lato:
            zona[f["stop_id"]] = {"id": f["stop_id"], "codice": f.get("stop_code") or f["stop_id"], "nome": f["stop_name"],
                                  "x": x, "y": y, "mezzi": set(), "linee": set(),
                                  "linee_per_mezzo": collections.defaultdict(set), "percorsi": collections.Counter()}
    for r in _tabella(z, "stop_times.txt"):
        f = zona.get(r["stop_id"])
        c = corsa.get(r["trip_id"])
        if f and c:
            f["mezzi"].add(c[0])
            f["linee"].add(c[1])
            f["linee_per_mezzo"][c[0]].add(c[1])
            if c[2]:
                f["percorsi"][c[2]] += 1
    servono = {s for f in zona.values() for s in f["percorsi"]}
    punti = collections.defaultdict(list)
    for r in _tabella(z, "shapes.txt"):
        if r["shape_id"] in servono:
            punti[r["shape_id"]].append((int(r["shape_pt_sequence"]), float(r["shape_pt_lat"]), float(r["shape_pt_lon"])))
    linee_percorso = {}
    for sid, pp in punti.items():
        q = []
        for _, la, lo in sorted(pp):
            e, n = ll2utm(la, lo)
            q.append((e - e0 + scarto[0], n - n0 + scarto[1]))
        linee_percorso[sid] = q
    for f in zona.values():
        f["marcia"] = None
        # il percorso con più corse, se passa entro 40 m dalla fermata (misura del 16/11: ricerca/fermate_precisione_16-11.md)
        for sid, _ in f["percorsi"].most_common():
            q = linee_percorso.get(sid) or []
            meglio = None
            for (ax, ay), (bx, by) in zip(q, q[1:]):
                dx, dy = bx - ax, by - ay
                L2 = dx * dx + dy * dy
                if L2 < 1e-6:
                    continue
                t = max(0.0, min(1.0, ((f["x"] - ax) * dx + (f["y"] - ay) * dy) / L2))
                d = math.hypot(ax + dx * t - f["x"], ay + dy * t - f["y"])
                if meglio is None or d < meglio[0]:
                    meglio = (d, math.atan2(dy, dx))
            if meglio and meglio[0] < 40:
                f["marcia"] = meglio[1]
                break
        f["linee_per_mezzo"] = {k: sorted(v) for k, v in f["linee_per_mezzo"].items()}
        del f["percorsi"]
    conta = collections.Counter("+".join(sorted(f["mezzi"])) or "senza corse" for f in zona.values())
    print(f"GTT: {len(zona)} fermate nell'area, per tipo di mezzo: {dict(conta)}; "
          f"con direzione di marcia: {sum(f['marcia'] is not None for f in zona.values())}")
    return list(zona.values())


def percorsi_tram(grezzi, e0, n0, scarto):
    """I percorsi dei tram (shape del GTFS, route_type 0), in metri dall'angolo sud-ovest dell'area, con lo stesso
    spostamento "scarto" usato per le fermate. Serve a dire quali linee usano ogni tratto di binario (17/11/2026).
    Ritorna una lista di dizionari: "linea" (per esempio "16 CD"), "direzione" ("0" o "1", come direction_id del GTFS),
    "corse" (quante corse del file lo usano), "p" (lista di punti (x, y), nell'ordine di marcia, anche fuori dall'area).
    Un percorso che serve più linee o direzioni (rarissimo) compare una volta per ogni coppia linea-direzione."""
    z = carica(grezzi)
    tram = {r["route_id"]: r["route_short_name"].strip() for r in _tabella(z, "routes.txt") if r["route_type"] == TRAM}
    usi = collections.Counter()
    for v in _tabella(z, "trips.txt"):
        if v["route_id"] in tram and v.get("shape_id"):
            usi[(v["shape_id"], tram[v["route_id"]], v.get("direction_id", ""))] += 1
    servono = {k[0] for k in usi}
    punti = collections.defaultdict(list)
    for r in _tabella(z, "shapes.txt"):
        if r["shape_id"] in servono:
            punti[r["shape_id"]].append((int(r["shape_pt_sequence"]), float(r["shape_pt_lat"]), float(r["shape_pt_lon"])))
    forma = {}
    for sid, pp in punti.items():
        q = []
        for _, la, lo in sorted(pp):
            e, n = ll2utm(la, lo)
            q.append((e - e0 + scarto[0], n - n0 + scarto[1]))
        forma[sid] = q
    out = [{"linea": linea, "direzione": d, "corse": n, "p": forma[sid]}
           for (sid, linea, d), n in sorted(usi.items()) if sid in forma]
    print(f"GTT: {len(out)} percorsi tram, linee: {sorted({o['linea'] for o in out})}")
    return out
