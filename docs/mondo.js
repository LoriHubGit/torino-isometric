// Origine unica delle liste fatte a mano (23/11/2026). Stesso valore di scripts/mondo.py (ORIGINE_MONDO): tenerli uguali.
//
// Perché: la mappa si allarga a quadrati, e ogni quadrato ha il suo angolo sud-ovest (nei dati: `origine_utm32`). Le liste
// fatte a mano per il centro sono scritte in "metri del mondo": metri dall'angolo sud-ovest del centro di prima, UTM 32N
// (EPSG:32632) E 395910, N 4990205. Questo è l'UNICO posto dove quell'origine è scritta. Chi aggiunge una voce in metri
// del mondo non deve fare conti: sono i metri che già usano i file web/mon-*.js, web/monumenti-dati.js, web/piazze.js
// (ZONE), la briglia di web/main.js, web/notte.js (FARI) e la partenza della camera.
//
// Regola: i dati di un'area sono in metri LOCALI dell'area (origine = `dati.origine_utm32`). Per il centro di prima
// area e mondo coincidono (scarto 0, nessun numero cambia). Per un quadrato nuovo lo scarto non è zero:
//  - le liste che qui sono già convertite con `daMondo` (ZONE di piazze.js, BRIGLIA e partenza in main.js) si spostano da sole
//    e si applicano solo se il posto cade dentro l'area;
//  - le liste che dipendono da molte costanti locali (Murazzi e Ponte Vittorio Emanuele I: web/mon-murazzi.js, web/mon-ponte.js)
//    in main.js si applicano solo se lo scarto è zero (`LISTE_DEL_CENTRO`);
//  - i monumenti (web/mon-*.js) sono in metri del mondo e si trovano per NOME nei dati: finché il caricamento a quadrati non
//    porta i dati dei quadrati nuovi nello stesso sistema (scarto sottratto a tutte le coordinate), non vanno costruiti
//    in un'area con scarto diverso da zero.
export const ORIGINE_MONDO = [395910, 4990205];

// scarto (est, nord) in metri tra l'angolo sud-ovest dell'area e l'origine del mondo; [0, 0] per il centro di prima
// (un file quadrato dichiara l'angolo sud-ovest in `origine`, l'area.json del centro in `origine_utm32`: vale uno dei due)
export const origineDi = (dati) => dati.origine || dati.origine_utm32;
export const scartoArea = (dati) => [origineDi(dati)[0] - ORIGINE_MONDO[0], origineDi(dati)[1] - ORIGINE_MONDO[1]];
export const scartoZero = (s) => s[0] === 0 && s[1] === 0;
// da metri del mondo a metri locali dell'area
export const daMondo = (s, p) => [p[0] - s[0], p[1] - s[1]];
// vero se almeno un punto (metri locali) cade dentro il quadrato dell'area, con un margine in metri
export const unPuntoDentro = (lato, punti, margine = 0) =>
  punti.some(([x, y]) => x >= -margine && x <= lato + margine && y >= -margine && y <= lato + margine);
