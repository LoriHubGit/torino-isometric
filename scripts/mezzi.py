"""Tram e pullman che girano per la città, dagli orari di GTT (GTFS statico). 12/12/2026.

Cosa fa: per un giorno feriale tipo (di base mercoledì 16/12/2026) prende le corse di tram (route_type 0) e bus (3) che
passano per i quadrati costruiti e scrive i dati per la pagina (web/mezzi.js). Niente "ponte" e niente account: solo il
file pubblico degli orari. Le posizioni sono SIMULATE dagli orari, non sono i mezzi veri.

Come ragiona (in metri del "mondo": est e nord dall'angolo sud-ovest del centro, con lo stesso piccolo spostamento di
OpenStreetMap usato per le fermate, scripts/gtt.py):
- ogni corsa ha un PERCORSO (shape del GTFS) e gli orari alle fermate. Si trasformano in un profilo "metri percorsi lungo
  il percorso -> secondi dalla partenza", che ha un tratto piatto a ogni fermata (il mezzo si ferma). Dove un orario ha
  arrivo uguale a partenza si mette una sosta di 12 secondi (l'orario è il momento in cui passa, la sosta è nostra);
- i tram si appoggiano ai binari che ci sono già nei quadrati (strade.binari e strade.rete_tram): una ricerca del cammino
  più corto sulla rete dei binari, che costa di più se si allontana dal percorso GTFS, se va contromano rispetto alla linea
  o se usa un binario che quella linea non usa. Dove i binari non ci sono (fuori dai quadrati o mancanti) resta il percorso GTFS;
- i bus seguono il percorso GTFS spostato di 2 m a destra (guidano a destra, il percorso sta sulla mezzeria);
- corse con lo stesso percorso, linea, capolinea e profilo (arrotondato a 10 s e 5 m) sono un "pattern": si salva il
  profilo una volta e l'elenco degli orari di partenza;
- la geometria è divisa per blocco da 4 km (web/data/mezzi/g_<est>_<nord>.json, blocchi da 4 km), il resto (profili, partenze) è in un file
  solo (web/data/mezzi/corse.json). Ognuno anche in .gz; scripts/impacchetta.py fa la versione per claude.ai.

Uso: python -X utf8 scripts/mezzi.py [--data AAAAMMGG] [--prova]
Crediti: Data source: GTT S.p.A. - Gruppo Torinese Trasporti (www.gtt.to.it), solo uso non commerciale.
"""
import argparse
import bisect
import collections
import csv
import glob
import gzip
import heapq
import io
import json
import math
import pathlib
import pickle
import sys
import time
import zipfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from utm import ll2utm  # noqa: E402

R = pathlib.Path(__file__).resolve().parent.parent
WEB = R / 'docs' / 'data'
ORIGINE = (395910, 4990205)
SCARTO = (-0.2, 0.65)   # lo stesso di strade.SCARTO_OSM
CELLA = 1000
SOSTA = 12              # secondi di sosta a una fermata quando l'orario dice arrivo = partenza
Q_T, Q_S = 10, 5        # arrotondamenti del profilo: secondi e metri
VMAX = 18.0            # m/s, velocità massima ammessa tra due fermate (65 km/h)
DESTRA = 2.0            # metri di spostamento a destra dei bus
TIPO = {'0': 0, '3': 1}  # tram, bus (route_type GTFS; 1 = metro e 7 = funicolare si lasciano)


def log(*a):
    print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)


T0 = time.time()


def tab(z, nome):
    with z.open(nome) as f:
        yield from csv.DictReader(io.TextIOWrapper(f, encoding='utf-8-sig'))


def ora(s):
    h, m, sec = s.split(':')
    return int(h) * 3600 + int(m) * 60 + int(sec)


def mondo(lat, lon):
    e, n = ll2utm(float(lat), float(lon))
    return e - ORIGINE[0] + SCARTO[0], n - ORIGINE[1] + SCARTO[1]


