"""Prepara i dati dell'area di prova e scrive web/data/area.json (seconda prova, 06/11/2026).

Fonti (tutte gratuite):
- edifici, strade, marciapiedi, verde, acqua, ponti, campi sportivi: carta tecnica del
  Comune di Torino (shapefile, scala 1:1000, CC BY 4.0), in dati/grezzi/carta_tecnica/shp/
- tetti: CALCOLATI dalla pianta (scripts/tetti.py), non misurati
- colore dei tetti: foto aerea del Comune 2023 (WMS, CC BY 4.0)
- alberi: censimento "Alberate" del Comune (CC BY 4.0) + alberi generati nei boschi e
  nei giardini alberati senza alberi censiti (dichiarati come generati) + dal 16/11/2026 alberi dei
  giardini e dei cortili trovati nella foto aerea del Comune di giugno 2018 (alberi_da_foto)
- terreno: DTM 5 m LiDAR ICE 2009-2011 della Regione Piemonte (WCS, CC BY 4.0)

Uso: python -I scripts/prepara_dati.py   (dalla cartella del progetto)
     python -I scripts/prepara_dati.py --solo-alberi-foto   rifà solo gli alberi da foto nell'area.json che c'è
     python -I scripts/prepara_dati.py --solo-binari   rifà solo i binari e ciò che ne dipende (traversine, fermate, rete)
     python -I scripts/prepara_dati.py --solo-fermate-alberi-viali   rifà solo fermate (con nomi e linee) e alberi
         lungo le strade nell'area.json che c'è, senza toccare edifici e altri alberi (17/11/2026)
     python -I -X utf8 scripts/prepara_dati.py --solo-arredi   aggiunge (o rifà) solo la chiave strade.arredi (arredi di
         strada di OpenStreetMap non ancora disegnati) e il file a parte web/data/arredi_mapillary.json (arredi di Mapillary,
         pronti ma spenti); 21/11/2026, regole in scripts/mapillary/arredi.py; copia prima area.json in archivio/ e si ferma
         se cambia qualcos'altro. --togli-arredi toglie di nuovo la chiave.
     python -I -X utf8 scripts/prepara_dati.py --solo-alberi-piccoli   aggiunge (o rifà) solo i 5 alberi piccoli lungo le
         strade guardati sulla foto il 21/11/2026 (quinto numero = 4); --togli-alberi-piccoli li toglie.
I file scaricati restano in dati/grezzi/: se ci sono già non si riscaricano.
La prima prova (BDTRE + OpenStreetMap) è in archivio/2026-11-05_prova-1/.
"""
import csv
import gzip
import io
import json
import os
import sys
import time
import zipfile

import numpy as np
import requests
from PIL import Image, ImageDraw

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
import gb  # noqa: E402
import gtt  # noqa: E402
import mondo  # noqa: E402
import semi  # noqa: E402
import strade  # noqa: E402
import tetti  # noqa: E402
from shp import leggi_dbf, leggi_shp  # noqa: E402

PROGETTO = os.path.dirname(QUI)
GREZZI = os.path.join(PROGETTO, "dati", "grezzi")
CTC = os.path.join(GREZZI, "carta_tecnica", "shp")
USCITA = os.path.join(PROGETTO, "docs", "data", "area.json")


def _opzione(nome, default=None):
    """Valore di un'opzione della riga di comando del tipo --nome=valore."""
    for a in sys.argv[1:]:
        if a.startswith(nome + "="):
            return a.split("=", 1)[1]
    return default


# Area di prova: quadrato di 2 km (UTM 32N). Centro tra Piazza Castello e Via Po:
# dentro ci sono Palazzo Reale e Duomo a nord, Porta Nuova a sud-ovest, Gran Madre
# e Monte dei Cappuccini a est.
CE, CN, MEZZO = 396910, 4991205, 1000
# 23/11/2026: --area=E0,N0,LATO sceglie un altro quadrato (angolo sud-ovest in UTM 32N e lato in metri), per allargare la mappa a
# quadrati. Senza l'opzione tutto resta com'era: il centro. Un quadrato nuovo scrive web/data/quadrati/q_<E0>_<N0>.json (o il file di
# --uscita=...), con le coordinate in metri dall'angolo sud-ovest del quadrato stesso e "origine_utm32" che lo dice in UTM.
_AREA_NUOVA = _opzione("--area")
if _AREA_NUOVA:
    _e0, _n0, _lato = (int(v) for v in _AREA_NUOVA.split(","))
    assert _lato % 2 == 0 and _lato % 5 == 0, "il lato deve essere pari e multiplo di 5 (la griglia del terreno e' da 5 m)"
    MEZZO, CE, CN = _lato // 2, _e0 + _lato // 2, _n0 + _lato // 2
    USCITA = os.path.join(PROGETTO, "docs", "data", "quadrati", f"q_{_e0}_{_n0}.json")
if _opzione("--uscita"):
    USCITA = os.path.abspath(_opzione("--uscita"))
E0, N0, E1, N1 = CE - MEZZO, CN - MEZZO, CE + MEZZO, CN + MEZZO
NOME_AREA = f"{CE}_{CN}_{2 * MEZZO}"
# Semi stabili (22/11/2026, scripts/semi.py): per ogni area che NON è il centro di prima, colori e numeri casuali si calcolano da
# chiavi fisse (id della carta, posizione assoluta) e si scrivono nei dati (campi "s", lampioni_s...). Il centro di prima non si ricalcola.
NUOVI = not semi.e_il_centro(E0, N0, 2 * MEZZO)
# Giunture tra quadrati (23/11/2026, solo per un quadrato nuovo). Il centro tiene tutto quello che lo tocca (anche in un solo punto):
# gli edifici tagliati sul suo bordo, gli oggetti interi (tettoie, portici...), e il suolo fino a 200 m oltre il bordo. Per un quadrato
# nuovo: edifici e oggetti interi vanno dove cade il loro baricentro, e niente di quello che tocca un quadrato già fatto (c'è già lì);
# suolo, ponti, strade e binari si tagliano esattamente sul bordo; alberi e oggetti puntuali stanno dentro.
GIA_FATTI = [(395910, 4990205, 2000)] if NUOVI else []   # quadrati già pubblicati: (angolo sud-ovest E, N, lato)
RESTI = "--resti-del-centro" in sys.argv   # prende anche la parte nuova degli edifici del centro che passano il confine (default no)


def punto_locale(E, N, margine=0.0):
    """Una voce delle liste a mano (scritta in UTM assoluto, scripts/mondo.py) in metri locali di questa area; None se cade fuori."""
    return mondo.locale(E0, N0, 2 * MEZZO, E, N, margine)


def _rettangoli_gia():
    """I quadrati già fatti, in metri locali di quest'area: (x0, y0, x1, y1)."""
    return [(e - E0, n - N0, e - E0 + l, n - N0 + l) for e, n, l in GIA_FATTI]


def tocca_gia(anello):
    """Un punto qualunque dell'anello (metri locali) sta in un quadrato già fatto? Lo stesso controllo "almeno un punto" che il
    centro usa per tenere un oggetto (dentro_area(...).any())."""
    a = np.asarray(anello, float).reshape(-1, 2)
    for x0, y0, x1, y1 in _rettangoli_gia():
        if ((a[:, 0] >= x0) & (a[:, 0] <= x1) & (a[:, 1] >= y0) & (a[:, 1] <= y1)).any():
            return True
    return False


def baricentro(anello):
    """Baricentro (dell'area) di un anello, metri locali."""
    a = np.asarray(anello, float).reshape(-1, 2)
    x, y = a[:, 0], a[:, 1]
    x1, y1 = np.roll(x, -1), np.roll(y, -1)
    c = x * y1 - x1 * y
    A = c.sum() / 2
    if abs(A) < 1e-9:
        return a.mean(axis=0)
    return np.array([((x + x1) * c).sum() / (6 * A), ((y + y1) * c).sum() / (6 * A)])


def tiene_intero(anello):
    """L'oggetto (anello in metri locali) sta in questo quadrato come pezzo intero? Centro: almeno un punto dentro, come sempre.
    Quadrato nuovo: baricentro dentro, e non tocca un quadrato già fatto (lì c'è già)."""
    if not NUOVI:
        return bool(dentro_area(np.asarray(anello, float).reshape(-1, 2)).any())
    return bool(dentro_area(baricentro(anello)[None, :])[0]) and not tocca_gia(anello)


def _file_vicino(e, n, l):
    """File dei dati di un quadrato già fatto: il centro è web/data/area.json, gli altri web/data/quadrati/q_<E>_<N>.json."""
    if semi.e_il_centro(e, n, l):
        return os.path.join(PROGETTO, "docs", "data", "area.json")
    return os.path.join(PROGETTO, "docs", "data", "quadrati", f"q_{e}_{n}.json")


def allinea_con_vicini(elenco):
    """24/11/2026: un edificio che passa il confine con un quadrato già fatto è fatto di due metà (una per quadrato). Perché si
    leggano come uno solo, la metà di qui prende dalla metà del vicino: il seme `s` (da cui dipendono il colore del muro, quello del
    tetto e le finestre), la base `b`, la gronda `g` (se no i due muri hanno altezze diverse), il colore della foto `c` e il tipo di
    tetto (falde o piano: dipende dall'area, che nelle due metà è diversa). Si riconosce la metà del vicino dai punti del taglio:
    stesso lato del confine e stessi estremi lungo il confine (entro 0,35 m). Non cambia il quadrato vicino. Ritorna i conti."""
    conti = {"allineati": 0, "senza_meta_vicina": 0, "resti": 0}
    if not NUOVI or not GIA_FATTI:
        return conti
    TOL = 0.2   # distanza dalla linea del confine per dire che un punto è sul taglio
    ESTR = 0.35  # differenza massima degli estremi lungo il confine
    for (ve, vn, vl) in GIA_FATTI:
        percorso = _file_vicino(ve, vn, vl)
        if not os.path.exists(percorso):
            print(f"  allinea_con_vicini: manca il file del vicino {percorso}: salto")
            continue
        with open(percorso, encoding="utf-8") as f:
            d = json.load(f)
        o_e, o_n = d["origine_utm32"]
        # rette del confine del vicino, in UTM assoluto: (asse, valore, da, a) con asse 0 = E costante, 1 = N costante
        rette = [(0, ve, vn, vn + vl), (0, ve + vl, vn, vn + vl), (1, vn, ve, ve + vl), (1, vn + vl, ve, ve + vl)]
        # per ogni edificio del vicino, i punti assoluti dei suoi anelli
        sul = {k: [] for k in range(4)}  # k -> [(indice edificio, T min, T max)]
        for i, b in enumerate(d["edifici"]):
            pts = np.vstack([np.asarray(a, float).reshape(-1, 2) for a in b["r"]]) + np.array([o_e, o_n])
            for k, (ax, val, da, a_) in enumerate(rette):
                m = (np.abs(pts[:, ax] - val) < TOL) & (pts[:, 1 - ax] >= da - TOL) & (pts[:, 1 - ax] <= a_ + TOL)
                if m.sum() >= 2:
                    tt = pts[m, 1 - ax]
                    sul[k].append((i, float(tt.min()), float(tt.max())))
        for e in elenco:
            if e.get("allineato"):
                continue
            pts = np.vstack(e["anelli"]) + np.array([E0, N0])
            for k, (ax, val, da, a_) in enumerate(rette):
                m = (np.abs(pts[:, ax] - val) < TOL) & (pts[:, 1 - ax] >= da - TOL) & (pts[:, 1 - ax] <= a_ + TOL)
                if m.sum() < 2:
                    continue
                tt = pts[m, 1 - ax]
                lo, hi = float(tt.min()), float(tt.max())
                if hi - lo < 0.3:
                    continue
                migliore, dist = None, 1e9
                for i, tl, th in sul[k]:
                    dd = abs(tl - lo) + abs(th - hi)
                    if abs(tl - lo) <= ESTR and abs(th - hi) <= ESTR and dd < dist:
                        migliore, dist = i, dd
                if migliore is None:
                    conti["senza_meta_vicina"] += 1
                    continue
                b = d["edifici"][migliore]
                e["s_forzato"] = b["s"] if "s" in b else migliore  # il centro di prima non ha "s": vale l'indice (congelaSemi)
                e["base"], e["gronda"] = b["b"], b["g"]
                if "c" in b:
                    e["rgb"] = b["c"]
                e["tipo"] = "falde" if b.get("f") else "piano"
                e["allineato"] = True
                conti["allineati"] += 1
                break
    print(f"  edifici a cavallo del confine allineati alla metà del vicino: {conti['allineati']} "
          f"(senza metà trovata: {conti['senza_meta_vicina']})")
    return conti

WCS = "https://geomap.reteunitaria.piemonte.it/ws/taims/rp-01/taimsdtmwcs/wcs_ice_2009_2011_dtm"
WMS_ORTO = "https://geomap.reteunitaria.piemonte.it/mapproxy/service"
ALBERATE = "http://geoportale.comune.torino.it/geodati/zip/alberate_csv.zip"
INTESTAZIONI = {"User-Agent": "Mappa-Torino-Pixel/0.1 (progetto personale di prova)"}


def scarica(url, file, params=None, timeout=180):
    """Scarica una volta sola; poi rilegge il file salvato."""
    percorso = os.path.join(GREZZI, file)
    if os.path.exists(percorso) and os.path.getsize(percorso) > 0:
        return open(percorso, "rb").read()
    os.makedirs(os.path.dirname(percorso), exist_ok=True)
    for tentativo in range(3):
        try:
            r = requests.get(url, params=params, timeout=timeout, headers=INTESTAZIONI)
            if r.status_code == 200 and len(r.content) > 500:
                open(percorso, "wb").write(r.content)
                return r.content
            print(f"  {file}: risposta {r.status_code}, riprovo")
        except requests.RequestException as e:
            print(f"  {file}: errore {e}, riprovo")
        time.sleep(5 * (tentativo + 1))
    raise RuntimeError(f"download fallito: {file}")


# ------------------------------------------------------------ coordinate
# Da Gauss-Boaga (dati del Comune) a metri locali: trasformazione affine stimata
# sull'area (errore sotto il millimetro, stampato da allinea.py) + correzione misurata.
_gx, _gy = np.meshgrid(np.linspace(E0 + 1e6 - 400, E1 + 1e6 + 400, 5),
                       np.linspace(N0 - 400, N1 + 400, 5))
_CE, _CN = gb.gb2utm_affine(_gx.ravel(), _gy.ravel())
_inv = np.linalg.inv(np.array([[_CE[0], _CE[1]], [_CN[0], _CN[1]]]))


def gb_locale(p):
    """Array Nx2 Gauss-Boaga -> Nx2 metri locali (origine nell'angolo sud-ovest)."""
    e = _CE[0] * p[:, 0] + _CE[1] * p[:, 1] + _CE[2] + gb.CORREZIONE[0] - E0
    n = _CN[0] * p[:, 0] + _CN[1] * p[:, 1] + _CN[2] + gb.CORREZIONE[1] - N0
    return np.column_stack([e, n])


def locale_gb(p):
    """Inversa di gb_locale."""
    e = p[:, 0] + E0 - gb.CORREZIONE[0] - _CE[2]
    n = p[:, 1] + N0 - gb.CORREZIONE[1] - _CN[2]
    return (np.column_stack([e, n]) @ _inv.T)


def riquadro_gb(margine=0):
    c = locale_gb(np.array([[-margine, -margine], [2 * MEZZO + margine, 2 * MEZZO + margine],
                            [-margine, 2 * MEZZO + margine], [2 * MEZZO + margine, -margine]]))
    return (c[:, 0].min(), c[:, 1].min(), c[:, 0].max(), c[:, 1].max())


def dentro_area(p, margine=0):
    return (p[:, 0] >= -margine) & (p[:, 0] <= 2 * MEZZO + margine) & \
           (p[:, 1] >= -margine) & (p[:, 1] <= 2 * MEZZO + margine)


