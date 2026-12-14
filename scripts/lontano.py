"""Versione "lontana" dei quadrati: terreno a 20 m, palazzi semplificati, ponti, alberi diradati, immagine del suolo a 4 m per pixel.
Formato: ricerca/livelli_dettaglio_05-12.md, sezione "Formato dei file lontani".
Uso: python -X utf8 scripts/lontano.py [--blocco b_E_N] [--ordine-file]
Scrive in web/data/lontano/. Legge web/data/quadrati/*.json e web/data/area.json (centro, id "centro").
"""
import argparse
import json
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw
from shapely.geometry import LineString

RADICE = Path(__file__).resolve().parent.parent
DATI = RADICE / "docs" / "data"
USCITA = DATI / "lontano"
E0, N0, LATO_BLOCCO = 387910, 4984205, 4000
M_PX = 4
PX = LATO_BLOCCO // M_PX  # 1000

# Colori dalla pagina: SUOLO_STILE (web/stili.js) con le sostituzioni di RIEMPIMENTI (web/main.js, stili nuovi:
# asfalto = colore base di strada, pietra = base di strada_pietra, ecc.; solo piazza e pedonale cambiano: '#a0a4ab').
SUOLO_STILE = {
    "prato": "#86ad5c", "bosco": "#4e8a3a", "orto": "#8f9a58", "giardino": "#7aa856", "giardino_alberato": "#6a9a4c",
    "argine": "#6b7446", "giochi": "#b9a988", "cortile": "#a39a8c", "campo": "#5fa857", "campo_terra": "#a8583a",
    "parcheggio": "#6f7078", "strada": "#5e5f6b", "strada_pietra": "#8a847c", "incrocio": "#5e5f6b",
    "incrocio_pietra": "#8a847c", "piazza": "#aca698", "pedonale": "#c2baa8", "marciapiede": "#9d9a94",
    "marciapiede_pietra": "#bbb5a8", "marciapiede_raso": "#a8a498", "scivolo": "#cfc8b8", "salvagente": "#c4bfb2",
    "spartitraffico": "#94958c", "aiuola": "#6f9a50", "sentiero": "#b9ab90", "gradinata": "#aca594",
    "ciclabile": "#a8705e", "tram": "#4c4a4c", "tram_terra": "#7d7263", "ferrovia": "#5f5a58",
    "spiaggia": "#cdc09a", "acqua": "#3f83b8", "muro": "#7f7b74",
}
COLORI = dict(SUOLO_STILE, piazza="#a0a4ab", pedonale="#a0a4ab")
# Ordine di disegno della pagina (main.js, lista SUOLO): dal basso (prati) all'alto (acqua e muri)
ORDINE = ["prato", "bosco", "orto", "giardino", "giardino_alberato", "argine", "giochi", "cortile", "campo",
          "campo_terra", "parcheggio", "strada", "strada_pietra", "incrocio", "incrocio_pietra", "piazza", "pedonale",
          "marciapiede", "marciapiede_pietra", "marciapiede_raso", "scivolo", "salvagente", "spartitraffico", "aiuola",
          "sentiero", "gradinata", "ciclabile", "tram", "tram_terra", "ferrovia", "spiaggia", "acqua", "muro"]
# Alberi (main.js): latifoglie raggio = min(7, max(1.8, h*0.27)), verde medio dei VERDI '#5a8f3c';
# conifere raggio = max(1.4, h*0.2), colore '#3d6e3a'. Formato albero: [x, y, altezza, tipo(0/1), ...]
VERDE_LATIFOGLIA = "#5a8f3c"
VERDE_CONIFERA = "#3d6e3a"

TOGLI = {"f", "t", "w", "m", "n"}
CELLA_ALBERI = 10  # da lontano (11/12/2026) si tiene un albero per cella di 10 m, il più alto: 4 m per pixel, gli altri non si distinguono


