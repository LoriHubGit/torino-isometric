"""Cose delle piazze per la mappa (07/11/2026): scrive web/piazze-dati.js, che la mappa legge.

Chi fa cosa:
- la carta tecnica del Comune (CC BY 4.0) dà le piante di monumenti, fontane e vasche (strato "manufatti",
  con il nome per circa 50 monumenti) e di chioschi e dehor stabili (strato "edifici_minori_o_pertinenza",
  con l'altezza della gronda);
- OpenStreetMap (ODbL) dà panchine, cestini, fontanelle ("toret") e rastrelliere per le bici, spostati
  dello stesso scarto misurato per strade.py;
- ricerca/statue_piazze.json (scritto da un agente di ricerca) dà, quando c'è, il tipo di statua e le altezze;
  il resto è stima, decisa in web/piazze.js.
Le panchine non hanno una direzione in OpenStreetMap: si mettono parallele al bordo più vicino di una zona
a piedi (marciapiede, piazza, giardino), come stanno di solito. È una deduzione, non una misura.

Pochi secondi, sola lettura dei dati scaricati. Uso: python -I -X utf8 scripts/piazze.py
"""
import gzip
import json
import os
import sys

import numpy as np

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
import prepara_dati as P  # noqa: E402
from shp import leggi_dbf, leggi_shp  # noqa: E402
from strade import Osm  # noqa: E402

CARTELLA = os.path.dirname(QUI)
USCITA = os.path.join(CARTELLA, "docs", "piazze-dati.js")
LATO = 2 * P.MEZZO
A_PIEDI = {"piazza", "pedonale", "marciapiede", "marciapiede_pietra", "marciapiede_raso", "giardino",
           "giardino_alberato", "sentiero", "aiuola", "spartitraffico", "prato"}


def anelli_locali(parti):
    return [[round(float(v), 2) for v in P.gb_locale(p).ravel()] for p in parti]


# Doppioni nella carta del Comune (24/11/2026): la stessa fontana (vasca 49 x 32 m con due fontanelle tonde) c'è due volte,
# la seconda spostata di 159 m a est e 82 m a nord, sopra alberi e parcheggio (foto aerea 2023 del Comune guardata il 24/11:
# la vasca vera è quella a ovest, dove si vedono le due fontanelle). Si salta per il punto medio di tutti i suoi vertici,
# in coordinate Gauss-Boaga assolute.
DOPPIONI_CARTA = [(1398185.2, 4991174.78)]


def _doppione_carta(parti):
    m = np.vstack([np.asarray(p, float) for p in parti]).mean(0)
    return any(np.hypot(m[0] - x, m[1] - y) < 2.0 for x, y in DOPPIONI_CARTA)


def manufatti():
    riq = P.riquadro_gb(margine=10)
    out = []
    for nome, tipi in (("manufatti", {"monumento", "fontana", "vasca"}),
                       ("edifici_minori_o_pertinenza", {"chiosco", "dehor stabile"})):
        db = leggi_dbf(os.path.join(P.CTC, nome + ".dbf"), ["DESCRIZ", "NOME", "QT_GRONDA", "QT_SUOLO"])
        for idx, parti in leggi_shp(os.path.join(P.CTC, nome + ".shp"), riq):
            r = db[idx]
            if r["DESCRIZ"] not in tipi:
                continue
            if nome == "manufatti" and _doppione_carta(parti):
                continue
            loc = P.gb_locale(parti[0])
            if not P.tiene_intero(loc):  # centro: almeno un punto dentro (come sempre); quadrato nuovo: baricentro dentro e non nel vicino
                continue
            voce = {"t": r["DESCRIZ"].split()[0], "n": (r.get("NOME") or "").strip(), "r": anelli_locali(parti)}
            if nome == "edifici_minori_o_pertinenza":
                try:
                    voce["h"] = round(float(r["QT_GRONDA"]) - float(r["QT_SUOLO"]), 1)
                except (TypeError, ValueError):
                    voce["h"] = None
            out.append(voce)
    return out


