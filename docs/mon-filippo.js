// San Filippo Neri. Navata unica di Juvarra (dal 1730), facciata con pronao di Talucchi (1834), frontone di Camusso (1891).
//
// MISURE (dettaglio e fonti in ricerca/misure/filippo.md)
// Verificate (carta tecnica del Comune): piante di tutti i pezzi, gronde 33,8 m (navata e contrafforti), 33,5 m (campanile),
//   26 m (presbiterio), 18,6 m (corpo dietro), 18,3 m (cappelle). Larghezza dei tre pezzi insieme 37,5 m.
// Verificate (it.wikipedia "Chiesa di San Filippo Neri (Torino)", 07/11/2026): 69 x 37 m, navata unica, sei cappelle, sette finestroni
//   a conchiglia, pronao. Lastra turistica "Chiesa di San Filippo Neri" (foto FrDr): contrafforti in mattone a vista, cupoletta sul presbiterio.
// Dedotto: la fronte guarda a sud-ovest (Via Maria Vittoria, foto); i 37 m di Wikipedia sono i tre pezzi; le torri sul tetto sono i
//   contrafforti della carta (coincidono con le ombre e le falde della foto aerea); cupoletta in asse, tra i due corpi (foto aerea, foto Geobia 3039).
// Stima (a occhio, dalle foto): quote delle cornici e del pronao (trabeazione a 18,3 = gronda delle cappelle, da foto e carta insieme),
//   colonne, frontone, altezza dei tetti, gronda della navata tra i contrafforti, cupoletta, lato verso il cortile e retro (poche foto).
import { suolo, gronda } from './mon-comuni.js';

const MATTONE = '#96604a', MATTONE_SC = '#7a5846', MATTONE_CH = '#a97458', PIETRA = '#ded8c8', PIETRA_OM = '#c5bead', PIETRA_SC = '#a9a394',
  TIMPANO = '#cfc9b8', TERRAZZA = '#b9b4a6', COPPI = '#ad6e53', BUIO = '#2f2c30', ANTA = '#6b8574', LEGNO = '#4a342a',
  INTONACO = '#b7a083', TAMBURO = '#cfc8b5', PIOMBO = '#b3b8bb', METALLO = '#5d6066';

const medio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const segmento = (w, h, n = 5) => {
  const p = [[-w / 2, 0], [w / 2, 0]];
  for (let k = 1; k < n; k++) { const q = k / n; p.push([w / 2 - q * w, h * (1 - (2 * q - 1) ** 2)]); }
  return p;
};

