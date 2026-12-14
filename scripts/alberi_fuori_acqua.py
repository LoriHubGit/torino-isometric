"""Toglie gli alberi piantati nell'acqua (24/11/2026). Lorenzo, 24/11 sera: «citazione omessa» sono strane; nelle foto
alcuni alberi stavano dentro la vasca delle fontane e nel Po. Succede perché gli alberi generati (nei boschi e nei giardini
alberati) e quelli trovati nella foto aerea non guardano le fontane e le vasche della carta (`piazze.cose`, tipo fontana o
vasca) né il suolo "acqua"; anche qualche albero del censimento cade nell'acqua (posizione imprecisa sulla riva).
Regola: via ogni albero il cui tronco sta dentro una fontana, una vasca o il suolo "acqua", meno quelli sopra un ponte.
Lavora su un file già fatto (centro o quadrato), con copia del file di prima in archivio/. I lampioni nell'acqua li conta
soltanto: quelli sui ponti sono giusti (la carta mette l'acqua anche sotto i ponti).
Uso: python -X utf8 scripts/alberi_fuori_acqua.py <file.json> [--scrivi]   (senza --scrivi conta e basta)"""
import gzip
import json
import shutil
import sys
from collections import Counter
from pathlib import Path

import numpy as np

R = Path(__file__).resolve().parents[1]
ORIGINE = {0: "censimento", 1: "generato", 2: "foto aerea", 3: "lungo le strade"}


def dentro(P, a):
    """Punti P (n, 2) dentro l'anello a (m, 2), regola pari-dispari."""
    x, y = a[:, 0], a[:, 1]
    x1, y1 = np.roll(x, -1), np.roll(y, -1)
    px, py = P[:, 0:1], P[:, 1:2]
    c = ((y > py) != (y1 > py)) & (px < (x1 - x) * (py - y) / np.where(y1 - y == 0, 1e-12, y1 - y) + x)
    return c.sum(1) % 2 == 1


def in_qualcuno(P, anelli):
    m = np.zeros(len(P), bool)
    for a in anelli:
        lo, hi = a.min(0), a.max(0)
        s = (P[:, 0] >= lo[0]) & (P[:, 0] <= hi[0]) & (P[:, 1] >= lo[1]) & (P[:, 1] <= hi[1])
        if s.any():
            m[s] ^= dentro(P[s], a)  # ^=: un buco dentro una forma (isola) annulla
    return m


def main():
    f = Path(sys.argv[1])
    scrivi = "--scrivi" in sys.argv
    d = json.loads(f.read_text(encoding="utf-8"))
    anello = lambda a: np.asarray(a, float).reshape(-1, 2)
    acqua = []
    for c in (d.get("piazze") or {}).get("cose", []):
        if c["t"] in ("fontana", "vasca"):
            acqua.append([anello(a) for a in c["r"]])
    for s in d["suolo"]:
        if s["t"] == "acqua":
            acqua.append([anello(a) for a in s["r"]])
    ponti = [anello(a) for p in d.get("ponti", []) for a in p["r"]]

    def bagnati(P):
        if len(P) == 0:
            return np.zeros(0, bool)
        m = np.zeros(len(P), bool)
        for anelli in acqua:  # ogni forma con i suoi buchi
            m |= in_qualcuno(P, anelli)
        return m & ~in_qualcuno(P, ponti)

    T = np.array([a[:2] for a in d["alberi"]], float)
    via = bagnati(T)
    quali = Counter(ORIGINE.get(a[4] if len(a) > 4 else 0, "?") for a, v in zip(d["alberi"], via) if v)
    L = np.asarray(d["strade"].get("lampioni", []), float).reshape(-1, 2)
    print(f"{f.name}: alberi {len(T)}, nell'acqua {int(via.sum())} {dict(quali)}; lampioni nell'acqua fuori dai ponti {int(bagnati(L).sum())}")
    if not scrivi or not via.any():
        return
    arch = R / "archivio" / "alberi_fuori_acqua_24-11"
    arch.mkdir(parents=True, exist_ok=True)
    if not (arch / f.name).exists():
        shutil.copy2(f, arch / f.name)
    d["alberi"] = [a for a, v in zip(d["alberi"], via) if not v]
    testo = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
    f.write_text(testo, encoding="utf-8")
    gz = f.with_suffix(f.suffix + ".gz")
    if gz.exists():
        gz.write_bytes(gzip.compress(testo.encode("utf-8"), 9))
    print("  scritto", f, "(+ .gz)" if gz.exists() else "", "; copia di prima in", arch / f.name)


if __name__ == "__main__":
    main()