def _finestra_edifici():
    """(x0, y0, x1, y1): i limiti oltre cui si tagliano gli edifici. Il centro: il quadrato, da ogni lato (come sempre).
    Un quadrato nuovo: solo i lati contro un quadrato già fatto (lì l'edificio ha già la sua parte); sugli altri lati un edificio
    di questo quadrato resta intero, e sporge: il vicino che verrà non lo ripete (baricentro), e il suo suolo gli sta sotto."""
    L, GRANDE = 2 * MEZZO, 5000.0
    if not NUOVI:
        return (0.0, 0.0, float(L), float(L))
    x0, y0, x1, y1 = -GRANDE, -GRANDE, L + GRANDE, L + GRANDE
    for gx0, gy0, gx1, gy1 in _rettangoli_gia():
        sovr_y, sovr_x = min(gy1, L) > max(gy0, 0), min(gx1, L) > max(gx0, 0)
        if abs(gx1) < 1e-6 and sovr_y:
            x0 = 0.0
        if abs(gx0 - L) < 1e-6 and sovr_y:
            x1 = float(L)
        if abs(gy1) < 1e-6 and sovr_x:
            y0 = 0.0
        if abs(gy0 - L) < 1e-6 and sovr_x:
            y1 = float(L)
    return (x0, y0, x1, y1)


FINESTRA = _finestra_edifici()


def ritaglia_quadrato(a, fin=None):
    """Taglia un anello (n x 2, metri locali) sul quadrato della mappa, un lato alla volta (Sutherland-Hodgman).
    fin = (x0, y0, x1, y1) se i limiti sono altri (default il quadrato intero)."""
    L = 2 * MEZZO
    fx0, fy0, fx1, fy1 = fin if fin else (0.0, 0.0, float(L), float(L))
    p = [tuple(v) for v in a]
    for asse, limite, dentro in ((0, fx0, lambda v: v[0] >= fx0), (0, fx1, lambda v: v[0] <= fx1),
                                 (1, fy0, lambda v: v[1] >= fy0), (1, fy1, lambda v: v[1] <= fy1)):
        if not p:
            break
        out = []
        for i in range(len(p)):
            cur, prev = p[i], p[i - 1]
            if dentro(cur) != dentro(prev):
                t = (limite - prev[asse]) / (cur[asse] - prev[asse])
                out.append((prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])))
            if dentro(cur):
                out.append(cur)
        p = out
    return np.array(p, dtype=float).reshape(-1, 2)


def sul_bordo(A, B, tol=1e-4, fin=None):
    """Il lato A-B corre sul bordo del quadrato? Succede solo ai lati nati dal taglio (ritaglia_quadrato)."""
    L = 2 * MEZZO
    fx0, fy0, fx1, fy1 = fin if fin else (0.0, 0.0, float(L), float(L))
    return any(abs(A[ax] - v) < tol and abs(B[ax] - v) < tol for ax, v in ((0, fx0), (0, fx1), (1, fy0), (1, fy1)))


def taglia_sul_bordo(anelli):
    """Taglia sul quadrato gli anelli di un edificio (già orientati e semplificati) e segna i lati del taglio.

    14/11/2026: prima si semplificava DOPO il taglio, e la semplificazione poteva spostare il lato sul bordo; e il
    lato del taglio contava come un muro vero: da lì saliva una falda, con la gronda che sporgeva oltre la fine del
    terreno. Ora il taglio viene dopo, e i suoi lati si segnano: muro disegnato (si vede la sezione), niente falda,
    niente gronda. Ritorna (anelli, tagli) con tagli = per ogni anello una lista 0/1 per lato; ([], []) se non resta niente.
    23/11/2026: in un quadrato nuovo si taglia solo dove c'è già un quadrato vicino (FINESTRA)."""
    fx0, fy0, fx1, fy1 = FINESTRA
    if all(((a[:, 0] >= fx0) & (a[:, 0] <= fx1) & (a[:, 1] >= fy0) & (a[:, 1] <= fy1)).all() for a in anelli):
        return anelli, [[0] * len(a) for a in anelli]
    out = []
    for k, a in enumerate(anelli):
        c = ritaglia_quadrato(a, FINESTRA)
        if len(c) >= 3:
            # punti ripetuti (un vertice proprio sul bordo) danno lati di lunghezza zero
            senza = c[np.hypot(*(c - np.roll(c, 1, axis=0)).T) > 1e-6]
            c = senza if len(senza) >= 3 else c
        # si scarta solo ciò che il taglio riduce a meno di 3 punti, come prima: anche le schegge di pochi cm2 restano,
        # perché togliere un edificio cambia il numero di tutti quelli dopo, e dal numero dipende il colore dei muri
        # (web/main.js, coloreMuro): visto il 14/11 nella prima prova, molti palazzi avevano cambiato colore
        if len(c) < 3:
            if k == 0:
                return [], []
            continue
        out.append(c)
    tagli = [[1 if sul_bordo(a[i], a[(i + 1) % len(a)], fin=FINESTRA) else 0 for i in range(len(a))] for a in out]
    return out, tagli


# ------------------------------------------------------------ terreno
class Terreno:
    def __init__(self):
        lato = int((E1 - E0) / 5)
        dati = scarica(WCS, f"dtm5_{NOME_AREA}.tif", params={
            "service": "WCS", "version": "1.0.0", "request": "GetCoverage",
            "coverage": "DTM", "crs": "EPSG:32632", "bbox": f"{E0},{N0},{E1},{N1}",
            "width": lato, "height": lato, "format": "image/tiff"})
        img = Image.open(io.BytesIO(dati))
        img.load()
        self.w, self.h = img.size
        z = np.array(img, dtype=np.float32)
        valido = z > -1000
        z[~valido] = np.median(z[valido])
        self.z = z  # riga 0 = nord
        self.cella = (E1 - E0) / self.w
        print(f"terreno: griglia {self.w}x{self.h}, quota da {z.min():.1f} a {z.max():.1f} m")

    def quota(self, x, y):
        """Quota (bilineare) in metri locali; x, y array."""
        gx = np.clip(np.asarray(x) / self.cella - 0.5, 0, self.w - 1.001)
        gy = np.clip((2 * MEZZO - np.asarray(y)) / self.cella - 0.5, 0, self.h - 1.001)
        i0, j0 = np.floor(gx).astype(int), np.floor(gy).astype(int)
        fx, fy = gx - i0, gy - j0
        z = self.z
        return (z[j0, i0] * (1 - fx) * (1 - fy) + z[j0, i0 + 1] * fx * (1 - fy)
                + z[j0 + 1, i0] * (1 - fx) * fy + z[j0 + 1, i0 + 1] * fx * fy)

    def json(self):
        return {"w": self.w, "h": self.h, "cella": self.cella,
                "z": [round(float(v), 1) for v in self.z.ravel()]}


# ------------------------------------------------------------ foto aerea
class FotoAerea:
    """Foto aerea 2023 del Comune, scaricata a pezzi in Gauss-Boaga (0,5 m per pixel).
    16/11/2026: lo stesso per altre foto dall'alto (strato, servizio e nome dei file diversi), per gli alberi da foto."""
    PASSO = 500.0   # metri per pezzo
    RIS = 0.5       # metri per pixel

    def __init__(self, strato="coto_ortofoto_2023", servizio=WMS_ORTO, prefisso="ortofoto/orto2023_gb"):
        x0, y0, x1, y1 = riquadro_gb(margine=60)
        self.x0 = np.floor(x0 / self.PASSO) * self.PASSO
        self.y0 = np.floor(y0 / self.PASSO) * self.PASSO
        nx = int(np.ceil((x1 - self.x0) / self.PASSO))
        ny = int(np.ceil((y1 - self.y0) / self.PASSO))
        px = int(self.PASSO / self.RIS)
        self.img = np.zeros((ny * px, nx * px, 3), np.uint8)  # riga 0 = nord
        for i in range(nx):
            for j in range(ny):
                bx, by = self.x0 + i * self.PASSO, self.y0 + j * self.PASSO
                dati = scarica(servizio, f"{prefisso}_{int(bx)}_{int(by)}.jpg", params={
                    "service": "WMS", "version": "1.1.1", "request": "GetMap",
                    "layers": strato, "styles": "", "srs": "EPSG:3003",
                    "bbox": f"{bx},{by},{bx + self.PASSO},{by + self.PASSO}",
                    "width": px, "height": px, "format": "image/jpeg"})
                pezzo = np.asarray(Image.open(io.BytesIO(dati)).convert("RGB"))
                r = (ny - 1 - j) * px
                self.img[r:r + px, i * px:(i + 1) * px] = pezzo
        self.alto = ny * px
        print(f"foto aerea {strato}: {nx}x{ny} pezzi, {self.img.shape[1]}x{self.img.shape[0]} pixel")

    def campiona(self, punti_gb):
        c = ((punti_gb[:, 0] - self.x0) / self.RIS).astype(int)
        r = (self.alto - (punti_gb[:, 1] - self.y0) / self.RIS).astype(int)
        ok = (c >= 0) & (c < self.img.shape[1]) & (r >= 0) & (r < self.img.shape[0])
        return self.img[r[ok], c[ok]]


def colore_tetto(foto, anelli_gb):
    """Colore tipico del tetto: mediana del quarto più chiaro (le parti al sole)."""
    tutti = np.vstack(anelli_gb)
    x0, y0 = tutti.min(axis=0)
    x1, y1 = tutti.max(axis=0)
    passo = 0.5
    xs = np.arange(x0 + passo / 2, x1, passo)
    ys = np.arange(y0 + passo / 2, y1, passo)
    if len(xs) == 0 or len(ys) == 0:
        return None
    nx, ny = len(xs), len(ys)
    img = Image.new("L", (nx, ny), 0)
    d = ImageDraw.Draw(img)
    for k, a in enumerate(anelli_gb):
        d.polygon([((x - x0) / passo - 0.5, (y - y0) / passo - 0.5) for x, y in a], fill=1 if k == 0 else 0)
    m = np.asarray(img, bool)
    # si scarta un bordo di 1 m (muri e grondaie si confondono con la strada)
    if m.sum() > 40:
        er = m.copy()
        for _ in range(2):
            er = er & np.roll(er, 1, 0) & np.roll(er, -1, 0) & np.roll(er, 1, 1) & np.roll(er, -1, 1)
        if er.sum() > 10:
            m = er
    jj, ii = np.nonzero(m)
    if len(ii) < 4:
        return None
    pts = np.column_stack([xs[ii], ys[jj]])
    c = foto.campiona(pts).astype(float)
    if len(c) < 4:
        return None
    lum = c @ np.array([0.299, 0.587, 0.114])
    chiari = c[lum >= np.percentile(lum, 75)]
    return [int(v) for v in np.median(chiari, axis=0)]


def tipo_tetto(rgb, area, descr, epoca):
    """Falde o piano? Dedotto dal colore della foto aerea e dall'epoca (non misurato).

    Coppi rossicci = falde. Grigio chiaro o bianco poco colorato = tetto piano (guaine,
    ghiaia). Verde = tetto giardino. Il resto (scuro, marrone, in ombra) resta a falde,
    tranne gli edifici grandi e recenti.
    """
    if area < 25 or descr in ("capannone", "colonna, pilastro", "balcone", "ascensore esterno", "vano tecnico"):
        return "piano"
    if rgb is None:
        return "falde"
    r, g, b = rgb
    mx, mn = max(rgb), min(rgb)
    sat = (mx - mn) / max(mx, 1)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    if r - b > 15 and r >= g:
        return "falde"
    if descr in ("chiesa", "campanile", "castello"):
        return "falde"
    if g > r + 6 and g > b + 6:
        return "piano"
    if lum > 140 and sat < 0.16:
        return "piano"
    anno = int(epoca[:4]) if epoca and epoca[0].isdigit() else 0
    if anno >= 1960 and area > 400:
        return "piano"
    return "falde"


# ------------------------------------------------------------ edifici
def piani(v):
    try:
        return int(sum(int(x) for x in v.replace(" ", "").split("+") if x.isdigit()))
    except ValueError:
        return 0


# Strato "edifici_minori_o_pertinenza": garage, bassi fabbricati, baracche, serre, cappelle...
# Fuori: chioschi e dehor (li disegna piazze.py), portici e gallerie non sovracostruiti (li disegna
# portici.js: come scatole piene da 11-13 m sarebbero sbagliati), resti archeologici (muretti, non edifici).
MINORI_ESCLUSI = {"chiosco", "dehor stabile", "portico non sovracostruito", "galleria non sovracostruita",
                  "manufatto di insediamento archeologico"}
MINORI_ALTEZZA_STIMATA = 3.0  # m: stima dichiarata quando la carta non dà l'altezza (non gli 8 m di riserva)
MINORI_AREA_MIN = 6.0         # m2: sotto questa soglia la forma è rumore
MINORI_SOVRAPPOSTO_MAX = 0.30  # frazione di area già coperta da un edificio principale


def edifici_minori(principali):
    """Edifici minori della carta, come forme piane a tetto piano, con marchio 'minore'."""
    riq = riquadro_gb(margine=40)
    forme = leggi_shp(os.path.join(CTC, "edifici_minori_o_pertinenza.shp"), riq)
    db = leggi_dbf(os.path.join(CTC, "edifici_minori_o_pertinenza.dbf"),
                   ["DESCRIZ", "QT_GRONDA", "QT_SUOLO", "ALT_EDIFIC", "NUM_PIANI", "CAT_USO",
                    "EPOCA_COST", "VAL_STORIC", "NOME"])
    # Maschera (celle da 0,5 m) di dove c'è già un edificio principale, per scartare i doppioni
    CEL = 0.5
    lato = int(2 * MEZZO / CEL) + 160
    off = 40.0
    img = Image.new("L", (lato, lato), 0)
    d = ImageDraw.Draw(img)
    for e in principali:
        for j, a in enumerate(e["anelli"]):
            d.polygon([((x + off) / CEL, (2 * MEZZO + off - y) / CEL) for x, y in a], fill=1 if j == 0 else 0)
    coperto = np.asarray(img)

    out = []
    resti_minori = [0]
    scartati = {"tipo": 0, "piccolo": 0, "doppione": 0}
    stime = 0
    for idx, parti in forme:
        r = db[idx]
        if r["DESCRIZ"] in MINORI_ESCLUSI:
            scartati["tipo"] += 1
            continue
        loc = [gb_locale(p) for p in parti]
        if not dentro_area(loc[0].mean(axis=0)[None, :])[0]:  # baricentro (media dei vertici): vale anche per un quadrato nuovo
            # 24/11/2026: un minore col baricentro nel centro ma una parte qui (come i principali, --resti-del-centro): il centro ha
            # solo la parte tagliata. Con l'opzione si prende solo la parte nuova.
            if NUOVI and RESTI and dentro_area(loc[0]).any() and tocca_gia(loc[0]):
                resti_minori[0] += 1
                e_resto = True
            else:
                continue
        else:
            e_resto = False
        anelli = tetti.orienta(loc)
        anelli = [tetti.semplifica(a) for a in anelli]
        anelli = [a for a in anelli if len(a) >= 3]
        if not anelli:
            continue
        x, y = anelli[0][:, 0], anelli[0][:, 1]
        area = 0.5 * abs(np.dot(x, np.roll(y, -1)) - np.dot(np.roll(x, -1), y))
        if area < MINORI_AREA_MIN:
            scartati["piccolo"] += 1
            continue
        # doppione: più del 30% della forma cade già su un principale (si guarda solo il suo riquadro)
        P0 = anelli[0]
        c0, r0 = int((P0[:, 0].min() + off) / CEL) - 1, int((2 * MEZZO + off - P0[:, 1].max()) / CEL) - 1
        c1, r1 = int((P0[:, 0].max() + off) / CEL) + 2, int((2 * MEZZO + off - P0[:, 1].min()) / CEL) + 2
        c0, r0, c1, r1 = max(c0, 0), max(r0, 0), min(c1, lato), min(r1, lato)
        if c1 <= c0 or r1 <= r0:
            continue
        m = Image.new("L", (c1 - c0, r1 - r0), 0)
        ImageDraw.Draw(m).polygon([((px + off) / CEL - c0, (2 * MEZZO + off - py) / CEL - r0) for px, py in P0], fill=1)
        m = np.asarray(m) > 0
        if m.sum() and (coperto[r0:r1, c0:c1][m] > 0).mean() > MINORI_SOVRAPPOSTO_MAX:
            scartati["doppione"] += 1
            continue
        # 14/11/2026: tagliati sul bordo come i principali (prima 25 sporgevano fino a 7,5 m oltre la fine del terreno).
        # Scelta e scarti restano quelli di prima (baricentro, area e doppioni sulla forma intera): così l'elenco e
        # i numeri degli edifici non cambiano, e con loro i colori dei muri.
        if NUOVI and not e_resto:
            # 24/11/2026: un minore col baricentro qui che passa il confine con un quadrato già fatto: quel quadrato non lo ha (il
            # suo baricentro è fuori), quindi si tiene intero e non si taglia (tagliato restava un garage a metà)
            tagli = [[0] * len(a) for a in anelli]
        else:
            anelli, tagli = taglia_sul_bordo(anelli)
        if not anelli:
            continue
        # altezza: gronda - suolo se plausibile, poi ALT_EDIFIC, poi 3 m stimati
        try:
            h = float(r["QT_GRONDA"]) - float(r["QT_SUOLO"])
        except ValueError:
            h = 0
        if not (0.5 <= h <= 30):
            try:
                h = float(r["ALT_EDIFIC"])
            except ValueError:
                h = 0
            if not (0.5 <= h <= 30):
                h = MINORI_ALTEZZA_STIMATA
                stime += 1
        out.append({"idx": idx, "anelli": anelli, "tagli": tagli, "gb": parti, "h": h, "attr": r, "minore": True})
    print(f"edifici minori aggiunti: {len(out)} (scartati: {scartati}; altezza stimata a 3 m: {stime})")
    if NUOVI:
        print(f"  minori con baricentro in un quadrato già fatto ma una parte qui: {resti_minori[0]} ({'presi, solo la parte nuova' if RESTI else 'non presi'})")
    return out


