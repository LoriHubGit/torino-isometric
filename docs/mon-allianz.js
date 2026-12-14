// Allianz Stadium (Juventus Stadium, Continassa/Vallette, Torino), 05/12/2026 notte.
// Quadrato q_392910_4995205 (controllato: il pezzo "ALLIANZ STADIUM" sta tutto qui, x 109-301, y 704-921).
// Coordinate: metri dall'angolo sud-ovest del quadrato. Misure: ricerca/misure/allianz.md.
//
// COME È FATTO
// La carta tecnica dà UN pezzo con due anelli (verificato, carta): anello esterno di 24 punti (rettangolo con angoli smussati,
// circa 160 x 217 m, ruotato di circa 16 gradi rispetto al nord), anello interno di 12 punti (circa 75 x 112 m, stessa rotazione);
// suolo 246,76 m, gronda 42,7 m sopra il suolo (carta). Dedotto: l'anello interno e' il vuoto del campo (campo 105 x 68 m,
// it.wikipedia 05/12/2026) e la corona tra i due anelli e' la superficie delle tribune (42-45 m: concorda con l'ultima fila a 49 m
// dal campo, it.wikipedia).
// it.wikipedia 05/12/2026: pianta rettangolare; due anelli di gradinate (pendenza 27-30 gradi il primo, 30-37 il secondo); prima fila
// a 7,5 m dal campo; copertura completa sospesa sugli spalti, in PVC, in parte trasparente e in parte bianca, sorretta da stralli
// ancorati a DUE piloni alti 86 m; facciata di 7.000 pannelli in alluminio in sfumature di grigio e bianco; fascia tricolore con
// stelle gialle attorno alla struttura; 16 accessi con passerelle.
// STIME (nessuna foto guardata, tempo contato): posizione dei piloni (meta' dei due lati lunghi, a 6 m dal muro: l'incarico
// dice "sui lati lunghi"), loro colore (bianco) e sezione, numero e punto di attacco degli stralli, quote dei gradoni, pendenza
// e quote della copertura, colori dei seggiolini (bianco e nero), quota e colori della fascia tricolore, posizione dei lucernari.
// 09/12/2026: tetto a costole grigio chiaro, piloni ad A, facciata piu' scura, tricolore in alto (foto vera Commons, guardata 08/12).
// NON costruiti: le 16 passerelle di accesso, le stelle gialle, le scritte, le torri luce.
import { suolo, gronda } from './mon-comuni.js';

const MURO = '#8a9097', MURO_B = '#5f656d', MURO_S = '#b9bec3', ZOCCOLO = '#8d9298', BIANCO = '#eceeef', MEMBRANA = '#d6d9dc', COSTOLA = '#b8bdc2',
  TRASLUCIDO = '#cfe3ea', SEGG_N = '#3b3b40', SEGG_B = '#e0e0e0', CORRIDOIO = '#a9a9a6', PARAPETTO = '#cfcfcf', BORDO = '#5a5e66',
  ERBA_C = '#6f9a58', ERBA_A = '#5b9648', ERBA_B = '#68a553', LINEA = '#f1f2ee', PILONE = '#e6e9ec', PILONE_O = '#bfc4c9',
  STRALLO = '#d9dde0', VERDE = '#3f8f4a', ROSSO = '#c33a3a', BASE = '#9a9a96';

