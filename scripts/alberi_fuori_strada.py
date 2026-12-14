"""Alberi fuori dalla carreggiata e dai palazzi (25/11/2026; Lorenzo: «citazione omessa»). Il controllo `scripts/controlli/piccole_cose_25-11.py` ha trovato alberi in mezzo alla strada: quelli
generati nei boschi e nei giardini alberati (la forma del bosco nella carta a volte copre la strada) e qualche albero del
censimento a 1-2 m dal marciapiede (scarto di posizione tra censimento e carta).
Regole: gli alberi generati (quinto numero 1) e quelli da foto aerea (2) in carreggiata o dentro un palazzo si tolgono;
quelli del censimento (0) e dei viali (3, 4) in carreggiata a meno di 2 m dal bordo si spostano sul bordo, 40 cm fuori dalla
carreggiata, se lì non c'è un palazzo; gli altri restano dove sono (sono misure vere) e si contano.
Lavora su un file già fatto, con copia del file di prima in archivio/.
Uso: python -X utf8 scripts/alberi_fuori_strada.py <file.json> [--scrivi]   (senza --scrivi conta e basta)"""
import gzip
import json
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

R = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(R / "scripts"))
import strade  # noqa: E402

CEL = 0.25
STRADA = list(strade.STRADA_O_INCROCIO)


def maschera_palazzi(d, lato):
    n = int(lato / CEL)
    im = Image.new("1", (n, n), 0)
    dr = ImageDraw.Draw(im)
    for e in d["edifici"]:
        for k, a in enumerate(e["r"]):
            p = np.asarray(a, float).reshape(-1, 2)
            dr.polygon([(x / CEL, (lato - y) / CEL) for x, y in p], fill=0 if k else 1)
    return np.asarray(im, bool)


def main():
    f = Path(sys.argv[1])
    scrivi = "--scrivi" in sys.argv
    d = json.loads(f.read_text(encoding="utf-8"))
    lato = d.get("lato", 2000)
    g = strade.Griglia(d["suolo"], lato)
    m = maschera_palazzi(d, lato)

    def in_palazzo(P):
        c, r = int(P[0] / CEL), int((lato - P[1]) / CEL)
        return 0 <= r < m.shape[0] and 0 <= c < m.shape[1] and bool(m[r, c])

    th = np.linspace(0, 2 * np.pi, 32, endpoint=False)
    giri = np.column_stack([np.cos(th), np.sin(th)])
    nuovi, conti = [], {"tolti_in_strada": 0, "tolti_in_palazzo": 0, "spostati": 0, "lasciati_in_strada": 0}
    for a in d["alberi"]:
        P = np.array(a[:2], float)
        orig = a[4] if len(a) > 4 else 0
        su_strada = g.a(*P)[0] in strade.STRADA_O_INCROCIO
        if orig in (1, 2) and in_palazzo(P):
            conti["tolti_in_palazzo"] += 1
            continue
        if not su_strada:
            nuovi.append(a)
            continue
        if orig in (1, 2):
            conti["tolti_in_strada"] += 1
            continue
        nuovo = None
        for r in np.arange(0.25, 2.01, 0.25):
            Q = P + r * giri
            fuori = np.nonzero(~np.isin(g.a(*Q.T), STRADA))[0]
            if len(fuori):
                u = giri[fuori[0]]
                cand = P + u * (r + 0.4)
                if not np.isin(g.a(*cand), STRADA)[0] and not in_palazzo(cand):
                    nuovo = cand
                break
        if nuovo is None:
            conti["lasciati_in_strada"] += 1
            nuovi.append(a)
            continue
        conti["spostati"] += 1
        nuovi.append([round(float(nuovo[0]), 1), round(float(nuovo[1]), 1), *a[2:]])
    print(f"{f.name}: alberi {len(d['alberi'])} -> {len(nuovi)} | {conti}")
    if not scrivi:
        return
    arch = R / "archivio" / "alberi_fuori_strada_25-11"
    arch.mkdir(parents=True, exist_ok=True)
    if not (arch / f.name).exists():
        shutil.copy2(f, arch / f.name)
    d["alberi"] = nuovi
    testo = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
    f.write_text(testo, encoding="utf-8")
    gz = f.with_suffix(f.suffix + ".gz")
    if gz.exists():
        gz.write_bytes(gzip.compress(testo.encode("utf-8"), 9))
    print("  scritto", f, "; copia di prima in", arch / f.name)


if __name__ == "__main__":
    main()
