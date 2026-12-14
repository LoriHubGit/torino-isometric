"""Misura lo scarto tra la carta tecnica del Comune (Gauss-Boaga) e la BDTRE (UTM 32N).

Disegna le piante degli edifici delle due fonti su due immagini in bianco e nero
(una cella ogni 0,5 m), poi cerca lo spostamento che le fa combaciare meglio
(correlazione con la trasformata di Fourier). Stampa lo spostamento e quanto
combaciano prima e dopo. Lo spostamento va copiato in gb.py (CORREZIONE).

Uso: python -I scripts/allinea.py
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
import gb  # noqa: E402
# area e BDTRE della prima prova (file già scaricati in dati/grezzi)
sys.path.insert(0, os.path.join(os.path.dirname(QUI), "archivio", "2026-11-05_prova-1", "scripts"))
import prepara_dati as vecchio  # noqa: E402
vecchio.PROGETTO = os.path.dirname(QUI)
vecchio.GREZZI = os.path.join(vecchio.PROGETTO, "dati", "grezzi")
from shp import leggi_shp  # noqa: E402

CELLA = 0.5
SHP = os.path.join(vecchio.PROGETTO, "dati", "grezzi", "carta_tecnica", "shp", "edifici_principali.shp")


def maschera(poligoni, lato_m):
    n = int(lato_m / CELLA)
    img = Image.new("L", (n, n), 0)
    d = ImageDraw.Draw(img)
    for anelli in poligoni:
        for k, an in enumerate(anelli):
            pts = [(x / CELLA, (lato_m - y) / CELLA) for x, y in an]
            if len(pts) >= 3:
                d.polygon(pts, fill=1 if k == 0 else 0)
    return np.asarray(img, dtype=np.float32)


def main():
    lato = vecchio.E1 - vecchio.E0
    # BDTRE (già in coordinate locali dell'area vecchia)
    bdtre = []
    for p in vecchio.palazzi():
        bdtre.append([list(zip(r[0::2], r[1::2])) for r in p["r"]])
    # Carta tecnica: riquadro Gauss-Boaga dell'area, con margine
    ec, nc = gb.gb2utm(np.array([1397105.0]), np.array([4991002.0]), correzione=(0, 0))
    de, dn = ec[0] - 1397105.0, nc[0] - 4991002.0
    riq = (vecchio.E0 - de - 200, vecchio.N0 - dn - 200, vecchio.E1 - de + 200, vecchio.N1 - dn + 200)
    forme = leggi_shp(SHP, riq)
    campioni = np.array([[riq[0], riq[1]], [riq[2], riq[1]], [riq[0], riq[3]], [riq[2], riq[3]],
                         [(riq[0] + riq[2]) / 2, (riq[1] + riq[3]) / 2]])
    gx, gy = np.meshgrid(np.linspace(riq[0], riq[2], 5), np.linspace(riq[1], riq[3], 5))
    campioni = np.column_stack([gx.ravel(), gy.ravel()])
    ce, cn = gb.gb2utm_affine(campioni[:, 0], campioni[:, 1])
    # errore dell'approssimazione affine su punti di controllo
    px = np.random.default_rng(0).uniform(riq[0], riq[2], 50)
    py = np.random.default_rng(1).uniform(riq[1], riq[3], 50)
    ve, vn = gb.gb2utm(px, py, correzione=(0, 0))
    ae = ce[0] * px + ce[1] * py + ce[2]
    an = cn[0] * px + cn[1] * py + cn[2]
    print(f"errore massimo dell'approssimazione affine: {max(np.max(abs(ae - ve)), np.max(abs(an - vn))):.3f} m")
    ctc = []
    for _, parti in forme:
        anelli = []
        for p in parti:
            e = ce[0] * p[:, 0] + ce[1] * p[:, 1] + ce[2] - vecchio.E0
            n = cn[0] * p[:, 0] + cn[1] * p[:, 1] + cn[2] - vecchio.N0
            anelli.append(list(zip(e, n)))
        ctc.append(anelli)
    print(f"edifici BDTRE: {len(bdtre)}, edifici carta tecnica nel riquadro: {len(ctc)}")
    A = maschera(bdtre, lato)
    B = maschera(ctc, lato)
    inter = float((A * B).sum())
    unione = float(((A + B) > 0).sum())
    print(f"sovrapposizione prima: {inter / unione:.3f}")
    FA = np.fft.rfft2(A)
    FB = np.fft.rfft2(B)
    corr = np.fft.irfft2(FA * np.conj(FB), s=A.shape)
    corr = np.fft.fftshift(corr)
    c0 = np.array(corr.shape) // 2
    r = int(30 / CELLA)
    fin = corr[c0[0] - r: c0[0] + r + 1, c0[1] - r: c0[1] + r + 1]
    i, j = np.unravel_index(np.argmax(fin), fin.shape)

    def sub(v_m, v0, v_p):
        den = v_m - 2 * v0 + v_p
        return 0.0 if den == 0 else 0.5 * (v_m - v_p) / den

    di = i - r + sub(fin[i - 1, j], fin[i, j], fin[i + 1, j])
    dj = j - r + sub(fin[i, j - 1], fin[i, j], fin[i, j + 1])
    # righe dell'immagine = nord verso il basso
    spost_e = dj * CELLA
    spost_n = -di * CELLA
    print(f"spostamento da dare alla carta tecnica: est {spost_e:+.2f} m, nord {spost_n:+.2f} m")
    B2 = np.roll(np.roll(B, int(round(dj)), axis=1), int(round(di)), axis=0)
    inter = float((A * B2).sum())
    unione = float(((A + B2) > 0).sum())
    print(f"sovrapposizione dopo: {inter / unione:.3f}")


if __name__ == "__main__":
    main()
