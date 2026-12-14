"""Tetti a falde calcolati dalla pianta degli edifici.

La carta tecnica del Comune dà la quota della gronda (il bordo del tetto) ma non la
forma del tetto. Qui la si calcola come fa un carpentiere: da ogni muro esterno sale
una falda con la stessa pendenza; le falde si incontrano nei colmi e nei displuvi.
È il "tetto a padiglione" che si ottiene dallo "straight skeleton" della pianta.

Muri in comune con un altro edificio (muri di confine): da lì non sale nessuna falda;
il tetto finisce contro quel muro (timpano). Così una fila di palazzi su una via ha
tetti a due falde, uno verso la via e uno verso il cortile, come a Torino.

Metodo (approssimato, adatto alla pixel art): per ogni edificio si disegna la pianta
su una griglia di 0,5 m. Ogni cella sceglie la falda più bassa tra quelle che la
"vedono" (il muro è davanti e la cella sta dentro il cuneo delimitato dalle bisettrici
dei suoi due angoli). L'altezza della cella è la distanza dal muro per la pendenza.
Poi le celle della stessa falda diventano un poligono, che il browser triangola.
Il risultato è dichiarato come calcolato, non misurato.
"""
import numpy as np
from PIL import Image, ImageDraw

CELLA = 0.5          # metri
PENDENZA = 0.42      # salita per metro (circa 23 gradi, tetto in coppi)
SALITA_MAX = 6.0     # metri: oltre, il tetto diventa piano (palazzi molto profondi)
# 14/11/2026: un muro di confine resta senza falda solo se lungo quel muro il tetto sale poco, come in un timpano
# normale. Se la falda che arriva da un muro lontano gli arriva in media più alta di così, la falda parte anche da lui.
# Prima chiese e maniche dei cortili, con un solo muro libero, avevano una falda unica che saliva fino a 6 m.
SALITA_CONFINE = 3.0  # metri (scelta nostra: un timpano di un palazzo profondo 14 m arriva in media a circa 1,5 m)


def orienta(anelli):
    """Anello esterno antiorario, buchi orari (l'interno resta a sinistra di ogni lato)."""
    out = []
    for k, a in enumerate(anelli):
        a = np.asarray(a, float)
        if len(a) > 1 and np.allclose(a[0], a[-1]):
            a = a[:-1]
        x, y = a[:, 0], a[:, 1]
        area = 0.5 * (np.dot(x, np.roll(y, -1)) - np.dot(np.roll(x, -1), y))
        if (k == 0 and area < 0) or (k > 0 and area > 0):
            a = a[::-1]
        out.append(a)
    return out


def semplifica(a, tol=0.3):
    """Toglie i vertici quasi allineati e i lati cortissimi (dati CAD rumorosi)."""
    pts = list(a)
    cambiato = True
    while cambiato and len(pts) > 3:
        cambiato = False
        for i in range(len(pts)):
            p0, p1, p2 = np.asarray(pts[i - 1]), np.asarray(pts[i]), np.asarray(pts[(i + 1) % len(pts)])
            d = p2 - p0
            ln = np.hypot(*d)
            if ln < 1e-9:
                dist = np.hypot(*(p1 - p0))
            else:
                dist = abs(d[0] * (p1 - p0)[1] - d[1] * (p1 - p0)[0]) / ln
            if dist < tol or np.hypot(*(p1 - p0)) < 0.4:
                pts.pop(i)
                cambiato = True
                break
    return np.array(pts)


def lati(anelli, pesi):
    """Lista dei lati: (A, B, normale interna, direzione, lunghezza, peso, velocità A, velocità B)."""
    out = []
    for a, w in zip(anelli, pesi):
        n = len(a)
        dirs = []
        norms = []
        for i in range(n):
            d = a[(i + 1) % n] - a[i]
            ln = np.hypot(*d)
            d = d / ln if ln > 0 else np.array([1.0, 0.0])
            dirs.append(d)
            norms.append(np.array([-d[1], d[0]]))
        # velocità dei vertici: v·n1 = w1, v·n2 = w2 (lato entrante e uscente)
        vel = []
        for i in range(n):
            n1, n2 = norms[i - 1], norms[i]
            w1, w2 = w[i - 1], w[i]
            M = np.array([n1, n2])
            det = np.linalg.det(M)
            if abs(det) < 1e-3:
                v = n2 * max(w1, w2)
            else:
                v = np.linalg.solve(M, np.array([w1, w2], float))
            nv = np.hypot(*v)
            if nv > 8:  # angoli acutissimi: si limita
                v = v / nv * 8
            vel.append(v)
        for i in range(n):
            A, B = a[i], a[(i + 1) % n]
            out.append((A, B, norms[i], dirs[i], float(np.hypot(*(B - A))), w[i], vel[i], vel[(i + 1) % n]))
    return out


def douglas_peucker(p, tol):
    if len(p) < 3:
        return p
    a, b = p[0], p[-1]
    d = b - a
    ln = np.hypot(*d)
    if ln < 1e-9:
        dist = np.hypot(*(p - a).T)
    else:
        dist = np.abs(d[0] * (p[:, 1] - a[1]) - d[1] * (p[:, 0] - a[0])) / ln
    i = int(np.argmax(dist))
    if dist[i] > tol:
        return np.vstack([douglas_peucker(p[:i + 1], tol)[:-1], douglas_peucker(p[i:], tol)])
    return np.array([a, b])