export default {
  nome: 'Allianz Stadium',
  quadrato: 'q_392910_4995205',
  // 05/12/2026: il rilievo del terreno dentro lo stadio e' sbagliato (le celle da 5 m salgono fino a 16,9 m sopra il campo, che sta
  // a suolo + 0,2 m). main.js (spianaTerreno) porta le celle col centro dentro il poligono a `quota` (m s.l.m., come d.terreno.z).
  // Poligono: anello ESTERNO della carta (24 punti, tutta l'impronta) rimpicciolito di 4 m (miter), metri dall'angolo sud-ovest del
  // quadrato: il solo vuoto del campo non bastava, il terreno alto spuntava dai primi gradoni. Sta tutto sotto muro e tribune.
  // Quota: e.b della carta (246,76 m) = suolo() - 0,5: il terreno sta mezzo metro sotto la base dei prati (zb - 1,0), mai sopra.
  spiana: [{ quota: 246.76, poligono: [[145.8, 734.7], [152.8, 723.7], [162.5, 715.2], [174.3, 709.8], [187.0, 707.7], [200.3, 709.6],
    [270.6, 730.2], [281.9, 737.5], [290.4, 747.2], [295.6, 759.3], [297.4, 772.8], [295.4, 784.4], [264.9, 890.5], [259.2, 900.1],
    [246.9, 910.9], [235.4, 915.7], [219.1, 916.8], [210.6, 915.2], [140.1, 894.9], [129.0, 887.9], [120.5, 878.2], [114.6, 864.5],
    [113.3, 851.6], [115.2, 840.5]] }],
  costruisci(t) {
    const { pezzoVicino, nascosti, lati, poligono, allarga, trave, blocco, fascia, lesene, metti, triangoli, LISCIO } = t;

    // ---------- il pezzo della carta (controllo: nome, due anelli, quote sensate)
    const st = pezzoVicino(205, 812);
    if (!st || st.d > 30 || !/ALLIANZ/i.test(st.e.n || '') || !st.e.r || st.e.r.length < 2) return false;
    const e = st.e;
    const hG = gronda(t, e) - suolo(t, e);
    if (hG < 25 || hG > 60) return false;
    const aPunti = (a) => { const v = []; for (let i = 0; i < a.length; i += 2) v.push([a[i], a[i + 1]]); return v; };
    const EST = aPunti(e.r[0]), INT = aPunti(e.r[1]);
    nascosti.add(st.i);

    // ---------- centro, asse lungo (dal lato piu' lungo dell'anello interno) e anelli ricampionati a raggiera
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of EST) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const C = [(x0 + x1) / 2, (y0 + y1) / 2];
    let lungo = 0, th = 0;
    for (let i = 0; i < INT.length; i++) {
      const a = INT[i], b = INT[(i + 1) % INT.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L > lungo) { lungo = L; th = Math.atan2(b[1] - a[1], b[0] - a[0]); }
    }
    const A = [Math.cos(th), Math.sin(th)], Bn = [-Math.sin(th), Math.cos(th)];   // asse lungo e asse corto
    const N = 40;
    const dist = (poly, ang) => {
      const dx = Math.cos(ang), dy = Math.sin(ang);
      let best = Infinity;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-9) continue;
        const s = ((a[0] - C[0]) * ey - (a[1] - C[1]) * ex) / den, u = ((a[0] - C[0]) * dy - (a[1] - C[1]) * dx) / den;
        if (s > 0 && u >= 0 && u <= 1 && s < best) best = s;
      }
      return best;
    };
    const raggiera = (poly) => Array.from({ length: N }, (_, j) => { const a = (2 * Math.PI * j) / N, r = dist(poly, a); return [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)]; });
    const O = raggiera(EST), I = raggiera(INT);
    if (O.some(([x]) => !isFinite(x)) || I.some(([x]) => !isFinite(x))) return false;
    const lerp = (P, Q, k) => P.map((p, j) => [p[0] + (Q[j][0] - p[0]) * k, p[1] + (Q[j][1] - p[1]) * k]);   // k = 0 anello interno, 1 esterno

    // ---------- quote (metri della scena)
    const zb = suolo(t, e);          // suolo (verificato, carta)
    const zG = gronda(t, e);         // gronda (verificato, carta: 42,7 m sopra il suolo)
    const S = (p, z) => [p[0], z, -p[1]];

    // superficie inclinata tra due anelli (stesso numero di punti, antiorari): da z0 (anello es) a z1 (anello is); sezione j0..j1 se data
    function falda(es, z0, is, z1, col, j0 = 0, j1 = N - 1, dz = 0) {
      const v = [];
      for (let i = j0; i <= j1; i++) {
        const j = (i + 1) % N;
        const a0 = S(es[i], z0 + dz), a1 = S(es[j], z0 + dz), b0 = S(is[i], z1 + dz), b1 = S(is[j], z1 + dz);
        v.push(...a0, ...b1, ...a1, ...a0, ...b0, ...b1);
      }
      metti(triangoli(v), col, 0, 0, 0, 0, LISCIO);
    }

    // ---------- piano d'appoggio sotto le tribune (se no si vede il terreno dalla apertura)
    poligono(O, zb - 1.5, 1.6, BASE, LISCIO, [I]);

    // ---------- campo 105 x 68 m con l'asse lungo come l'apertura (campo: it.wikipedia; orientamento: dedotto dalla carta)
    const PL = 105, PW = 68;
    t.ricevi(false);   // 05/12/2026: il campo non riceve ombra (macchie scure a puntini su meta' del prato); fa ancora ombra
    poligono(I, zb - 1.0, 1.15, ERBA_C, LISCIO);                          // fascia attorno al campo, top a zb + 0,15
    const zE = zb + 0.15;
    const Pt = (u, v) => [C[0] + u * A[0] + v * Bn[0], C[1] + u * A[1] + v * Bn[1]];
    const nStr = 15, sl = PL / nStr;
    for (let k = 0; k < nStr; k++) {
      const ua = -PL / 2 + k * sl;
      poligono([Pt(ua, -PW / 2), Pt(ua + sl, -PW / 2), Pt(ua + sl, PW / 2), Pt(ua, PW / 2)], zE, 0.07, k % 2 ? ERBA_B : ERBA_A, LISCIO);
    }
    const zL = zE + 0.07;
    const riga = (a, b) => trave(a, b, zL, { h: 0.05, sp: 0.5, col: LINEA });
    const hu = PL / 2, hv = PW / 2;
    riga(Pt(-hu, -hv), Pt(hu, -hv)); riga(Pt(hu, -hv), Pt(hu, hv)); riga(Pt(hu, hv), Pt(-hu, hv)); riga(Pt(-hu, hv), Pt(-hu, -hv));
    riga(Pt(0, -hv), Pt(0, hv));
    for (let k = 0; k < 16; k++) {
      const a0 = (2 * Math.PI * k) / 16, a1 = (2 * Math.PI * (k + 1)) / 16;
      riga(Pt(9.15 * Math.cos(a0), 9.15 * Math.sin(a0)), Pt(9.15 * Math.cos(a1), 9.15 * Math.sin(a1)));
    }
    for (const dir of [1, -1]) {
      const uf = dir * hu, ug = dir * (hu - 16.5), uh = dir * (hu - 5.5);
      riga(Pt(ug, -20.16), Pt(ug, 20.16)); riga(Pt(uf, -20.16), Pt(ug, -20.16)); riga(Pt(uf, 20.16), Pt(ug, 20.16));
      riga(Pt(uh, -9.16), Pt(uh, 9.16)); riga(Pt(uf, -9.16), Pt(uh, -9.16)); riga(Pt(uf, 9.16), Pt(uh, 9.16));
    }

    t.ricevi(true);
    // ---------- tribune: muretto bordo campo, primo anello, corridoio, secondo anello (quote: stima)
    // k = 0 sul bordo del campo (anello interno), k = 1 sul muro esterno
    const tb = 0.97;                                                      // la cima del secondo anello sta quasi al muro
    const zRing = (tt) => {
      // profilo (t, quota sopra il suolo): primo anello 27-30 gradi, corridoio, secondo anello 30-37 gradi (it.wikipedia); numeri: stima
      const pts = [[0.02, 1.2], [0.41, 9.0], [0.47, 9.0], [0.97, 22.0]];
      for (let i = 0; i < pts.length - 1; i++) if (tt <= pts[i + 1][0]) {
        const [ta, za] = pts[i], [tc, zc] = pts[i + 1];
        return za + (zc - za) * (tt - ta) / (tc - ta);
      }
      return pts[pts.length - 1][1];
    };
    poligono(lerp(I, O, 0.02), zb, 1.2, '#2c3550', LISCIO, [I]);          // muretto con i cartelloni (colore: stima)
    const nB = 14;                                                        // gradoni a fasce di colore
    for (let ring = 0; ring < 2; ring++) {
      const ta = ring ? 0.47 : 0.02, tc = ring ? tb : 0.41;
      for (let k = 0; k < nB; k++) {
        const t0 = ta + (tc - ta) * (k / nB), t1 = ta + (tc - ta) * ((k + 1) / nB);
        falda(lerp(I, O, t1), zb + zRing(t1), lerp(I, O, t0), zb + zRing(t0), k % 2 ? SEGG_B : SEGG_N);
      }
    }
    falda(lerp(I, O, 0.47), zb + 9.0, lerp(I, O, 0.41), zb + 9.0, CORRIDOIO);
    // parapetto in cima e parapetto del corridoio
    poligono(lerp(I, O, tb), zb + 22.0, 0.9, PARAPETTO, LISCIO, [lerp(I, O, tb - 0.02)]);
    poligono(lerp(I, O, 0.47), zb + 9.0, 0.8, PARAPETTO, LISCIO, [lerp(I, O, 0.455)]);
    // pareti di fondo tra la cima e la gronda (si vedono dall'apertura del tetto)
    poligono(lerp(I, O, 0.99), zb + 22.0, zG - zb - 22.0 - 1.0, MURO_S, LISCIO, [lerp(I, O, 0.97)]);

    // ---------- facciata: pannelli grigi e bianchi, zoccolo, fasce, fascia tricolore (quota e colori: stima)
    const zMuro = zG - 1.2;
    const alt = zMuro - zb;
    poligono(O, zb - 1.5, alt + 1.5, MURO, LISCIO, [lerp(I, O, 0.97)]);
    poligono(allarga(O, 0.35), zb - 1.5, 4.5, ZOCCOLO, LISCIO, [O]);       // zoccolo scuro
    // fasce orizzontali di pannelli piu' scuri (sfumature di grigio) a tre altezze diverse
    for (const [fz, fh, col] of [[0.18, 2.4, MURO_B], [0.45, 2.2, MURO_S], [0.66, 2.4, MURO_B]]) poligono(allarga(O, 0.3), zb + alt * fz, fh, col, LISCIO, [O]);
    // fascia tricolore: verde, bianco, rosso (it.wikipedia: fascia tricolore con stelle gialle; stelle non fatte)
    [[VERDE, 0], [BIANCO, 1.1], [ROSSO, 2.2]].forEach(([col, dz]) => poligono(allarga(O, 0.45), zb + alt * 0.86 + dz, 1.1, col, LISCIO, [O]));
    // montanti verticali dei pannelli (ritmo di circa 6 m: stima)
    for (const l of lati(O)) {
      const n = Math.max(2, Math.round(l.len / 6));
      lesene(l, zb + 3, { da: 0.4, a: l.len - 0.4, n, larga: 0.5, alta: alt - 3.5, sp: 0.25, col: MURO_S });
    }

    // ---------- copertura: membrana PVC bianca in parte trasparente, sospesa sugli spalti. Ruota verso il campo (stima della pendenza):
    // bordo esterno alla gronda, bordo interno a 10 m piu' in basso, fermandosi a un decimo della corona dal campo
    // 10/12/2026: pendenza ridotta da 10 a 4 m. Con 10 m gli spicchi del lato ovest guardavano lontano dal sole e la tavolozza li
    // faceva tutti lilla insieme (spicchio lilla a sud-ovest, rimasto anche col tetto che non riceve ombra: quindi non era un'ombra)
    const tr = 0.10, zIn = zG - 4;
    const Ri = lerp(I, O, tr);
    // anello esterno ricalcolato punto per punto con lo stesso numero di punti: sposto ogni punto di 1,5 m lungo il raggio
    const Rx = O.map(([x, y]) => { const dx = x - C[0], dy = y - C[1], m = Math.hypot(dx, dy) || 1; return [x + dx / m * 1.5, y + dy / m * 1.5]; });
    // 09/12/2026: il tetto non riceve ombra (uno spicchio lilla fuori tono a sud-ovest, foto nm 08/12). Foto vera (Commons, 08/12):
    // copertura grigio chiaro a costole fitte; qui spicchi alterni e una costola rialzata ogni spicchio (stima del passo)
    t.ricevi(false);
    falda(Rx, zG, Ri, zIn, MEMBRANA);
    for (let j = 0; j < N; j += 2) falda(lerp(Ri, Rx, 0.97), zIn + (zG - zIn) * 0.97, lerp(Ri, Rx, 0.06), zIn + (zG - zIn) * 0.06, '#dfe2e5', j, j, 0.08);
    const sp = 0.035;   // costole: strisce sottili radiali (frazione di spicchio)
    const cost = (P) => P.map(([x, y], j) => { const q = P[(j + 1) % N]; return [x + (q[0] - x) * sp, y + (q[1] - y) * sp]; });
    for (let j = 0; j < N; j++) falda(cost(lerp(Ri, Rx, 0.98)), zIn + (zG - zIn) * 0.98, cost(lerp(Ri, Rx, 0.03)), zIn + (zG - zIn) * 0.03, COSTOLA, j, j, 0.35);
    // fascia trasparente verso il campo (it.wikipedia: copertura in parte trasparente; posizione: stima)
    falda(lerp(Ri, Rx, 0.18), zIn + (zG - zIn) * 0.18, Ri, zIn, TRASLUCIDO, 0, N - 1, 0.12);
    t.ricevi(true);
    // cordone del bordo esterno e interno
    poligono(Rx, zG - 1.2, 1.2, BIANCO, LISCIO, [O]);
    poligono(allarga(Ri, 0.5), zIn - 1.3, 1.3, BORDO, LISCIO, [Ri]);

    // ---------- i due piloni da 86 m (it.wikipedia: due piloni alti 86 m; posizione e sezione: stima) e gli stralli
    // asta inclinata a sezione quadrata da (p, z0) a (q, z1), larga w
    const asta = (p, z0, q, z1, w, col) => {
      const P0 = S(p, z0), P1 = S(q, z1), d = [P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]], m = Math.hypot(...d) || 1;
      const u = [d[0] / m, d[1] / m, d[2] / m];
      let a = [u[1] * 0 - u[2] * 1, u[2] * 0 - u[0] * 0, u[0] * 1 - u[1] * 0];   // u x (0,1,0)
      if (Math.hypot(...a) < 1e-3) a = [1, 0, 0];
      const ma = Math.hypot(...a); a = a.map((c) => c / ma * w / 2);
      const b = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]];
      const k = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [a[0] * i + b[0] * j, a[1] * i + b[1] * j, a[2] * i + b[2] * j]);
      const v = [];
      for (let i = 0; i < 4; i++) {
        const c = k[i], n = k[(i + 1) % 4];
        const A0 = [P0[0] + c[0], P0[1] + c[1], P0[2] + c[2]], B0 = [P0[0] + n[0], P0[1] + n[1], P0[2] + n[2]];
        const A1 = [P1[0] + c[0], P1[1] + c[1], P1[2] + c[2]], B1 = [P1[0] + n[0], P1[1] + n[1], P1[2] + n[2]];
        v.push(...A0, ...B0, ...B1, ...A0, ...B1, ...A1, ...A0, ...B1, ...B0, ...A0, ...A1, ...B1);   // due facce: si vede da ogni lato
      }
      metti(triangoli(v), col, 0, 0, 0, 0, LISCIO);
    };
    const wLato = dist(O, Math.atan2(Bn[1], Bn[0]));                      // mezza larghezza dello stadio lungo l'asse corto
    const piloni = [];
    for (const sg of [1, -1]) {
      const px = C[0] + Bn[0] * sg * (wLato + 6), py = C[1] + Bn[1] * sg * (wLato + 6);
      piloni.push([px, py, sg]);
      const ang = th;
      const H = 86;
      // gambe: piedi a 14 m dal centro lungo l'asse lungo, cima unica a 86 m (foto vera 08/12: una "A" stretta; apertura: stima)
      for (const g of [1, -1]) asta([px + A[0] * g * 14, py + A[1] * g * 14], zb - 1.0, [px, py], zb + H, 2.6, PILONE);
      for (const g of [1, -1]) asta([px + A[0] * g * 10.5, py + A[1] * g * 10.5], zb + 20, [px + A[0] * g * 7, py + A[1] * g * 7], zb + 40, 2.7, ROSSO);
      blocco(px, py, zb + H - 2, { lu: 2.4, h: 4.0, lv: 2.4, ang, col: PILONE_O });
    }
    // stralli: nastri sottili dalla testa del pilone fino alla membrana (due nastri incrociati, per vedersi da ogni lato)
    const strallo = (p, zp, q, zq) => {
      const dx = q[0] - p[0], dy = q[1] - p[1], m = Math.hypot(dx, dy) || 1, nx = -dy / m * 0.18, ny = dx / m * 0.18;
      const P0 = S(p, zp), Q0 = S(q, zq);
      const v = [], mk = (ox, oy, oz) => {
        const a = [P0[0] + ox, P0[1] + oz, P0[2] - oy], b = [Q0[0] + ox, Q0[1] + oz, Q0[2] - oy];
        const c = [P0[0] - ox, P0[1] - oz, P0[2] + oy], d = [Q0[0] - ox, Q0[1] - oz, Q0[2] + oy];
        v.push(...a, ...b, ...c, ...c, ...b, ...d, ...a, ...c, ...b, ...b, ...c, ...a);
      };
      mk(nx, ny, 0); mk(0, 0, 0.18);
      metti(triangoli(v), STRALLO, 0, 0, 0, 0, LISCIO);
    };
    for (const [px, py, sg] of piloni) {
      for (const [hz, tt] of [[82, 0.8], [72, 0.4]]) {   // due ventagli a quote diverse (stima)
        for (const s of [-48, -24, 0, 24, 48]) {
          const lat = wLato * (0.55 + tt * 0.35);                     // quanto dentro il tetto si aggancia
          const q = [C[0] + A[0] * s + Bn[0] * sg * lat, C[1] + A[1] * s + Bn[1] * sg * lat];
          const zq = zIn + (zG - zIn) * 0.7;
          strallo([px, py], zb + hz, q, zq);
        }
      }
    }

    // ---------- spillo "i": quattro punti senza superficie tengono il riquadro attorno al centro dello stadio
    {
      const R = Math.max(...[...O, ...piloni.map(([x, y]) => [x, y])].map(([x, y]) => Math.max(Math.abs(x - C[0]), Math.abs(y - C[1])))) + 4;
      for (const [dx, dy] of [[R, R], [-R, -R], [R, -R], [-R, R]]) metti(triangoli([0, 0, 0, 0, 0, 0, 0, 0, 0]), BORDO, C[0] + dx, C[1] + dy, zG);
    }
  },
};