# ------------------------------------------------------------------ quali quadrati ci sono
def celle_coperte():
    """Quadrati da 1 km costruiti: il centro (2 km = 4 celle) più l'elenco. Cella = (colonna, riga) dall'angolo sud-ovest del centro."""
    c = {(0, 0), (1, 0), (0, 1), (1, 1)}
    elenco = json.load(open(WEB / 'quadrati' / 'elenco.json', encoding='utf-8'))
    for e in elenco['quadrati']:
        o = e['origine']
        c.add(((o[0] - ORIGINE[0]) // CELLA, (o[1] - ORIGINE[1]) // CELLA))
    return c


# ------------------------------------------------------------------ binari dei quadrati
def carica_binari():
    """Tutti i binari come polilinee in metri del mondo, con le linee che li usano (strade.rete_tram) per ogni punto.
    Torna una lista di (punti [(x, y)], linee_per_segmento [dict nome -> verso o None])."""
    file = [(WEB / 'area.json', 0, 0)]
    elenco = json.load(open(WEB / 'quadrati' / 'elenco.json', encoding='utf-8'))
    for e in elenco['quadrati']:
        o = e['origine']
        file.append((WEB / 'quadrati' / e['file'], o[0] - ORIGINE[0], o[1] - ORIGINE[1]))
    out = []
    for f, sx, sy in file:
        d = json.load(open(f, encoding='utf-8'))
        S = d['strade']
        rete = S.get('rete_tram') or {}
        tratti = {t['b']: t for t in rete.get('tratti', [])}
        for b, p in enumerate(S.get('binari', [])):
            pts = [(p[i] + sx, p[i + 1] + sy) for i in range(0, len(p) - 1, 2)]
            if len(pts) < 2:
                continue
            t = tratti.get(b)
            # lunghezze cumulate per trovare l'arco giusto
            cum = [0.0]
            for a, c in zip(pts, pts[1:]):
                cum.append(cum[-1] + math.hypot(c[0] - a[0], c[1] - a[1]))
            seg = []
            for k in range(len(pts) - 1):
                m = (cum[k] + cum[k + 1]) / 2
                linee = {}
                if t:
                    archi = t.get('archi') or []
                    lista = None
                    for a in archi:
                        if a[2] - 0.5 <= m <= a[3] + 0.5:
                            lista = a[4]
                            break
                    if lista is None:
                        lista = t.get('linee') or []
                    for nome, verso in lista:
                        linee[nome] = verso
                seg.append(linee)
            out.append((pts, seg))
    return out


class Rete:
    """Grafo dei binari: nodi = punti (fusi entro 0,8 m), archi orientati con le linee che li usano."""

    def __init__(self, binari):
        self.xy = []
        self.adj = []   # nodo -> lista di (nodo, lunghezza, linee {nome: verso}, +1 avanti o -1 indietro)
        self.griglia = collections.defaultdict(list)
        for pts, seg in binari:
            # si infittisce ogni 4 m, così gli innesti si trovano sui punti
            fit, fseg = [pts[0]], []
            for k in range(len(pts) - 1):
                (ax, ay), (bx, by) = pts[k], pts[k + 1]
                n = max(1, int(math.hypot(bx - ax, by - ay) // 4 + 1))
                for i in range(1, n + 1):
                    fit.append((ax + (bx - ax) * i / n, ay + (by - ay) * i / n))
                    fseg.append(seg[k])
            ids = [self.nodo(x, y) for x, y in fit]
            for i, linee in enumerate(fseg):
                a, b = ids[i], ids[i + 1]
                if a == b:
                    continue
                L = math.hypot(self.xy[a][0] - self.xy[b][0], self.xy[a][1] - self.xy[b][1])
                self.adj[a].append((b, L, linee, 1))
                self.adj[b].append((a, L, linee, -1))
        # innesti: la fine di un binario (nodo con un solo vicino) si attacca al punto più vicino di un altro binario entro 3 m
        n0 = len(self.xy)
        for a in range(n0):
            if len({v[0] for v in self.adj[a]}) != 1:
                continue
            x, y = self.xy[a]
            meglio = None
            vicini = {v[0] for v in self.adj[a]}
            vic2 = set(vicini)
            for v in vicini:
                vic2 |= {w[0] for w in self.adj[v]}
            for b in self.vicini(x, y, 3.0):
                if b == a or b in vic2:
                    continue   # niente attacco alla stessa fila di punti
                d = math.hypot(self.xy[b][0] - x, self.xy[b][1] - y)
                if meglio is None or d < meglio[0]:
                    meglio = (d, b)
            if meglio and meglio[0] > 0.01:
                b = meglio[1]
                L = meglio[0]
                self.adj[a].append((b, L, {}, 1))
                self.adj[b].append((a, L, {}, -1))
        log(f'rete binari: {len(self.xy)} nodi, {sum(len(v) for v in self.adj) // 2} archi')

    def nodo(self, x, y):
        cx, cy = int(x // 2), int(y // 2)
        for i in (cx - 1, cx, cx + 1):
            for j in (cy - 1, cy, cy + 1):
                for n in self.griglia[(i, j)]:
                    if abs(self.xy[n][0] - x) < 0.8 and abs(self.xy[n][1] - y) < 0.8:
                        return n
        n = len(self.xy)
        self.xy.append((x, y))
        self.adj.append([])
        self.griglia[(cx, cy)].append(n)
        return n

    def vicini(self, x, y, r):
        k = int(r // 2) + 1
        cx, cy = int(x // 2), int(y // 2)
        for i in range(cx - k, cx + k + 1):
            for j in range(cy - k, cy + k + 1):
                for n in self.griglia.get((i, j), ()):
                    if abs(self.xy[n][0] - x) <= r and abs(self.xy[n][1] - y) <= r:
                        yield n


def densifica(p, passo):
    out = [p[0]]
    for a, b in zip(p, p[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        n = max(1, int(math.ceil(L / passo)))
        for i in range(1, n + 1):
            out.append((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n))
    return out


def appoggia_su_binari(rete, forma, nome):
    """Il percorso GTFS di un tram (punti x, y) diventa un cammino sui binari. Torna (punti, metri_di_binario, metri_totali)."""
    camp = densifica(forma, 5.0)
    gcamp = collections.defaultdict(list)
    for i, (x, y) in enumerate(camp):
        gcamp[(int(x // 25), int(y // 25))].append(i)

    def dist_campione(x, y, rmax):
        """distanza dal campione più vicino (entro rmax) e indice, con la griglia da 25 m"""
        best = (rmax + 1, -1)
        k = int(rmax // 25) + 1
        cx, cy = int(x // 25), int(y // 25)
        for i in range(cx - k, cx + k + 1):
            for j in range(cy - k, cy + k + 1):
                for s in gcamp.get((i, j), ()):
                    d = math.hypot(camp[s][0] - x, camp[s][1] - y)
                    if d < best[0]:
                        best = (d, s)
        return best

    # nodi vicini al percorso
    vicino = {}
    for i, (x, y) in enumerate(camp):
        for n in rete.vicini(x, y, 30.0):
            if n not in vicino:
                d, s = dist_campione(*rete.xy[n], 30.0)
                if s >= 0:
                    vicino[n] = (d, s)
    coperto = [False] * len(camp)
    for i, (x, y) in enumerate(camp):
        for n in rete.vicini(x, y, 14.0):
            coperto[i] = True
            break
    # tratti coperti
    corse = []
    i = 0
    while i < len(camp):
        if not coperto[i]:
            i += 1
            continue
        j = i
        while j + 1 < len(camp) and coperto[j + 1]:
            j += 1
        corse.append((i, j))
        i = j + 1
    out = []
    metri_binario = 0.0
    pos = 0   # prossimo campione non ancora scritto
    for (i, j) in corse:
        if j - i < 3:
            continue
        # sorgenti e bersagli
        src = {}
        for n in rete.vicini(camp[i][0], camp[i][1], 14.0):
            src[n] = math.hypot(rete.xy[n][0] - camp[i][0], rete.xy[n][1] - camp[i][1]) * 3
        tgt = {}
        for n in rete.vicini(camp[j][0], camp[j][1], 14.0):
            tgt[n] = math.hypot(rete.xy[n][0] - camp[j][0], rete.xy[n][1] - camp[j][1]) * 3
        if not src or not tgt:
            continue
        ammessi = {n for n, (d, s) in vicino.items() if i - 6 <= s <= j + 6}
        dist = {}
        prec = {}
        coda = []
        for n, c in src.items():
            if n in ammessi:
                dist[n] = c
                heapq.heappush(coda, (c, n))
        fine = None
        migliore = 1e18
        while coda:
            c, n = heapq.heappop(coda)
            if c > dist.get(n, 1e18):
                continue
            if c >= migliore:
                break
            if n in tgt and c + tgt[n] < migliore:
                migliore = c + tgt[n]
                fine = n
            for (m, L, linee, verso) in rete.adj[n]:
                if m not in ammessi:
                    continue
                d = vicino[m][0]
                f = 1.0 + (d / 8.0) ** 2
                if nome in linee:
                    if linee[nome] != verso:
                        f *= 6.0     # contromano rispetto a come la linea usa quel binario
                else:
                    f *= 2.5 if linee else 1.6   # binario di altre linee, o di nessuna
                c2 = c + L * f
                if c2 < dist.get(m, 1e18):
                    dist[m] = c2
                    prec[m] = n
                    heapq.heappush(coda, (c2, m))
        if fine is None:
            continue
        cammino = [fine]
        while cammino[-1] in prec:
            cammino.append(prec[cammino[-1]])
        cammino.reverse()
        pts = [rete.xy[n] for n in cammino]
        # prima di questo cammino: i campioni scritti dopo l'ultimo (parte senza binari), poi il cammino
        out.extend(camp[pos:i])
        out.extend(pts)
        L = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:]))
        metri_binario += L
        pos = j + 1
    out.extend(camp[pos:])
    if not corse or metri_binario == 0:
        return camp, 0.0, 5.0 * (len(camp) - 1)
    # si tolgono i punti doppi
    pulito = [out[0]]
    for p in out[1:]:
        if math.hypot(p[0] - pulito[-1][0], p[1] - pulito[-1][1]) > 0.05:
            pulito.append(p)
    tot = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pulito, pulito[1:]))
    return pulito, metri_binario, tot


def sposta_destra(p, d):
    """Sposta la linea di d metri a destra del verso di marcia (con un limite agli spigoli)."""
    if len(p) < 2:
        return p
    out = []
    n = len(p)
    for i in range(n):
        if i == 0:
            dx, dy = p[1][0] - p[0][0], p[1][1] - p[0][1]
            nx, ny = dy, -dx
            L = math.hypot(nx, ny) or 1
            out.append((p[i][0] + nx / L * d, p[i][1] + ny / L * d))
            continue
        if i == n - 1:
            dx, dy = p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]
            nx, ny = dy, -dx
            L = math.hypot(nx, ny) or 1
            out.append((p[i][0] + nx / L * d, p[i][1] + ny / L * d))
            continue
        ax, ay = p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]
        bx, by = p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]
        la, lb = math.hypot(ax, ay) or 1, math.hypot(bx, by) or 1
        n1 = (ay / la, -ax / la)
        n2 = (by / lb, -bx / lb)
        mx, my = n1[0] + n2[0], n1[1] + n2[1]
        lm = math.hypot(mx, my)
        if lm < 0.3:      # inversione di marcia: niente spostamento
            out.append(p[i])
            continue
        mx, my = mx / lm, my / lm
        k = min(2.0, 1.0 / max(0.5, mx * n1[0] + my * n1[1]))
        out.append((p[i][0] + mx * d * k, p[i][1] + my * d * k))
    return out


def cumulate(p):
    c = [0.0]
    for a, b in zip(p, p[1:]):
        c.append(c[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    return c


class Griglia:
    """I segmenti di una linea in una griglia da 50 m, per trovare in fretta i punti vicini a una fermata."""

    def __init__(self, p, cum):
        self.p, self.cum = p, cum
        self.g = collections.defaultdict(list)
        for k in range(len(p) - 1):
            x0, x1 = sorted((p[k][0], p[k + 1][0]))
            y0, y1 = sorted((p[k][1], p[k + 1][1]))
            for i in range(int(x0 // 50), int(x1 // 50) + 1):
                for j in range(int(y0 // 50), int(y1 // 50) + 1):
                    self.g[(i, j)].append(k)

    def candidati(self, x, y, rmax=40.0):
        """Punti della linea entro rmax da (x, y): (s, distanza), uno per ogni passaggio (i vicini entro 25 m si fondono)."""
        visti = set()
        c = []
        r = int(rmax // 50) + 1
        for i in range(int(x // 50) - r, int(x // 50) + r + 1):
            for j in range(int(y // 50) - r, int(y // 50) + r + 1):
                for k in self.g.get((i, j), ()):
                    if k in visti:
                        continue
                    visti.add(k)
                    ax, ay = self.p[k]
                    bx, by = self.p[k + 1]
                    dx, dy = bx - ax, by - ay
                    L2 = dx * dx + dy * dy
                    t = 0.0 if L2 < 1e-9 else max(0.0, min(1.0, ((x - ax) * dx + (y - ay) * dy) / L2))
                    d = math.hypot(ax + dx * t - x, ay + dy * t - y)
                    if d <= rmax:
                        c.append((self.cum[k] + t * (self.cum[k + 1] - self.cum[k]), d))
        c.sort()
        out = []
        for s, d in c:
            if out and s - out[-1][0] < 25:
                if d < out[-1][1]:
                    out[-1] = (s, d)
            else:
                out.append((s, d))
        return out


def proietta_catena(gr, pos):
    """Le fermate di una corsa (posizioni x, y in ordine) sulla linea: sceglie per ognuna il passaggio giusto con un
    percorso migliore (Viterbi): vicino alla fermata, in avanti, e con una distanza lungo la linea simile a quella in
    linea d'aria. Torna una lista di s (o None se la fermata non è sulla linea, entro 40 m)."""
    cand = [gr.candidati(x, y) for x, y in pos]
    ok = [i for i, c in enumerate(cand) if c]
    out = [None] * len(pos)
    if not ok:
        return out
    costo = [[d for s, d in cand[ok[0]]]]
    prec = [[-1] * len(cand[ok[0]])]
    for a, b in zip(ok, ok[1:]):
        eucl = math.hypot(pos[b][0] - pos[a][0], pos[b][1] - pos[a][1])
        cc, pp = [], []
        for s2, d2 in cand[b]:
            best = (1e18, -1)
            for k, (s1, d1) in enumerate(cand[a]):
                delta = s2 - s1
                if delta < -3:
                    continue
                c = costo[-1][k] + d2 + min(40.0, 0.05 * abs(delta - 1.15 * eucl)) + 0.002 * delta
                if c < best[0]:
                    best = (c, k)
            if best[1] < 0:
                best = (1e9 + d2, min(range(len(cand[a])), key=lambda k: costo[-1][k]))
            cc.append(best[0])
            pp.append(best[1])
        costo.append(cc)
        prec.append(pp)
    k = min(range(len(costo[-1])), key=lambda i: costo[-1][i])
    for n in range(len(ok) - 1, -1, -1):
        out[ok[n]] = cand[ok[n]][k][0]
        k = prec[n][k] if n > 0 else k
    return out


def estendi(p, cum, s0, s1, m):
    """La geometria di un pezzo (da s0 a s1) allungata di m metri per parte, per i vagoni dei tram che stanno dietro la
    testa e a volte nel pezzo vicino. Torna (s_inizio, punti)."""
    a, b = max(0.0, s0 - m), min(cum[-1], s1 + m)

    def punto(s):
        k = max(0, min(len(p) - 2, bisect.bisect_right(cum, s) - 1))
        L = cum[k + 1] - cum[k]
        t = 0.0 if L < 1e-9 else (s - cum[k]) / L
        return (p[k][0] + (p[k + 1][0] - p[k][0]) * t, p[k][1] + (p[k + 1][1] - p[k][1]) * t)

    pts = [punto(a)]
    for i in range(bisect.bisect_right(cum, a), bisect.bisect_left(cum, b)):
        pts.append(p[i])
    pts.append(punto(b))
    return a, pts


def pezzi_per_cella(p, cum, coperte):
    """Spezza la linea ai bordi delle celle da 1 km e tiene i pezzi nelle celle coperte. Torna {cella: [(s0, [punti])]}."""
    out = collections.defaultdict(list)
    cur = None  # (cella, s0, pts)

    def chiudi():
        nonlocal cur
        if cur and len(cur[2]) >= 2 and cur[0] in coperte:
            out[cur[0]].append((cur[1], cur[2]))
        cur = None

    for k in range(len(p) - 1):
        a, b = p[k], p[k + 1]
        # parametri t dei bordi attraversati
        ts = [0.0, 1.0]
        for ax_ in (0, 1):
            va, vb = a[ax_] / CELLA, b[ax_] / CELLA
            if int(math.floor(va)) != int(math.floor(vb)):
                lo, hi = (va, vb) if va < vb else (vb, va)
                for g in range(int(math.floor(lo)) + 1, int(math.floor(hi)) + 1):
                    t = (g - va) / (vb - va)
                    if 0 < t < 1:
                        ts.append(t)
        ts = sorted(set(ts))
        for t0, t1 in zip(ts, ts[1:]):
            m = (t0 + t1) / 2
            cx, cy = a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m
            cella = (int(math.floor(cx / CELLA)), int(math.floor(cy / CELLA)))
            P0 = (a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0)
            P1 = (a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1)
            s0 = cum[k] + (cum[k + 1] - cum[k]) * t0
            if cur is None or cur[0] != cella:
                chiudi()
                cur = (cella, s0, [P0])
            cur[2].append(P1)
    chiudi()
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--data', default='20261216', help='giorno (AAAAMMGG), un mercoledì in orario normale')
    ap.add_argument('--prova', action='store_true', help='solo poche linee, per provare')
    ap.add_argument('--cache', default=str(R / 'dati' / 'mezzi_cache'), help='cartella dove tenere i passi intermedi')
    a = ap.parse_args()
    cache = pathlib.Path(a.cache)
    cache.mkdir(parents=True, exist_ok=True)

    zips = sorted(glob.glob(str(R / 'dati' / 'grezzi' / 'gtt_gtfs' / 'gtt_gtfs_????-??-??.zip')))
    z = zipfile.ZipFile(zips[-1])
    log('GTFS:', pathlib.Path(zips[-1]).name, list(tab(z, 'feed_info.txt'))[0]['feed_version'])
    D = a.data
    giorno = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'][
        __import__('datetime').date(int(D[:4]), int(D[4:6]), int(D[6:])).weekday()]
    servizi = set()
    for r in tab(z, 'calendar.txt'):
        if r[giorno] == '1' and r['start_date'] <= D <= r['end_date']:
            servizi.add(r['service_id'])
    for r in tab(z, 'calendar_dates.txt'):
        if r['date'] == D:
            if r['exception_type'] == '1':
                servizi.add(r['service_id'])
            else:
                servizi.discard(r['service_id'])
    log(f'giorno {D} ({giorno}): {len(servizi)} servizi')

    rotte = {r['route_id']: r for r in tab(z, 'routes.txt') if r['route_type'] in TIPO}
    corse = {}
    for t in tab(z, 'trips.txt'):
        if t['service_id'] in servizi and t['route_id'] in rotte and t['shape_id']:
            corse[t['trip_id']] = t
    if a.prova:
        tenere = {'4U', '9U', '15U', '16CDU', '55U', '68U'}
        corse = {k: v for k, v in corse.items() if v['route_id'] in tenere}
    log(f'corse del giorno (tram e bus): {len(corse)}')

    coperte = celle_coperte()
    # ---- percorsi
    usati = {t['shape_id'] for t in corse.values()}
    punti = collections.defaultdict(list)
    for r in tab(z, 'shapes.txt'):
        if r['shape_id'] in usati:
            punti[r['shape_id']].append((int(r['shape_pt_sequence']), r['shape_pt_lat'], r['shape_pt_lon']))
    forma = {}
    for sid, pp in punti.items():
        forma[sid] = [mondo(la, lo) for _, la, lo in sorted(pp)]
    # solo i percorsi che toccano le celle coperte (si guardano i punti ogni 40 m)
    toccano = set()
    for sid, p in forma.items():
        for q in densifica(p, 40.0):
            if (int(math.floor(q[0] / CELLA)), int(math.floor(q[1] / CELLA))) in coperte:
                toccano.add(sid)
                break
    corse = {k: v for k, v in corse.items() if v['shape_id'] in toccano}
    log(f'percorsi nell\'area: {len(toccano)} su {len(forma)}; corse che li usano: {len(corse)}')

    # ---- fermate
    fermata = {r['stop_id']: mondo(r['stop_lat'], r['stop_lon']) for r in tab(z, 'stops.txt')}

    # ---- orari alle fermate (si passa il file una volta: 125 MB)
    pk = cache / f'orari_{D}{"_prova" if a.prova else ""}.pkl'
    if pk.exists() and pk.stat().st_mtime > time.time() - 6 * 3600 and pickle.load(open(pk, 'rb'))[0] == len(corse):
        orari = pickle.load(open(pk, 'rb'))[1]
        log('orari dalla cache')
    else:
        orari = collections.defaultdict(list)
        with z.open('stop_times.txt') as f:
            f = io.TextIOWrapper(f, encoding='utf-8-sig')
            f.readline()
            for riga in f:
                c = riga.rstrip('\r\n').strip('"').split('","', 5)
                if c[0] in corse:
                    orari[c[0]].append((int(c[4]), ora(c[1]), ora(c[2]), c[3]))
        orari = dict(orari)
        pickle.dump((len(corse), orari), open(pk, 'wb'))
        log(f'orari letti: {len(orari)} corse')

    # ---- percorso finale di ogni shape: tram sui binari, bus spostati a destra
    tipo_shape = {}
    nome_shape = collections.defaultdict(collections.Counter)
    for t in corse.values():
        r = rotte[t['route_id']]
        tipo_shape[t['shape_id']] = TIPO[r['route_type']]
        nome_shape[t['shape_id']][r['route_short_name'].strip()] += 1
    rete = None
    if any(v == 0 for v in tipo_shape.values()):
        rete = Rete(carica_binari())
    percorso = {}
    stat = {'tram_shape': 0, 'tram_m_binario': 0.0, 'tram_m_tot': 0.0}
    for sid in sorted(toccano):
        p = forma[sid]
        if tipo_shape[sid] == 0:
            nome = nome_shape[sid].most_common(1)[0][0]
            q, mb, mt = appoggia_su_binari(rete, p, nome)
            stat['tram_shape'] += 1
            stat['tram_m_binario'] += mb
            stat['tram_m_tot'] += mt
            percorso[sid] = q
        else:
            percorso[sid] = sposta_destra(densifica(p, 30.0), DESTRA)
    log(f'tram: {stat["tram_shape"]} percorsi, {stat["tram_m_binario"] / 1000:.1f} km su binari di {stat["tram_m_tot"] / 1000:.1f} km')

    # ---- profili
    cumul = {sid: cumulate(p) for sid, p in percorso.items()}
    # s minima e massima dentro le celle coperte, per ritagliare i profili
    pezzi = {}
    for sid, p in percorso.items():
        pz = pezzi_per_cella(p, cumul[sid], coperte)
        if pz:
            pezzi[sid] = pz
    s_cop = {}
    for sid, pz in pezzi.items():
        lo = min(s0 for l in pz.values() for s0, _ in l)
        hi = max(s0 + cumulate(pp)[-1] for l in pz.values() for s0, pp in l)
        s_cop[sid] = (lo, hi)
    log(f'percorsi con pezzi nelle celle: {len(pezzi)}')

    griglie = {}
    proiez = {}   # (shape, tuple di fermate) -> lista di s (o None)
    pattern = {}  # chiave -> indice
    patt = []
    mancanti = collections.Counter()
    scartate = 0
    for tid, t in corse.items():
        sid = t['shape_id']
        if sid not in pezzi or tid not in orari:
            scartate += 1
            continue
        righe = sorted(orari[tid])
        ferm = tuple(r[3] for r in righe)
        k = (sid, ferm)
        if k not in proiez:
            if sid not in griglie:
                griglie[sid] = Griglia(percorso[sid], cumul[sid])
            proiez[k] = proietta_catena(griglie[sid], [fermata[st] for st in ferm])
        ss = proiez[k]
        lo, hi = s_cop[sid]
        pr = []   # (s, arrivo, partenza)
        for s, r in zip(ss, righe):
            if s is None:
                mancanti[sid] += 1
                continue
            if pr and s < pr[-1][0]:
                s = pr[-1][0]
            pr.append((s, r[1], r[2]))
        # si tengono le fermate fino a una prima e una dopo la parte coperta
        idx = [i for i, (s, _, _) in enumerate(pr) if lo - 1 <= s <= hi + 1]
        if not idx:
            scartate += 1
            continue
        i0, i1 = max(0, idx[0] - 1), min(len(pr) - 1, idx[-1] + 1)
        pr = pr[i0:i1 + 1]
        if len(pr) < 2:
            scartate += 1
            continue
        # tempi con la sosta: arrivo e partenza; se uguali, sosta nostra
        punti_p = []
        for i, (s, ar, pa) in enumerate(pr):
            if pa - ar < SOSTA:
                mid = (ar + pa) / 2
                meta = SOSTA / 2
                if i > 0:
                    meta = min(meta, max(0, (mid - pr[i - 1][2]) / 2 - 1))
                if i < len(pr) - 1:
                    meta = min(meta, max(0, (pr[i + 1][1] - mid) / 2 - 1))
                if i == 0 or i == len(pr) - 1:
                    meta = min(meta, SOSTA / 2)
                ar, pa = mid - meta, mid + meta
            punti_p.append((s, ar, pa))
        t0 = punti_p[0][1]
        prof = []
        for s, ar, pa in punti_p:
            sq = round(s / Q_S) * Q_S
            ta, tp = round((ar - t0) / Q_T) * Q_T, round((pa - t0) / Q_T) * Q_T
            prof.append((sq, ta))
            if tp > ta:
                prof.append((sq, tp))
        # monotono
        fin = []
        for sq, tq in prof:
            if fin and (sq < fin[-1][0] or tq < fin[-1][1]):
                sq, tq = max(sq, fin[-1][0]), max(tq, fin[-1][1])
            if fin and sq > fin[-1][0]:
                # nei dati GTT a volte due fermate hanno lo stesso orario: nessun mezzo corre a più di VMAX
                tq = max(tq, fin[-1][1] + int(math.ceil((sq - fin[-1][0]) / VMAX / Q_T)) * Q_T)
            fin.append((sq, tq))
        r = rotte[t['route_id']]
        chiave = (sid, r['route_short_name'].strip(), t['trip_headsign'].strip(), tuple(fin))
        if chiave not in pattern:
            pattern[chiave] = len(patt)
            patt.append((chiave, []))
        patt[pattern[chiave]][1].append(int(t0))
    log(f'corse usate: {sum(len(s) for _, s in patt)}, scartate {scartate}; pattern: {len(patt)}; fermate senza posto sul percorso: {sum(mancanti.values())}')

    # ---- uscita
    forme = {}
    lista_forme = []
    linee = {}
    lista_linee = []
    capolinea = {}
    lista_cap = []
    out_p = []
    for (sid, nome, cap, fin), starts in patt:
        if sid not in forme:
            forme[sid] = len(lista_forme)
            lista_forme.append(tipo_shape[sid])
        key = (nome, tipo_shape[sid])
        if key not in linee:
            linee[key] = len(lista_linee)
            lista_linee.append(list(key))
        if cap not in capolinea:
            capolinea[cap] = len(lista_cap)
            lista_cap.append(cap)
        flat = []
        for sq, tq in fin:
            flat += [sq, tq]
        out_p.append({'f': forme[sid], 'l': linee[key], 'c': capolinea[cap], 'p': flat, 'o': sorted(starts)})
    # i percorsi che davvero servono si rinumerano: forme = indice nella lista
    cartella = WEB / 'mezzi'
    cartella.mkdir(parents=True, exist_ok=True)
    for f in cartella.glob('*'):
        f.unlink()
    corse_json = {
        'nota': f'Orari GTT del {D} ({giorno}), file del {pathlib.Path(zips[-1]).stem[-10:]}. Generato da scripts/mezzi.py. Posizioni simulate dagli orari.',
        'giorno': D, 'forme': lista_forme, 'linee': lista_linee, 'capolinea': lista_cap, 'pattern': out_p,
        'crediti': 'Orari delle corse di tram e bus: Data source: GTT S.p.A. – Gruppo Torinese Trasporti (www.gtt.to.it), uso non commerciale; posizioni simulate dagli orari, non in diretta',
    }
    corse_json['blocchi'] = sorted('%d_%d' % blocco_di(ORIGINE[0] + c[0] * CELLA, ORIGINE[1] + c[1] * CELLA) for c in per_cella_chiavi(pezzi, forme))
    scrivi(cartella / 'corse.json', corse_json)
    # geometria per cella
    per_cella = collections.defaultdict(list)
    for sid, pz in pezzi.items():
        if sid not in forme:
            continue
        for cella, lista in pz.items():
            for s0, pp in lista:
                s1 = s0 + cumulate(pp)[-1]
                a, ext = estendi(percorso[sid], cumul[sid], s0, s1, 30.0)
                cx, cy = cella[0] * CELLA, cella[1] * CELLA
                flat = []
                for x, y in ext:
                    flat += [round(x - cx, 1), round(y - cy, 1)]
                # [forma, s dell'inizio della geometria, punti, dove comincia e dove finisce la parte "di questo pezzo"]
                per_cella[cella].append([forme[sid], round(a, 1), flat, round(s0 - a, 1), round(s1 - a, 1)])
    # 12/12: un file per blocco da 4 km (gli stessi di data/lontano/b_*, scripts/lontano.py): claude.ai accetta al massimo 512 file
    per_blocco = collections.defaultdict(list)
    for cella, lista in per_cella.items():
        e, n = ORIGINE[0] + cella[0] * CELLA, ORIGINE[1] + cella[1] * CELLA
        be, bn = blocco_di(e, n)
        for v in lista:
            per_blocco[(be, bn)].append(v + [e, n])
    for (be, bn), lista in sorted(per_blocco.items()):
        scrivi(cartella / f'g_{be}_{bn}.json', {'blocco': [be, bn], 'g': lista})
    per_cella = per_blocco
    tot = sum(f.stat().st_size for f in cartella.glob('*.json'))
    totgz = sum(f.stat().st_size for f in cartella.glob('*.json.gz'))
    log(f'scritti: corse.json + {len(per_cella)} blocchi; json {tot / 1e6:.2f} MB, .gz {totgz / 1e6:.2f} MB')
    conta = collections.Counter(tipo_shape[s] for (s, *_), st in patt for _ in st)
    log('corse per tipo (tram 0, bus 1):', dict(conta), '; linee:', len(lista_linee))


def blocco_di(e, n):
    """Angolo sud-ovest del blocco da 4 km (come scripts/lontano.py: E0, N0, LATO_BLOCCO)."""
    return 387910 + (e - 387910) // 4000 * 4000, 4984205 + (n - 4984205) // 4000 * 4000


def per_cella_chiavi(pezzi, forme):
    return {c for sid, pz in pezzi.items() if sid in forme for c in pz}


def scrivi(f, d):
    testo = json.dumps(d, separators=(',', ':'), ensure_ascii=False)
    f.write_text(testo, encoding='utf-8')
    f.with_name(f.name + '.gz').write_bytes(gzip.compress(testo.encode('utf-8'), 9, mtime=0))


if __name__ == '__main__':
    main()
