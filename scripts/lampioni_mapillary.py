"""Lampioni di Mapillary, accesi di notte (24/11/2026). Un metodo unico per ogni area (centro, quadrati da 1 km, poi tutta Torino).

Che cosa fa, in parole semplici:
  1. prende i lampioni che Mapillary ha riconosciuto nelle foto (dati/mapillary[/area_E_N_LATO]/oggetti.json);
  2. toglie i doppioni (stesso lampione visto in più foto: entro 1,75 m, misurato nel centro);
  3. mette ogni lampione dove potrebbe stare davvero (regole di Lorenzo, note di progetto 22/11):
       - sta su marciapiede, piazza, zona pedonale, giardino, cortile: resta dov'è ("ok");
       - cade in carreggiata, in acqua o in un posto senza suolo: si sposta sul marciapiede più vicino, al massimo 4 m, e
         meglio mezzo metro dentro il marciapiede, non sul bordo ("spostato"); se non c'è, si scarta;
       - cade dentro un palazzo: se è a meno di 2,5 m dal muro diventa lanterna a muro, altrimenti si sposta fuori
         (come sopra) o si scarta;
       - sta a meno di 1,5 m da un muro (anche dopo lo spostamento): diventa lanterna a muro ("muro"): si appoggia sul
         muro, il braccio punta verso fuori. Se fuori dal muro c'è subito un altro palazzo (vicolo sotto i 1,5 m) si scarta;
       - sopra un monumento fatto a mano o una fontana delle piazze (solo nel centro, dove esistono): si scarta;
  4. tiene distanza minima 8 m tra lampioni (misurata nel centro, ricerca/blocco_21-11/dati_arredi_alberi.md, R3), compresi
     quelli di OpenStreetMap già presenti e quelli dei quadrati vicini sul bordo: entra prima il più fotografato;
  5. per i pali orienta il braccio verso la strada (si sceglie un seme "caso" che dà quell'angolo: web/main.js, caso(i)*6.28);
  6. scrive nel file dell'area (senza toccare altro):
       strade.lampioni      coppie x,y in metri dall'angolo sud-ovest del file; prima gli OpenStreetMap, poi i pali di Mapillary
       strade.lampioni_s    un seme per lampione (centro: dei vecchi, k*2 come li dava main.js; nuovi: da scripts/semi.py)
       strade.lampioni_osm_n quanti sono i vecchi (OpenStreetMap): chi rilancia toglie i Mapillary dopo di loro e li rimette
       strade.lampioni_muro terne x,y,ang: lanterne a muro (ang = direzione del braccio, verso fuori dal muro)
       strade.lampioni_mapillary  riassunto dei numeri
       crediti              riga Mapillary, CC BY-SA
     e riscrive anche il file .gz accanto.

Uso (dalla cartella del progetto):
  python -I -X utf8 scripts/lampioni_mapillary.py --file=web/data/area.json --area=395910,4990205,2000
  python -I -X utf8 scripts/lampioni_mapillary.py --file=web/data/quadrati/q_397910_4990205.json --area=397910,4990205,1000
Opzioni: --prova (non scrive il file), --foto=cartella (disegno PNG dall'alto), --nome=etichetta (per i nomi dei file).
I dati di Mapillary dell'area vanno scaricati prima:  python -I -X utf8 scripts/mapillary/scarica.py --area=E,N,LATO
Se rilanciato dà lo stesso risultato (i Mapillary di prima si tolgono e si rimettono, mai doppi)."""
import argparse
import gzip
import json
import math
import sys
import time
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from shapely.geometry import Point, box
from shapely.ops import nearest_points
from shapely.strtree import STRtree

RADICE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RADICE / "scripts"))
sys.path.insert(0, str(RADICE / "scripts" / "mapillary"))
import semi  # noqa: E402
import strade  # noqa: E402
from analisi_base import carica, famiglia, poligoni  # noqa: E402
from arredi import Maschere, _scegli, _verso_strada, leggi_piazze  # noqa: E402
from doppioni import raggruppa  # noqa: E402

CENTRO = (395910, 4990205, 2000)
R_DOPPIONI = 1.75       # m: raggio dei doppioni dei lampioni, misurato nel centro (mapillary.md, tabella)
M_MINIMA = 8.0          # m: distanza minima tra lampioni (R3, misurata nel centro)
SNAP_MAX = 4.0          # m: di quanto si può spostare un lampione per metterlo sul marciapiede
MURO_M = 1.5            # m: a meno di così da un muro diventa lanterna a muro
MURO_DENTRO_MAX = 2.5   # m: dentro un palazzo ma a meno di così dal muro: lanterna a muro
MURO_FUORI_LIBERO = 1.5  # m: fuori dal muro, in linea retta, non ci deve essere subito un altro palazzo
BORDO_FINTO = 0.3       # m: un muro che sta sul bordo dell'area è il taglio del quadrato, non un muro vero
MARGINE_VICINI = 40.0   # m: dei quadrati vicini si guardano palazzi e lampioni fino a questa distanza dal bordo
CREDITO = ("Lampioni aggiunti (posizione indicativa, spostati su marciapiede o su muro): Mapillary, CC BY-SA 4.0, "
           "https://www.mapillary.com")