def alberi_lontani(alberi):
    """[x, y, h, tipo, ...] -> lista piatta di interi [x, y, h, tipo, ...], un albero (il più alto) per cella."""
    celle = {}
    for a in alberi:
        k = (int(a[0] // CELLA_ALBERI), int(a[1] // CELLA_ALBERI))
        if k not in celle or a[2] > celle[k][2]:
            celle[k] = a
    out = []
    for a in celle.values():
        out += [round(a[0]), round(a[1]), round(a[2]), int(a[3])]
    return out


def ponti_lontani(ponti):
    """Le lastre dei ponti (stesso formato dei dati veri: z = quota del piano, r = anelli; qui conta solo il contorno)."""
    out = []
    for p in ponti:
        a = semplifica_anello(p["r"][0])
        if a:
            out.append({"z": p["z"], "r": [a]})
    return out


def semplifica_anello(piatto):
    """Anello piatto [x,y,x,y...] -> anello piatto semplificato (DP 1 m), arrotondato a 0,1; None se < 3 punti."""
    pts = [(piatto[i], piatto[i + 1]) for i in range(0, len(piatto) - 1, 2)]
    if len(pts) > 1 and pts[0] == pts[-1]:
        pts = pts[:-1]
    if len(pts) < 3:
        return None
    s = LineString(pts + [pts[0]]).simplify(1.0, preserve_topology=False)
    c = list(s.coords)[:-1]
    if len(c) < 3:
        return None
    out = []
    for x, y in c:
        out += [round(x, 1), round(y, 1)]
    return out


def edifici_lontani(lista):
    nuovi, v_prima, v_dopo = [], 0, 0
    for e in lista:
        v_prima += sum(len(r) // 2 for r in e.get("r", []))
        anelli = [a for a in (semplifica_anello(r) for r in e.get("r", [])) if a]
        if not anelli:
            continue
        n = {k: v for k, v in e.items() if k not in TOGLI}
        n["r"] = anelli
        if "f" in e:
            n["hf"] = 1
        v_dopo += sum(len(a) // 2 for a in anelli)
        nuovi.append(n)
    return nuovi, v_prima, v_dopo


def leggi_spiana():
    """Campo `spiana` dei monumenti (06/12/2026): {id quadrato: [(poligono, quota)]}. Lo legge con node da web/monumenti-dati.js
    (alcuni poligoni sono calcolati nel file del monumento, per esempio mon-villaregina.js: non si possono leggere col testo).
    Come in web/main.js (spianaTerreno): conta solo il monumento con campo `quadrato`; il centro non lo ha, quindi niente."""
    import subprocess
    js = (
        "import('" + (RADICE / "docs" / "monumenti-dati.js").as_uri() + "').then(m => { const o = {};"
        " for (const x of m.MONUMENTI) if (x.spiana && x.quadrato) (o[x.quadrato] = o[x.quadrato] || []).push(...x.spiana);"
        " console.log(JSON.stringify(o)); })"
    )
    r = subprocess.run(["node", "-e", js], capture_output=True, text=True, encoding="utf-8", check=True)
    return {q: [(v["poligono"], float(v["quota"])) for v in lista] for q, lista in json.loads(r.stdout).items()}


def spiana_celle(z, cella, lato, spiane):
    """z: matrice (righe da nord) a celle da `cella` m. Le celle col centro dentro il poligono prendono la quota; -99 resta."""
    from shapely.geometry import Point, Polygon
    h, w = z.shape
    for poligono, quota in spiane:
        pol = Polygon(poligono)
        x0, y0, x1, y1 = pol.bounds
        for r in range(h):
            y = lato - (r + 0.5) * cella
            if y < y0 or y > y1:
                continue
            for c in range(w):
                x = (c + 0.5) * cella
                if x0 <= x <= x1 and z[r, c] > -90 and pol.contains(Point(x, y)):
                    z[r, c] = quota


def terreno_lontano(t, lato=None, spiane=()):
    w, h = t["w"], t["h"]
    z = np.array(t["z"], dtype=float).reshape(h, w)
    if spiane:
        # come da vicino (main.js, spianaTerreno): si spianano le celle da 5 m, poi si fa la media a 20 m
        spiana_celle(z, t["cella"], lato, spiane)
    w2, h2 = w // 4, h // 4
    z = z[: h2 * 4, : w2 * 4].reshape(h2, 4, w2, 4)
    valido = z > -90
    n = valido.sum(axis=(1, 3))
    somma = np.where(valido, z, 0).sum(axis=(1, 3))
    media = np.where(n > 0, somma / np.maximum(n, 1), -99)
    media = np.round(media, 1)
    lista = [int(v) if v == -99 else float(v) for v in media.ravel()]
    return {"cella": 20, "w": w2, "h": h2, "z": lista}


def anello_pixel(r, ox, oy):
    """Anello piatto in metri dal SW del quadrato -> punti pixel nel blocco (riga 0 = nord)."""
    return [((ox + r[i]) / M_PX, (LATO_BLOCCO - (oy + r[i + 1])) / M_PX) for i in range(0, len(r) - 1, 2)]


def dipingi_base(img, T, ox, oy, lato):
    """Fondo sotto il suolo (05/12/2026, agente che coordina): come i quadrati veri in web/main.js (costruisciQuadrato,
    "base: lastricato in città, verde dove sale la collina"): #bdb4a2 che diventa #86a85c tra 246 e 254 m di quota, cella per
    cella del terreno da 5 m. Senza, i punti dove il suolo non disegna niente (sotto i palazzi, cortili senza tipo) restano
    trasparenti e nella pagina vengono neri."""
    import numpy as np
    z = np.array(T["z"], dtype=float).reshape(T["h"], T["w"])
    t = np.clip((z - 246) / 8, 0, 1)[..., None]
    a, b = np.array([0xbd, 0xb4, 0xa2], float), np.array([0x86, 0xa8, 0x5c], float)
    col = np.round(a + (b - a) * t).astype(np.uint8)
    rgba = np.concatenate([col, np.full(col.shape[:2] + (1,), 255, np.uint8)], axis=2)
    lp = int(round(lato / M_PX))
    pezzo = Image.fromarray(rgba, "RGBA").resize((lp, lp), Image.NEAREST)
    img.paste(pezzo, (int(round(ox / M_PX)), int(round((LATO_BLOCCO - oy - lato) / M_PX))))


def dipingi_suolo(img, voci, ox, oy):
    """voci: [{t, r}] gia' in ordine di disegno. ox, oy = angolo SW del quadrato in metri dal SW del blocco."""
    for v in voci:
        col = COLORI.get(v["t"])
        if col is None:
            continue
        poligoni = [anello_pixel(r, ox, oy) for r in v["r"] if len(r) >= 6]
        if not poligoni:
            continue
        xs = [p[0] for pol in poligoni for p in pol]
        ys = [p[1] for pol in poligoni for p in pol]
        x0, y0 = max(0, int(min(xs)) - 1), max(0, int(min(ys)) - 1)
        x1, y1 = min(PX, int(max(xs)) + 2), min(PX, int(max(ys)) + 2)
        if x1 <= x0 or y1 <= y0:
            continue
        w, h = x1 - x0, y1 - y0
        maschera = Image.new("1", (w, h), 0)
        for pol in poligoni:  # evenodd: il primo anello e' il contorno, gli altri i buchi
            tmp = Image.new("1", (w, h), 0)
            ImageDraw.Draw(tmp).polygon([(x - x0, y - y0) for x, y in pol], fill=1)
            maschera = ImageChops.logical_xor(maschera, tmp)
        img.paste(col, (x0, y0), maschera.convert("L"))


def dipingi_alberi(img, alberi, ox, oy):
    d = ImageDraw.Draw(img)
    for a in alberi:
        x, y, h, tipo = a[0], a[1], a[2], a[3]
        if tipo == 1:
            r, col = max(1.4, h * 0.2), VERDE_CONIFERA
        else:
            r, col = min(7.0, max(1.8, h * 0.27)), VERDE_LATIFOGLIA
        cx, cy = (ox + x) / M_PX, (LATO_BLOCCO - (oy + y)) / M_PX
        rp = r / M_PX
        d.ellipse([cx - rp, cy - rp, cx + rp, cy + rp], fill=col)


def carica_quadrati():
    """Lista di (id, origine, lato, dati)."""
    el = json.load(open(DATI / "quadrati" / "elenco.json", encoding="utf-8"))
    out = []
    for q in el["quadrati"]:
        e, n = q["origine"]
        out.append((f"q_{e}_{n}", (e, n), q["lato"], DATI / "quadrati" / q["file"]))
    a = json.load(open(DATI / "area.json", encoding="utf-8"))
    e, n = a["origine_utm32"]
    out.append(("centro", (e, n), a["lato"], DATI / "area.json"))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--blocco", help="id di un solo blocco, es. b_395910_4988205")
    ap.add_argument("--ordine-file", action="store_true", help="suolo nell'ordine del file invece che in quello della pagina")
    args = ap.parse_args()
    USCITA.mkdir(parents=True, exist_ok=True)
    t0 = time.time()

    blocchi = {}
    for qid, (e, n), lato, path in carica_quadrati():
        be, bn = E0 + (e - E0) // LATO_BLOCCO * LATO_BLOCCO, N0 + (n - N0) // LATO_BLOCCO * LATO_BLOCCO
        blocchi.setdefault((be, bn), []).append((qid, (e, n), lato, path))

    spiane = leggi_spiana()
    if spiane:
        print("spiana:", {k: len(v) for k, v in spiane.items()}, flush=True)
    tot = {"edifici_prima": 0, "edifici_dopo": 0, "v_prima": 0, "v_dopo": 0, "byte": 0}
    elenco = []
    for (be, bn), quadrati in sorted(blocchi.items()):
        bid = f"b_{be}_{bn}"
        if args.blocco and args.blocco != bid:
            continue
        tb = time.time()
        img = Image.new("RGBA", (PX, PX), (0, 0, 0, 0))
        out_q, alberi_tutti = [], []
        ep = ed = vp = vd = 0
        for qid, (e, n), lato, path in quadrati:
            d = json.load(open(path, encoding="utf-8"))
            ox, oy = e - be, n - bn
            voci = d["suolo"]
            if not args.ordine_file:
                pos = {t: i for i, t in enumerate(ORDINE)}
                voci = sorted(voci, key=lambda v: pos.get(v["t"], -1))  # ordinamento stabile
            dipingi_base(img, d["terreno"], ox, oy, lato)
            dipingi_suolo(img, voci, ox, oy)
            alberi_tutti.append((d["alberi"], ox, oy))
            edi, a, b = edifici_lontani(d["edifici"])
            ep += len(d["edifici"]); ed += len(edi); vp += a; vd += b
            out_q.append({"id": qid, "origine": [e, n], "lato": lato, "terreno": terreno_lontano(d["terreno"], lato, spiane.get(qid, ())), "edifici": edi,
                          "ponti": ponti_lontani(d.get("ponti", [])), "alberi": alberi_lontani(d["alberi"])})
        for alberi, ox, oy in alberi_tutti:
            dipingi_alberi(img, alberi, ox, oy)
        png = USCITA / f"{bid}.png"
        img.save(png, optimize=True)
        js = USCITA / f"{bid}.json"
        with open(js, "w", encoding="utf-8") as f:
            json.dump({"origine": [be, bn], "lato": LATO_BLOCCO, "quadrati": out_q}, f, separators=(",", ":"))
        pj, pp = js.stat().st_size, png.stat().st_size
        tot["edifici_prima"] += ep; tot["edifici_dopo"] += ed; tot["v_prima"] += vp; tot["v_dopo"] += vd; tot["byte"] += pj + pp
        elenco.append({"id": bid, "origine": [be, bn], "lato": LATO_BLOCCO, "json": js.name, "png": png.name})
        print(f"{bid}: {len(quadrati)} quadrati, edifici {ep}->{ed}, vertici {vp}->{vd}, json {pj/1e6:.2f} MB, png {pp/1e6:.2f} MB, {time.time()-tb:.1f} s", flush=True)

    if not args.blocco:
        with open(USCITA / "elenco.json", "w", encoding="utf-8") as f:
            json.dump({"versione": 1, "cella": 20, "m_px": M_PX, "blocchi": elenco}, f, separators=(",", ":"))
    print(f"TOTALE: blocchi {len(elenco)}, edifici {tot['edifici_prima']}->{tot['edifici_dopo']}, vertici {tot['v_prima']}->{tot['v_dopo']}, "
          f"peso {tot['byte']/1e6:.1f} MB, tempo {time.time()-t0:.0f} s")


if __name__ == "__main__":
    sys.exit(main())
