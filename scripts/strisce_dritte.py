"""Strisce pedonali dritte, da un marciapiede all'altro (25/11/2026). Lorenzo: «citazione omessa».
Perché erano storte: le strisce nascono dal percorso del pedone di OpenStreetMap (`strade.strisce`), che spesso attraversa
in diagonale; la fascia disegnata è larga 3,2 m lungo quel segmento (`web/strade.js:116`), quindi una striscia di sbieco
mette gli spigoli sul marciapiede.
Regola: per ogni striscia si tiene il punto di mezzo (se cade fuori dalla carreggiata, il punto di carreggiata più vicino
entro 2,5 m); la striscia diventa perpendicolare alla strada che attraversa: tra le vie per auto di OpenStreetMap
(`strade.STRADE_AUTO`, spostate di `SCARTO_OSM`) a meno di 12 m dal punto si prende quella la cui perpendicolare è più
vicina all'angolo di adesso (al massimo 45 gradi di differenza). Prima prova (traversata più corta tra gli angoli
vicini) scartata: agli imbocchi degli incroci tagliava l'angolo in diagonale. Le due estremità sono i due bordi della
carreggiata (`strade.CARREGGIATA`) lungo quella perpendicolare. Si scarta la striscia se la traversata viene sotto 2,5 m o sopra 20 m (incroci larghi) o più lunga di 1,5 volte
quella di prima più 3 m, e in quel caso resta com'era. Lavora su un file già fatto, con copia del file di prima in archivio/.
Uso: python -X utf8 scripts/strisce_dritte.py <file.json> [--scrivi]   (il file OpenStreetMap si trova dall'origine del file)   (senza --scrivi misura e basta)"""
import gzip
import json
import shutil
import sys
from pathlib import Path

import numpy as np

R = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(R / "scripts"))
import strade  # noqa: E402

PASSO = 0.1


def traversata(griglia, C, ang):
    """Distanze dal punto C ai due bordi della carreggiata lungo la direzione ang (radianti)."""
    u = np.array([np.cos(ang), np.sin(ang)])
    t = np.arange(PASSO, 20.01, PASSO)
    out = []
    for verso in (1, -1):
        Q = C + np.outer(t * verso, u)
        su = np.isin(griglia.a(*Q.T), list(strade.CARREGGIATA))
        fuori = np.nonzero(~su)[0]
        out.append(t[fuori[0]] - PASSO if len(fuori) else 20.0)
    return out


def vie_auto(d):
    o = d.get("origine_utm32", [395910, 4990205])
    lato = d.get("lato", 2000)
    nome = f"osm_strade_{o[0] + lato // 2}_{o[1] + lato // 2}_{lato}.json"
    osm = strade.Osm(json.loads((R / "dati" / "grezzi" / nome).read_text(encoding="utf-8")), o[0], o[1])
    seg = [(a, b) for v in osm.vie if v["t"].get("highway") in strade.STRADE_AUTO for a, b in zip(v["p"], v["p"][1:])]
    return np.array([[*a, *b] for a, b in seg], float)


def direzione_strada(vie, C, a0):
    """Angolo della perpendicolare alla via per auto vicina (entro 12 m) che più somiglia all'angolo a0; None se nessuna."""
    A, B = vie[:, :2], vie[:, 2:]
    D = B - A
    L2 = np.maximum((D ** 2).sum(1), 1e-9)
    s = np.clip(((C - A) * D).sum(1) / L2, 0, 1)
    dist = np.hypot(*(A + D * s[:, None] - C).T)
    meglio = None
    for k in np.nonzero(dist < 12)[0]:
        perp = np.arctan2(D[k, 1], D[k, 0]) + np.pi / 2
        diff = abs((perp - a0 + np.pi / 2) % np.pi - np.pi / 2)
        if diff <= np.radians(45) and (meglio is None or (diff, dist[k]) < meglio[:2]):
            meglio = (diff, dist[k], perp)
    if meglio is None:
        return None
    # verso come a0 (la striscia non cambia lato)
    perp = meglio[2]
    return perp if np.cos(perp - a0) >= 0 else perp + np.pi


