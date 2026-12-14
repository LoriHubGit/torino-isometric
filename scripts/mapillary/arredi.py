"""Arredi di strada: unisce gli oggetti puliti di Mapillary con quello che la mappa ha già (21/11/2026). SOLO DATI.

Chi fa cosa:
- scripts/mapillary/pulisci.py ha già scritto dati/mapillary/oggetti_puliti.json (posizione INDICATIVA: errore tipico 3-6 m);
- questo modulo decide quali di quegli oggetti si AGGIUNGONO a quelli già disegnati, con le regole R0-R8 scritte prima dei
  conti in ricerca/blocco_21-11/dati_arredi_alberi.md, e prepara la chiave nuova strade.arredi di web/data/area.json;
- scripts/prepara_dati.py --solo-arredi la scrive nel file (copia prima in archivio/, si ferma se cambia altro).
Quello che c'è già resta com'è e vince: strade.lampioni, strade.semafori, panchine, cestini e rastrelliere di
web/piazze-dati.js, monumenti fatti a mano. Nessun codice di disegno legge ancora strade.arredi: togliere la chiave spegne tutto.

Decisione di Lorenzo del 21/11/2026 sulla posizione indicativa: «citazione omessa». Quindi:
- in web/data/area.json, strade.arredi tiene SOLO gli oggetti di fonte OpenStreetMap non ancora disegnati (oggi: nessuno,
  la mappa li disegna già tutti) e dice mapillary_acceso: false;
- gli oggetti di Mapillary restano pronti ma SPENTI in un file a parte, web/data/arredi_mapillary.json, stesso formato:
  la pagina non lo scarica finché nessuno lo accende.

Serve prima (una volta, 2 secondi): node scripts/mapillary/impronta_monumenti.mjs  (pianta vera dei monumenti fatti a mano).
Prova senza scrivere niente in area.json: python -I -X utf8 scripts/mapillary/arredi.py
"""
import json
import math
import os
import sys
import time

import numpy as np
from PIL import Image, ImageFilter

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(QUI))
import strade  # noqa: E402

RADICE = os.path.dirname(os.path.dirname(QUI))
PULITI = os.path.join(RADICE, "dati", "mapillary", "oggetti_puliti.json")
IMPRONTA = os.path.join(RADICE, "dati", "mapillary", "_impronta_monumenti.pgm")
PIAZZE_DATI = os.path.join(RADICE, "docs", "piazze-dati.js")
DETTAGLIO = os.path.join(RADICE, "dati", "mapillary", "arredi_uniti.json")
RAPPORTO = os.path.join(RADICE, "dati", "mapillary", "_arredi_rapporto.json")

FILE_MAPILLARY = os.path.join(RADICE, "docs", "data", "arredi_mapillary.json")
INCROCIO_M = 25.0              # un semaforo aggiunto è "in un incrocio già servito" se la mappa ha già un semaforo entro 25 m
CREDITO_MAPILLARY = ("Arredi di strada aggiunti (lampioni, semafori, cartelli, cestini, panchine, rastrelliere, pali del tram, "
                     "parcometri, idranti, cassette della posta; posizione indicativa, errore tipico 3-6 m): Mapillary, "
                     "CC BY-SA 4.0, https://www.mapillary.com")

# ---------------------------------------------------------------- numeri delle regole (scritti prima dei conti)
D_LIMITI = (3.0, 8.0)          # R2: limiti della distanza "è lo stesso oggetto" tra Mapillary e uno già presente
D_LIMITI_SEMAFORI = (5.0, 10.0)  # R2: i semafori già presenti sono stati spostati sul marciapiede (fino a 14 m)
D_SENZA_SEGNALE = 6.0          # R2: se i dati non danno un segnale
D_RAPPORTO = 1.5               # R2: i punti veri devono essere più di 1,5 volte il caso
M_LIMITI = (8.0, 20.0)         # R3: limiti della distanza minima tra lampioni
MIN_ALTRI = 3.0                # R3: distanza minima tra oggetti dello stesso tipo (tutti gli altri tipi)
PEDONALE_STESSO_PALO = 3.0     # R3: semaforo pedonale a meno di così da un semaforo = stesso palo
TRAM_BINARIO_M = 8.0           # R3: un palo è "del tram" solo entro 8 m da un binario
MONUMENTO_MARGINE = 1.5        # R4a: metri attorno alla pianta vera dei monumenti fatti a mano
FORMA_MARGINE = 2.0            # R4b: metri attorno a monumenti, fontane, vasche, chioschi e dehor delle piazze
CARTELLO_STESSO_PALO = 1.5     # R5: cartello a meno di così da semaforo, lampione o palina = sta su quel palo
VECCHIO_FINO_A = "2019-12-31"  # R6
# R4c: le due piazze con il pavimento disegnato a mano in web/piazze.js (ZONE): contano come "piazza con lavoro a mano"
# anche senza un monumento dentro. Copiate da web/piazze.js il 21/11/2026 (x, y in metri della mappa).
PIAZZE_A_MANO = [("Piazza San Carlo", 362, 1100), ("Piazza Vittorio Veneto", 1359, 787)]

