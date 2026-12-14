"""Copia le schede dei luoghi (ricerca/schede.json) nella mappa (web/schede-dati.js).

Le schede le scrive un agente di ricerca: nome da mostrare, tipo, anni, autori, testo,
curiosità, fonti, e i nomi con cui la carta tecnica del Comune chiama quell'edificio.
La mappa usa quei nomi per sapere quali palazzi accendere sotto il puntatore.

Controlli prima di copiare (se uno fallisce lo script si ferma e lo dice):
- ogni nome della carta tecnica esiste davvero nei dati della mappa (web/data/area.json);
- nessun nome della carta è usato da due schede;
- ogni "monumento" è il nome esatto di uno dei monumenti di web/monumenti-dati.js.

Uso:  python -I scripts/schede.py
"""
import json
import re
from pathlib import Path

CARTELLA = Path(__file__).resolve().parent.parent
SORGENTE = CARTELLA / "ricerca" / "schede.json"
DATI = CARTELLA / "docs" / "data" / "area.json"
MONUMENTI = CARTELLA / "docs" / "monumenti-dati.js"
USCITA = CARTELLA / "docs" / "schede-dati.js"
CAMPI = ["chiave", "monumento", "nomi_carta_tecnica", "nome", "tipo", "scheda",
         "anni", "autori", "testo", "curiosita", "fonti"]


def main():
    voci = json.loads(SORGENTE.read_text(encoding="utf-8"))["voci"] if SORGENTE.exists() else []
    nomi_mappa = {e["n"] for e in json.loads(DATI.read_text(encoding="utf-8"))["edifici"] if e.get("n")}
    # i nomi stanno in monumenti-dati.js e, dal 07/11/2026, nei file web/mon-*.js (uno per monumento)
    monumenti = set()
    for f in [MONUMENTI, *sorted(MONUMENTI.parent.glob("mon-*.js"))]:
        # 10/12/2026: anche i nomi tra virgolette doppie (servono per un nome con l'apostrofo, "Museo Nazionale dell'Automobile")
        for a, b in re.findall(r"^\s+nome: (?:'([^']+)'|\"([^\"]+)\")", f.read_text(encoding="utf-8"), re.M):
            monumenti.add(a or b)

    errori, usati, uscita = [], {}, []
    for v in voci:
        for n in v.get("nomi_carta_tecnica") or []:
            if n not in nomi_mappa:
                errori.append(f"{v['chiave']}: '{n}' non è tra i nomi della carta nella mappa")
            if n in usati:
                errori.append(f"{v['chiave']}: '{n}' è già usato da {usati[n]}")
            usati[n] = v["chiave"]
        if v.get("monumento") and v["monumento"] not in monumenti:
            errori.append(f"{v['chiave']}: monumento '{v['monumento']}' non esiste in monumenti-dati.js")
        voce = {k: v.get(k) for k in CAMPI}
        voce["fonti"] = [{"titolo": f.get("titolo"), "url": f.get("url")} for f in v.get("fonti") or []]
        uscita.append(voce)
    if errori:
        raise SystemExit("Schede NON copiate:\n- " + "\n- ".join(errori))

    testo = ("// Schede dei luoghi da evidenziare. File GENERATO da scripts/schede.py partendo da\n"
             "// ricerca/schede.json: non modificarlo a mano, si sovrascrive.\n"
             "export const SCHEDE = " + json.dumps(uscita, ensure_ascii=False, indent=1) + ";\n")
    USCITA.write_text(testo, encoding="utf-8")
    con_scheda = sum(1 for v in uscita if v["scheda"])
    print(f"{USCITA}: {len(uscita)} luoghi, {con_scheda} con scheda, {len(usati)} nomi della carta collegati")


if __name__ == "__main__":
    main()
