// Faro della Vittoria (Torino), costruito a mano il 05/12/2026. Colle della Maddalena, Parco della Rimembranza.
// Quadrato q_398910_4987205 dal 06/12/2026 (prima q_398910_4986205; angolo sud-ovest UTM 398910, 4987205): metri dall'angolo sud-ovest. Vedi sotto il perche'.
// Misure ed etichette: ricerca/misure/faro.md. Nessuna foto guardata (tempo contato): forme e colori sono stime.
//
// VERIFICATO (it.wikipedia "Faro della Vittoria (Torino)", aperta 05/12/2026): statua in bronzo di Edoardo Rubino alta 18,5 m,
//  basamento in pietra alto 8 m, totale 26,5 m, 1928, 25 t, l'ottica del faro sta nella fiaccola; l'epigrafe del basamento guarda Torino.
//  Coordinate della pagina 45 01 52 N, 7 43 18 E = UTM 32N (399302, 4987201) = nel quadrato (392, 996).
//  Quota del terreno (verificato, DTM del quadrato): cima del colle 712,6 m nelle celle (390-395, 995-1000), cioe' proprio li'.
// DEDOTTO: la statua guarda verso Torino (nord-ovest, 135 gradi sopra l'est), perche' l'epigrafe guarda Torino; il punto e' messo a
//  (392, 993) invece che a (392, 996) per tenere il piazzale dentro il quadrato (il bordo nord e' a y = 1000).
// STIMA: tutte le forme (gradini, dado, cornicione, panneggio, busto, ali aperte di circa 18 m, braccio alzato), i colori
//  (bronzo scuro verdastro, pietra chiara), il piazzale rotondo di 6,5 m.
import { } from './mon-comuni.js';

const PIETRA = '#cfc6b0', PIETRA_S = '#b4aa94', GHIAIA = '#bdb39c', BRONZO = '#4d5e4d', BRONZO_C = '#5c6e58', BRONZO_S = '#3f4d40',
  FIAMMA = '#f2e6b0';