CREDITO_GEN = ("Lampioni generati dove mancano (nessun lampione di OpenStreetMap o Mapillary entro %.1f m, lungo le vie dell'abitato; "
               "posizione e numero generati, non misurati): scripts/lampioni_mapillary.py")
# 24/11/2026: lampioni generati dove mancano (note di progetto 17/11: "generati solo dove mancano, dichiarati").
# PASSO_GEN_M = 75-esimo percentile della distanza dal lampione più vicino, misurata sui lampioni VERI (OpenStreetMap + Mapillary,
# prima dei generati) del centro nelle celle di 100 m con almeno 12 lampioni (738 lampioni; mediana 12,4 m, 75-esimo 15,5 m,
# 90-esimo 20,0 m): dove le vie sono ben coperte due lampioni vicini stanno a meno di così, quindi un posto di via con
# nessun lampione entro 15,5 m è un buco. Si riempie il buco prima nel punto più lontano da ogni lampione: il passo che ne
# viene fuori è circa quello delle vie coperte, e i lati si alternano da soli.
PASSO_GEN_M = 15.5
DIST_VIA_GEN = 2.5      # m: il lampione generato sta entro così dal bordo della carreggiata
COSTRUITO_MIN = 0.05    # quota minima di palazzi entro 60 m (abitato); sotto: bosco, parco, collina senza case: niente
COSTRUITO_RAGGIO = 60.0
VIE_GEN = {"strada", "strada_pietra", "incrocio", "incrocio_pietra"}   # solo vie vere: né ciclabili né parcheggi né binari
LATO_VIA_GEN = {"marciapiede", "marciapiede_pietra", "marciapiede_raso", "spartitraffico", "aiuola", "prato", "giardino",
                "giardino_alberato", "piazza", "pedonale"}
# dove può stare un lampione a palo: le zone a piedi di arredi.A_PIEDI_BORDI più cortili, scalinate, giochi
PERMESSI = {"piazza", "pedonale", "marciapiede", "marciapiede_pietra", "marciapiede_raso", "giardino", "giardino_alberato",
            "sentiero", "aiuola", "spartitraffico", "prato", "scivolo", "salvagente", "cortile", "gradinata", "giochi"}
ID_PERMESSI = {strade.ID[t] for t in PERMESSI}


def caso(i):
    """Come web/main.js: (((i * 2654435761) >>> 0) % 10000) / 10000."""
    return (((int(i) * 2654435761) & 0xFFFFFFFF) % 10000) / 10000.0


def seme_con_angolo(base, voluto):
    """Un seme vicino a `base` il cui angolo (caso * 6.28) è il più vicino a `voluto` (radianti). Senza angolo: base."""
    if voluto is None:
        return base
    migliore, errore = base, 9.0
    for j in range(800):
        e = abs((caso(base + j) * 6.28 - voluto + math.pi) % (2 * math.pi) - math.pi)
        if e < errore:
            migliore, errore = base + j, e
            if e < 0.15:
                break
    return migliore


def nome_cartella(e, n, lato):
    if (e, n, lato) == CENTRO:
        return RADICE / "dati" / "mapillary"
    return RADICE / "dati" / "mapillary" / f"area_{e}_{n}_{lato}"


class Edifici:
    """Palazzi dell'area e dei quadrati vicini (portati nei metri di questo file), con i muri veri (senza il taglio del quadrato)."""

    def __init__(self, polis, lato):
        self.lato = lato
        self.polis = polis
        self.tree = STRtree(polis)
        strisce = box(-5, -5, BORDO_FINTO, lato + 5).union(box(lato - BORDO_FINTO, -5, lato + 5, lato + 5)) \
            .union(box(-5, -5, lato + 5, BORDO_FINTO)).union(box(-5, lato - BORDO_FINTO, lato + 5, lato + 5))
        self.muri = []
        for p in polis:
            b = p.boundary
            x0, y0, x1, y1 = p.bounds
            if x0 < BORDO_FINTO or y0 < BORDO_FINTO or x1 > lato - BORDO_FINTO or y1 > lato - BORDO_FINTO:
                b = b.difference(strisce)
            self.muri.append(b)

    def dentro(self, x, y):
        pt = Point(x, y)
        return any(self.polis[i].contains(pt) for i in self.tree.query(pt))

    def muro_vicino(self, x, y, raggio):
        """-> (dentro, distanza dal muro più vicino, punto sul muro) oppure (dentro, None, None) se nessun muro entro `raggio`."""
        pt = Point(x, y)
        dentro = False
        migliore = (None, None)
        for i in self.tree.query(pt.buffer(raggio + 0.01)):
            if self.polis[i].contains(pt):
                dentro = True
            m = self.muri[i]
            if m.is_empty:
                continue
            d = m.distance(pt)
            if d <= raggio and (migliore[0] is None or d < migliore[0]):
                w = nearest_points(pt, m)[1]
                migliore = (d, w)
        return dentro, migliore[0], migliore[1]

    def normale_fuori(self, w, verso):
        """Direzione (dx, dy) dal muro verso lo spazio aperto; `verso` = punto da cui si guarda, per scegliere tra i due lati."""
        i = None
        pt = Point(w.x, w.y)
        for k in self.tree.query(pt.buffer(0.05)):
            if not self.muri[k].is_empty and self.muri[k].distance(pt) < 0.05:
                i = k
                break
        if i is None:
            return None
        b = self.polis[i].boundary
        s = b.project(pt)
        a, c = b.interpolate(max(0, s - 0.6)), b.interpolate(min(b.length, s + 0.6))
        tx, ty = c.x - a.x, c.y - a.y
        l = math.hypot(tx, ty)
        if l < 0.1:
            return None
        nx, ny = -ty / l, tx / l
        lati = []
        for sg in (1, -1):
            qx, qy = w.x + sg * nx * 0.4, w.y + sg * ny * 0.4
            if not self.dentro(qx, qy):
                lati.append((sg * nx, sg * ny))
        if not lati:
            return None
        if len(lati) == 2:
            lati.sort(key=lambda v: -((verso[0] - w.x) * v[0] + (verso[1] - w.y) * v[1]))
        return lati[0]


