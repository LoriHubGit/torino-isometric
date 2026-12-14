"""Variante senza Mapillary per la copia GitHub (13/12/2026): rigenera i lampioni di ogni quadrato senza usare Mapillary.

Per ogni file (centro e quadrati) lancia `scripts/lampioni_mapillary.py --senza-mapillary`: parte dai soli lampioni di
OpenStreetMap e riempie i buchi con i lampioni generati dalle stesse regole di sempre (un lampione ogni 15,5 m circa lungo le
vie dell'abitato, mai in un palazzo, vicino a un muro = lanterna). Non riscrive i file di web/data: scrive in una cartella a parte.
Dei vicini contano solo i lampioni di OpenStreetMap, quindi lungo i bordi tra quadrati possono restare due lampioni un po' piu' vicini del solito.

Uso:   python -I -X utf8 scripts/rigenera_lampioni_senza_mapillary.py CARTELLA_USCITA [--solo=N]
Tempo: circa 20 secondi per quadrato da 1 km, 45 per il centro (165 file: circa un'ora di processore): meglio su Kaggle.
Riprendibile: i file gia' fatti si saltano. Poi:   python -X utf8 scripts/prepara_github.py --lampioni-da CARTELLA_USCITA
"""
import json
import subprocess
import sys
from pathlib import Path

RADICE = Path(__file__).resolve().parents[1]
DATI = RADICE / "docs" / "data"
CENTRO = (395910, 4990205, 2000)


def main():
    argomenti = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not argomenti:
        sys.exit(__doc__)
    uscita = Path(argomenti[0])
    uscita.mkdir(parents=True, exist_ok=True)
    solo = next((int(a.split("=")[1]) for a in sys.argv[1:] if a.startswith("--solo=")), None)
    elenco = json.loads((DATI / "quadrati" / "elenco.json").read_text(encoding="utf-8"))["quadrati"]
    lavori = [("area", DATI / "area.json", CENTRO)] + [(e["file"][:-5], DATI / "quadrati" / e["file"], (*e["origine"], e["lato"])) for e in elenco]
    fatti = 0
    for nome, file_, (e, n, lato) in lavori:
        if (uscita / f"{nome}.json.gz").exists():
            continue
        if solo is not None and fatti >= solo:
            break
        r = subprocess.run([sys.executable, "-I", "-X", "utf8", str(RADICE / "scripts" / "lampioni_mapillary.py"), f"--file={file_}",
                            f"--area={e},{n},{lato}", "--senza-mapillary", f"--uscita={uscita / (nome + '.json')}"], capture_output=True, text=True)
        if r.returncode != 0:
            sys.exit(f"{nome}: errore\n{r.stderr[-800:]}")
        fatti += 1
        print(f"{nome}: fatto ({fatti})", flush=True)
    print("finito" if solo is None or fatti < solo else "fermato a --solo")


if __name__ == "__main__":
    main()
