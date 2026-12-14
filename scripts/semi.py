"""Semi stabili (22/11/2026): numeri casuali che dipendono da cosa è l'oggetto e dove sta, non da quanti oggetti ci sono prima.

Perché: la mappa si allarga a quadrati. Se i colori e i numeri casuali dipendessero dall'ordine degli oggetti nel file
o da un generatore che va avanti in sequenza, aggiungere un quadrato cambierebbe i colori e gli alberi del centro.
Qui ogni numero si calcola da una chiave fissa (l'id dell'oggetto nella carta tecnica, oppure la posizione in
coordinate UTM assolute, arrotondata a 0,1 m), con una funzione di mescolamento (splitmix64): stessa chiave, stesso numero,
in qualunque ritaglio.

Il centro di prima (quadrato 395910, 4990205, lato 2000) NON si ricalcola: i suoi dati sono già scritti in area.json
e restano com'erano. Se si rifà il giro completo di quel quadrato, `e_il_centro` dice di tenere i vecchi semi
(niente campo "s": web/main.js congela l'indice di prima, `congelaSemi`).

Uso:
    seme_intero("edificio", idx_carta)  -> intero da dare a caso() di web/main.js (sempre sotto 3,3 milioni: oltre,
                                           i * 2654435761 non è più esatto in JavaScript)
    uniforme(x, y, sale)                -> numero in [0, 1) per quel punto
"""

CENTRO = (395910, 4990205, 2000)  # angolo sud-ovest UTM 32N e lato del quadrato di prima
_M = (1 << 64) - 1
SEME_MIN, SEME_SPAZIO = 100_000, 3_200_000  # sotto SEME_MIN stanno gli indici vecchi del centro (edifici 0..6986, ecc.)
_SALI = {"edificio": 1, "edificio_minore": 2, "tettoia": 3, "albero": 4, "lampione": 5, "semaforo": 6}


def e_il_centro(e0, n0, lato):
    return (int(round(e0)), int(round(n0)), int(round(lato))) == CENTRO


def _mescola(z):
    z = (z + 0x9E3779B97F4A7C15) & _M
    z = ((z ^ (z >> 30)) * 0xBF58476D1CE4E5B9) & _M
    z = ((z ^ (z >> 27)) * 0x94D049BB133111EB) & _M
    return z ^ (z >> 31)


def _hash(*interi):
    h = 0x243F6A8885A308D3
    for v in interi:
        h = _mescola(h ^ (int(v) & _M))
    return h


def seme_intero(nome, *chiavi):
    """Seme per caso(): da un nome (tipo di oggetto) e dalle chiavi fisse dell'oggetto (interi)."""
    return SEME_MIN + _hash(_SALI[nome], *chiavi) % SEME_SPAZIO


def uniforme(*chiavi):
    """Numero in [0, 1) deciso dalle chiavi (interi). L'ultima è il 'sale': stesso punto, scopi diversi."""
    return (_hash(*chiavi) >> 11) / float(1 << 53)


def cella(e0, n0, x, y, passo=1.0):
    """Cella assoluta (due interi) che contiene un punto locale (metri dall'angolo sud-ovest del quadrato), con celle di
    `passo` metri in coordinate UTM. Si usa una cella e non il decimetro: da un ritaglio all'altro la trasformazione dalle
    coordinate del Comune cambia di meno di un millimetro, e un arrotondamento fine potrebbe cadere dall'altra parte."""
    import math
    return math.floor((e0 + x) / passo), math.floor((n0 + y) / passo)