export default {
  nome: 'San Filippo Neri',
  costruisci(t) {
    const { cerca, pezzoVicino, anello, nascosti, lato, lati, poligono, cornice, fascia, sagoma, archetto, rettangolo, disco,
      finestra, blocco, colonna, lesene, capanna, padiglione, tornio, metti, triangoli, falde, cupola, LISCIO } = t;
    const trovati = cerca('SAN FILIPPO NERI');
    if (trovati.length !== 1) return false;
    const nave = { e: trovati[0][0], i: trovati[0][1] };
    const capNO = pezzoVicino(537.2, 1174), capSE = pezzoVicino(564.9, 1164.6), dietro = pezzoVicino(564.2, 1199.2),
      presb = pezzoVicino(567.6, 1193.2), camp = pezzoVicino(573.2, 1183.3);
    if ([capNO, capSE, dietro, presb].some((p) => p.e.d !== 'chiesa') || camp.e.d !== 'campanile') return false;
    for (const p of [nave, capNO, capSE, dietro, presb, camp]) nascosti.add(p.i);

    const z0 = suolo(t, nave.e), zT = gronda(t, nave.e), zPr = gronda(t, presb.e), zD = gronda(t, dietro.e), zCa = gronda(t, camp.e);
    const zP = z0 - 1.5;
    const zC = z0 + 18.3;                       // cima della trabeazione: media delle gronde delle cappelle (carta: 18,9 e 17,8 sopra z0)
    const zE = zT - 3;                          // gronda della navata tra i contrafforti: stima (i contrafforti le fanno ombra nella foto aerea)

    // ---------- il sistema della chiesa: u = metri dalla fronte verso il fondo, v = metri dall'asse, positivo verso nord-ovest
    const FS = [525.3, 1153.5], FD = [550.8, 1139.7];
    const O = medio(FS, FD), lf = Math.hypot(FD[0] - FS[0], FD[1] - FS[1]);
    const f = [(FD[0] - FS[0]) / lf, (FD[1] - FS[1]) / lf], U = [-f[1], f[0]], V = [-f[0], -f[1]];
    const P = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
    const angU = Math.atan2(U[1], U[0]), angF = Math.atan2(f[1], f[0]);
    const rett = (u1, u2, v1, v2) => [P(u1, v1), P(u2, v1), P(u2, v2), P(u1, v2)];
    const X0 = 550, Y0 = 1170;
    // una falda: punti [x, y, quota]. Si gira sempre in senso antiorario visto da sopra: con il verso sbagliato
    // la faccia guarda in giù e l'ombra del sole la riga a strisce (era successo al tetto della navata).
    const falda = (punti, col, fin = null) => {
      let area = 0;
      punti.forEach((p, k) => { const q = punti[(k + 1) % punti.length]; area += p[0] * q[1] - q[0] * p[1]; });
      if (area < 0) punti = punti.slice().reverse();
      const v = [];
      for (let k = 1; k + 1 < punti.length; k++) for (const p of [punti[0], punti[k], punti[k + 1]]) v.push(p[0] - X0, p[2], Y0 - p[1]);
      metti(triangoli(v), col, X0, Y0, 0, 0, fin);
    };
    const Q = (u, v, z) => { const [x, y] = P(u, v); return [x, y, z]; };
    const conci = { conci: 0.55 };
    const LN = 14.5, LR = 11.85;                // mezza larghezza della navata: sui contrafforti e tra i contrafforti (carta)

    // ---------- i volumi
    // fronte e base della navata in pietra: il blocco con il vano del pronao scavato davanti
    const VANO = 9;
    poligono([P(0, LN), P(0, VANO), P(5.3, VANO), P(5.3, -VANO), P(0, -VANO), P(0, -LN), P(47.7, -LN), P(47.7, LN)], zP, z0 + 15 - zP, PIETRA, LISCIO);
    // le cappelle ai lati, piante vere
    poligono(anello(capNO.e), zP, zC - 0.08 - zP, MATTONE, conci);
    poligono(anello(capSE.e), zP, zC - 0.08 - zP, MATTONE, conci);
    // navata sopra le cappelle
    poligono(rett(6, 47.7, -LR, LR), zC - 0.1, zE - zC + 0.1, MATTONE, conci);
    // presbiterio, corpo dietro, campanile: piante vere
    poligono(anello(presb.e), zP, zPr - zP, INTONACO, LISCIO);
    poligono(anello(dietro.e), zP, zD - zP, MATTONE, conci);
    poligono(anello(camp.e), zP, zCa - zP, MATTONE, conci);

    // ---------- il tetto della navata: padiglione, colmo sull'asse (foto aerea: da u = 11 a u = 37,4; altezza: stima)
    const zR = zE + 5.2, EV = LR + 0.45;
    const r1 = Q(11, 0, zR), r2 = Q(37.4, 0, zR);
    falda([Q(6, EV, zE), Q(48, EV, zE), r2, r1], COPPI);
    falda([Q(6, -EV, zE), r1, r2, Q(48, -EV, zE)], COPPI);
    falda([Q(6, EV, zE), r1, Q(6, -EV, zE)], COPPI);
    falda([Q(48, EV, zE), Q(48, -EV, zE), r2], COPPI);
    // gronda della navata
    for (const [a, b] of [[P(47.7, LR), P(6, LR)], [P(6, -LR), P(47.7, -LR)]]) {
      const l = lato(a, b);
      fascia(l, zE - 0.9, { h: 0.45, sp: 0.18, col: MATTONE_SC });
      fascia(l, zE - 0.45, { h: 0.45, sp: 0.55, col: MATTONE_CH });
    }

    // ---------- i tetti bassi delle cappelle, che scendono dalla navata verso fuori
    const ZA = zC + 3.1;
    falda([Q(6, LR, ZA), Q(45.87, LR, ZA), Q(45.87, 17.12, zC), Q(6, 16.72, zC)], COPPI);
    falda([Q(6, -LR, ZA), Q(6, -20.85, zC), Q(45.5, -20.4, zC), Q(45.5, -LR, ZA)], COPPI);
    falda([Q(6, LR, ZA), Q(6, 16.72, zC), Q(6, LR, zC)], MATTONE, LISCIO);
    falda([Q(6, -LR, ZA), Q(6, -LR, zC), Q(6, -20.85, zC)], MATTONE, LISCIO);
    falda([Q(0, 14.6, zC + 0.5), Q(6, 14.6, zC + 0.5), Q(6, 16.72, zC), Q(0, 16.64, zC)], COPPI);
    falda([Q(0, -14.6, zC + 0.8), Q(0, -20.9, zC), Q(6, -20.85, zC), Q(6, -14.6, zC + 0.8)], COPPI);
    cornice(anello(capNO.e), zC - 0.55, 0.3, 0.12, MATTONE_SC);
    cornice(anello(capNO.e), zC - 0.25, 0.2, 0.32, MATTONE_CH);
    cornice(anello(capSE.e), zC - 0.55, 0.3, 0.12, MATTONE_SC);
    cornice(anello(capSE.e), zC - 0.25, 0.2, 0.32, MATTONE_CH);

    // ---------- i contrafforti: torri di mattone con la cornice pesante e il cappello basso (foto Geobia 3036 e 3039, lastra FrDr, foto aerea)
    const pila = (punti, cx, cy, lu, lv, pannelli) => {
      poligono(punti, zC - 0.2, zT - zC + 0.2, MATTONE, conci);
      cornice(punti, zT - 1.5, 0.5, 0.1, MATTONE_SC);
      cornice(punti, zT - 1.0, 0.4, 0.38, MATTONE_CH);
      cornice(punti, zT - 0.6, 0.6, 0.75, MATTONE_SC);
      padiglione(cx, cy, zT, { lu: lu + 1.2, lv: lv + 1.2, h: 1, col: COPPI, ang: angU });
      for (const l of pannelli) {
        sagoma(l.l, l.s, zC + 2.2, rettangolo(l.w, zT - zC - 5), { col: MATTONE_CH, d: 0.05 });
        sagoma(l.l, l.s, zC + 2.5, rettangolo(l.w - 0.6, zT - zC - 5.6), { col: MATTONE_SC, d: 0.09, fin: conci });
      }
    };
    for (const k of [1, -1]) {
      const fuori = k > 0 ? (u) => [P(u + 2, k * LN), P(u - 2, k * LN)] : (u) => [P(u - 2, k * LN), P(u + 2, k * LN)];
      for (const [u1, u2] of [[14.6, 19.5], [28.3, 33.5], [41.9, 45.7]]) {
        const um = (u1 + u2) / 2;
        const [a, b] = fuori(um);
        const [cx, cy] = P(um, k * (LN + 8.6) / 2);
        pila(rett(u1, u2, k * 8.6, k * LN), cx, cy, u2 - u1, LN - 8.6, [{ l: lato(a, b), s: 2, w: u2 - u1 - 1.5 }]);
      }
    }
    // il contrafforte quadrato in fondo a nord-ovest, gemello del campanile (carta: fa parte del pezzo della navata)
    {
      const [cx, cy] = P(49.2, 13.7);
      const a = P(52.6, 17.1), b = P(45.87, 17.1);
      pila(rett(45.87, 52.6, 10.3, 17.1), cx, cy, 6.7, 6.8, [{ l: lato(a, b), s: 3.37, w: 4.6 }]);
      poligono(rett(45.87, 52.6, 10.3, 17.1), zP, zC - zP, MATTONE, conci);
      const l = lato(a, b);
      fascia(l, zP, { h: z0 + 1 - zP, sp: 0.22, col: PIETRA_OM });
      fascia(l, z0 + 8, { h: 0.45, sp: 0.25, col: MATTONE_CH });
      fascia(l, zC - 0.6, { h: 0.5, sp: 0.3, col: MATTONE_CH });
      sagoma(l, 3.37, z0 + 1.6, rettangolo(4.2, 5.8), { col: MATTONE_SC, d: 0.05, fin: conci });
      sagoma(l, 3.37, z0 + 9.2, rettangolo(4.2, 7.6), { col: MATTONE_SC, d: 0.05, fin: conci });
    }
    // le due torri d'angolo verso la fronte e il muro alto di mattone tra loro
    for (const k of [1, -1]) {
      const [cx, cy] = P(5.9, k * 10.65);
      pila(rett(3.6, 8.2, k * 8.4, k * 12.9), cx, cy, 4.6, 4.5, []);
    }
    poligono(rett(5.3, 7.2, -8.6, 8.6), zC - 0.1, zT - zC + 0.1, MATTONE, conci);
    const alto = lato(P(5.3, 8.4), P(5.3, -8.4));
    fascia(alto, zT - 1.5, { h: 0.5, sp: 0.1, col: MATTONE_SC });
    fascia(alto, zT - 1.0, { h: 0.4, sp: 0.38, col: MATTONE_CH });
    fascia(alto, zT - 0.6, { h: 0.6, sp: 0.75, col: MATTONE_SC });
    fascia(alto, zT - 3.6, { h: 1.9, sp: 0.1, col: MATTONE_CH });           // il fregio
    for (let k = 0; k < 7; k++) sagoma(alto, ((k + 0.5) * alto.len) / 7, zT - 3.3, rettangolo(1.5, 1.3), { col: MATTONE_SC, d: 0.14 });
    // il finestrone a mezzaluna sopra il frontone
    sagoma(alto, alto.len / 2, zC + 6.2, archetto(7.4, 3.75, 10), { col: PIETRA_OM, d: 0.06 });
    sagoma(alto, alto.len / 2, zC + 6.4, archetto(6.5, 3.2, 10), { col: BUIO, d: 0.1 });

    // i finestroni a conchiglia tra i contrafforti (Wikipedia: sette, qui si vedono i sei dei fianchi): stima di forma e quota
    for (const [a, b, su] of [[P(47.7, LR), P(6, LR), (u) => 47.7 - u], [P(6, -LR), P(47.7, -LR), (u) => u - 6]]) {
      const l = lato(a, b);
      for (const u of [10.1, 24, 37.7]) {
        const s = su(u);
        sagoma(l, s, z0 + 24.6, archetto(6.2, 3.6, 10), { col: PIETRA_OM, d: 0.05 });
        sagoma(l, s, z0 + 24.8, archetto(5.4, 3.1, 10), { col: '#3a4552', d: 0.09 });
        for (const q of [-1.4, 0, 1.4]) sagoma(l, s + q, z0 + 24.8, rettangolo(0.12, q === 0 ? 3.05 : 2.6), { col: PIETRA_OM, d: 0.12 });
      }
    }

    // ---------- la fronte in pietra. fronte.p(s, d): s da nord-ovest, d in fuori. Sostegni: pilastri e colonne a passo circa 3,9 m (foto Parsifall)
    const fronte = lato(P(0, LN), P(0, -LN));
    const S = (v) => LN - v;
    const zPed = z0 + 3.4, zCap = z0 + 15;
    const posto = (v, d) => fronte.p(S(v), d);
    // pavimento del pronao e gradini davanti
    poligono(rett(0, 5.3, -VANO, VANO), zP, z0 + 0.9 - zP, PIETRA_OM, LISCIO);
    for (let k = 0; k < 3; k++) {
      const [x, y] = P(-0.45 - 0.45 * k, 0);
      blocco(x, y, zP, { lu: 17 + 0.6 * k, h: z0 + 0.65 - 0.3 * k - zP, lv: 0.95, ang: angF, col: PIETRA_OM });
    }
    // basamento dei lati (alto come i piedistalli), con la cimasa
    for (const [a, b] of [[0, 5.5], [LN * 2 - 5.5, LN * 2]]) {
      fascia(fronte, zP, { h: zPed - zP, sp: 0.2, col: PIETRA_OM, da: a, a: b });
      fascia(fronte, zPed - 0.3, { h: 0.3, sp: 0.36, col: PIETRA, da: a, a: b });
    }
    // le quattro colonne con il piedistallo
    for (const v of [6.03, 2.33, -2.33, -6.03]) {
      const [x, y] = posto(v, -1.05);
      blocco(x, y, zP, { lu: 2.1, h: zPed - zP, lv: 2.25, ang: angF, col: PIETRA_OM });
      blocco(x, y, zPed - 0.3, { lu: 2.4, h: 0.3, lv: 2.55, ang: angF, col: PIETRA });
      colonna(x, y, zPed, { r: 0.68, h: zCap - zPed - 0.9, col: PIETRA, lati: 8 });
      blocco(x, y, zCap - 0.9, { lu: 1.95, h: 0.9, lv: 1.95, ang: angF, col: PIETRA_SC });     // capitello corinzio
    }
    // i due pilastri scanalati alle estremità del pronao, e le paraste d'angolo
    const scanalature = (l, s, largo, z, h) => { for (const q of [-0.3, 0, 0.3]) sagoma(l, s + q * largo, z, rettangolo(0.13, h), { col: PIETRA_SC, d: 0.04 }); };
    for (const v of [9.8, -9.8]) {
      const [x, y] = posto(v, -0.75);
      blocco(x, y, zP, { lu: 2.3, h: zPed - zP, lv: 1.9, ang: angF, col: PIETRA_OM });
      blocco(x, y, zPed - 0.3, { lu: 2.6, h: 0.3, lv: 2.2, ang: angF, col: PIETRA });
      blocco(x, y, zPed, { lu: 1.8, h: zCap - zPed - 0.9, lv: 1.8, ang: angF, col: PIETRA });
      scanalature(lato(fronte.p(S(v) - 0.9, 0.15), fronte.p(S(v) + 0.9, 0.15)), 0.9, 1.8, zPed + 0.3, zCap - zPed - 1.3);
      blocco(x, y, zCap - 0.9, { lu: 2.3, h: 0.9, lv: 2.3, ang: angF, col: PIETRA_SC });
    }
    for (const v of [13.7, -13.7]) {
      const [x, y] = posto(v, 0.12);
      blocco(x, y, zPed, { lu: 1.6, h: zCap - zPed - 0.9, lv: 0.3, ang: angF, col: PIETRA });
      scanalature(lato(fronte.p(S(v) - 0.8, 0.28), fronte.p(S(v) + 0.8, 0.28)), 0.8, 1.6, zPed + 0.3, zCap - zPed - 1.3);
      const [xc, yc] = posto(v, 0.2);
      blocco(xc, yc, zCap - 0.9, { lu: 2.05, h: 0.9, lv: 0.5, ang: angF, col: PIETRA_SC });
    }
    // le edicole nei due lati: finestra scura tra due colonnine, timpano curvo (foto Syrio 02, Franco56)
    for (const v of [11.75, -11.75]) {
      const s = S(v);
      const [xd, yd] = posto(v, 0.3);
      blocco(xd, yd, zPed + 0.1, { lu: 3.3, h: 0.5, lv: 0.7, ang: angF, col: PIETRA_OM });
      sagoma(fronte, s, zPed + 0.6, rettangolo(2.65, 4.8), { col: BUIO, d: 0.04 });
      for (const q of [-1.1, 1.1]) {
        const [x, y] = fronte.p(s + q, 0.32);
        colonna(x, y, zPed + 0.6, { r: 0.2, h: 4.8, col: PIETRA, lati: 6 });
      }
      blocco(xd, yd, zPed + 5.4, { lu: 3.3, h: 0.42, lv: 0.75, ang: angF, col: PIETRA_OM });
      sagoma(fronte, s, zPed + 5.82, segmento(3.6, 1.15), { col: PIETRA, sp: 0.72, d: -0.05 });
      sagoma(fronte, s, zPed + 8.2, rettangolo(2.6, 2.6), { col: PIETRA_OM, d: 0.03 });
    }
    // la trabeazione tutta di fila, sopra il pronao: architrave e fregio, poi la cornice a dentelli
    const testa = rett(0, 5.3, LN, -LN);
    poligono(testa, zCap, z0 + 17.1 - zCap, PIETRA, LISCIO);
    cornice(testa, z0 + 16.2, 0.2, 0.08, PIETRA_OM);
    cornice(testa, z0 + 17.1, 0.45, 0.38, PIETRA_OM);
    cornice(testa, z0 + 17.55, zC - z0 - 17.55, 0.85, PIETRA);
    fascia(fronte, z0 + 17.1, { h: 0.45, sp: 0.5, col: PIETRA_SC, da: -0.3, a: fronte.len + 0.3, fin: { conci: 0.42 } });
    // la terrazza sopra il pronao
    poligono(testa, zC - 0.05, 0.1, TERRAZZA, LISCIO);

    // ---------- il frontone: tetto di piombo, cornice obliqua, timpano con la lapide, le ghirlande e lo stemma
    {
      const [cx, cy] = P(2.8, 0);
      capanna(cx, cy, zC, { lu: 5.2, lv: 21.4, h: 4.3, col: TERRAZZA, colTimpano: PIETRA, ang: angU });
      const m = fronte.len / 2;
      sagoma(fronte, m, zC - 0.02, [[-11.4, 0], [11.4, 0], [0, 4.7]], { col: PIETRA, sp: 0.8, d: -0.1 });
      sagoma(fronte, m, zC + 0.55, [[-8.9, 0], [8.9, 0], [0, 3.15]], { col: TIMPANO, d: 0.72 });
      sagoma(fronte, m, zC + 0.65, rettangolo(5.2, 1.55), { col: PIETRA, d: 0.76, sp: 0.04 });
      for (const k of [-1, 1]) {
        sagoma(fronte, m + k * 4.3, zC + 1.35, [[-1.75, 0.35], [-0.5, -0.1], [0.5, -0.1], [1.75, 0.35], [0.5, 0.15], [-0.5, 0.15]], { col: PIETRA_SC, d: 0.78 });
      }
      disco(fronte, m, zC + 3.05, { r: 0.42, col: PIETRA_SC, d: 0.82, tratti: 8 });
      // la croce in cima
      const [xx, yy] = fronte.p(m, -0.25);
      blocco(xx, yy, zC + 4.55, { lu: 0.75, h: 0.55, lv: 0.75, ang: angF, col: PIETRA });
      blocco(xx, yy, zC + 5.1, { lu: 0.13, h: 2.1, lv: 0.13, ang: angF, col: METALLO });
      blocco(xx, yy, zC + 6.45, { lu: 1.1, h: 0.13, lv: 0.13, ang: angF, col: METALLO });
    }

    // ---------- le balaustre sui due lati, coi piedistalli e le guglie (foto)
    const guglia = tornio([[0.34, 0], [0.22, 0.5], [0.42, 0.95], [0.2, 1.35], [0.3, 1.75], [0.1, 2.25], [0.001, 2.65]], 6);
    const piedistallo = (x, y) => {
      blocco(x, y, zC, { lu: 1, h: 1.55, lv: 1, ang: angF, col: PIETRA });
      blocco(x, y, zC + 1.55, { lu: 1.2, h: 0.18, lv: 1.2, ang: angF, col: PIETRA_OM });
      metti(guglia.clone(), PIETRA_OM, x, y, zC + 1.73, 0, LISCIO);
    };
    const balaustra = (a, b, n) => {
      const l = lato(a, b);
      fascia(l, zC, { h: 0.2, sp: 0.3, col: PIETRA_OM });
      fascia(l, zC + 1.0, { h: 0.14, sp: 0.34, col: PIETRA });
      for (let k = 1; k < n; k++) {
        const [x, y] = l.p((k / n) * l.len, 0.15);
        blocco(x, y, zC + 0.2, { lu: 0.2, h: 0.8, lv: 0.2, ang: l.ang, col: PIETRA });
      }
    };
    for (const k of [1, -1]) {
      const a = P(0.25, k * 14.05), b = P(0.25, k * 11.1), c = P(5, k * 14.05);
      piedistallo(a[0], a[1]); piedistallo(b[0], b[1]); piedistallo(c[0], c[1]);
      balaustra(k > 0 ? a : b, k > 0 ? b : a, 6);
      balaustra(k > 0 ? c : a, k > 0 ? a : c, 8);
    }

    // ---------- il fondo del pronao: tre finestre alte, la porta, due tondi, gli archi ai lati, le lesene (foto Parsifall, rene boulay)
    const fondo = lato(P(5.3, VANO), P(5.3, -VANO));
    const Sf = (v) => VANO - v;
    for (const v of [7.15, -7.15]) {
      sagoma(fondo, Sf(v), z0 + 0.9, archetto(3.5, 10.8, 8), { col: PIETRA_SC, d: 0.04 });
      sagoma(fondo, Sf(v), z0 + 0.9, archetto(2.9, 10.3, 8), { col: '#6e6a62', d: 0.07 });
      sagoma(fondo, Sf(v), z0 + 0.9, rettangolo(1.9, 3.6), { col: BUIO, d: 0.1 });
    }
    for (const v of [4.65, 1.95, -1.95, -4.65]) {
      lesene(fondo, z0 + 0.9, { da: Sf(v), a: Sf(v), n: 1, larga: 0.85, alta: zCap - z0 - 0.9, sp: 0.2, col: PIETRA_OM, capitello: PIETRA_SC });
    }
    for (const v of [3.3, 0, -3.3]) finestra(fondo, Sf(v), z0 + 9, { larga: 1.9, alta: 4.3, telaio: PIETRA, margine: 0.2 });
    sagoma(fondo, Sf(0), z0 + 0.9, rettangolo(3.5, 5.9), { col: PIETRA, d: 0.05 });
    sagoma(fondo, Sf(0), z0 + 0.9, rettangolo(2.5, 4.9), { col: LEGNO, d: 0.1 });
    for (const v of [3.3, -3.3]) {
      disco(fondo, Sf(v), z0 + 5.1, { r: 1.05, col: PIETRA, d: 0.05, tratti: 10 });
      disco(fondo, Sf(v), z0 + 5.1, { r: 0.8, col: PIETRA_SC, d: 0.08, tratti: 8 });
    }
    // i cancelli di ferro verde tra i piedistalli
    const cancello = (v1, v2, d) => {
      const l = lato(posto(v1, d), posto(v2, d));
      fascia(l, z0 + 0.9, { h: 0.2, sp: 0.09, col: ANTA });
      fascia(l, z0 + 5.25, { h: 0.18, sp: 0.09, col: ANTA });
      for (let k = 1; k < 6; k++) sagoma(l, (k / 6) * l.len, z0 + 1.1, rettangolo(0.14, 4.15), { col: ANTA, d: 0.04 });
      disco(l, l.len / 2, z0 + 5.75, { r: 0.28, col: ANTA, d: 0.04, tratti: 6 });
    };
    for (const [v1, v2] of [[8.65, 7.08], [4.98, 3.38], [1.28, -1.28], [-3.38, -4.98], [-7.08, -8.65]]) cancello(v1, v2, -1.0);

    // ---------- i fianchi lunghi: mattone a vista, una campata per cappella e una per contrafforte (foto Geobia 3036 e Franco56)
    const fiancata = (l, su) => {
      fascia(l, zP, { h: z0 + 1 - zP, sp: 0.22, col: PIETRA_OM });
      fascia(l, z0 + 1, { h: 0.15, sp: 0.3, col: PIETRA });
      fascia(l, z0 + 8, { h: 0.45, sp: 0.25, col: MATTONE_CH });
      for (const [u1, u2] of [[14.6, 19.5], [28.3, 33.5], [41.9, 45.5]]) {
        const a = su(u1), b = su(u2), m = (a + b) / 2, w = Math.abs(b - a);
        sagoma(l, m, zP, rettangolo(w, zC - 0.55 - zP), { col: MATTONE, sp: 0.2, d: 0, fin: conci });
        sagoma(l, m, z0 + 1.6, rettangolo(w - 1.5, 5.8), { col: MATTONE_SC, d: 0.23, fin: conci });
        sagoma(l, m, z0 + 9.2, rettangolo(w - 1.5, 7.6), { col: MATTONE_SC, d: 0.23, fin: conci });
      }
      for (const [u1, u2] of [[5.5, 14.2], [19.8, 28], [33.8, 41.7]]) {
        const a = su(u1), b = su(u2), m = (a + b) / 2;
        sagoma(l, m, z0 + 1.15, archetto(5.5, 6.5, 8), { col: MATTONE_SC, d: 0.05, fin: conci });
        sagoma(l, m, z0 + 1.15, rettangolo(1.9, 4.2), { col: BUIO, d: 0.09 });
        finestra(l, m, z0 + 10, { larga: 3, alta: 4.3, arco: true, telaio: MATTONE_CH, margine: 0.28, davanzale: MATTONE_CH });
      }
      // la prima campata, con l'arco cieco di fianco alla facciata
      const m0 = su(2.7);
      sagoma(l, m0, z0 + 1.15, archetto(3, 6.2, 8), { col: MATTONE_SC, d: 0.05, fin: conci });
      sagoma(l, m0, z0 + 9.2, rettangolo(3, 7), { col: MATTONE_SC, d: 0.05, fin: conci });
    };
    const fNO = lato([544.8, 1195.1], [523.4, 1154.5]);
    fiancata(fNO, (u) => fNO.len * (45.87 - u) / 45.87);
    const fSE = lato([556.4, 1136.6], [577, 1175.6]);
    fiancata(fSE, (u) => (u / 44) * fSE.len);
    // la coda della cappella di sud-est, accanto al campanile
    {
      const l = lato([576.4, 1176.1], [580.4, 1183.5]);
      fascia(l, zP, { h: z0 + 1 - zP, sp: 0.22, col: PIETRA_OM });
      fascia(l, z0 + 8, { h: 0.45, sp: 0.25, col: MATTONE_CH });
      sagoma(l, l.len / 2, z0 + 1.6, rettangolo(5.4, 5.8), { col: MATTONE_SC, d: 0.05, fin: conci });
      sagoma(l, l.len / 2, z0 + 9.2, rettangolo(5.4, 7.6), { col: MATTONE_SC, d: 0.05, fin: conci });
      finestra(l, l.len / 2, z0 + 10.6, { larga: 1.6, alta: 3.4, telaio: MATTONE_CH, margine: 0.14 });
    }
    // i due pezzetti di mattone accanto alla pietra sulla fronte
    {
      const l = lato(FD, [556.4, 1136.6]);
      fascia(l, zP, { h: z0 + 1 - zP, sp: 0.2, col: PIETRA_OM });
      sagoma(l, l.len / 2, z0 + 0.3, rettangolo(1.9, 3.6), { col: LEGNO, d: 0.05 });
      sagoma(l, l.len / 2, z0 + 5.2, rettangolo(3, 11.2), { col: MATTONE_SC, d: 0.05, fin: conci });
    }

    // ---------- il presbiterio: cornice, tetto a padiglione, cupoletta col tamburo e la lanterna (foto Geobia 3039; foto aerea per la posizione)
    cornice(anello(presb.e), zPr - 0.9, 0.4, 0.15, MATTONE_SC);
    cornice(anello(presb.e), zPr - 0.5, 0.5, 0.5, PIETRA_OM);
    {
      const [cx, cy] = P(56.3, -1.25);
      padiglione(cx, cy, zPr, { lu: 18.2, lv: 18.9, h: 3.6, col: COPPI, ang: angU });
      const [dx, dy] = P(55.5, 0);
      const zB = zPr + 2.2;
      cupola(dx, dy, zB, { r: 3.3, tamburo: 4.4, h: 3.1, lanterna: 2.7, rl: 0.8, colTamburo: TAMBURO, colCupola: PIOMBO, colLanterna: TAMBURO, lati: 16, punta: 0.8 });
      for (let k = 0; k < 8; k++) {
        const an = (k / 8) * 2 * Math.PI, r = 3.32;
        const l = lato([dx + Math.cos(an) * r, dy + Math.sin(an) * r], [dx + Math.cos(an) * r + Math.sin(an), dy + Math.sin(an) * r - Math.cos(an)]);
        sagoma(l, 0, zB + 1.1, archetto(1, 2.5, 6), { col: BUIO, d: 0.06 });
      }
    }
    // il muro del presbiterio sopra il corpo dietro: lesene
    {
      const l1 = lato([562.1, 1207.3], [554.1, 1192.2]);
      const l2 = lato([576.8, 1199.4], [562.1, 1207.3]);
      for (const l of [l1, l2]) for (let k = 0; k < 3; k++) finestra(l, ((k + 0.5) * l.len) / 3, zD + 2, { larga: 1.6, alta: 2.8, telaio: PIETRA_OM, margine: 0.2 });
    }

    // ---------- il corpo dietro: mattone, cornice, tetto dalle falde della carta
    cornice(anello(dietro.e), zD - 0.9, 0.45, 0.14, MATTONE_SC);
    cornice(anello(dietro.e), zD - 0.45, 0.45, 0.5, MATTONE_CH);
    falde(dietro.e, COPPI);
    const rO = lato([559.2, 1222], [548, 1201]), rN = lato([588.1, 1205.9], [559.2, 1222]), rE = lato([577.3, 1185.1], [588.1, 1205.9]);
    for (const [l, n] of [[rO, 5], [rN, 7], [rE, 5]]) {
      fascia(l, zP, { h: z0 + 1 - zP, sp: 0.2, col: PIETRA_OM });
      fascia(l, z0 + 8.2, { h: 0.45, sp: 0.25, col: MATTONE_CH });
      for (let k = 0; k < n; k++) {
        const s = ((k + 0.5) * l.len) / n;
        sagoma(l, s, z0 + 1.5, rettangolo(3.1, 5.8), { col: MATTONE_SC, d: 0.05, fin: conci });
        finestra(l, s, z0 + 2.2, { larga: 1.6, alta: 3.5, margine: 0 });
        sagoma(l, s, z0 + 9.6, rettangolo(3.1, 6.6), { col: MATTONE_SC, d: 0.05, fin: conci });
        if (k % 2 === 0) finestra(l, s, z0 + 10.6, { larga: 1.6, alta: 3.4, telaio: MATTONE_CH, margine: 0.14 });
        else disco(l, s, z0 + 12.6, { r: 0.8, col: BUIO, d: 0.1, tratti: 10 });
      }
    }

    // ---------- il campanile: mattone, cella con gli archi, cappello
    {
      const pts = anello(camp.e);
      cornice(pts, zCa - 7, 0.4, 0.2, MATTONE_CH);
      cornice(pts, zCa - 1.4, 0.45, 0.12, MATTONE_SC);
      cornice(pts, zCa - 0.95, 0.4, 0.38, MATTONE_CH);
      cornice(pts, zCa - 0.55, 0.55, 0.72, MATTONE_SC);
      const [cx, cy] = P(49.05, -13.5);
      padiglione(cx, cy, zCa, { lu: 8.1, lv: 7.6, h: 1, col: COPPI, ang: angU });
      for (const l of lati(pts)) sagoma(l, l.len / 2, zCa - 6.5, archetto(3.4, 4.6, 8), { col: BUIO, d: 0.06 });
    }
  },
};