# nome nel file di Mapillary -> chiave in strade.arredi
TIPI = {"lampione": "lampioni", "semaforo": "semafori", "semaforo pedonale": "semafori_pedonali", "cestino": "cestini",
        "panchina": "panchine", "rastrelliera per bici": "rastrelliere", "palo del tram o delle utenze": "pali_tram",
        "parcometro": "parcometri", "idrante": "idranti", "cassetta della posta": "cassette_posta",
        "cartello stradale": "cartelli"}
ORDINE = ["lampioni", "semafori", "semafori_pedonali", "cestini", "panchine", "rastrelliere", "pali_tram", "parcometri",
          "idranti", "cassette_posta", "cartelli"]
CAMPI = ["x", "y", "ang", "visto", "vecchio", "fonte"]
CAMPI_IN_PIU = {"lampioni": ["muro"], "cartelli": ["famiglia"], "semafori": ["incrocio"], "semafori_pedonali": ["incrocio"]}
ORDINE_OSM = ["lampioni", "cestini", "panchine", "rastrelliere", "fontanelle"]
FAMIGLIE_CARTELLO = {"divieto o obbligo": 0, "pericolo": 1}
A_PIEDI_BORDI = {"piazza", "pedonale", "marciapiede", "marciapiede_pietra", "marciapiede_raso", "giardino",
                 "giardino_alberato", "sentiero", "aiuola", "spartitraffico", "prato"}  # come scripts/piazze.py


# ---------------------------------------------------------------- attrezzi
def _punti(oggetti):
    return np.array([[o["x"], o["y"]] for o in oggetti], float).reshape(-1, 2)


def _nn(A, B, stesso=False):
    """Per ogni punto di A la distanza dal più vicino di B (stesso=True: A e B sono lo stesso elenco, si salta sé stesso)."""
    out = np.full(len(A), 1e9)
    if len(A) == 0 or len(B) == 0:
        return out
    for i in range(0, len(A), 400):
        d = np.hypot(A[i:i + 400, None, 0] - B[None, :, 0], A[i:i + 400, None, 1] - B[None, :, 1])
        if stesso:
            d[np.arange(d.shape[0]), i + np.arange(d.shape[0])] = 1e9
        out[i:i + 400] = d.min(1)
    return out


def distanza_stesso_oggetto(M, E, limiti):
    """R2. -> (D, spiegazione, istogramma vero, istogramma del caso)."""
    if len(E) < 30 or len(M) == 0:
        return D_SENZA_SEGNALE, "meno di 30 oggetti già presenti: nessun segnale, valore scritto prima", [], []
    passi = np.arange(0, 21)
    veri = np.histogram(_nn(M, E), bins=passi)[0]
    caso = np.zeros(20)
    for k in range(8):
        an = k * math.pi / 4
        caso += np.histogram(_nn(M, E + 20 * np.array([math.cos(an), math.sin(an)])), bins=passi)[0]
    caso /= 8
    fine = 0
    while fine < 20 and veri[fine] > D_RAPPORTO * max(caso[fine], 0.5):
        fine += 1
    if fine == 0:
        return D_SENZA_SEGNALE, "nessun segnale nel primo metro: valore scritto prima", veri.tolist(), caso.round(1).tolist()
    D = float(min(limiti[1], max(limiti[0], fine)))
    nota = f"i punti veri superano di 1,5 volte il caso fino a {fine} m"
    if D != fine:
        nota += f", portato a {D:g} m dal limite scritto prima"
    return D, nota, veri.tolist(), caso.round(1).tolist()


