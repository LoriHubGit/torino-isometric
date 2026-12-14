"""Dettagli delle strade per la mappa (06/11/2026).

Chi fa cosa:
- la carta tecnica del Comune dà le forme a terra: asfalto o pietra, marciapiedi rialzati
  o a raso, scivoli, isole del tram ("su salvagente"), spartitraffico, parcheggi;
- OpenStreetMap (ODbL, "© OpenStreetMap contributors") dà gli oggetti: strisce pedonali,
  semafori, lampioni, fermate, binari, e le corsie da cui si ricavano le linee a terra;
- generati da noi, e dichiarati nei crediti: linee di mezzeria (posizione dedotta dalle
  corsie di OpenStreetMap) e auto parcheggiate (dentro i parcheggi del Comune).

Questo modulo disegna il suolo su una griglia di numeri ("raster", 0,5 m a cella) per poter
chiedere "cosa c'è in questo punto?": un cordolo si mette solo dove il marciapiede tocca la
strada, una linea solo sull'asfalto, un'auto solo dentro un parcheggio.
"""
import collections
import json
import math
import os
import re

import numpy as np
import requests
from PIL import Image, ImageDraw

import gtt
import semi
from utm import ll2utm

# 24/11/2026: OVERPASS_URL sceglie un altro server (copia pubblica degli stessi dati) quando quello principale dà 502
OVERPASS = os.environ.get("OVERPASS_URL", "https://overpass-api.de/api/interpreter")
CEL = 0.5
# Ordine di disegno: lo stesso di SUOLO in web/main.js (chi viene dopo copre chi viene prima).
ORDINE = ["prato", "bosco", "orto", "giardino", "giardino_alberato", "giochi", "cortile", "campo",
          "parcheggio", "strada", "strada_pietra", "incrocio", "incrocio_pietra", "piazza", "pedonale",
          "marciapiede", "marciapiede_pietra", "marciapiede_raso", "scivolo", "salvagente",
          "spartitraffico", "aiuola", "sentiero", "gradinata", "ciclabile", "tram", "ferrovia",
          "tram_terra", "spiaggia", "acqua", "muro"]
ID = {t: i + 1 for i, t in enumerate(ORDINE)}
CARREGGIATA = {ID[t] for t in ("strada", "strada_pietra", "incrocio", "incrocio_pietra", "parcheggio", "tram", "tram_terra", "ciclabile")}
ASFALTO = {ID["strada"]}
STRADA_O_INCROCIO = {ID[t] for t in ("strada", "strada_pietra", "incrocio", "incrocio_pietra", "tram", "tram_terra")}
RIALZATI = {"marciapiede", "marciapiede_pietra", "salvagente", "spartitraffico", "aiuola"}
A_PIEDI = {ID[t] for t in ("marciapiede", "marciapiede_pietra", "marciapiede_raso", "scivolo", "salvagente",
                           "spartitraffico", "pedonale", "piazza", "aiuola")}
# Scarto tra OpenStreetMap e carta del Comune, misurato con misura_scarto() sui binari del tram.
# Tre misure (sedi del tram, strade a doppio senso, strade residenziali) danno circa -0,2 m est, +0,65 m nord.
SCARTO_OSM = (-0.2, 0.65)
STRADE_CON_CORSIE = {"primary", "secondary", "tertiary", "unclassified", "primary_link", "secondary_link",
                     "tertiary_link", "busway"}
STRADE_AUTO = STRADE_CON_CORSIE | {"residential", "living_street", "service"}


# ------------------------------------------------------------ OpenStreetMap
def _bbox_latlon(e0, n0, e1, n1, margine=40):
    def inversa(e, n):
        la, lo = 45.0, 7.7
        for _ in range(20):
            ee, nn = ll2utm(la, lo)
            la += (n - nn) / 111000.0
            lo += (e - ee) / (111000.0 * math.cos(math.radians(la)))
        return la, lo
    la0, lo0 = inversa(e0 - margine, n0 - margine)
    la1, lo1 = inversa(e1 + margine, n1 + margine)
    return f"{la0:.6f},{lo0:.6f},{la1:.6f},{lo1:.6f}"


def carica_osm(grezzi, nome_area, e0, n0, e1, n1):
    """Scarica una volta sola gli oggetti stradali da Overpass; poi rilegge il file salvato."""
    percorso = os.path.join(grezzi, f"osm_strade_{nome_area}.json")
    if not (os.path.exists(percorso) and os.path.getsize(percorso) > 0):
        # 24/11/2026: OSM_PEZZI=k divide la richiesta in k x k pezzi (server lento: un quadrato intero superava i 2 minuti);
        # gli elementi dei pezzi si uniscono togliendo i doppioni (stesso tipo e numero). Senza: una richiesta sola, come prima.
        k = int(os.environ.get("OSM_PEZZI", "1"))
        if k > 1:
            uniti, visti = None, set()
            for i in range(k):
                for j in range(k):
                    pe0, pe1 = e0 + (e1 - e0) * i / k, e0 + (e1 - e0) * (i + 1) / k
                    pn0, pn1 = n0 + (n1 - n0) * j / k, n0 + (n1 - n0) * (j + 1) / k
                    # 24/11/2026 notte: ogni pezzo si salva subito accanto al file finale; se il giro cade, il successivo
                    # riparte dai pezzi già scaricati (i file dei pezzi restano: sono piccoli)
                    pezzo = f"{percorso[:-5]}_pezzo{k}_{i}_{j}.json"
                    if os.path.exists(pezzo) and os.path.getsize(pezzo) > 0:
                        d = json.load(open(pezzo, encoding="utf-8"))
                    else:
                        d = _scarica_osm(_bbox_latlon(pe0, pn0, pe1, pn1))
                        with open(pezzo, "w", encoding="utf-8") as f:
                            json.dump(d, f)
                    print(f"  OpenStreetMap pezzo {i * k + j + 1}/{k * k}: {len(d['elements'])} elementi")
                    if uniti is None:
                        uniti = {**d, "elements": []}
                    for el in d["elements"]:
                        if (el["type"], el["id"]) not in visti:
                            visti.add((el["type"], el["id"]))
                            uniti["elements"].append(el)
            with open(percorso, "w", encoding="utf-8") as f:
                json.dump(uniti, f)
            return uniti
        with open(percorso, "w", encoding="utf-8") as f:
            json.dump(_scarica_osm(_bbox_latlon(e0, n0, e1, n1)), f)
    return json.load(open(percorso, encoding="utf-8"))


def _scarica_osm(b):
    """Una richiesta a Overpass per il riquadro b (lat, lon). Ritorna il JSON."""
    q = f"""[out:json][timeout:120];
(
  node["highway"~"^(street_lamp|traffic_signals|crossing|bus_stop|stop|give_way|elevator)$"]({b});
  node["railway"~"^(tram_stop|tram_crossing|crossing|subway_entrance)$"]({b});
  node["public_transport"]({b});
  way["public_transport"="platform"]({b});
  way["highway"]({b});
  way["railway"~"^(tram|rail|light_rail)$"]({b});
  node["amenity"~"^(bench|waste_basket|bicycle_parking|drinking_water)$"]({b});
  way["amenity"="parking"]({b});
);
out body geom;
"""
    # 24/11/2026: fino a 5 tentativi a 30 s l'uno dall'altro se il server è occupato (502, 504, tempo scaduto)
    for tentativo in range(5):
        try:
            # 24/11/2026 notte: i tentativi girano tra il server scelto e due copie (OVERPASS_URL resta il primo)
            server = [OVERPASS, "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter",
                      "https://overpass-api.de/api/interpreter"]
            r = requests.post(server[tentativo % len(server)], data={"data": q}, timeout=180,
                              headers={"User-Agent": "Mappa-Torino-Pixel/0.1 (progetto personale di prova)"})
            r.raise_for_status()
            return r.json()
        except (requests.HTTPError, requests.Timeout, requests.ConnectionError) as e:
            if tentativo == 4:
                raise
            print(f"  OpenStreetMap: {type(e).__name__}, riprovo tra 30 s")
            import time
            time.sleep(30)


class Osm:
    """Nodi e vie di OpenStreetMap in metri locali (origine nell'angolo sud-ovest dell'area)."""

    def __init__(self, dati, e0, n0, scarto=SCARTO_OSM):
        self.e0, self.n0, self.scarto = e0, n0, scarto
        self.nodi, self.vie = [], []
        posizione = {}
        for el in dati["elements"]:
            if el["type"] == "node":
                x, y = self.locale(el["lat"], el["lon"])
                posizione[el["id"]] = (x, y)
                self.nodi.append({"id": el["id"], "x": x, "y": y, "t": el.get("tags", {})})
        for el in dati["elements"]:
            if el["type"] == "way" and el.get("geometry"):
                p = np.array([self.locale(g["lat"], g["lon"]) for g in el["geometry"]])
                self.vie.append({"id": el["id"], "p": p, "n": el.get("nodes", []), "t": el.get("tags", {})})

    def locale(self, lat, lon):
        e, n = ll2utm(lat, lon)
        return e - self.e0 + self.scarto[0], n - self.n0 + self.scarto[1]