def erodi(m):
    """Cella vera solo se lo sono anche le 8 vicine (mezzo metro dal bordo)."""
    o = m.copy()
    p = np.pad(m, 1, constant_values=False)
    for dr in (-1, 0, 1):
        for dc in (-1, 0, 1):
            o &= p[1 + dr:1 + dr + m.shape[0], 1 + dc:1 + dc + m.shape[1]]
    return o


def piu_vicino_mask(mask, lato, x, y, raggio):
    n = mask.shape[0]
    c0, r0 = int(x / strade.CEL), int((lato - y) / strade.CEL)
    k = int(raggio / strade.CEL) + 1
    a, b, e, f = max(0, r0 - k), min(n, r0 + k + 1), max(0, c0 - k), min(n, c0 + k + 1)
    if b <= a or f <= e:
        return None
    sub = mask[a:b, e:f]
    if not sub.any():
        return None
    rr, cc = np.nonzero(sub)
    d = np.hypot((rr + a - r0) * strade.CEL, (cc + e - c0) * strade.CEL)
    i = int(np.argmin(d))
    if d[i] > raggio:
        return None
    return (cc[i] + e + 0.5) * strade.CEL, lato - (rr[i] + a + 0.5) * strade.CEL


def maschera_edifici(polis_propri, lato):
    """Celle della griglia coperte da un palazzo (anelli interni = cortili: liberi)."""
    n = int(lato / strade.CEL)
    img = Image.new("1", (n, n), 0)
    dr = ImageDraw.Draw(img)
    for e in polis_propri:
        for k, r in enumerate(e["r"]):
            p = np.array(r).reshape(-1, 2)
            if len(p) >= 3:
                dr.polygon([(x / strade.CEL, (lato - y) / strade.CEL) for x, y in p], fill=0 if k else 1)
    return np.asarray(img, bool)