def edifici(terreno, foto):
    riq = riquadro_gb(margine=40)
    forme = leggi_shp(os.path.join(CTC, "edifici_principali.shp"), riq)
    db = leggi_dbf(os.path.join(CTC, "edifici_principali.dbf"),
                   ["DESCRIZ", "QT_GRONDA", "QT_SUOLO", "ALT_EDIFIC", "NUM_PIANI", "CAT_USO",
                    "EPOCA_COST", "VAL_STORIC", "NOME"])
    elenco = []
    resti_del_centro = [0]
    for idx, parti in forme:
        r = db[idx]
        loc = [gb_locale(p) for p in parti]
        # si tiene l'edificio se almeno un punto sta nel quadrato (prima contava il baricentro: i palazzi a cavallo
        # del bordo, come la stazione, sparivano), e lo si taglia sul bordo: intero sporgeva oltre la fine del
        # terreno, sospeso sul vuoto (visto dal giudice il 08/11 nella zona Z08). Il taglio si fa dopo la
        # semplificazione (taglia_sul_bordo, 14/11/2026), così il lato sul bordo resta dritto e si riconosce.
        if not NUOVI:
            if not dentro_area(loc[0]).any():
                continue
        else:
            # 23/11/2026, quadrato nuovo: l'edificio è di questo quadrato se il suo baricentro ci cade. Quelli che toccano il
            # quadrato ma hanno il baricentro altrove sono di un altro (il centro li ha già, tagliati sul suo bordo).
            dentro_qui = bool(dentro_area(baricentro(loc[0])[None, :])[0])
            if not dentro_qui:
                if dentro_area(loc[0]).any() and tocca_gia(loc[0]):
                    resti_del_centro[0] += 1
                    if not RESTI:
                        continue  # la sua parte nuova manca (il centro ha solo la parte tagliata): si conta e si dice
                else:
                    continue
        try:
            h = float(r["QT_GRONDA"]) - float(r["QT_SUOLO"])
        except ValueError:
            h = 0
        if not (0.5 < h < 200):
            try:
                h = float(r["ALT_EDIFIC"])
            except ValueError:
                h = 0
        if h <= 0.5:
            h = 3.0 if r["DESCRIZ"] in ("balcone", "ascensore esterno", "colonna, pilastro") else 8.0
        anelli = tetti.orienta(loc)
        anelli = [tetti.semplifica(a) for a in anelli]
        anelli = [a for a in anelli if len(a) >= 3]
        if not anelli:
            continue
        anelli, tagli = taglia_sul_bordo(anelli)
        if not anelli:
            continue
        elenco.append({"idx": idx, "anelli": anelli, "tagli": tagli, "gb": parti, "h": h, "attr": r})
    print(f"edifici della carta tecnica nell'area: {len(elenco)}")
    if NUOVI:
        print(f"  edifici con baricentro in un quadrato già fatto ma una parte qui: {resti_del_centro[0]} "
              f"({'presi, solo la parte nuova' if RESTI else 'non presi: la loro parte qui manca; --resti-del-centro li prende'})")
    elenco += edifici_minori(elenco)

    # Muri di confine: si disegnano tutti gli edifici su una griglia con il loro numero;
    # un lato è di confine se appena fuori c'è un altro edificio.
    CEL = 0.5
    lato = int(2 * MEZZO / CEL) + 160
    off = 40.0
    etich = Image.new("I", (lato, lato), 0)
    d = ImageDraw.Draw(etich)
    for k, e in enumerate(elenco):
        for j, a in enumerate(e["anelli"]):
            pts = [((x + off) / CEL, (2 * MEZZO + off - y) / CEL) for x, y in a]
            d.polygon(pts, fill=(k + 1) if j == 0 else 0)
    etich = np.asarray(etich)

    def etichetta(x, y):
        c = ((x + off) / CEL).astype(int)
        r = ((2 * MEZZO + off - y) / CEL).astype(int)
        ok = (c >= 0) & (c < lato) & (r >= 0) & (r < lato)
        out = np.zeros(len(x), int)
        out[ok] = etich[r[ok], c[ok]]
        return out

    for k, e in enumerate(elenco):
        pesi = []
        vicini = []
        for a, tg in zip(e["anelli"], e["tagli"]):
            w, vic = [], []
            for i in range(len(a)):
                if tg[i]:  # taglio sul bordo della mappa: il muro si disegna sempre (si vede la sezione), nessun vicino
                    w.append(1)
                    vic.append(-1)
                    continue
                A, B = a[i], a[(i + 1) % len(a)]
                L = np.hypot(*(B - A))
                n_s = max(2, int(L / 0.5))
                t = (np.arange(n_s) + 0.5) / n_s
                P = A + np.outer(t, B - A)
                dr = (B - A) / max(L, 1e-9)
                nrm = np.array([-dr[1], dr[0]])
                fuori = P - 0.6 * nrm
                lab = etichetta(fuori[:, 0], fuori[:, 1])
                altri = (lab != 0) & (lab != k + 1)
                confine = altri.mean() > 0.6
                w.append(0 if confine else 1)
                vic.append(int(np.bincount(lab[altri]).argmax()) - 1 if confine else -1)
            pesi.append(w)
            vicini.append(vic)
        e["pesi"] = pesi
        e["vicini"] = vicini

    # Quote e colori (prima di tutti i tetti: il tetto di un edificio guarda la gronda dei vicini)
    for e in elenco:
        tutti = np.vstack(e["anelli"])
        zt = terreno.quota(tutti[:, 0], tutti[:, 1])
        e["base"] = float(zt.min()) - 0.5
        e["gronda"] = float(zt.mean()) + e["h"]
        x, y = e["anelli"][0][:, 0], e["anelli"][0][:, 1]
        e["area"] = 0.5 * abs(np.dot(x, np.roll(y, -1)) - np.dot(np.roll(x, -1), y))
        rgb = colore_tetto(foto, e["gb"]) if foto else None
        e["rgb"] = rgb
        # gli edifici minori hanno sempre il tetto piano (nessun calcolo di falde)
        e["tipo"] = "piano" if e.get("minore") else tipo_tetto(rgb, e["area"], e["attr"]["DESCRIZ"], e["attr"]["EPOCA_COST"])
    applica_eccezioni(elenco)
    allinea_con_vicini(elenco)

    # Tetti
    falde_tot = 0
    conti = {"vicino_basso": 0, "falda_lunga": 0, "tagli": 0}
    for e in elenco:
        e["falde"] = []
        if e["tipo"] != "falde":
            continue
        ecc = e.get("eccezione")
        if ecc:  # eccezione a mano (tetti.ECCEZIONI): i muri da cui sale una falda li dice lei, non i vicini
            pesi_t = tetti.pesi_eccezione(e["anelli"], e["tagli"], ecc["tipo"])
        else:
            pesi_t = pesi_del_tetto(e, elenco, conti)
        if not any(sum(w) > 0 for w in pesi_t):
            continue
        try:
            if not ecc:
                pesi_t, n = tetti.pesi_falde_lunghe(e["anelli"], pesi_t, e["tagli"])
                conti["falda_lunga"] += n
            # la gronda sporge solo sui muri liberi veri: non sui tagli del bordo, non sopra i vicini
            gronda_p = [[1 if (w and not t) else 0 for w, t in zip(wr, tr)] for wr, tr in zip(e["pesi"], e["tagli"])]
            falde, griglia = tetti.tetto_esatto(e["anelli"], pesi_t, pendenza=(ecc or {}).get("pendenza", tetti.PENDENZA),
                                                pesi_gronda=gronda_p, riquadro=FINESTRA)
            e["falde"] = falde
            e["griglia"] = griglia
            falde_tot += len(falde)
        except Exception as ex:  # un tetto strano diventa piano, non blocca tutto
            print(f"  tetto non calcolato per l'edificio {e['idx']}: {ex}")
            e["tipo"] = "piano"
    n_falde = sum(1 for e in elenco if e["tipo"] == "falde")
    print(f"tetti a falde: {n_falde}, piani: {len(elenco) - n_falde}, falde totali: {falde_tot}")
    print(f"muri di confine che mandano su una falda: {conti['vicino_basso']} verso un vicino più basso (di "
          f"{DISLIVELLO:.0f} m, o di {DISLIVELLO_MINORE:.0f} m se è un edificio minore), "
          f"{conti['falda_lunga']} perché la falda unica saliva oltre {tetti.SALITA_CONFINE:.0f} m; "
          f"lati tagliati sul bordo senza falda: {conti['tagli']}")
    return elenco


# 14/11/2026: se il vicino oltre un muro di confine ha la gronda più bassa di così, il muro è libero per il tetto:
# la falda scende verso il vicino (le cappelle di una chiesa sono 5-11 m più basse della navata). Un piano in meno
# (circa 3-3,5 m) lascia il muro di confine com'è, con il suo timpano. Per gli edifici minori (garage, bassi
# fabbricati nei cortili, entrati l'08/11) basta 1 m: prima dell'08/11 quei muri erano liberi e il tetto scendeva
# verso il cortile. Scelte nostre, non misure (provate sui conti: ricerca/difetti_dati_14-11.md).
DISLIVELLO = 5.0         # metri
DISLIVELLO_MINORE = 1.0  # metri


def pesi_del_tetto(e, elenco, conti):
    """Per ogni lato: 1 se da lì sale una falda, 0 se no. Diverso dai pesi dei muri (e['pesi'], che dicono solo se
    il muro si disegna): un taglio sul bordo si disegna ma non manda su falde; un muro di confine verso un vicino
    molto più basso non si disegna (lo copre il timpano), ma la falda scende verso di lui."""
    out = []
    for wr, vr, tr in zip(e["pesi"], e["vicini"], e["tagli"]):
        riga = []
        for w, v, t in zip(wr, vr, tr):
            if t:
                riga.append(0)
                conti["tagli"] += 1
            elif w:
                riga.append(1)
            elif v >= 0 and elenco[v]["gronda"] < e["gronda"] - (DISLIVELLO_MINORE if elenco[v].get("minore") else DISLIVELLO):
                riga.append(1)
                conti["vicino_basso"] += 1
            else:
                riga.append(0)
        out.append(riga)
    return out


def applica_eccezioni(elenco):
    """Eccezioni a mano dei tetti (tetti.ECCEZIONI, 14/11/2026): l'edificio principale che contiene il punto, se la sua area
    torna con quella attesa (entro il 10%), prende il tipo di tetto scritto lì. Le regole restano per tutti gli altri."""
    for ecc in tetti.ECCEZIONI:
        if ecc["tipo"] not in ("piano", "padiglione", "capanna"):  # 'tettoia' e 'senza tettoie' le legge coperture()
            continue
        punto = punto_locale(*ecc["punto_utm"])  # UTM assoluto -> metri locali di quest'area (None = fuori dall'area)
        if punto is None:
            print(f"  eccezione {ecc['zona']} {ecc['punto_utm']}: fuori da quest'area, non si applica")
            continue
        trovati = [e for e in elenco if not e.get("minore") and tetti.dentro(e["anelli"][0], punto)
                   and not any(tetti.dentro(h, punto) for h in e["anelli"][1:])]
        if len(trovati) != 1 or abs(trovati[0]["area"] - ecc["area"]) > 0.1 * ecc["area"]:
            print(f"  eccezione {ecc['zona']} {ecc['punto_utm']}: NON applicata (edifici trovati: "
                  f"{[round(e['area']) for e in trovati]}, area attesa {ecc['area']})")
            continue
        e = trovati[0]
        e["eccezione"] = ecc
        prima = e["tipo"]
        e["tipo"] = "piano" if ecc["tipo"] == "piano" else "falde"
        print(f"  eccezione {ecc['zona']} {ecc['punto_utm']}: edificio {e['idx']} ({e['area']:.0f} m2), tetto {prima} -> {ecc['tipo']}")


def semplifica_profilo(prof, tol):
    """Douglas-Peucker su un profilo [t, giù, su]: indici dei punti da tenere."""
    def dp(i, j):
        if j <= i + 1:
            return [i]
        tt = prof[i + 1:j, 0]
        f = (tt - prof[i, 0]) / max(prof[j, 0] - prof[i, 0], 1e-9)
        err = np.maximum(abs(prof[i + 1:j, 1] - (prof[i, 1] + f * (prof[j, 1] - prof[i, 1]))),
                         abs(prof[i + 1:j, 2] - (prof[i, 2] + f * (prof[j, 2] - prof[i, 2]))))
        k = int(np.argmax(err))
        if err[k] > tol:
            return dp(i, i + 1 + k) + dp(i + 1 + k, j)
        return [i]
    return dp(0, len(prof) - 1) + [len(prof) - 1]


def timpani(elenco):
    """Pezzi di muro sopra la gronda: lungo i muri di confine, dove il vicino è più basso, e lungo i muri
    liberi rientrati, dove il tetto segue la pianta semplificata e passa più in alto del muro vero."""
    def quota_tetto(e, x, y):
        if "griglia" not in e:
            return np.full(len(x), e["gronda"])
        x0, y0, alt = e["griglia"]
        c = np.clip(((x - x0) / tetti.CELLA).astype(int), 0, alt.shape[1] - 1)
        r = np.clip(((y - y0) / tetti.CELLA).astype(int), 0, alt.shape[0] - 1)
        v = alt[r, c]
        return e["gronda"] + np.where(np.isnan(v), 0, v)

    for k, e in enumerate(elenco):
        e["timpani"] = []
        for a, w, vic in zip(e["anelli"], e["pesi"], e["vicini"]):
            for i in range(len(a)):
                A, B = a[i], a[(i + 1) % len(a)]
                L = np.hypot(*(B - A))
                if L < 1:
                    continue
                dr = (B - A) / L
                nrm = np.array([-dr[1], dr[0]])
                n_s = max(2, int(L / 0.5) + 1)
                t = np.linspace(0, L, n_s)
                P = A + np.outer(t, dr)
                dentro = P + 0.3 * nrm
                fuori = P - 0.3 * nrm
                mio = quota_tetto(e, dentro[:, 0], dentro[:, 1])
                v = vic[i]
                if w[i] == 1:
                    # muro libero: si alza solo dove il tetto, che segue la pianta semplificata, gli passa sopra
                    basso = np.full(n_s, e["gronda"])
                else:
                    suo = quota_tetto(elenco[v], fuori[:, 0], fuori[:, 1]) if v >= 0 else np.full(n_s, e["base"])
                    basso = np.maximum(suo, e["base"])
                if (mio - basso).max() < 0.3:
                    continue
                # profilo semplificato: si tengono solo i punti dove il profilo cambia pendenza
                prof = np.column_stack([t, np.minimum(basso, mio), mio])
                tieni = semplifica_profilo(prof, 0.2)
                pts = [[round(float(P[j, 0]), 1), round(float(P[j, 1]), 1),
                        round(float(prof[j, 1]), 1), round(float(prof[j, 2]), 1)] for j in tieni]
                e["timpani"].append(pts)