# ------------------------------------------------------------ griglia del suolo
class Griglia:
    def __init__(self, aree, lato):
        self.lato = lato
        self.n = int(lato / CEL)
        self.c = np.zeros((self.n, self.n), np.uint8)  # riga 0 = nord
        per_tipo = {}
        for a in aree:
            per_tipo.setdefault(a["t"], []).append(a)
        for t in ORDINE:
            for a in per_tipo.get(t, []):
                self._metti(a["r"], ID[t])

    def _metti(self, anelli, valore):
        pts = [np.array(r).reshape(-1, 2) for r in anelli]
        x0, y0 = pts[0].min(axis=0)
        x1, y1 = pts[0].max(axis=0)
        c0, c1 = int(np.floor(x0 / CEL)), int(np.ceil(x1 / CEL)) + 1
        r0, r1 = int(np.floor((self.lato - y1) / CEL)), int(np.ceil((self.lato - y0) / CEL)) + 1
        c0, r0 = max(c0, 0), max(r0, 0)
        c1, r1 = min(c1, self.n), min(r1, self.n)
        if c1 <= c0 or r1 <= r0:
            return
        img = Image.new("1", (c1 - c0, r1 - r0), 0)
        d = ImageDraw.Draw(img)
        for k, p in enumerate(pts):
            d.polygon([(x / CEL - c0, (self.lato - y) / CEL - r0) for x, y in p], fill=0 if k else 1)
        m = np.asarray(img, bool)
        self.c[r0:r1, c0:c1][m] = valore

    def a(self, x, y):
        """Classe del suolo nei punti (x, y); 0 = niente o fuori area."""
        x, y = np.atleast_1d(x), np.atleast_1d(y)
        c = (x / CEL).astype(int)
        r = ((self.lato - y) / CEL).astype(int)
        ok = (c >= 0) & (c < self.n) & (r >= 0) & (r < self.n)
        out = np.zeros(len(x), np.uint8)
        out[ok] = self.c[r[ok], c[ok]]
        return out


def misura_scarto(griglia, osm, passo=0.5, raggio=4.0):
    """Quanto va spostata OpenStreetMap per cadere sulla carta del Comune: si provano tanti
    spostamenti e si tiene quello con più punti dei binari dentro le sedi del tram."""
    punti = []
    for v in osm.vie:
        if v["t"].get("railway") != "tram" or v["t"].get("tunnel"):
            continue
        for a, b in zip(v["p"], v["p"][1:]):
            n = max(1, int(np.hypot(*(b - a)) / 2))
            for k in range(n):
                punti.append(a + (b - a) * k / n)
    punti = np.array(punti)
    meglio, valore = (0.0, 0.0), -1
    tram = ID["tram"]
    griglia_passi = np.arange(-raggio, raggio + 1e-6, passo)
    for dx in griglia_passi:
        for dy in griglia_passi:
            q = (griglia.a(punti[:, 0] + dx, punti[:, 1] + dy) == tram).mean()
            if q > valore:
                meglio, valore = (float(dx), float(dy)), float(q)
    senza = float((griglia.a(punti[:, 0], punti[:, 1]) == tram).mean())
    return meglio, valore, senza, len(punti)


# ------------------------------------------------------------ cordoli
def cordoli(aree, griglia):
    """Dove un marciapiede rialzato, un'isola o uno spartitraffico tocca la carreggiata.
    Restituisce segmenti [x0, y0, x1, y1, ...], spostati di poco verso il marciapiede."""
    out = []
    for a in aree:
        if a["t"] not in RIALZATI:
            continue
        for r in a["r"]:
            p = np.array(r).reshape(-1, 2)
            for A, B in zip(p, np.roll(p, -1, axis=0)):
                L = float(np.hypot(*(B - A)))
                if L < 0.4:
                    continue
                n = max(1, int(L / 1.5))
                t = (np.arange(n) + 0.5) / n
                P = A + np.outer(t, B - A)
                d = (B - A) / L
                nrm = np.array([-d[1], d[0]])
                sx = np.isin(griglia.a(*(P + 0.9 * nrm).T), list(CARREGGIATA))
                dx = np.isin(griglia.a(*(P - 0.9 * nrm).T), list(CARREGGIATA))
                # un lato su strada e l'altro no: lì c'è il cordolo
                buoni = sx ^ dx
                i = 0
                while i < n:
                    if not buoni[i]:
                        i += 1
                        continue
                    j = i
                    while j + 1 < n and buoni[j + 1] and sx[j + 1] == sx[i]:
                        j += 1
                    verso = -nrm if sx[i] else nrm  # verso il marciapiede
                    Q0 = A + (B - A) * (i / n) + verso * 0.12
                    Q1 = A + (B - A) * ((j + 1) / n) + verso * 0.12
                    out.extend(round(float(v), 1) for v in (*Q0, *Q1))
                    i = j + 1
    return out


# ------------------------------------------------------------ strisce pedonali
def _dentro_carreggiata(griglia, A, B):
    """Accorcia il segmento AB alla parte che sta davvero sulla carreggiata."""
    L = float(np.hypot(*(B - A)))
    if L < 0.5:
        return None
    n = max(2, int(L / 0.25))
    t = np.linspace(0, 1, n)
    P = A + np.outer(t, B - A)
    su = np.isin(griglia.a(*P.T), list(CARREGGIATA))
    if su.sum() < 4:
        return None
    idx = np.nonzero(su)[0]
    return A + (B - A) * t[idx[0]], A + (B - A) * t[idx[-1]]


def _direzione_via(via, id_nodo):
    i = via["n"].index(id_nodo) if id_nodo in via["n"] else -1
    if i < 0 or len(via["p"]) < 2:
        return None
    a = via["p"][max(0, i - 1)]
    b = via["p"][min(len(via["p"]) - 1, i + 1)]
    d = b - a
    L = float(np.hypot(*d))
    return d / L if L > 0 else None


def strisce(osm, griglia):
    """Attraversamenti con le strisce: segmenti lungo il percorso del pedone, da un lato
    all'altro della carreggiata. Prima le vie segnate come attraversamento, poi i nodi."""
    NON_SEGNATI = {"unmarked", "no"}
    seg = []
    for v in osm.vie:
        t = v["t"]
        if not (t.get("footway") == "crossing" or t.get("cycleway") == "crossing" or t.get("path") == "crossing"):
            continue
        if t.get("crossing") in NON_SEGNATI or t.get("crossing:markings") == "no":
            continue
        for A, B in zip(v["p"], v["p"][1:]):
            ris = _dentro_carreggiata(griglia, A, B)
            if ris and 1.5 < np.hypot(*(ris[1] - ris[0])) < 20:  # oltre: non si trova in foto aerea
                seg.append(ris)
    usate = len(seg)
    # nodi "crossing" su una strada, lontani da un attraversamento già preso
    centri = np.array([(a + b) / 2 for a, b in seg]) if seg else np.zeros((0, 2))
    per_nodo = {}
    for v in osm.vie:
        if v["t"].get("highway") in STRADE_AUTO:
            for n in v["n"]:
                per_nodo.setdefault(n, v)
    for n in osm.nodi:
        t = n["t"]
        if t.get("highway") != "crossing" or t.get("crossing") in NON_SEGNATI or t.get("crossing:markings") == "no":
            continue
        via = per_nodo.get(n["id"])
        if via is None:
            continue
        P = np.array([n["x"], n["y"]])
        if len(centri) and np.min(np.hypot(*(centri - P).T)) < 7:
            continue
        d = _direzione_via(via, n["id"])
        if d is None:
            continue
        perp = np.array([-d[1], d[0]])
        estremi = []
        for verso in (1, -1):
            t2 = np.arange(0.25, 16, 0.25)
            Q = P + np.outer(t2 * verso, perp)
            su = np.isin(griglia.a(*Q.T), list(CARREGGIATA))
            fuori = np.nonzero(~su)[0]
            estremi.append(P + perp * verso * (t2[fuori[0]] - 0.25 if len(fuori) else 0))
        L = float(np.hypot(*(estremi[1] - estremi[0])))
        # Oltre i 16 m non è un attraversamento vero: la linea è finita dentro un incrocio largo
        # (visto sulla foto aerea il 06/11/2026: 29 m di "strisce" dove in foto non ce ne sono).
        if 2.5 < L < 16:
            seg.append((estremi[0], estremi[1]))
            centri = np.vstack([centri, P])
    flat = []
    for a, b in seg:
        flat.extend(round(float(v), 1) for v in (*a, *b))
    print(f"strisce pedonali: {usate} dalle vie di attraversamento, {len(seg) - usate} dai nodi")
    return flat


# ------------------------------------------------------------ linee a terra
def _lungo(p, passo):
    """Punti e direzioni lungo una polilinea, ogni "passo" metri."""
    d = np.hypot(*np.diff(p, axis=0).T)
    tot = float(d.sum())
    if tot <= 0:
        return []
    s = np.concatenate([[0], np.cumsum(d)])
    out = []
    for q in np.arange(passo / 2, tot, passo):
        i = min(int(np.searchsorted(s, q)) - 1, len(d) - 1)
        i = max(i, 0)
        u = (p[i + 1] - p[i]) / max(d[i], 1e-9)
        out.append((p[i] + u * (q - s[i]), u))
    return out


def zona_strisce(griglia, seg_strisce):
    """Griglia con le zone intorno alle strisce pedonali, dove non va né una linea né un'auto."""
    vietato = Image.new("1", (griglia.n, griglia.n), 0)
    d = ImageDraw.Draw(vietato)
    for x0, y0, x1, y1 in np.array(seg_strisce).reshape(-1, 4):
        d.line([(x0 / CEL, (griglia.lato - y0) / CEL), (x1 / CEL, (griglia.lato - y1) / CEL)], fill=1, width=int(7 / CEL))
    return np.asarray(vietato, bool)


