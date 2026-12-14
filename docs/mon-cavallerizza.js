// Cavallerizza Reale: i maneggi dei Savoia dietro il Teatro Regio (sito UNESCO delle Residenze Sabaude dal 1997).
//
// COSA SI COSTRUISCE (dedotto, vedi ricerca/misure/cavallerizza.md): sei pezzi della carta tecnica del Comune.
//  1) la manica di Benedetto Alfieri (1740-1742): pezzo senza nome, 40 x 25,5 m più la testata verso l'ottagono,
//     tetto a capanna di coppi, testata sud-est in mattoni con il grande arco ribassato e il portale (foto dalla Mole);
//  2) il maneggio che il Comune chiama "CAVALLERIZZA": tetto a capanna con la striscia chiara sul colmo
//     (foto aerea 2023 e foto dalla Mole), timpano rosso verso la corte (foto Mastrocom 4);
//  3) la manica bassa di mattoni a tre piani davanti al maneggio, con il cancello ad arco (foto Mastrocom 4);
//  4) le Pagliere, intonaco giallo chiaro, portico ad archi verso la corte (foto Mastrocom 1 e 7);
//  5) la manica di Carlo Bernardo Mosca (1832-1837) verso i Giardini Reali, gialla con le persiane grigie (foto dalla Mole);
//  6) l'ottagono al centro della vecchia croce di Castellamonte, dove arriva la manica di Alfieri (forma dalla carta).
//  Restano come li disegna la mappa le maniche su Via Verdi (non so se fanno parte del complesso).
//
// MISURE
// Verificate (carta tecnica del Comune, 13/11/2026): piante, gronde (manica di Alfieri 15,8 m, maneggio 15,6 m,
//   manica bassa 12,5 m), sporgenze dei pilastri d'angolo sulla testata sud-est (0,7-0,9 m).
//   it.wikipedia "Cavallerizza Reale" (13/11/2026): Alfieri costruisce una navata unica "di più di 73 metri", lasciata
//   incompiuta con una facciata provvisoria in mattoni. La carta dà 40 m di fianco (47 m con la testata): le fonti non concordano.
// Dedotte (scala dalla foto dalla Mole "Torino_Mole_Antonelliana_Vista_panoramica_01", 18,6 px/m sulla testata larga 25,5 m):
//   colmo 8,2 m sopra la gronda; arco ribassato largo quanto il campo tra i pilastri, imposta 3,4 m sotto la gronda,
//   freccia 2,3 m; portale largo 3,9 m, alto 10,6 m; finestra nel timpano 2 x 4 m.
//   Pagliere 12,4 m, manica del Mosca 25,4 m, ottagono 11,2 m (carta). Manica del Mosca: piano terra a volte con
//   il portico e tre piani di alloggi sopra (it.wikipedia).
// Stima: fianchi lunghi delle due sale e retro (nessuna foto: lesene e finestroni alti, come si usa nei maneggi),
//   pendenza del tetto del maneggio, misure delle finestre della manica bassa (foto di un solo tratto), colori,
//   passo e quote di archi e finestre di Pagliere e manica del Mosca, l'ottagono tutto (nessuna foto).
//   Tetto dell'ottagono: le falde calcolate dalla pianta (scripts/tetti.py), come nella mappa. Tetti di Pagliere e manica
//   del Mosca: fatti a mano (le falde calcolate lasciavano dei vuoti senza i muri "timpano" della mappa).
import { suolo, gronda } from './mon-comuni.js';

const MATTONE = '#a8735c', MATTONE_CH = '#bb8a70', MATTONE_SC = '#8a5f4e', PIETRA = '#cfc6b4', PIETRA_SC = '#9f978a',
  COPPI = '#ad6142', TETTO_SALA = '#8f5c4e', LUCERNARIO = '#cfd2cf', ROSSO = '#a3584a', PIANO = '#60656a', TERRAZZA = '#a9a79f',
  RAME = '#6f8c80', LEGNO = '#4f3c30', GRATA = '#3c4146', BUIO = '#373235', CORNICE = '#d6cdbb',
  PAGLIA = '#ecd296', MOSCA = '#e8c47e',   // gialli pieni: quelli più spenti, in ombra, la tavolozza li fa grigio-lilla (foto Kaggle 13/11)
  CREMA = '#ece3cb', PERSIANA = '#7d8681', PORTICO = '#5a524a';