def bordi_a_piedi(area):
    """Tutti i lati delle zone a piedi, per orientare le panchine."""
    seg = []
    for s in area["suolo"]:
        if s["t"] not in A_PIEDI:
            continue
        for a in s["r"]:
            p = np.array(a).reshape(-1, 2)
            q = np.roll(p, -1, axis=0)
            seg.append(np.hstack([p, q]))
    # 02/12/2026: un quadrato di bordo senza zone a piedi (q_395910_4999205) dava una lista vuota e il passo si fermava
    return np.vstack(seg) if seg else np.zeros((0, 4))


def direzione(seg, x, y, raggio=12.0):
    if not len(seg):
        return 0.0
    a, b = seg[:, :2], seg[:, 2:]
    d = b - a
    lung2 = (d ** 2).sum(1)
    ok = lung2 > 0.25  # lati di almeno 50 cm
    a, d, lung2 = a[ok], d[ok], lung2[ok]
    if not len(a):
        return 0.0
    t = np.clip(((np.array([x, y]) - a) * d).sum(1) / lung2, 0, 1)
    dist = np.hypot(*(a + d * t[:, None] - np.array([x, y])).T)
    k = int(np.argmin(dist))
    if dist[k] > raggio:
        return 0.0
    return float(np.arctan2(d[k, 1], d[k, 0]))


def oggetti_osm(area):
    osm = Osm(json.load(open(os.path.join(P.GREZZI, f"osm_strade_{P.CE}_{P.CN}_{LATO}.json"), encoding="utf-8")), P.E0, P.N0)
    seg = bordi_a_piedi(area)
    out = {"panchine": [], "cestini": [], "toret": [], "bici": []}
    for n in osm.nodi:
        x, y, t = n["x"], n["y"], n["t"]
        if not (0 <= x <= LATO and 0 <= y <= LATO):
            continue
        a = t.get("amenity")
        if a == "bench":
            out["panchine"] += [round(x, 2), round(y, 2), round(direzione(seg, x, y), 3)]
        elif a == "waste_basket":
            out["cestini"] += [round(x, 2), round(y, 2)]
        elif a == "drinking_water":
            out["toret"] += [round(x, 2), round(y, 2)]
        elif a == "bicycle_parking":
            out["bici"] += [round(x, 2), round(y, 2), round(direzione(seg, x, y), 3)]
    return out


def stelle(cose):
    """La stella di pietra scura nel pavimento di Piazza Castello, tra le 4 fontane a raso (si vede nella foto aerea
    del Comune 2023, guardata il 07/11/2026). Il punto di partenza è dato a mano; centro e verso vengono dalle 4
    fontane della carta. Grandezza: le punte arrivano quasi agli spigoli delle fontane (stima dalla foto, circa 5 m)."""
    out = []
    # punto di partenza in UTM 32N assoluto (E, N): era (582.0, 1497.0) metri dall'angolo del centro, 23/11/2026 (scripts/mondo.py)
    for E_, N_ in ((396492.0, 4991702.0),):
        punto = P.punto_locale(E_, N_)
        if punto is None:  # la stella sta in un'altra area
            continue
        x0, y0 = punto
        vicine = []
        for c in cose:
            if c["t"] != "fontana":
                continue
            p = np.array(c["r"][0]).reshape(-1, 2)
            if len(p) > 3 and np.allclose(p[0], p[-1]):
                p = p[:-1]
            cx, cy = p.mean(0)
            if np.hypot(cx - x0, cy - y0) < 15:
                vicine.append((cx, cy, p))
        if len(vicine) != 4:
            print("stella: fontane trovate", len(vicine), "invece di 4: niente stella")
            continue
        cx = float(np.mean([v[0] for v in vicine]))
        cy = float(np.mean([v[1] for v in vicine]))
        p = vicine[0][2]
        ang = float(np.arctan2(p[1, 1] - p[0, 1], p[1, 0] - p[0, 0]))  # un lato di fontana: il verso della piazza
        spigolo = min(float(np.min(np.hypot(v[2][:, 0] - cx, v[2][:, 1] - cy))) for v in vicine)
        out.append([round(cx, 2), round(cy, 2), round(ang, 4), round(spigolo * 0.95, 2)])
    return out


