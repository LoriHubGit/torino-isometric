"""Scarica da Mapillary tutti gli oggetti riconosciuti nel quadrato di 2 km (21/11/2026).

Fonte: https://www.mapillary.com/developer/api-documentation (letta il 16/11/2026): `map_features` dà punti con
tipo, prima e ultima volta visti; un riquadro per richiesta, sotto 0,01 gradi; al massimo 2000 punti per richiesta.
Se un riquadro torna con 2000 punti (pieno), lo si divide in quattro e si richiede.

La chiave sta in ~/.config/mapillary/token.txt, fuori dal progetto. Va nell'intestazione `Authorization: OAuth`,
mai nell'indirizzo, e non si stampa mai.
Dati da citare: Mapillary, CC BY-SA (logo e link).

Uso:  python scripts/mapillary/scarica.py            (il centro di 2 km; riprende da dove era arrivato: i riquadri fatti restano)
      python scripts/mapillary/scarica.py --area=E,N,LATO   (24/11/2026: un'altra area; E,N = angolo sud-ovest UTM 32N, LATO in metri)
Uscita: dati/mapillary/riquadri/*.json (risposte grezze), dati/mapillary/oggetti.json (tutti, senza ripetizioni
per id, con x e y in metri dall'angolo sud-ovest del quadrato), dati/mapillary/progressi.txt.
Con --area (tranne il centro) tutto sta in dati/mapillary/area_E_N_LATO/ (stessi nomi di file).
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from utm import ll2utm  # noqa: E402

RADICE = Path(__file__).resolve().parents[2]
USCITA = RADICE / 'dati' / 'mapillary'
RIQ = USCITA / 'riquadri'
CX, CY, MEZZO = 396910.0, 4991205.0, 1000.0   # centro e mezzo lato del quadrato (note di progetto); con --area cambiano (imposta_area)
MARGINE = 60.0                                 # metri in più oltre il bordo
CAMPI = 'id,object_value,object_type,geometry,first_seen_at,last_seen_at,aligned_direction,images'
PIENO = 2000
MINIMO = 0.0002                                # sotto questo lato (gradi) non si divide più


def imposta_area(e, n, lato):
    """24/11/2026: scarica un'area qualunque. Il centro di 2 km resta dov'era (dati/mapillary); le altre in una cartella loro."""
    global CX, CY, MEZZO, USCITA, RIQ
    CX, CY, MEZZO = e + lato / 2.0, n + lato / 2.0, lato / 2.0
    if (e, n, lato) != (395910, 4990205, 2000):
        USCITA = RADICE / 'dati' / 'mapillary' / ('area_%d_%d_%d' % (e, n, lato))
        RIQ = USCITA / 'riquadri'


def chiave():
    return (Path.home() / '.config' / 'mapillary' / 'token.txt').read_text(encoding='utf-8-sig').strip()


def scrivi(riga):
    with open(USCITA / 'progressi.txt', 'a', encoding='utf-8') as f:
        f.write(time.strftime('%H:%M:%S ') + riga + '\n')
    print(riga, flush=True)


def chiedi(bbox, k):
    q = urllib.parse.urlencode({'fields': CAMPI, 'bbox': ','.join('%.6f' % v for v in bbox)})
    r = urllib.request.Request('https://graph.mapillary.com/map_features?' + q, headers={'Authorization': 'OAuth ' + k})
    for prova in range(5):
        try:
            return json.load(urllib.request.urlopen(r, timeout=90)).get('data', [])
        except urllib.error.HTTPError as e:
            testo = e.read().decode('utf-8', 'replace').replace(k, '***')[:200]
            scrivi('  errore %s (prova %d): %s' % (e.code, prova + 1, testo))
            if e.code in (400, 401, 403):
                raise SystemExit('fermo: errore %s' % e.code)
        except Exception as e:  # rete
            scrivi('  errore di rete (prova %d): %s' % (prova + 1, type(e).__name__))
        time.sleep(5 * (prova + 1))
    raise SystemExit('fermo: 5 prove fallite sul riquadro %s' % (bbox,))


def riquadro(bbox, k, conto):
    nome = RIQ / ('%.6f_%.6f_%.6f_%.6f.json' % bbox)
    if nome.exists():
        dati = json.loads(nome.read_text(encoding='utf-8'))
    else:
        dati = chiedi(bbox, k)
        nome.write_text(json.dumps(dati), encoding='utf-8')
        conto['richieste'] += 1
        time.sleep(0.4)
    w, s, e, n = bbox
    if len(dati) >= PIENO and (e - w) > MINIMO:
        mx, my = (w + e) / 2, (s + n) / 2
        scrivi('  riquadro pieno (%d), diviso in 4: %s' % (len(dati), nome.name))
        tutti = []
        for b in ((w, s, mx, my), (mx, s, e, my), (w, my, mx, n), (mx, my, e, n)):
            tutti += riquadro(b, k, conto)
        return tutti
    if len(dati) >= PIENO:
        scrivi('  ATTENZIONE: riquadro ancora pieno al lato minimo: %s' % nome.name)
        conto['pieni'] += 1
    return dati


def main():
    for a in sys.argv[1:]:
        if a.startswith('--area='):
            e, n, lato = (int(float(v)) for v in a[7:].split(','))
            imposta_area(e, n, lato)
    RIQ.mkdir(parents=True, exist_ok=True)
    k = chiave()
    # riquadro in gradi che contiene il quadrato più il margine: cerco i gradi dei quattro bordi a tentativi
    lat0, lon0 = 45.0668, 7.6895
    x0, y0 = ll2utm(lat0, lon0)
    mx = (ll2utm(lat0, lon0 + 0.001)[0] - x0) / 0.001   # metri per grado di longitudine
    my = (ll2utm(lat0 + 0.001, lon0)[1] - y0) / 0.001   # metri per grado di latitudine
    lato = MEZZO + MARGINE + 40                           # 40 m in più: la griglia UTM è un po' girata rispetto ai gradi
    w = lon0 + (CX - lato - x0) / mx
    e = lon0 + (CX + lato - x0) / mx
    s = lat0 + (CY - lato - y0) / my
    n = lat0 + (CY + lato - y0) / my
    passo_x, passo_y = 0.0030, 0.0020
    nx = int((e - w) / passo_x) + 1
    ny = int((n - s) / passo_y) + 1
    scrivi('inizio: riquadro %.5f,%.5f,%.5f,%.5f in %d x %d pezzi' % (w, s, e, n, nx, ny))
    conto = {'richieste': 0, 'pieni': 0}
    per_id = {}
    fatti = 0
    for j in range(ny):
        for i in range(nx):
            b = (w + i * passo_x, s + j * passo_y, min(e, w + (i + 1) * passo_x), min(n, s + (j + 1) * passo_y))
            for o in riquadro(b, k, conto):
                per_id[o['id']] = o
            fatti += 1
            if fatti % 10 == 0 or fatti == nx * ny:
                scrivi('pezzi %d/%d, richieste nuove %d, oggetti diversi %d' % (fatti, nx * ny, conto['richieste'], len(per_id)))
    dentro = []
    senza_posto = 0
    for o in per_id.values():
        # 01/12/2026: Mapillary a volte manda un oggetto senza 'geometry' (q_393910_4997205): si salta e si conta
        if not (o.get('geometry') or {}).get('coordinates'):
            senza_posto += 1
            continue
        lon, lat = o['geometry']['coordinates']
        x, y = ll2utm(lat, lon)
        x, y = x - (CX - MEZZO), y - (CY - MEZZO)
        if -MARGINE <= x <= 2 * MEZZO + MARGINE and -MARGINE <= y <= 2 * MEZZO + MARGINE:
            o = dict(o)
            o['x'], o['y'] = round(x, 2), round(y, 2)
            imgs = o.pop('images', None)
            o['n_foto'] = len(imgs.get('data', [])) if isinstance(imgs, dict) else None
            o['foto'] = [im['id'] for im in imgs.get('data', [])][:6] if isinstance(imgs, dict) else []
            dentro.append(o)
    (USCITA / 'oggetti.json').write_text(json.dumps({
        'fonte': 'Mapillary map_features, CC BY-SA, https://www.mapillary.com', 'scaricato': time.strftime('%d/%m/%Y %H:%M'),
        'origine': 'x,y in metri dall\'angolo sud-ovest del quadrato (UTM 32N %.0f, %.0f)' % (CX - MEZZO, CY - MEZZO),
        'margine_m': MARGINE, 'oggetti': dentro}), encoding='utf-8')
    scrivi('FINITO: %d oggetti diversi scaricati, %d dentro il quadrato (margine %d m), %d richieste nuove, %d riquadri rimasti pieni'
           % (len(per_id), len(dentro), MARGINE, conto['richieste'], conto['pieni'])
           + (', %d senza posizione saltati' % senza_posto if senza_posto else ''))


if __name__ == '__main__':
    main()