export default {
  nome: 'Cavallerizza Reale',
  costruisci(t) {
    const { pezzoVicino, anello, nascosti, lato, poligono, cornice, fascia, sagoma, archetto, rettangolo, finestra, finestre,
      lesene, blocco, estrudi, capanna, padiglione, metti, triangoli, allarga, falde } = t;

    // ---------- i tre pezzi della carta (per posizione, con controlli)
    const alf = pezzoVicino(945.6, 1363.4);   // manica di Alfieri
    const sala = pezzoVicino(994.3, 1332.1);  // "CAVALLERIZZA"
    const ann = pezzoVicino(985.9, 1345.1);   // manica bassa di mattoni
    if (!alf || !sala || !ann || alf.d > 3 || sala.d > 3 || ann.d > 3) return false;
    if (sala.e.n !== 'CAVALLERIZZA' || !alf.e.m || ann.e.d !== 'ricreativo') return false;
    if (Math.abs(alf.e.g - alf.e.b - 15.8) > 2 || Math.abs(ann.e.g - ann.e.b - 12.5) > 2) return false;
    const pag = pezzoVicino(957.0, 1384.7);   // Pagliere
    const mos = pezzoVicino(973.7, 1398.8);   // manica del Mosca
    const ott = pezzoVicino(913.1, 1381.3);   // ottagono
    const altri = [pag, mos, ott].every((p, k) => p && p.d < 3 && Math.abs(p.e.g - p.e.b - [12.4, 25.4, 11.2][k]) < 2);
    for (const p of altri ? [alf, sala, ann, pag, mos, ott] : [alf, sala, ann]) nascosti.add(p.i);

    const conci = { conci: 0.55 };
    // una falda: punti [x, y, quota] assoluti, convessa; si gira in senso antiorario visto da sopra (faccia in su)
    const X0 = 1000, Y0 = 1300;
    function falda(punti, col, fin = null) {
      let area = 0;
      punti.forEach((p, k) => { const q = punti[(k + 1) % punti.length]; area += p[0] * q[1] - q[0] * p[1]; });
      if (area < 0) punti = punti.slice().reverse();
      const v = [];
      for (let k = 1; k + 1 < punti.length; k++) for (const p of [punti[0], punti[k], punti[k + 1]]) v.push(p[0] - X0, p[2], Y0 - p[1]);
      metti(triangoli(v), col, X0, Y0, 0, 0, fin);
    }
    // arco ribassato: punti [u, h] dell'intradosso da destra a sinistra, corda W, freccia f, imposta a quota h0
    function arcoRibassato(W, f, h0, n = 10, verso = -1) {
      const R = (W * W / 4 + f * f) / (2 * f), q = Math.asin(W / 2 / R), pts = [];
      for (let k = 0; k <= n; k++) {
        const a = verso < 0 ? q - (2 * q * k) / n : -q + (2 * q * k) / n;
        pts.push([R * Math.sin(a), h0 + R * Math.cos(a) - (R - f)]);
      }
      return pts;
    }

    // =====================================================================================================
    // 1) LA MANICA DI ALFIERI
    // asse lungo verso sud-est (azimut 119); v verso nord-nord-est. Origine nell'angolo sud-ovest della pianta (carta).
    const z0 = suolo(t, alf.e), zG = gronda(t, alf.e), H = zG - z0;
    const O = [919.9, 1363.0], L0 = Math.hypot(955.0 - 919.9, 1343.8 - 1363.0);
    const U = [(955.0 - 919.9) / L0, (1343.8 - 1363.0) / L0], V = [-U[1], U[0]];
    const P = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
    const aU = Math.atan2(U[1], U[0]);
    const LARGA = 25.45, FONDO = 39.2, PIL = 40.0;       // larghezza; campo della testata; fronte dei pilastri d'angolo (carta)
    const giroA = anello(alf.e);

    poligono(giroA, z0 - 1.5, H + 1.5, MATTONE, conci);
    cornice(giroA, z0 - 1.5, 2.4, 0.1, PIETRA_SC);                         // zoccolo (stima)
    cornice(giroA, zG - 0.75, 0.45, 0.22, MATTONE_SC);
    cornice(giroA, zG - 0.3, 0.32, 0.42, PIETRA);                          // la riga chiara alla base del timpano (foto dalla Mole)

    // fianchi lunghi: lesene, fascia sotto le finestre, finestroni alti ad arco (stima)
    // il fianco sud da 28,9 m in poi sta contro la manica di Via Verdi, più alta (carta): lì niente facciata
    const sud = lato(P(0, 0), P(PIL, 0)), nord = lato(P(39.74, LARGA), P(-0.89, 25.39));
    for (const [l, a, n] of [[sud, 28.4, 6], [nord, nord.len - 0.9, 8]]) {
      const da = 0.9, passo = (a - da) / n;
      lesene(l, z0 - 1, { da, a, n: n + 1, larga: 1.2, alta: H + 0.25, sp: 0.3, col: MATTONE_CH, capitello: MATTONE_SC });
      fascia(l, z0 + 7.3, { h: 0.35, sp: 0.36, col: MATTONE_SC, da, a });
      for (let k = 0; k < n; k++) {
        const s = da + (k + 0.5) * passo;
        finestra(l, s, z0 + 8.2, { larga: 2.2, alta: 4.6, arco: true, telaio: MATTONE_CH, margine: 0.3, davanzale: PIETRA });
        finestra(l, s, z0 + 2.4, { larga: 1.0, alta: 1.3, col: GRATA, telaio: MATTONE_CH, margine: 0.14 });  // finestrelle basse delle scuderie (stima)
      }
    }
    // testata verso l'ottagono: due lati smussati con un finestrone ciascuno (il lato in mezzo sta contro l'ottagono)
    for (const l of [lato(P(-0.89, 25.39), P(-6.79, 19.08)), lato(P(-6.49, 6.03), P(0, 0))]) {
      finestra(l, l.len / 2, z0 + 8.2, { larga: 2.2, alta: 4.6, arco: true, telaio: MATTONE_CH, margine: 0.3, davanzale: PIETRA });
    }

    // testata sud-est (foto dalla Mole): campo rientrato tra due pilastri, grande arco ribassato, portale alto
    const campo = lato(P(FONDO, 3.35), P(FONDO, 22.2));                    // il fuori guarda a sud-est
    const W = campo.len, m = W / 2;
    const hImp = H - 3.3, fr = 2.0, anelloA = 0.55;
    const intra = arcoRibassato(W, fr, hImp);                              // da destra a sinistra
    // la parte piena sopra l'arco, a filo dei pilastri
    sagoma(campo, m, z0, [[-W / 2, hImp], [-W / 2, H], [W / 2, H], [W / 2, hImp], ...intra.slice(1, -1)],
      { col: MATTONE, sp: PIL - FONDO, d: 0, fin: conci });
    // la ghiera dell'arco, un poco in rilievo
    const estra = arcoRibassato(W + 0.3, fr + 0.15, hImp, 10, 1).map(([u, h]) => [u, h + anelloA]);
    sagoma(campo, m, z0, [...intra.slice().reverse(), ...estra.slice().reverse()], { col: MATTONE_CH, sp: PIL - FONDO + 0.12, d: 0 });
    // il portale: cornice di mattoni chiari, porta di legno, inferriata nella parte alta
    sagoma(campo, m, z0 - 0.5, archetto(4.7, 11.0), { col: MATTONE_CH, d: 0.06 });
    sagoma(campo, m, z0 - 0.5, archetto(3.9, 10.6), { col: GRATA, d: 0.12 });
    sagoma(campo, m, z0 - 0.5, rettangolo(3.6, 5.6), { col: LEGNO, d: 0.16 });
    { const [x, y] = campo.p(m, 0.2); blocco(x, y, z0 + 5.1, { lu: 3.9, h: 0.3, lv: 0.25, ang: campo.ang, col: PIETRA_SC }); }
    for (const k of [-1, 0, 1]) sagoma(campo, m + k * 0.95, z0 + 5.4, rettangolo(0.09, 4.3), { col: '#59606a', d: 0.15 });

    // tetto: capanna con il timpano sulla corte e il padiglione sopra la testata verso l'ottagono (foto aerea)
    const ze = zG + 0.05, HR = 8.2, SP = 0.35;
    const G2 = allarga(giroA, SP);                                          // gronde 35 cm fuori dal muro
    const z = (p, h) => [p[0], p[1], h];
    // il punto di gronda che corrisponde a un angolo della pianta
    const gr = (q) => G2.reduce((b, p) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(b[0] - q[0], b[1] - q[1]) ? p : b));
    const A1 = gr(P(-0.89, 25.39)), B1 = gr(P(-6.79, 19.08)), C1 = gr(P(-6.49, 6.03)), D1 = gr(P(0, 0));
    const R0 = z(P(-0.6, LARGA / 2), ze + HR), R1 = z(P(PIL + 0.25, LARGA / 2), ze + HR);
    const ES = z(P(PIL + 0.25, -SP), ze), EN = z(P(PIL + 0.25, LARGA + SP), ze);
    falda([z(D1, ze), ES, R1, R0], COPPI);                                 // falda sud
    falda([EN, z(A1, ze), R0, R1], COPPI);                                 // falda nord
    falda([z(C1, ze), z(D1, ze), R0], COPPI);                              // smussi e testata verso l'ottagono
    falda([z(B1, ze), z(C1, ze), R0], COPPI);
    falda([z(A1, ze), z(B1, ze), R0], COPPI);
    // il timpano di mattoni sulla corte, pieno tra il campo e i pilastri, con la finestra
    const [cxT, cyT] = P((FONDO + PIL) / 2, LARGA / 2);
    estrudi([[-LARGA / 2, 0], [LARGA / 2, 0], [0, HR - 0.15]], PIL - FONDO, cxT, cyT, ze, { col: MATTONE, ang: aU, fin: conci });
    const timpano = lato(P(PIL, 0), P(PIL, LARGA));
    finestra(timpano, LARGA / 2, ze + 0.3, { larga: 2.0, alta: 3.9, col: BUIO, telaio: MATTONE_CH, margine: 0.14 });
    { const [x, y] = timpano.p(LARGA / 2, 0.15); blocco(x, y, ze + 4.3, { lu: 2.8, h: 0.32, lv: 0.32, ang: timpano.ang, col: MATTONE_SC }); }

    // =====================================================================================================
    // 2) IL MANEGGIO "CAVALLERIZZA" (carta) : u verso nord-ovest lungo il fianco di 38,7 m, v verso sud-ovest
    const s0 = suolo(t, sala.e), sG = gronda(t, sala.e), sH = sG - s0;
    const O1 = [1023.0, 1329.4], L1 = Math.hypot(997.9 - 1023.0, 1358.9 - 1329.4);
    const U1 = [(997.9 - 1023.0) / L1, (1358.9 - 1329.4) / L1], V1 = [-U1[1], U1[0]];
    const Q = (u, v) => [O1[0] + U1[0] * u + V1[0] * v, O1[1] + U1[1] * u + V1[1] * v];
    const aU1 = Math.atan2(U1[1], U1[0]);
    const LS = 38.7, WS = 20.3;
    const giroS = anello(sala.e);
    poligono(giroS, s0 - 1.5, sH + 1.5, MATTONE, conci);
    cornice(giroS, s0 - 1.5, 2.3, 0.1, PIETRA_SC);
    cornice(giroS, sG - 0.6, 0.6, 0.35, MATTONE_SC);
    // tetto a capanna (pendenza: stima) con la striscia chiara sul colmo (foto aerea e foto dalla Mole)
    const hS = 4.6;
    const [cxS, cyS] = Q(LS / 2, WS / 2);
    capanna(cxS, cyS, sG + 0.05, { lu: LS, lv: WS + 0.8, h: hS, col: TETTO_SALA, colTimpano: ROSSO, ang: aU1 });
    blocco(cxS, cyS, sG + 0.05 + hS - 0.25, { lu: LS - 1.6, h: 0.5, lv: 1.25, ang: aU1, col: LUCERNARIO });
    // la striscia verso sud-ovest tra la manica bassa e il maneggio: tetto piano scuro (foto aerea)
    const striscia = [[988.4, 1338.8], [977.5, 1319.4], [983.5, 1315.9], [993.2, 1333.1]];
    poligono(striscia, sG, 0.14, PIANO);
    cornice(striscia, sG - 0.1, 0.4, 0.2, MATTONE_SC);
    // fianchi: lesene e finestroni alti (stima, nessuna foto)
    const lungo = lato(Q(0, 0), Q(LS, 0));                                 // verso nord-est
    const corto = lato(Q(22.13, 20.30), Q(-0.77, 20.09));                  // verso sud-ovest, sulla corte di Via Verdi
    const testaSE = lato(Q(-0.77, 20.09), Q(0, 0));                        // sopra il basso fabbricato
    for (const [l, n] of [[lungo, 7], [corto, 4], [testaSE, 3]]) {
      const da = 0.8, a = l.len - 0.8, passo = (a - da) / n;
      lesene(l, s0 - 1, { da, a, n: n + 1, larga: 1.1, alta: sH + 0.4, sp: 0.28, col: MATTONE_CH, capitello: MATTONE_SC });
      for (let k = 0; k < n; k++) {
        finestra(l, da + (k + 0.5) * passo, s0 + 8.4, { larga: 2.0, alta: 4.2, arco: true, telaio: MATTONE_CH, margine: 0.28, davanzale: PIETRA });
        if (l !== testaSE) finestra(l, da + (k + 0.5) * passo, s0 + 2.4, { larga: 1.0, alta: 1.3, col: GRATA, telaio: MATTONE_CH, margine: 0.14 });
      }
    }
    finestre(lato([983.5, 1315.9], [993.2, 1333.1]), s0 + 8.4, { n: 3, larga: 1.6, alta: 3.4, arco: true, telaio: MATTONE_CH, margine: 0.25 });
    // la testata verso la corte, sopra la manica bassa: rossa come il timpano (foto Mastrocom 4)
    const aG = gronda(t, ann.e);
    const testaNO = lato(Q(LS, 0), Q(38.58, WS));
    fascia(testaNO, aG - 1.2, { h: sG - aG + 1.2, sp: 0.06, col: ROSSO });
    fascia(testaNO, sG - 0.25, { h: 0.3, sp: 0.4, col: CORNICE });

    // =====================================================================================================
    // 3) LA MANICA BASSA DI MATTONI (foto Mastrocom 4): tre piani, cornice verde, parapetto con i pilastrini, terrazza
    const giroB = anello(ann.e);
    const zTer = aG - 0.85;                                                // il piano della terrazza
    poligono(giroB, s0 - 1.5, zTer - s0 + 1.5, MATTONE, conci);
    poligono(giroB, zTer, 0.06, TERRAZZA);
    cornice(giroB, s0 - 1.5, 2.1, 0.1, PIETRA_SC);
    cornice(giroB, zTer - 0.35, 0.3, 0.32, RAME);                          // la gronda di rame verde
    const fronte = lato([992.0, 1364.9], [970.3, 1323.5]);                 // s = 0 a nord; il fuori guarda a ovest-nord-ovest
    const testaN = lato([997.9, 1358.9], [992.9, 1364.8]);
    // fronte: cancello ad arco, porta ad arco del garage, finestre su tre piani (passo e misure: stima dalla foto)
    const nB = 11, pB = fronte.len / nB;
    for (let k = 0; k < nB; k++) {
      const s = (k + 0.5) * pB;
      if (k === 9) {                                                      // porta del garage, verso sud
        sagoma(fronte, s, s0 - 0.5, archetto(3.6, 4.2), { col: PIETRA, d: 0.06 });
        sagoma(fronte, s, s0 - 0.5, archetto(3.0, 3.9), { col: '#8d918f', d: 0.12, fin: { righe: 0.25 } });
      } else if (k === 4) {                                               // il cancello grande ad arco
        sagoma(fronte, s, s0 - 0.5, archetto(4.4, 6.0), { col: PIETRA, d: 0.06 });
        sagoma(fronte, s, s0 - 0.5, archetto(3.5, 5.5), { col: GRATA, d: 0.12 });
        sagoma(fronte, s, s0 - 0.5, rettangolo(3.3, 3.6), { col: '#5f6a63', d: 0.15 });
      } else if (k === 1 || k === 6) {
        finestra(fronte, s, s0 - 0.4, { larga: 1.2, alta: 2.6, col: LEGNO, telaio: PIETRA, margine: 0.15 });
      } else {
        finestra(fronte, s, s0 + 1.1, { larga: 1.15, alta: 1.9, telaio: PIETRA, margine: 0.13, davanzale: PIETRA_SC });
      }
      if (k !== 4) finestra(fronte, s, s0 + 4.6, { larga: 1.25, alta: 2.0, telaio: PIETRA, margine: 0.14, davanzale: PIETRA_SC });
      finestra(fronte, s, s0 + 8.0, { larga: 1.25, alta: 1.9, telaio: PIETRA, margine: 0.14, davanzale: PIETRA_SC });
    }
    finestra(testaN, testaN.len / 2, s0 + 4.6, { larga: 1.2, alta: 2.0, telaio: PIETRA, margine: 0.14 });
    finestra(testaN, testaN.len / 2, s0 + 8.0, { larga: 1.2, alta: 1.9, telaio: PIETRA, margine: 0.14 });
    // parapetto della terrazza con i pilastrini (sul fronte e in testa)
    for (const l of [fronte, testaN]) {
      fascia(l, zTer, { h: 0.55, sp: 0.3, col: MATTONE, fin: conci });
      const n = Math.max(1, Math.round(l.len / 3.1));
      for (let k = 0; k <= n; k++) {
        const [x, y] = l.p((k * l.len) / n, 0.17);
        blocco(x, y, zTer, { lu: 0.55, h: 1.05, lv: 0.45, ang: l.ang, col: MATTONE_CH });
      }
    }

    if (!altri) return;
    // finestra con le due persiane aperte ai lati
    function conPersiane(l, s, zf, larga, alta, col = PERSIANA) {
      finestra(l, s, zf, { larga, alta, telaio: CREMA, margine: 0.12, davanzale: CREMA });
      for (const k of [-1, 1]) sagoma(l, s + k * (larga / 2 + 0.12 + larga / 4), zf, rettangolo(larga / 2, alta), { col, d: 0.13 });
    }

    // =====================================================================================================
    // 4) LE PAGLIERE: intonaco giallo chiaro, portico ad archi sui due lati della corte, due piani di finestre sopra
    const p0 = suolo(t, pag.e), pG = gronda(t, pag.e);
    const giroP = anello(pag.e);
    poligono(giroP, p0 - 1.5, pG - p0 + 1.5, PAGLIA);
    cornice(giroP, p0 - 1.5, 2.2, 0.08, PIETRA_SC);
    cornice(giroP, p0 + 6.0, 0.3, 0.16, CREMA);                            // fascia sopra il portico
    cornice(giroP, pG - 0.5, 0.5, 0.4, CREMA);
    // tetti (stima, dalla foto aerea): la manica lunga a una falda contro il muro del Mosca, le due ali a capanna
    { const w = [(935.3 - 1005.9) / 80, (1411.8 - 1374.2) / 80], sv = [-w[1], w[0]], D = 6.75;  // sv: verso sud-sud-ovest, dentro le Pagliere
      const N0 = [1005.9 + w[0] * -0.3, 1374.2 + w[1] * -0.3], N1 = [935.3 + w[0] * 0.3, 1411.8 + w[1] * 0.3];
      const giu = (q) => [q[0] + sv[0] * D, q[1] + sv[1] * D, pG + 0.05];
      falda([[...N0, pG + 2.75], [...N1, pG + 2.75], giu(N1), giu(N0)], COPPI); }
    capanna(966.6, 1377.25, pG + 0.05, { lu: 18.9, lv: 10.4, h: 2.7, col: COPPI, colTimpano: PAGLIA, ang: Math.atan2(0.883, 0.47) });
    capanna(930.8, 1396.55, pG + 0.05, { lu: 17.5, lv: 6.7, h: 2.2, col: COPPI, colTimpano: PAGLIA, ang: Math.atan2(0.887, 0.46) });
    // la corte grande: portico (archi scuri tra pilastri chiari) e finestre sopra, due per arco
    for (const [a, b, n] of [[[966.4, 1366.6], [975.3, 1383.3], 3], [[975.3, 1383.3], [1003.0, 1368.6], 5]]) {
      const l = lato(a, b), passo = l.len / n;
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) * passo;
        sagoma(l, s, p0 - 0.5, archetto(passo - 1.0, 6.0), { col: CREMA, d: 0.05 });
        sagoma(l, s, p0 - 0.5, archetto(passo - 1.6, 5.6), { col: PORTICO, d: 0.1 });
        for (const q of [-0.25, 0.25]) {
          finestra(l, s + q * passo, p0 + 7.0, { larga: 1.0, alta: 1.7, telaio: CREMA, margine: 0.12, davanzale: CREMA });
          finestra(l, s + q * passo, p0 + 9.8, { larga: 1.0, alta: 1.5, telaio: CREMA, margine: 0.12 });
        }
      }
    }
    // gli altri lati (corte piccola verso la manica di Alfieri, testate): tre file di finestre
    for (const [a, b] of [[[930.2, 1389.2], [937.9, 1403.0]], [[937.9, 1403.0], [966.8, 1387.7]], [[966.8, 1387.7], [958.0, 1371.4]],
      [[924.8, 1387.4], [930.2, 1389.2]], [[1003.0, 1368.6], [1005.9, 1374.2]]]) {
      const l = lato(a, b), n = Math.max(1, Math.round(l.len / 3.3));
      finestre(l, p0 + 1.2, { n, larga: 1.0, alta: 1.8, telaio: CREMA, margine: 0.12 });
      finestre(l, p0 + 5.4, { n, larga: 1.05, alta: 1.9, telaio: CREMA, margine: 0.12, davanzale: CREMA });
      finestre(l, p0 + 9.2, { n, larga: 1.0, alta: 1.6, telaio: CREMA, margine: 0.12 });
    }

    // =====================================================================================================
    // 5) LA MANICA DEL MOSCA: piano terra alto con i finestroni ad arco, tre piani con le persiane, finestrelle in alto
    const m0 = suolo(t, mos.e), mG = gronda(t, mos.e);
    const giroM = anello(mos.e);
    poligono(giroM, m0 - 1.5, mG - m0 + 1.5, MOSCA);
    cornice(giroM, m0 - 1.5, 2.3, 0.1, PIETRA_SC);
    cornice(giroM, m0 + 7.3, 0.35, 0.18, CREMA);
    cornice(giroM, mG - 3.4, 0.25, 0.12, CREMA);
    cornice(giroM, mG - 0.7, 0.7, 0.5, CREMA);
    // tetto a padiglione (stima: la falda unica della carta lasciava un vuoto sopra il muro sud)
    padiglione(973.75, 1398.75, mG + 0.05, { lu: 80.8, lv: 13.9, h: 4.6, col: COPPI, ang: Math.atan2(1374.2 - 1411.8, 1005.9 - 935.3) });
    const giardini = lato([1012.2, 1385.7], [941.3, 1423.3]);              // verso i Giardini Reali
    const corte = lato([935.3, 1411.8], [1005.9, 1374.2]);                 // verso le Pagliere: si vede sopra il loro tetto
    const testaE = lato([1005.9, 1374.2], [1012.2, 1385.7]);
    for (const [l, terra] of [[giardini, true], [corte, false], [testaE, true]]) {
      const n = Math.max(1, Math.round(l.len / 3.65)), passo = l.len / n;
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) * passo;
        if (terra) {
          sagoma(l, s, m0 + 1.6, archetto(2.3, 4.6), { col: CREMA, d: 0.06 });
          finestra(l, s, m0 + 1.85, { larga: 1.8, alta: 4.1, arco: true });
          conPersiane(l, s, m0 + 9.0, 1.15, 2.2);
        }
        conPersiane(l, s, m0 + 13.4, 1.15, 2.1);
        conPersiane(l, s, m0 + 17.6, 1.1, 1.9);
        finestra(l, s, mG - 2.8, { larga: 0.9, alta: 1.1, telaio: CREMA, margine: 0.1 });
      }
    }

    // =====================================================================================================
    // 6) L'OTTAGONO: muri di mattoni, cornice, tetto dalla carta (nessuna foto: tutto stima)
    const o0 = suolo(t, ott.e), oG = gronda(t, ott.e);
    const giroO = anello(ott.e);
    poligono(giroO, o0 - 1.5, oG - o0 + 1.5, MATTONE, conci);
    cornice(giroO, o0 - 1.5, 2.3, 0.1, PIETRA_SC);
    cornice(giroO, oG - 0.6, 0.6, 0.35, MATTONE_SC);
    falde(ott.e, COPPI);
    for (const [a, b] of [[[911.1, 1394.9], [904.5, 1392.9]], [[899.1, 1382.1], [901.1, 1375.6]]]) {
      const l = lato(a, b);
      finestra(l, l.len / 2, o0 + 5.0, { larga: 1.6, alta: 3.2, arco: true, telaio: MATTONE_CH, margine: 0.25 });
    }
  },
};
