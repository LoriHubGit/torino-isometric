"""Coordinate Gauss-Boaga (EPSG:3003, Monte Mario / Italy zone 1) -> UTM 32N.

I dati del Comune di Torino (carta tecnica, censimento alberi) sono in Gauss-Boaga;
la mappa lavora in UTM 32N (come la BDTRE della Regione). Passi:
1. Gauss-Boaga -> latitudine/longitudine sull'ellissoide Internazionale 1924;
2. cambio di datum Monte Mario -> WGS84 con i 7 parametri per l'Italia continentale
   (trasformazione EPSG:1660, precisione dichiarata di qualche metro);
3. latitudine/longitudine -> UTM 32N (scripts/utm.py).
Il resto dello scarto (pochi metri) si misura confrontando le piante degli edifici del
Comune con quelle della BDTRE: vedi CORREZIONE e scripts/allinea.py.
"""
import math

import numpy as np

from utm import ll2utm

# Ellissoide Internazionale 1924 (Hayford)
A_H = 6378388.0
F_H = 1 / 297.0
# GRS80 / WGS84 (differenza trascurabile qui)
A_W = 6378137.0
F_W = 1 / 298.257223563

# EPSG:1660 "Monte Mario to WGS 84 (4)", convenzione "position vector"
TX, TY, TZ = -104.1, -49.1, -9.9
RX, RY, RZ = (math.radians(s / 3600) for s in (0.971, -2.917, 0.714))
DS = -11.68e-6

# Spostamento residuo misurato (metri, da sommare dopo la trasformazione).
# Si aggiorna con scripts/allinea.py.
CORREZIONE = (-1.05, 0.89)  # misurato il 06/11/2026 sull area della prima prova (sovrapposizione 0,78 -> 0,85)


def _tm_inversa(x, y, a, f, lon0, k0, fe):
    """Coordinate Transverse Mercator -> lat/lon in gradi (serie di Krüger)."""
    n = f / (2 - f)
    A = a / (1 + n) * (1 + n**2 / 4 + n**4 / 64)
    b1 = n / 2 - 2 * n**2 / 3 + 37 * n**3 / 96
    b2 = n**2 / 48 + n**3 / 15
    b3 = 17 * n**3 / 480
    d1 = 2 * n - 2 * n**2 / 3 - 2 * n**3
    d2 = 7 * n**2 / 3 - 8 * n**3 / 5
    d3 = 56 * n**3 / 15
    xi = y / (k0 * A)
    eta = (x - fe) / (k0 * A)
    xi1 = xi - (b1 * np.sin(2 * xi) * np.cosh(2 * eta) + b2 * np.sin(4 * xi) * np.cosh(4 * eta)
                + b3 * np.sin(6 * xi) * np.cosh(6 * eta))
    eta1 = eta - (b1 * np.cos(2 * xi) * np.sinh(2 * eta) + b2 * np.cos(4 * xi) * np.sinh(4 * eta)
                  + b3 * np.cos(6 * xi) * np.sinh(6 * eta))
    chi = np.arcsin(np.sin(xi1) / np.cosh(eta1))
    lat = chi + d1 * np.sin(2 * chi) + d2 * np.sin(4 * chi) + d3 * np.sin(6 * chi)
    lon = math.radians(lon0) + np.arctan2(np.sinh(eta1), np.cos(xi1))
    return np.degrees(lat), np.degrees(lon)


def _geo2ecef(lat, lon, a, f):
    e2 = f * (2 - f)
    la, lo = np.radians(lat), np.radians(lon)
    N = a / np.sqrt(1 - e2 * np.sin(la) ** 2)
    return N * np.cos(la) * np.cos(lo), N * np.cos(la) * np.sin(lo), N * (1 - e2) * np.sin(la)


def _ecef2geo(X, Y, Z, a, f):
    e2 = f * (2 - f)
    lon = np.arctan2(Y, X)
    p = np.hypot(X, Y)
    lat = np.arctan2(Z, p * (1 - e2))
    for _ in range(6):
        N = a / np.sqrt(1 - e2 * np.sin(lat) ** 2)
        lat = np.arctan2(Z + e2 * N * np.sin(lat), p)
    return np.degrees(lat), np.degrees(lon)


def gb2ll(x, y):
    """Gauss-Boaga fuso Ovest -> lat/lon WGS84 in gradi (array numpy)."""
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    lat, lon = _tm_inversa(x, y, A_H, F_H, 9.0, 0.9996, 1500000.0)
    X, Y, Z = _geo2ecef(lat, lon, A_H, F_H)
    s = 1 + DS
    X2 = TX + s * (X - RZ * Y + RY * Z)
    Y2 = TY + s * (RZ * X + Y - RX * Z)
    Z2 = TZ + s * (-RY * X + RX * Y + Z)
    return _ecef2geo(X2, Y2, Z2, A_W, F_W)


def gb2utm(x, y, correzione=None):
    """Gauss-Boaga -> UTM 32N (metri), con la correzione residua misurata."""
    lat, lon = gb2ll(x, y)
    lat = np.atleast_1d(lat)
    lon = np.atleast_1d(lon)
    e = np.empty_like(lat)
    n = np.empty_like(lat)
    for i in range(lat.size):
        e.flat[i], n.flat[i] = ll2utm(float(lat.flat[i]), float(lon.flat[i]))
    dx, dy = CORREZIONE if correzione is None else correzione
    return e + dx, n + dy


def gb2utm_affine(campioni_x, campioni_y):
    """Trasformazione affine locale stimata su alcuni punti (molto più veloce).

    Su un'area di pochi km la trasformazione completa è praticamente affine:
    l'errore di questa approssimazione si stampa in allinea.py.
    """
    x = np.asarray(campioni_x, float)
    y = np.asarray(campioni_y, float)
    e, n = gb2utm(x, y)
    M = np.column_stack([x, y, np.ones_like(x)])
    ce, *_ = np.linalg.lstsq(M, e, rcond=None)
    cn, *_ = np.linalg.lstsq(M, n, rcond=None)
    return ce, cn
