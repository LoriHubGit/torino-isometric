// Chiesa del Sacro Cuore di Gesù, Via Nizza 56 angolo Via Brignone (25/11/2026): monumento fatto a mano fuori dal centro,
// nel quadrato Crocetta-San Secondo (angolo sud-ovest UTM 394910, 4989205). Coordinate: metri dall'angolo sud-ovest del quadrato.
// Edoardo Arborio Mella, 1873-1876 (it.wikipedia "San Salvario", 25/11/2026), neogotica in mattoni a vista con fasce di pietra chiara.
// Colori e forme di facciata e campanile corretti il 06/12/2026 sulla foto a colori del 2023 (Mastrocom, CC BY-SA 4.0): mattone rosso-arancio,
// fasce crema, pinnacoli sottili con punta argentata, cuspide del campanile in cotto (non grigia), lunette a mosaico oro e azzurro.
// Misure ed etichette: ricerca/misure/sacrocuoregesu.md.
//
// COME È FATTO
// La pianta è dritta in un sistema ruotato di -16,2 gradi: u va verso la facciata (est-nord-est, su Via Nizza), v a sinistra (nord-nord-ovest).
// Origine (626; 101,7). Tutti i pezzi della chiesa nella carta sono rettangoli di questo sistema (scarto sotto 0,5 m):
//   navata centrale     u 0 .. 22,9      v 0 .. 11        (gronda 20,2 m)       pezzo "SACRO CUORE DI GESU'" (838)
//   navate laterali     u 0 .. 22,9      v -4,6 .. 0 e 11 .. 15,9 (gronda 11,1 m)   pezzi 374 e 1097
//   transetto           u -11,9 .. 0     v -5,8 .. 11 (braccio nord u -6 .. 0, v fino a 17,2)  (nel pezzo 838)
//   abside a 5 lati     u -20,1 .. -11,9 v 0 .. 11
//   campanile           u -11,9 .. -6    v 11 .. 17       (36,5 m)              pezzo 61
//   sacrestie e corpi bassi: 971 (5,6 m), 868 (8,9 m), 986 (12,8 m), 692 (6,8 m)
// Facciata (verso Via Nizza): a capanna, rosone, portale a sesto acuto, due nicchie, due portali laterali, pilastri a fasce
// con pinnacoli (foto Gabinio 1925). Campanile: canna di mattoni, bifore, cuspide con quattro pinnacoli.
// Tutti i pezzi si nascondono e si ricostruiscono; i tetti sono a capanna (la carta li dà a padiglione anche in facciata: la foto no).
import { suolo, gronda } from './mon-comuni.js';

const MATT = '#b45a3c', MATT_S = '#8f4631', PIETRA = '#e3cfa4', PIETRA_S = '#d3b98b', ZOCCOLO = '#9d988e', ARDESIA = '#a5624a',
  GUGLIA = '#c5cbd0', CUSPIDE = '#a9533a', BUIO = '#3a3439', LEGNO = '#4c3a30', STATUA = '#c9a56b', ORO = '#d9ad3e', AZZURRO = '#4a78b5',
  FERRO = '#3e3c41';