# ------------------------------------------------------------ suolo
STRATI_SUOLO = [
    # (file, campo, valore -> classe)
    ("aree_agro_forestali", {"bosco": "bosco", "orti": "orto", "prati, erbai in genere e le marcite": "prato",
                             "incolti": "prato", "seminativi": "prato", "vivai": "orto"}),
    ("verde_urbano", {"giardino": "giardino", "giardino alberato": "giardino_alberato",
                      "giardino sottocostruito": "giardino", "giochi bimbi": "giochi", "area cani": "giardino"}),
    ("strade", {"tronco ordinario": "strada", "incrocio": "strada", "controviale": "strada",
                "rotatoria": "strada", "parcheggio": "parcheggio", "piazza": "piazza",
                "in area di pertinenza": "cortile", "banchina": "marciapiede", "sentiero": "sentiero",
                "carrareccia,  carreggiabile, carrozzabile": "sentiero"}),
    ("manufatti", {"cortile": "cortile", "cortile sottocostruito": "cortile", "cortile ribassato": "cortile",
                   "spartitraffico": "spartitraffico", "rotatoria": "spartitraffico", "marciapiede in pertinenza": "marciapiede",
                   "zona di transito pedonale": "pedonale", "vialetto in pertinenza": "sentiero",
                   "resede, spazio esterno generico": "cortile", "spazio interno generico": "cortile",
                   "vasca": "acqua", "area di inumazione": "prato",
                   # strati prima non letti (correzione 3): lo sbarramento sul Po come acqua (niente arco di sabbia),
                   # il disco del gasometro come piazzale. L'argine dal 14/11/2026 ha una classe sua, grigio-oliva
                   # (web/main.js e stili.js): come giardino era verde acceso, nella foto è una scarpata scura d'erba
                   # rada e cespugli. Senza alberi generati: nella foto quelli veri sono le file del censimento in cima.
                   "briglia/pescaia": "acqua", "manufatto d'impiantistica generico": "cortile",
                   "argine": "argine"}),
    ("marciapiedi_percorsi_pedonali", {"su marciapiede sopraelevato": "marciapiede",
                                       "su marciapiede a raso": "marciapiede", "scivolo pedonale": "marciapiede",
                                       "vialetto": "sentiero", "su salvagente": "marciapiede",
                                       "aree solo pedonali (sagrato, piazza)": "pedonale",
                                       "percorsi a gradinate": "gradinata"}),
    ("piste_ciclabili", {"pista ciclabile": "ciclabile"}),
    # piazzale ex industriale: solo 'cantiere' (la 'non strutturata' resta fuori)
    ("aree_in_trasformazione_o_libere", {"cantiere": "cortile"}),
    ("campi_sportivi", None),  # campo (piscine -> acqua, tennis -> campo_terra)
    ("ferrovie_e_tramvie", {"tranvia": "tram", "ferrovia": "ferrovia"}),
    ("corsi_acqua", None),     # tutti -> acqua
    ("orografia_del_terreno", {"spiaggia/arenile/dune": "spiaggia", "muro di sostegno": "muro",
                              "golena": "prato"}),
]


def _taglia_anelli_sul_quadrato(anelli):
    """Anelli di un'area (il primo è il contorno, gli altri i buchi) tagliati sul quadrato. Lista vuota se il contorno sta tutto
    fuori; un buco che sparisce si toglie. Il taglio è quello di ritaglia_quadrato (lato per lato)."""
    out = []
    for k, a in enumerate(anelli):
        if dentro_area(a).all():
            out.append(a)
            continue
        c = ritaglia_quadrato(a)
        if len(c) >= 3:
            senza = c[np.hypot(*(c - np.roll(c, 1, axis=0)).T) > 1e-6]
            c = senza if len(senza) >= 3 else c
        if len(c) < 3:
            if k == 0:
                return []
            continue
        out.append(c)
    return out


def suolo():
    riq = riquadro_gb(margine=20)
    aree = []
    for nome, mappa in STRATI_SUOLO:
        forme = leggi_shp(os.path.join(CTC, nome + ".shp"), riq)
        db = leggi_dbf(os.path.join(CTC, nome + ".dbf"), ["DESCRIZ", "FONDO"])
        n = 0
        for idx, parti in forme:
            descr = db[idx]["DESCRIZ"]
            pietra = db[idx].get("FONDO") == "pavimentato con materiale lapideo"
            verde = db[idx].get("FONDO") == "non pavimentato, verde"
            if nome == "campi_sportivi":
                if "piscina" in descr:
                    classe = "acqua"
                elif descr == "campo tennis":
                    classe = "campo_terra"  # terra rossa: dedotto dalla descrizione e da OSM (surface=clay)
                else:
                    classe = "campo"
            elif nome == "corsi_acqua":
                classe = "acqua"
            else:
                classe = mappa.get(descr)
            # i dettagli delle strade: il fondo e il tipo di marciapiede vengono dal Comune
            if classe == "strada":
                if descr == "incrocio":
                    classe = "incrocio_pietra" if pietra else "incrocio"
                elif pietra:
                    classe = "strada_pietra"
            elif nome == "marciapiedi_percorsi_pedonali":
                if descr == "su marciapiede sopraelevato":
                    classe = "marciapiede_pietra" if pietra else "marciapiede"
                elif descr == "su marciapiede a raso":
                    classe = "marciapiede_raso"
                elif descr == "scivolo pedonale":
                    classe = "scivolo"
                elif descr == "su salvagente":
                    classe = "salvagente"
            elif classe == "spartitraffico" and verde:
                classe = "aiuola"
            elif classe == "tram" and db[idx].get("FONDO") == "non pavimentato":
                classe = "tram_terra"  # sede del tram su ghiaia o terra: lì si vedono le traversine
            if not classe:
                continue
            anelli = [gb_locale(p) for p in parti]
            if not NUOVI:
                if not dentro_area(np.vstack(anelli), margine=200).any():
                    continue
            else:
                # 23/11/2026, quadrato nuovo: suolo tagliato ESATTAMENTE sul bordo (il centro ha anelli fino a 200 m oltre)
                anelli = _taglia_anelli_sul_quadrato(anelli)
                if not anelli:
                    continue
            aree.append({"t": classe, "r": [[round(float(v), 1) for v in a.ravel()] for a in anelli]})
            n += 1
        print(f"suolo: {nome}: {n}")
    return aree


def ponti(terreno):
    riq = riquadro_gb(margine=20)
    forme = leggi_shp(os.path.join(CTC, "opere_d_infrastruttura.shp"), riq)
    db = leggi_dbf(os.path.join(CTC, "opere_d_infrastruttura.dbf"), ["DESCRIZ"])
    out = []
    for idx, parti in forme:
        if db[idx]["DESCRIZ"] not in ("ponte", "cavalcavia", "viadotto"):
            continue
        anelli = [gb_locale(p) for p in parti]
        a = anelli[0]
        if not dentro_area(a, margine=50).any():
            continue
        z = terreno.quota(a[:, 0], a[:, 1])
        if NUOVI:
            # 23/11/2026: un ponte che tocca un quadrato già fatto è già lì (intero); gli altri si tagliano sul bordo, con la
            # quota calcolata sul ponte intero
            if tocca_gia(a):
                continue
            anelli = _taglia_anelli_sul_quadrato(anelli)
            if not anelli:
                continue
        out.append({"z": round(float(np.percentile(z, 90)) + 0.6, 2),
                    "r": [[round(float(v), 1) for v in an.ravel()] for an in anelli]})
    print(f"ponti: {len(out)}")
    return out


def tettoie():
    """Tettoie piccole della carta del Comune: tra queste ci sono le pensiline delle fermate."""
    forme = leggi_shp(os.path.join(CTC, "portici_pensiline_sovracostruzioni.shp"), riquadro_gb(margine=20))
    db = leggi_dbf(os.path.join(CTC, "portici_pensiline_sovracostruzioni.dbf"), ["DESCRIZ"])
    out = []
    for idx, parti in forme:
        if db[idx]["DESCRIZ"] != "pensilina, tettoia":
            continue
        p = gb_locale(parti[0])
        x, y = p[:, 0], p[:, 1]
        if 0.5 * abs(np.dot(x, np.roll(y, -1)) - np.dot(np.roll(x, -1), y)) < 60 and dentro_area(p).any():
            out.append(p)
    return out


# ------------------------------------------------------------ tettoie grandi, tende, gasometri (14/11/2026)
# Correzioni delle zone segnate dal giudice il 14/11 (ricerca/correzioni_zone_14-11.md). La carta ha le tettoie grandi
# (mercato di Piazza Madama Cristina, binari di Porta Nuova...), ma si leggevano solo quelle sotto 60 m2, le pensiline
# delle fermate; i campi da tennis coperti da una tenda diventavano terra rossa; i gasometri un piazzale piatto.
# La carta non dà l'altezza di nessuna di queste cose: le altezze sotto sono stime dichiarate, con il riscontro dove c'è.
TETTOIA_AREA_MIN = 60.0          # m2: sotto sono le pensiline delle fermate, che disegna strade.js (vedi tettoie())
TETTOIA_AREA_GRANDE = 200.0      # m2
TETTOIA_H_PICCOLA = 3.5          # m sopra il suolo, stima: posti auto, pergole, pensiline nei cortili
TETTOIA_H_GRANDE = 6.0           # m, stima: mercati e binari (la BDTRE ha volumi di 4 e 6 m su parte del mercato di Madama Cristina)
TETTOIA_DENTRO_EDIFICI = 0.5     # se più di metà della tettoia sta già dentro un edificio, non si disegna (è sotto il suo tetto)
PILASTRI_PASSO = 8.0             # m tra i pilastri, stima (non sono nella carta)
TENDA_COPRE = 0.8                # campo da tennis e "pensilina, tettoia" della carta che si coprono per l'80% l'uno dell'altro: tenda
TENDA_LUCE = 180                 # oppure campo bianco nella foto aerea: luminosità mediana (0-255) almeno questa...
TENDA_SATURAZIONE = 0.15         # ...e colore quasi grigio. Misurato il 14/11: tende 194-243 e 0,04-0,13; terra rossa 113; cemento 33-73
TENDA_H_MURO = 3.5               # m, stima
TENDA_H_COLMO = 9.0              # m, stima: la BDTRE ha 9 m sulle due tende di Z72 (un volume da 1.221 m2)
TENDA_VICINI = 1.5               # m: campi coperti più vicini di così stanno sotto la stessa tenda (Z60: due campi, una tenda)
GASOMETRO_TONDO = 0.9            # rotondità (4 pi A / perimetro^2, 1 = cerchio) da cui un manufatto d'impiantistica è un gasometro
GASOMETRO_AREA_MIN = 300.0       # m2: quelli piccoli sono pannelli solari sui tetti e cabine (visti nella foto): restano piatti
GASOMETRO_H_VASCA = 8.0          # m: la BDTRE ha 8 m sul gasometro di Z97 (vasca aperta in alto); all'altro, gemello, lo stesso
GASOMETRO_H_TRALICCIO = 25.0     # m, stima: l'ombra del traliccio cade 30-40 m oltre la vasca; sole del 3-5 marzo 2023 a 33-38 gradi


def _area(a):
    return 0.5 * abs(np.dot(a[:, 0], np.roll(a[:, 1], -1)) - np.dot(np.roll(a[:, 0], -1), a[:, 1]))


def _copertura(a, b, cel=0.25):
    """Quanta parte del poligono a (n x 2, metri) cade dentro il poligono b: si disegnano tutti e due su celle da 25 cm."""
    x0, y0 = np.minimum(a.min(axis=0), b.min(axis=0)) - 1
    x1, y1 = np.maximum(a.max(axis=0), b.max(axis=0)) + 1
    w, h = int((x1 - x0) / cel) + 1, int((y1 - y0) / cel) + 1
    if w * h > 4e6:
        return 0.0
    ma, mb = Image.new("L", (w, h), 0), Image.new("L", (w, h), 0)
    ImageDraw.Draw(ma).polygon([((x - x0) / cel, (y1 - y) / cel) for x, y in a], fill=1)
    ImageDraw.Draw(mb).polygon([((x - x0) / cel, (y1 - y) / cel) for x, y in b], fill=1)
    ma, mb = np.asarray(ma, bool), np.asarray(mb, bool)
    return float((ma & mb).sum() / max(ma.sum(), 1))


def colore_mediano(foto, parti_gb):
    """Colore mediano della foto aerea dentro il poligono, senza 1 m di bordo: (rgb, luminosità, saturazione), o None.
    Diverso da colore_tetto, che prende il quarto più chiaro: sui campi da tennis le righe bianche lo falserebbero."""
    a = parti_gb[0]
    x0, y0 = a.min(axis=0)
    x1, y1 = a.max(axis=0)
    xs, ys = np.arange(x0 + 0.25, x1, 0.5), np.arange(y0 + 0.25, y1, 0.5)
    if len(xs) < 3 or len(ys) < 3:
        return None
    im = Image.new("L", (len(xs), len(ys)), 0)
    ImageDraw.Draw(im).polygon([((x - x0) / 0.5 - 0.5, (y - y0) / 0.5 - 0.5) for x, y in a], fill=1)
    m0 = np.asarray(im, bool)
    m = m0.copy()
    for _ in range(2):
        m = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
    if m.sum() < 10:
        m = m0
    jj, ii = np.nonzero(m)
    c = foto.campiona(np.column_stack([xs[ii], ys[jj]])).astype(float)
    if len(c) < 4:
        return None
    med = np.median(c, axis=0)
    lum = float(np.median(c @ np.array([0.299, 0.587, 0.114])))
    return [int(v) for v in med], lum, float((med.max() - med.min()) / max(med.max(), 1))


def _distanza(a, b):
    """Distanza minima tra i contorni di due poligoni (vertici dell'uno contro i lati dell'altro, nei due versi)."""
    def da_lati(p, q):
        A, B = q, np.roll(q, -1, axis=0)
        d = B - A
        L2 = np.maximum((d ** 2).sum(axis=1), 1e-9)
        t = np.clip(((p[:, None, :] - A[None]) * d[None]).sum(axis=2) / L2[None], 0, 1)
        P = A[None] + t[..., None] * d[None]
        return float(np.sqrt(((p[:, None, :] - P) ** 2).sum(axis=2)).min())
    return min(da_lati(a, b), da_lati(b, a))