def minima_lampioni(E, M):
    """R3. Distanza minima tra lampioni: decimo percentile della distanza dal vicino tra i lampioni di OpenStreetMap."""
    dE = _nn(E, E, True)
    p10 = float(np.percentile(dE, 10))
    m = float(min(M_LIMITI[1], max(M_LIMITI[0], p10)))
    # controllo incrociato: dove finisce il gruppo dei "troppo vicini" tra i lampioni Mapillary (primo minimo dopo il primo picco)
    h = np.histogram(_nn(M, M, True), bins=np.arange(0, 31))[0]
    valle = int(np.argmax(h[:8]))
    while valle + 1 < len(h) and h[valle + 1] < h[valle]:
        valle += 1
    return m, p10, float(valle + 0.5), h.tolist(), np.percentile(dE, [10, 25, 50, 75]).round(1).tolist()


def _verso_strada(griglia, x, y):
    """Angolo (radianti, atan2(dy, dx), come strade.semafori) dal palo verso la carreggiata più vicina; None oltre 14 m."""
    if int(griglia.a(x, y)[0]) in strade.CARREGGIATA:
        # il punto è già sul bordo della carreggiata (fino a 2 m dentro): la strada è dalla parte opposta al marciapiede
        Q = strade._piu_vicino(griglia, np.array([x, y]), strade.A_PIEDI, 14)
        if Q is None or math.hypot(Q[0] - x, Q[1] - y) < 0.3:
            return None
        return round(math.atan2(y - Q[1], x - Q[0]), 2)
    Q = strade._piu_vicino(griglia, np.array([x, y]), strade.CARREGGIATA, 14)
    if Q is None or math.hypot(Q[0] - x, Q[1] - y) < 0.3:
        return None
    return round(math.atan2(Q[1] - y, Q[0] - x), 2)


def _bordi_a_piedi(suolo):
    seg = []
    for s in suolo:
        if s["t"] in A_PIEDI_BORDI:
            for a in s["r"]:
                p = np.array(a).reshape(-1, 2)
                seg.append(np.hstack([p, np.roll(p, -1, axis=0)]))
    return np.vstack(seg)


def _lungo_il_bordo(seg, x, y, raggio=12.0):
    """Come direzione() di scripts/piazze.py: panchine e rastrelliere parallele al bordo più vicino di una zona a piedi."""
    k = (np.abs(seg[:, 0] - x) < raggio + 60) & (np.abs(seg[:, 1] - y) < raggio + 60)
    a, b = seg[k, :2], seg[k, 2:]
    d = b - a
    lung2 = (d ** 2).sum(1)
    ok = lung2 > 0.25
    a, d, lung2 = a[ok], d[ok], lung2[ok]
    if len(a) == 0:
        return None
    t = np.clip(((np.array([x, y]) - a) * d).sum(1) / lung2, 0, 1)
    dist = np.hypot(*(a + d * t[:, None] - np.array([x, y])).T)
    i = int(np.argmin(dist))
    return None if dist[i] > raggio else round(float(np.arctan2(d[i, 1], d[i, 0])), 2)


def leggi_piazze():
    t = open(PIAZZE_DATI, encoding="utf-8").read()
    inizio = t.index("export const PIAZZE = ") + len("export const PIAZZE = ")
    return json.loads(t[inizio:].rstrip().rstrip(";"))


class Maschere:
    """R4: dove comanda il lavoro a mano."""

    def __init__(self, d, griglia, piazze):
        from shapely.geometry import Point, Polygon
        from shapely.ops import unary_union
        self.Point, self.griglia = Point, griglia
        if not os.path.exists(IMPRONTA):
            raise SystemExit("manca dati/mapillary/_impronta_monumenti.pgm: prima lancia  node scripts/mapillary/impronta_monumenti.mjs")
        im = Image.open(IMPRONTA)
        assert im.size == (griglia.n, griglia.n), "la pianta dei monumenti non ha la griglia giusta"
        self.mon_id = np.asarray(im)
        k = 2 * int(round(MONUMENTO_MARGINE / strade.CEL)) + 1
        self.mon = np.asarray(Image.fromarray(((self.mon_id > 0) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k))) > 0

        def pol(r):
            p = Polygon(np.array(r).reshape(-1, 2))
            return p if p.is_valid else p.buffer(0)
        cose = [(c, pol(c["r"][0])) for c in piazze["cose"]]
        self.forme = unary_union([p.buffer(FORMA_MARGINE) for _, p in cose])
        # R4c: piazze = pezzi uniti di suolo "piazza" o "pedonale"; contano quelle che toccano (entro 2 m) un monumento,
        # una fontana o una vasca delle piazze, o che sono una delle due col pavimento disegnato a mano
        pezzi = unary_union([pol(s["r"][0]).buffer(0.3) for s in d["suolo"] if s["t"] in ("piazza", "pedonale")])
        pezzi = list(pezzi.geoms) if hasattr(pezzi, "geoms") else [pezzi]
        statue = unary_union([p.buffer(FORMA_MARGINE) for c, p in cose if c["t"] in ("monumento", "fontana", "vasca")])
        a_mano = [Point(x, y) for _, x, y in PIAZZE_A_MANO]
        self.pezzi_scelti = [p for p in pezzi if p.intersects(statue) or any(p.distance(q) < 30 for q in a_mano)]
        self.piazze = unary_union(self.pezzi_scelti)
        self.piazze_n, self.piazze_m2 = len(self.pezzi_scelti), round(sum(p.area for p in self.pezzi_scelti))
        self.classi_piazza = {strade.ID["piazza"], strade.ID["pedonale"]}

    def monumento(self, x, y):
        c, r = int(x / strade.CEL), int((self.griglia.lato - y) / strade.CEL)
        return bool(0 <= c < self.griglia.n and 0 <= r < self.griglia.n and self.mon[r, c])

    def forma(self, x, y):
        return self.forme.contains(self.Point(x, y))

    def in_piazza(self, x, y):
        return int(self.griglia.a(x, y)[0]) in self.classi_piazza and self.piazze.distance(self.Point(x, y)) < 0.01