def mezzerie(osm, griglia, seg_strisce):
    """Linee tratteggiate generate da noi: solo dove OpenStreetMap dice che ci sono almeno due
    corsie, solo sull'asfalto, mai negli incroci, sui binari o sopra le strisce."""
    vietato = zona_strisce(griglia, seg_strisce)
    out = []
    for v in osm.vie:
        t = v["t"]
        hw = t.get("highway")
        if hw not in STRADE_CON_CORSIE or t.get("tunnel") or t.get("bridge") or t.get("junction") == "roundabout":
            continue
        try:
            corsie = int(str(t.get("lanes", "")).split(";")[0])
        except ValueError:
            corsie = 2 if t.get("oneway") not in ("yes", "-1") and hw != "busway" else 1
        if corsie < 2 or hw == "busway":
            continue
        scarti = [(i - corsie / 2) * 3.2 for i in range(1, corsie)]
        for scarto in scarti:
            for P, u in _lungo(v["p"], 7.5):
                perp = np.array([-u[1], u[0]])
                C = P + perp * scarto
                A, B = C - u * 1.5, C + u * 1.5
                prova = np.array([A, C, B])
                if not np.isin(griglia.a(*prova.T), list(ASFALTO)).all():
                    continue
                c = (prova[:, 0] / CEL).astype(int)
                r = ((griglia.lato - prova[:, 1]) / CEL).astype(int)
                ok = (c >= 0) & (c < griglia.n) & (r >= 0) & (r < griglia.n)
                if not ok.all() or vietato[r, c].any():
                    continue
                out.extend(round(float(x), 1) for x in (*A, *B))
    return out


def _taglia_quadrato(c, lato):
    """Le parti della linea spezzata c dentro il quadrato [0, lato] x [0, lato], tagliate ESATTAMENTE sul bordo:
    dove un segmento esce (o entra) si aggiunge il punto in cui attraversa il bordo (17/11/2026: prima si buttava il
    pezzo tra l'ultimo punto dentro e il bordo, e i binari finivano fino a 150 m prima del bordo)."""
    pezzi, pezzo = [], []

    def chiudi():
        nonlocal pezzo
        if len(pezzo) >= 2:
            pezzi.append(pezzo)
        pezzo = []

    def aggiungi(P):
        if not pezzo or math.hypot(P[0] - pezzo[-1][0], P[1] - pezzo[-1][1]) > 1e-6:
            pezzo.append((float(P[0]), float(P[1])))

    for A, B in zip(c[:-1], c[1:]):
        d = B - A
        t0, t1 = 0.0, 1.0
        for p, q in ((-d[0], A[0]), (d[0], lato - A[0]), (-d[1], A[1]), (d[1], lato - A[1])):
            # Liang-Barsky: p*t <= q
            if abs(p) < 1e-12:
                if q < 0:
                    t0, t1 = 1.0, 0.0
                continue
            r = q / p
            if p < 0:
                t0 = max(t0, r)
            else:
                t1 = min(t1, r)
        if t0 > t1:
            chiudi()
            continue
        if t0 > 0:
            chiudi()
        aggiungi(A + d * t0)
        aggiungi(A + d * t1)
        if t1 < 1:
            chiudi()
    chiudi()
    return pezzi


def _lungo_percorsi(punti, percorsi, raggio=5.0, quota=0.8):
    """Vero se almeno "quota" dei punti (Nx2) sta entro "raggio" metri da un percorso tram (GTFS)."""
    if not percorsi:
        return False
    ok = np.zeros(len(punti), bool)
    for pr in percorsi:
        p = np.asarray(pr["p"], float)
        for A, B in zip(p[:-1], p[1:]):
            AB = B - A
            L2 = max(float(AB @ AB), 1e-9)
            t = np.clip(((punti - A) @ AB) / L2, 0, 1)
            ok |= np.hypot(*(A + AB * t[:, None] - punti).T) <= raggio
    return bool(ok.mean() >= quota)


def binari_con_info(osm, lato, percorsi=None):
    """I binari del tram (e del treno): una linea per ogni binario. Ritorna (tratti, info): "tratti" come prima (liste
    piatte x, y, x, y...), "info" una voce per tratto con l'identificatore OpenStreetMap e i tag che servono.
    Si tengono solo i pezzi dentro l'area, tagliati esattamente sul bordo: fuori non c'è suolo, resterebbero sospesi
    nel vuoto. Le gallerie: si tengono i passaggi sotto i palazzi (tunnel=building_passage: il tram ci passa davvero,
    il tetto li copre) e le gallerie brevi (fino a 30 m dentro il quadrato) che stanno lungo un percorso tram del GTFS
    ("percorsi", da gtt.percorsi_tram); le altre gallerie no. Senza "percorsi" restano solo i passaggi sotto i palazzi.
    Le curve si smussano: OpenStreetMap le dà a tratti dritti, i binari veri sono curvi. I punti di inizio e fine
    non si muovono, così i tratti restano attaccati tra loro."""
    def smussa(c):
        for _ in range(2):
            nuovi = [c[0]]
            for i in range(1, len(c) - 1):
                A, P, B = c[i - 1], c[i], c[i + 1]
                la, lb = np.hypot(*(A - P)), np.hypot(*(B - P))
                if la < 1e-6 or lb < 1e-6:
                    continue
                coseno = float((P - A) @ (B - P)) / (la * lb)
                # angoli quasi nulli: niente da smussare; angoli forti: sono scambi, restano come sono
                if coseno > 0.9995 or coseno < 0.6:
                    nuovi.append(P)
                    continue
                nuovi.append(P + (A - P) * min(0.25, 2.0 / la))
                nuovi.append(P + (B - P) * min(0.25, 2.0 / lb))
            nuovi.append(c[-1])
            c = np.array(nuovi)
        return c

    out, info = [], []
    for v in osm.vie:
        t = v["t"]
        if t.get("railway") not in ("tram", "rail", "light_rail"):
            continue
        galleria = t.get("tunnel")
        curva = smussa(v["p"]) if len(v["p"]) > 2 else v["p"]
        for pezzo in _taglia_quadrato(curva, lato):
            if galleria and galleria != "building_passage":
                lung = float(np.hypot(*np.diff(np.array(pezzo), axis=0).T).sum())
                campioni = np.vstack([np.array(a) + (np.array(b) - np.array(a)) * k / 5.0
                                      for a, b in zip(pezzo[:-1], pezzo[1:]) for k in range(5)])
                if lung > 30 or not _lungo_percorsi(campioni, percorsi):
                    continue
            out.append([round(float(c), 1) for xy in pezzo for c in xy])
            info.append({"osm": v["id"], "railway": t.get("railway"), "service": t.get("service"),
                         "tunnel": galleria})
    return out, info


def binari(osm, lato, percorsi=None):
    """Come binari_con_info, solo i tratti (la forma di sempre di strade.binari)."""
    return binari_con_info(osm, lato, percorsi)[0]


# ------------------------------------------------------------ rete dei binari del tram
SOGLIA_USO = 0.5       # un tratto (o un pezzo di tratto) è "usato" da una linea se il percorso GTFS ne copre almeno metà
RAGGIO_PERCORSO = 3.0  # distanza massima tra un punto del percorso GTFS e il binario, in metri
ATTACCO_M = 0.3        # estremi più vicini di così sono lo stesso punto della rete
PONTE_M = 15.0         # estremi liberi più vicini di così, lungo un percorso tram, si collegano (passaggi sotto i palazzi)


def _densifica(p, passo=1.0):
    """Punti ogni "passo" metri lungo la spezzata p e direzione (versore) del segmento a cui appartengono."""
    p = np.asarray(p, float)
    pts, dire = [p[0]], []
    for a, b in zip(p[:-1], p[1:]):
        L = float(np.hypot(*(b - a)))
        if L < 1e-9:
            continue
        n = max(1, int(math.ceil(L / passo)))
        pts.extend(a + (b - a) * k / n for k in range(1, n + 1))
        dire.extend([(b - a) / L] * n)
    if not dire:
        return np.array(pts), np.zeros((len(pts), 2))
    return np.array(pts), np.vstack([dire, dire[-1:]])


def _punto_su_spezzata(P, p, cum):
    """Distanza di P dalla spezzata p e posizione del punto più vicino (metri dall'inizio della spezzata)."""
    A, B = p[:-1], p[1:]
    AB = B - A
    L2 = np.maximum((AB * AB).sum(1), 1e-12)
    t = np.clip(((P - A) * AB).sum(1) / L2, 0, 1)
    d = np.hypot(*(A + AB * t[:, None] - P).T)
    k = int(np.argmin(d))
    return float(d[k]), float(cum[k] + t[k] * math.sqrt(L2[k]))