def rettangolo_minimo(punti):
    """Il rettangolo di area minima che contiene i punti (si prova la direzione di ogni lato dell'involucro convesso).
    Ritorna 4 vertici in senso antiorario, con il primo lato lungo."""
    p = sorted(set(map(tuple, np.round(punti, 3))))
    def giro(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    basso, alto = [], []
    for q in p:
        while len(basso) >= 2 and giro(basso[-2], basso[-1], q) <= 0:
            basso.pop()
        basso.append(q)
    for q in reversed(p):
        while len(alto) >= 2 and giro(alto[-2], alto[-1], q) <= 0:
            alto.pop()
        alto.append(q)
    h = np.array(basso[:-1] + alto[:-1])
    meglio = None
    for i in range(len(h)):
        d = h[(i + 1) % len(h)] - h[i]
        ang = np.arctan2(d[1], d[0])
        c, s = np.cos(ang), np.sin(ang)
        q = h @ np.array([[c, -s], [s, c]])  # coordinate lungo il lato e di traverso
        u0, v0 = q.min(axis=0)
        u1, v1 = q.max(axis=0)
        if meglio is None or (u1 - u0) * (v1 - v0) < meglio[0]:
            meglio = ((u1 - u0) * (v1 - v0), ang, u0, v0, u1, v1)
    _, ang, u0, v0, u1, v1 = meglio
    if v1 - v0 > u1 - u0:  # il primo lato deve essere quello lungo
        ang += np.pi / 2
        c, s = np.cos(ang), np.sin(ang)
        q = h @ np.array([[c, -s], [s, c]])
        u0, v0 = q.min(axis=0)
        u1, v1 = q.max(axis=0)
    c, s = np.cos(ang), np.sin(ang)
    ang_q = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    return np.array([[u * c - v * s, u * s + v * c] for u, v in ang_q])


def pilastri(esterno, buchi=()):
    """Dove mettere i pilastri di una tettoia (non sono nella carta: disegno nostro). File parallele al lato principale,
    un pilastro ogni PILASTRI_PASSO metri circa, 1,5 m dentro il bordo; si tengono quelli che cadono sotto la tettoia."""
    d = np.roll(esterno, -1, axis=0) - esterno
    L = np.hypot(d[:, 0], d[:, 1])
    ang = np.arctan2(d[:, 1], d[:, 0])
    asse = 0.5 * np.arctan2((L * np.sin(2 * ang)).sum(), (L * np.cos(2 * ang)).sum())
    c, s = np.cos(asse), np.sin(asse)
    q = esterno @ np.array([[c, -s], [s, c]])
    u0, v0 = q.min(axis=0)
    u1, v1 = q.max(axis=0)
    margine = min(1.5, 0.2 * (u1 - u0), 0.2 * (v1 - v0))

    def fila(a0, a1, minimo):
        spazio = a1 - a0 - 2 * margine
        n = max(minimo if spazio > 3 else 1, int(spazio // PILASTRI_PASSO) + 1) if spazio > 0 else 1
        return [0.5 * (a0 + a1)] if n == 1 else list(np.linspace(a0 + margine, a1 - margine, n))
    out = []
    for u in fila(u0, u1, 2):
        for v in fila(v0, v1, 1):
            p = (u * c - v * s, u * s + v * c)
            if tetti.dentro(esterno, p) and not any(tetti.dentro(b, p) for b in buchi):
                out.append(p)
    if not out:  # forma strana (a L, sottile): un pilastro per vertice, appena dentro
        m = esterno.mean(axis=0)
        for v in esterno:
            p = tuple(v + 0.6 * (m - v) / max(np.hypot(*(m - v)), 1e-9))
            if tetti.dentro(esterno, p):
                out.append(p)
    return [[round(float(x), 1), round(float(y), 1)] for x, y in out]


def coperture(terreno, foto, elenco):
    """Tettoie grandi, tende sui campi da tennis, gasometri. Ritorna tre liste pronte per area.json."""
    riq = riquadro_gb(margine=20)
    # --- tettoie della carta da 60 m2 in su
    forme = leggi_shp(os.path.join(CTC, "portici_pensiline_sovracostruzioni.shp"), riq)
    db = leggi_dbf(os.path.join(CTC, "portici_pensiline_sovracostruzioni.dbf"), ["DESCRIZ"])
    tett = []
    for idx, parti in forme:
        if db[idx]["DESCRIZ"] != "pensilina, tettoia":
            continue
        loc = [gb_locale(p) for p in parti]
        if not tiene_intero(loc[0]) or _area(loc[0]) < TETTOIA_AREA_MIN:
            continue
        tett.append({"idx": idx, "parti": parti, "loc": loc, "h": None})
    # --- campi da tennis coperti: coincidono con una tettoia della carta, o sono bianchi nella foto aerea
    forme = leggi_shp(os.path.join(CTC, "campi_sportivi.shp"), riq)
    db = leggi_dbf(os.path.join(CTC, "campi_sportivi.dbf"), ["DESCRIZ"])
    coperti = []
    for idx, parti in forme:
        if db[idx]["DESCRIZ"] != "campo tennis":
            continue
        a = gb_locale(parti[0])
        if not tiene_intero(a):
            continue
        sotto = [t for t in tett if _copertura(a, t["loc"][0]) >= TENDA_COPRE and _copertura(t["loc"][0], a) >= TENDA_COPRE]
        col = colore_mediano(foto, parti) if foto else None
        bianco = col is not None and col[1] >= TENDA_LUCE and col[2] <= TENDA_SATURAZIONE
        if sotto or bianco:
            for t in sotto:
                t["tenda"] = True
            coperti.append(a)
        print(f"  campo tennis {idx} ({_area(a):.0f} m2, centro {a[:, 0].mean():.0f},{a[:, 1].mean():.0f}): "
              f"{'TENDA' if sotto or bianco else 'scoperto'} (tettoia della carta: {[t['idx'] for t in sotto]}, "
              f"foto: {None if col is None else (round(col[1]), round(col[2], 2))})")
    # campi coperti vicini = una tenda sola (gruppi per vicinanza), tenda = rettangolo minimo che li contiene
    gruppo = list(range(len(coperti)))
    def capo(i):
        while gruppo[i] != i:
            i = gruppo[i]
        return i
    for i in range(len(coperti)):
        for j in range(i + 1, len(coperti)):
            if _distanza(coperti[i], coperti[j]) < TENDA_VICINI:
                gruppo[capo(j)] = capo(i)
    tende = []
    for k in sorted(set(capo(i) for i in range(len(coperti)))):
        punti = np.vstack([coperti[i] for i in range(len(coperti)) if capo(i) == k])
        R = rettangolo_minimo(punti)
        zt = terreno.quota(R[:, 0], R[:, 1])
        tende.append({"r": [round(float(v), 1) for v in R.ravel()], "b": round(float(zt.min()) - 0.5, 2),
                      "g": round(float(zt.mean()) + TENDA_H_MURO, 2), "h": round(float(zt.mean()) + TENDA_H_COLMO, 2)})
    # --- l'atrio di Porta Nuova (eccezione a mano, tetti.ECCEZIONI): un portico libero della carta, con la sua altezza
    for ecc in tetti.ECCEZIONI:
        if ecc["tipo"] != "tettoia":
            continue
        punto = punto_locale(*ecc["punto_utm"])
        if punto is None:
            print(f"  eccezione {ecc['zona']} (tettoia): fuori da quest'area, non si applica")
            continue
        forme = leggi_shp(os.path.join(CTC, ecc["strato"] + ".shp"), riq)
        db = leggi_dbf(os.path.join(CTC, ecc["strato"] + ".dbf"), ["DESCRIZ", "QT_GRONDA", "QT_SUOLO"])
        trovati = [(idx, parti) for idx, parti in forme if db[idx]["DESCRIZ"] == ecc["descr"]
                   and tetti.dentro(gb_locale(parti[0]), punto)]
        if len(trovati) != 1:
            print(f"  eccezione {ecc['zona']} (tettoia) NON applicata: trovati {len(trovati)}")
            continue
        idx, parti = trovati[0]
        try:
            h = float(db[idx]["QT_GRONDA"]) - float(db[idx]["QT_SUOLO"])
        except ValueError:
            h = 0
        h = h if 0.5 < h < 40 else None
        tett.append({"idx": idx, "parti": parti, "loc": [gb_locale(p) for p in parti], "h": h, "a_mano": ecc["zona"]})
        print(f"  eccezione {ecc['zona']}: tettoia dal {ecc['descr']} {idx}, alta {h if h is None else round(h, 2)} m (carta)")
    # --- tettoie da disegnare: non le tende, non quelle già dentro un edificio
    CEL, off = 0.5, 40.0
    lato = int(2 * MEZZO / CEL) + 160
    occ = Image.new("L", (lato, lato), 0)
    d = ImageDraw.Draw(occ)
    for e in elenco:
        for j, a in enumerate(e["anelli"]):
            d.polygon([((x + off) / CEL, (2 * MEZZO + off - y) / CEL) for x, y in a], fill=1 if j == 0 else 0)
    occ = np.asarray(occ, bool)
    out = []
    saltate = {"tenda": 0, "dentro un edificio": 0, "fuori": 0, "eccezione": 0, "sotto un'altra tettoia": 0}
    senza = [(*punto_locale(ecc["riquadro_utm"][0], ecc["riquadro_utm"][1], 1e9), *punto_locale(ecc["riquadro_utm"][2], ecc["riquadro_utm"][3], 1e9))
             for ecc in tetti.ECCEZIONI if ecc["tipo"] == "senza tettoie"]  # riquadro in metri locali (può stare anche fuori dall'area)
    for t in tett:
        if t.get("tenda"):
            saltate["tenda"] += 1
            continue
        # parti: le prime che non stanno dentro un'altra sono contorni, le altre buchi
        loc = [tetti.orienta([p])[0] for p in t["loc"]]
        esterni = [p for k, p in enumerate(loc) if not any(j != k and tetti.dentro(q, p[0]) for j, q in enumerate(loc))]
        for est in esterni:
            m = Image.new("L", (lato, lato), 0)
            ImageDraw.Draw(m).polygon([((x + off) / CEL, (2 * MEZZO + off - y) / CEL) for x, y in est], fill=1)
            m = np.asarray(m, bool)
            if m.sum() and (occ & m).sum() / m.sum() > TETTOIA_DENTRO_EDIFICI:
                saltate["dentro un edificio"] += 1
                continue
            buchi = [ritaglia_quadrato(p) for p in loc if p is not est and tetti.dentro(est, p[0])]
            c = ritaglia_quadrato(est)
            if len(c) < 3 or _area(c) < 1:
                saltate["fuori"] += 1
                continue
            buchi = [b for b in buchi if len(b) >= 3]
            cx, cy = c.mean(axis=0)
            if any(r[0] <= cx <= r[2] and r[1] <= cy <= r[3] for r in senza):
                saltate["eccezione"] += 1
                continue
            A = _area(est)
            h = t["h"] or (TETTOIA_H_GRANDE if A >= TETTOIA_AREA_GRANDE else TETTOIA_H_PICCOLA)
            zt = terreno.quota(c[:, 0], c[:, 1])
            voce = {"r": [[round(float(v), 1) for v in a.ravel()] for a in [c] + buchi],
                    "b": round(float(zt.min()) - 0.5, 2), "g": round(float(zt.mean()) + h, 2),
                    "p": pilastri(c, buchi), "a": 1 if t["h"] else 0}  # a = 1: altezza dalla carta, 0: stimata
            rgb = colore_tetto(foto, t["parti"][:1]) if foto else None
            if rgb:
                voce["c"] = rgb
            out.append((voce, c, _area(c), h))
    # Tettoie per metà o più sotto una tettoia più grande: dall'alto non si vedono, e alla stessa quota le due superfici
    # "litigano" (puntini). Si tolgono. Tettoie che si toccano con la stessa altezza stimata prendono la stessa quota, la
    # più alta: prima ognuna prendeva la media del suolo sotto di sé e i bordi venivano seghettati (visto il 14/11 vicino
    # alla Borsa Valori, tre strisce affiancate a quote diverse di 5-16 cm).
    out.sort(key=lambda v: -v[2])
    tenute = []
    for voce, c, A, h in out:
        sopra = [d for d in tenute if not (c[:, 0].max() < d[1][:, 0].min() or c[:, 0].min() > d[1][:, 0].max()
                                         or c[:, 1].max() < d[1][:, 1].min() or c[:, 1].min() > d[1][:, 1].max())]
        if any(_copertura(c, d[1]) >= 0.5 for d in sopra):
            saltate["sotto un'altra tettoia"] += 1
            continue
        tenute.append((voce, c, A, h))
    capo = list(range(len(tenute)))
    def radice(i):
        while capo[i] != i:
            i = capo[i]
        return i
    for i in range(len(tenute)):
        for j in range(i + 1, len(tenute)):
            a, b = tenute[i][1], tenute[j][1]
            if tenute[i][3] != tenute[j][3] or tenute[i][0]["a"] or tenute[j][0]["a"]:
                continue
            if (a[:, 0].max() + 0.5 < b[:, 0].min() or a[:, 0].min() - 0.5 > b[:, 0].max()
                    or a[:, 1].max() + 0.5 < b[:, 1].min() or a[:, 1].min() - 0.5 > b[:, 1].max()):
                continue
            if _distanza(a, b) < 0.5:
                capo[radice(j)] = radice(i)
    quota = {}
    for i, (voce, _, _, _) in enumerate(tenute):
        quota[radice(i)] = max(quota.get(radice(i), -1e9), voce["g"])
    pareggiate = 0
    for i, (voce, _, _, _) in enumerate(tenute):
        if voce["g"] != quota[radice(i)]:
            voce["g"] = quota[radice(i)]
            pareggiate += 1
    out = [v[0] for v in tenute]
    saltate["quote pareggiate"] = pareggiate
    print(f"tettoie grandi: {len(out)} (saltate: {saltate}); tende sui campi da tennis: {len(tende)} "
          f"(su {len(coperti)} campi)")
    # --- gasometri: manufatti d'impiantistica tondi e grandi
    forme = leggi_shp(os.path.join(CTC, "manufatti.shp"), riq)
    db = leggi_dbf(os.path.join(CTC, "manufatti.dbf"), ["DESCRIZ"])
    gas = []
    for idx, parti in forme:
        if db[idx]["DESCRIZ"] != "manufatto d'impiantistica generico":
            continue
        a = gb_locale(parti[0])
        if not dentro_area(a).all() or (NUOVI and tocca_gia(a)):
            continue
        A = _area(a)
        per = float(np.hypot(*(a - np.roll(a, 1, axis=0)).T).sum())
        if A < GASOMETRO_AREA_MIN or 4 * np.pi * A / per ** 2 < GASOMETRO_TONDO:
            continue
        zt = terreno.quota(a[:, 0], a[:, 1])
        cx, cy = a.mean(axis=0)
        gas.append({"c": [round(float(cx), 1), round(float(cy), 1)], "r": round(float(np.sqrt(A / np.pi)), 2),
                    "b": round(float(zt.min()) - 0.5, 2), "v": round(float(zt.mean()) + GASOMETRO_H_VASCA, 2),
                    "t": round(float(zt.mean()) + GASOMETRO_H_TRALICCIO, 2)})
        print(f"  gasometro dal manufatto {idx}: {A:.0f} m2, raggio {np.sqrt(A / np.pi):.1f} m, centro {cx:.0f},{cy:.0f}")
    print(f"gasometri: {len(gas)}")
    return out, tende, gas


def portici():
    riq = riquadro_gb(margine=20)
    forme = leggi_shp(os.path.join(CTC, "portici_pensiline_sovracostruzioni.shp"), riq)
    db = leggi_dbf(os.path.join(CTC, "portici_pensiline_sovracostruzioni.dbf"), ["DESCRIZ"])
    out = []
    for idx, parti in forme:
        if db[idx]["DESCRIZ"] != "area a porticato":
            continue
        anelli = [gb_locale(p) for p in parti]
        if not tiene_intero(anelli[0]):
            continue
        out.append([[round(float(v), 1) for v in an.ravel()] for an in anelli])
    print(f"portici: {len(out)}")
    return out


# ------------------------------------------------------------ alberi
CONIFERE = ("Pinus", "Cedrus", "Picea", "Abies", "Cupressus", "Thuja", "Taxus", "Chamaecyparis",
            "Sequoia", "Sequoiadendron", "Juniperus", "Pseudotsuga", "Larix", "Cupressocyparis",
            "Calocedrus", "Platycladus", "Metasequoia", "Taxodium")


def alberi(terreno, aree_suolo, elenco_edifici):
    dati = scarica(ALBERATE, "alberate/alberate_csv.zip")
    z = zipfile.ZipFile(io.BytesIO(dati))
    testo = z.read("alberate.csv").decode("utf-8", "replace")
    righe = list(csv.DictReader(io.StringIO(testo), delimiter=";"))
    pts, info = [], []
    for r in righe:
        try:
            x = float(r["COORD_X"].replace(",", "."))
            y = float(r["COORD_Y"].replace(",", "."))
        except ValueError:
            continue
        pts.append((x, y))
        info.append(r)
    pts = gb_locale(np.array(pts))
    ok = dentro_area(pts)
    out = []
    for p, r in zip(pts[ok], [i for i, k in zip(info, ok) if k]):
        try:
            h = float(r["ALTEZZA"].replace(",", "."))
        except ValueError:
            h = 0
        if not (1 < h < 45):
            # altezza mancante: stima dall'età (tre stime dichiarate, non misure)
            eta = (r.get("ETA") or "").strip().lower()
            h = {"neoimpianto": 3.5, "giovane": 6.5}.get(eta, 12.0)
        specie = r["SPECIE"].strip()
        tipo = 1 if specie.split(" ")[0] in CONIFERE else 0
        out.append([round(float(p[0]), 1), round(float(p[1]), 1), round(h, 1), tipo, 0])
    censiti = len(out)
    # Alberi generati: nei boschi e nei giardini alberati lontani dagli alberi censiti.
    rng = np.random.default_rng(42)
    occupato = Image.new("L", (int(2 * MEZZO), int(2 * MEZZO)), 0)  # griglia di 1 m
    d = ImageDraw.Draw(occupato)
    for x, y, h, _, _ in out:
        rr = max(2.5, h * 0.3)
        d.ellipse([x - rr, 2 * MEZZO - y - rr, x + rr, 2 * MEZZO - y + rr], fill=1)
    for e in elenco_edifici:
        for j, a in enumerate(e["anelli"]):
            d.polygon([(x, 2 * MEZZO - y) for x, y in a], fill=1 if j == 0 else 0)
    occ = np.asarray(occupato, bool)
    for area in aree_suolo:
        if area["t"] not in ("bosco", "giardino_alberato"):
            continue
        passo = 6.5 if area["t"] == "bosco" else 11.0
        anelli = [np.array(r).reshape(-1, 2) for r in area["r"]]
        a0 = anelli[0]
        x0, y0 = a0.min(axis=0)
        x1, y1 = a0.max(axis=0)
        if NUOVI:
            # griglia ancorata alle coordinate assolute e scostamento deciso dalla cella: lo stesso bosco ritagliato in due
            # quadrati dà gli stessi alberi (con la griglia che parte dal bordo della forma ritagliata no)
            ia = np.arange(int(np.floor((E0 + x0) / passo)), int(np.floor((E0 + x1) / passo)) + 1)
            ib = np.arange(int(np.floor((N0 + y0) / passo)), int(np.floor((N0 + y1) / passo)) + 1)
            gia, gib = np.meshgrid(ia, ib)
            sale = 20 if area["t"] == "bosco" else 21
            sc = np.array([[semi.uniforme(a, b, sale, 1), semi.uniforme(a, b, sale, 2)] for a, b in zip(gia.ravel(), gib.ravel())]).reshape(-1, 2)
            cand = np.column_stack([(gia.ravel() + 0.5) * passo - E0, (gib.ravel() + 0.5) * passo - N0]) + (sc * 2 - 1) * passo * 0.4
        else:
            xs = np.arange(x0 + passo / 2, x1, passo)
            ys = np.arange(y0 + passo / 2, y1, passo)
            if len(xs) == 0 or len(ys) == 0:
                continue
            gx, gy = np.meshgrid(xs, ys)
            cand = np.column_stack([gx.ravel(), gy.ravel()]) + rng.uniform(-passo * 0.4, passo * 0.4, (gx.size, 2))
        cand = cand[dentro_area(cand)]
        if len(cand) == 0:
            continue
        m = Image.new("L", (int(x1 - x0) + 2, int(y1 - y0) + 2), 0)
        dm = ImageDraw.Draw(m)
        for j, a in enumerate(anelli):
            dm.polygon([(x - x0, y - y0) for x, y in a], fill=1 if j == 0 else 0)
        m = np.asarray(m, bool)
        ci = np.clip((cand[:, 0] - x0).astype(int), 0, m.shape[1] - 1)
        cj = np.clip((cand[:, 1] - y0).astype(int), 0, m.shape[0] - 1)
        cand = cand[m[cj, ci]]
        oi = np.clip(cand[:, 0].astype(int), 0, occ.shape[1] - 1)
        oj = np.clip((2 * MEZZO - cand[:, 1]).astype(int), 0, occ.shape[0] - 1)
        cand = cand[~occ[oj, oi]]
        for x, y in cand:
            if NUOVI:  # altezza e tipo dalla cella assoluta (l'albero sta ancora nella sua cella: lo scostamento è sotto 0,4 passi)
                a, b = int(np.floor((E0 + x) / passo)), int(np.floor((N0 + y) / passo))
                sale = 20 if area["t"] == "bosco" else 21
                u3, u4 = semi.uniforme(a, b, sale, 3), semi.uniforme(a, b, sale, 4)
                h = float(9 + 9 * u3 if area["t"] == "bosco" else 7 + 7 * u3)
                tipo = 1 if u4 < (0.12 if area["t"] == "bosco" else 0.08) else 0
            else:
                h = float(rng.uniform(9, 18) if area["t"] == "bosco" else rng.uniform(7, 14))
                tipo = 1 if rng.random() < (0.12 if area["t"] == "bosco" else 0.08) else 0
            out.append([round(float(x), 1), round(float(y), 1), round(h, 1), tipo, 1])
    print(f"alberi: {censiti} censiti dal Comune, {len(out) - censiti} generati nei boschi e giardini alberati")
    return out


# ------------------------------------------------------------ alberi da foto aerea 2018 (16/11/2026)
# Gli alberi dei giardini privati e dei cortili non sono nel censimento (che ha solo gli alberi del Comune).
# Qui si cercano nelle foto del Comune del 20-21 giugno 2018, con le foglie (CC BY 4.0): a colori e a infrarosso.
# Nell'infrarosso la vegetazione esce rossa: il rosso della foto è la luce infrarossa, che le foglie riflettono molto.
# Una chioma vale solo se c'è anche nella foto AGEA dell'estate 2024 (CC BY 4.0), perché la 2018 ha otto anni.
# Ogni albero trovato esce con il quinto numero = 2 ("da foto aerea 2018"). Resoconto: ricerca/alberi_16-11.md.
AGEA_2024 = "https://opengis.csi.it/mp/regp_agea_2024"
# dove un albero può stare: giardini, prati, cortili, orti, giochi, vialetti e i posti senza nessuna voce della carta.
# Fuori: edifici, strade, marciapiedi, piazze, acqua, campi... e i boschi e giardini alberati (lì ci sono già quelli generati).
SUOLO_CON_ALBERI_DA_FOTO = ("giardino", "prato", "cortile", "orto", "giochi", "sentiero")
FOTO_RIS = 0.5        # metri per pixel della griglia di lavoro (come le foto scaricate)
FOTO_NDVI = 0.25      # indice del verde dall'infrarosso, (IR - rosso) / (IR + rosso): sopra = vegetazione
FOTO_IR_MIN = 130     # luce infrarossa minima: sotto è ombra (in ombra chioma e prato non si distinguono)
FOTO_RUVIDO = 6.5     # ruvidezza minima (scarto della luce infrarossa su 2,5 m): il prato è liscio (3-5), la chioma no
FOTO_R_MIN = 2.0      # raggio minimo della chioma in metri (sotto: cespuglio, siepe, rumore)
FOTO_AGEA_VERDE = 0.5  # nel 2024, quota minima di pixel di foglie dentro la chioma
FOTO_AGEA_TOLLERANZA = 4.0  # metri: nelle due foto la cima di un albero alto cade in punti diversi (foto prese da
                            # aerei diversi, ognuna "piegata" a modo suo); la chioma 2024 si cerca fin qui attorno


def _griglia(foto, ris=FOTO_RIS):
    """Rifà una foto (in Gauss-Boaga) sulla griglia della mappa: riga 0 = nord, colonna 0 = ovest, ris metri per pixel."""
    n = int(2 * MEZZO / ris)
    out = np.zeros((n, n, 3), np.uint8)
    xs = (np.arange(n) + 0.5) * ris
    for j in range(n):
        y = 2 * MEZZO - (j + 0.5) * ris
        g = locale_gb(np.column_stack([xs, np.full(n, y)]))
        c = ((g[:, 0] - foto.x0) / foto.RIS).astype(int)
        r = (foto.alto - (g[:, 1] - foto.y0) / foto.RIS).astype(int)
        ok = (c >= 0) & (c < foto.img.shape[1]) & (r >= 0) & (r < foto.img.shape[0])
        out[j, ok] = foto.img[r[ok], c[ok]]
    return out


def _media(a, k):
    """Media su una finestra quadrata di lato 2k+1 pixel (somme cumulate, senza librerie in più)."""
    p = np.pad(a.astype(np.float64), k + 1, mode="edge")
    s = p.cumsum(0).cumsum(1)
    w = 2 * k + 1
    t = s[w:, w:] - s[:-w, w:] - s[w:, :-w] + s[:-w, :-w]
    return (t / (w * w))[:a.shape[0], :a.shape[1]]


def _erodi(m, volte=1):
    for _ in range(volte):
        m = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
    return m


def _dilata(m, volte=1):
    for _ in range(volte):
        m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    return m


def _massimo(a, k):
    """Massimo su una finestra quadrata di lato 2k+1 pixel."""
    out = a.copy()
    for s in range(1, k + 1):
        out = np.maximum(out, np.maximum(np.roll(a, s, 0), np.roll(a, -s, 0)))
    a2 = out.copy()
    for s in range(1, k + 1):
        out = np.maximum(out, np.maximum(np.roll(a2, s, 1), np.roll(a2, -s, 1)))
    return out


def _distanza_dal_bordo(m, massimo=40):
    """Per ogni pixel della macchia: quante erosioni regge (circa la distanza dal bordo, in pixel)."""
    d = np.zeros(m.shape, np.int16)
    cur = m.copy()
    for k in range(massimo):
        if not cur.any():
            break
        d[cur] = k + 1
        cur = _erodi(cur)
    return d


def _disegna_aree(elenco, ris=FOTO_RIS):
    """Maschera (riga 0 = nord) delle aree date, ognuna come lista di anelli: il primo è il contorno, gli altri buchi.
    Un'area con buchi si disegna in un ritaglio a parte: così il suo buco non cancella le aree vicine già disegnate."""
    n = int(2 * MEZZO / ris)
    tela = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(tela)
    out = None
    for anelli in elenco:
        anelli = [np.asarray(a, float).reshape(-1, 2) for a in anelli]
        anelli = [np.column_stack([a[:, 0] / ris, (2 * MEZZO - a[:, 1]) / ris]) for a in anelli if len(a) >= 3]
        if not anelli:
            continue
        if len(anelli) == 1:
            d.polygon([tuple(v) for v in anelli[0]], fill=1)
            continue
        if out is None:
            out = np.zeros((n, n), bool)
        c0, r0 = np.floor(anelli[0].min(axis=0)).astype(int) - 1
        c1, r1 = np.ceil(anelli[0].max(axis=0)).astype(int) + 1
        c0, r0, c1, r1 = max(c0, 0), max(r0, 0), min(c1, n), min(r1, n)
        if c1 <= c0 or r1 <= r0:
            continue
        pezzo = Image.new("L", (c1 - c0, r1 - r0), 0)
        dp = ImageDraw.Draw(pezzo)
        for k, a in enumerate(anelli):
            dp.polygon([(x - c0, y - r0) for x, y in a], fill=1 if k == 0 else 0)
        out[r0:r1, c0:c1] |= np.asarray(pezzo, bool)
    m = np.asarray(tela, bool)
    return m | out if out is not None else m


def _maschera_permessa(aree_suolo, anelli_edifici, coperture, ris=FOTO_RIS):
    """True dove un albero può avere il tronco: niente edifici (con 1 m di margine), coperture, strade, piazze...
    I buchi di un'area vietata (per esempio un isolato dentro un anello di strada) restano permessi."""
    vietato = _disegna_aree([a["r"] for a in aree_suolo if a["t"] not in SUOLO_CON_ALBERI_DA_FOTO], ris)
    vietato |= _disegna_aree([[a] for a in coperture], ris)
    m_ed = _dilata(_disegna_aree(anelli_edifici, ris), int(round(1.0 / ris)))
    return ~(vietato | m_ed)


def alberi_da_foto(alberi_esistenti, aree_suolo, anelli_edifici, coperture, diagnosi=None):
    """Alberi dei giardini e dei cortili trovati nelle foto di giugno 2018, confermati dalla foto dell'estate 2024.
    alberi_esistenti: la lista [x, y, h, tipo, origine] già pronta (censimento e generati): restano come sono.
    anelli_edifici: per ogni edificio la lista dei suoi anelli; coperture: anelli di tettoie, tende, gasometri.
    Ritorna nuovi alberi [x, y, h, 0, 2] (latifoglie: dall'alto le conifere non si riconoscono con sicurezza)."""
    ir = _griglia(FotoAerea("coto_ortofoto_ir_2018", WMS_ORTO, "ortofoto/orto2018ir_gb")).astype(np.float32)
    rgb = _griglia(FotoAerea("coto_ortofoto_2018", WMS_ORTO, "ortofoto/orto2018_gb")).astype(np.float32)
    agea = _griglia(FotoAerea("regp_agea_2024", AGEA_2024, "ortofoto/agea2024_gb")).astype(np.float32)
    ris = FOTO_RIS
    n = ir.shape[0]
    # 1. vegetazione dall'infrarosso (canali della foto: rosso = infrarosso, verde = rosso, blu = verde)
    nir, rosso = ir[..., 0], ir[..., 1]
    ndvi = (nir - rosso) / (nir + rosso + 1)
    veg = (ndvi > FOTO_NDVI) & (_media(nir, 1) > FOTO_IR_MIN)
    # 2. prato o chioma? Il prato è liscio: si tiene solo la vegetazione ruvida (scarto della luce su 2,5 m)
    k = int(round(1.25 / ris))
    ruvido = np.sqrt(np.maximum(_media(nir * nir, k) - _media(nir, k) ** 2, 0))
    ruvido = _media(ruvido, k)
    # aiuto della foto a colori: la chioma è più scura del prato al sole (luminosità sotto 140 su 255)
    lum = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    chioma = veg & (ruvido > FOTO_RUVIDO) & (_media(lum, 1) < 140)
    # 3. solo dove un albero può stare, e lontano dagli alberi che ci sono già
    permessa = _maschera_permessa(aree_suolo, anelli_edifici, coperture, ris)
    occupato = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(occupato)
    for x, y, h, _, _ in alberi_esistenti:
        rr = max(3.0, min(8.0, h * 0.35)) / ris
        d.ellipse([x / ris - rr, (2 * MEZZO - y) / ris - rr, x / ris + rr, (2 * MEZZO - y) / ris + rr], fill=1)
    occupato = np.asarray(occupato, bool)
    chioma = chioma & permessa & ~occupato
    # pulizia: via i fili sottili (siepi, bordi d'ombra), si chiudono i buchi piccoli dentro le chiome
    chioma = _dilata(_erodi(chioma, 2), 2)
    chioma = _erodi(_dilata(chioma, 1), 1) & permessa & ~occupato
    # 4. una chioma per ogni "cima" della distanza dal bordo; nei gruppi fitti più chiome una accanto all'altra
    esistenti = np.array([[a[0], a[1], min(7.0, max(1.8, a[2] * 0.27))] for a in alberi_esistenti] or [[-1e9, -1e9, 0]])
    agea_verde = _verde_agea(agea)
    nuovi, scartati_2024 = [], []
    resto = chioma.copy()
    rmin = FOTO_R_MIN / ris
    for giro in range(3):
        dist = _distanza_dal_bordo(resto)
        cime = (dist >= rmin) & (dist == _massimo(dist, 2))  # cime locali della distanza dal bordo
        jj, ii = np.nonzero(cime)
        if len(jj) == 0:
            break
        ordine = np.argsort(-dist[jj, ii], kind="stable")
        presi = np.zeros((0, 3))
        for t in ordine:
            j, i = jj[t], ii[t]
            r = dist[j, i] * ris
            x, y = (i + 0.5) * ris, 2 * MEZZO - (j + 0.5) * ris
            # due chiome nuove non si sovrappongono troppo; una nuova non si sovrappone a un albero che c'è già
            if len(presi) and (((presi[:, 0] - x) ** 2 + (presi[:, 1] - y) ** 2) < (0.9 * (r + presi[:, 2])) ** 2).any():
                continue
            ve = esistenti
            if (((ve[:, 0] - x) ** 2 + (ve[:, 1] - y) ** 2) < (0.8 * (r + ve[:, 2])) ** 2).any():
                continue
            presi = np.vstack([presi, [x, y, r]])
        if not len(presi):
            break
        esistenti = np.vstack([esistenti, presi])
        tolto = Image.new("L", (n, n), 0)
        dt = ImageDraw.Draw(tolto)
        for x, y, r in presi:
            # 5. conferma 2024: nella foto AGEA, almeno metà dei pixel di foglie in un cerchio grande come la chioma
            c0, r0 = x / ris, (2 * MEZZO - y) / ris
            quota = _quota_foglie(agea_verde, c0, r0, max(1.0, 0.7 * r) / ris, FOTO_AGEA_TOLLERANZA / ris)
            h = round(float(min(22.0, max(4.0, r / 0.27))), 1)
            voce = [round(x, 1), round(y, 1), h, 0, 2]
            (nuovi if quota >= FOTO_AGEA_VERDE else scartati_2024).append(voce)
            R = (r + 1.0) / ris
            dt.ellipse([c0 - R, r0 - R, c0 + R, r0 + R], fill=1)
        resto = resto & ~np.asarray(tolto, bool)
    if diagnosi is not None:
        diagnosi.update({"ir": ir, "rgb": rgb, "agea": agea, "veg": veg, "chioma": chioma, "permessa": permessa,
                         "ruvido": ruvido, "agea_verde": agea_verde, "scartati_2024": scartati_2024})
    print(f"alberi da foto aerea 2018: {len(nuovi)} aggiunti, {len(scartati_2024)} scartati perché non confermati nel 2024")
    return nuovi


def _quota_foglie(foglie, c0, r0, rr, toll):
    """La quota più alta di pixel di foglie in un cerchio di raggio rr (pixel), spostando il centro (c0, r0)
    di al massimo toll pixel, a passi di 2 pixel."""
    n = foglie.shape[0]
    m = int(np.ceil(rr + toll)) + 1
    a0, a1 = int(max(0, r0 - m)), int(min(n, r0 + m + 1))
    b0, b1 = int(max(0, c0 - m)), int(min(n, c0 + m + 1))
    pezzo = foglie[a0:a1, b0:b1]
    yy, xx = np.mgrid[a0:a1, b0:b1]
    meglio = 0.0
    passi = np.arange(-int(toll), int(toll) + 1, 2)
    for dy in passi:
        for dx in passi:
            if dx * dx + dy * dy > toll * toll:
                continue
            dentro = (xx + 0.5 - c0 - dx) ** 2 + (yy + 0.5 - r0 - dy) ** 2 <= rr * rr
            if dentro.any():
                meglio = max(meglio, float(pezzo[dentro].mean()))
    return meglio


def _anelli_coperture(tettoie_g, tende, gasometri):
    """Tettoie, tende e gasometri come elenco di anelli (dal formato di area.json), per la maschera degli alberi."""
    out = [r for t in tettoie_g for r in t["r"]] + [t["r"] for t in tende]
    giro = np.linspace(0, 2 * np.pi, 24, endpoint=False)
    for g in gasometri:
        out.append(np.column_stack([g["c"][0] + g["r"] * np.cos(giro), g["c"][1] + g["r"] * np.sin(giro)]))
    return out


CREDITO_ALBERI = ("Alberi: censimento Alberate del Comune di Torino, CC BY 4.0; nei boschi e nei giardini alberati "
                  "gli alberi sono generati; nei giardini, nei cortili e lungo le strade alberi trovati nella foto aerea del Comune di "
                  "Torino del giugno 2018 (CC BY 4.0, a colori e a infrarosso) e confermati nella foto AGEA 2024 della "
                  "Regione Piemonte (CC BY 4.0): posizione e grandezza dalla chioma, specie e altezza stimate")


CREDITO_FERMATE = ("Fermate, nomi, linee e percorsi dei tram: Data source: GTT S.p.A. – Gruppo Torinese Trasporti (www.gtt.to.it), uso non "
                   "commerciale; pensiline dalla Carta tecnica del Comune di Torino; banchine e lato della strada da "
                   "© OpenStreetMap contributors (ODbL)")


# ------------------------------------------------------------ alberi lungo le strade (17/11/2026)
# Chiome della foto aerea di giugno 2018 su strade, marciapiedi, piazze e rive, senza albero del censimento entro 6 m e
# confermate nella foto AGEA 2024: misura del 16/11 (ricerca/alberi_viali_16-11.md, elenco "mancanti" in
# ricerca/alberi_viali_mancanti_16-11.json). Si tengono solo quelle con raggio di almeno 3 m (decisione del 16/11,
# note di progetto), guardate una a una sulla foto il 17/11 (ricerca/fermate_alberi_17-11.md): via quelle che sono
# chiaramente pezzi di chiome già presenti o cespugli. Ognuna: E, N (UTM 32N assoluto dal 23/11/2026, prima metri locali del
# centro; scripts/mondo.py), raggio della chioma in metri.
# Escono con il quinto numero = 3 ("da foto, lungo le strade") e l'altezza stimata come in alberi_da_foto().
# 59 chiome con raggio >= 3 m, 49 tenute; le 10 scartate (pezzi di chiome già presenti, una chioma divisa in due,
# un cespuglio sulla spiaggia, chiome sparite nella foto del 2024) sono elencate nel resoconto.
ALBERI_VIALI = [
    (397808.8, 4991827.2, 3.5), (397119.8, 4990214.2, 5.5), (397218.8, 4990336.8, 3.5), (397406.2, 4990578.2, 6.5), (397407.2, 4990605.8, 3.5), (397421.2, 4991817.8, 5.5),
    (397654.2, 4991681.8, 3.0), (397707.8, 4991690.8, 4.5), (397726.8, 4991662.8, 4.5), (397760.8, 4991644.2, 3.0), (397795.2, 4991627.2, 6.0), (397881.2, 4991580.8, 3.5),
    (397110.2, 4991699.8, 5.0), (397202.2, 4991620.8, 3.0), (397322.8, 4991412.2, 5.0), (397349.8, 4991378.2, 5.0), (397527.8, 4991078.8, 3.5), (397868.2, 4992168.2, 4.5),
    (397494.8, 4991960.2, 3.0), (397508.2, 4991967.2, 3.0), (397517.2, 4991971.8, 3.0), (397526.8, 4991977.2, 3.0), (397533.2, 4991981.2, 3.0), (397539.8, 4991985.2, 3.5),
    (397551.2, 4991993.2, 4.5), (397572.2, 4992006.8, 3.0), (397845.2, 4992105.2, 4.0), (397897.2, 4992113.2, 6.5), (396045.2, 4990926.2, 7.0), (397475.2, 4990745.2, 4.5),
    (397148.8, 4992053.8, 3.0), (397165.2, 4992040.8, 4.5), (397449.2, 4991979.2, 4.0), (397574.2, 4992054.2, 3.0), (397638.2, 4992084.8, 3.0), (397728.8, 4992124.8, 3.0),
    (397736.8, 4992120.2, 3.0), (397818.8, 4992139.8, 4.0), (397878.2, 4992150.8, 4.0), (396683.2, 4990893.2, 3.5), (397833.2, 4990479.2, 4.5), (397448.8, 4990292.8, 3.0),
    (397840.8, 4990799.8, 3.5), (397534.2, 4990504.2, 4.0), (397539.8, 4990512.2, 3.0), (397543.8, 4990472.8, 3.0), (396934.2, 4990210.2, 3.0), (396936.2, 4990241.2, 5.5),
    (396936.8, 4990223.8, 10.0),
]


def alberi_viali():
    """Alberi lungo le strade, dalla lista ALBERI_VIALI: [x, y, h, 0, 3] (latifoglie, come quelli da foto)."""
    out = [[round(p[0], 1), round(p[1], 1), round(float(min(22.0, max(4.0, r / 0.27))), 1), 0, 3]
           for E, N, r in ALBERI_VIALI if (p := punto_locale(E, N)) is not None]  # solo quelli dentro quest'area
    print(f"alberi lungo le strade (da foto): {len(out)} su {len(ALBERI_VIALI)} della lista")
    return out


def solo_fermate_e_alberi_viali():
    """Rifà solo le fermate (posto, pensiline, nomi e linee) e gli alberi lungo le strade dentro l'area.json che c'è,
    senza toccare il resto: edifici e loro ordine (da cui dipendono i colori dei muri), binari, gli altri alberi.
    Serve perché sul PC di Lorenzo manca shapely e un giro completo rifarebbe i tetti senza falde (17/11/2026).
    Uso: prepara_dati.py --solo-fermate-alberi-viali"""
    with open(USCITA, encoding="utf-8") as f:
        d = json.load(f)
    prima = {k: json.dumps(d[k]) for k in d if k not in ("strade", "alberi", "crediti")}
    binari_prima = json.dumps(d["strade"]["binari"])
    griglia = strade.Griglia(d["suolo"], d["lato"])
    osm = strade.Osm(strade.carica_osm(GREZZI, NOME_AREA, E0, N0, E1, N1), E0, N0)
    elenco = gtt.fermate_area(GREZZI, E0, N0, 2 * MEZZO, strade.SCARTO_OSM)
    edifici_ = [np.array(e["r"][0], float).reshape(-1, 2) for e in d["edifici"]]
    fe, pe, info = strade.fermate(osm, griglia, d["strade"]["binari"], tettoie(), elenco, edifici_)
    d["strade"]["fermate"], d["strade"]["pensiline"], d["strade"]["fermate_info"] = fe, pe, info
    d["alberi"] = [a for a in d["alberi"] if a[4] != 3] + alberi_viali()
    crediti = []
    for c in d["crediti"]:
        if c.startswith("Fermate"):
            c = CREDITO_FERMATE
        elif c.startswith("Alberi:"):
            c = CREDITO_ALBERI
        crediti.append(c)
    d["crediti"] = crediti
    assert all(json.dumps(d[k]) == v for k, v in prima.items()), "cambiato qualcosa che non doveva cambiare"
    assert json.dumps(d["strade"]["binari"]) == binari_prima
    scrivi(d)


def solo_binari():
    """Rifà solo i binari e quello che dipende dai binari, dentro l'area.json che c'è, senza toccare il resto (17/11/2026):
    i binari (tagliati sul bordo, con i passaggi sotto i palazzi), le traversine, le fermate (con pensiline, nomi e linee:
    il posto del palo dipende dalla distanza dal binario) e la rete dei binari (strade.rete_tram). Tutto il resto resta
    identico: edifici e loro ordine, alberi, suolo, cordoli, strisce, mezzerie, semafori, lampioni, auto.
    Serve perché sul PC di Lorenzo manca shapely e un giro completo rifarebbe i tetti senza falde.
    Uso: prepara_dati.py --solo-binari"""
    with open(USCITA, encoding="utf-8") as f:
        d = json.load(f)
    toccati = ("binari", "traversine", "fermate", "pensiline", "fermate_info", "rete_tram")
    prima = {k: json.dumps(d[k]) for k in d if k not in ("strade", "crediti")}
    prima_strade = {k: json.dumps(v) for k, v in d["strade"].items() if k not in toccati}
    lato = d["lato"]
    griglia = strade.Griglia(d["suolo"], lato)
    osm = strade.Osm(strade.carica_osm(GREZZI, NOME_AREA, E0, N0, E1, N1), E0, N0)
    percorsi = gtt.percorsi_tram(GREZZI, E0, N0, strade.SCARTO_OSM)
    binari_, info = strade.binari_con_info(osm, lato, percorsi)
    elenco = gtt.fermate_area(GREZZI, E0, N0, 2 * MEZZO, strade.SCARTO_OSM)
    edifici_ = [np.array(e["r"][0], float).reshape(-1, 2) for e in d["edifici"]]
    fe, pe, info_f = strade.fermate(osm, griglia, binari_, tettoie(), elenco, edifici_)
    s = d["strade"]
    s["binari"], s["fermate"], s["pensiline"], s["fermate_info"] = binari_, fe, pe, info_f
    s["traversine"] = strade.traversine(binari_, griglia)
    s["rete_tram"] = strade.rete_tram(binari_, info, percorsi, lato)
    d["crediti"] = [CREDITO_FERMATE if c.startswith("Fermate") else c for c in d["crediti"]]
    assert all(json.dumps(d[k]) == v for k, v in prima.items()), "cambiato qualcosa che non doveva cambiare"
    assert all(json.dumps(s[k]) == v for k, v in prima_strade.items()), "cambiato qualcosa delle strade che non doveva"
    scrivi(d)


def solo_alberi_da_foto():
    """Rifà solo gli alberi da foto dentro l'area.json che c'è già, senza toccare il resto (edifici e loro ordine
    compresi): via quelli vecchi con origine 2, dentro quelli nuovi. Uso: prepara_dati.py --solo-alberi-foto"""
    with open(USCITA, encoding="utf-8") as f:
        d = json.load(f)
    prima = len(d["edifici"])
    alberi_ok = [a for a in d["alberi"] if a[4] != 2]
    anelli = [[np.array(r).reshape(-1, 2) for r in e["r"]] for e in d["edifici"]]
    nuovi = alberi_da_foto(alberi_ok, d["suolo"], anelli, _anelli_coperture(d["tettoie"], d["tende"], d["gasometri"]))
    d["alberi"] = alberi_ok + nuovi
    d["crediti"] = [CREDITO_ALBERI if c.startswith("Alberi:") else c for c in d["crediti"]]
    assert len(d["edifici"]) == prima
    scrivi(d)


def _verde_agea(agea):
    """Pixel di foglie nella foto AGEA 2024 (solo colori, senza infrarosso): verdi, o rosso-viola scuri."""
    R, G, B = agea[..., 0], agea[..., 1], agea[..., 2]
    eccesso = (2 * G - R - B) / (R + G + B + 1)
    verde = (eccesso > 0.05) & (G > R)
    # foglie rosse o viola (faggio rosso, pruno rosso): rosso sopra il verde, blu sopra il verde, scuro.
    # Le tegole sono rosse ma più chiare e con il blu ben sotto il verde; l'ombra ha il blu sopra il rosso.
    viola = (R > G + 15) & (B > G - 12) & (R > B) & ((R + G + B) / 3 < 110)
    return verde | viola


# ------------------------------------------------------------ uscita
def json_edifici(elenco):
    out = []
    for e in elenco:
        r = e["attr"]
        voce = {
            "b": round(e["base"], 2),
            "g": round(e["gronda"], 2),
            "p": piani(r["NUM_PIANI"]),
            "r": [[round(float(v), 1) for v in a.ravel()] for a in e["anelli"]],
            "w": ["".join(str(x) for x in w) for w in e["pesi"]],
        }
        if e["rgb"]:
            voce["c"] = e["rgb"]
        uso = r["CAT_USO"]
        descr = r["DESCRIZ"]
        if descr in ("chiesa", "campanile", "castello", "sinagoga", "capannone", "palazzo a torre, grattacielo"):
            voce["d"] = descr
        elif uso and uso not in ("residenziale", "non conosciuto"):
            voce["d"] = uso.split(" - ")[0]
        ep = r["EPOCA_COST"]
        if ep and ep[0].isdigit():
            voce["e"] = int(ep[:4])
        if r["VAL_STORIC"] == "monumentale":
            voce["m"] = 1
        if r["NOME"]:
            voce["n"] = r["NOME"].strip()
        if e.get("minore"):
            voce["a"] = 1  # edificio minore (garage, basso fabbricato...): altezza spesso stimata a 3 m
        if NUOVI:
            # seme stabile: dall'id della forma nella carta tecnica (uguale in ogni ritaglio), mai dall'ordine nell'elenco
            voce["s"] = e["s_forzato"] if "s_forzato" in e else semi.seme_intero("edificio_minore" if e.get("minore") else "edificio", e["idx"])
        if e["falde"]:
            # ogni falda: lista di anelli (il primo è il contorno, gli altri buchi) di [x, y, dz]
            voce["f"] = [[[[round(float(x), 1), round(float(y), 1), round(float(z), 1)]
                           for (x, y), z in zip(xy, dz)] for xy, dz in f["anelli"]] for f in e["falde"]]
        if e.get("timpani"):
            voce["t"] = e["timpani"]
        out.append(voce)
    return out


def main():
    os.makedirs(os.path.dirname(USCITA), exist_ok=True)
    terreno = Terreno()
    foto = FotoAerea()
    elenco = edifici(terreno, foto)
    timpani(elenco)
    aree = suolo()
    tettoie_g, tende, gasometri = coperture(terreno, foto, elenco)
    risultato = {
        "nome": "Torino centro - seconda prova" if not NUOVI else f"Torino quadrato {E0}_{N0}_{2 * MEZZO}",
        "origine_utm32": [E0, N0],
        "lato": 2 * MEZZO,
        "terreno": terreno.json(),
        "edifici": json_edifici(elenco),
        "suolo": aree,
        "ponti": ponti(terreno),
        "portici": portici(),
        "alberi": [],  # sotto: censimento, generati e da foto aerea 2018
        "strade": strade.prepara(aree, GREZZI, NOME_AREA, E0, N0, E1, N1, 2 * MEZZO, tettoie(),
                                 [e["anelli"][0] for e in elenco]),
        # 14/11/2026: tettoie da 60 m2 in su (su pilastri), tende sui campi da tennis, gasometri (web/main.js le disegna)
        "tettoie": tettoie_g,
        "tende": tende,
        "gasometri": gasometri,
        "crediti": [
            "Edifici, strade, marciapiedi, verde, acqua: Carta tecnica del Comune di Torino, CC BY 4.0",
            "Strisce pedonali, semafori, lampioni, binari: © OpenStreetMap contributors, ODbL",
            CREDITO_FERMATE,
            "Generati, non misurati: auto parcheggiate, linee di mezzeria, traversine dei binari, pensiline senza forma nella carta",
            "Tetti: forma calcolata da una pianta semplificata (non misurata); colori dalla foto aerea 2023 del Comune di Torino, CC BY 4.0",
            "Tettoie, tende sui campi da tennis, gasometri: forma dalla Carta tecnica del Comune di Torino e dalla foto aerea 2023; altezze e pilastri stimati, non misurati (riscontro per tende e gasometri: BDTRE della Regione Piemonte)",
            CREDITO_ALBERI,
            "Terreno: Regione Piemonte, DTM 5 m ICE 2009-2011, CC BY 4.0",
        ],
    }
    alb = alberi(terreno, aree, elenco)
    alb += alberi_da_foto(alb, aree, [e["anelli"] for e in elenco], _anelli_coperture(tettoie_g, tende, gasometri))
    alb += alberi_viali()
    alb += alberi_piccoli_lista()  # 23/11/2026: prima solo con --solo-alberi-piccoli, e il giro completo li perdeva
    if NUOVI:
        # sesto numero di ogni albero = seme stabile, dalla cella assoluta di 1 m (web/main.js lo legge come a[5])
        alb = [list(a) + [semi.seme_intero("albero", *semi.cella(E0, N0, a[0], a[1], 1.0))] for a in alb]
        for t in tettoie_g:
            t["s"] = semi.seme_intero("tettoia", *semi.cella(E0, N0, t["r"][0][0], t["r"][0][1], 1.0))
    risultato["alberi"] = alb
    scrivi(risultato)
    return elenco


def scrivi(risultato):
    testo = json.dumps(risultato, separators=(",", ":"))
    with open(USCITA, "w", encoding="utf-8") as f:
        f.write(testo)
    # versione compressa: il browser la scompatta da sé (DecompressionStream)
    with gzip.open(USCITA + ".gz", "wb", compresslevel=9) as f:
        f.write(testo.encode("utf-8"))
    print(f"scritto {USCITA} ({os.path.getsize(USCITA) // 1024} KB, compresso {os.path.getsize(USCITA + '.gz') // 1024} KB)")


# ------------------------------------------------------------ arredi di strada da Mapillary (21/11/2026)
def _impronte(d):
    """Un'impronta (sha256, primi 16 caratteri) per ogni chiave di area.json e per ogni chiave di "strade"."""
    import hashlib

    def imp(v):
        return hashlib.sha256(json.dumps(v, separators=(",", ":"), sort_keys=True).encode("utf-8")).hexdigest()[:16]
    out = {k: imp(v) for k, v in d.items() if k != "strade"}
    out.update({"strade." + k: imp(v) for k, v in d["strade"].items()})
    return out


def _copia_prima(nome):
    """Copia area.json e area.json.gz in archivio/<oggi>_<nome>/, una volta sola: una copia che c'è già non si sovrascrive
    (se no un secondo giro nello stesso giorno metterebbe il "dopo" al posto del "prima")."""
    import shutil
    cartella = os.path.join(PROGETTO, "archivio", time.strftime("%Y-%m-%d") + "_" + nome)
    os.makedirs(cartella, exist_ok=True)
    for f in (USCITA, USCITA + ".gz"):
        arrivo = os.path.join(cartella, os.path.basename(f))
        if os.path.exists(f) and not os.path.exists(arrivo):
            shutil.copy2(f, arrivo)
            print("copia di prima:", arrivo)
    return cartella


def solo_arredi(togli=False):
    """Aggiunge (o rifà) solo la chiave nuova strade.arredi dentro l'area.json che c'è (regole e conti:
    scripts/mapillary/arredi.py, ricerca/blocco_21-11/dati_arredi_alberi.md). Lorenzo, 21/11/2026: «citazione omessa».
    Quindi in area.json entrano solo gli arredi di OpenStreetMap che la mappa non disegna ancora (oggi nessuno) e la scritta
    mapillary_acceso: false; gli arredi di Mapillary (posizione indicativa) vanno nel file a parte
    web/data/arredi_mapillary.json, che la pagina non scarica finché nessuno li accende.
    Tutto il resto resta identico, e il programma si ferma con un errore se non è così: ogni altra chiave, e dentro "strade"
    ogni altra voce (i 165 lampioni di strade.lampioni restano dove sono). I crediti restano senza la riga di Mapillary
    (sta nel file a parte, campo "credito": si aggiunge se si accende).
    Prima copia area.json e area.json.gz in archivio/<oggi>_dati_prima_arredi/. Con togli=True toglie la chiave
    (il file a parte resta dov'è: non si cancella niente).
    Il giro completo (main) NON fa gli arredi: dopo un giro completo si rilancia questo comando.
    Uso: prepara_dati.py --solo-arredi   |   prepara_dati.py --togli-arredi"""
    sys.path.insert(0, os.path.join(QUI, "mapillary"))
    import arredi as modulo_arredi
    with open(USCITA, encoding="utf-8") as f:
        d = json.load(f)
    peso_prima, peso_gz_prima = os.path.getsize(USCITA), os.path.getsize(USCITA + ".gz")
    _copia_prima("dati_prima_arredi")
    prima = _impronte(d)
    crediti_prima = [c for c in d["crediti"] if "Mapillary" not in c]
    d["crediti"] = crediti_prima  # Mapillary è spento: la sua riga non sta nei crediti
    byte_mapillary = None
    if togli:
        d["strade"].pop("arredi", None)
    else:
        d["strade"]["arredi"], mapillary, _ = modulo_arredi.prepara(d)
        byte_mapillary = modulo_arredi.scrivi_mapillary(mapillary)
        print(f"scritto {modulo_arredi.FILE_MAPILLARY}: {byte_mapillary[0]} byte ({byte_mapillary[1]} se compresso)")
    dopo = _impronte(d)
    cambiate = sorted(k for k in set(prima) | set(dopo) if prima.get(k) != dopo.get(k))
    assert set(cambiate) <= {"strade.arredi", "crediti"}, f"cambiato qualcosa che non doveva cambiare: {cambiate}"
    assert [c for c in d["crediti"] if "Mapillary" not in c] == crediti_prima, "cambiate le altre righe dei crediti"
    scrivi(d)
    with open(USCITA, encoding="utf-8") as f:
        riletto = _impronte(json.load(f))
    assert riletto == dopo, "il file scritto non è quello preparato"
    with gzip.open(USCITA + ".gz", "rb") as f:
        assert _impronte(json.loads(f.read().decode("utf-8"))) == dopo, "il file .gz non ha gli stessi dati"
    peso, peso_gz = os.path.getsize(USCITA), os.path.getsize(USCITA + ".gz")
    esito = {"quando": time.strftime("%d/%m/%Y %H:%M"), "comando": "--togli-arredi" if togli else "--solo-arredi",
             "chiavi_controllate": len(set(prima) | set(dopo)), "chiavi_cambiate": cambiate,
             "chiavi_identiche": len([k for k in prima if prima.get(k) == dopo.get(k)]),
             "byte_prima": peso_prima, "byte_dopo": peso, "byte_gz_prima": peso_gz_prima, "byte_gz_dopo": peso_gz,
             "arredi_mapillary_json_byte_e_compresso": byte_mapillary,
             "impronte_prima": prima, "impronte_dopo": dopo}
    with open(os.path.join(PROGETTO, "dati", "mapillary", "_arredi_impronte.json"), "w", encoding="utf-8") as f:
        json.dump(esito, f, ensure_ascii=False, indent=1)
    print(f"chiavi controllate: {esito['chiavi_controllate']}, identiche: {esito['chiavi_identiche']}, cambiate: {cambiate}")
    print(f"area.json: da {peso_prima} a {peso} byte ({peso - peso_prima:+d}); .gz: da {peso_gz_prima} a {peso_gz} byte ({peso_gz - peso_gz_prima:+d})")


# ------------------------------------------------------------ alberi piccoli lungo le strade (21/11/2026)
# Le 117 chiome con raggio sotto 3 m della misura del 16/11 (ricerca/alberi_viali_mancanti_16-11.json). Regole scritte prima
# di guardare (ricerca/blocco_21-11/dati_arredi_alberi.md): 59 fuori senza guardarle (53 su rive e spiagge, 5 doppie, 1 con
# un albero già sulla mappa a meno di 4 m), 58 guardate una a una sulla foto di giugno 2018 e sulla AGEA 2024
# (foto/2026-11-21_arredi/alberi_piccoli_*.png). Sicure solo 5: le altre sono bordi di chiome già disegnate, asfalto o dubbie.
# Ognuna: E, N (UTM 32N assoluto dal 23/11/2026, prima metri locali del centro), raggio della chioma in metri. Quinto numero = 4 ("da foto, lungo le strade, chioma piccola").
ALBERI_VIALI_PICCOLI = [
    (397226.2, 4991564.2, 2.5),  # n.32 Corso San Maurizio, spartitraffico: in testa a una fila di alberi del censimento
    (397243.8, 4991532.8, 2.0),  # n.33 Corso San Maurizio, striscia verde lungo il tram
    (396690.8, 4990897.8, 2.5),    # n.96 Via Accademia Albertina: una delle chiome tonde del gruppo (la mappa ne aveva una)
    (397733.8, 4991242.8, 2.0),  # n.103 Via Napione
    (397090.8, 4990998.2, 2.5),   # n.106 Via Maria Vittoria
]


def alberi_piccoli_lista():
    """I 5 alberi piccoli lungo le strade di ALBERI_VIALI_PICCOLI dentro quest'area: [x, y, h, 0, 4] (origine 4)."""
    return [[round(p[0], 1), round(p[1], 1), round(float(min(22.0, max(4.0, r / 0.27))), 1), 0, 4]
            for E, N, r in ALBERI_VIALI_PICCOLI if (p := punto_locale(E, N)) is not None]


def solo_alberi_piccoli(togli=False):
    """Aggiunge (o rifà) solo gli alberi piccoli lungo le strade dentro l'area.json che c'è: via quelli con origine 4, dentro
    quelli di ALBERI_VIALI_PICCOLI, in fondo all'elenco. Gli altri alberi restano identici e nello stesso ordine, come ogni
    altra chiave: se no il programma si ferma. Prima copia area.json in archivio/<oggi>_dati_prima_alberi_piccoli/.
    Il giro completo (main) li fa anch'esso dal 23/11/2026 (alberi_piccoli_lista), nello stesso ordine.
    Uso: prepara_dati.py --solo-alberi-piccoli   |   prepara_dati.py --togli-alberi-piccoli"""
    with open(USCITA, encoding="utf-8") as f:
        d = json.load(f)
    _copia_prima("dati_prima_alberi_piccoli")
    prima = _impronte(d)
    altri = [a for a in d["alberi"] if a[4] != 4]
    altri_prima = json.dumps(altri)
    nuovi = [] if togli else alberi_piccoli_lista()
    d["alberi"] = altri + nuovi
    dopo = _impronte(d)
    cambiate = sorted(k for k in set(prima) | set(dopo) if prima.get(k) != dopo.get(k))
    assert set(cambiate) <= {"alberi"}, f"cambiato qualcosa che non doveva cambiare: {cambiate}"
    assert json.dumps(d["alberi"][:len(altri)]) == altri_prima, "cambiati gli alberi di prima"
    scrivi(d)
    with open(USCITA, encoding="utf-8") as f:
        assert _impronte(json.load(f)) == dopo, "il file scritto non è quello preparato"
    print(f"alberi: {len(altri)} di prima (identici, stesso ordine) + {len(nuovi)} piccoli lungo le strade = {len(d['alberi'])}; "
          f"chiavi cambiate: {cambiate}")


def solo_scarico():
    """Scarica (se mancano) tutti i dati grezzi che il giro completo di quest'area usa, senza calcolare niente: terreno, foto
    aerea 2023, foto 2018 a colori e a infrarosso, foto AGEA 2024, OpenStreetMap. La carta tecnica, il censimento degli alberi e
    il GTFS delle linee ci sono già per tutta Torino. Uso: prepara_dati.py --area=E,N,LATO --solo-scarico (23/11/2026)."""
    Terreno()
    FotoAerea()
    FotoAerea("coto_ortofoto_ir_2018", WMS_ORTO, "ortofoto/orto2018ir_gb")
    FotoAerea("coto_ortofoto_2018", WMS_ORTO, "ortofoto/orto2018_gb")
    FotoAerea("regp_agea_2024", AGEA_2024, "ortofoto/agea2024_gb")
    strade.carica_osm(GREZZI, NOME_AREA, E0, N0, E1, N1)
    print("scarico finito per", NOME_AREA)


if __name__ == "__main__":
    if "--solo-scarico" in sys.argv:
        solo_scarico()
    elif "--solo-arredi" in sys.argv or "--togli-arredi" in sys.argv:
        solo_arredi(togli="--togli-arredi" in sys.argv)
    elif "--solo-alberi-piccoli" in sys.argv or "--togli-alberi-piccoli" in sys.argv:
        solo_alberi_piccoli(togli="--togli-alberi-piccoli" in sys.argv)
    elif "--solo-alberi-foto" in sys.argv:
        solo_alberi_da_foto()
    elif "--solo-fermate-alberi-viali" in sys.argv:
        solo_fermate_e_alberi_viali()
    elif "--solo-binari" in sys.argv:
        solo_binari()
    else:
        main()
