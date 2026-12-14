"""Origine unica delle liste fatte a mano (23/11/2026).

Perché: la mappa si allarga a quadrati, e ogni quadrato nuovo ha il suo angolo sud-ovest. Le liste fatte a mano per il
centro (eccezioni sui tetti, alberi dei viali, stella di Piazza Castello) erano scritte in metri dall'angolo sud-ovest del
centro: in un quadrato nuovo avrebbero colpito posti sbagliati. Ora sono scritte in coordinate UTM 32N assolute (E, N) e ogni
programma le converte nei metri locali dell'area che sta calcolando, usando solo `locale()`: se il posto non cade dentro
l'area, la voce non si applica.

ORIGINE_MONDO è l'angolo sud-ovest del centro di prima (395910, 4990205). Serve solo a chi scrive nuove voci in metri
locali del centro (le liste di web/, vedi web/mondo.js): per convertirle una volta sola in UTM con `a_utm()`.
"""

ORIGINE_MONDO = (395910, 4990205)  # UTM 32N (EPSG:32632), angolo sud-ovest del centro di prima. Stesso valore in web/mondo.js


def a_utm(x, y):
    """Da metri locali del centro di prima a UTM assoluto (E, N)."""
    return ORIGINE_MONDO[0] + x, ORIGINE_MONDO[1] + y


def locale(e0, n0, lato, E, N, margine=0.0):
    """Da UTM assoluto ai metri locali dell'area con angolo sud-ovest (e0, n0) e lato `lato`.
    Torna (x, y), oppure None se il punto cade fuori dall'area (con `margine` metri di tolleranza)."""
    x, y = E - e0, N - n0
    if x < -margine or x > lato + margine or y < -margine or y > lato + margine:
        return None
    return x, y
