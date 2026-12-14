"""Disegno di controllo dall'alto degli arredi (21/11/2026): suolo e palazzi della mappa, con sopra gli oggetti GIÀ PRESENTI
(quadrati), quelli AGGIUNTI da Mapillary (cerchi pieni) e quelli tenuti A PARTE nelle piazze (anelli vuoti).
Legge web/data/area.json, web/data/arredi_mapillary.json (gli oggetti Mapillary, pronti ma spenti) e web/piazze-dati.js.
Gli oggetti di OpenStreetMap di strade.arredi, se ce ne sono, escono come rombi bianchi. Sola lettura.
Uso: python -I -X utf8 scripts/mapillary/disegno_arredi.py x0 y0 lato_m px_per_m uscita.png ["titolo"] [--senza-cartelli] [--solo=lampioni,semafori]
     (x0, y0 = angolo sud-ovest del riquadro, in metri della mappa)"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
sys.path.insert(0, os.path.dirname(QUI))
import strade  # noqa: E402
from arredi import FILE_MAPILLARY, RADICE, leggi_piazze  # noqa: E402

COL = {'strada': (110, 110, 120), 'strada_pietra': (140, 130, 120), 'incrocio': (120, 120, 130), 'incrocio_pietra': (150, 140, 130),
       'tram': (90, 90, 100), 'tram_terra': (100, 95, 90), 'parcheggio': (130, 130, 150), 'marciapiede': (205, 205, 200),
       'marciapiede_pietra': (215, 200, 180), 'marciapiede_raso': (220, 215, 205), 'pedonale': (235, 215, 160), 'piazza': (240, 225, 190),
       'acqua': (90, 140, 210), 'cortile': (170, 190, 160), 'giardino': (130, 190, 120), 'giardino_alberato': (100, 170, 100),
       'spartitraffico': (180, 200, 170), 'aiuola': (150, 200, 140), 'ciclabile': (200, 120, 120), 'sentiero': (200, 190, 150),
       'salvagente': (225, 225, 215), 'scivolo': (210, 210, 205)}
# tipo -> (colore, raggio in pixel)
SEGNI = {'lampioni': ((255, 225, 0), 5), 'semafori': ((235, 30, 30), 5), 'semafori_pedonali': ((255, 120, 120), 3),
         'cestini': ((0, 230, 230), 3), 'panchine': ((40, 60, 255), 4), 'rastrelliere': ((230, 0, 230), 3),
         'pali_tram': ((255, 140, 0), 4), 'parcometri': ((255, 255, 255), 3), 'idranti': ((255, 150, 200), 3),
         'cassette_posta': ((150, 90, 30), 3), 'cartelli': ((0, 170, 0), 2)}
NOMI = {'lampioni': 'lampioni', 'semafori': 'semafori', 'semafori_pedonali': 'semafori pedonali', 'cestini': 'cestini',
        'panchine': 'panchine', 'rastrelliere': 'rastrelliere', 'pali_tram': 'pali del tram', 'parcometri': 'parcometri',
        'idranti': 'idranti', 'cassette_posta': 'cassette posta', 'cartelli': 'cartelli'}


def main():
    arg = [a for a in sys.argv[1:] if not a.startswith('--')]
    x0, y0, lato, k, uscita = float(arg[0]), float(arg[1]), float(arg[2]), float(arg[3]), arg[4]
    titolo = arg[5] if len(arg) > 5 else ''
    senza_cartelli = '--senza-cartelli' in sys.argv
    solo = next((a[7:].split(',') for a in sys.argv if a.startswith('--solo=')), None)
    a = json.load(open(os.path.join(RADICE, 'docs', 'data', 'area.json'), encoding='utf-8'))
    pz = leggi_piazze()
    n = int(lato * k)
    im = Image.new('RGB', (n, n + 46), (40, 40, 40))
    d = ImageDraw.Draw(im)

    def pix(x, y):
        return (x - x0) * k, (y0 + lato - y) * k
    for t in strade.ORDINE:
        c = COL.get(t)
        if not c:
            continue
        for s in a['suolo']:
            if s['t'] == t:
                for j, r in enumerate(s['r']):
                    d.polygon([pix(*q) for q in np.array(r).reshape(-1, 2)], fill=c if j == 0 else (40, 40, 40))
    for e in a['edifici']:
        d.polygon([pix(*q) for q in np.array(e['r'][0]).reshape(-1, 2)], fill=(70, 50, 50), outline=(0, 0, 0))
    for b in a['strade']['binari']:
        d.line([pix(*q) for q in np.array(b).reshape(-1, 2)], fill=(60, 60, 70), width=1)
    for c in pz['cose']:
        d.polygon([pix(*q) for q in np.array(c['r'][0]).reshape(-1, 2)], fill=(150, 150, 160), outline=(0, 0, 0))

    def dentro(x, y):
        return x0 <= x <= x0 + lato and y0 <= y <= y0 + lato
    conta = {}

    def segna(tipo, x, y, forma):
        if not dentro(x, y) or (senza_cartelli and tipo == 'cartelli') or (solo and tipo not in solo):
            return
        col, r = SEGNI[tipo]
        X, Y = pix(x, y)
        if forma == 'presente':
            d.rectangle([X - r, Y - r, X + r, Y + r], fill=col, outline=(0, 0, 0))
        elif forma == 'aggiunto':
            d.ellipse([X - r, Y - r, X + r, Y + r], fill=col, outline=(0, 0, 0))
        else:
            d.ellipse([X - r - 1, Y - r - 1, X + r + 1, Y + r + 1], outline=col, width=2)
        conta[(tipo, forma)] = conta.get((tipo, forma), 0) + 1
    S = a['strade']
    presenti = {'lampioni': (S['lampioni'], 2), 'semafori': (S['semafori'], 3), 'cestini': (pz['cestini'], 2),
                'panchine': (pz['panchine'], 3), 'rastrelliere': (pz['bici'], 3)}
    ar = json.load(open(FILE_MAPILLARY, encoding='utf-8')) if os.path.exists(FILE_MAPILLARY) else None
    for chiave in ('tipi', 'in_piazza'):
        for e in (S.get('arredi') or {}).get(chiave, {}).values():
            for i in range(0, len(e['dati']), e['passo']):
                if dentro(e['dati'][i], e['dati'][i + 1]):
                    X, Y = pix(e['dati'][i], e['dati'][i + 1])
                    d.polygon([(X, Y - 6), (X + 6, Y), (X, Y + 6), (X - 6, Y)], fill=(255, 255, 255), outline=(0, 0, 0))
    ordine = ['cartelli', 'cestini', 'rastrelliere', 'panchine', 'parcometri', 'idranti', 'cassette_posta', 'pali_tram',
              'semafori_pedonali', 'semafori', 'lampioni']
    for tipo in ordine:
        if tipo in presenti:
            lista, passo = presenti[tipo]
            for i in range(0, len(lista), passo):
                segna(tipo, lista[i], lista[i + 1], 'presente')
        if ar:
            for chiave, forma in (('tipi', 'aggiunto'), ('in_piazza', 'a parte')):
                e = ar[chiave][tipo]
                for i in range(0, len(e['dati']), e['passo']):
                    segna(tipo, e['dati'][i], e['dati'][i + 1], forma)
    # barra di scala (50 m) e legenda
    d.rectangle([10, n - 16, 10 + 50 * k, n - 12], fill=(255, 255, 255), outline=(0, 0, 0))
    d.text((14 + 50 * k, n - 20), '50 m', fill=(255, 255, 255))
    d.text((6, n + 2), (titolo + ' | ' if titolo else '') + 'quadrato = già disegnato, cerchio pieno = Mapillary pronto (spento), anello = Mapillary a parte (in piazza)',
           fill=(255, 255, 255))
    x = 6
    for tipo in ordine[::-1]:
        if (senza_cartelli and tipo == 'cartelli') or (solo and tipo not in solo):
            continue
        col, _ = SEGNI[tipo]
        d.ellipse([x, n + 26, x + 9, n + 35], fill=col, outline=(0, 0, 0))
        nn = sum(v for (t, f), v in conta.items() if t == tipo)
        testo = f'{NOMI[tipo]} {nn}'
        d.text((x + 13, n + 24), testo, fill=(255, 255, 255))
        x += 22 + int(d.textlength(testo))
    im.save(uscita)
    print(uscita, {f'{t} {f}': v for (t, f), v in sorted(conta.items())})


if __name__ == '__main__':
    main()
