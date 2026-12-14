"""Divide un file dati (formato di web/data/area.json) in quadrati più piccoli, per provare le giunture (23/11/2026).

Uso: python -X utf8 -I scripts/dividi_quadrati.py <area.json> <cartella di uscita> [lato in metri, di norma 1000]
Scrive q_<E>_<N>.json (+ .json.gz) per ogni quadrato e elenco.json. Non tocca area.json.

Regole (per non far vedere le giunture):
- edifici, alberi, ponti, tettoie, tende, gasometri e gli oggetti puntuali delle strade (lampioni, semafori, fermate, pensiline,
  auto) stanno interi nel quadrato del loro baricentro / punto: niente tagli;
- suolo e portici (superfici) e cordoli, mezzerie, binari (linee) si tagliano sul bordo del quadrato;
- i semi stabili (web/main.js, congelaSemi) si scrivono già nei dati, calcolati sull'ORDINE DEL FILE ORIGINALE: così colori
  e numeri casuali di ogni oggetto restano quelli di prima (edifici `s`, alberi sesto numero, `lampioni_s`, `semafori_s`,
  tettoie `s` = 90000 + posto nel file);
- un pezzo di piazza o di zona pedonale TAGLIATO porta `o` = [x, y, angolo]: l'ancora del disegno del pavimento calcolata
  sul pezzo intero (come fa web/piazze.js: pezzo ritagliato al quadrato dell'area originale, centroide e verso), in metri
  del quadrato. Senza, ogni mezzo pezzo sceglierebbe un'ancora sua e il pavimento cambierebbe sul taglio;
- `portici_edifici`: i portici INTERI che toccano il quadrato (anche se tagliati in `portici`), per i muri degli edifici
  vicini alla giuntura (web/portici.js lo preferisce a `portici`);
- `traversine_n`: il numero d'ordine originale di ogni traversina (il disegno da lontano ne salta alcune in base a quello).
Il formato del quadrato è quello di area.json: coordinate in metri dall'angolo sud-ovest del quadrato, che è scritto in UTM
nella chiave `origine` (e anche `origine_utm32`), più `lato`."""
import gzip
import json
import math
import sys
from pathlib import Path

from shapely import make_valid
from shapely.geometry import MultiPolygon, Polygon, box
from shapely.geometry.polygon import orient


def r6(v):
    return round(v, 6)


def coppie(flat):
    return [(flat[i], flat[i + 1]) for i in range(0, len(flat), 2)]


def piatto(pts):
    out = []
    for x, y in pts:
        out += [x, y]
    return out


# ---------------------------------------------------------------- stesse funzioni di web/piazze.js (ancora del pavimento)
def ritaglia(p, L):
    lati = [
        (lambda q: q[0] >= 0, lambda a, b: (0, a[1] + (0 - a[0]) / (b[0] - a[0]) * (b[1] - a[1]))),
        (lambda q: q[0] <= L, lambda a, b: (L, a[1] + (L - a[0]) / (b[0] - a[0]) * (b[1] - a[1]))),
        (lambda q: q[1] >= 0, lambda a, b: (a[0] + (0 - a[1]) / (b[1] - a[1]) * (b[0] - a[0]), 0)),
        (lambda q: q[1] <= L, lambda a, b: (a[0] + (L - a[1]) / (b[1] - a[1]) * (b[0] - a[0]), L)),
    ]
    for dentro, inters in lati:
        out = []
        n = len(p)
        for i in range(n):
            a, b = p[i], p[(i + 1) % n]
            if dentro(b):
                if not dentro(a):
                    out.append(inters(a, b))
                out.append(b)
            elif dentro(a):
                out.append(inters(a, b))
        p = out
        if len(p) < 3:
            return []
    return p


def centroide(p):
    a = x = y = 0.0
    n = len(p)
    for i in range(n):
        x0, y0 = p[i]
        x1, y1 = p[(i + 1) % n]
        k = x0 * y1 - x1 * y0
        a += k
        x += (x0 + x1) * k
        y += (y0 + y1) * k
    return p[0] if abs(a) < 1e-6 else (x / (3 * a), y / (3 * a))