def unisci_pezzi(S):
    """Una striscia lunga è spesso spezzata in più segmenti sulla stessa linea (tra binari e salvagenti): si uniscono i
    pezzi con angolo entro 10 gradi, sulla stessa retta (entro 1,5 m) e con estremi vicini (entro 8 m)."""
    n = len(S)
    capo = list(range(n))

    def radice(i):
        while capo[i] != i:
            capo[i] = capo[capo[i]]
            i = capo[i]
        return i
    A, B = S[:, :2], S[:, 2:]
    C = (A + B) / 2
    ang = np.arctan2(B[:, 1] - A[:, 1], B[:, 0] - A[:, 0])
    for i in range(n):
        vic = np.nonzero(np.hypot(*(C - C[i]).T) < 15)[0]
        u = np.array([np.cos(ang[i]), np.sin(ang[i])])
        for j in vic:
            if j <= i:
                continue
            da = abs((ang[j] - ang[i] + np.pi / 2) % np.pi - np.pi / 2)
            w = C[j] - C[i]
            lontano = abs(u[0] * w[1] - u[1] * w[0])
            estremi = min(np.hypot(*(P - Q)) for P in (A[i], B[i]) for Q in (A[j], B[j]))
            if da < np.radians(10) and lontano < 1.5 and estremi < 8:
                capo[radice(j)] = radice(i)
    gruppi = {}
    for i in range(n):
        gruppi.setdefault(radice(i), []).append(i)
    out = []
    for g in gruppi.values():
        if len(g) == 1:
            out.append((A[g[0]], B[g[0]], 1))
            continue
        P = np.vstack([A[g], B[g]])
        u = B[g[0]] - A[g[0]]
        u = u / max(np.hypot(*u), 1e-9)
        s = (P - P.mean(0)) @ u
        out.append((P.mean(0) + u * s.min(), P.mean(0) + u * s.max(), len(g)))
    return out


def sulla_strada(griglia, P):
    return np.isin(griglia.a(*np.atleast_2d(P).T), list(strade.CARREGGIATA))


