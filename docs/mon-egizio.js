// Museo Egizio (Palazzo dell'Accademia delle Scienze, già Collegio dei Nobili). Garove dal 1679, ala su Piazza Carignano più tarda.
//
// MISURE (dettaglio e fonti in ricerca/misure/egizio.md)
// Verificate (carta tecnica del Comune): pianta a C e sporgenze dei pilastri, gronda 28,6 m, striscia verso il cortile 28,3 m,
//   corpo basso sul cortile 14,3 m.
// Verificate (it.wikipedia "Palazzo dell'Accademia delle Scienze", 07/11/2026): facciata sulla via, fianco su Piazza Carignano,
//   balconata neoclassica di Talucchi sul portale; la specola sull'angolo sud è stata abbattuta (quindi non c'è).
// Dedotto: due finestre per campata tra i pilastri (foto Mortel + carta); colori del tetto e lucernari dalla foto aerea 2023.
// Stima (a occhio, dalle foto): tutte le quote di finestre e cornici, colonne del portale, pendenza del tetto (4,2 m),
//   comignoli, facciate del cortile, corpo basso e lato su Via Maria Vittoria (nessuna foto trovata: copia del lato sulla via).
import { suolo, gronda } from './mon-comuni.js';

const MATTONE = '#a9654a', MATTONE_SC = '#8b5340', MATTONE_CH = '#bc7c5c', PIETRA = '#d9d2bf', PIETRA_OM = '#bdb5a1',
  COLONNA = '#92918a', LEGNO = '#54382a', GRATA = '#3a3a3c', BUIO = '#2f2c30', VETRATA = '#56718f',
  COPPI = '#b4694b', ZINCO = '#7d898c', LUCERNARIO = '#bcbfb4', LUCERNARIO_SC = '#7f94a0', VETRO_CORTILE = '#7f9db8',
  INTONACO = '#cbbd9f', INTONACO_SC = '#a99c82', TETTO_BASSO = '#bcc2b2';

// campate tra i pilastri, in metri lungo il lato (dalla carta). Ogni campata ha due finestre.
const assiDi = (campate) => campate.flatMap(([a, b]) => { const m = (a + b) / 2, q = (b - a) / 4; return [m - q, m + q]; });
// cappello curvo sopra una finestra: un arco ribassato
const segmento = (w, h, n = 5) => {
  const p = [[-w / 2, 0], [w / 2, 0]];
  for (let k = 1; k < n; k++) { const q = k / n; p.push([w / 2 - q * w, h * (1 - (2 * q - 1) ** 2)]); }
  return p;
};
// incrocio di due rette (punto, direzione)
function incrocio(p, u, q, w) {
  const den = u[0] * w[1] - u[1] * w[0];
  const k = ((q[0] - p[0]) * w[1] - (q[1] - p[1]) * w[0]) / den;
  return [p[0] + u[0] * k, p[1] + u[1] * k];
}
const medio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const tra = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