def leggi_vicini(me, lato, elenco, solo_osm=False):
    """Palazzi (come poligoni) e lampioni dei quadrati accanto, portati nei metri di `me` = (E, N). -> (poligoni, lampioni [(x, y)])
    Ordine di precedenza: centro, poi i quadrati nell'ordine di elenco.json. Dei quadrati PRIMA di me si prendono tutti i
    lampioni (sono già a posto); di quelli DOPO di me solo i vecchi di OpenStreetMap: così rilanciare un'area non dipende
    da quando è stato rifatto un'altra e il risultato non cambia."""
    voci = [RADICE / "docs" / "data" / "area.json"] + [RADICE / "docs" / "data" / "quadrati" / q["file"] for q in elenco]
    dati = [json.loads(v.read_text(encoding="utf-8")) for v in voci]
    origini = [tuple((d.get("origine") or d["origine_utm32"])[:2]) for d in dati]
    mio = origini.index(tuple(me)) if tuple(me) in origini else len(dati)
    polis, lamp = [], []
    for k, d in enumerate(dati):
        e0, n0 = origini[k]
        if (e0, n0) == tuple(me):
            continue
        dx, dy, L = e0 - me[0], n0 - me[1], d["lato"]
        # il vicino conta solo se il suo quadrato è entro MARGINE_VICINI dal nostro
        if dx > lato + MARGINE_VICINI or dx + L < -MARGINE_VICINI or dy > lato + MARGINE_VICINI or dy + L < -MARGINE_VICINI:
            continue
        for e in d["edifici"]:
            r0 = e["r"][0]
            xs, ys = r0[0::2], r0[1::2]
            if max(xs) + dx < -MARGINE_VICINI or min(xs) + dx > lato + MARGINE_VICINI                     or max(ys) + dy < -MARGINE_VICINI or min(ys) + dy > lato + MARGINE_VICINI:
                continue
            p = poligoni([[v + (dx if i % 2 == 0 else dy) for i, v in enumerate(r)] for r in e["r"]])
            if p is not None and not p.is_empty:
                polis.append(p)
        S = d["strade"]
        n_osm = S.get("lampioni_osm_n", len(S["lampioni"]) // 2)
        prima = k < mio and not solo_osm   # solo_osm (variante senza Mapillary): dei vicini contano solo i vecchi di OpenStreetMap
        for i in range(0, 2 * (len(S["lampioni"]) // 2 if prima else n_osm), 2):
            lamp.append((S["lampioni"][i] + dx, S["lampioni"][i + 1] + dy))
        if prima:
            for i in range(0, len(S.get("lampioni_muro", [])), 3):
                lamp.append((S["lampioni_muro"][i] + dx, S["lampioni_muro"][i + 1] + dy))
    return polis, lamp


def dilata_box(m, r):
    """OR su un quadrato di raggio r celle (separabile)."""
    def lungo(a):
        o = a.copy()
        p = np.pad(a, ((r, r), (0, 0)))
        for k in range(1, r + 1):
            o |= p[r - k:r - k + a.shape[0]] | p[r + k:r + k + a.shape[0]]
        return o
    return lungo(lungo(m).T).T


def genera(griglia, nucleo, celle_ed, esistenti, LATO, tratta_gen):
    """Lampioni generati dove mancano. `esistenti` = [(x, y)] di tutti i lampioni veri (anche dei vicini).
    `tratta_gen(x, y)` -> dict del lampione (palo o muro) oppure None se in quel punto non si può mettere.
    -> (generati, numero di candidati)"""
    ids = lambda nomi: [strade.ID[n] for n in nomi]
    via = np.isin(griglia.c, ids(VIE_GEN))
    vicino = dilata_box(via, int(DIST_VIA_GEN / strade.CEL))
    cand = nucleo & np.isin(griglia.c, ids(LATO_VIA_GEN)) & vicino
    # abitato: quota di celle di palazzo entro COSTRUITO_RAGGIO (immagine integrale)
    n = griglia.n
    I = np.zeros((n + 1, n + 1), np.int64)
    I[1:, 1:] = celle_ed.astype(np.int64).cumsum(0).cumsum(1)
    rr, cc = np.nonzero(cand)
    k = int(COSTRUITO_RAGGIO / strade.CEL)
    r0, r1, c0, c1 = np.clip(rr - k, 0, n), np.clip(rr + k + 1, 0, n), np.clip(cc - k, 0, n), np.clip(cc + k + 1, 0, n)
    area = (r1 - r0) * (c1 - c0)
    quota = (I[r1, c1] - I[r0, c1] - I[r1, c0] + I[r0, c0]) / np.maximum(area, 1)
    ok = (quota >= COSTRUITO_MIN) & (rr % 2 == 0) & (cc % 2 == 0)   # una cella su quattro: basta un punto ogni metro
    rr, cc = rr[ok], cc[ok]
    cx, cy = (cc + 0.5) * strade.CEL, LATO - (rr + 0.5) * strade.CEL
    E = np.array(esistenti, float).reshape(-1, 2)
    dmin = np.full(len(cx), 1e9)
    for i in range(0, len(cx), 2000):
        if len(E):
            dmin[i:i + 2000] = np.hypot(cx[i:i + 2000, None] - E[None, :, 0], cy[i:i + 2000, None] - E[None, :, 1]).min(1)
    gen = []
    while len(cx):
        i = int(np.argmax(dmin))
        if dmin[i] < PASSO_GEN_M:
            break
        r = tratta_gen(float(cx[i]), float(cy[i]))
        if r is None:
            dmin[i] = -1.0
            continue
        gen.append(r)
        dmin = np.minimum(dmin, np.hypot(cx - r["x"], cy - r["y"]))
        dmin[i] = -1.0
    return gen, len(cx)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", required=True)
    ap.add_argument("--area", required=True, help="E,N,LATO: angolo sud-ovest UTM 32N e lato")
    ap.add_argument("--prova", action="store_true")
    ap.add_argument("--foto", default=None)
    ap.add_argument("--nome", default=None)
    ap.add_argument("--senza-mapillary", action="store_true",
                    help="variante per la copia pubblica (13/12/2026): ignora Mapillary (anche nei vicini) e rigenera i generati dai soli lampioni di OpenStreetMap")
    ap.add_argument("--uscita", default=None, help="scrive il risultato qui (e il .gz accanto) invece di riscrivere --file")
    a = ap.parse_args()
    E0, N0, LATO = (int(float(v)) for v in a.area.split(","))
    percorso = (RADICE / a.file) if not Path(a.file).is_absolute() else Path(a.file)
    testo = percorso.read_text(encoding="utf-8")
    d = json.loads(testo)
    origine = d.get("origine") or d["origine_utm32"]
    assert (int(origine[0]), int(origine[1]), int(d["lato"])) == (E0, N0, LATO), "il file non è l'area dichiarata"
    nome = a.nome or ("centro" if (E0, N0, LATO) == CENTRO else f"{E0}_{N0}")
    if a.senza_mapillary:
        nome = "senza_" + nome
    S = d["strade"]
    t0 = time.time()

    # ---- i lampioni vecchi (OpenStreetMap): quelli che c'erano prima del primo ritocco
    # Se il file è già stato ritoccato, i vecchi di partenza stanno in lampioni_osm_orig / lampioni_osm_s (il programma parte
    # sempre da quelli: così è ripetibile). Altrimenti sono i primi lampioni_osm_n del file.
    if "lampioni_osm_orig" in S:
        osm_orig = [(S["lampioni_osm_orig"][2 * k], S["lampioni_osm_orig"][2 * k + 1]) for k in range(len(S["lampioni_osm_orig"]) // 2)]
        semi_orig = list(S["lampioni_osm_s"])
    else:
        n0_ = S.get("lampioni_osm_n", len(S["lampioni"]) // 2)
        osm_orig = [(S["lampioni"][2 * k], S["lampioni"][2 * k + 1]) for k in range(n0_)]
        if "lampioni_s" in S and len(S["lampioni_s"]) >= n0_:
            semi_orig = S["lampioni_s"][:n0_]
        else:
            semi_orig = [k * 2 for k in range(n0_)]      # come li dava web/main.js (congelaSemi) nel centro
            assert (E0, N0, LATO) == CENTRO or n0_ == 0, "semi mancanti in un quadrato nuovo"
    n_orig = len(osm_orig)

    # ---- strati: suolo, palazzi (propri e dei vicini), monumenti del centro
    griglia = strade.Griglia(d["suolo"], LATO)
    ok_suolo = np.isin(griglia.c, list(ID_PERMESSI))
    propri = [p for p in (poligoni(e["r"]) for e in d["edifici"]) if p is not None and not p.is_empty]
    elenco = json.loads((RADICE / "docs" / "data" / "quadrati" / "elenco.json").read_text(encoding="utf-8"))["quadrati"]
    polis_vicini, lamp_vicini = leggi_vicini((E0, N0), LATO, elenco, solo_osm=a.senza_mapillary)
    ed = Edifici(propri + polis_vicini, LATO)
    celle_ed = maschera_edifici(d["edifici"], LATO)
    libere = ok_suolo & ~celle_ed
    nucleo = erodi(libere)
    maschere = None
    if (E0, N0, LATO) == CENTRO:
        maschere = Maschere(d, griglia, leggi_piazze())

    # ---- lampioni di Mapillary: doppioni
    cart = nome_cartella(E0, N0, LATO)
    grezzi = [] if a.senza_mapillary else [o for o in carica(cart) if famiglia(o["object_value"]) == "lampione"]
    gruppi = raggruppa(grezzi, R_DOPPIONI)
    punti = []
    for g in gruppi:
        m = [grezzi[i] for i in g]
        w = np.array([max(1, x["n_foto"] or 1) for x in m], float)
        px, py = float(np.average([x["x"] for x in m], weights=w)), float(np.average([x["y"] for x in m], weights=w))
        if 0 <= px <= LATO and 0 <= py <= LATO:
            punti.append({"x": px, "y": py, "n_foto": max((x["n_foto"] or 0) for x in m),
                          "ultimo_visto": max(x["last_seen_at"] for x in m)[:10] if isinstance(m[0]["last_seen_at"], str)
                          else time.strftime("%Y-%m-%d", time.gmtime(max(x["last_seen_at"] for x in m) / 1000)),
                          "id": str(m[0]["id"])})
    conto = Counter()
    conto["grezzi_dentro"] = sum(0 <= o["x"] <= LATO and 0 <= o["y"] <= LATO for o in grezzi)
    conto["dopo_doppioni"] = len(punti)

    # ---- dove sta davvero ogni lampione
    def muro_valido(w, verso):
        n = ed.normale_fuori(w, verso)
        if n is None:
            return None
        if ed.dentro(w.x + n[0] * MURO_FUORI_LIBERO, w.y + n[1] * MURO_FUORI_LIBERO):
            return None
        return n

    def a_muro(o, w, verso):
        n = muro_valido(w, verso)
        if n is None:
            return None
        for fuori in (0.12, 0.3, 0.6):      # appena fuori dal muro; se per un angolo cade ancora dentro (anche arrotondato) un po' più in là
            x, y = round(w.x + n[0] * fuori, 2), round(w.y + n[1] * fuori, 2)
            if not ed.dentro(x, y):
                return {"tipo": "muro", "x": x, "y": y, "ang": math.atan2(n[1], n[0])}
        return None

    def sposta(x, y):
        for m in (nucleo, libere):
            q = piu_vicino_mask(m, LATO, x, y, SNAP_MAX)
            if q is not None:
                return q
        return None

    def tratta(o):
        x, y = o["x"], o["y"]
        dentro, dm, w = ed.muro_vicino(x, y, max(MURO_M, MURO_DENTRO_MAX))
        if dentro and dm is not None and dm <= MURO_DENTRO_MAX:
            r = a_muro(o, w, (x, y))
            return (r, "muro da dentro il palazzo") if r else (None, "scartato: dentro un palazzo, muro senza spazio fuori")
        if dentro:
            q = sposta(x, y)
            if q is None:
                return None, "scartato: dentro un palazzo, senza marciapiede entro %g m" % SNAP_MAX
            x2, y2, spost = q[0], q[1], True
        elif dm is not None and dm < MURO_M:
            r = a_muro(o, w, (x, y))
            return (r, "muro da meno di %g m dal muro" % MURO_M) if r else (None, "scartato: vicino a un muro, senza spazio fuori")
        else:
            c = int(griglia.a(x, y)[0])
            if c in ID_PERMESSI and not ed.dentro(x, y):
                x2, y2, spost = x, y, False
            else:
                q = sposta(x, y)
                if q is None:
                    return None, "scartato: in carreggiata/acqua/altro, senza marciapiede entro %g m" % SNAP_MAX
                x2, y2, spost = q[0], q[1], True
        # dopo lo spostamento: un muro vicino fa la lanterna
        if spost:
            dentro2, dm2, w2 = ed.muro_vicino(x2, y2, MURO_M)
            if dentro2:
                return None, "scartato: dopo lo spostamento cade in un palazzo (vicino)"
            if dm2 is not None and dm2 < MURO_M:
                r = a_muro(o, w2, (x2, y2))
                return (r, "muro dopo lo spostamento") if r else (None, "scartato: vicino a un muro, senza spazio fuori")
        return {"tipo": "palo", "x": x2, "y": y2, "spostato_m": math.hypot(x2 - x, y2 - y)}, "spostato" if spost else "ok"

    # ---- i vecchi di OpenStreetMap: stessa regola solo per carreggiata e palazzo (gli altri restano com'erano, con il loro seme)
    osm, semi_osm, osm_muri, vecchi = [], [], [], Counter()
    for (x, y), s in zip(osm_orig, semi_orig):
        dentro, dm, w = ed.muro_vicino(x, y, MURO_DENTRO_MAX)
        in_carr = int(griglia.a(x, y)[0]) in strade.CARREGGIATA
        if not dentro and not in_carr:
            osm.append((x, y)); semi_osm.append(s); vecchi["restano_dove_erano"] += 1
            continue
        r = None
        if dentro and dm is not None and dm <= MURO_DENTRO_MAX:
            r = a_muro(None, w, (x, y))
            if r is not None:
                osm_muri.append(r); vecchi["diventano_lanterne_a_muro"] += 1
                continue
        q = sposta(x, y)
        if q is not None and not ed.dentro(q[0], q[1]):
            osm.append((round(q[0], 1), round(q[1], 1))); semi_osm.append(s)
            vecchi["spostati_sul_marciapiede_dalla_carreggiata" if in_carr else "spostati_fuori_da_un_palazzo"] += 1
        else:
            vecchi["scartati_dentro_un_palazzo" if dentro else "scartati_in_carreggiata_lontani_dal_marciapiede"] += 1
    n_osm = len(osm)

    candidati, esiti = [], Counter()
    for o in punti:
        r, motivo = tratta(o)
        esiti[motivo] += 1
        if r is None:
            continue
        if maschere is not None and (maschere.monumento(r["x"], r["y"]) or maschere.forma(r["x"], r["y"])):
            esiti["scartato: sopra un monumento fatto a mano o una fontana"] += 1
            continue
        r.update({"n_foto": o["n_foto"], "ultimo_visto": o["ultimo_visto"], "id": o["id"], "esito": motivo})
        candidati.append(r)
    conto["dopo_regole_di_posto"] = len(candidati)

    # ---- distanza minima (entra prima il più fotografato); fissi = OpenStreetMap + lampioni dei quadrati vicini
    fissi = list(osm) + [(r["x"], r["y"]) for r in osm_muri] + list(lamp_vicini)
    tenuti, troppo_vicini = _scegli(candidati, fissi, M_MINIMA)
    conto["scartati_troppo_vicini_o_gia_presenti"] = len(troppo_vicini)
    tenuti.sort(key=lambda r: (round(r["x"], 1), round(r["y"], 1)))
    pali = [r for r in tenuti if r["tipo"] == "palo"]
    muri = [r for r in tenuti if r["tipo"] == "muro"]
    for r in pali + muri:
        r["fonte"] = 1

    # ---- lampioni generati dove mancano (stessa regola di posto: mai in un palazzo, vicino a un muro = lanterna)
    def tratta_gen(x, y):
        dentro, dm, w = ed.muro_vicino(x, y, MURO_M)
        if dentro:
            return None
        if dm is not None and dm < MURO_M:
            r = a_muro(None, w, (x, y))
        else:
            r = {"tipo": "palo", "x": x, "y": y}
        if r is None or ed.dentro(r["x"], r["y"]):
            return None
        if maschere is not None and (maschere.monumento(r["x"], r["y"]) or maschere.forma(r["x"], r["y"])):
            return None
        r.update({"esito": "generato", "fonte": 2})
        return r
    esistenti = list(osm) + [(r["x"], r["y"]) for r in osm_muri] + [(r["x"], r["y"]) for r in pali + muri] + list(lamp_vicini)
    generati, n_cand_gen = genera(griglia, nucleo, celle_ed, esistenti, LATO, tratta_gen)
    generati.sort(key=lambda r: (round(r["x"], 1), round(r["y"], 1)))
    pali_gen = [r for r in generati if r["tipo"] == "palo"]
    muri_gen = [r for r in generati if r["tipo"] == "muro"]
    pali_m, muri_m = pali, muri             # solo Mapillary (per il riassunto)
    pali, muri = pali_m + pali_gen, muri_m + muri_gen
    for r in osm_muri:
        r["fonte"] = 0

    # ---- scrittura nel file
    lamp, lamp_s, orient = [], [], Counter()
    for (x, y), s in zip(osm, semi_osm):
        lamp += [x, y]
        lamp_s.append(s)
    for r in pali:
        base = semi.seme_intero("lampione", *semi.cella(E0, N0, r["x"], r["y"], 1.0))
        voluto = _verso_strada(griglia, r["x"], r["y"])
        s = seme_con_angolo(base, voluto)
        orient["verso la strada" if voluto is not None else "a caso"] += 1
        lamp += [round(r["x"], 2), round(r["y"], 2)]
        lamp_s.append(s)
    lamp_muro = [round(v, 3 if k == 2 else 2) for r in osm_muri + muri for k, v in enumerate((r["x"], r["y"], r["ang"]))]
    # fonte di ogni lampione, nello stesso ordine: 0 = OpenStreetMap, 1 = Mapillary, 2 = generato dove mancava
    S["lampioni_fonte"] = [0] * n_osm + [r["fonte"] for r in pali]
    S["lampioni_muro_fonte"] = [r["fonte"] for r in osm_muri + muri]
    S["lampioni"], S["lampioni_s"], S["lampioni_osm_n"], S["lampioni_muro"] = lamp, lamp_s, n_osm, lamp_muro
    S["lampioni_osm_orig"] = [v for p_ in osm_orig for v in p_]
    S["lampioni_osm_s"] = list(semi_orig)
    spostati = sum(r["esito"] == "spostato" for r in pali_m)
    riassunto = {"fonte": "Mapillary, CC BY-SA 4.0", "creato": time.strftime("%d/%m/%Y"), "pali_aggiunti": len(pali_m), "pali_generati": len(pali_gen), "lanterne_generate": len(muri_gen), "passo_generati_m": PASSO_GEN_M, "fonti": "0 OpenStreetMap, 1 Mapillary, 2 generato dove mancava (strade.lampioni_fonte, strade.lampioni_muro_fonte)",
                 "pali_ok_dove_erano": len(pali_m) - spostati, "pali_spostati": spostati, "lanterne_a_muro": len(muri_m), "lanterne_da_osm": len(osm_muri), "osm_vecchi": dict(vecchi),
                 "distanza_minima_m": M_MINIMA, "raggio_doppioni_m": R_DOPPIONI,
                 "programma": "scripts/lampioni_mapillary.py"}
    S["lampioni_mapillary"] = riassunto
    if a.senza_mapillary:
        d["crediti"] = [c for c in d["crediti"] if not c.startswith(("Lampioni aggiunti", "Lampioni generati"))] + [CREDITO_GEN.replace("OpenStreetMap o Mapillary", "OpenStreetMap") % PASSO_GEN_M]
        S["lampioni_mapillary"] = {"nota": "variante senza Mapillary: lampioni generati dai soli lampioni di OpenStreetMap", "pali_generati": len(pali_gen), "lanterne_generate": len(muri_gen), "passo_generati_m": PASSO_GEN_M}
    else:
        d["crediti"] = [c for c in d["crediti"] if not c.startswith(("Lampioni aggiunti", "Lampioni generati"))] + [CREDITO, CREDITO_GEN % PASSO_GEN_M]
    nuovo = json.dumps(d, separators=(",", ":"), ensure_ascii=True)

    rap = {"area": [E0, N0, LATO], "creato": riassunto["creato"], "osm_di_partenza": n_orig, "osm_rimasti_a_palo": n_osm, "osm_vecchi": dict(vecchi), "lanterne_da_osm": len(osm_muri), "conteggi": dict(conto),
           "esiti_per_lampione_dopo_doppioni": dict(esiti), "tenuti": {"pali": len(pali_m), "muro": len(muri_m)}, "generati": {"pali": len(pali_gen), "muro": len(muri_gen), "candidati_cella": n_cand_gen, "passo_m": PASSO_GEN_M},
           "tenuti_per_esito": dict(Counter(r["esito"] for r in pali_m + muri_m)), "orientamento_pali": dict(orient),
           "vicini_considerati": {"palazzi": len(polis_vicini), "lampioni": len(lamp_vicini)},
           "in_piazze_con_lavoro_a_mano": (sum(maschere.in_piazza(r["x"], r["y"]) for r in tenuti) if maschere else None),
           "secondi": round(time.time() - t0, 1)}
    (RADICE / "dati" / "mapillary" / f"_lampioni_{nome}.json").write_text(json.dumps(rap, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(rap, ensure_ascii=False, indent=1))

    if not a.prova:
        dove = Path(a.uscita) if a.uscita else percorso
        dove.parent.mkdir(parents=True, exist_ok=True)
        dove.write_text(nuovo, encoding="utf-8")
        dove.with_name(dove.name + ".gz").write_bytes(gzip.compress(nuovo.encode("utf-8"), 9, mtime=0))
        print("scritto", dove, "e il .gz")

    controlla(json.loads(nuovo), n_osm, ed, griglia, LATO)
    if a.foto:
        disegna(a.foto, nome, griglia, d, osm, pali, muri, LATO)


def controlla(d, n_osm, ed, griglia, lato):
    """Controllo automatico: rilegge il file scritto. Vale per TUTTI i lampioni (vecchi e nuovi)."""
    S = d["strade"]
    L = S["lampioni"]
    tutti = [(L[2 * k], L[2 * k + 1]) for k in range(len(L) // 2)]
    in_edificio = sum(ed.dentro(x, y) for x, y in tutti)
    in_carr = sum(int(griglia.a(x, y)[0]) in strade.CARREGGIATA for x, y in tutti)
    muri = S.get("lampioni_muro", [])
    muro_dentro = muro_senza_spazio = 0
    for i in range(0, len(muri), 3):
        x, y, ang = muri[i:i + 3]
        muro_dentro += ed.dentro(x, y)
        muro_senza_spazio += ed.dentro(x + 1.5 * math.cos(ang), y + 1.5 * math.sin(ang))
    sem = S["lampioni_s"]
    print("CONTROLLO su TUTTI i lampioni a palo:", len(tutti), "(vecchi rimasti", n_osm, ") | in un palazzo:", in_edificio,
          "| in carreggiata:", in_carr, "| lanterne a muro", len(muri) // 3, "| lanterna dentro un palazzo:", muro_dentro,
          "| con un palazzo a meno di 1,5 m davanti:", muro_senza_spazio, "| semi", len(sem))
    assert len(sem) == len(L) // 2


def disegna(cartella, nome, griglia, d, osm, pali, muri, lato):
    """Disegno dall'alto con PIL (matplotlib non c'è sul PC): suolo, palazzi, lampioni."""
    from PIL import ImageFont
    Path(cartella).mkdir(parents=True, exist_ok=True)
    verdi = {strade.ID[t] for t in ("prato", "bosco", "orto", "giardino", "giardino_alberato", "campo")}
    img = np.full(griglia.c.shape + (3,), 255, np.uint8)
    img[np.isin(griglia.c, list(verdi))] = (178, 214, 158)
    img[np.isin(griglia.c, list(ID_PERMESSI))] = (219, 204, 158)
    img[np.isin(griglia.c, list(strade.CARREGGIATA))] = (140, 140, 148)
    img[griglia.c == strade.ID["acqua"]] = (140, 184, 230)
    base = Image.fromarray(img)

    def figura(x0, y0, x1, y1, file, px):
        k = px / (x1 - x0)                                   # pixel per metro
        c0, r0 = int(x0 / strade.CEL), int((lato - y1) / strade.CEL)
        c1, r1 = int(x1 / strade.CEL), int((lato - y0) / strade.CEL)
        im = base.crop((c0, r0, c1, r1)).resize((int((x1 - x0) * k), int((y1 - y0) * k)), Image.NEAREST)
        dr = ImageDraw.Draw(im)

        def P(x, y):
            return ((x - x0) * k, (y1 - y) * k)
        for e in d["edifici"]:
            r = e["r"][0]
            xs, ys = r[0::2], r[1::2]
            if max(xs) < x0 or min(xs) > x1 or max(ys) < y0 or min(ys) > y1:
                continue
            dr.polygon([P(a, b) for a, b in zip(xs, ys)], fill=(88, 84, 84), outline=(20, 20, 20))
        raggio = max(2.0, 0.9 * k) if x1 - x0 < 600 else 3.0

        def pallino(x, y, colore, forma="o"):
            cx, cy = P(x, y)
            if forma == "o":
                dr.ellipse((cx - raggio, cy - raggio, cx + raggio, cy + raggio), fill=colore, outline=(255, 255, 255))
            elif forma == "s":
                dr.rectangle((cx - raggio, cy - raggio, cx + raggio, cy + raggio), fill=colore, outline=(255, 255, 255))
            else:
                dr.polygon([(cx, cy - raggio * 1.3), (cx - raggio * 1.2, cy + raggio), (cx + raggio * 1.2, cy + raggio)],
                           fill=colore, outline=(255, 255, 255))
        for x, y in osm:
            pallino(x, y, (0, 0, 0), "s")
        for p_ in pali:
            pallino(p_["x"], p_["y"], (0, 160, 70) if p_["esito"] == "generato" else (31, 95, 209) if p_["esito"] == "ok" else (255, 140, 0))
        for m in muri:
            pallino(m["x"], m["y"], (0, 110, 50) if m.get("fonte") == 2 else (209, 31, 31), "t")
        # legenda
        font = ImageFont.load_default()
        voci = [((0, 0, 0), "s", "OpenStreetMap (vecchi)"), ((31, 95, 209), "o", "Mapillary, dove erano"),
                ((255, 140, 0), "o", "Mapillary, spostati"), ((209, 31, 31), "t", "lanterne a muro"),
                ((0, 160, 70), "o", "generati dove mancano")]
        dr.rectangle((4, 4, 190, 8 + 16 * len(voci)), fill=(255, 255, 255))
        for n_, (col, f_, txt) in enumerate(voci):
            cx, cy = 14, 14 + 16 * n_
            if f_ == "o":
                dr.ellipse((cx - 4, cy - 4, cx + 4, cy + 4), fill=col)
            elif f_ == "s":
                dr.rectangle((cx - 4, cy - 4, cx + 4, cy + 4), fill=col)
            else:
                dr.polygon([(cx, cy - 5), (cx - 5, cy + 4), (cx + 5, cy + 4)], fill=col)
            dr.text((26, cy - 5), txt, fill=(0, 0, 0), font=font)
        im.save(Path(cartella) / file)

    figura(0, 0, lato, lato, f"lampioni_{nome}_tutto.png", min(2400, int(lato * 1.2)))
    c = Counter((int(p["x"] // 250), int(p["y"] // 250)) for p in pali + muri)
    if c:
        (i, j), _ = c.most_common(1)[0]
        figura(i * 250, j * 250, i * 250 + 250, j * 250 + 250, f"lampioni_{nome}_zona_densa.png", 1500)
        cm = Counter((int(p["x"] // 250), int(p["y"] // 250)) for p in muri)
        if cm:
            (i2, j2), _ = cm.most_common(1)[0]
            if (i2, j2) != (i, j):
                figura(i2 * 250, j2 * 250, i2 * 250 + 250, j2 * 250 + 250, f"lampioni_{nome}_zona_muri.png", 1500)


if __name__ == "__main__":
    main()