def _copertura_percorsi(tratti, percorsi, lato):
    """Per ogni percorso tram (GTFS) assegna i suoi punti (uno al metro, dentro il quadrato) al binario che segue:
    il più vicino entro RAGGIO_PERCORSO metri e che va nello stesso verso o nel verso opposto (i due binari di una
    strada stanno a circa 3 m e vanno in versi contrari, così non si confondono; i binari che attraversano di traverso
    non contano). Ritorna {(linea, verso): {indice tratto: insieme dei pezzi da 2 m coperti}}: verso +1 = il tram va
    nel verso in cui il tratto è disegnato, -1 al contrario. Le varianti della stessa linea si sommano."""
    SA, SB, ST, SC = [], [], [], []
    for i, l in enumerate(tratti):
        p = np.array(l, float).reshape(-1, 2)
        s = 0.0
        for a, b in zip(p[:-1], p[1:]):
            L = float(np.hypot(*(b - a)))
            if L > 1e-9:
                SA.append(a), SB.append(b), ST.append(i), SC.append(s)
            s += L
    if not SA:  # 24/11/2026: quadrato senza binari (angolo nord-est, Cimitero Monumentale): nessuna copertura, prima dava errore
        return collections.defaultdict(lambda: collections.defaultdict(set))
    SA, SB, ST, SC = np.array(SA), np.array(SB), np.array(ST), np.array(SC)
    SAB = SB - SA
    SL2 = (SAB ** 2).sum(1)
    SU = SAB / np.sqrt(SL2)[:, None]
    copertura = collections.defaultdict(lambda: collections.defaultdict(set))
    senza = 0
    totale = 0
    for o in percorsi:
        q, h = _densifica(o["p"], 1.0)
        dentro = (q[:, 0] >= 0) & (q[:, 0] <= lato) & (q[:, 1] >= 0) & (q[:, 1] <= lato)
        q, h = q[dentro], h[dentro]
        if not len(q):
            continue
        totale += len(q)
        for i0 in range(0, len(q), 256):
            Q, H = q[i0:i0 + 256], h[i0:i0 + 256]
            lo, hi = Q.min(0) - RAGGIO_PERCORSO - 1, Q.max(0) + RAGGIO_PERCORSO + 1
            m = ~((np.maximum(SA[:, 0], SB[:, 0]) < lo[0]) | (np.minimum(SA[:, 0], SB[:, 0]) > hi[0]) |
                  (np.maximum(SA[:, 1], SB[:, 1]) < lo[1]) | (np.minimum(SA[:, 1], SB[:, 1]) > hi[1]))
            idx = np.nonzero(m)[0]
            if not len(idx):
                senza += len(Q)
                continue
            a, ab, l2, u = SA[idx], SAB[idx], SL2[idx], SU[idx]
            t = np.clip(((Q[:, None, :] - a[None]) * ab[None]).sum(2) / l2[None], 0, 1)
            d = np.hypot(*(a[None] + ab[None] * t[:, :, None] - Q[:, None, :]).transpose(2, 0, 1))
            dot = (H[:, None, :] * u[None]).sum(2)
            d = np.where(np.abs(dot) >= 0.5, d, 1e9)
            k = d.argmin(1)
            r = np.arange(len(Q))
            ok = d[r, k] <= RAGGIO_PERCORSO
            senza += int((~ok).sum())
            for j in np.nonzero(ok)[0]:
                kk = idx[k[j]]
                s = SC[kk] + t[j, k[j]] * math.sqrt(SL2[kk])
                verso = 1 if dot[j, k[j]] > 0 else -1
                copertura[(o["linea"], verso)][int(ST[kk])].add(int(s // 2))
    print(f"percorsi tram: {totale} punti nel quadrato, {senza} senza binario entro {RAGGIO_PERCORSO:g} m")
    return copertura


def _chiave_linea(nome):
    """Per ordinare le linee: prima il numero, poi il resto ("16 CD" dopo "15", "3" prima di "13")."""
    m = re.match(r"(\d+)(.*)", nome)
    return (int(m.group(1)), m.group(2)) if m else (10 ** 6, nome)


def rete_tram(tratti, info, percorsi, lato):
    """La rete dei binari (17/11/2026), in un campo a parte: strade.binari resta com'è (disegno).
    - "estremi": i punti della rete, numerati da 0: [x, y, k], k = 0 collegato, 1 sul bordo del quadrato, 2 libero (fine
      di un binario), 3 collegato con un ponte. Due estremi a meno di ATTACCO_M metri sono lo stesso punto; un estremo che
      cade a meno di ATTACCO_M metri dal mezzo di un altro tratto (un innesto, come uno scambio) è sul punto dell'altro.
    - "tratti": uno per ogni tratto di strade.binari, nello stesso ordine: "b" (indice), "tipo" (normale, raccordo,
      deposito, ferrovia), "osm" (via di OpenStreetMap), "galleria", "m" (lunghezza), "linee" = [[linea, verso], ...] le
      linee GTT che lo usano per almeno metà della lunghezza (verso 1 = il tram va nel verso in cui il tratto è disegnato,
      -1 al contrario; lista vuota = nessuna linea lo usa), "archi" = i pezzi tra due punti della rete consecutivi lungo
      il tratto: [nodo da, nodo a, metri dall'inizio fino al pezzo, metri fino alla fine del pezzo, linee del pezzo].
    - "collegamenti": [nodo, nodo, metri, [[linea, verso]]] tra estremi liberi a meno di PONTE_M metri lungo un percorso
      tram (verso 1 = dal primo al secondo nodo). Sono tratti senza binario disegnato (il tram ci passa sotto un palazzo)."""
    if not tratti:  # 24/11/2026: quadrato senza binari (angolo nord-est): rete vuota
        print("rete tram: nessun binario nel quadrato")
        return {"estremi": [], "tratti": [], "collegamenti": []}
    copertura = _copertura_percorsi(tratti, percorsi, lato)
    P = [np.array(l, float).reshape(-1, 2) for l in tratti]
    cum = [np.concatenate([[0.0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))]) for p in P]
    lung = [float(c[-1]) for c in cum]

    # punti della rete: estremi attaccati (union-find)
    E = np.array([p[j] for p in P for j in (0, -1)])
    padre = list(range(len(E)))

    def radice(x):
        while padre[x] != x:
            padre[x] = padre[padre[x]]
            x = padre[x]
        return x

    for i in range(len(E)):
        for j in np.nonzero(np.hypot(*(E - E[i]).T) < ATTACCO_M)[0]:
            if j > i:
                padre[radice(int(j))] = radice(i)
    numero, nodo_estremo = {}, []
    for i in range(len(E)):
        r = radice(i)
        numero.setdefault(r, len(numero))
        nodo_estremo.append(numero[r])
    n_nodi = len(numero)
    pos = [E[[i for i in range(len(E)) if nodo_estremo[i] == n]].mean(0) for n in range(n_nodi)]
    membri = collections.Counter(nodo_estremo)
    # innesti: un estremo (o un nodo) sul mezzo di un altro tratto
    innesti = [[] for _ in tratti]
    attaccato = [membri[n] > 1 for n in range(n_nodi)]
    for n in range(n_nodi):
        propri = {i // 2 for i in range(len(E)) if nodo_estremo[i] == n}
        for k in range(len(tratti)):
            if k in propri:
                continue
            d, s = _punto_su_spezzata(pos[n], P[k], cum[k])
            if d < ATTACCO_M and 0.5 < s < lung[k] - 0.5:
                innesti[k].append((s, n))
                attaccato[n] = True
    bordo = [bool(min(x, y, lato - x, lato - y) < 0.06) for x, y in pos]
    stato = [1 if bordo[n] else (0 if attaccato[n] else 2) for n in range(n_nodi)]

    # collegamenti: estremi liberi vicini lungo un percorso tram
    collegamenti = []
    liberi = [n for n in range(n_nodi) if stato[n] == 2]
    forme = [(o["linea"], _densifica(o["p"], 1.0)[0]) for o in percorsi]
    for ia, a in enumerate(liberi):
        for b in liberi[ia + 1:]:
            dist = float(np.hypot(*(pos[a] - pos[b])))
            if dist >= PONTE_M or dist < ATTACCO_M:
                continue
            uso = set()
            for linea, pts in forme:
                da = np.hypot(*(pts - pos[a]).T)
                db = np.hypot(*(pts - pos[b]).T)
                ka, kb = int(da.argmin()), int(db.argmin())
                if da[ka] <= RAGGIO_PERCORSO and db[kb] <= RAGGIO_PERCORSO and 0 < abs(ka - kb) <= 2 * dist + 5:
                    uso.add((linea, 1 if ka < kb else -1))
            if uso:
                collegamenti.append([a, b, round(dist, 1), sorted([list(u) for u in uso], key=lambda x: (_chiave_linea(x[0]), x[1]))])
                stato[a] = stato[b] = 3

    def linee_di(i, s0, s1):
        b0 = int(s0 // 2)
        b1 = max(b0 + 1, int(math.ceil(s1 / 2)))
        out = []
        for (linea, verso), per_tratto in copertura.items():
            coperti = sum(1 for b in range(b0, b1) if b in per_tratto.get(i, ()))
            if coperti / (b1 - b0) >= SOGLIA_USO:
                out.append([linea, verso])
        return sorted(out, key=lambda x: (_chiave_linea(x[0]), x[1]))

    def tipo(f):
        if f["railway"] == "rail":
            return "ferrovia"
        return {"siding": "raccordo", "yard": "deposito"}.get(f["service"], "normale")

    ris_tratti = []
    for i, f in enumerate(info):
        punti = [(0.0, nodo_estremo[2 * i])] + sorted(innesti[i]) + [(lung[i], nodo_estremo[2 * i + 1])]
        archi = [[a[1], b[1], round(a[0], 1), round(b[0], 1), linee_di(i, a[0], b[0])]
                 for a, b in zip(punti[:-1], punti[1:])]
        ris_tratti.append({"b": i, "tipo": tipo(f), "osm": f["osm"], "galleria": f["tunnel"], "m": round(lung[i], 1),
                           "linee": linee_di(i, 0.0, lung[i]), "archi": archi})
    conta = collections.Counter(stato)
    print(f"rete tram: {n_nodi} estremi (collegati {conta[0]}, sul bordo {conta[1]}, liberi {conta[2]}, con ponte "
          f"{conta[3]}), {len(ris_tratti)} tratti, {sum(1 for t in ris_tratti if not t['linee'])} senza linea, "
          f"{len(collegamenti)} collegamenti")
    return {
        "nota": "17/11/2026. strade.binari resta il disegno; qui la rete (vedi rete_tram in scripts/strade.py).",
        "estremi": [[round(float(x), 1), round(float(y), 1), stato[n]] for n, (x, y) in enumerate(pos)],
        "tratti": ris_tratti,
        "collegamenti": collegamenti,
    }


# ------------------------------------------------------------ oggetti
def _piu_vicino(griglia, P, classi, raggio):
    """La cella più vicina a P che appartiene a una delle classi, entro "raggio" metri."""
    k = int(raggio / CEL)
    c0, r0 = int(P[0] / CEL), int((griglia.lato - P[1]) / CEL)
    a, b = max(0, r0 - k), min(griglia.n, r0 + k + 1)
    e, f = max(0, c0 - k), min(griglia.n, c0 + k + 1)
    if b <= a or f <= e:
        return None
    m = np.isin(griglia.c[a:b, e:f], list(classi))
    if not m.any():
        return None
    rr, cc = np.nonzero(m)
    d = (rr + a - r0) ** 2 + (cc + e - c0) ** 2
    i = int(np.argmin(d))
    if d[i] > k * k:
        return None
    return np.array([(cc[i] + e + 0.5) * CEL, griglia.lato - (rr[i] + a + 0.5) * CEL])


def _togli_doppi(punti, distanza):
    out = []
    for p in punti:
        if all(math.hypot(p[0] - q[0], p[1] - q[1]) >= distanza for q in out):
            out.append(p)
    return out


def semafori(osm, griglia):
    """I semafori di OpenStreetMap stanno spesso a centro strada: si portano sul marciapiede più vicino."""
    pali = []
    scartati = 0
    for n in osm.nodi:
        if n["t"].get("highway") != "traffic_signals":
            continue
        P = np.array([n["x"], n["y"]])
        Q = _piu_vicino(griglia, P, A_PIEDI, 14)
        if Q is None:
            scartati += 1
            continue
        ang = math.atan2(P[1] - Q[1], P[0] - Q[0]) if np.hypot(*(P - Q)) > 0.5 else 0.0
        pali.append((float(Q[0]), float(Q[1]), ang))
    pali = _togli_doppi(pali, 3.0)
    print(f"semafori: {len(pali)} messi, {scartati} senza un marciapiede vicino")
    return [round(v, 2) for p in pali for v in p]


def lampioni(osm, lato, ids=None):
    """Solo i lampioni su palo: quelli appesi ai cavi o ai muri non hanno niente a terra."""
    SENZA_PALO = {"wire", "suspended", "wall", "wall_mounted", "catenary", "ceiling"}
    pts, tolti = [], 0
    for n in osm.nodi:
        t = n["t"]
        if t.get("highway") != "street_lamp" or not (0 <= n["x"] <= lato and 0 <= n["y"] <= lato):
            continue
        if t.get("support") in SENZA_PALO or t.get("lamp_mount") in ("wall", "suspended", "wire"):
            tolti += 1
            continue
        pts.append((n["x"], n["y"]))
        if ids is not None:
            ids.append(n["id"])  # id del nodo OpenStreetMap: serve al seme stabile (semi.py)
    print(f"lampioni su palo: {len(pts)} (senza palo, tolti: {tolti})")
    return [round(v, 1) for p in pts for v in p]


def _rettangolo(p):
    """Il rettangolo più stretto attorno a una forma: centro, lunghezza, larghezza, angolo."""
    migliore = None
    q = np.roll(p, -1, axis=0) - p
    for a in np.arctan2(q[:, 1], q[:, 0]):
        u, v = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)])
        s0, s1, t0, t1 = (p @ u).min(), (p @ u).max(), (p @ v).min(), (p @ v).max()
        area = (s1 - s0) * (t1 - t0)
        if migliore is None or area < migliore[0]:
            c = u * (s0 + s1) / 2 + v * (t0 + t1) / 2
            migliore = (area, c, s1 - s0, t1 - t0, a)
    _, c, L, W, a = migliore
    return (c, L, W, a) if L >= W else (c, W, L, a + math.pi / 2)