export default {
  nome: 'Museo Egizio',
  costruisci(t) {
    const { cerca, pezzoVicino, anello, nascosti, quota, lato, poligono, cornice, fascia, sagoma, archetto, rettangolo, disco,
      finestra, blocco, colonna, lesene, capanna, metti, triangoli, LISCIO } = t;
    const trovati = cerca('MUSEO DELLE ANTICHITA');
    if (trovati.length !== 1) return false;
    const corpo = trovati[0][0];
    const striscia = pezzoVicino(510.7, 1195.3), basso = pezzoVicino(492.9, 1206.4);
    if (striscia.e.d !== 'ricreativo' || striscia.e.g - striscia.e.b < 25) return false;
    if (basso.e.d !== 'ricreativo' || basso.e.g - basso.e.b > 20) return false;
    nascosti.add(trovati[0][1]); nascosti.add(striscia.i); nascosti.add(basso.i);

    const z0 = suolo(t, corpo), zG = gronda(t, corpo), zBasso = gronda(t, basso.e);
    const zP = z0 - 1.5;

    // angoli della pianta (dalla carta), in senso antiorario: S, E, N sul giro esterno, poi il cortile
    const A = [505.8, 1144.5], B = [550.1, 1227.3], C = [506.5, 1251.3], D = [496.1, 1232.7],
      E = [522.7, 1218.8], F = [497.9, 1172.7], G = [465.8, 1189.7], H = [456.4, 1171.4], H1 = [457.5, 1170.3];
    const giroTutto = [A, B, C, D, E, F, G, H];

    // ---------- i muri: le piante vere, con le sporgenze dei pilastri
    const conci = { conci: 0.6 };
    poligono(anello(corpo), zP, zG - zP, MATTONE, conci);
    poligono(anello(striscia.e), zP, zG - zP, MATTONE, conci);
    poligono(anello(basso.e), zP, zBasso - zP, INTONACO, LISCIO);

    // i lati: l.p(s, d) con d = 0 sulla faccia dei pilastri, il muro è più indietro (carta: 0,7 / 0,5 / 0,43 m)
    const via = lato(A, B), piazza = lato(B, C), maria = lato(H1, A), fine1 = lato([505.7, 1249.7], D), fine2 = lato(G, H);
    const muro = (l, r) => lato(l.p(0, -r), l.p(l.len, -r));
    const viaM = muro(via, 0.7), piazzaM = muro(piazza, 0.5), mariaM = muro(maria, 0.43);

    // ---------- zoccolo di pietra chiara
    for (const [l, da, a] of [[viaM, 0, viaM.len], [piazzaM, 0, piazzaM.len], [mariaM, 0, mariaM.len]]) {
      fascia(l, zP, { h: z0 + 1.35 - zP, sp: l === viaM ? 0.82 : 0.62, col: PIETRA_OM, da, a, fin: { conci: 1.1 } });
      fascia(l, z0 + 1.35, { h: 0.22, sp: l === viaM ? 0.95 : 0.75, col: PIETRA, da, a });
    }
    fascia(fine1, zP, { h: z0 + 1.2 - zP, sp: 0.2, col: PIETRA_OM });

    // ---------- le cornici che girano tutto attorno (anche sul cortile)
    cornice(giroTutto, z0 + 9.8, 0.4, 0.22, MATTONE_SC);
    cornice(giroTutto, z0 + 10.2, 0.55, 0.5, MATTONE_CH);
    cornice(giroTutto, zG - 2.0, 0.9, 0.08, MATTONE_SC);
    cornice(giroTutto, zG - 1.1, 0.45, 0.4, MATTONE_CH);
    cornice(giroTutto, zG - 0.65, 0.65, 0.85, MATTONE_SC);

    // ---------- le finestre dei lati "barocchi": piano terra con cappello, ammezzato, piano nobile col timpano curvo, ultimo piano
    const piani = (w, assi, { terra = true, mezz = true } = {}) => {
      for (const s of assi) {
        if (terra) {
          finestra(w, s, z0 + 0.4, { larga: 1.25, alta: 0.8, col: GRATA });
          finestra(w, s, z0 + 2.0, { larga: 1.6, alta: 3.3, col: GRATA, telaio: MATTONE_CH, margine: 0.3, cimasa: MATTONE_SC });
        }
        if (mezz) finestra(w, s, z0 + 6.9, { larga: 1.35, alta: 1.55, telaio: MATTONE_CH, margine: 0.14 });
        finestra(w, s, z0 + 12.2, { larga: 1.7, alta: 4.2, telaio: MATTONE_CH, margine: 0.26, davanzale: PIETRA_OM });
        sagoma(w, s, z0 + 16.75, segmento(2.9, 1.0), { col: MATTONE_CH, sp: 0.32, d: 0 });
        const [cx, cy] = w.p(s, 0.2);
        blocco(cx, cy, z0 + 16.8, { lu: 0.55, h: 0.75, lv: 0.42, ang: w.ang, col: PIETRA });
        finestra(w, s, z0 + 20.8, { larga: 1.6, alta: 3.2, telaio: MATTONE_CH, margine: 0.18, davanzale: MATTONE_SC });
      }
    };
    // una lesena tra le due finestre di ogni campata, col capitello chiaro
    const leseneAlte = (w, punti) => { for (const s of punti) lesene(w, z0 + 10.75, { da: s, a: s, n: 1, larga: 0.7, alta: zG - 2 - z0 - 10.75, sp: 0.2, col: MATTONE_CH, capitello: PIETRA }); };
    // i pilastri del piano terra: striscia di bugne chiare, base e capitello chiari; in alto proseguono in mattone
    const pilastri = (l, punti, largo = 1.8) => {
      for (const s of punti) {
        const [x, y] = l.p(s, 0.04);
        blocco(x, y, z0 + 1.5, { lu: 1.0, h: 8.0, lv: 0.28, ang: l.ang, col: PIETRA, fin: { conci: 0.8 } });
        const [xc, yc] = l.p(s, 0.08);
        blocco(xc, yc, z0 + 9.35, { lu: largo + 0.4, h: 0.45, lv: 0.5, ang: l.ang, col: PIETRA });
        blocco(xc, yc, zG - 2.65, { lu: largo + 0.3, h: 0.55, lv: 0.45, ang: l.ang, col: PIETRA });
      }
    };

    // ---------- il lato sulla via: 4 campate, il portale, 4 campate
    const campateVia = [[2.1, 9.2], [11, 17.4], [19.2, 26.3], [28.1, 35.3], [59, 66], [67.8, 74.7], [76.6, 82.8], [84.6, 91.8]];
    const s0 = 47.2;                                                        // centro del tratto liscio della carta: 37,2 - 57,2 m
    piani(viaM, assiDi(campateVia));
    piani(viaM, [s0 - 8.7, s0 - 5, s0 + 5, s0 + 8.7]);
    piani(viaM, [s0 - 1.75, s0 + 1.75], { terra: false, mezz: false });
    leseneAlte(viaM, campateVia.map(([a, b]) => (a + b) / 2));
    pilastri(via, [10.1, 18.3, 27.2, 36.2, 58.1, 66.9, 75.6, 83.7]);

    // ---------- il portale con la balconata (Talucchi): quattro colonne grigie su piedistalli chiari
    const zPed = z0 + 2.7, hCol = 7.1;
    sagoma(viaM, s0, zP, rettangolo(16.4, z0 + 9.8 - zP), { col: MATTONE, sp: 0.12, d: 0, fin: conci });
    for (const k of [-6.9, -3.1, 3.1, 6.9]) {
      const [x, y] = via.p(s0 + k, 1.25);
      blocco(x, y, zP, { lu: 2.0, h: zPed - zP, lv: 2.2, ang: via.ang, col: PIETRA, fin: { conci: 1.2 } });
      const [xs, ys] = via.p(s0 + k, 1.25);
      blocco(xs, ys, zPed - 0.22, { lu: 2.3, h: 0.22, lv: 2.5, ang: via.ang, col: PIETRA_OM });
      colonna(x, y, zPed, { r: 0.55, h: hCol, col: COLONNA, lati: 8 });
    }
    // trabeazione e balcone
    const [xb, yb] = via.p(s0, 0.95);
    blocco(xb, yb, zPed + hCol, { lu: 17.2, h: 0.75, lv: 3.3, ang: via.ang, col: PIETRA_OM });
    blocco(xb, yb, zPed + hCol + 0.75, { lu: 17.9, h: 0.32, lv: 3.75, ang: via.ang, col: PIETRA });
    // parapetto del balcone: corrimano, zoccolo e colonnine rade
    const fronte = lato(via.p(s0 - 8.6, 2.6), via.p(s0 + 8.6, 2.6));
    const zB = zPed + hCol + 1.07;
    fascia(fronte, zB, { h: 0.16, sp: 0.3, col: PIETRA_OM, da: 0, a: fronte.len });
    fascia(fronte, zB + 0.78, { h: 0.14, sp: 0.34, col: PIETRA, da: 0, a: fronte.len });
    for (let k = 0; k <= 12; k++) {
      const [x, y] = fronte.p((k / 12) * fronte.len, 0.15);
      blocco(x, y, zB + 0.16, { lu: 0.22, h: 0.62, lv: 0.2, ang: via.ang, col: PIETRA });
    }
    // arco del portale: pietra a conci, vetrata, porta di legno
    const a0 = lato(viaM.p(0, 0.13), viaM.p(viaM.len, 0.13));
    sagoma(a0, s0, zP, archetto(5.7, z0 + 9.3 - zP, 10), { col: PIETRA, sp: 0.16, d: 0, fin: { conci: 0.95 } });
    sagoma(a0, s0, z0, archetto(4.1, 8.4, 10), { col: VETRATA, d: 0.2 });
    sagoma(a0, s0, z0, rettangolo(4.1, 4.6), { col: LEGNO, d: 0.23 });
    sagoma(a0, s0, z0 + 4.6, rettangolo(4.3, 0.28), { col: PIETRA_OM, d: 0.26 });
    for (const k of [-1, 1]) sagoma(a0, s0 + k * 0.7, z0 + 4.9, rettangolo(0.12, 2.9), { col: LEGNO, d: 0.27 });
    sagoma(a0, s0, z0, rettangolo(1.9, 3.4), { col: BUIO, d: 0.26 });

    // ---------- il lato su Piazza Carignano: l'ala più tarda, 11 assi, oblò ovali e timpanetti
    const assiPiazza = [4.2, 8.4, 13, 16.7, 20.9, 25, 29.2, 33.3, 37.5, 41.6, 45.8];
    for (const s of assiPiazza) {
      if (s !== 13 && s !== 8.4) {
        finestra(piazzaM, s, z0 + 0.4, { larga: 1.25, alta: 0.8, col: GRATA });
        finestra(piazzaM, s, z0 + 2.0, { larga: 1.6, alta: 3.4, col: GRATA, telaio: MATTONE_CH, margine: 0.3, cimasa: MATTONE_SC });
      }
      if (s !== 13) finestra(piazzaM, s, z0 + 6.8, { larga: 1.4, alta: 1.6, telaio: MATTONE_CH, margine: 0.14 });
      finestra(piazzaM, s, z0 + 11.9, { larga: 1.7, alta: 3.3, telaio: MATTONE_CH, margine: 0.22, davanzale: PIETRA_OM });
      finestra(piazzaM, s, z0 + 15.75, { larga: 1.6, alta: 1.15, telaio: MATTONE_CH, margine: 0.1 });
      disco(piazzaM, s, z0 + 18.05, { r: 0.72, col: MATTONE_CH, d: 0.1, tratti: 10 });
      disco(piazzaM, s, z0 + 18.05, { r: 0.5, col: VETRATA, d: 0.16, tratti: 8 });
      sagoma(piazzaM, s, z0 + 18.9, segmento(2.7, 0.8), { col: MATTONE_CH, sp: 0.3, d: 0 });
      finestra(piazzaM, s, z0 + 22.1, { larga: 1.6, alta: 2.9, telaio: MATTONE_CH, margine: 0.18, davanzale: MATTONE_SC });
      sagoma(piazzaM, s, z0 + 25.25, [[-1.2, 0], [1.2, 0], [0, 0.7]], { col: MATTONE_CH, sp: 0.24, d: 0 });
    }
    fascia(piazzaM, z0 + 20.4, { h: 0.4, sp: 0.55, col: MATTONE_SC, da: 2.1, a: piazzaM.len - 2.1 });
    fascia(piazzaM, z0 + 20.8, { h: 0.35, sp: 0.8, col: MATTONE_CH, da: 2.1, a: piazzaM.len - 2.1 });
    pilastri(piazza, [19, 31.3, 39.9], 1.4);
    // il portale con l'oblò, in pietra chiara, e la porta piccola accanto
    sagoma(piazza, 13, zP, rettangolo(4.3, z0 + 7.5 - zP), { col: PIETRA, sp: 0.1, d: 0, fin: { conci: 1.1 } });
    sagoma(piazza, 13, z0, rettangolo(2.7, 4.7), { col: LEGNO, d: 0.13 });
    sagoma(piazza, 13, z0 + 4.7, rettangolo(3, 0.3), { col: PIETRA_OM, d: 0.14, sp: 0.1 });
    disco(piazza, 13, z0 + 6.1, { r: 0.95, col: BUIO, d: 0.13, tratti: 10 });
    sagoma(piazzaM, 8.4, zP, rettangolo(3.0, z0 + 5.9 - zP), { col: PIETRA, sp: 0.16, d: 0 });
    sagoma(piazzaM, 8.4, z0, archetto(1.7, 2.9), { col: BUIO, d: 0.2 });
    finestra(piazzaM, 8.4, z0 + 3.7, { larga: 1.7, alta: 1.6, col: GRATA, margine: 0 });

    // ---------- il lato su Via Maria Vittoria: stesso ritmo del lato sulla via (foto non trovate: stima)
    const campateMaria = [[2, 8.2], [9.6, 17.4], [18.8, 26.3], [27.8, 34.9], [36.3, 44.5], [45.9, 52.4]];
    piani(mariaM, assiDi(campateMaria));
    leseneAlte(mariaM, campateMaria.map(([a, b]) => (a + b) / 2));
    pilastri(maria, [8.9, 18.1, 27, 35.6, 45.2], 1.3);

    // ---------- gli angoli di pietra chiara a fasce, dal suolo alla gronda, col capitello (foto Geobia 3037 e 3039, FrDr)
    const angolo = (x, y, ang) => {
      blocco(x, y, zP, { lu: 2.55, h: zG - 1.2 - zP, lv: 2.35, ang, col: PIETRA, fin: { conci: 1.05 } });
      blocco(x, y, z0 + 9.55, { lu: 3.1, h: 1.25, lv: 2.9, ang, col: PIETRA_OM });
      blocco(x, y, z0 + 20.4, { lu: 2.9, h: 0.75, lv: 2.7, ang, col: PIETRA_OM });
      blocco(x, y, zG - 2.0, { lu: 3.05, h: 0.85, lv: 2.85, ang, col: PIETRA_OM });
    };
    { const [x, y] = via.p(1.05, -1.15); angolo(x, y, maria.ang); }
    { const [x, y] = via.p(via.len - 1.05, -1.15); angolo(x, y, via.ang + Math.PI / 2); }
    { const [x, y] = piazza.p(piazza.len - 1.05, -1.1); angolo(x, y, piazza.ang); }
    { const [x, y] = maria.p(1.1, -1.0); angolo(x, y, maria.ang); }

    // ---------- le testate verso ovest: stesse file, più semplici
    for (const s of [2.7, 7, 11.3, 15.6]) {
      finestra(fine1, s, z0 + 2.0, { larga: 1.5, alta: 3.1, col: GRATA, telaio: MATTONE_CH, margine: 0.2 });
      finestra(fine1, s, z0 + 6.9, { larga: 1.3, alta: 1.5 });
      finestra(fine1, s, z0 + 12.2, { larga: 1.6, alta: 3.9, telaio: MATTONE_CH, margine: 0.2 });
      finestra(fine1, s, z0 + 20.8, { larga: 1.5, alta: 3.1, telaio: MATTONE_CH, margine: 0.15 });
    }
    for (const s of [3, 7.8, 12.6, 17.4]) finestra(fine2, s, z0 + 23.2, { larga: 1.5, alta: 2.5, telaio: MATTONE_CH, margine: 0.15 });

    // ---------- il cortile: muri di mattone, tre file di finestre semplici
    const sud = lato(F, G), est = lato(E, F), nord = lato(D, E);
    for (const [l, n] of [[sud, 8], [est, 11], [nord, 6]]) {
      for (let k = 0; k < n; k++) {
        const s = ((k + 0.5) * l.len) / n;
        finestra(l, s, z0 + 2.2, { larga: 1.6, alta: 3.4, telaio: MATTONE_CH, margine: 0.18 });
        finestra(l, s, z0 + 12.3, { larga: 1.6, alta: 3.8, telaio: MATTONE_CH, margine: 0.18 });
        finestra(l, s, z0 + 20.9, { larga: 1.5, alta: 2.9, telaio: MATTONE_CH, margine: 0.14 });
      }
    }
    // i due lucernari di vetro nel pavimento del cortile (foto aerea 2023: due quadrati chiari)
    for (const [x, y] of [[507.3, 1209.3], [497.1, 1190.3]]) {
      const q = quota(x, y);
      blocco(x, y, q - 0.3, { lu: 5.2, h: 1, lv: 5.2, ang: via.ang, col: PIETRA_OM });
      blocco(x, y, q + 0.7, { lu: 4.5, h: 0.1, lv: 4.5, ang: via.ang, col: VETRO_CORTILE });
    }

    // ---------- il corpo basso sul cortile: intonaco chiaro, due file di finestre, tetto basso e chiaro (colori dalla foto aerea)
    const bO = lato([496.4, 1232.5], [474.6, 1190.8]), bE = lato([484.7, 1185.3], [507.1, 1227.2]), bS = lato([474.6, 1190.8], [484.7, 1185.3]);
    for (const [l, n] of [[bO, 11], [bE, 11]]) {
      fascia(l, zP, { h: z0 + 0.8 - zP, sp: 0.12, col: INTONACO_SC });
      fascia(l, z0 + 6.6, { h: 0.25, sp: 0.14, col: INTONACO_SC });
      for (let k = 0; k < n; k++) {
        const s = ((k + 0.5) * l.len) / n;
        finestra(l, s, z0 + 1.8, { larga: 1.5, alta: 3.2, margine: 0.14, telaio: INTONACO_SC });
        finestra(l, s, z0 + 8.2, { larga: 1.5, alta: 3.2, margine: 0.14, telaio: INTONACO_SC });
      }
    }
    for (const k of [0.25, 0.75]) {
      finestra(bS, k * bS.len, z0 + 1.8, { larga: 1.5, alta: 3.2, margine: 0.14, telaio: INTONACO_SC });
      finestra(bS, k * bS.len, z0 + 8.2, { larga: 1.5, alta: 3.2, margine: 0.14, telaio: INTONACO_SC });
    }
    cornice(anello(basso.e), zBasso - 0.5, 0.45, 0.28, INTONACO_SC);
    {
      const [cx, cy] = medio(medio(bO.a, bO.b), medio(bE.a, bE.b));
      capanna(cx, cy, zBasso, { lu: 46.2, lv: 11.2, h: 1.6, col: TETTO_BASSO, colTimpano: INTONACO, ang: bE.ang });
    }

    // ---------- il grande tetto a C: tre maniche con il colmo in mezzo e le falde che si incontrano negli angoli
    const zE = zG - 0.02, HR = 4.2;                                          // pendenza: stima
    const uV = [via.ux, via.uy], uP = [piazza.ux, piazza.uy], uM = [maria.ux, maria.uy];
    const mV = medio(A, F), mP = medio(C, D), mM = medio(H, G);
    const PA = incrocio(mV, uV, mM, uM), PB = incrocio(mV, uV, mP, uP);
    // estremi dei colmi delle due maniche: mezza larghezza prima della testata
    const semiP = Math.hypot(C[0] - D[0], C[1] - D[1]) / 2, semiM = Math.hypot(G[0] - H[0], G[1] - H[1]) / 2;
    const QN = [mP[0] + uP[0] * -semiP, mP[1] + uP[1] * -semiP], QS = [mM[0] + uM[0] * semiM, mM[1] + uM[1] * semiM];
    const X0 = 500, Y0 = 1200;
    // una falda: punti [x, y, altezza sopra la gronda]. Più di tre punti: a ventaglio (sono tutte convesse)
    // Si gira sempre in senso antiorario visto da sopra: con il verso sbagliato la faccia guarda in giù e l'ombra la riga a strisce.
    const falda = (punti, col, fin = null, alza = 0) => {
      let area = 0;
      punti.forEach((p, k) => { const q = punti[(k + 1) % punti.length]; area += p[0] * q[1] - q[0] * p[1]; });
      if (area < 0) punti = punti.slice().reverse();
      const v = [];
      for (let k = 1; k + 1 < punti.length; k++) {
        for (const p of [punti[0], punti[k], punti[k + 1]]) v.push(p[0] - X0, zE + alza + (p[2] || 0), Y0 - p[1]);
      }
      metti(triangoli(v), col, X0, Y0, 0, 0, fin);
    };
    const su = (p, h = HR) => [p[0], p[1], h];
    falda([A, B, su(PB), su(PA)], COPPI);                    // sulla via
    falda([E, F, su(PA), su(PB)], COPPI);                    // verso il cortile
    falda([B, C, su(QN), su(PB)], ZINCO);                    // sulla piazza: grigio nella foto aerea
    falda([D, E, su(PB), su(QN)], COPPI);
    falda([C, D, su(QN)], ZINCO);
    falda([H, A, su(PA), su(QS)], COPPI);                    // su Via Maria Vittoria: tutto coppi
    falda([F, G, su(QS), su(PA)], COPPI);
    falda([G, H, su(QS)], COPPI);

    // la striscia di zinco verso il cortile (il pezzo stretto della carta: foto aerea, grigio)
    const K = 4.6 / 10;
    const E1 = tra(E, PB, K), F1 = tra(F, PA, K);
    falda([F, E, su(E1, K * HR), su(F1, K * HR)], ZINCO, LISCIO, 0.05);

    // i lucernari sulla falda verso la via (foto aerea: rettangoli chiari separati da strisce di coppi)
    const sf = HR / 10;
    const quadro = (s1, s2, d1, d2, col) => {
      const P = (s, d) => { const [x, y] = via.p(s, -d); return [x, y, d * sf]; };
      falda([P(s1, d1), P(s2, d1), P(s2, d2), P(s1, d2)], col, LISCIO, 0.06);
    };
    [[14, 24.7, LUCERNARIO_SC], [27.3, 37.7, LUCERNARIO_SC], [40.3, 51.3, LUCERNARIO], [53.9, 64.7, LUCERNARIO], [67.3, 77.7, LUCERNARIO], [80.3, 87.5, LUCERNARIO]].forEach(([a, b, col]) => {
      quadro(a, b, 2.3, 8.2, col);
      for (const k of [0.33, 0.66]) quadro(a + (b - a) * k - 0.08, a + (b - a) * k + 0.08, 2.3, 8.2, PIETRA_OM);
    });
    // la striscia chiara sulla falda della manica verso la piazza, dalla parte del cortile
    {
      const l = lato(D, E), sn = HR / 9.75;
      const P = (s, d) => { const [x, y] = l.p(s, -d); return [x, y, d * sn]; };
      falda([P(4.5, 1.8), P(29.5, 1.8), P(33, 7.6), P(8.5, 7.6)], LUCERNARIO, LISCIO, 0.06);
    }

    // ---------- i comignoli: nella foto aerea sono puntini chiari lungo il colmo
    const comignolo = (x, y, z) => {
      blocco(x, y, z, { lu: 0.8, h: 1.3, lv: 0.8, ang: via.ang, col: MATTONE_SC });
      blocco(x, y, z + 1.3, { lu: 1.05, h: 0.22, lv: 1.05, ang: via.ang, col: PIETRA });
    };
    const lInt = lato(F, E);
    for (const s of [6, 12, 18.5, 25, 31.5, 38, 44.5]) { const [x, y] = lInt.p(s, 8.6); comignolo(x, y, zE + 8.6 * sf - 0.2); }
    for (const s of [7, 14, 21, 27]) { const [x, y] = lato(D, E).p(s, -8.2); comignolo(x, y, zE + 8.2 * (HR / 9.75) - 0.2); }
    for (const s of [14, 24, 34, 43]) { const [x, y] = maria.p(s, -6.5); comignolo(x, y, zE + 6.5 * sf - 0.2); }
  },
};