export default {
  nome: 'Sacro Cuore di Gesù',
  quadrato: 'q_394910_4989205',
  costruisci(t) {
    const { pezzoVicino, nascosti, lato, poligono, cornice, fascia, sagoma, rettangolo, disco, finestre, blocco, capanna,
      padiglione, prisma, falde, triangoli, metti, LISCIO } = t;

    // ---------- i pezzi della carta, per posizione (centri della carta del 25/11/2026), con controllo del tipo
    const centri = {
      nave: [628.8, 107.7, 'chiesa'], nord: [644.0, 109.8, 'chiesa'], sud: [639.9, 95.9, 'chiesa'], basso: [631.3, 94.2, 'chiesa'],
      sagre: [618.6, 94.3, 'chiesa'], sacr: [612.2, 102.7, 'chiesa'], picc: [610.9, 98.0, 'chiesa'], campanile: [621.3, 117.7, 'campanile'],
    };
    const Z = {};
    for (const [nome, [x, y, tipo]] of Object.entries(centri)) {
      const p = pezzoVicino(x, y);
      if (!p || p.d > 3 || p.e.d !== tipo) return false;
      Z[nome] = p;
    }
    if (!/SACRO CUORE/i.test(Z.nave.e.n || '')) return false;
    for (const p of Object.values(Z)) nascosti.add(p.i);

    // ---------- quote (metri della scena)
    const z0 = suolo(t, Z.nave.e);
    const zE = gronda(t, Z.nave.e);                 // gronda della navata: carta
    const zA = gronda(t, Z.nord.e);                 // gronda delle navate laterali: carta
    const zT = gronda(t, Z.campanile.e);            // cornicione del campanile: carta (la cuspide sta sopra)
    if (zE - z0 < 15 || zE - z0 > 24 || zT - zE < 10 || zT - zE > 22) return false;
    const hA = zA - z0;

    // ---------- sistema ruotato
    const O = [626, 101.7], ANG = (-16.2 * Math.PI) / 180, ANGV = ANG + Math.PI / 2;
    const U = [Math.cos(ANG), Math.sin(ANG)], V = [-U[1], U[0]];
    const P = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
    const rett = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
    // facce: S (guarda -v), N (+v), E (+u, verso Via Nizza), W (-u). s si conta dal primo punto.
    const F = {
      S: (u0, u1, v) => lato(P(u0, v), P(u1, v)),   // s = u - u0
      N: (u0, u1, v) => lato(P(u1, v), P(u0, v)),   // s = u1 - u
      E: (v0, v1, u) => lato(P(u, v0), P(u, v1)),   // s = v - v0
      W: (v0, v1, u) => lato(P(u, v1), P(u, v0)),   // s = v1 - v
    };
    const MAT = { conci: 0.7, terra: 0 };

    // ---------- forme gotiche
    // arco a sesto acuto: largo w, alto h in tutto, parte da quota hs (due archi di cerchio che si incontrano in punta)
    const ogiva = (w, h, hs) => {
      const a = w / 2, rise = h - hs, R = (a * a + rise * rise) / (2 * a), c = -a + R, ft = Math.atan2(rise, -c);
      const sx = [[-a, 0], [-a, hs]];
      for (let k = 1; k <= 6; k++) { const f = Math.PI + (ft - Math.PI) * (k / 6); sx.push([c + R * Math.cos(f), hs + R * Math.sin(f)]); }
      const dx = sx.slice(2, -1).map(([x, y]) => [-x, y]).reverse();
      return [...sx, ...dx, [a, hs], [a, 0]];
    };
    // finestra a lancetta: cornice di pietra chiara + vetro scuro
    const lancetta = (l, s, z, w, h, telaio = PIETRA, vetro = null) => {
      const hs = Math.max(h - w * 1.05, h * 0.5);
      sagoma(l, s, z - 0.2, ogiva(w + 0.5, h + 0.35, hs + 0.2), { col: telaio, d: 0.07 });
      sagoma(l, s, z, ogiva(w, h, hs), { col: vetro || '#333b48', d: 0.13 });
    };
    const rosone = (l, s, z, r) => {
      disco(l, s, z, { r: r + 0.3, col: PIETRA, sp: 0.08, d: 0.05, tratti: 20 });
      disco(l, s, z, { r, col: '#3a4552', d: 0.14, tratti: 20 });
      for (let k = 0; k < 8; k++) {
        const q = (k / 8) * Math.PI, c0 = Math.cos(q), s0 = Math.sin(q), b = 0.07;
        sagoma(l, s, z, [[-r * c0 - b * s0, -r * s0 + b * c0], [-r * c0 + b * s0, -r * s0 - b * c0], [r * c0 + b * s0, r * s0 - b * c0], [r * c0 - b * s0, r * s0 + b * c0]], { col: PIETRA, d: 0.18 });
      }
      disco(l, s, z, { r: r * 0.2, col: PIETRA, d: 0.2, tratti: 8 });
    };
    // pinnacolo: basamento quadrato e punta a piramide
    const pinnacolo = (u, v, z, lato0, hBase, hPunta) => {
      const [x, y] = P(u, v);
      blocco(x, y, z, { lu: lato0, h: hBase, lv: lato0, ang: ANG, col: MATT });
      blocco(x, y, z + hBase, { lu: lato0 + 0.2, h: 0.2, lv: lato0 + 0.2, ang: ANG, col: PIETRA });
      padiglione(x, y, z + hBase + 0.2, { lu: lato0, lv: lato0, h: hPunta, col: GUGLIA, ang: ANG });
    };
    const croce = (x, y, z, h) => {
      blocco(x, y, z, { lu: 0.14, h, lv: 0.14, ang: ANG, col: FERRO });
      blocco(x, y, z + h * 0.62, { lu: 0.14, h: 0.14, lv: 0.7, ang: ANG, col: FERRO });
    };

    // =====================================================================================================
    // MURI (la pianta vera della carta) E TETTI
    // =====================================================================================================
    prisma(Z.nave.e, z0 - 1.5, zE - z0 + 1.5, MATT, MAT);          // navata, transetto, braccio nord, abside
    for (const k of ['nord', 'sud']) prisma(Z[k].e, z0 - 1.5, hA + 1.5, MATT, MAT);
    prisma(Z.basso.e, z0 - 1.5, gronda(t, Z.basso.e) - z0 + 1.5, MATT, MAT);
    prisma(Z.sagre.e, z0 - 1.5, gronda(t, Z.sagre.e) - z0 + 1.5, MATT, MAT);
    prisma(Z.sacr.e, z0 - 1.5, gronda(t, Z.sacr.e) - z0 + 1.5, MATT, MAT);
    prisma(Z.picc.e, z0 - 1.5, gronda(t, Z.picc.e) - z0 + 1.5, MATT, MAT);
    for (const k of ['nord', 'sud', 'basso', 'sagre']) falde(Z[k].e, ARDESIA);   // tetti bassi: le falde della carta

    // 07/12/2026, foto aerea del Comune 2023: tetti di coppi rossi (ARDESIA e' rimasto solo il nome) e, sopra le navate laterali, quattro
    // muretti per lato che salgono verso la navata (gli archi rampanti della parrocchia, qui pieni). Posizione dalla foto, altezza stimata.
    for (const u of [3, 8.3, 13.6, 19]) {
      for (const [v0, v1] of [[0, -4.4], [11, 15.7]]) {
        const [ox, oy] = P(u, v0), L = v1 - v0, q = (du, f, h) => [U[0] * du + V[0] * L * f, h, -(U[1] * du + V[1] * L * f)];
        const s = 0.35, A = [q(-s, 0, 0), q(-s, 1, 0), q(-s, 1, 1.2), q(-s, 0, 5.5)], B = [q(s, 0, 0), q(s, 1, 0), q(s, 1, 1.2), q(s, 0, 5.5)];
        const quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d];
        metti(triangoli([...quad(...A), ...quad(...B), ...quad(A[1], B[1], B[2], A[2])]), MATT, ox, oy, z0 + hA, 0, LISCIO);
        metti(triangoli(quad(A[3], A[2], B[2], B[3])), PIETRA, ox, oy, z0 + hA, 0, LISCIO);
      }
    }

    // tetto della navata e del coro: capanna lungo u, da u -16,6 a 22,3
    {
      const [cx, cy] = P(2.85, 5.5);
      capanna(cx, cy, zE, { lu: 38.9, lv: 11.5, h: 2.5, col: ARDESIA, colTimpano: MATT, ang: ANG });
    }
    // tetto del transetto: capanna lungo v, da v -5,8 a 17,25
    {
      const [cx, cy] = P(-5.95, 5.7);
      capanna(cx, cy, zE, { lu: 23.1, lv: 12.3, h: 2.8, col: ARDESIA, colTimpano: MATT, ang: ANGV });
    }
    // tetto dell'abside a cinque lati: tre falde che salgono verso la punta (-16,6; 5,5)
    {
      const [ox, oy] = P(-16.6, 5.5);
      const pt = (u, v, h) => { const [x, y] = P(u, v); return [x - ox, h, -(y - oy)]; };
      const A = pt(-16.6, 5.5, 2.5), B = [pt(-16.6, 0, 0), pt(-20.1, 3.4, 0), pt(-20.1, 7.9, 0), pt(-16.7, 11, 0)];
      const v = [];
      const cen = [pt(-17.5, 5.5, 1)];
      const metiTri = (a, b, c) => {
        // la faccia deve guardare in fuori (lontano dal centro del tetto)
        const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const m = [(a[0] + b[0] + c[0]) / 3 - cen[0][0], (a[1] + b[1] + c[1]) / 3 - cen[0][1], (a[2] + b[2] + c[2]) / 3 - cen[0][2]];
        if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0) v.push(...a, ...b, ...c); else v.push(...a, ...c, ...b);
      };
      for (let k = 0; k < 3; k++) metiTri(B[k], B[k + 1], A);
      metti(triangoli(v), ARDESIA, ox, oy, zE, 0);
    }

    // =====================================================================================================
    // FACCIATA (Via Nizza): piano u = 22,0 ; s = v + 4,6
    // =====================================================================================================
    {
      const l = F.E(-4.6, 15.9, 22.0);
      const sv = (v) => v + 4.6;
      const vm = 5.6, sm = sv(vm);
      // zoccolo di pietra e fascia sopra le navate laterali
      fascia(l, z0 - 0.5, { h: 1.4, sp: 0.2, col: ZOCCOLO });
      fascia(l, z0 + hA - 0.9, { h: 0.5, sp: 0.22, col: PIETRA, da: 0, a: sv(0) });
      fascia(l, z0 + hA - 0.9, { h: 0.5, sp: 0.22, col: PIETRA, da: sv(11), a: 20.5 });
      // arco grande a sesto acuto e rosone nel frontone
      const zr = z0 + 12.8;
      // l'arco è una fascia a scacchi crema e mattone (foto 2023): due anelli, crema fuori e mattone scuro dentro
      sagoma(l, sm, z0 + 11.0, ogiva(9.4, 7.9, 5.6), { col: PIETRA, sp: 0.1, d: 0.05 });
      sagoma(l, sm, z0 + 11.0, ogiva(9.0, 7.6, 5.5), { col: MATT_S, sp: 0.1, d: 0.08 });
      sagoma(l, sm, z0 + 11.0, ogiva(8.5, 7.3, 5.4), { col: MATT, sp: 0.1, d: 0.1, fin: MAT });
      rosone(l, sm, zr, 2.15);
      // oculo nel frontone
      disco(l, sm, zE + 0.9, { r: 0.6, col: PIETRA, sp: 0.06, d: 0.05, tratti: 12 });
      disco(l, sm, zE + 0.9, { r: 0.42, col: '#3a4552', d: 0.1, tratti: 12 });
      // sotto il rosone: due nicchie con le statue ai lati del portale
      for (const k of [-1, 1]) {
        const s = sm + k * 2.9;
        sagoma(l, s, z0 + 6.2, ogiva(1.1, 2.7, 1.6), { col: PIETRA, d: 0.07 });
        sagoma(l, s, z0 + 6.45, ogiva(0.75, 2.3, 1.4), { col: BUIO, d: 0.12 });
        sagoma(l, s, z0 + 6.5, [[-0.2, 0], [0.2, 0], [0.22, 1.1], [0.12, 1.5], [0.12, 1.8], [-0.12, 1.8], [-0.12, 1.5], [-0.22, 1.1]], { col: STATUA, d: 0.17 });
      }
      // portale centrale: cornice, lunetta, porta di legno, piccolo frontone sopra
      sagoma(l, sm, z0 + 8.3, [[-2.1, 0], [2.1, 0], [0, 2.0]], { col: PIETRA, d: 0.04 });
      sagoma(l, sm, z0 + 0.0, ogiva(4.0, 7.8, 4.4), { col: PIETRA, sp: 0.06, d: 0.06 });
      sagoma(l, sm, z0 + 0.0, ogiva(3.3, 7.2, 4.2), { col: ORO, d: 0.12 });                       // lunetta: mosaico del Sacro Cuore
      sagoma(l, sm, z0 + 4.7, [[-0.45, 0], [0.45, 0], [0.4, 1.7], [0.0, 2.1], [-0.4, 1.7]], { col: AZZURRO, d: 0.16 });
      sagoma(l, sm, z0 + 0.0, ogiva(2.5, 4.4, 2.6), { col: LEGNO, d: 0.18 });
      // portali delle navate laterali
      for (const v of [-2.5, 13.9]) {
        const s = sv(v);
        sagoma(l, s, z0, ogiva(2.7, 5.2, 3.0), { col: PIETRA, sp: 0.06, d: 0.06 });
        sagoma(l, s, z0, ogiva(2.0, 4.6, 2.8), { col: ORO, d: 0.12 });                           // lunetta a mosaico (portali aperti nel 1907-11)
        sagoma(l, s, z0, ogiva(1.8, 3.1, 1.9), { col: LEGNO, d: 0.16 });
        lancetta(l, s, z0 + 6.6, 0.8, 2.6);
      }
      // croce sul vertice del frontone
      const [cx, cy] = P(22.3, vm);
      croce(cx, cy, zE + 2.5, 1.9);
      // pilastri a fasce chiare e scure, con pinnacolo in cima
      for (const [u, v, lu, lv] of [[22.45, 0.45, 1.0, 1.0], [22.6, 10.6, 1.3, 0.9]]) {
        const [x, y] = P(u, v);
        for (let k = 0; k < 9; k++) blocco(x, y, z0 + 1.2 + k * 2.0, { lu: lu + 0.1, h: 0.95, lv: lv + 0.1, ang: ANG, col: PIETRA });
        pinnacolo(u - 0.05, v, zE - 0.3, 0.85, 3.2, 1.7);
      }
      // sui pilastri delle navate laterali, una cuspide bassa
      pinnacolo(22.5, -4.2, z0 + hA, 0.6, 1.6, 1.2);
      pinnacolo(22.5, 15.5, z0 + hA, 0.6, 1.6, 1.2);
    }

    // =====================================================================================================
    // FIANCHI DELLA NAVATA E DELLE NAVATE LATERALI
    // =====================================================================================================
    const finestreNavata = (l, n) => {
      const passo = l.len / n;
      for (let k = 0; k < n; k++) lancetta(l, (k + 0.5) * passo, z0 + 13.0, 1.2, 5.2);
    };
    // cornicione ad archetti sotto la gronda (fascia + dentelli)
    const gronde = (l, z, da = 0, a = l.len) => {
      fascia(l, z - 0.9, { h: 0.5, sp: 0.3, col: PIETRA, da, a });
      for (let s = da + 0.4; s < a - 0.2; s += 0.9) fascia(l, z - 0.4, { h: 0.4, sp: 0.2, col: PIETRA_S, da: s, a: s + 0.45 });
    };
    // navata: muro alto sopra le navate laterali (dal lato nord e dal lato sud)
    for (const l of [F.N(0, 22.0, 11), F.S(0, 22.0, 0)]) {
      finestreNavata(l, 5);
      gronde(l, zE);
      fascia(l, z0 + hA + 0.1, { h: 0.4, sp: 0.2, col: PIETRA });
    }
    // navate laterali: nord (muro un po' storto nella carta: lato vero dal punto est al punto ovest) e sud
    const murN = lato(P(22.0, 15.9), P(-0.3, 15.2)), murS = F.S(0.1, 21.9, -4.6);
    for (const l of [murN, murS]) {
      const n = 5, passo = l.len / n;
      fascia(l, z0 - 0.5, { h: 1.2, sp: 0.18, col: ZOCCOLO });
      fascia(l, z0 + hA - 0.9, { h: 0.5, sp: 0.25, col: PIETRA });
      for (let k = 0; k < n; k++) {
        disco(l, (k + 0.5) * passo, z0 + 7.3, { r: 0.95, col: PIETRA, sp: 0.07, d: 0.05, tratti: 14 });
        disco(l, (k + 0.5) * passo, z0 + 7.3, { r: 0.7, col: '#333b48', d: 0.12, tratti: 14 });
        // lesena a fasce tra una campata e l'altra
        const s = k * passo;
        const [x, y] = l.p(s, 0.2);
        blocco(x, y, z0 - 0.5, { lu: 0.6, h: hA + 0.4, lv: 0.4, ang: l.ang, col: MATT });
        for (let q = 0; q < 4; q++) blocco(x, y, z0 + 1.3 + q * 2.4, { lu: 0.7, h: 0.8, lv: 0.46, ang: l.ang, col: PIETRA });
      }
      const [x, y] = l.p(l.len - 0.1, 0.2);
      blocco(x, y, z0 - 0.5, { lu: 0.6, h: hA + 0.4, lv: 0.4, ang: l.ang, col: MATT });
    }
    // braccio basso a sud (971, 5,6 m): finestrelle
    {
      const l = F.S(0.1, 21.9, -6.8);
      finestre(l, z0 + 1.8, { n: 5, larga: 0.9, alta: 1.8, telaio: PIETRA, margine: 0.18 });
      fascia(l, gronda(t, Z.basso.e) - 0.6, { h: 0.45, sp: 0.2, col: PIETRA });
    }
    // pinnacolo sull'angolo ovest della navata laterale nord (si vede dalla foto)
    pinnacolo(0.2, 15.2, z0 + hA, 0.6, 1.8, 1.3);

    // =====================================================================================================
    // TRANSETTO, ABSIDE
    // =====================================================================================================
    // fine del braccio sud (guarda a sud) e del braccio nord (guarda a nord): lancette e oculo nel frontone
    for (const [l, ss] of [[F.S(-11.9, 0, -5.8), [3.0, 8.9]], [F.N(-6.0, 0, 17.2), [1.5, 4.5]]]) {
      for (const s of ss) lancetta(l, s, z0 + 10.5, 1.15, 6.0);
      gronde(l, zE);
      disco(l, l.len / 2, zE + 0.6, { r: 0.55, col: PIETRA, sp: 0.06, d: 0.05, tratti: 12 });
      disco(l, l.len / 2, zE + 0.6, { r: 0.38, col: '#333b48', d: 0.1, tratti: 12 });
    }
    // lato est del braccio nord e del braccio sud, sopra le navate laterali (u = 0)
    for (const [l, s] of [[F.E(11, 17.2, 0), 3.8], [F.E(-5.8, 0, 0), 2.6]]) {
      lancetta(l, s, z0 + 13.2, 1.1, 5.0);
      gronde(l, zE);
    }
    // abside: una lancetta per lato e cornicione
    {
      const lati5 = [lato(P(-16.6, 0), P(-20.1, 3.4)), lato(P(-20.1, 3.4), P(-20.1, 7.9)), lato(P(-20.1, 7.9), P(-16.7, 11))];
      // la carta gira in senso antiorario: il "fuori" di questi lati (a destra di chi va) guarda verso l'esterno solo se il verso è orario
      for (const l0 of lati5) {
        const l = lato(l0.b, l0.a);
        lancetta(l, l.len / 2, z0 + 10.0, 1.1, 6.4);
        gronde(l, zE);
      }
      const l = F.S(-16.6, -11.9, 0), l2 = F.N(-16.7, -11.9, 11);
      for (const m of [l, l2]) { lancetta(m, m.len / 2, z0 + 10.0, 1.1, 6.4); gronde(m, zE); }
    }
    // corpi bassi a sud e a ovest: finestre
    {
      const lS = F.S(-11.8, -1.4, -13.1);
      finestre(lS, z0 + 2.4, { n: 2, larga: 1.0, alta: 2.2, telaio: PIETRA, margine: 0.2 });
      finestre(lS, z0 + 5.4, { n: 2, larga: 1.0, alta: 2.2, telaio: PIETRA, margine: 0.2 });
      const lW = F.W(-9.9, 0, -15.2);
      finestre(lW, z0 + 3.2, { n: 3, larga: 0.9, alta: 2.0, telaio: PIETRA, margine: 0.18 });
      finestre(lW, z0 + 8.0, { n: 2, larga: 0.9, alta: 2.4, telaio: PIETRA, margine: 0.18 });
    }

    // =====================================================================================================
    // CAMPANILE (u -11,9..-6 ; v 11..17,05)
    // =====================================================================================================
    {
      const u0 = -11.9, u1 = -6.0, v0 = 11.0, v1 = 17.05;
      const base = rett(u0, u1, v0, v1);
      poligono(base, z0 - 1.5, zT - z0 + 1.5, MATT, MAT);
      for (const z of [8, 15.5, 23]) cornice(base, z0 + z, 0.45, 0.14, PIETRA);        // marcapiani
      cornice(base, zT - 1.4, 0.4, 0.14, PIETRA);
      cornice(base, zT - 0.9, 0.9, 0.28, PIETRA);                                      // cornicione
      const nN = F.N(u0, u1, v1), nE = F.E(v0, v1, u1), nW = F.W(v0, v1, u0), nS = F.S(u0, u1, v0);
      const alto = zT - z0;
      for (const l of [nN, nE, nW, nS]) {
        const m = l.len / 2;
        // fasce chiare agli spigoli
        for (let q = 0; q < 10; q++) {
          for (const s of [0.28, l.len - 0.28]) {
            const [x, y] = l.p(s, 0.08);
            blocco(x, y, z0 + 1.0 + q * 3.0, { lu: 0.58, h: 1.1, lv: 0.18, ang: l.ang, col: PIETRA });
          }
        }
        // feritoie nella canna
        lancetta(l, m, z0 + 10.0, 0.5, 2.2);
        lancetta(l, m, z0 + 17.0, 0.6, 2.4);
        // finestra più larga a metà
        if (l === nN) { lancetta(l, m, z0 + 4.2, 1.1, 3.3); }
        // bifora della cella campanaria: due archi, colonnina, cornice ad arco
        const zb = z0 + alto - 7.0;
        sagoma(l, m, zb - 0.3, ogiva(3.5, 5.3, 3.6), { col: PIETRA, d: 0.07 });
        for (const k of [-1, 1]) sagoma(l, m + k * 0.7, zb, ogiva(1.0, 4.4, 3.2), { col: BUIO, d: 0.14 });
        sagoma(l, m, zb, rettangolo(0.2, 3.2), { col: PIETRA, d: 0.18 });
      }
      // cuspide: quattro pinnacoli agli angoli e piramide centrale
      const [cx, cy] = P((u0 + u1) / 2, (v0 + v1) / 2);
      for (const su of [-1, 1]) for (const sv of [-1, 1]) {
        const [x, y] = P((u0 + u1) / 2 + su * 2.35, (v0 + v1) / 2 + sv * 2.45);
        blocco(x, y, zT, { lu: 0.8, h: 2.2, lv: 0.8, ang: ANG, col: MATT });
        padiglione(x, y, zT + 2.2, { lu: 0.9, lv: 0.9, h: 1.7, col: GUGLIA, ang: ANG });
      }
      padiglione(cx, cy, zT, { lu: 4.2, lv: 4.2, h: 7.2, col: CUSPIDE, ang: ANG });
      croce(cx, cy, zT + 7.2, 1.5);
    }
  },
};