def _maschera_binari(binari_, griglia, metri):
    """Celle troppo vicine a un binario: lì passa il tram, quindi niente pali né pensiline."""
    im = Image.new("1", (griglia.n, griglia.n), 0)
    d = ImageDraw.Draw(im)
    for b in binari_:
        p = np.array(b).reshape(-1, 2)
        d.line([(x / CEL, (griglia.lato - y) / CEL) for x, y in p], fill=1, width=max(1, int(2 * metri / CEL)))
    return np.asarray(im, bool)


def _vicino_maschera(griglia, P, m, raggio):
    """Come _piu_vicino, ma su una maschera già pronta."""
    k = int(raggio / CEL)
    c0, r0 = int(P[0] / CEL), int((griglia.lato - P[1]) / CEL)
    a, b = max(0, r0 - k), min(griglia.n, r0 + k + 1)
    e, f = max(0, c0 - k), min(griglia.n, c0 + k + 1)
    if b <= a or f <= e or not m[a:b, e:f].any():
        return None
    rr, cc = np.nonzero(m[a:b, e:f])
    d = (rr + a - r0) ** 2 + (cc + e - c0) ** 2
    i = int(np.argmin(d))
    if d[i] > k * k:
        return None
    return np.array([(cc[i] + e + 0.5) * CEL, griglia.lato - (rr[i] + a + 0.5) * CEL])


def _punto_su_linea(P, p):
    """Il punto di una linea (Nx2) più vicino a P, con la sua distanza."""
    A, B = p[:-1], p[1:]
    AB = B - A
    t = np.clip(((P - A) * AB).sum(axis=1) / np.maximum((AB * AB).sum(axis=1), 1e-9), 0, 1)
    Q = A + AB * t[:, None]
    d = np.hypot(*(Q - P).T)
    i = int(np.argmin(d))
    return Q[i], float(d[i])


# 17/11/2026: fermate al posto giusto (misura del 16/11: ricerca/fermate_precisione_16-11.md, resoconto
# ricerca/fermate_alberi_17-11.md). Prima ogni fermata prendeva la tettoia libera più vicina al palo già spostato:
# vinceva chi arrivava prima, e due fermate vicine si contendevano la stessa (602 e 5069 a Palazzo Nuovo).
FERMATA_TETTOIA_M = 12.0      # tettoia della carta accettata entro 12 m dal punto GTT...
FERMATA_TETTOIA_NO_M = 4.0    # ...ma solo entro 4 m se OpenStreetMap dice che la pensilina non c'è (shelter=no)
FERMATA_BANCHINA_M = 5.0      # senza pensilina: banchina di OpenStreetMap entro 5 m dal punto GTT
FERMATA_BINARIO_M = 1.7       # il palo sta sempre ad almeno 1,7 m dall'asse del binario (tram largo 2,3-2,4 m)
FERMATA_RAGGIO_M = 14.0       # il palo si cerca entro 14 m dal punto di partenza


def _distanza_poligono(P, q):
    """Distanza di P dal contorno del poligono q (Nx2); 0 se P sta dentro."""
    A, B = q, np.roll(q, -1, axis=0)
    AB = B - A
    t = np.clip(((P - A) * AB).sum(axis=1) / np.maximum((AB * AB).sum(axis=1), 1e-9), 0, 1)
    d = float(np.hypot(*(A + AB * t[:, None] - P).T).min())
    x, y = P
    dentro = False
    for (x1, y1), (x2, y2) in zip(q, B):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            dentro = not dentro
    return 0.0 if dentro else d


def _assegna(costi):
    """Assegnamento a costo totale minimo (metodo ungherese, Kuhn-Munkres): righe <= colonne.
    Ritorna per ogni riga la colonna scelta. Scritto qui per non aggiungere librerie."""
    n, m = len(costi), len(costi[0])
    INF = float("inf")
    u, v, p, via = [0.0] * (n + 1), [0.0] * (m + 1), [0] * (m + 1), [0] * (m + 1)
    for i in range(1, n + 1):
        p[0] = i
        j0 = 0
        minimo = [INF] * (m + 1)
        usata = [False] * (m + 1)
        while True:
            usata[j0] = True
            i0, delta, j1 = p[j0], INF, 0
            for j in range(1, m + 1):
                if not usata[j]:
                    c = costi[i0 - 1][j - 1] - u[i0] - v[j]
                    if c < minimo[j]:
                        minimo[j], via[j] = c, j0
                    if minimo[j] < delta:
                        delta, j1 = minimo[j], j
            for j in range(m + 1):
                if usata[j]:
                    u[p[j]] += delta
                    v[j] -= delta
                else:
                    minimo[j] -= delta
            j0 = j1
            if p[j0] == 0:
                break
        while True:
            j1 = via[j0]
            p[j0] = p[j1]
            j0 = j1
            if j0 == 0:
                break
    scelta = [-1] * n
    for j in range(1, m + 1):
        if p[j]:
            scelta[p[j] - 1] = j - 1
    return scelta


def _maschera_edifici(griglia, edifici):
    """Celle dentro un edificio (il contorno esterno, portici compresi): lì non va nessun palo."""
    im = Image.new("1", (griglia.n, griglia.n), 0)
    d = ImageDraw.Draw(im)
    for anello in edifici:
        q = np.asarray(anello, float).reshape(-1, 2)
        if len(q) >= 3:
            d.polygon([(x / CEL, (griglia.lato - y) / CEL) for x, y in q], fill=1)
    return np.asarray(im, bool)


