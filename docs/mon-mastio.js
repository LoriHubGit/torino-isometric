// Mastio della Cittadella (Torino), costruito a mano il 05/12/2026. Quadrato q_394910_4991205 (angolo sud-ovest UTM 394910, 4991205):
// il pezzo "MUSEO STORICO NAZIONALE DELL'ARTIGLIERIA | MASTIO DELLA CITTADELLA" sta DAVVERO in questo quadrato (verificato: dati del
// quadrato, centro circa (661, 485) m; il Museo Pietro Micca e' un altro pezzo, a (280, 615), non e' il Mastio). Misure: ricerca/misure/mastio.md.
// Cittadella di Emanuele Filiberto 1564-1577 (Paciotto); il Mastio e' l'edificio d'ingresso a due piani, sede dal 1893 del Museo
// dell'Artiglieria (it.wikipedia e fonti turistiche, 05/12/2026). Nessuna foto guardata (tempo contato): colori e dettagli sono stime.
//
// VERIFICATO (carta tecnica del Comune, letta 05/12/2026):
//  - pianta: quadrato di 37,5 x 36,9 m, ruotato di 13,9 gradi (u = lungo il lato sud, verso est-nord-est; v = verso nord);
//    piccole rientranze a meta' dei lati est (0,6 m indietro, larga 8,3 m) e ovest (0,6 m in fuori, larga 7,5 m);
//  - gronda a 16,4 m sopra il suolo del pezzo; falde del tetto dalla carta (basse, salgono verso il centro);
//  - un buco rotondo (15 lati, raggio circa 7,5 m, centro (18,4; 18,8) in u,v) e un secondo pezzo, senza nome, che lo riempie e arriva a 18,5 m.
// DEDOTTO: il buco rotondo con il suo pezzo e' il tamburo centrale che sale sopra il tetto (la carta da' 2,2 o 5 m sopra la gronda: scelgo 5,0 m, come le quote del bordo del buco nella carta); le due
//  rientranze sono i portali (it.wikipedia: edificio d'ingresso, "passaggi dei cavalli" in fonti turistiche); il Mastio ha un portale su est e uno su ovest.
// STIMA: scarpata alta 3,4 m e larga 1,1 m, mattone rosso scuro, due file di finestre (ad arco al primo piano), cornicione, frontoncino sul portale,
//  cappello del tamburo (piramide di 1,4 m). Bastioni bassi e giardino: NON ci sono nella carta intorno al Mastio (solo un corpo basso di 5 m a nord, pezzo
//  1240, che resta della carta); non li ho inventati.
import { suolo, gronda } from './mon-comuni.js';

const MATTONE = '#bd8260', SCARPA = '#a06a50', COTTO = '#b8694c', PIETRA = '#d9cfb8', BUIO = '#3a3439', CAPPELLO = '#a05a44', GRADINO = '#cfc7b4';
const MAT = { conci: 0.75, terra: 0 };