def main():
    f = Path(sys.argv[1])
    scrivi = "--scrivi" in sys.argv
    d = json.loads(f.read_text(encoding="utf-8"))
    lato = d.get("lato", 2000)
    griglia = strade.Griglia(d["suolo"], lato)
    vie = vie_auto(d)
    S = np.asarray(d["strade"]["strisce"], float).reshape(-1, 4)
    nuove, conti = [], {"rifatte": 0, "lasciate": 0, "storte_oltre_10_gradi": 0, "fascia_fuori_prima": 0, "fascia_fuori_dopo": 0}
    giri = []

    def fuori_fascia(A, B):
        """Quota dei punti della fascia (3,2 m di larghezza) che cade fuori dalla carreggiata."""
        L = np.hypot(*(B - A))
        if L < 0.1:
            return 1.0
        u = (B - A) / L
        n = np.array([-u[1], u[0]])
        k = np.linspace(0.08, 0.92, 7)
        P = np.array([A + (B - A) * s + n * w for s in k for w in (-1.5, 0, 1.5)])
        return 1 - sulla_strada(griglia, P).mean()

    gruppi = unisci_pezzi(S)
    conti["pezzi_uniti"] = sum(k for _, _, k in gruppi if k > 1)
    def originali(A, B, quanti):
        """Se una striscia resta com'era, tornano i suoi pezzi di prima (non quello unito)."""
        if quanti == 1:
            return [(A, B)]
        C = (A + B) / 2
        L = np.hypot(*(B - A)) / 2 + 0.5
        return [(S[i, :2], S[i, 2:]) for i in range(len(S)) if np.hypot(*((S[i, :2] + S[i, 2:]) / 2 - C)) <= L]

    for A, B, quanti in gruppi:
        C = (A + B) / 2
        a0 = np.arctan2(*(B - A)[::-1])
        if not sulla_strada(griglia, C)[0]:
            # il punto di carreggiata più vicino entro 2,5 m
            best = None
            for r in np.arange(0.25, 2.51, 0.25):
                th = np.linspace(0, 2 * np.pi, 24, endpoint=False)
                Q = C + r * np.column_stack([np.cos(th), np.sin(th)])
                ok = np.nonzero(sulla_strada(griglia, Q))[0]
                if len(ok):
                    best = Q[ok[0]]
                    break
            if best is None:
                nuove.append((A, B))
                conti["lasciate"] += 1
                continue
            C = best
        ang = direzione_strada(vie, C, a0)
        if ang is None:
            nuove.extend(originali(A, B, quanti))
            conti["lasciate"] += 1
            continue
        g = int(round(np.degrees((ang - a0 + np.pi / 2) % np.pi - np.pi / 2)))
        u = np.array([np.cos(ang), np.sin(ang)])
        L0 = float(np.hypot(*(B - A)))
        # tratto di prima proiettato sulla retta nuova, poi ogni capo va fino al bordo: avanti finché c'è carreggiata
        # (al massimo 5 m), indietro se il capo era sul marciapiede
        s1, s2 = sorted(((A - C) @ u, (B - C) @ u))

        def bordo(s, verso):
            if sulla_strada(griglia, C + u * s)[0]:
                k = np.arange(PASSO, 5.01, PASSO)
                su = sulla_strada(griglia, C + np.outer(s + verso * k, u))
                fuori = np.nonzero(~su)[0]
                return s + verso * (k[fuori[0]] - PASSO if len(fuori) else 5.0)
            k = np.arange(PASSO, abs(s) + PASSO, PASSO)
            su = sulla_strada(griglia, C + np.outer(s - verso * k, u))
            dentro = np.nonzero(su)[0]
            return s - verso * k[dentro[0]] if len(dentro) else 0.0
        s1, s2 = bordo(s1, -1), bordo(s2, 1)
        if not (2.5 <= s2 - s1 <= 25) or s2 - s1 > 1.5 * L0 + 3:
            nuove.extend(originali(A, B, quanti))
            conti["lasciate"] += 1
            continue
        # pezzi sulla carreggiata (i salvagenti e le isole in mezzo restano senza strisce, come prima)
        ss = np.arange(s1, s2 + 1e-6, PASSO)
        su = sulla_strada(griglia, C + np.outer(ss, u))
        pezzi, inizio = [], None
        for k, v in enumerate(su):
            if v and inizio is None:
                inizio = ss[k]
            if (not v or k == len(su) - 1) and inizio is not None:
                fine = ss[k] if v else ss[k - 1]
                if fine - inizio >= 1.5:
                    pezzi.append((C + u * inizio, C + u * fine))
                inizio = None
        if not pezzi:
            nuove.extend(originali(A, B, quanti))
            conti["lasciate"] += 1
            continue
        conti["rifatte"] += 1
        if abs(g) > 10:
            conti["storte_oltre_10_gradi"] += 1
        conti["fascia_fuori_prima"] += fuori_fascia(A, B) > 0.15
        conti["fascia_fuori_dopo"] += max(fuori_fascia(P, Q) for P, Q in pezzi) > 0.15
        giri.append(abs(g))
        nuove.extend(pezzi)
    print(f"{f.name}: strisce {len(S)} | {conti} | correzione d'angolo mediana {np.median(giri) if giri else 0:.0f} gradi, "
          f"massima {max(giri) if giri else 0} gradi")
    if not scrivi:
        return
    arch = R / "archivio" / "strisce_dritte_25-11"
    arch.mkdir(parents=True, exist_ok=True)
    if not (arch / f.name).exists():
        shutil.copy2(f, arch / f.name)
    d["strade"]["strisce"] = [round(float(v), 1) for A, B in nuove for v in (*A, *B)]
    testo = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
    f.write_text(testo, encoding="utf-8")
    gz = f.with_suffix(f.suffix + ".gz")
    if gz.exists():
        gz.write_bytes(gzip.compress(testo.encode("utf-8"), 9))
    print("  scritto", f, "; copia di prima in", arch / f.name)


if __name__ == "__main__":
    main()