def fermate(osm, griglia, binari_, tettoie, elenco_gtt, edifici=()):
    """Fermate ufficiali di GTT, messe dove si sta davvero: sul marciapiede o sulla banchina, mai sul binario.

    Il punto di GTT è spesso a centro strada: dà la fermata, non il palo. Regola del 17/11/2026 (misura del 16/11):
    1. le tettoie della carta del Comune adatte a una pensilina si danno a tutte le fermate insieme, una tettoia a una
       fermata sola, con la distanza totale più piccola (metodo ungherese), contando dal punto GTT: entro 12 m, o entro
       4 m se OpenStreetMap dice che la pensilina non c'è; il palo va accanto alla pensilina;
    2. senza pensilina, se c'è una banchina di OpenStreetMap entro 5 m dal punto GTT, il palo va sulla banchina,
       dal lato più vicino al punto GTT;
    3. altrimenti il palo va sul marciapiede più vicino; sulle strade a doppio senso, a destra di chi viaggia
       (direzione dai percorsi GTT), se a destra c'è un marciapiede entro 14 m;
    sempre: mai sulla carreggiata o sui binari (solo celle "a piedi" della carta), mai dentro un edificio, ad almeno
    1,7 m dall'asse del binario più vicino. Se OpenStreetMap dice che la pensilina c'è ma il Comune non ha la forma,
    se ne mette una di misura normale, dichiarata (come prima).
    Ritorna: fermate (x, y, angolo, tipo per fermata), pensiline (6 numeri), info (nome, numero e linee per fermata,
    nello stesso ordine delle fermate)."""
    rif = {}
    for n in osm.nodi:
        t = n["t"]
        # pensilina sì o no: solo dai punti della banchina o della palina; i punti "stop_position" stanno sul binario
        # e a volte portano un shelter sbagliato (17/11: la 633 Mazzini aveva "no" sul binario)
        if t.get("ref") and t.get("public_transport") != "stop_position" and (
                t.get("highway") == "bus_stop" or t.get("public_transport") == "platform"):
            for r in str(t["ref"]).replace(",", ";").split(";"):
                r = r.strip()
                # un "no" non cancella un "yes" dello stesso numero
                if rif.get(r) != "yes":
                    rif[r] = t.get("shelter") or rif.get(r)
    banchine = [v["p"] for v in osm.vie if len(v["p"]) > 1 and (v["t"].get("public_transport") == "platform"
                or v["t"].get("highway") == "platform" or v["t"].get("railway") == "platform")]
    a_piedi = np.isin(griglia.c, list(A_PIEDI))
    # una banchina di OpenStreetMap disegnata sulla sede del tram è un'isola stretta che la carta non distingue dai
    # binari: lì (entro 1 m dalla linea della banchina) il palo può stare, se resta ad almeno 1,7 m dai binari
    im = Image.new("1", (griglia.n, griglia.n), 0)
    dr = ImageDraw.Draw(im)
    for b in banchine:
        dr.line([(x / CEL, (griglia.lato - y) / CEL) for x, y in b], fill=1, width=int(2 * 1.0 / CEL))
    su_banchina = np.asarray(im, bool) & np.isin(griglia.c, [ID["tram"], ID["tram_terra"]])
    if len(edifici):
        fuori_edifici = ~_maschera_edifici(griglia, edifici)
        a_piedi &= fuori_edifici
        su_banchina &= fuori_edifici
    # prima scrematura larga attorno ai binari (la misura esatta degli 1,7 m si fa sotto, cella per cella)
    vicino_binari = _maschera_binari(binari_, griglia, FERMATA_BINARIO_M - 0.6)
    a_piedi &= ~vicino_binari
    su_banchina &= ~vicino_binari
    seg_bin = [np.array(b).reshape(-1, 2) for b in binari_]
    seg_bin = np.vstack([np.hstack([p[:-1], p[1:]]) for p in seg_bin if len(p) > 1]) if seg_bin else np.zeros((0, 4))
    strade = [v for v in osm.vie if v["t"].get("highway") in STRADE_AUTO or v["t"].get("railway") == "tram"]
    segmenti = np.vstack([np.hstack([v["p"][:-1], v["p"][1:]]) for v in strade if len(v["p"]) > 1])
    seg_info = [(v["t"].get("oneway", ""), v["t"].get("railway", "")) for v in strade for _ in range(len(v["p"]) - 1)]

    def dist_binario(pts):
        """Distanza di ogni punto (Nx2) dall'asse del binario più vicino."""
        if not len(seg_bin):
            return np.full(len(pts), 1e9)
        A, B = seg_bin[:, :2], seg_bin[:, 2:]
        AB = B - A
        L2 = np.maximum((AB * AB).sum(axis=1), 1e-9)
        out = np.empty(len(pts))
        for k, P in enumerate(pts):
            t = np.clip(((P - A) * AB).sum(axis=1) / L2, 0, 1)
            out[k] = np.hypot(*(A + AB * t[:, None] - P).T).min()
        return out

    def celle_valide(C, raggio, maschera=None):
        """Centri delle celle a piedi entro "raggio" da C, fuori dagli edifici, ad almeno 1,7 m dal binario,
        dal più vicino a C al più lontano."""
        maschera = a_piedi if maschera is None else maschera
        k = int(raggio / CEL) + 1
        c0, r0 = int(C[0] / CEL), int((griglia.lato - C[1]) / CEL)
        a, b = max(0, r0 - k), min(griglia.n, r0 + k + 1)
        e, f = max(0, c0 - k), min(griglia.n, c0 + k + 1)
        if b <= a or f <= e:
            return np.zeros((0, 2))
        rr, cc = np.nonzero(maschera[a:b, e:f])
        pts = np.column_stack([(cc + e + 0.5) * CEL, griglia.lato - (rr + a + 0.5) * CEL])
        d = np.hypot(*(pts - C).T)
        pts, d = pts[d <= raggio], d[d <= raggio]
        pts = pts[np.argsort(d, kind="stable")]
        if len(pts) and len(seg_bin):
            vicini = pts[:600]
            pts = vicini[dist_binario(vicini) >= FERMATA_BINARIO_M]
        return pts

    def valida(T):
        c, r = int(T[0] / CEL), int((griglia.lato - T[1]) / CEL)
        return bool(0 <= r < griglia.n and 0 <= c < griglia.n and a_piedi[r, c]
                    and dist_binario(np.array([T]))[0] >= FERMATA_BINARIO_M)

    def asse(Q, ang=None):
        """Il tratto di strada (o binario) di OpenStreetMap più vicino a Q; con "ang", solo quelli quasi paralleli
        alla direzione di marcia. Ritorna (punto più vicino, angolo del tratto, indice) o None."""
        A, B = segmenti[:, :2], segmenti[:, 2:]
        AB = B - A
        L = np.maximum(np.hypot(*AB.T), 1e-9)
        t = np.clip(((Q - A) * AB).sum(axis=1) / (L * L), 0, 1)
        X = A + AB * t[:, None]
        d = np.hypot(*(X - Q).T)
        if ang is not None:
            d = np.where(np.abs((AB[:, 0] * math.cos(ang) + AB[:, 1] * math.sin(ang)) / L) > 0.9, d, 1e9)
        i = int(np.argmin(d))
        if d[i] > 30:
            return None
        return X[i], math.atan2(AB[i, 1], AB[i, 0]), i

    # --- 1. tettoie della carta, assegnate a tutte le fermate insieme
    forme = []
    for q in tettoie:
        q = np.asarray(q, float).reshape(-1, 2)
        c, L, W, a = _rettangolo(q)
        if 2.5 <= L <= 20 and 1.0 <= W <= 3.5:
            forme.append({"q": q, "c": c, "L": L, "W": W, "a": a})
    print(f"tettoie del Comune adatte a una pensilina: {len(forme)} su {len(tettoie)}")
    elenco = [f for f in elenco_gtt if f["mezzi"] and not f["mezzi"] <= {"1"}]
    sotto_terra = len(elenco_gtt) - len(elenco)
    limite = [FERMATA_TETTOIA_NO_M if rif.get(f["codice"]) == "no" else FERMATA_TETTOIA_M for f in elenco]
    centri = np.array([g["c"] for g in forme]) if forme else np.zeros((0, 2))
    def lato_destro(f):
        """Per le fermate su una strada a doppio senso (asse di OpenStreetMap quasi parallelo alla marcia, non un
        binario e non a senso unico): una funzione che dice se dei punti stanno a destra di chi viaggia. Se no None."""
        if f.get("marcia") is None:
            return None
        ax = asse(np.array([f["x"], f["y"]]), f["marcia"])
        if ax is None:
            return None
        X, _, k = ax
        senso_unico, rotaia = seg_info[k]
        if senso_unico in ("yes", "-1", "1", "true") or rotaia:
            return None
        h = np.array([math.cos(f["marcia"]), math.sin(f["marcia"])])
        return lambda pts: (h[0] * (np.atleast_2d(pts)[:, 1] - X[1]) - h[1] * (np.atleast_2d(pts)[:, 0] - X[0])) < 0

    destra_di = [lato_destro(f) for f in elenco]
    coppie = {}
    for i, f in enumerate(elenco):
        P = np.array([f["x"], f["y"]])
        vicine = np.nonzero(np.hypot(*(centri - P).T) < limite[i] + 12)[0] if len(centri) else []
        for j in vicine:
            if destra_di[i] is not None and not destra_di[i](forme[j]["c"])[0]:
                continue  # tettoia dall'altra parte della strada
            d = _distanza_poligono(P, forme[j]["q"])
            if d <= limite[i]:
                coppie[(i, int(j))] = d
    righe = sorted({i for i, _ in coppie})
    colonne = sorted({j for _, j in coppie})
    tettoia_di = {}
    if righe:
        GRANDE = 1e6
        # una colonna "nessuna tettoia" per ogni fermata, che costa quanto il suo limite: così una fermata prende una
        # tettoia solo entro il limite, e quello che si rende più piccolo è la somma delle distanze
        costi = [[coppie.get((i, j), GRANDE) for j in colonne] + [limite[i] if k == r else GRANDE for k in range(len(righe))]
                 for r, i in enumerate(righe)]
        for r, c in enumerate(_assegna(costi)):
            if 0 <= c < len(colonne):
                tettoia_di[righe[r]] = colonne[c]

    out, pens, info = [], [], []
    conta = collections.Counter()
    for i, f in enumerate(elenco):
        P = np.array([f["x"], f["y"]])
        Q, C, modo, vera = None, None, "", 0
        L = W = a = 0.0
        tetto = rif.get(f["codice"])
        j = tettoia_di.get(i)
        if j is not None:
            g = forme[j]
            C, L, W, a = g["c"], g["L"], g["W"], g["a"]
            vera = 1
            modo = "palo accanto alla pensilina della carta"
        else:
            # --- 2. banchina di OpenStreetMap vicina al punto GTT
            if banchine:
                vicina = min((_punto_su_linea(P, b) for b in banchine), key=lambda v: v[1])
                if vicina[1] <= FERMATA_BANCHINA_M and (destra_di[i] is None or destra_di[i](vicina[0])[0]):
                    pts = celle_valide(vicina[0], 6.0, a_piedi | su_banchina)
                    if len(pts):
                        Q, modo = pts[0], "sulla banchina OSM"
            # --- 3. marciapiede, a destra della marcia sulle strade a doppio senso
            if Q is None:
                pts = celle_valide(P, FERMATA_RAGGIO_M)
                if len(pts):
                    Q, modo = pts[0], "marciapiede più vicino"
                    if destra_di[i] is not None:
                        destra = pts[destra_di[i](pts)]
                        if len(destra):
                            Q, modo = destra[0], "marciapiede a destra della marcia"
                        else:
                            modo = "marciapiede più vicino (a destra non c'è)"
            if Q is None:
                conta["senza un posto a piedi vicino"] += 1
                continue
            if tetto == "yes":
                C, L, W, a = Q, 5.0, 1.7, (asse(Q) or (None, 0.0))[1]
        if C is not None:
            # la parete di vetro sta dalla parte opposta alla strada: la strada deve restare a destra
            S = _piu_vicino(griglia, C, CARREGGIATA, 15)
            if S is not None:
                r = S - C
                if math.cos(a) * r[1] - math.sin(a) * r[0] > 0:
                    a += math.pi
            if vera:
                # il palo accanto alla pensilina, a una delle due teste (come prima del 17/11: non sappiamo da quale
                # parte stia il palo vero); se nessuna va bene, la cella valida più vicina
                for segno in (1, -1):
                    T = C + segno * np.array([math.cos(a), math.sin(a)]) * (L / 2 + 0.5)
                    if valida(T):
                        Q = T
                        break
                if Q is None:
                    pts = celle_valide(C, FERMATA_RAGGIO_M)
                    if not len(pts):
                        conta["senza un posto a piedi vicino"] += 1
                        continue
                    Q = pts[0]
            pens.extend([round(float(C[0]), 2), round(float(C[1]), 2), round(float(L), 2), round(float(W), 2), round(float(a), 3), vera])
        f["modo"] = modo  # per i controlli: come è stato messo il palo
        conta[modo] += 1
        conta["pensilina vera" if C is not None and vera else "pensilina generata" if C is not None else "senza pensilina"] += 1
        ax = asse(Q)
        ang_strada = ax[1] if ax else 0.0
        tipo = 2 if {"0", "3"} <= f["mezzi"] else 1 if "0" in f["mezzi"] else 0
        out.extend([round(float(Q[0]), 1), round(float(Q[1]), 1), round(ang_strada, 2), tipo])
        lpm = f.get("linee_per_mezzo", {})
        info.append({"c": f["codice"], "n": nome_fermata(f["nome"]),
                     "b": _ordina_linee(lpm.get("3", [])), "t": _ordina_linee(lpm.get("0", []))})
    conta["sotto terra o senza corse"] = sotto_terra
    print("fermate:", len(out) // 4, dict(conta), "| pensiline:", len(pens) // 6)
    return out, pens, info


def _ordina_linee(linee):
    """Linee in ordine naturale: 4, 13, 15, 16 CD, 55, N04, STAR 1..."""
    def chiave(s):
        m = re.match(r"(\d+)", s)
        return (0, int(m.group(1)), s) if m else (1, 0, s)
    return sorted(set(linee), key=chiave)


_MINUSCOLE = {"di", "del", "della", "dei", "delle", "e", "da", "a", "al", "alla", "in"}


def nome_fermata(nome):
    """Il nome GTT ("Fermata 602 - PALAZZO NUOVO") scritto bene: "Palazzo Nuovo".
    Numeri romani in maiuscolo (Vittorio Emanuele II, XX Settembre); "CAP" in fondo vuol dire capolinea."""
    nome = re.sub(r"^Fermata\s+\S+\s+-\s+", "", nome.strip())
    capolinea = False
    parole = nome.split()
    if parole and parole[-1].upper() == "CAP":
        capolinea, parole = True, parole[:-1]
    out = []
    for k, w in enumerate(parole):
        if re.fullmatch(r"[IVXL]+", w):
            out.append(w)
            continue
        low = w.lower()
        if k > 0 and low in _MINUSCOLE:
            out.append(low)
            continue
        # D'AZEGLIO -> D'Azeglio, SANT'OTTAVIO -> Sant'Ottavio; dopo la prima parola: Corte d'Appello
        pezzi = [p[:1].upper() + p[1:] for p in low.split("'")]
        w2 = "'".join(pezzi)
        if k > 0 and len(pezzi) == 2 and pezzi[0] == "D":
            w2 = "d'" + pezzi[1]
        out.append(w2)
    s = " ".join(out)
    return s + " (capolinea)" if capolinea else s


def auto(aree, griglia, seme=7, origine=None, controlla_buchi=True):
    """Auto generate da noi dentro i parcheggi del Comune; circa 3 posti su 4 occupati.
    La fila segue il lato più lungo del parcheggio: se è stretto le auto stanno in fila indiana,
    se è largo stanno di traverso."""
    rng = np.random.default_rng(seme)
    out = []
    park = ID["parcheggio"]
    # origine=(e0, n0) = dati nuovi (22/11/2026): posto occupato e colore si decidono dalla posizione assoluta del posto, non dalla
    # sequenza del generatore (vedi semi.py). origine=None = il centro di prima, che non cambia.
    def pz(C, sale):
        return semi.uniforme(*semi.cella(origine[0], origine[1], C[0], C[1], 0.5), sale)
    aree_mq = 0.0
    nscartate = 0
    for a in aree:
        if a["t"] != "parcheggio":
            continue
        # 12/12/2026: la carta del Comune a volte disegna un parcheggio con un BUCO e dentro il buco un altro parcheggio (Allianz
        # Stadium: 314 auto ammucchiate). Il vecchio controllo guardava solo la classe del suolo ("è parcheggio?"), che vale anche
        # per il parcheggio dentro il buco: le auto del grande finivano nel buco e si sommavano a quelle del piccolo, girate in
        # un altro verso. Ora ogni auto deve stare dentro i SUOI anelli (esterno meno buchi). `propria` = quel pezzo, a 0,5 m.
        propria = _maschera_pezzo(a["r"])
        p = np.array(a["r"][0]).reshape(-1, 2)
        aree_mq += 0.5 * abs(np.dot(p[:, 0], np.roll(p[:, 1], -1)) - np.dot(np.roll(p[:, 0], -1), p[:, 1]))
        lati = np.roll(p, -1, axis=0) - p
        L = np.hypot(*lati.T)
        if L.max() < 3:
            continue
        u = lati[int(np.argmax(L))] / L.max()
        v = np.array([-u[1], u[0]])
        c = p.mean(axis=0)
        s, q = (p - c) @ u, (p - c) @ v
        lu, lv = s.max() - s.min(), q.max() - q.min()
        if lv < 1.6 or lu < 3.5:
            continue
        if lv < 3.6:
            file = [(q.min() + q.max()) / 2]
            passo, lungo_u = 6.0, True
        elif lv < 8:
            file = [(q.min() + q.max()) / 2]
            passo, lungo_u = 2.7, False
        else:
            file = list(np.arange(q.min() + 2.6, q.max() - 2.0, 5.5))
            passo, lungo_u = 2.7, False
        for f in file:
            for w in np.arange(s.min() + passo / 2, s.max() - passo / 2 + 0.01, passo):
                C = c + u * w + v * f
                dir_auto = u if lungo_u else v
                lat = v if lungo_u else u
                ang4 = [C + dir_auto * 2.1 + lat * 0.9, C + dir_auto * 2.1 - lat * 0.9,
                        C - dir_auto * 2.1 + lat * 0.9, C - dir_auto * 2.1 - lat * 0.9]
                if not (griglia.a(*np.array(ang4).T) == park).all() or (rng.random() if origine is None else pz(C, 1)) > 0.75:
                    continue
                colore = int(rng.integers(0, 1000)) if origine is None else int(pz(C, 2) * 1000)  # si estrae comunque: i numeri casuali del centro non cambiano
                if controlla_buchi and not propria(np.array(ang4 + [C])):
                    nscartate += 1
                    continue
                out.extend([round(float(C[0]), 1), round(float(C[1]), 1),
                            round(math.atan2(dir_auto[1], dir_auto[0]), 2), colore])
    print(f"auto generate: {len(out) // 4} (parcheggi del Comune: {aree_mq / 10000:.1f} ettari; scartate {nscartate} dentro il buco di un altro parcheggio)")
    return out


def _maschera_pezzo(anelli):
    """Funzione che dice se dei punti (x, y) stanno dentro un pezzo della carta: anello esterno meno i buchi, a 0,5 m."""
    pts = [np.array(r).reshape(-1, 2) for r in anelli]
    x0, y0 = pts[0].min(axis=0) - 1.0
    x1, y1 = pts[0].max(axis=0) + 1.0
    x0, y1 = math.floor(x0 / CEL) * CEL, math.ceil(y1 / CEL) * CEL  # sullo stesso reticolo di Griglia: stessi pixel
    w, h = int((x1 - x0) / CEL) + 2, int((y1 - y0) / CEL) + 2
    img = Image.new("1", (w, h), 0)
    d = ImageDraw.Draw(img)
    for k, p in enumerate(pts):
        d.polygon([((x - x0) / CEL, (y1 - y) / CEL) for x, y in p], fill=0 if k else 1)
    m = np.asarray(img, bool)

    def dentro(P):
        c = ((P[:, 0] - x0) / CEL).astype(int)
        r = ((y1 - P[:, 1]) / CEL).astype(int)
        ok = (c >= 0) & (c < w) & (r >= 0) & (r < h)
        return bool(ok.all() and m[r, c].all())
    return dentro


def senza_sovrapposte(auto, margine=0.10):
    """12/12/2026: toglie le auto che si sovrappongono a un'altra (rettangoli 4,2 x 1,8 m, test degli assi separatori; margine 10 cm).
    Resta la prima della lista (prima i parcheggi, poi le auto lungo le strade). Ritorna (lista pulita, quante tolte)."""
    n = len(auto) // 4
    if n == 0:
        return list(auto), 0
    P = np.array(auto, dtype=float).reshape(n, 4)
    c, sn = np.cos(P[:, 2]), np.sin(P[:, 2])
    U, V = np.stack([c, sn], 1), np.stack([-sn, c], 1)
    celle = {}
    for i in range(n):
        celle.setdefault((int(P[i, 0] // 6), int(P[i, 1] // 6)), []).append(i)

    def tocca(i, j):
        d = P[j, :2] - P[i, :2]
        for ax in (U[i], V[i], U[j], V[j]):
            ra = 2.1 * abs(U[i] @ ax) + 0.9 * abs(V[i] @ ax)
            rb = 2.1 * abs(U[j] @ ax) + 0.9 * abs(V[j] @ ax)
            if abs(d @ ax) >= ra + rb - margine:
                return False
        return True
    togli = set()
    for i in range(n):  # in ordine di lista: una tolta non toglie le altre
        if i in togli:
            continue
        cx, cy = int(P[i, 0] // 6), int(P[i, 1] // 6)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for j in celle.get((cx + dx, cy + dy), ()):
                    if j > i and j not in togli and tocca(i, j):
                        togli.add(j)
    out = []
    for k in range(n):
        if k not in togli:
            out.extend(auto[4 * k:4 * k + 4])
    return out, len(togli)


def auto_lungo_strade(osm, griglia, seg_strisce, seme=11, origine=None):
    """Auto generate da noi lungo le strade, in fila indiana contro il marciapiede, circa 6 posti
    su 10 occupati. Dove OpenStreetMap segna il parcheggio si segue lui. Nelle strade residenziali
    senza indicazioni si decide dalla larghezza misurata sulla carta del Comune: da 5,8 m un lato,
    da 8,5 m due lati. È una stima di come sono fatte queste strade, non un dato."""
    SI = {"lane", "yes", "parallel", "on_street", "half_on_kerb", "marked", "street_side", "street", "shoulder"}
    rng = np.random.default_rng(seme)
    vietato = zona_strisce(griglia, seg_strisce)

    def pz(C, sale):  # come in auto(): dati nuovi = dalla posizione assoluta
        return semi.uniforme(*semi.cella(origine[0], origine[1], C[0], C[1], 0.5), sale)
    ok_strada = {ID["strada"], ID["strada_pietra"]}
    out = []

    def bordo(P, verso):
        t2 = np.arange(0.5, 14, 0.25)
        Q = P + np.outer(t2, verso)
        su = np.isin(griglia.a(*Q.T), list(ok_strada))
        fuori = np.nonzero(~su)[0]
        if len(fuori) == 0 or fuori[0] < 3:
            return None
        return float(t2[fuori[0] - 1])

    for v in osm.vie:
        t = v["t"]
        hw = t.get("highway")
        if hw not in ("residential", "tertiary", "secondary", "unclassified", "living_street") or t.get("tunnel") or t.get("bridge"):
            continue
        val = lambda lato: t.get(f"parking:{lato}") or t.get(f"parking:lane:{lato}")
        both, dx, sx = val("both"), val("right"), val("left")
        con_dati = any(x for x in (both, dx, sx))
        if not con_dati and hw != "residential":
            continue
        for P, u in _lungo(v["p"], 6.2):
            perp = np.array([-u[1], u[0]])  # a sinistra di chi percorre la via
            e_sx, e_dx = bordo(P, perp), bordo(P, -perp)
            if con_dati:
                lati = []
                if both in SI or sx in SI:
                    lati.append(1)
                if both in SI or dx in SI:
                    lati.append(-1)
            else:
                largo = (e_sx or 0) + (e_dx or 0)
                lati = [1, -1] if largo >= 8.5 else ([-1] if largo >= 5.8 else [])
            for s in lati:
                e = e_sx if s > 0 else e_dx
                if e is None or e < 1.5:
                    continue
                C = P + perp * s * (e - 1.05)
                punti = np.array([C + u * 2.2 + perp * 0.95, C + u * 2.2 - perp * 0.95, C - u * 2.2 + perp * 0.95, C - u * 2.2 - perp * 0.95])
                if not np.isin(griglia.a(*punti.T), list(ok_strada)).all():
                    continue
                c = (punti[:, 0] / CEL).astype(int)
                r = ((griglia.lato - punti[:, 1]) / CEL).astype(int)
                if vietato[r, c].any() or (rng.random() if origine is None else pz(C, 3)) > 0.6:
                    continue
                out.extend([round(float(C[0]), 1), round(float(C[1]), 1), round(math.atan2(u[1], u[0]), 2),
                            int(rng.integers(0, 1000)) if origine is None else int(pz(C, 4) * 1000)])
    print(f"auto lungo le strade: {len(out) // 4}")
    return out


def traversine(binari_, griglia):
    """Traversine generate dove il Comune dice che la sede del tram non è pavimentata: una ogni 1,2 m."""
    terra = ID["tram_terra"]
    out = []
    for b in binari_:
        p = np.array(b).reshape(-1, 2)
        avanzo = 0.6
        for i in range(len(p) - 1):
            d = p[i + 1] - p[i]
            L = float(np.hypot(*d))
            if L < 0.01:
                continue
            u = d / L
            t = avanzo
            while t < L:
                Q = p[i] + u * t
                if griglia.a(np.array([Q[0]]), np.array([Q[1]]))[0] == terra:
                    out.extend([round(float(Q[0] - u[1] * 1.25), 2), round(float(Q[1] + u[0] * 1.25), 2),
                                round(float(Q[0] + u[1] * 1.25), 2), round(float(Q[1] - u[0] * 1.25), 2)])
                t += 1.2
            avanzo = t - L
    print(f"traversine: {len(out) // 4}")
    return out


def prepara(aree, grezzi, nome_area, e0, n0, e1, n1, lato, tettoie=(), edifici=()):
    griglia = Griglia(aree, lato)
    dati = carica_osm(grezzi, nome_area, e0, n0, e1, n1)
    osm = Osm(dati, e0, n0)
    ris_strisce = strisce(osm, griglia)
    # 17/11/2026: i binari si tagliano sul bordo e tengono i passaggi sotto i palazzi (servono i percorsi tram del GTFS)
    percorsi = gtt.percorsi_tram(grezzi, e0, n0, SCARTO_OSM)
    ris_binari, info_binari = binari_con_info(osm, lato, percorsi)
    ris_fermate, ris_pensiline, ris_info = fermate(osm, griglia, ris_binari, list(tettoie),
                                                   gtt.fermate_area(grezzi, e0, n0, lato, SCARTO_OSM), edifici)
    nuovi = not semi.e_il_centro(e0, n0, lato)  # il centro di prima tiene i suoi semi congelati (web/main.js, congelaSemi)
    id_lampioni = []
    risultato = {
        "cordoli": cordoli(aree, griglia),
        "strisce": ris_strisce,
        "mezzerie": mezzerie(osm, griglia, ris_strisce),
        "binari": ris_binari,
        "traversine": traversine(ris_binari, griglia),
        "semafori": semafori(osm, griglia),
        "lampioni": lampioni(osm, lato, id_lampioni),
        "fermate": ris_fermate,
        "pensiline": ris_pensiline,
        # 17/11/2026: nome, numero e linee (bus e tram) di ogni fermata, nello stesso ordine di "fermate"
        "fermate_info": ris_info,
        # 12/12/2026: poi si tolgono le auto che si sovrappongono (di norma nessuna: dopo la correzione dei buchi restano pochi casi ai
        # bordi dei parcheggi e agli incroci); scripts/controlli/auto_sovrapposte.py le conta, ripulisci_auto_12-12.py ha ripulito i dati di prima
        "auto": senza_sovrapposte(auto(aree, griglia, origine=(e0, n0) if nuovi else None)
                                  + auto_lungo_strade(osm, griglia, ris_strisce, origine=(e0, n0) if nuovi else None))[0],
        # 17/11/2026: la rete dei binari (estremi numerati, linee GTT e verso per ogni tratto)
        "rete_tram": rete_tram(ris_binari, info_binari, percorsi, lato),
    }
    if nuovi:
        # semi stabili (22/11/2026): un numero per ogni lampione (dall'id OpenStreetMap) e per ogni semaforo (dalla posizione assoluta)
        risultato["lampioni_s"] = [semi.seme_intero("lampione", i) for i in id_lampioni]
        sem = risultato["semafori"]
        risultato["semafori_s"] = [semi.seme_intero("semaforo", *semi.cella(e0, n0, sem[k], sem[k + 1], 1.0)) for k in range(0, len(sem), 3)]
    print("strade:", {k: len(v) for k, v in risultato.items()})
    return risultato
