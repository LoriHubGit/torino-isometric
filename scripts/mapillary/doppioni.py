"""Toglie i doppioni dagli oggetti Mapillary (21/11/2026). Criteri: ricerca/blocco_21-11/mapillary.md.

Per ogni famiglia: istogramma delle distanze dal vicino più prossimo (0,25 m), raggio r dai dati, raggruppamento
"a partire dal più fotografato", posizione = media pesata con n_foto.
Uso: python -I scripts/mapillary/doppioni.py   -> scrive dati/mapillary/_gruppi.json (intermedio) e stampa le misure.
"""
import json
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from analisi_base import RADICE, anno, carica, famiglia  # noqa: E402

# massimo del raggio, scritto nei criteri prima dei risultati
RAGGIO_MAX = {'lampione': 2.5, 'semaforo': 2.5, 'semaforo_pedoni': 2.5, 'semaforo_bici': 2.5, 'strisce': 2.5,
              'cestino': 1.5, 'panchina': 1.5, 'rastrelliera': 1.5, 'tombino': 1.0, 'caditoia': 1.0, 'cartello': 1.0}
RAGGIO_STANDARD = 1.0
BIN = 0.25


def vicino(P):
    n = len(P)
    out = np.full(n, np.inf)
    for i in range(0, n, 400):
        d = np.hypot(P[i:i + 400, None, 0] - P[None, :, 0], P[i:i + 400, None, 1] - P[None, :, 1])
        for k in range(d.shape[0]):
            d[k, i + k] = np.inf
        out[i:i + 400] = d.min(1)
    return out


def scegli_raggio(d, massimo):
    """r = primo bordo (>= 0,5 m) dove la curva (media mobile su 3 passi) scende a 1,25 volte il livello di fondo
    (mediana dei passi tra 3 e 6 m). Se i primi 1,5 m non superano di 1,5 volte il fondo: nessuna valle, r = 1 m."""
    bordi = np.arange(0, 6.01, BIN)
    h, _ = np.histogram(d, bordi)
    fondo = float(np.median(h[12:24]))
    eccesso = h[:6].sum() / max(1e-9, 6 * fondo) if fondo > 0 else 99
    if fondo == 0 or eccesso < 1.5:
        return RAGGIO_STANDARD, 'nessuna valle chiara (eccesso %.1f volte il fondo)' % eccesso, h
    lis = np.convolve(h, np.ones(3) / 3, mode='same')
    r = None
    for i in range(2, 24):                                  # da 0,5 m
        if lis[i] <= 1.25 * fondo:
            r = bordi[i]
            break
    if r is None:
        r = massimo
    if r > massimo:
        return massimo, 'valle a %.2f m ma tagliato al massimo scritto (%.1f m)' % (r, massimo), h
    return float(r), 'valle a %.2f m (eccesso %.1f volte il fondo)' % (r, eccesso), h


def raggruppa(l, r):
    """l: lista di oggetti (dict). Ritorna lista di gruppi (liste di indici)."""
    P = np.array([[o['x'], o['y']] for o in l])
    ordine = sorted(range(len(l)), key=lambda i: -(l[i]['n_foto'] or 0))
    preso = np.zeros(len(l), bool)
    gruppi = []
    for i in ordine:
        if preso[i]:
            continue
        d = np.hypot(P[:, 0] - P[i, 0], P[:, 1] - P[i, 1])
        m = np.where((d <= r) & ~preso)[0]
        preso[m] = True
        gruppi.append([int(k) for k in m])
    return gruppi


def deduplica(o=None):
    """Ritorna (punti fusi, tabella per famiglia). Ogni punto fuso: famiglia, tipo (il più frequente), x, y (media pesata
    con n_foto), n_foto (il massimo del gruppo), ultimo_visto, primo_visto, quanti_fusi, ids, foto, direzione."""
    o = o if o is not None else carica()
    fam = defaultdict(list)
    for x in o:
        fam[famiglia(x['object_value'])].append(x)
    punti, tabella = [], {}
    for f, l in fam.items():
        if len(l) < 2:
            r, nota = RAGGIO_STANDARD, 'un solo oggetto'
            gr = [[i] for i in range(len(l))]
        else:
            P = np.array([[x['x'], x['y']] for x in l])
            r, nota, _ = scegli_raggio(vicino(P), RAGGIO_MAX.get(f, RAGGIO_STANDARD))
            gr = raggruppa(l, r)
        tabella[f] = {'grezzi': len(l), 'r': r, 'nota_r': nota, 'dopo': len(gr)}
        for g in gr:
            m = [l[i] for i in g]
            w = np.array([max(1, x['n_foto'] or 1) for x in m], float)
            tipi = {}
            for x in m:
                tipi[x['object_value']] = tipi.get(x['object_value'], 0) + 1
            seed = m[0]
            punti.append({'famiglia': f, 'tipo_mapillary': max(tipi, key=tipi.get), 'x': float(np.average([x['x'] for x in m], weights=w)),
                          'y': float(np.average([x['y'] for x in m], weights=w)), 'n_foto': max((x['n_foto'] or 0) for x in m),
                          'ultimo_visto': max(x['last_seen_at'] for x in m), 'primo_visto': min(x['first_seen_at'] for x in m),
                          'quanti_fusi': len(m), 'ids': [x['id'] for x in m], 'foto': seed['foto'],
                          'direzione': seed.get('aligned_direction')})
    return punti, tabella


def main():
    o = carica()
    fam = defaultdict(list)
    for x in o:
        fam[famiglia(x['object_value'])].append(x)
    risultati = {}
    for f, l in sorted(fam.items(), key=lambda kv: -len(kv[1])):
        if len(l) < 2:
            continue
        P = np.array([[x['x'], x['y']] for x in l])
        d = vicino(P)
        r, nota, h = scegli_raggio(d, RAGGIO_MAX.get(f, RAGGIO_STANDARD))
        gr = raggruppa(l, r)
        fusi = [g for g in gr if len(g) > 1]
        # diagnostica: coppie fuse con foto in comune
        con_foto = tot = 0
        anni_diversi = 0
        for g in fusi:
            c = l[g[0]]
            for k in g[1:]:
                tot += 1
                if set(c['foto']) & set(l[k]['foto']):
                    con_foto += 1
                if anno(c['last_seen_at']) != anno(l[k]['last_seen_at']):
                    anni_diversi += 1
        risultati[f] = {'grezzi': len(l), 'r': r, 'nota_r': nota, 'dopo': len(gr), 'gruppi_fusi': len(fusi),
                        'coppie_fuse': tot, 'con_foto_in_comune': con_foto, 'anni_ultimo_diversi': anni_diversi,
                        'gruppi': [[l[k]['id'] for k in g] for g in gr]}
        print('%-24s grezzi %5d  r=%.2f m (%s)  dopo %5d  (-%d)  coppie fuse %d, con foto in comune %d, ultimo visto in anni diversi %d'
              % (f, len(l), r, nota, len(gr), len(l) - len(gr), tot, con_foto, anni_diversi))
    (RADICE / 'dati' / 'mapillary' / '_gruppi.json').write_text(json.dumps(risultati), encoding='utf-8')


if __name__ == '__main__':
    main()