def verso(p):
    sx = sy = 0.0
    n = len(p)
    for i in range(n):
        x0, y0 = p[i]
        x1, y1 = p[(i + 1) % n]
        l = math.hypot(x1 - x0, y1 - y0)
        t = math.atan2(y1 - y0, x1 - x0) * 4
        sx += l * math.cos(t)
        sy += l * math.sin(t)
    return math.atan2(sy, sx) / 4


def ancora(anelli, Lsrc):
    """[x, y, angolo] come web/piazze.js (nei metri dell'area di partenza) oppure None se il pezzo sparisce."""
    p0 = coppie(anelli[0])
    p0 = [q for i, q in enumerate(p0) if i == 0 or q != p0[i - 1]]
    if len(p0) < 3:
        return None
    r = ritaglia(p0, Lsrc)
    if len(r) < 3:
        return None
    c = centroide(r)
    return [c[0], c[1], verso(r)]


# ---------------------------------------------------------------- divisione
class Divisore:
    def __init__(self, dati, lato):
        self.d = dati
        self.L = dati['lato']
        self.l = lato
        self.n = int(round(self.L / lato))
        o = dati.get('origine') or dati['origine_utm32']
        self.o = (o[0], o[1])
        self.q = {(i, j): self.vuoto(i, j) for i in range(self.n) for j in range(self.n)}

    def org(self, i, j):
        return (self.o[0] + i * self.l, self.o[1] + j * self.l)

    def vuoto(self, i, j):
        d = self.d
        E, N = self.org(i, j)
        return {
            'nome': f"{d.get('nome', 'area')} - quadrato {E} {N}",
            'origine': [E, N], 'origine_utm32': [E, N], 'lato': self.l,
            'terreno': None, 'edifici': [], 'suolo': [], 'ponti': [], 'portici': [], 'portici_edifici': [], 'alberi': [],
            'strade': {k: [] for k in ('cordoli', 'strisce', 'mezzerie', 'binari', 'traversine', 'traversine_n', 'semafori', 'semafori_s',
                                       'lampioni', 'lampioni_s', 'fermate', 'pensiline', 'auto', 'fermate_info')},
            'tettoie': [], 'tende': [], 'gasometri': [], 'crediti': d.get('crediti', []),
        }

    def cella(self, x, y):
        """Indici (i, j) del quadrato che contiene il punto (metri dell'area di partenza). I punti sul bordo est/nord dell'area restano dentro."""
        i = min(self.n - 1, max(0, int(math.floor(x / self.l))))
        j = min(self.n - 1, max(0, int(math.floor(y / self.l))))
        return i, j

    def loc(self, i, j, x, y):
        return r6(x - i * self.l), r6(y - j * self.l)

    # -------- terreno
    def terreno(self):
        T = self.d['terreno']
        w, h, c = T['w'], T['h'], T['cella']
        nc = int(round(self.l / c))
        for (i, j), q in self.q.items():
            col0 = int(round(i * self.l / c))
            row0 = int(round((self.L - j * self.l - self.l) / c))
            z = []
            for r in range(row0, row0 + nc):
                z.extend(T['z'][r * w + col0: r * w + col0 + nc])
            q['terreno'] = {'w': nc, 'h': nc, 'cella': c, 'z': z}

    # -------- oggetti interi
    def baricentro(self, ring_flat):
        pts = coppie(ring_flat)
        try:
            c = Polygon(pts).centroid
            if c.is_empty or math.isnan(c.x):
                raise ValueError
            return c.x, c.y
        except Exception:
            return sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)

    def sposta_anelli(self, i, j, anelli):
        return [piatto([self.loc(i, j, x, y) for x, y in coppie(a)]) for a in anelli]

    def edifici(self):
        for k, e in enumerate(self.d['edifici']):
            cx, cy = self.baricentro(e['r'][0])
            i, j = self.cella(cx, cy)
            n = dict(e)
            n['s'] = k  # seme stabile = posto nel file originale (come congelaSemi)
            n['r'] = self.sposta_anelli(i, j, e['r'])
            if 'f' in e:
                n['f'] = [[[[*self.loc(i, j, p[0], p[1]), p[2]] for p in anello] for anello in falda] for falda in e['f']]
            if 't' in e:
                n['t'] = [[[*self.loc(i, j, p[0], p[1]), p[2], p[3]] for p in tr] for tr in e['t']]
            self.q[(i, j)]['edifici'].append(n)

    def alberi(self):
        cont = [0, 0]
        for a in self.d['alberi']:
            seme = cont[a[3]]
            cont[a[3]] += 1
            i, j = self.cella(a[0], a[1])
            x, y = self.loc(i, j, a[0], a[1])
            self.q[(i, j)]['alberi'].append([x, y, *a[2:5], seme])

    def ponti(self):
        for p in self.d['ponti']:
            cx, cy = self.baricentro(p['r'][0])
            i, j = self.cella(cx, cy)
            self.q[(i, j)]['ponti'].append({**p, 'r': self.sposta_anelli(i, j, p['r'])})

    def coperture(self):
        for k, t in enumerate(self.d['tettoie']):
            cx, cy = self.baricentro(t['r'][0])
            i, j = self.cella(cx, cy)
            n = dict(t)
            n['s'] = 90000 + k  # vale se non ci sono monumenti che saltano tettoie (prova con ?mon=0)
            n['r'] = self.sposta_anelli(i, j, t['r'])
            n['p'] = [list(self.loc(i, j, x, y)) for x, y in t['p']]
            self.q[(i, j)]['tettoie'].append(n)
        for t in self.d['tende']:
            r = coppie(t['r'])
            cx, cy = sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r)
            i, j = self.cella(cx, cy)
            self.q[(i, j)]['tende'].append({**t, 'r': piatto([self.loc(i, j, x, y) for x, y in r])})
        for g in self.d['gasometri']:
            i, j = self.cella(g['c'][0], g['c'][1])
            self.q[(i, j)]['gasometri'].append({**g, 'c': list(self.loc(i, j, g['c'][0], g['c'][1]))})

    # -------- superfici tagliate (suolo, portici)
    def taglia_poligono(self, anelli):
        """anelli: [esterno, buchi...] piatti, in metri dell'area di partenza. Torna {(i,j): [anelli piatti locali]} (anche più pezzi: lista di liste)."""
        ext = coppie(anelli[0])
        xs = [p[0] for p in ext]
        ys = [p[1] for p in ext]
        i0, i1 = self.cella(min(xs), min(ys)), self.cella(max(xs), max(ys))
        # il pezzo sta tutto in un quadrato: passa intatto
        # (un bordo che tocca esattamente la giuntura appartiene al quadrato che lo contiene)
        i1x = i1[0] if max(xs) > i1[0] * self.l else i1[0] - 1
        i1y = i1[1] if max(ys) > i1[1] * self.l else i1[1] - 1
        i1x, i1y = max(i0[0], i1x), max(i0[1], i1y)
        if (i0[0], i0[1]) == (i1x, i1y):
            return {(i0[0], i0[1]): [self.sposta_anelli(i0[0], i0[1], anelli)]}, False
        poly = Polygon(ext, [coppie(a) for a in anelli[1:]])
        if not poly.is_valid:
            poly = make_valid(poly)
        out = {}
        for i in range(i0[0], i1x + 1):
            for j in range(i0[1], i1y + 1):
                inter = poly.intersection(box(i * self.l, j * self.l, (i + 1) * self.l, (j + 1) * self.l))
                if inter.is_empty:
                    continue
                parti = []
                geoms = getattr(inter, 'geoms', [inter])
                for g in geoms:
                    if isinstance(g, MultiPolygon):
                        parti += list(g.geoms)
                    elif isinstance(g, Polygon):
                        parti.append(g)
                for g in parti:
                    if g.area < 1e-3:
                        continue
                    g = orient(g, -1.0)  # esterno orario, buchi antiorari: come i dati di prima
                    rings = [list(g.exterior.coords)[:-1]] + [list(h.coords)[:-1] for h in g.interiors]
                    out.setdefault((i, j), []).append([piatto([self.loc(i, j, x, y) for x, y in rg]) for rg in rings])
        return out, True

    def suolo(self):
        for s in self.d['suolo']:
            pezzi, tagliato = self.taglia_poligono(s['r'])
            a = ancora(s['r'], self.L) if tagliato and s['t'] in ('piazza', 'pedonale') else None
            for (i, j), lista in pezzi.items():
                for rings in lista:
                    n = {'t': s['t'], 'r': rings}
                    if a:
                        n['o'] = [r6(a[0] - i * self.l), r6(a[1] - j * self.l), r6(a[2])]
                    self.q[(i, j)]['suolo'].append(n)

    def portici(self):
        for r in self.d['portici']:
            pezzi, tagliato = self.taglia_poligono(r)
            for (i, j), lista in pezzi.items():
                for rings in lista:
                    self.q[(i, j)]['portici'].append(rings)
            if tagliato:  # il portico intero a tutti i quadrati che tocca (per i muri degli edifici sul bordo)
                for (i, j) in pezzi:
                    self.q[(i, j)]['portici_edifici'].append(self.sposta_anelli(i, j, r))
            else:
                for (i, j), lista in pezzi.items():
                    self.q[(i, j)]['portici_edifici'].append(lista[0])

    # -------- linee tagliate
    def taglia_segmento(self, x0, y0, x1, y1):
        """[(i, j, xa, ya, xb, yb)] in metri dell'area di partenza, tagliato sulle giunture."""
        ts = [0.0, 1.0]
        for k in range(1, self.n):
            g = k * self.l
            if (x0 - g) * (x1 - g) < 0:
                ts.append((g - x0) / (x1 - x0))
            if (y0 - g) * (y1 - g) < 0:
                ts.append((g - y0) / (y1 - y0))
        ts = sorted(set(ts))
        pts = []
        for t in ts:
            x, y = (x0, y0) if t == 0.0 else ((x1, y1) if t == 1.0 else (x0 + t * (x1 - x0), y0 + t * (y1 - y0)))
            for k in range(1, self.n):  # il punto sulla giuntura ha la coordinata esatta
                g = k * self.l
                if abs(x - g) < 1e-9:
                    x = g
                if abs(y - g) < 1e-9:
                    y = g
            pts.append((x, y))
        out = []
        for a, b in zip(pts, pts[1:]):
            i, j = self.cella((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            out.append((i, j, a[0], a[1], b[0], b[1]))
        return out

    def segmenti(self, lista):
        """Lista piatta di segmenti (x0, y0, x1, y1): ogni segmento si taglia sulle giunture."""
        res = {k: [] for k in self.q}
        for k in range(0, len(lista), 4):
            for i, j, xa, ya, xb, yb in self.taglia_segmento(*lista[k:k + 4]):
                res[(i, j)] += [*self.loc(i, j, xa, ya), *self.loc(i, j, xb, yb)]
        return res

    def binari(self):
        for b in self.d['strade']['binari']:
            correnti = {}
            for k in range(0, len(b) - 2, 2):
                for i, j, xa, ya, xb, yb in self.taglia_segmento(b[k], b[k + 1], b[k + 2], b[k + 3]):
                    c = correnti.get((i, j))
                    pa, pb = self.loc(i, j, xa, ya), self.loc(i, j, xb, yb)
                    if c and c[-2:] == list(pa):
                        c.extend(pb)
                    else:
                        c = [*pa, *pb]
                        correnti[(i, j)] = c
                        self.q[(i, j)]['strade']['binari'].append(c)

    def strade(self):
        S = self.d['strade']
        for nome in ('cordoli', 'mezzerie'):
            for k, v in self.segmenti(S[nome]).items():
                self.q[k]['strade'][nome] += v
        # strisce pedonali: intere, nel quadrato del loro punto di mezzo
        s = S['strisce']
        for k in range(0, len(s), 4):
            i, j = self.cella((s[k] + s[k + 2]) / 2, (s[k + 1] + s[k + 3]) / 2)
            self.q[(i, j)]['strade']['strisce'] += [*self.loc(i, j, s[k], s[k + 1]), *self.loc(i, j, s[k + 2], s[k + 3])]
        # traversine: intere, con il loro numero d'ordine originale
        t = S['traversine']
        for k in range(0, len(t), 4):
            i, j = self.cella((t[k] + t[k + 2]) / 2, (t[k + 1] + t[k + 3]) / 2)
            self.q[(i, j)]['strade']['traversine'] += [*self.loc(i, j, t[k], t[k + 1]), *self.loc(i, j, t[k + 2], t[k + 3])]
            self.q[(i, j)]['strade']['traversine_n'].append(k // 4)
        self.binari()
        for k in range(0, len(S['semafori']), 3):
            i, j = self.cella(S['semafori'][k], S['semafori'][k + 1])
            self.q[(i, j)]['strade']['semafori'] += [*self.loc(i, j, S['semafori'][k], S['semafori'][k + 1]), S['semafori'][k + 2]]
            self.q[(i, j)]['strade']['semafori_s'].append(k)  # come congelaSemi: k * 3 per il k-esimo
        for k in range(0, len(S['lampioni']), 2):
            i, j = self.cella(S['lampioni'][k], S['lampioni'][k + 1])
            self.q[(i, j)]['strade']['lampioni'] += list(self.loc(i, j, S['lampioni'][k], S['lampioni'][k + 1]))
            self.q[(i, j)]['strade']['lampioni_s'].append(k)  # k * 2 per il k-esimo
        info = S.get('fermate_info', [])
        for k in range(0, len(S['fermate']), 4):
            i, j = self.cella(S['fermate'][k], S['fermate'][k + 1])
            self.q[(i, j)]['strade']['fermate'] += [*self.loc(i, j, S['fermate'][k], S['fermate'][k + 1]), S['fermate'][k + 2], S['fermate'][k + 3]]
            if k // 4 < len(info):
                self.q[(i, j)]['strade']['fermate_info'].append(info[k // 4])
        p = S['pensiline']
        for k in range(0, len(p), 6):
            i, j = self.cella(p[k], p[k + 1])
            self.q[(i, j)]['strade']['pensiline'] += [*self.loc(i, j, p[k], p[k + 1]), *p[k + 2:k + 6]]
        a = S['auto']
        for k in range(0, len(a), 4):
            i, j = self.cella(a[k], a[k + 1])
            self.q[(i, j)]['strade']['auto'] += [*self.loc(i, j, a[k], a[k + 1]), a[k + 2], a[k + 3]]

    def tutto(self):
        self.terreno()
        self.edifici()
        self.alberi()
        self.ponti()
        self.coperture()
        self.suolo()
        self.portici()
        self.strade()


def main():
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    sorgente, uscita = Path(sys.argv[1]), Path(sys.argv[2])
    lato = int(sys.argv[3]) if len(sys.argv) > 3 else 1000
    dati = json.load(open(sorgente, encoding='utf-8'))
    dv = Divisore(dati, lato)
    dv.tutto()
    uscita.mkdir(parents=True, exist_ok=True)
    elenco = {'nota': f'prova di giuntura: {sorgente.name} diviso in quadrati da {lato} m (scripts/dividi_quadrati.py)', 'centro': False, 'quadrati': []}
    for (i, j), q in sorted(dv.q.items()):
        E, N = q['origine']
        nome = f'q_{E}_{N}.json'
        testo = json.dumps(q, separators=(',', ':'), ensure_ascii=False)
        (uscita / nome).write_text(testo, encoding='utf-8')
        (uscita / (nome + '.gz')).write_bytes(gzip.compress(testo.encode('utf-8'), 6, mtime=0))
        elenco['quadrati'].append({'file': nome, 'origine': [E, N], 'lato': lato, 'iniziale': True})
        print(nome, f"{len(testo) // 1024} KB", 'edifici', len(q['edifici']), 'suolo', len(q['suolo']), 'alberi', len(q['alberi']),
              'cordoli', len(q['strade']['cordoli']) // 4, 'auto', len(q['strade']['auto']) // 4)
    json.dump(elenco, open(uscita / 'elenco.json', 'w', encoding='utf-8'), indent=1)
    # controllo: niente si perde (conti)
    S = dati['strade']
    tot = lambda f: sum(f(q) for q in dv.q.values())
    print('edifici', tot(lambda q: len(q['edifici'])), '/', len(dati['edifici']), '| alberi', tot(lambda q: len(q['alberi'])), '/', len(dati['alberi']),
          '| lampioni', tot(lambda q: len(q['strade']['lampioni']) // 2), '/', len(S['lampioni']) // 2,
          '| auto', tot(lambda q: len(q['strade']['auto']) // 4), '/', len(S['auto']) // 4,
          '| fermate', tot(lambda q: len(q['strade']['fermate']) // 4), '/', len(S['fermate']) // 4,
          '| traversine', tot(lambda q: len(q['strade']['traversine']) // 4), '/', len(S['traversine']) // 4,
          '| tettoie', tot(lambda q: len(q['tettoie'])), '/', len(dati['tettoie']))


if __name__ == '__main__':
    main()
