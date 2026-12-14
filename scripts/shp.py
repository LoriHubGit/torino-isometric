"""Lettura minima di shapefile (.shp + .dbf), senza librerie esterne.

Lo shapefile è il formato in cui il Comune di Torino distribuisce la carta tecnica:
un file .shp con le forme e un file .dbf con la tabella delle informazioni, riga per riga.
Qui servono solo poligoni, linee e punti 2D.
"""
import struct

import numpy as np


def leggi_dbf(percorso, campi=None):
    """Restituisce la lista dei record come dizionari (solo i campi richiesti)."""
    with open(percorso, "rb") as f:
        testa = f.read(32)
        n, lung_testa, lung_rec = struct.unpack("<IHH", testa[4:12])
        descr = []
        while True:
            d = f.read(32)
            if d[0] == 0x0D:
                break
            nome = d[:11].split(b"\0")[0].decode("latin1")
            descr.append((nome, d[16]))
        f.seek(lung_testa)
        dati = f.read(n * lung_rec)
    posizioni = []
    pos = 1
    for nome, ln in descr:
        if campi is None or nome in campi:
            posizioni.append((nome, pos, ln))
        pos += ln
    out = []
    for i in range(n):
        base = i * lung_rec
        rec = {}
        for nome, p, ln in posizioni:
            rec[nome] = dati[base + p: base + p + ln].decode("latin1").strip()
        out.append(rec)
    return out


def leggi_shp(percorso, riquadro=None):
    """Restituisce una lista (indice, parti) dove parti è una lista di array Nx2.

    riquadro = (x0, y0, x1, y1): tiene solo le forme che lo toccano.
    I punti (tipo 1) tornano come una parte con un solo punto.
    """
    with open(percorso, "rb") as f:
        dati = f.read()
    out = []
    pos = 100
    indice = 0
    while pos < len(dati):
        lung = struct.unpack(">i", dati[pos + 4: pos + 8])[0] * 2
        corpo = pos + 8
        tipo = struct.unpack("<i", dati[corpo: corpo + 4])[0]
        if tipo == 1:
            x, y = struct.unpack("<2d", dati[corpo + 4: corpo + 20])
            if riquadro is None or (riquadro[0] <= x <= riquadro[2] and riquadro[1] <= y <= riquadro[3]):
                out.append((indice, [np.array([[x, y]])]))
        elif tipo in (3, 5):
            bx0, by0, bx1, by1 = struct.unpack("<4d", dati[corpo + 4: corpo + 36])
            if riquadro is None or not (bx1 < riquadro[0] or bx0 > riquadro[2]
                                        or by1 < riquadro[1] or by0 > riquadro[3]):
                np_, npt = struct.unpack("<2i", dati[corpo + 36: corpo + 44])
                inizi = struct.unpack(f"<{np_}i", dati[corpo + 44: corpo + 44 + 4 * np_])
                p0 = corpo + 44 + 4 * np_
                pts = np.frombuffer(dati, dtype="<f8", count=2 * npt, offset=p0).reshape(-1, 2)
                fini = list(inizi[1:]) + [npt]
                out.append((indice, [pts[a:b].copy() for a, b in zip(inizi, fini)]))
        pos = corpo + lung
        indice += 1
    return out


def area_anello(p):
    """Area con segno (positiva = senso antiorario)."""
    x, y = p[:, 0], p[:, 1]
    return 0.5 * float(np.dot(x, np.roll(y, -1)) - np.dot(np.roll(x, -1), y))