def tetto(anelli, pesi, salita_max=SALITA_MAX, pendenza=PENDENZA):
    """Calcola le falde di un edificio.

    anelli: [esterno, buchi...] in metri (già orientati con orienta()).
    pesi: per ogni anello, lista 0/1 per ogni lato (0 = muro di confine).
    Ritorna (falde, griglia) dove falde = lista di dict {"xy": Nx2, "dz": N} (dz = altezza
    sopra la gronda) e griglia = (x0, y0, matrice delle altezze sopra la gronda, NaN fuori).
    """
    tutti = np.vstack(anelli)
    x0, y0 = tutti.min(axis=0) - CELLA
    x1, y1 = tutti.max(axis=0) + CELLA
    nx = int(np.ceil((x1 - x0) / CELLA))
    ny = int(np.ceil((y1 - y0) / CELLA))
    img = Image.new("L", (nx, ny), 0)
    d = ImageDraw.Draw(img)
    for k, a in enumerate(anelli):
        pts = [((x - x0) / CELLA - 0.5, (y - y0) / CELLA - 0.5) for x, y in a]
        d.polygon(pts, fill=1 if k == 0 else 0)
    dentro = np.asarray(img, bool)  # righe = y crescente (non capovolto)
    jj, ii = np.nonzero(dentro)
    if len(ii) == 0:
        return [], (x0, y0, np.full((ny, nx), np.nan))
    px = x0 + (ii + 0.5) * CELLA
    py = y0 + (jj + 0.5) * CELLA
    elenco = lati(anelli, pesi)
    hcap = salita_max / pendenza
    migliore = np.full(len(px), np.inf)
    quale = np.full(len(px), -1)
    for k, (A, B, n, dr, L, w, vA, vB) in enumerate(elenco):
        if w == 0 or L < 0.3:
            continue
        rx, ry = px - A[0], py - A[1]
        h = rx * n[0] + ry * n[1]
        s = rx * dr[0] + ry * dr[1]
        sA = (vA @ dr) * h
        sB = L + (vB @ dr) * h
        ok = (h > -CELLA) & (s >= sA - CELLA) & (s <= sB + CELLA)
        meglio = ok & (h < migliore)
        migliore[meglio] = h[meglio]
        quale[meglio] = k
    # celle senza nessuna falda (casi strani): prendono il lato esterno più vicino
    vuote = quale < 0
    if vuote.any():
        for k, (A, B, n, dr, L, w, vA, vB) in enumerate(elenco):
            if w == 0:
                continue
            rx, ry = px[vuote] - A[0], py[vuote] - A[1]
            t = np.clip((rx * dr[0] + ry * dr[1]) / max(L, 1e-6), 0, 1)
            dd = np.hypot(rx - t * L * dr[0], ry - t * L * dr[1])
            sub = np.nonzero(vuote)[0]
            meglio = dd < migliore[sub]
            migliore[sub[meglio]] = dd[meglio]
            quale[sub[meglio]] = k
    altezze = np.full((ny, nx), np.nan)
    altezze[jj, ii] = np.clip(migliore, 0, hcap) * pendenza
    # Etichette: numero della falda per ogni cella; PIANA = parte in cima oltre hcap.
    PIANA = len(elenco)
    etich = np.full((ny, nx), -1)
    etich[jj, ii] = np.where(migliore > hcap, PIANA, quale)
    falde = []
    for k in np.unique(etich):
        if k < 0:
            continue
        m = etich == k
        # si allarga di una cella: le falde vicine si sovrappongono un poco (niente fessure)
        # e il tetto sporge di mezzo metro oltre il muro, come una gronda vera
        m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
        for anelli_k in contorni(m):
            rings = []
            for anello in anelli_k:
                xy = np.column_stack([x0 + anello[:, 0] * CELLA, y0 + anello[:, 1] * CELLA])
                if k == PIANA:
                    dz = np.full(len(xy), hcap * pendenza)
                else:
                    A, B, n, dr, L, w, vA, vB = elenco[k]
                    h = (xy - A) @ n
                    dz = np.clip(h, -1.2, hcap) * pendenza
                rings.append((xy, dz))
            falde.append({"anelli": rings, "piana": k == PIANA})
    return falde, (x0, y0, altezze)


def pesi_falde_lunghe(anelli, pesi, fissi=None, soglia=SALITA_CONFINE, salita_max=SALITA_MAX, pendenza=PENDENZA):
    """Muri di confine che devono mandare su anche loro una falda (14/11/2026).

    Si calcola il tetto veloce (a griglia) con i pesi di partenza e, per ogni muro di confine, si guarda a che
    altezza arriva il tetto lungo quel muro (0,3 m dentro, la mediana: le celle d'angolo a volte sbagliano).
    Se sta sopra 'soglia', il muro diventa libero per il tetto: la falda unica che saliva da un muro lontano si
    divide in due falde che si incontrano in un colmo. Un timpano normale (palazzo tra due vicini) resta com'è.
    fissi: per ogni anello, 1 sui lati da non toccare mai (i tagli sul bordo della mappa).
    Ritorna (pesi nuovi, quanti muri cambiati). Il muro si disegna come prima: cambia solo il tetto."""
    if not any(sum(w) for w in pesi):
        return pesi, 0
    _, (x0, y0, alt) = tetto(anelli, pesi, salita_max, pendenza)
    nuovi = [list(w) for w in pesi]
    cambiati = 0
    for k, (a, w) in enumerate(zip(anelli, pesi)):
        n = len(a)
        for i in range(n):
            if w[i] or (fissi is not None and fissi[k][i]):
                continue
            A, B = a[i], a[(i + 1) % n]
            L = float(np.hypot(*(B - A)))
            if L < 1.0:
                continue
            dr = (B - A) / L
            nrm = np.array([-dr[1], dr[0]])  # verso l'interno (anelli orientati con orienta())
            t = np.linspace(0, L, max(2, int(L / 0.5) + 1))
            P = A + np.outer(t, dr) + 0.3 * nrm
            c = np.clip(((P[:, 0] - x0) / CELLA).astype(int), 0, alt.shape[1] - 1)
            r = np.clip(((P[:, 1] - y0) / CELLA).astype(int), 0, alt.shape[0] - 1)
            v = alt[r, c]
            if float(np.median(np.where(np.isnan(v), 0.0, v))) > soglia:
                nuovi[k][i] = 1
                cambiati += 1
    return nuovi, cambiati


