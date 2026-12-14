"""Scrive web/data/terreni/<nome del file>.json: di ogni quadrato (web/data/quadrati/q_*.json) solo quello che serve quando il
quadrato è usato per il terreno, cioè come vicino di uno da costruire: nome, origine_utm32, lato, terreno (~230 KB su 1-2,7 MB).
La pagina (web/main.js, scarica) li legge al posto del file intero e rilegge l'intero solo quando il quadrato va costruito.
Scrive anche la copia .gz (come gli altri dati). Uso: python scripts/terreni.py   (pochi secondi a file, solo CPU del PC)."""
import gzip, json, pathlib, sys

RADICE = pathlib.Path(__file__).resolve().parent.parent / 'docs' / 'data'
CHIAVI = ('nome', 'origine_utm32', 'lato', 'terreno')

def main():
    uscita = RADICE / 'terreni'
    uscita.mkdir(exist_ok=True)
    n = 0
    for f in sorted((RADICE / 'quadrati').glob('q_*.json')):
        d = json.loads(f.read_text(encoding='utf-8'))
        mini = {k: d[k] for k in CHIAVI if k in d}
        testo = json.dumps(mini, separators=(',', ':'), ensure_ascii=False)
        (uscita / f.name).write_text(testo, encoding='utf-8')
        (uscita / (f.name + '.gz')).write_bytes(gzip.compress(testo.encode('utf-8'), 6, mtime=0))
        n += 1
    print(n, 'file scritti in', uscita)

if __name__ == '__main__':
    sys.exit(main())