export default {
  nome: 'Faro della Vittoria',
  quadrato: 'q_398910_4987205',
  costruisci(t) {
    const { metti, triangoli, tornio, quota, LISCIO } = t;
    // 06/12/2026: spostato sulla pianta del basamento della carta del Comune ('piazze.cose', monumento "FARO DELLA VITTORIA", quadrato NORD
    // q_398910_4987205: quadrato di 12,85 m, centro (390,3; 1,1), lati a 155 e 65 gradi). Prima stava 8 m piu' a sud (392, 993 del quadrato
    // sud, preso dalle coordinate di Wikipedia, che sono arrotondate al secondo d'arco = circa +-15 m) e la mappa disegnava LI' accanto
    // un secondo blocco grigio (il monumento generico di web/piazze.js, che il Comune mette sul basamento vero).
    const X = 390.3, Y = 1.1, ANG = (155 * Math.PI) / 180;
    const z0 = quota(X, Y);                       // suolo in cima al colle (scena)
    if (!isFinite(z0)) return false;

    // verso fuori di un triangolo: la normale deve guardare lontano dal punto di riferimento
    const dentroFuori = (a, b, c, ref) => {
      const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
      const m = [(a[0] + b[0] + c[0]) / 3 - ref[0], (a[1] + b[1] + c[1]) / 3 - ref[1], (a[2] + b[2] + c[2]) / 3 - ref[2]];
      return n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0 ? [...a, ...b, ...c] : [...a, ...c, ...b];
    };
    // solido a sezioni: anelli { h, cx, cz, rx, rz } dal basso, n lati (rot = angolo del primo vertice)
    const lofta = (anelli, n = 8, rot = 0) => {
      const v = [];
      const pt = (r, k) => [r.cx + r.rx * Math.cos(rot + (k * 2 * Math.PI) / n), r.h, r.cz + r.rz * Math.sin(rot + (k * 2 * Math.PI) / n)];
      for (let i = 0; i + 1 < anelli.length; i++) {
        const A = anelli[i], B = anelli[i + 1];
        const ref = [(A.cx + B.cx) / 2, (A.h + B.h) / 2, (A.cz + B.cz) / 2];
        for (let k = 0; k < n; k++) {
          const a = pt(A, k), b = pt(A, (k + 1) % n), c = pt(B, (k + 1) % n), d = pt(B, k);
          v.push(...dentroFuori(a, b, c, ref), ...dentroFuori(a, c, d, ref));
        }
      }
      const tappo = (r, su) => {
        const c = [r.cx, r.h, r.cz];
        for (let k = 0; k < n; k++) {
          const a = pt(r, k), b = pt(r, (k + 1) % n);
          v.push(...dentroFuori(c, a, b, [r.cx, r.h + (su ? -1 : 1), r.cz]));
        }
      };
      tappo(anelli[0], false); tappo(anelli[anelli.length - 1], true);
      return triangoli(v);
    };
    // lastra: poligono quasi convesso (w, h) portato in 3D da f(w, h) -> [x, y, z], spessa sp lungo x
    const lastra = (poly, f, sp) => {
      const P = poly.map(([w, h]) => f(w, h));
      const cen = [0, 1, 2].map((k) => P.reduce((s, p) => s + p[k], 0) / P.length);
      const fr = P.map((p) => [p[0] + sp / 2, p[1], p[2]]), re = P.map((p) => [p[0] - sp / 2, p[1], p[2]]);
      const cf = [cen[0] + sp / 2, cen[1], cen[2]], cr = [cen[0] - sp / 2, cen[1], cen[2]];
      const v = [], n = P.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        v.push(...dentroFuori(cf, fr[i], fr[j], cen), ...dentroFuori(cr, re[i], re[j], cen));
        v.push(...dentroFuori(fr[i], fr[j], re[j], cen), ...dentroFuori(fr[i], re[j], re[i], cen));
      }
      return triangoli(v);
    };
    const m = (g, col) => metti(g, col, X, Y, z0, ANG, LISCIO);
    const q = Math.SQRT2;
    const quad = (h, s) => ({ h, cx: 0, cz: 0, rx: (s / 2) * q, rz: (s / 2) * q });

    // ---------- piazzale rotondo di ghiaia (alto fino al colmo del colle, scende sotto il terreno sul lato in discesa)
    metti(tornio([[0.001, -3.2], [10.5, -3.2], [10.5, 0.15], [9.9, 0.3], [0.001, 0.3]], 20), GHIAIA, X, Y, z0, 0, LISCIO);

    // ---------- basamento di pietra alto 8 m: tre gradini, dado che si restringe, cornicione, attico
    // (06/12/2026) il gradino piu' basso e' largo come la pianta della carta (12,85 m); il dado e' largo almeno 7,5 m perche' deve coprire
    // il piedistallo generico che web/piazze.js disegna sulla stessa pianta (dado 7 m, cornice 7,35 m, alto 6,4 m, con una figura di 4,6 m sopra)
    m(lofta([quad(-0.4, 12.8), quad(0.45, 12.8)], 4, Math.PI / 4), PIETRA_S);
    m(lofta([quad(0.45, 11.0), quad(0.9, 11.0)], 4, Math.PI / 4), PIETRA);
    m(lofta([quad(0.9, 9.2), quad(1.35, 9.2)], 4, Math.PI / 4), PIETRA_S);
    m(lofta([quad(1.35, 8.0), quad(6.7, 7.5)], 4, Math.PI / 4), PIETRA);                // dado con l'epigrafe
    m(lofta([quad(6.7, 8.1), quad(7.4, 8.1), quad(7.4, 5.4), quad(8.0, 5.4)], 4, Math.PI / 4), PIETRA_S);   // cornicione e attico
    // lastra dell'epigrafe sul lato verso Torino (stima, davanti = +x locale)
    m(lastra([[-1.1, 3.0], [1.1, 3.0], [1.1, 5.4], [-1.1, 5.4]], (w, h) => [3.95 - (h - 3) * 0.04, h, w], 0.12), PIETRA_S);

    // ---------- statua in bronzo (figura stilizzata a facce piane); h dal suolo, avanti = +x, destra = +z
    // panneggio: dalla base della statua (8 m) alla vita, con la veste che si allarga in basso
    m(lofta([
      { h: 8.0, cx: -0.2, cz: 0, rx: 2.3, rz: 2.7 }, { h: 9.6, cx: -0.1, cz: 0, rx: 1.9, rz: 2.2 },
      { h: 12.0, cx: 0, cz: 0, rx: 1.35, rz: 1.6 }, { h: 14.0, cx: 0.05, cz: 0, rx: 1.0, rz: 1.25 },
    ], 8, Math.PI / 8), BRONZO);
    // lembo della veste mosso dal vento, dietro
    m(lastra([[-0.8, 8.0], [0.8, 8.0], [0.6, 13.0], [-0.6, 13.0]], (w, h) => [-1.9 - (h - 8) * 0.28, h, w * (1 + (13 - h) * 0.12)], 0.35), BRONZO_S);
    // busto con spalle larghe, collo e testa
    m(lofta([
      { h: 14.0, cx: 0, cz: 0, rx: 1.0, rz: 1.25 }, { h: 16.0, cx: 0.1, cz: 0, rx: 1.15, rz: 1.65 },
      { h: 17.7, cx: 0.1, cz: 0, rx: 1.0, rz: 1.75 }, { h: 18.2, cx: 0.1, cz: 0, rx: 0.5, rz: 0.55 },
      { h: 18.7, cx: 0.15, cz: 0, rx: 0.45, rz: 0.5 },
    ], 8, Math.PI / 8), BRONZO_C);
    m(lofta([
      { h: 18.7, cx: 0.2, cz: 0, rx: 0.7, rz: 0.65 }, { h: 19.5, cx: 0.2, cz: 0, rx: 0.9, rz: 0.8 },
      { h: 20.3, cx: 0.15, cz: 0, rx: 0.65, rz: 0.6 }, { h: 20.7, cx: 0.1, cz: 0, rx: 0.2, rz: 0.2 },
    ], 6, 0), BRONZO_C);
    // braccio destro alzato (verso +z) con la mano che regge la fiaccola
    m(lofta([
      { h: 17.0, cx: 0.1, cz: 1.5, rx: 0.65, rz: 0.65 }, { h: 19.5, cx: 0.3, cz: 2.0, rx: 0.55, rz: 0.55 },
      { h: 22.0, cx: 0.5, cz: 2.3, rx: 0.45, rz: 0.45 }, { h: 23.0, cx: 0.5, cz: 2.3, rx: 0.55, rz: 0.55 },
    ], 6, 0), BRONZO_C);
    // braccio sinistro abbassato in avanti
    m(lofta([
      { h: 17.0, cx: 0.2, cz: -1.5, rx: 0.6, rz: 0.6 }, { h: 15.4, cx: 0.9, cz: -1.9, rx: 0.5, rz: 0.5 },
      { h: 14.4, cx: 1.8, cz: -1.9, rx: 0.45, rz: 0.45 },
    ], 6, 0), BRONZO_C);
    // ali aperte dietro la schiena (stima: apertura circa 18 m), due piani di penne per lato
    for (const s of [1, -1]) {
      const ala = (w, h) => [-1.2 - (h - 15.5) * 0.14 - w * 0.06, h, s * w];
      m(lastra([[0.6, 15.5], [5.0, 18.0], [9.0, 24.0], [5.6, 24.9], [1.4, 20.5]], ala, 0.5), BRONZO);
      m(lastra([[0.8, 15.2], [7.2, 17.4], [8.2, 21.2], [3.6, 17.6]], (w, h) => { const p = ala(w, h); p[0] -= 0.45; return p; }, 0.4), BRONZO_S);
    }
    // fiaccola: manico, coppa, fiamma chiara (l'ottica del faro sta li' dentro); cima a 26,5 m dal suolo
    m(lofta([
      { h: 23.0, cx: 0.5, cz: 2.3, rx: 0.3, rz: 0.3 }, { h: 24.4, cx: 0.5, cz: 2.3, rx: 0.3, rz: 0.3 },
      { h: 25.0, cx: 0.5, cz: 2.3, rx: 0.8, rz: 0.8 },
    ], 6, 0), BRONZO_S);
    m(lofta([
      { h: 25.0, cx: 0.5, cz: 2.3, rx: 0.65, rz: 0.65 }, { h: 25.7, cx: 0.5, cz: 2.3, rx: 0.55, rz: 0.55 },
      { h: 26.5, cx: 0.5, cz: 2.3, rx: 0.05, rz: 0.05 },
    ], 6, 0), FIAMMA);

    // ---------- spillo "i": quattro triangoli di area zero attorno all'asse, a quota della cima (come mon-superga.js)
    for (const [dx, dy] of [[8, 8], [-8, -8], [8, -8], [-8, 8]]) {
      metti(triangoli([0, 0, 0, 0, 0, 0, 0, 0, 0]), PIETRA, X + dx, Y + dy, z0 + 26.5, 0, LISCIO);
    }
  },
};