def contorni(m, tol=1.1):
    """Contorni di una maschera di celle (righe = y crescente), in unità di cella.

    Ritorna una lista di poligoni; ogni poligono è [esterno, buchi...], con l'esterno
    antiorario e i buchi orari, già semplificati (tolleranza in celle).
    """
    M = np.pad(m, 1)
    lati = {}
    # bordo inferiore, superiore, sinistro, destro delle celle piene (interno a sinistra)
    for dj, di, tipo in ((-1, 0, "b"), (1, 0, "t"), (0, -1, "l"), (0, 1, "r")):
        vicino = np.roll(np.roll(M, -dj, 0), -di, 1)
        jj, ii = np.nonzero(M & ~vicino)
        for j, i in zip(jj.tolist(), ii.tolist()):
            j -= 1
            i -= 1
            if tipo == "b":
                a, b = (i, j), (i + 1, j)
            elif tipo == "t":
                a, b = (i + 1, j + 1), (i, j + 1)
            elif tipo == "l":
                a, b = (i, j + 1), (i, j)
            else:
                a, b = (i + 1, j), (i + 1, j + 1)
            lati.setdefault(a, []).append(b)
    anelli = []
    while lati:
        inizio = next(iter(lati))
        anello = [inizio]
        prec = None
        cur = inizio
        while True:
            uscite = lati.get(cur)
            if not uscite:
                break
            if len(uscite) == 1 or prec is None:
                nxt = uscite.pop(0)
            else:
                # punto a sella: si gira a sinistra rispetto alla direzione di arrivo
                dx, dy = cur[0] - prec[0], cur[1] - prec[1]
                def svolta(b):
                    ex, ey = b[0] - cur[0], b[1] - cur[1]
                    return dx * ey - dy * ex
                uscite.sort(key=svolta, reverse=True)
                nxt = uscite.pop(0)
            if not uscite:
                del lati[cur]
            prec, cur = cur, nxt
            if cur == inizio:
                break
            anello.append(cur)
        if len(anello) >= 4:
            a = np.array(anello, float)
            a = semplifica_chiuso(a, tol)
            if len(a) >= 3:
                anelli.append(a)
    esterni = [a for a in anelli if area(a) > 0]
    buchi = [a for a in anelli if area(a) < 0]
    poligoni = [[e] for e in esterni]
    for b in buchi:
        for p in poligoni:
            if dentro(p[0], b[0]):
                p.append(b)
                break
    return poligoni


def area(a):
    x, y = a[:, 0], a[:, 1]
    return 0.5 * float(np.dot(x, np.roll(y, -1)) - np.dot(np.roll(x, -1), y))


def dentro(a, p):
    x, y = p
    c = False
    n = len(a)
    for i in range(n):
        xi, yi = a[i]
        xj, yj = a[i - 1]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            c = not c
    return c


def semplifica_chiuso(a, tol):
    """Douglas-Peucker su un anello chiuso: si spezza nei due punti più lontani."""
    i0 = 0
    d = np.hypot(*(a - a[i0]).T)
    i1 = int(np.argmax(d))
    if i1 == 0:
        return a
    p1 = douglas_peucker(np.vstack([a[i0:i1 + 1]]), tol)
    p2 = douglas_peucker(np.vstack([a[i1:], a[:1]]), tol)
    return np.vstack([p1[:-1], p2[:-1]])


# ------------------------------------------------------------ forme esatte (07/11/2026)
# Il metodo a griglia sopra dava colmi a zig-zag e schegge lungo i cortili: 1.462 tetti su 3.612 con
# difetti misurati da scripts/controlli/tetti_difetti.py. Tre cause, tre rimedi:
# 1. rientri, sporgenze e piccoli gradini della pianta generavano una falda ciascuno, ma un tetto vero
#    li ignora: la pianta si semplifica SOLO per il calcolo del tetto; i muri restano quelli veri;
# 2. i confini tra falde venivano ricalcati dalle celle da 0,5 m: ora sono rette vere, perché il confine
#    tra due falde è dove le loro quote si eguagliano;
# 3. la gronda seguiva le celle: ora è una striscia con angoli netti, solo sui muri liberi.
# La griglia resta solo per le altezze lungo i muri (timpani e muri rientrati).

GENERALIZZA = 0.75      # metri: toglie rientri e sporgenze larghi meno del doppio di questo
LATO_MINIMO = 3.0       # metri: sotto questa lunghezza un lato della pianta non genera una falda sua
GRONDA = 0.4            # metri di sporgenza del tetto sui muri liberi
SOVRAPPOSIZIONE = 0.05  # metri: le falde vicine si coprono appena, per non lasciare fessure
PRECISIONE = 0.002      # metri: griglia delle operazioni tra poligoni, le rende stabili


