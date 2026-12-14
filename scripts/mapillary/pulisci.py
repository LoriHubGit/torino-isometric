"""Pulizia finale degli oggetti Mapillary (21/11/2026): doppioni -> misure sulla mappa -> filtro di posizione -> file pulito.
Criteri e risultati: ricerca/blocco_21-11/mapillary.md.
Uso: python -I scripts/mapillary/pulisci.py   -> dati/mapillary/oggetti_puliti.json e dati/mapillary/_tabella.json"""
import json
import sys
import time
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from shapely.geometry import LineString, Point
from shapely.ops import unary_union

sys.path.insert(0, str(Path(__file__).resolve().parent))
from analisi_base import LATO, RADICE, carica, famiglia  # noqa: E402
from doppioni import deduplica  # noqa: E402
from filtro import SNAP_MAX, applica, errore_v1, errore_v2  # noqa: E402
from precisione import carica_strati, valuta  # noqa: E402

# famiglia -> nome semplice in italiano dei tipi che si disegnano (scelti dopo aver visto le misure: vedi le note)
DISEGNA = {
    'lampione': 'lampione', 'semaforo': 'semaforo', 'semaforo_pedoni': 'semaforo pedonale', 'cestino': 'cestino',
    'panchina': 'panchina', 'rastrelliera': 'rastrelliera per bici', 'idrante': 'idrante', 'parcometro': 'parcometro',
    'cassetta_posta': 'cassetta della posta', 'cartello': 'cartello stradale', 'palo_utenze': 'palo del tram o delle utenze',
}


def fam_cartello(valori):
    for pref, nome in (('regulatory--', 'divieto o obbligo'), ('warning--', 'pericolo'), ('information--', 'informazione'),
                       ('complementary--', 'complementare')):
        if any(v.startswith(pref) for v in valori):
            return nome
    return 'generico'


def main():
    grezzi = carica()
    idval = {o['id']: o['object_value'] for o in grezzi}
    raw_dentro = Counter(famiglia(o['object_value']) for o in grezzi if 0 <= o['x'] <= LATO and 0 <= o['y'] <= LATO)
    punti, tab = deduplica(grezzi)
    a, griglia, pol = carica_strati()
    valuta(punti, griglia, pol, a['portici'])
    binari = unary_union([LineString(np.array(r).reshape(-1, 2)) for r in a['strade']['binari']])
    dentro = [p for p in punti if p.get('dentro')]
    for p in dentro:
        p['d_binari'] = float(binari.distance(Point(p['x'], p['y'])))
        p['esito'], p['nx'], p['ny'] = applica(p)
    per_fam = defaultdict(list)
    for p in dentro:
        per_fam[p['famiglia']].append(p)
    tabella = {}
    for f, l in per_fam.items():
        n = len(l)
        c = Counter(p['esito'] for p in l)
        sp = [np.hypot(p['nx'] - p['x'], p['ny'] - p['y']) for p in l if p['esito'] == 'spostato']
        tabella[f] = {'grezzi_dentro': raw_dentro[f], 'dopo_doppioni': n, 'raggio_m': tab[f]['r'], 'nota_raggio': tab[f]['nota_r'],
                      'errore_v1_pct': round(100 * sum(errore_v1(p) for p in l) / n, 1),
                      'errore_v2_pct': round(100 * sum(errore_v2(p) for p in l) / n, 1),
                      'ok': c['ok'], 'spostati': c['spostato'], 'scartati': c['scartato'],
                      'tenuti_pct': round(100 * (c['ok'] + c['spostato']) / n),
                      'spostamento_mediano_m': round(float(np.median(sp)) if sp else 0.0, 1)}
    (RADICE / 'dati' / 'mapillary' / '_tabella.json').write_text(json.dumps(tabella, indent=1, ensure_ascii=False), encoding='utf-8')
    out = []
    for p in dentro:
        if p['famiglia'] not in DISEGNA or p['esito'] == 'scartato':
            continue
        r = {'tipo': DISEGNA[p['famiglia']], 'x': round(p['nx'], 2), 'y': round(p['ny'], 2), 'n_foto': p['n_foto'],
             'ultimo_visto': p['ultimo_visto'][:10], 'quanti_fusi': p['quanti_fusi'],
             'spostato_m': round(float(np.hypot(p['nx'] - p['x'], p['ny'] - p['y'])), 1),
             'direzione': None if p['direzione'] is None else round(p['direzione']), 'id': p['ids'][0]}
        if p['famiglia'] == 'cartello':
            val = sorted({idval[i] for i in p['ids']})
            r['famiglia_cartello'] = fam_cartello(val)
            r['valori'] = [v.replace('regulatory--', '').replace('warning--', '').replace('information--', '').replace('--g', ' g') for v in val][:5]
        out.append(r)
    out.sort(key=lambda r: (r['tipo'], r['x'], r['y']))
    conto = Counter(r['tipo'] for r in out)
    testa = {
        'fonte': 'Mapillary, map_features (oggetti riconosciuti nelle foto), scaricato il 21/11/2026',
        'licenza': 'CC BY-SA, https://www.mapillary.com (citare Mapillary con il link)',
        'sistema': "x,y in metri dall'angolo sud-ovest del quadrato di 2 km (UTM 32N 395910, 4990205), come web/data/area.json",
        'avvertenza': "Posizione indicativa: l'errore tipico delle posizioni Mapillary qui è di 3-6 m (vedi ricerca/blocco_21-11/mapillary.md). "
                      "I punti in errore visibile sono stati spostati sul marciapiede più vicino (entro %.0f m: campo spostato_m) o scartati." % SNAP_MAX,
        'criteri': {
            'doppioni': 'stessa famiglia entro il raggio r della famiglia (r dai dati, limiti scritti prima), raggruppati a partire dal più fotografato, posizione = media pesata con n_foto',
            'errore_visibile': 'dentro un palazzo per più di 1 m dal muro e fuori dai portici, in acqua, dentro la carreggiata per più di 2 m dal bordo (tranne i pali del tram entro 8 m dai binari)',
            'filtro': 'punto in errore -> spostato sul marciapiede/piazza/isola più vicino se entro 3 m, altrimenti scartato; solo punti dentro il quadrato esatto',
            'non_applicato': 'nessun filtro per età o n_foto: non migliorano la posizione (misurato); ogni punto porta ultimo_visto'},
        'tipi_inclusi': dict(conto), 'oggetti_totali': len(out), 'creato': time.strftime('%d/%m/%Y %H:%M')}
    (RADICE / 'dati' / 'mapillary' / 'oggetti_puliti.json').write_text(
        json.dumps({'info': testa, 'oggetti': out}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(json.dumps(dict(conto), ensure_ascii=False), len(out))
    for f, t in sorted(tabella.items(), key=lambda kv: -kv[1]['dopo_doppioni']):
        print(f, {k: v for k, v in t.items() if k != 'nota_raggio'}, '|', t['nota_raggio'])


if __name__ == '__main__':
    main()