def statue_per(cose):
    """Tipo di statua e altezze (ricerca/statue_piazze.json) per le cose della carta che hanno un nome."""
    statue = {}
    f = os.path.join(CARTELLA, "ricerca", "statue_piazze.json")
    if os.path.exists(f):
        voci = json.load(open(f, encoding="utf-8"))["voci"]
        # La carta taglia i nomi a 40 lettere e la ricerca a volte li scrive senza "MONUMENTO": si confrontano
        # senza quella parola, e basta che uno sia l'inizio dell'altro.
        # Prima il nome uguale; l'inizio del nome vale solo per i nomi tagliati dalla carta (40 lettere), se no
        # "EMANUELE FILIBERTO" (San Carlo) prenderebbe i dati di "EMANUELE FILIBERTO DUCA D'AOSTA".
        corto = lambda s: s.upper().replace("MONUMENTO ", "").strip()
        nomi = {c["n"] for c in cose if c["n"]}
        campi = ("tipo", "figura", "colore", "altezza_totale", "basamento")
        for n in nomi:
            uguali = [v for v in voci if corto(v["nome_carta"]) == corto(n)]
            tagliati = [v for v in voci if len(n) >= 39 and corto(v["nome_carta"]).startswith(corto(n))]
            # gruppi con lo stesso nome e un pezzo in più nella carta ("GRUPPI ALLEGORICI PONTE UMBERTO I - L'ARTE")
            parti = [v for v in voci if len(corto(v["nome_carta"])) >= 15 and corto(n).startswith(corto(v["nome_carta"]))]
            scelta = (uguali or tagliati or parti or [None])[0]
            if scelta:
                statue[n] = {x: scelta.get(x) for x in campi}
    return statue


def scrivi_nel_quadrato(cose, osm):
    """Quadrato nuovo (24/11/2026): panchine, cestini, fontanelle, rastrelliere e cose della carta stanno DENTRO il file del quadrato
    (chiave `piazze`, metri locali del quadrato), non in web/piazze-dati.js, che resta del centro. web/piazze.js la legge."""
    with open(P.USCITA, encoding="utf-8") as f:
        d = json.load(f)
    d["piazze"] = {"cose": cose, **osm, "statue": statue_per(cose)}
    with open(P.USCITA, "w", encoding="utf-8") as f:
        f.write(json.dumps(d, separators=(",", ":")))
    with gzip.open(P.USCITA + ".gz", "wb", compresslevel=9) as f:
        f.write(json.dumps(d, separators=(",", ":")).encode("utf-8"))
    conta = {}
    for c in cose:
        conta[c["t"]] = conta.get(c["t"], 0) + 1
    print(P.USCITA, "chiave piazze:", conta, "| panchine", len(osm["panchine"]) // 3, "cestini", len(osm["cestini"]) // 2,
          "toret", len(osm["toret"]) // 2, "bici", len(osm["bici"]) // 3)


def main():
    if P.NUOVI:
        area = json.load(open(P.USCITA, encoding="utf-8"))
        scrivi_nel_quadrato(manufatti(), oggetti_osm(area))
        return
    area = json.load(open(os.path.join(CARTELLA, "docs", "data", "area.json"), encoding="utf-8"))
    cose = manufatti()
    osm = oggetti_osm(area)
    statue = statue_per(cose)
    dati = {"cose": cose, **osm, "statue": statue, "stelle": stelle(cose)}
    testo = ("// Cose delle piazze. File GENERATO da scripts/piazze.py (carta tecnica del Comune, OpenStreetMap,\n"
             "// ricerca/statue_piazze.json): non modificarlo a mano, si sovrascrive.\n"
             "export const PIAZZE = " + json.dumps(dati, ensure_ascii=False, separators=(",", ":")) + ";\n")
    open(USCITA, "w", encoding="utf-8", newline="\n").write(testo)
    conta = {}
    for c in cose:
        conta[c["t"]] = conta.get(c["t"], 0) + 1
    print(USCITA, f"{len(testo) // 1024} KB |", conta, "| con nome:", sum(1 for c in cose if c["n"]),
          "| panchine", len(osm["panchine"]) // 3, "cestini", len(osm["cestini"]) // 2, "toret", len(osm["toret"]) // 2,
          "bici", len(osm["bici"]) // 3, "| statue descritte:", len(statue), "| stelle:", dati["stelle"])


if __name__ == "__main__":
    main()