def _aree(g):
    """Le operazioni tra poligoni possono lasciare linee e punti: si tengono solo le aree."""
    from shapely.geometry import MultiPolygon, Polygon
    if g.geom_type in ("Polygon", "MultiPolygon"):
        return g
    parti = []
    for q in getattr(g, "geoms", []):
        if q.geom_type == "Polygon":
            parti.append(q)
        elif q.geom_type in ("MultiPolygon", "GeometryCollection"):
            a = _aree(q)
            parti.extend(getattr(a, "geoms", [a]))
    parti = [q for q in parti if not q.is_empty]
    return MultiPolygon(parti) if parti else Polygon()


def _incrocio(a, b, c, d):
    """Punto d'incontro delle rette a-b e c-d, o None se quasi parallele."""
    r, s = b - a, d - c
    den = r[0] * s[1] - r[1] * s[0]
    if abs(den) < 1e-6 * (np.hypot(*r) * np.hypot(*s) + 1e-9):
        return None
    t = ((c - a)[0] * s[1] - (c - a)[1] * s[0]) / den
    return a + r * t


def _togli_gradini(anello, lato_min):
    """Toglie i lati corti di un anello: gradini, smussi, piccole rientranze.

    Il lato più corto viene eliminato per primo e si riprova, così i lati lunghi restano al loro posto.
    Una mossa si annulla se rende il poligono non valido o ne cambia troppo l'area."""
    from shapely.geometry import Polygon
    pts = [np.asarray(p, float) for p in anello]
    area0 = abs(area(np.array(pts)))
    saltati = set()
    while len(pts) > 4:
        n = len(pts)
        lung = [np.hypot(*(pts[(i + 1) % n] - pts[i])) for i in range(n)]
        cand = [i for i in np.argsort(lung) if lung[i] < lato_min and tuple(np.round(pts[i], 3)) not in saltati]
        if not cand:
            break
        i = int(cand[0])
        z, a, b, c, d, e = (pts[(i - 2) % n], pts[(i - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n], pts[(i + 3) % n])
        u, v = (b - a) / max(np.hypot(*(b - a)), 1e-9), (d - c) / max(np.hypot(*(d - c)), 1e-9)
        dritto = float(u @ v)
        nuovo = None
        if dritto > 0.85:  # gradino: si tiene la retta del vicino più lungo
            if np.hypot(*(b - a)) >= np.hypot(*(d - c)):
                x = _incrocio(a, b, d, e)
                if x is not None:
                    tolti = {i, (i + 1) % n, (i + 2) % n}
                    nuovo = [x if k == i else pts[k] for k in range(n) if k not in tolti or k == i]
            else:
                x = _incrocio(z, a, c, d)
                if x is not None:
                    tolti = {(i - 1) % n, i, (i + 1) % n}
                    nuovo = [x if k == i else pts[k] for k in range(n) if k not in tolti or k == i]
        elif dritto > -0.85:  # smusso o angolo: si prolungano i due vicini fino a toccarsi
            x = _incrocio(a, b, c, d)
            if x is not None and np.hypot(*(x - b)) < 3 * lato_min and np.hypot(*(x - c)) < 3 * lato_min:
                tolti = {i, (i + 1) % n}
                nuovo = [x if k == i else pts[k] for k in range(n) if k not in tolti or k == i]
        if nuovo is not None and len(nuovo) >= 3:
            p = Polygon(nuovo)
            if p.is_valid and abs(p.area - area0) < max(0.12 * area0, lato_min ** 2):
                pts = nuovo
                continue
        saltati.add(tuple(np.round(b, 3)))
    return np.array(pts)


def _generalizza(anelli):
    """Pianta semplificata per il solo calcolo del tetto."""
    import shapely
    from shapely.geometry import Polygon
    from shapely.geometry.polygon import orient
    from shapely.validation import make_valid
    P = Polygon(anelli[0], [a for a in anelli[1:]])
    if not P.is_valid:
        P = make_valid(P)
    P = _aree(shapely.set_precision(_aree(P), PRECISIONE))
    mitre = {"join_style": "mitre", "mitre_limit": 3.0}
    G = P.buffer(GENERALIZZA, **mitre).buffer(-2 * GENERALIZZA, **mitre).buffer(GENERALIZZA, **mitre)
    G = G.simplify(0.15, preserve_topology=True)
    pezzi = []
    lato_min = min(LATO_MINIMO, 0.2 * np.sqrt(max(P.area, 1.0)))
    for g in getattr(G, "geoms", [G]):
        if g.geom_type != "Polygon" or g.area < 4.0:
            continue
        est = _togli_gradini(np.array(g.exterior.coords)[:-1], lato_min)
        buchi = [_togli_gradini(np.array(r.coords)[:-1], lato_min) for r in g.interiors if Polygon(r).area > 6.0]
        q = Polygon(est, buchi)
        if not q.is_valid:
            q = g
        pezzi.append(orient(shapely.set_precision(q, PRECISIONE), 1.0))
    return P, pezzi


def _pesi_da_originale(anello, originali, pesi_orig):
    """Per ogni lato della pianta semplificata: è libero o di confine? Lo dicono i muri veri vicini."""
    A = np.vstack(originali)
    B = np.vstack([np.roll(a, -1, axis=0) for a in originali])
    W = np.concatenate([np.asarray(w, float) for w in pesi_orig])
    AB = B - A
    L2 = np.maximum((AB ** 2).sum(axis=1), 1e-9)
    U = AB / np.sqrt(L2)[:, None]
    out = []
    n = len(anello)
    for i in range(n):
        p0, p1 = anello[i], anello[(i + 1) % n]
        ln = np.hypot(*(p1 - p0))
        if ln < 1e-6:
            out.append(1)
            continue
        dirz = (p1 - p0) / ln
        liberi = confine = 0.0
        for t in (0.1, 0.3, 0.5, 0.7, 0.9):
            q = p0 + (p1 - p0) * t
            s = np.clip(((q - A) * AB).sum(axis=1) / L2, 0, 1)
            d = np.hypot(*(A + AB * s[:, None] - q).T)
            par = np.abs(U @ dirz) > 0.85
            k = np.where(par & (d < 4.0))[0]
            j = k[int(np.argmin(d[k]))] if len(k) else int(np.argmin(d))
            lunghezza = float(np.sqrt(L2[j]))
            if W[j] > 0:
                liberi += lunghezza
            else:
                confine += lunghezza
        out.append(1 if liberi >= confine else 0)
    return out


def _limite(P, anelli, pesi):
    """Fin dove può arrivare il tetto: la pianta vera più la striscia di gronda sui soli muri liberi."""
    from shapely.geometry import Polygon
    import shapely
    strisce = [P]
    for a, w in zip(anelli, pesi):
        n = len(a)
        for i in range(n):
            if not w[i]:
                continue
            A, B = a[i], a[(i + 1) % n]
            ln = np.hypot(*(B - A))
            if ln < 0.1:
                continue
            d = (B - A) / ln
            nr = np.array([-d[1], d[0]])  # interno a sinistra: la gronda va dall'altra parte
            strisce.append(Polygon([A - d * GRONDA, B + d * GRONDA, B + d * GRONDA - nr * GRONDA, A - d * GRONDA - nr * GRONDA]))
    return _aree(shapely.union_all([_aree(s) for s in strisce if s.is_valid], grid_size=PRECISIONE))


def _griglia_da_falde(falde, bounds, hcap, pendenza):
    """Altezze sopra la gronda su celle da 0,5 m, prese dalle falde esatte (14/11/2026).

    Prima la griglia per i timpani veniva dal metodo veloce, che negli angoli a volte dava 6 m: 43 timpani
    spuntavano fino a 5 m sopra il tetto vero. Ora ogni cella prende l'altezza della falda che la copre."""
    x0, y0, x1, y1 = bounds
    x0, y0 = x0 - 1.0, y0 - 1.0
    nx = int(np.ceil((x1 + 1.0 - x0) / CELLA))
    ny = int(np.ceil((y1 + 1.0 - y0) / CELLA))
    quale = np.full((ny, nx), -1)
    for k, f in enumerate(falde):
        tutti = np.vstack([xy for xy, _ in f["anelli"]])
        c0 = max(int(np.floor((tutti[:, 0].min() - x0) / CELLA)) - 1, 0)
        r0 = max(int(np.floor((tutti[:, 1].min() - y0) / CELLA)) - 1, 0)
        c1 = min(int(np.ceil((tutti[:, 0].max() - x0) / CELLA)) + 2, nx)
        r1 = min(int(np.ceil((tutti[:, 1].max() - y0) / CELLA)) + 2, ny)
        if c1 <= c0 or r1 <= r0:
            continue
        img = Image.new("L", (c1 - c0, r1 - r0), 0)
        d = ImageDraw.Draw(img)
        for j, (xy, _) in enumerate(f["anelli"]):
            d.polygon([((x - x0) / CELLA - 0.5 - c0, (y - y0) / CELLA - 0.5 - r0) for x, y in xy], fill=1 if j == 0 else 0)
        m = np.asarray(img, bool)
        quale[r0:r1, c0:c1][m] = k
    altezze = np.full((ny, nx), np.nan)
    jj, ii = np.nonzero(quale >= 0)
    px = x0 + (ii + 0.5) * CELLA
    py = y0 + (jj + 0.5) * CELLA
    for k, f in enumerate(falde):
        sel = quale[jj, ii] == k
        if not sel.any():
            continue
        if f.get("piana") or "piano" not in f:
            altezze[jj[sel], ii[sel]] = hcap * pendenza
        else:
            n, c = f["piano"]
            altezze[jj[sel], ii[sel]] = np.clip(px[sel] * n[0] + py[sel] * n[1] - c, 0, hcap) * pendenza
    return x0, y0, altezze


def _sul_riquadro(A, B, riquadro, tol=0.3):
    """Il lato A-B corre sul bordo del riquadro (con un po' di tolleranza: la pianta semplificata si sposta appena)?"""
    x0, y0, x1, y1 = riquadro
    return any(abs(A[ax] - v) < tol and abs(B[ax] - v) < tol for ax, vals in ((0, (x0, x1)), (1, (y0, y1))) for v in vals)


def tetto_esatto(anelli, pesi, salita_max=SALITA_MAX, pendenza=PENDENZA, pesi_gronda=None, riquadro=None):
    """Come tetto(), ma con falde a contorni esatti. Ritorna lo stesso formato.

    pesi: da quali muri sale una falda (1) e quali no (0). pesi_gronda: su quali muri il tetto sporge con la
    gronda (14/11/2026: non sui tagli del bordo della mappa né verso i vicini più bassi); se manca, come pesi.
    riquadro: (x0, y0, x1, y1) oltre cui il tetto non va (il quadrato della mappa: la gronda di un muro che
    arriva al bordo sporgeva di 0,4 m oltre la fine del terreno)."""
    import shapely
    from shapely.geometry import MultiPolygon, Polygon, box
    from shapely.geometry.polygon import orient
    P, pezzi = _generalizza(anelli)
    if not pezzi:
        return tetto(anelli, pesi, salita_max, pendenza)
    hcap = salita_max / pendenza
    x0, y0, x1, y1 = P.bounds
    M = 40.0
    tela = box(x0 - M, y0 - M, x1 + M, y1 + M)
    GRANDE = max(x1 - x0, y1 - y0) + M
    centro = np.array([(x0 + x1) / 2, (y0 + y1) / 2])
    limite = _limite(P, anelli, pesi if pesi_gronda is None else pesi_gronda)
    if riquadro is not None:
        limite = _aree(shapely.intersection(limite, box(*riquadro), grid_size=PRECISIONE))
    taglia = lambda a, b: _aree(shapely.intersection(_aree(a), _aree(b), grid_size=PRECISIONE))
    togli = lambda a, b: _aree(shapely.difference(_aree(a), _aree(b), grid_size=PRECISIONE))

    def semipiano(n, c):
        """Poligono dei punti con n·p < c, tagliato sulla tela."""
        ln = np.hypot(*n)
        if ln < 1e-9:
            return tela if c > 0 else None
        n, c = n / ln, c / ln
        o = centro + n * (c - float(n @ centro))  # il punto della retta più vicino all'edificio, non all'origine
        d = np.array([-n[1], n[0]])
        L = 4 * GRANDE
        return _aree(Polygon([o + d * L, o - d * L, o - d * L - n * L, o + d * L - n * L]).intersection(tela))

    falde, piatte, griglie, grezze = [], [], [], []  # grezze: [falda inclinata non ancora rifinita, n, c]
    for gi, G in enumerate(pezzi):
        anelli_g = orienta([np.array(G.exterior.coords)[:-1]] + [np.array(r.coords)[:-1] for r in G.interiors])
        pesi_g = [_pesi_da_originale(a, anelli, pesi) for a in anelli_g]
        if not any(sum(w) for w in pesi_g):
            continue
        # 14/11/2026: la regola dei muri di confine con la falda lunga (pesi_falde_lunghe) si rifà qui, sulla pianta
        # semplificata: il passaggio dai muri veri a quelli semplificati a volte rimetteva "di confine" un muro già
        # liberato, e tornava la falda unica fino a 6 m. I lati sul bordo della mappa restano senza falda.
        fissi_g = None
        if riquadro is not None:
            fissi_g = [[1 if _sul_riquadro(a[i], a[(i + 1) % len(a)], riquadro) else 0 for i in range(len(a))] for a in anelli_g]
            pesi_g = [[0 if f else w for w, f in zip(wr, fr)] for wr, fr in zip(pesi_g, fissi_g)]
            if not any(sum(w) for w in pesi_g):
                continue
        pesi_g, _ = pesi_falde_lunghe(anelli_g, pesi_g, fissi_g, salita_max=salita_max, pendenza=pendenza)
        griglie.append((anelli_g, pesi_g))
        elenco = lati(anelli_g, pesi_g)
        trap, piani = {}, {}
        sotto = LATO_MINIMO + GRONDA  # il piano continua oltre il suo muro, per coprire la pianta vera
        for k, (A, B, n, dr, L, w, vA, vB) in enumerate(elenco):
            if w == 0 or L < 0.05:
                continue
            piani[k] = (n, float(n @ A))
            den = float((vA - vB) @ dr)
            H = min(L / den, GRANDE) if den > 1e-6 else GRANDE
            T = Polygon([A - vA * sotto, B - vB * sotto, B + vB * H, A + vA * H])
            if not T.is_valid:
                T = T.buffer(0)
            if not T.is_empty:
                trap[k] = T
        chiavi = list(trap)
        scatole = [box(*trap[k].bounds) for k in chiavi]
        for ik, k in enumerate(chiavi):
            R = taglia(trap[k], limite)
            if R.is_empty:
                continue
            nk, ck = piani[k]
            for ij, j in enumerate(chiavi):
                if j == k or not scatole[ik].intersects(scatole[ij]):
                    continue
                nj, cj = piani[j]
                basso = semipiano(nj - nk, cj - ck)  # qui la falda j è più bassa della k
                if basso is None:
                    continue
                via = taglia(trap[j], basso)
                if not via.is_empty:
                    R = togli(R, via)
                    if R.is_empty:
                        break
            if R.is_empty:
                continue
            sopra = semipiano(-nk, -(ck + hcap))  # oltre la salita massima il tetto è piano
            if sopra is not None:
                alta = taglia(R, sopra)
                if not alta.is_empty:
                    piatte.append(alta)
                    R = togli(R, alta)
            if not R.is_empty:
                grezze.append([R, nk, ck, gi])
    # 14/11/2026: in ogni punto vale la falda più bassa. Il confronto qui sopra si fa solo tra i lati di uno stesso
    # pezzo della pianta semplificata, ma le falde arrivano fin dove arriva la pianta vera: tra pezzi diversi due falde
    # potevano coprirsi, e la parte piatta in cima (6 m) restava come un tappo sopra falde più basse (89 edifici, tra
    # cui palazzi con cortile; visto dall'agente di Palazzo Barolo). Ora si confrontano tutte le falde tra loro e la
    # parte piatta resta solo dove sotto non c'è nessuna falda inclinata (che è sempre più bassa della cima).
    # Prima però ogni pezzo della pianta semplificata tiene per sé il suo interno: le falde di un altro pezzo, che
    # sporgono oltre il loro muro, lì scenderebbero sotto la gronda e farebbero un solco.
    con_falde = sorted({g[3] for g in grezze})
    if len(con_falde) > 1:
        for g in grezze:
            altri = [pezzi[i] for i in con_falde if i != g[3]]
            g[0] = togli(g[0], shapely.union_all(altri, grid_size=PRECISIONE))
    for a in range(len(grezze)):
        for b in range(a + 1, len(grezze)):
            Ra, na, ca, _ = grezze[a]
            Rb, nb, cb, _ = grezze[b]
            if Ra.is_empty or Rb.is_empty or not box(*Ra.bounds).intersects(box(*Rb.bounds)):
                continue
            comune = taglia(Ra, Rb)
            if comune.is_empty or comune.area < 0.01:
                continue
            basso_a = semipiano(na - nb, ca - cb)  # punti dove la falda a è più bassa della b (come "basso" sopra)
            basso_a = basso_a if basso_a is not None else Polygon()
            grezze[b][0] = togli(Rb, taglia(comune, basso_a))
            grezze[a][0] = togli(Ra, togli(comune, basso_a))
    # Pezzi "sospesi": un pezzo di falda che non tocca il suo muro (nel punto più basso è già oltre 1 m sopra la
    # gronda) è un buco che le falde vicine non coprivano, riempito dal piano di un muro lontano: un triangolo che
    # galleggia sul tetto (78 pezzi dopo le correzioni sopra, tra cui quello accanto a Palazzo Barolo). Il pezzo passa
    # alle falde che lo toccano, e in ogni punto alla più bassa di loro: così il tetto vicino continua.
    sospesa = 1.0 / pendenza
    for k in range(len(grezze)):
        R, nk, ck, _ = grezze[k]
        if R.is_empty:
            continue
        tenuti, sospesi = [], []
        for g in getattr(R, "geoms", [R]):
            if g.geom_type != "Polygon" or g.is_empty:
                continue
            xy = np.array(g.exterior.coords)
            (sospesi if float((xy @ nk - ck).min()) > sospesa else tenuti).append(g)
        if not sospesi:
            continue
        grezze[k][0] = _aree(MultiPolygon(tenuti)) if tenuti else Polygon()
        for g in sospesi:
            vicini = [j for j in range(len(grezze)) if j != k and not grezze[j][0].is_empty and grezze[j][0].distance(g) < 0.2]
            if not vicini:  # nessuno lo tocca: resta com'era
                grezze[k][0] = _aree(shapely.union_all([grezze[k][0], g], grid_size=PRECISIONE))
                continue
            for j in vicini:
                parte = g
                for m in vicini:
                    if m == j:
                        continue
                    b = semipiano(grezze[j][1] - grezze[m][1], grezze[j][2] - grezze[m][2])  # qui j è più bassa di m
                    parte = taglia(parte, b) if b is not None else Polygon()
                    if parte.is_empty:
                        break
                if not parte.is_empty:
                    grezze[j][0] = _aree(shapely.union_all([grezze[j][0], parte], grid_size=PRECISIONE))
    if piatte and grezze:
        inclinate = _aree(shapely.union_all([g[0] for g in grezze if not g[0].is_empty], grid_size=PRECISIONE))
        piatte = [togli(_aree(shapely.union_all(piatte, grid_size=PRECISIONE)), inclinate)]
        # Una cima piatta è vera solo se almeno una falda inclinata ci arriva (la tocca quasi alla salita massima).
        # Se nessuna ci arriva galleggia sul tetto, come i tappi: passa alle falde che la toccano, alla più bassa.
        U = _aree(shapely.union_all(piatte, grid_size=PRECISIONE))
        restano = []
        for g in getattr(U, "geoms", [U]):
            if g.geom_type != "Polygon" or g.is_empty:
                continue
            vicini = [j for j in range(len(grezze)) if not grezze[j][0].is_empty and grezze[j][0].distance(g) < 0.2]
            arriva = not vicini  # nessuna falda la tocca: resta com'è
            for j in vicini:
                Rj, nj, cj, _ = grezze[j]
                contatto = shapely.intersection(Rj.boundary, g.buffer(0.2))
                pts = shapely.get_coordinates(contatto)
                if len(pts) and float((pts @ nj - cj).max()) > hcap - 0.3 / pendenza:
                    arriva = True
                    break
            if arriva:
                restano.append(g)
                continue
            for j in vicini:
                parte = g
                for m in vicini:
                    if m == j:
                        continue
                    b = semipiano(grezze[j][1] - grezze[m][1], grezze[j][2] - grezze[m][2])  # qui j è più bassa di m
                    parte = taglia(parte, b) if b is not None else Polygon()
                    if parte.is_empty:
                        break
                if not parte.is_empty:
                    grezze[j][0] = _aree(shapely.union_all([grezze[j][0], parte], grid_size=PRECISIONE))
        piatte = restano
    for R, nk, ck, _ in grezze:
        for g in getattr(R, "geoms", [R]):
            if g.geom_type != "Polygon" or g.area < 0.25:
                continue
            g2 = orient(g.buffer(SOVRAPPOSIZIONE, join_style="mitre", mitre_limit=2.0).simplify(0.02), 1.0)
            for h in getattr(g2, "geoms", [g2]):
                rings = []
                for r in [h.exterior] + list(h.interiors):
                    xy = np.array(r.coords)[:-1]
                    rings.append((xy, np.clip(xy @ nk - ck, -GRONDA, hcap) * pendenza))
                falde.append({"anelli": rings, "piana": False, "piano": (nk, ck)})
    if piatte:
        U = _aree(shapely.union_all(piatte, grid_size=PRECISIONE))
        for g in getattr(U, "geoms", [U]):
            if g.geom_type != "Polygon" or g.area < 0.25:
                continue
            g2 = orient(g.buffer(SOVRAPPOSIZIONE, join_style="mitre", mitre_limit=2.0).simplify(0.02), 1.0)
            for h in getattr(g2, "geoms", [g2]):
                rings = [(np.array(r.coords)[:-1], np.full(len(r.coords) - 1, hcap * pendenza)) for r in [h.exterior] + list(h.interiors)]
                falde.append({"anelli": rings, "piana": True})
    if not falde:
        return tetto(anelli, pesi, salita_max, pendenza)
    # le altezze lungo i muri (timpani, muri rientrati, tagli sul bordo): dalle falde vere (14/11/2026; prima dalla
    # griglia del metodo veloce sulla pianta semplificata, che negli angoli dava salite fino a 6 m)
    griglia = _griglia_da_falde(falde, P.bounds, hcap, pendenza)
    return falde, griglia


# ------------------------------------------------------------ eccezioni a mano (14/11/2026)
# Edifici il cui tetto la carta non descrive e che le regole sopra (e tipo_tetto in prepara_dati.py) sbagliano. Una voce per
# edificio, vista nella foto aerea 2023 del Comune; per tutti gli altri le regole restano le stesse. Resoconto, con le foto:
# ricerca/correzioni_zone_14-11.md. punto_utm = un punto dentro l'edificio, in coordinate UTM 32N assolute (E, N), lontano dai muri
# (dal 23/11/2026: prima erano metri dall'angolo sud-ovest del centro; prepara_dati.py le converte nei metri locali dell'area
# che calcola e salta le voci che cadono fuori, vedi scripts/mondo.py);
# area = l'area attesa in m2: se l'edificio trovato ha un'area diversa di oltre il 10% l'eccezione non si applica.
# tipo: 'piano' = tetto piatto; 'padiglione' = falde da tutti i muri non tagliati dal bordo; 'capanna' = falde solo dai muri
# lunghi, colmo lungo l'edificio e timpani in testa. pendenza: salita per metro, stima a occhio sulla foto (se manca, PENDENZA).
# Il tipo 'tettoia' (atrio di Porta Nuova) non è un edificio: lo legge coperture() in prepara_dati.py dallo strato indicato.
# Il tipo 'senza tettoie': dentro il riquadro_utm (E0, N0, E1, N1) coperture() non disegna le tettoie della carta.
ECCEZIONI = [
    {"zona": "Z22", "punto_utm": (396402.5, 4990736.7), "area": 543, "tipo": "piano",
     "motivo": "nella foto tetto piatto chiaro con camini; il colore marrone-oliva lo faceva credere a falde"},
    {"zona": "Z33", "punto_utm": (396537.2, 4990958.8), "area": 1968, "tipo": "padiglione",
     "motivo": "Borsa Valori: tetto a volte piegate che salgono da tutti i lati verso un riquadro piatto al centro; "
               "il colore chiaro lo faceva credere piatto"},
    {"zona": "Z35", "punto_utm": (396664.9, 4991376.3), "area": 3781, "tipo": "padiglione", "pendenza": 0.25,
     "motivo": "falde basse chiare con il colmo a metà di ogni manica (riga scura nella foto); disegnato piatto"},
    {"zona": "Z96", "punto_utm": (397838.3, 4991539.5), "area": 884, "tipo": "capanna", "pendenza": 0.3,
     "motivo": "capannone lungo con colmo e lucernari; 'capannone' nella carta diventava sempre piatto"},
    {"zona": "Z96", "punto_utm": (397823.8, 4991549.6), "area": 612, "tipo": "capanna", "pendenza": 0.3,
     "motivo": "capannone accanto, con colmo e pannelli solari sulle falde; anche lui disegnato piatto"},
    {"zona": "Z01", "tipo": "tettoia", "strato": "edifici_minori_o_pertinenza", "descr": "portico non sovracostruito",
     "punto_utm": (395930.0, 4990588.0),
     "motivo": "atrio coperto di Porta Nuova tra il palazzo di testa e i binari: nella foto un grande tetto chiaro; i portici "
               "liberi restano fuori per regola (MINORI_ESCLUSI: molti sono cortili scoperti), questo no. Altezza dalla carta"},
    {"zona": "Campus Einaudi", "tipo": "senza tettoie", "riquadro_utm": (397485, 4991880, 397770, 4992035),
     "motivo": "le 'tettoie' della carta qui sono il bordo del grande tetto bianco che sporge in cima agli edifici: disegnate "
               "a 6 m facevano un anello sbagliato nel cortile. Non si disegnano; l'altezza vera del tetto non è nei dati"},
]


def pesi_eccezione(anelli, tagli, tipo):
    """Da quali muri sale una falda per un'eccezione a falde. 'padiglione': tutti tranne i tagli sul bordo della mappa.
    'capanna': solo i muri paralleli (entro 20 gradi) alla direzione dei muri più lunghi, cioè le due fiancate."""
    if tipo == "padiglione":
        return [[0 if t else 1 for t in tr] for tr in tagli]
    # direzione principale: la media (sui doppi angoli, pesata per lunghezza) dei lati dell'anello esterno
    a = anelli[0]
    d = np.roll(a, -1, axis=0) - a
    L = np.hypot(d[:, 0], d[:, 1])
    ang = np.arctan2(d[:, 1], d[:, 0])
    asse = 0.5 * np.arctan2((L * np.sin(2 * ang)).sum(), (L * np.cos(2 * ang)).sum())
    out = []
    for an, tr in zip(anelli, tagli):
        dd = np.roll(an, -1, axis=0) - an
        aa = np.arctan2(dd[:, 1], dd[:, 0])
        scarto = np.abs(((aa - asse) + np.pi / 2) % np.pi - np.pi / 2)  # angolo con l'asse, tra 0 e 90 gradi
        out.append([1 if (s < np.radians(20) and not t) else 0 for s, t in zip(scarto, tr)])
    return out