export default {
  nome: 'Mastio della Cittadella',
  quadrato: 'q_394910_4991205',
  costruisci(t) {
    const { THREE, lato, poligono, cornice, sagoma, archetto, rettangolo, disco, finestre, blocco, metti, triangoli, trave, LISCIO } = t;

    // ---------- i due pezzi della carta: il Mastio (col nome) e il pezzo senza nome che riempie il buco rotondo
    let iM = -1, iC = -1;
    t.edifici.forEach((e, i) => {
      if (/MASTIO DELLA CITTADELLA/i.test(e.n || '') && e.r.length >= 2) iM = i;
    });
    if (iM < 0) return false;
    const eM = t.edifici[iM];
    t.edifici.forEach((e, i) => {
      if (i === iM || e.n || Math.abs(e.g - 260.33) > 0.05) return;
      const a = t.anello(e);
      let x = 0, y = 0;
      for (const [px, py] of a) { x += px; y += py; }
      if (Math.hypot(x / a.length - 660.9, y / a.length - 485) < 3) iC = i;
    });
    t.nascosti.add(iM);
    if (iC >= 0) t.nascosti.add(iC);

    const zb = suolo(t, eM), zg = gronda(t, eM);
    if (zg - zb < 12 || zg - zb > 22) return false;
    const outer = t.anello(eM);
    const buco = []; for (let i = 0; i < eM.r[1].length; i += 2) buco.push([eM.r[1][i], eM.r[1][i + 1]]);

    // ---------- sistema ruotato (angoli del pezzo): origine = angolo sud-ovest
    const O = [647.2, 462.4], U = [0.9707, 0.2400], V = [-0.2400, 0.9707];
    const ANG = Math.atan2(U[1], U[0]), ANGV = ANG + Math.PI / 2;
    const Pt = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
    const rett = (u0, u1, v0, v1) => [Pt(u0, v0), Pt(u1, v0), Pt(u1, v1), Pt(u0, v1)];
    const L = 37.6, W = 36.9;
    const faccia = { S: lato(Pt(0, 0), Pt(L, 0)), E: lato(Pt(L, 0), Pt(L, W)), N: lato(Pt(L, W), Pt(0, W)), O: lato(Pt(0, W), Pt(0, 0)) };

    // ---------- corpo: muro di mattoni dalla pianta vera (con le due rientranze e il buco rotondo)
    // 08/12/2026: tetto rifatto dalla foto aerea del Comune (2018) e da una foto di Commons: terrazza in cotto, merli larghi con
    // feritoie strette, due garitte sugli angoli est (posizione dedotta: una si vede bene a sud-est). Prima era a falde grigie.
    const zTer = zg - 1.3;
    poligono(outer, zb - 1.5, zTer - zb + 1.5, MATTONE, MAT, [buco]);
    poligono(rett(1.9, L - 1.9, 1.9, W - 1.9), zTer, 0.12, COTTO, LISCIO, [buco]);
    for (const [len, P] of [[L, (s) => [s, 1.0]], [L, (s) => [s, W - 1.0]], [W, (s) => [1.0, s]], [W, (s) => [L - 1.0, s]]]) {
      const nM = 7, passo = len / nM;
      for (let k = 0; k < nM; k++) {
        const [x, y] = Pt(...P((k + 0.5) * passo));
        blocco(x, y, zTer, { lu: passo - 0.9, h: 1.5, lv: 1.8, ang: P(0)[0] === 0 ? ANG : ANGV, col: MATTONE });
      }
    }
    for (const [u, w] of [[L, 0], [L, W]]) {                       // garitte: mensola, fusto a 6 lati, tettuccio
      const [x, y] = Pt(u, w);
      metti(t.tornio([[0.3, 0], [1.5, 1.5], [1.2, 1.6], [1.2, 5.0], [1.7, 5.1], [0.05, 6.1]], 6), MATTONE, x, y, zg - 2.6, ANG);
    }

    // ---------- scarpata: tronco di piramide a facce piane, interrotto davanti ai due portali
    const D = 1.1, H = 3.4, z0 = zb - 0.2, z1 = zb + H;
    const R0 = rett(-D, L + D, -D, W + D), R1 = rett(0, L, 0, W);
    const [cx, cy] = Pt(L / 2, W / 2);
    const Rif = [0, (z0 + z1) / 2, 0];
    const loc = (p, z) => [p[0] - cx, z, cy - p[1]];
    const verts = [];
    const tri = (a, b, c) => {
      const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
      const m = [(a[0] + b[0] + c[0]) / 3 - Rif[0], (a[1] + b[1] + c[1]) / 3 - Rif[1], (a[2] + b[2] + c[2]) / 3 - Rif[2]];
      // verso fuori: la normale deve guardare lontano dal centro del solido (componente orizzontale)
      if (n[0] * m[0] + n[2] * m[2] < 0) verts.push(...a, ...c, ...b); else verts.push(...a, ...b, ...c);
    };
    const lerp = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
    const buchi = { 1: [[14.4, 22.7]], 3: [[W - 22.1, W - 14.6]] };         // portali: s lungo il lato (E: s = v; O: s = W - v)
    const lunghezza = [L, W, L, W];
    for (let i = 0; i < 4; i++) {
      const a0 = R0[i], b0 = R0[(i + 1) % 4], a1 = R1[i], b1 = R1[(i + 1) % 4], len = lunghezza[i];
      const gaps = buchi[i] || [];
      const tratti = []; let s = 0;
      for (const [g0, g1] of gaps) { tratti.push([s, g0]); s = g1; }
      tratti.push([s, len]);
      const alto = (q) => loc(lerp(a1, b1, q / len), z1), basso = (q) => loc(lerp(a0, b0, q / len), z0), muro = (q) => loc(lerp(a1, b1, q / len), z0);
      for (const [s0, s1] of tratti) {
        tri(basso(s0), basso(s1), alto(s1)); tri(basso(s0), alto(s1), alto(s0));
      }
      for (const [g0, g1] of gaps) for (const q of [g0, g1]) tri(alto(q), basso(q), muro(q));   // guance ai lati del portale
    }
    metti(triangoli(verts), SCARPA, cx, cy, 0, 0);
    // cordone di pietra in cima alla scarpata (a pezzi, fuori dai portali)
    for (let i = 0; i < 4; i++) {
      const E0 = rett(-0.15, L + 0.15, -0.15, W + 0.15), len = lunghezza[i], a = E0[i], b = E0[(i + 1) % 4];
      const gaps = buchi[i] || [], tratti = []; let s = 0;
      for (const [g0, g1] of gaps) { tratti.push([s, g0]); s = g1; }
      tratti.push([s, len]);
      for (const [s0, s1] of tratti) trave(lerp(a, b, s0 / len), lerp(a, b, s1 / len), z1 - 0.25, { h: 0.45, sp: 0.35, col: SCARPA });
    }

    // ---------- marcapiano e cornicione (tutto intorno, in alto)
    cornice(rett(0, L, 0, W), zTer - 0.5, 0.4, 0.25, SCARPA);   // 08/12: niente cornicioni chiari nella foto

    // ---------- finestre: primo piano ad arco, secondo piano rettangolari
    const f1 = zb + 5.0, f2 = zb + 10.7;
    for (const l of [faccia.S, faccia.N]) {
      finestre(l, f1, { da: 3, a: L - 3, n: 3, larga: 1.2, alta: 1.8, arco: true, telaio: null, margine: 0.2 });
      finestre(l, f2, { da: 3, a: L - 3, n: 4, larga: 1.0, alta: 1.4, telaio: null, margine: 0.2 });
    }
    for (const [l, g] of [[faccia.E, [[1.8, 13.2], [24.0, 35.4]]], [faccia.O, [[1.8, 14.0], [23.0, 35.2]]]]) {
      for (const [da, a] of g) {
        finestre(l, f1, { da, a, n: 1, larga: 1.2, alta: 1.8, arco: true, telaio: null, margine: 0.2 });
        finestre(l, f2, { da, a, n: 2, larga: 1.0, alta: 1.4, telaio: null, margine: 0.2 });
      }
    }
    // sopra i portali, nel muro rientrato/sporgente: due finestre piu' grandi
    // ---------- portali (est: rientrato 0,6 m, ovest: sporgente 0,6 m), arco in pietra, vano scuro, frontoncino, stemma, gradino
    const portale = (u, vc, ang, verso) => {
      const lp = verso > 0 ? lato(Pt(u, vc - 4.2), Pt(u, vc + 4.2)) : lato(Pt(u, vc + 4.2), Pt(u, vc - 4.2));
      sagoma(lp, 4.2, zb, archetto(5.0, 7.4), { col: PIETRA, d: 0.06 });
      sagoma(lp, 4.2, zb, archetto(3.8, 6.4), { col: BUIO, d: 0.14 });
      sagoma(lp, 4.2, zb + 7.7, [[-3.4, 0], [3.4, 0], [0, 1.7]], { col: PIETRA, d: 0.1 });
      disco(lp, 4.2, zb + 9.6, { r: 0.9, col: PIETRA, sp: 0.05, d: 0.08 });
      disco(lp, 4.2, zb + 9.6, { r: 0.55, col: BUIO, d: 0.14 });
      const [gx, gy] = Pt(u + verso * 0.8, vc);
      blocco(gx, gy, zb - 0.2, { lu: 6.4, h: 0.3, lv: 1.4, ang: ANGV, col: GRADINO });
      void ang;
    };
    portale(37.0, 18.55, ANG, 1);        // est: lato rivolto verso la citta'
    portale(-0.5, 18.35, ANG, -1);       // ovest

    // ---------- tamburo centrale che sale sopra il tetto (15 facce piane), con cornice e cappello a piramide
    const zt = zg + 5.0;
    poligono(buco, zTer - 1, zt - zTer + 1, MATTONE, MAT);
    cornice(buco, zt - 0.4, 0.4, 0.3, SCARPA);
    let bx = 0, by = 0;
    for (const [x, y] of buco) { bx += x; by += y; }
    bx /= buco.length; by /= buco.length;
    const cap = [], ap = [0, 2.2 + zt, 0];
    const pb = buco.map(([x, y]) => [x - bx, zt, by - y]);
    for (let i = 0; i < pb.length; i++) {
      const a = pb[i], b = pb[(i + 1) % pb.length];
      const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [ap[0] - a[0], ap[1] - a[1], ap[2] - a[2]];
      const ny = ab[2] * ac[0] - ab[0] * ac[2];
      if (ny > 0) cap.push(...a, ...b, ...ap); else cap.push(...a, ...ap, ...b);
    }
    metti(triangoli(cap), CAPPELLO, bx, by, 0, 0);
    void LISCIO; void THREE; void rettangolo;
  },
};