def osm_non_disegnati(d, piazze):
    """R7. Per i tipi che OpenStreetMap ha (lampioni su palo, cestini, panchine, rastrelliere, fontanelle): quanti nodi dentro
    il quadrato, quanti la mappa disegna già (stesse coordinate in strade.lampioni o in web/piazze-dati.js), quali no.
    -> {tipo: {"in_osm": n, "gia_disegnati": m, "non_disegnati": [oggetti]}}"""
    lato = d["lato"]
    e0, n0 = d["origine_utm32"]
    nome = f"osm_strade_{e0 + lato // 2}_{n0 + lato // 2}_{lato}.json"
    osm = strade.Osm(json.load(open(os.path.join(RADICE, "dati", "grezzi", nome), encoding="utf-8")), e0, n0)

    def insieme(lista, passo, cifre):
        return {(round(lista[i], cifre), round(lista[i + 1], cifre)) for i in range(0, len(lista), passo)}
    disegnati = {"lampioni": (insieme(d["strade"]["lampioni"], 2, 1), 1), "cestini": (insieme(piazze["cestini"], 2, 2), 2),
                 "panchine": (insieme(piazze["panchine"], 3, 2), 2), "rastrelliere": (insieme(piazze["bici"], 3, 2), 2),
                 "fontanelle": (insieme(piazze["toret"], 2, 2), 2)}
    senza_palo = {"wire", "suspended", "wall", "wall_mounted", "catenary", "ceiling"}  # come strade.lampioni(): esclusi apposta
    quale = {"bench": "panchine", "waste_basket": "cestini", "bicycle_parking": "rastrelliere", "drinking_water": "fontanelle"}
    out = {k: {"in_osm": 0, "gia_disegnati": 0, "non_disegnati": []} for k in ORDINE_OSM}
    for n in osm.nodi:
        t = n["t"]
        if not (0 <= n["x"] <= lato and 0 <= n["y"] <= lato):
            continue
        if t.get("highway") == "street_lamp":
            if t.get("support") in senza_palo or t.get("lamp_mount") in ("wall", "suspended", "wire"):
                continue
            k = "lampioni"
        else:
            k = quale.get(t.get("amenity"))
        if not k:
            continue
        insieme_k, cifre = disegnati[k]
        out[k]["in_osm"] += 1
        if (round(n["x"], cifre), round(n["y"], cifre)) in insieme_k:
            out[k]["gia_disegnati"] += 1
        else:
            out[k]["non_disegnati"].append({"x": n["x"], "y": n["y"], "id": "osm" + str(n["id"]), "n_foto": 0, "ultimo_visto": None,
                                            "spostato_m": 0})
    return out


def _scegli(cand, fissi, minimo):
    """R3: entra prima il più fotografato, a parità il visto più di recente; chi è a meno di "minimo" da uno già entrato
    (o da un punto fisso) resta fuori. -> (tenuti, fuori)"""
    ordine = sorted(cand, key=lambda o: (-o["n_foto"], -int(o["ultimo_visto"].replace("-", "")), o["id"]))
    cella = max(minimo, 1.0)
    griglia = {}
    for p in fissi:
        griglia.setdefault((int(p[0] // cella), int(p[1] // cella)), []).append(p)
    tenuti, fuori = [], []
    for o in ordine:
        cx, cy = int(o["x"] // cella), int(o["y"] // cella)
        vicino = any(math.hypot(o["x"] - q[0], o["y"] - q[1]) < minimo
                     for i in (-1, 0, 1) for j in (-1, 0, 1) for q in griglia.get((cx + i, cy + j), ()))
        if vicino:
            fuori.append(o)
        else:
            tenuti.append(o)
            griglia.setdefault((cx, cy), []).append((o["x"], o["y"]))
    return tenuti, fuori


def prepara(d, scrivi_file=True):
    """-> (arredi per strade.arredi, rapporto con i conti). d = area.json già letto."""
    from shapely.geometry import LineString, Point, Polygon
    from shapely.ops import unary_union
    from shapely.strtree import STRtree
    lato = d["lato"]
    S = d["strade"]
    puliti = json.load(open(PULITI, encoding="utf-8"))
    piazze = leggi_piazze()
    griglia = strade.Griglia(d["suolo"], lato)
    maschere = Maschere(d, griglia, piazze)
    seg = _bordi_a_piedi(d["suolo"])
    binari = unary_union([LineString(np.array(r).reshape(-1, 2)) for r in S["binari"]])
    muri = [Polygon(np.array(e["r"][0]).reshape(-1, 2)) for e in d["edifici"]]
    muri = [p if p.is_valid else p.buffer(0) for p in muri]
    albero_muri = STRtree(muri)

    def arr(lista, passo):
        return np.array(lista, float).reshape(-1, passo)[:, :2]
    presenti = {"lampioni": arr(S["lampioni"], 2), "semafori": arr(S["semafori"], 3), "cestini": arr(piazze["cestini"], 2),
                "panchine": arr(piazze["panchine"], 3), "rastrelliere": arr(piazze["bici"], 3)}
    paline = arr(S["fermate"], 4)
    per_tipo = {k: [] for k in ORDINE}
    fuori_quadrato = 0
    for o in puliti["oggetti"]:
        if not (0 <= o["x"] <= lato and 0 <= o["y"] <= lato):
            fuori_quadrato += 1
            continue
        per_tipo[TIPI[o["tipo"]]].append(o)

    rap = {"creato": time.strftime("%d/%m/%Y %H:%M"), "fuori_quadrato": fuori_quadrato, "tipi": {k: {} for k in ORDINE},
           "piazze_con_lavoro_a_mano": {"pezzi": maschere.piazze_n, "m2": maschere.piazze_m2}}
    # ---- distanze ricavate dai dati (R2, R3)
    Dist = {}
    for k, E in presenti.items():
        D, nota, veri, caso = distanza_stesso_oggetto(_punti(per_tipo[k]), E, D_LIMITI_SEMAFORI if k == "semafori" else D_LIMITI)
        Dist[k] = D
        rap["tipi"][k].update({"D_m": D, "D_nota": nota, "istogramma_vero_per_metro": veri, "istogramma_caso_per_metro": caso})
    Mlamp, p10, valle, h_map, perc = minima_lampioni(presenti["lampioni"], _punti(per_tipo["lampioni"]))
    if abs(valle - p10) > 5:
        Mlamp = float(min(M_LIMITI[1], max(M_LIMITI[0], min(valle, p10))))
    rap["tipi"]["lampioni"].update({"M_m": Mlamp, "osm_decimo_percentile_vicino_m": round(p10, 1), "osm_percentili_10_25_50_75": perc,
                                    "mapillary_fine_troppo_vicini_m": valle, "mapillary_istogramma_vicino_per_metro": h_map})

    scelti, esclusi = {}, {k: {} for k in ORDINE}

    def passa(k, cand, fissi, D, minimo, altri_pali=None, raggio_pali=0.0, motivo_pali=""):
        """Nell'ordine: R4a, R4b, R2 (già presente entro D), stesso palo di un altro tipo, R3 (minimo tra aggiunti)."""
        fuori = esclusi[k]
        resto = []
        E = np.array(fissi, float).reshape(-1, 2)
        P = _punti(cand)
        dE = _nn(P, E)
        dP = _nn(P, np.array(altri_pali, float).reshape(-1, 2)) if altri_pali else None
        for i, o in enumerate(cand):
            if maschere.monumento(o["x"], o["y"]):
                motivo = "sopra o addosso a un monumento fatto a mano"
            elif maschere.forma(o["x"], o["y"]):
                motivo = "addosso a un monumento, una fontana o un chiosco delle piazze"
            elif D and dE[i] < D:
                motivo = "già presente: uno dello stesso tipo entro %g m" % D
            elif dP is not None and dP[i] < raggio_pali:
                motivo = motivo_pali
            else:
                resto.append(o)
                continue
            fuori.setdefault(motivo, []).append(o)
        tenuti, vicini = _scegli(resto, [], minimo)
        if vicini:
            fuori.setdefault("troppo vicino a un altro aggiunto dello stesso tipo (meno di %g m)" % minimo, []).extend(vicini)
        scelti[k] = tenuti

    def xy(lista):
        return [(o["x"], o["y"]) for o in lista]

    def tuple_(a):
        return [tuple(p) for p in a]
    # lampioni: M vale tra tutti, già presenti compresi (la regola: M fa anche da D, se è più grande)
    Dl = max(Dist["lampioni"], Mlamp)
    rap["tipi"]["lampioni"]["distanza_usata_dai_gia_presenti_m"] = Dl
    passa("lampioni", per_tipo["lampioni"], presenti["lampioni"], Dl, Mlamp)
    passa("semafori", per_tipo["semafori"], presenti["semafori"], Dist["semafori"], Dist["semafori"])
    tutti_semafori = tuple_(presenti["semafori"]) + xy(scelti["semafori"])
    passa("semafori_pedonali", per_tipo["semafori_pedonali"], [], 0, MIN_ALTRI, tutti_semafori, PEDONALE_STESSO_PALO,
          "sullo stesso palo di un semaforo (entro %g m)" % PEDONALE_STESSO_PALO)
    for k in ("cestini", "panchine", "rastrelliere"):
        passa(k, per_tipo[k], presenti[k], Dist[k], MIN_ALTRI)
    tram = []
    lontani = esclusi["pali_tram"].setdefault("a più di %g m da un binario: palo delle utenze, non si sa cosa regge" % TRAM_BINARIO_M, [])
    for o in per_tipo["pali_tram"]:
        (tram if binari.distance(Point(o["x"], o["y"])) <= TRAM_BINARIO_M else lontani).append(o)
    passa("pali_tram", tram, [], 0, Mlamp)
    for k in ("parcometri", "idranti", "cassette_posta"):
        passa(k, per_tipo[k], [], 0, MIN_ALTRI)
    cart = []
    altre = esclusi["cartelli"].setdefault("famiglia non richiesta (generico, informazione, complementare)", [])
    for o in per_tipo["cartelli"]:
        (cart if o.get("famiglia_cartello") in FAMIGLIE_CARTELLO else altre).append(o)
    pali = (tutti_semafori + xy(scelti["semafori_pedonali"]) + tuple_(presenti["lampioni"]) + xy(scelti["lampioni"]) + tuple_(paline))
    passa("cartelli", cart, [], 0, MIN_ALTRI, pali, CARTELLO_STESSO_PALO,
          "sullo stesso palo di un semaforo, un lampione o una fermata (entro %g m)" % CARTELLO_STESSO_PALO)

    # ---- OpenStreetMap (R7): solo ciò che la mappa non disegna già; stesse maschere (R4), niente a meno di 3 m da uno già disegnato
    osm_stato = osm_non_disegnati(d, piazze)
    gia = dict(presenti)
    gia["fontanelle"] = arr(piazze["toret"], 2)
    scelti_osm, fuori_osm = {}, {}
    for k in ORDINE_OSM:
        tenuti, fuori = [], {}
        cand = osm_stato[k]["non_disegnati"]
        dE = _nn(_punti(cand), gia[k])
        for i, o in enumerate(cand):
            if maschere.monumento(o["x"], o["y"]):
                fuori.setdefault("sopra o addosso a un monumento fatto a mano", []).append(o)
            elif maschere.forma(o["x"], o["y"]):
                fuori.setdefault("addosso a un monumento, una fontana o un chiosco delle piazze", []).append(o)
            elif dE[i] < MIN_ALTRI:
                fuori.setdefault("a meno di %g m da uno già disegnato" % MIN_ALTRI, []).append(o)
            else:
                tenuti.append(o)
        scelti_osm[k], fuori_osm[k] = tenuti, fuori

    # ---- uscita: elenchi normali e, a parte, quelli dentro le piazze con lavoro a mano (R4c)
    semafori_mappa = presenti["semafori"]

    def voce(k, o, fonte):
        if k in ("panchine", "rastrelliere"):
            ang = _lungo_il_bordo(seg, o["x"], o["y"])
        elif k in ("lampioni", "semafori", "semafori_pedonali", "cartelli", "pali_tram"):
            ang = _verso_strada(griglia, o["x"], o["y"])
        else:
            ang = None
        visto = o["ultimo_visto"]
        v = [round(o["x"], 1), round(o["y"], 1), ang, int(visto.replace("-", "")) if visto else None,
             int(bool(visto) and visto <= VECCHIO_FINO_A), fonte]
        if k == "lampioni":
            p = Point(o["x"], o["y"])
            v.append(min(99.0, round(float(muri[albero_muri.nearest(p)].distance(p)), 1)))
        elif k == "cartelli":
            v.append(FAMIGLIE_CARTELLO[o["famiglia_cartello"]])
        elif k in ("semafori", "semafori_pedonali"):
            v.append(int(_nn(np.array([[o["x"], o["y"]]]), semafori_mappa)[0] < INCROCIO_M))
        return v

    def elenco(k, oggetti, fonte):
        campi = CAMPI + CAMPI_IN_PIU.get(k, [])
        return {"passo": len(campi), "campi": campi, "dati": [n for o in oggetti for n in voce(k, o, fonte)]}

    def vecchi(lista):
        return sum(bool(o["ultimo_visto"]) and o["ultimo_visto"] <= VECCHIO_FINO_A for o in lista)

    def dividi(lista):
        tenuti = sorted(lista, key=lambda o: (o["x"], o["y"]))
        dentro = [maschere.in_piazza(o["x"], o["y"]) for o in tenuti]
        return [o for o, p in zip(tenuti, dentro) if not p], [o for o, p in zip(tenuti, dentro) if p]

    normali, in_piazza, dettaglio = {}, {}, {}
    for k in ORDINE:
        fuori_p, dentro_p = dividi(scelti[k])
        normali[k] = elenco(k, fuori_p, 0)
        in_piazza[k] = elenco(k, dentro_p, 0)
        rap["tipi"][k].update({
            "candidati_mapillary": len(per_tipo[k]), "gia_presenti": int(len(presenti[k])) if k in presenti else 0,
            "mapillary_pronti_spenti": len(fuori_p), "mapillary_a_parte_in_piazza": len(dentro_p),
            "vecchi_tra_i_pronti": vecchi(fuori_p), "vecchi_tra_quelli_in_piazza": vecchi(dentro_p),
            "spostati_sul_marciapiede_tra_i_pronti": sum(o["spostato_m"] > 0 for o in fuori_p),
            "fuori": {m: len(lista) for m, lista in esclusi[k].items()}})
        if k in ("semafori", "semafori_pedonali"):
            c = normali[k]
            rap["tipi"][k]["pronti_in_incroci_gia_serviti"] = int(sum(c["dati"][c["passo"] - 1::c["passo"]]))
        dettaglio[k] = {"aggiunti": fuori_p, "in_piazza": dentro_p, "fuori": esclusi[k]}
    osm_tipi, osm_piazza = {}, {}
    rap["osm"] = {}
    for k in ORDINE_OSM:
        fuori_p, dentro_p = dividi(scelti_osm[k])
        osm_tipi[k] = elenco(k, fuori_p, 1)
        osm_piazza[k] = elenco(k, dentro_p, 1)
        rap["osm"][k] = {"nodi_osm_nel_quadrato": osm_stato[k]["in_osm"], "gia_disegnati": osm_stato[k]["gia_disegnati"],
                         "non_ancora_disegnati": len(osm_stato[k]["non_disegnati"]), "entrano_adesso": len(fuori_p),
                         "a_parte_in_piazza": len(dentro_p), "fuori": {m: len(lista) for m, lista in fuori_osm[k].items()}}
    formato = ("Ogni tipo: passo = quanti numeri per oggetto, campi = cosa sono, dati = elenco piatto. x, y in metri dall'angolo "
               "sud-ovest; ang in radianti (atan2(dy, dx) nella mappa; null = non noto): per pali, semafori e cartelli punta dal palo "
               "verso la strada, per panchine e rastrelliere è la direzione del lato lungo; visto = ultima foto (AAAAMMGG, null per "
               "OpenStreetMap); vecchio = 1 se visto fino al 2019; fonte = indice in 'fonti'; muro = metri dal muro più vicino; "
               "famiglia = indice in 'famiglie_cartello'; incrocio = 1 se la mappa ha già un semaforo entro 25 m. in_piazza = stessi "
               "elenchi per gli oggetti dentro le piazze con monumenti, fontane o pavimento fatti a mano: tenuti a parte. "
               "Regole e conti: ricerca/blocco_21-11/dati_arredi_alberi.md.")
    arredi = {
        "nota": ("21/11/2026. Arredi di strada da AGGIUNGERE a quelli già disegnati (strade.lampioni, strade.semafori, panchine cestini "
                 "rastrelliere e fontanelle di web/piazze-dati.js restano dove sono). Qui ci sono solo quelli di fonte OpenStreetMap "
                 "(posizione rilevata) che la mappa non disegna ancora: SI DISEGNANO. Lorenzo, 21/11/2026: «citazione omessa». "
                 "Quelli di Mapillary (posizione indicativa, errore 3-6 m) sono SPENTI e stanno nel file indicato da mapillary_file, "
                 "stesso formato. " + formato + " Per spegnere tutto: non leggere questa chiave, o toglierla "
                 "(scripts/prepara_dati.py --togli-arredi)."),
        "fonti": ["mapillary", "osm"],
        "mapillary_acceso": False,
        "mapillary_file": "arredi_mapillary.json",
        "tipi": osm_tipi,
        "in_piazza": osm_piazza,
    }
    mapillary = {
        "nota": ("21/11/2026. Arredi di strada di fonte Mapillary, pronti ma SPENTI (Lorenzo: «citazione omessa»): posizione "
                 "INDICATIVA, errore tipico 3-6 m. Sono solo AGGIUNTE: nessuno ripete un oggetto già disegnato. " + formato +
                 " Se si accendono va aggiunta ai crediti la riga 'credito'."),
        "fonti": ["mapillary", "osm"],
        "acceso": False,
        "licenza": "Mapillary, CC BY-SA 4.0, https://www.mapillary.com",
        "credito": CREDITO_MAPILLARY,
        "famiglie_cartello": ["divieto o obbligo", "pericolo"],
        "tipi": normali,
        "in_piazza": in_piazza,
    }
    if scrivi_file:
        with open(DETTAGLIO, "w", encoding="utf-8") as f:
            json.dump({"nota": "Dettaglio di web/data/arredi_mapillary.json (stesso ordine): oggetti Mapillary interi, e quelli lasciati "
                               "fuori con il motivo. Scritto da scripts/mapillary/arredi.py.", "tipi": dettaglio}, f, ensure_ascii=False,
                      separators=(",", ":"))
        with open(RAPPORTO, "w", encoding="utf-8") as f:
            json.dump(rap, f, ensure_ascii=False, indent=1)
    for k in ORDINE:
        r = rap["tipi"][k]
        print(f"{k}: candidati {r['candidati_mapillary']}, già presenti {r['gia_presenti']}, Mapillary pronti (spenti) "
              f"{r['mapillary_pronti_spenti']} (vecchi {r['vecchi_tra_i_pronti']}), a parte in piazza {r['mapillary_a_parte_in_piazza']}")
    for k in ORDINE_OSM:
        print("OpenStreetMap", k, rap["osm"][k])
    return arredi, mapillary, rap


def scrivi_mapillary(mapillary):
    """Scrive web/data/arredi_mapillary.json (compatto). -> (byte, byte se compresso con gzip)"""
    import gzip
    testo = json.dumps(mapillary, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    with open(FILE_MAPILLARY, "wb") as f:
        f.write(testo)
    return len(testo), len(gzip.compress(testo, 9))


if __name__ == "__main__":
    with open(os.path.join(RADICE, "docs", "data", "area.json"), encoding="utf-8") as f:
        dati = json.load(f)
    t0 = time.time()
    ar, mp, rapporto = prepara(dati, scrivi_file="--scrivi-dettaglio" in sys.argv)
    print({k: (v.get("D_m"), v.get("M_m")) for k, v in rapporto["tipi"].items() if "D_m" in v})
    print(f"strade.arredi (solo OpenStreetMap) peserebbe {len(json.dumps(ar, separators=(',', ':'), ensure_ascii=False).encode('utf-8'))} byte, "
          f"il file Mapillary {len(json.dumps(mp, separators=(',', ':'), ensure_ascii=False).encode('utf-8')) // 1024} KB "
          f"({time.time() - t0:.0f} s). Niente scritto.")
