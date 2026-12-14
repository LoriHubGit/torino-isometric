// Basilica Mauriziana (Santi Maurizio e Lazzaro). Cupola ellittica di Antonio Bettino, 1678; facciata neoclassica di Carlo Bernardo Mosca, 1836.
//
// MISURE (tutte le fonti in ricerca/misure/mauriziana.md)
// Verificato: pianta e gronde: tamburo ellittico 19,9 x 16,5 m con gronda 31,9 m; corpo 20,5 m; campanile 5,5 x 5,7 m, gronda 37,6 m
//   (carta tecnica). Cupola a base ellittica, croce greca con l'asse obliquo rispetto alle strade, coro rotondo dietro il presbiterio,
//   facciata neoclassica (it.wikipedia "Basilica Mauriziana" e "piano interventi" dell'Ordine Mauriziano, 07/11/2026).
// NON verificato: la "cupola di 58 m" di ricerca/monumenti.md non si trova da nessuna parte. Si trova "circa 40 m", ma detto dell'affresco
//   visto dall'interno (Artribune 2024, Quotidiano.net 2025, Studenti.it 2026 "oltre 40 metri").
// Dedotto: dalla carta si ricava il pronao di 13,8 m che sporge di 2,6 m verso ovest; le strutture dei tetti dalla foto aerea 2023:
//   chiaro davanti, cotto dietro, tetto a raggi sul coro. Altezza totale con la croce circa 48 m: tamburo 31,9 m + cupola + lanterna, stima
//   tenuta sopra i circa 40 m dell'affresco all'interno.
// Stima (dalle foto di Commons, vedi le note): quote di colonne, trabeazione e timpano, finestre del tamburo, cupola e lanterna,
//   gradini, statue, campanile (nessuna foto trovata), il lato sul cortile.
import { suolo, gronda } from './mon-comuni.js';

const MURO = '#a7a89c', PLINTO = '#a29e8f', COLONNA = '#8d9183', CAPITELLO = '#d6d1c1', CORNICE = '#bdbcae', ARCHITRAVE = '#aeae9f', TIMPANO = '#94978a',
  CREMA = '#dfd2b1', LESENA = '#e8dec3', CORN_T = '#ece5d1', PIOMBO = '#bcbfbc', PIOMBO_SC = '#a3a7a6', COSTOLA = '#d2d4cd', TEGOLE = '#a9654a', LASTRA = '#8f908a',
  LEGNO = '#2d2a28', VETRO = '#333b48', STATUA = '#d9d4c6', FERRO = '#3a3a3d', CAMPANILE = '#c9bfa6', BUIO = '#332e2d';

export default {
  nome: 'Basilica Mauriziana',
  costruisci(t) {
    const { cerca, pezzoVicino, anello, giro, nascosti, lato, lati, poligono, allarga, fascia, sagoma, archetto, rettangolo, disco,
      blocco, tornio, metti, triangoli, capanna, padiglione, colonna, lesene, LISCIO } = t;
    const [nom] = cerca('BASILICA DEI SS. MAURIZIO');
    if (!nom) return false;
    const tamb = { e: nom[0], i: nom[1] };
    const corpo = pezzoVicino(405.94, 1909.77), camp = pezzoVicino(412.95, 1915.52);
    if (corpo.e.d !== 'chiesa' || camp.e.d !== 'campanile' || corpo.i === tamb.i) return false;
    // si nascondono tutti e tre e si rifanno: così il palazzo attaccato a nord resta un altro edificio
    for (const p of [tamb, corpo, camp]) nascosti.add(p.i);

    const z0 = suolo(t, corpo.e), zC = gronda(t, corpo.e), zD = gronda(t, tamb.e), zK = gronda(t, camp.e);

    // ---------- attrezzi
    // triangoli in coordinate della mappa: ogni terna è [x, y, z]
    const falda = (terne, col) => {
      const [X, Y, Z] = terne[0];
      const v = [];
      for (const [x, y, z] of terne) v.push(x - X, z - Z, -(y - Y));
      metti(triangoli(v), col, X, Y, Z);
    };
    const quad = (a, b, c, d, col) => falda([a, b, c, a, c, d], col);

    // ---------- l'ellisse del tamburo, calcolata dai vertici della carta
    const pe = anello(tamb.e);
    let cx = 0, cy = 0;
    for (const [x, y] of pe) { cx += x; cy += y; }
    cx /= pe.length; cy /= pe.length;
    let sxx = 0, syy = 0, sxy = 0;
    for (const [x, y] of pe) { sxx += (x - cx) ** 2; syy += (y - cy) ** 2; sxy += (x - cx) * (y - cy); }
    const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    const cs = Math.cos(ang), sn = Math.sin(ang);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, y] of pe) {
      const u = (x - cx) * cs + (y - cy) * sn, w = -(x - cx) * sn + (y - cy) * cs;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, w); v1 = Math.max(v1, w);
    }
    { const du = (u0 + u1) / 2, dv = (v0 + v1) / 2; cx += du * cs - dv * sn; cy += du * sn + dv * cs; }
    const EA = (u1 - u0) / 2, EB = (v1 - v0) / 2, kz = EB / EA;
    // punto dell'ellisse a theta, con il semiasse lungo r (l'altro in proporzione)
    const E = (th, r = EA) => [cx + r * Math.cos(th) * cs - r * kz * Math.sin(th) * sn, cy + r * Math.cos(th) * sn + r * kz * Math.sin(th) * cs];
    const tangente = (th, r = EA) => lato(E(th - 0.02, r), E(th + 0.02, r));
    // un solido di rivoluzione schiacciato sull'asse corto: la cupola ellittica
    const ellittico = (prof, lati2, col, z) => { const g = tornio(prof, lati2); g.scale(1, 1, kz); metti(g, col, cx, cy, z, ang, LISCIO); };

    // ---------- pianta del corpo: quella della carta. Il davanzale di 13,8 m davanti è il pronao: il muro vero sta 2,6 m indietro
    const a = giro(anello(corpo.e));
    const vert = (x, y) => a.reduce((m, p) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(m[0] - x, m[1] - y) ? p : m));
    const F1 = vert(385.2, 1916.3), F2 = vert(384.9, 1902.5), W1 = vert(387.8, 1916.1), W2 = vert(387.5, 1902.7), C1 = vert(387.4, 1901), C2 = vert(395.8, 1897.1);
    const muri = a.filter((p) => p !== F1 && p !== F2);
    const fr = lato(F1, F2), mu = lato(W1, W2);             // da nord a sud: "fuori" è ovest
    const D = Math.hypot(W1[0] - F1[0], W1[1] - F1[1]);     // profondità del pronao
    const m = fr.len / 2, ms = mu.len / 2;

    // quote sopra il suolo: stima dalle foto (BasilicaMaurizianaTorino, Torino Basilica Mauriziana 02, 3173...). Il colmo del timpano arriva sotto l'attico, come in foto.
    const Q_PL = 2.8, Q_COL = 11, Q_E = Q_PL + Q_COL, H_E = 1.8, H_P = 2.75;
    const zPl = z0 + Q_PL, zE = z0 + Q_E, zP = zE + H_E;

    poligono(muri, z0 - 1.5, zC - z0 + 1.5, MURO, { conci: 1.25 });
    poligono(allarga(muri, 0.2), z0 - 1.5, Q_PL + 1.5, PLINTO, { conci: 0.9 });     // zoccolo
    poligono(allarga(muri, 0.14), zE, 0.65, ARCHITRAVE, LISCIO);                     // la trabeazione gira tutta la chiesa
    poligono(allarga(muri, 0.2), zE + 0.65, 0.7, CORNICE, LISCIO);
    poligono(allarga(muri, 0.5), zE + 1.35, 0.42, CORNICE, LISCIO);
    poligono(allarga(muri, 0.18), zC - 0.8, 0.5, ARCHITRAVE, LISCIO);                // cornice dell'attico
    poligono(allarga(muri, 0.42), zC - 0.3, 0.4, CORNICE, LISCIO);

    // ---------- pronao: zoccolo, gradini, quattro colonne, trabeazione, timpano
    const GAP = 1.75;
    for (const [da, al] of [[0, m - GAP], [m + GAP, fr.len]]) {
      const [x, y] = fr.p((da + al) / 2, -D / 2);
      blocco(x, y, z0 - 1.5, { lu: al - da, h: Q_PL + 1.5, lv: D, ang: fr.ang, col: PLINTO, fin: { conci: 0.9 } });
      const [x2, y2] = fr.p((da + al) / 2, 0.08 - D / 2);
      blocco(x2, y2, zPl - 0.3, { lu: al - da + 0.2, h: 0.3, lv: D + 0.16, ang: fr.ang, col: CORNICE });
    }
    // il pianerottolo tra i due zoccoli e i gradini che si allargano sulla strada
    { const [x, y] = fr.p(m, -D / 2); blocco(x, y, z0 - 1, { lu: 2 * GAP, h: 1 + 1.12, lv: D, ang: fr.ang, col: CAPITELLO }); }
    for (let k = 0; k < 7; k++) {
      const dd = (7 - k) * 0.3, w = 2 * GAP + (7 - k) * 0.9;
      const [x, y] = fr.p(m, (dd - 0.1) / 2);
      blocco(x, y, z0 - 1, { lu: w, h: 1 + (k + 1) * 0.16, lv: dd + 0.1, ang: fr.ang, col: k % 2 ? CAPITELLO : '#c6c1b0' });
    }
    // parete dietro le colonne: portale di pietra chiara, porta scura, lapide
    const zPorta = z0 + 1.12;
    sagoma(mu, ms, zPorta, rettangolo(3.9, 7.3), { col: CAPITELLO, sp: 0.12, d: 0 });
    sagoma(mu, ms, zPorta, rettangolo(2.9, 6.6), { col: LEGNO, d: 0.16 });
    sagoma(mu, ms, zPorta, rettangolo(0.06, 6.6), { col: BUIO, d: 0.18 });
    for (const q of [2.2, 4.4]) sagoma(mu, ms, zPorta + q, rettangolo(2.9, 0.06), { col: BUIO, d: 0.18 });
    {
      const [x, y] = mu.p(ms, 0.2);
      blocco(x, y, zPorta + 7.3, { lu: 4.5, h: 0.32, lv: 0.4, ang: mu.ang, col: CORNICE });
    }
    sagoma(mu, ms, z0 + 8.95, rettangolo(3.9, 2), { col: CAPITELLO, sp: 0.08, d: 0 });
    sagoma(mu, ms, z0 + 9.1, rettangolo(3.5, 1.7), { col: '#c9c0a4', d: 0.1 });
    for (let k = 0; k < 4; k++) sagoma(mu, ms, z0 + 9.32 + k * 0.33, rettangolo(k === 3 ? 2 : 3 - k * 0.3, 0.09), { col: '#75705f', d: 0.12 });

    // colonne: distanze dalle foto, r = stima. Capitello chiaro svasato (corinzio).
    for (const u of [-5.75, -2.65, 2.65, 5.75]) {
      const [x, y] = fr.p(m + u, -0.85);
      colonna(x, y, zPl, { r: 0.7, h: Q_COL - 1.15, col: COLONNA, lati: 12 });
      metti(tornio([[0.62, 0], [0.82, 0.55], [1.02, 0.95], [1.02, 1.15], [0.001, 1.15]], 12), CAPITELLO, x, y, zPl + Q_COL - 1.15, 0, LISCIO);
    }
    // statue dei due santi sui piedistalli, tra le colonne
    for (const u of [-4.2, 4.2]) {
      const [x, y] = fr.p(m + u, -0.85);
      blocco(x, y, zPl, { lu: 1.15, h: 1.25, lv: 1.15, col: CAPITELLO, ang: fr.ang });
      metti(tornio([[0.45, 0], [0.45, 0.2], [0.34, 0.5], [0.38, 1.2], [0.44, 1.75], [0.3, 2.05], [0.12, 2.12], [0.2, 2.25], [0.2, 2.5], [0.001, 2.6]], 6), STATUA, x, y, zPl + 1.25, 0, LISCIO);
    }
    // trabeazione del pronao
    const entab = (dd, z, h, col, oltre = 0) => {
      const [x, y] = fr.p(m, dd - (D + 0.3) / 2);
      blocco(x, y, z, { lu: fr.len + oltre, h, lv: D + 0.3 + oltre / 2, ang: fr.ang, col });
    };
    entab(0, zE, 0.65, ARCHITRAVE);
    entab(0.1, zE + 0.65, 0.7, CORNICE);
    entab(0.3, zE + 1.35, 0.45, CORNICE, 0.6);
    for (let k = 0; k < 40; k++) sagoma(fr, ((k + 0.5) * fr.len) / 40, zE + 1.12, rettangolo(0.2, 0.2), { col: '#6f7066', d: 0.11 });
    // timpano: il tetto va indietro fino al muro
    const lun = D + 1.4;
    {
      const [x, y] = fr.p(m, 0.3 - lun / 2);
      capanna(x, y, zP, { lu: lun, lv: fr.len + 0.6, h: H_P, col: PIOMBO_SC, colTimpano: TIMPANO, ang: fr.ang + Math.PI / 2 });
    }
    {
      const W = fr.len + 0.65;
      sagoma(fr, m, zP - 0.02, [[-W / 2, 0], [W / 2, 0], [0, H_P + 0.1]], { col: CORNICE, sp: 0.22, d: 0.3 });
      sagoma(fr, m, zP + 0.42, [[-W / 2 + 1.55, 0], [W / 2 - 1.55, 0], [0, H_P - 0.82]], { col: TIMPANO, d: 0.54 });
    }

    // ---------- gli smussi ai lati del pronao: lesene larghe, muro a corsi (foto 3320, 3173)
    const smusso = lato(C1, C2);
    lesene(smusso, zPl, { n: 3, da: 0.9, a: smusso.len - 0.9, larga: 1.5, alta: Q_COL, sp: 0.16, col: CORNICE });
    for (const l of [lato(W2, C1), lato(vert(387.8, 1917.7), W1)]) {
      const [x, y] = l.p(l.len / 2, 0.1);
      blocco(x, y, zPl, { lu: l.len, h: Q_COL, lv: 0.2, ang: l.ang, col: CORNICE });
    }
    // attico sopra lo smusso: un riquadro incassato per lato
    sagoma(smusso, smusso.len / 2, zE + 2.1, rettangolo(smusso.len - 1.6, zC - zE - 3.2), { col: ARCHITRAVE, d: 0.04 });

    // ---------- il coro rotondo verso il cortile, con le finestre alte (nessuna foto: stima)
    const coroPunti = muri.filter((p) => p[0] > 416);
    const xM = Math.max(...coroPunti.map((p) => p[0]));
    const yA = Math.min(...coroPunti.map((p) => p[1])), yB = Math.max(...coroPunti.map((p) => p[1]));
    const RC = (yB - yA) / 2, coro = [xM - RC, (yA + yB) / 2];
    for (const l of lati(muri)) {
      const [mx, my] = l.p(l.len / 2);
      if (mx < 415 || my > 1908.5) continue;
      if (my < 1902.5 && mx < 417) continue;
      sagoma(l, l.len / 2, z0 + 7.8, archetto(2.2, 5.5), { col: CREMA, d: 0.08 });
      sagoma(l, l.len / 2, z0 + 8.05, archetto(1.7, 5), { col: VETRO, d: 0.12 });
      sagoma(l, l.len / 2, z0 + 0, rettangolo(2.3, 3.6), { col: PLINTO, d: 0.26 });
    }

    // ---------- i tetti (foto aerea 2023: chiaro davanti, cotto ai lati e dietro; a raggi sul coro)
    const zColl = zC + 2.3;
    const angoloDi = ([x, y]) => {
      const u = (x - cx) * cs + (y - cy) * sn, w = -(x - cx) * sn + (y - cy) * cs;
      return Math.atan2(w / kz, u);
    };
    for (let i = 0; i < muri.length; i++) {
      const p = muri[i], q = muri[(i + 1) % muri.length];
      const col = (p[0] + q[0]) / 2 < cx - 8 ? LASTRA : TEGOLE;
      const ea = E(angoloDi(p), EA - 0.05), eb = E(angoloDi(q), EA - 0.05);
      quad([p[0], p[1], zC + 0.1], [q[0], q[1], zC + 0.1], [eb[0], eb[1], zColl], [ea[0], ea[1], zColl], col);
    }
    // presbiterio: capanna di cotto tra il tamburo e il coro
    {
      const lu = Math.hypot(coro[0] - cx, coro[1] - cy);
      capanna((coro[0] + cx) / 2, (coro[1] + cy) / 2, zC + 0.1, { lu, lv: 9.2, h: 3.3, col: TEGOLE, ang });
    }
    // coro: tetto a dieci falde a raggi, con la punta chiara
    metti(tornio([[RC + 0.35, 0], [0.75, 4.4], [0.001, 4.5]], 10), TEGOLE, coro[0], coro[1], zC + 0.1);
    metti(tornio([[0.85, 0], [0.85, 0.4], [0.45, 0.8], [0.001, 0.95]], 6), PIOMBO, coro[0], coro[1], zC + 4.2, 0, LISCIO);

    // ---------- campanile (nessuna foto: forma stimata, la gronda è della carta)
    const pk = giro(anello(camp.e));
    poligono(pk, z0 - 1, zK - z0 + 1, CAMPANILE, { conci: 0.9 });
    poligono(allarga(pk, 0.12), zC + 3, 0.3, CORN_T, LISCIO);
    poligono(allarga(pk, 0.16), zK - 6.6, 0.32, CORN_T, LISCIO);
    poligono(allarga(pk, 0.14), zK - 0.9, 0.45, CORN_T, LISCIO);
    poligono(allarga(pk, 0.42), zK - 0.45, 0.45, CORN_T, LISCIO);
    for (const l of lati(pk)) {
      for (const s of [0.42, l.len - 0.42]) {
        const [x, y] = l.p(s, 0.08);
        blocco(x, y, zC + 3.3, { lu: 0.84, h: zK - zC - 4.2, lv: 0.16, ang: l.ang, col: LESENA });
      }
      sagoma(l, l.len / 2, zK - 6, archetto(2.5, 4.7), { col: CORN_T, d: 0.05 });
      sagoma(l, l.len / 2, zK - 5.85, archetto(1.95, 4.3), { col: BUIO, d: 0.1 });
      sagoma(l, l.len / 2, zC + 5, archetto(0.9, 2), { col: VETRO, d: 0.05 });
    }
    {
      const [kx, ky] = [(pk[0][0] + pk[2][0]) / 2, (pk[0][1] + pk[2][1]) / 2];
      const lk = lato(pk[0], pk[1]);
      padiglione(kx, ky, zK, { lu: lk.len + 0.5, lv: Math.hypot(pk[1][0] - pk[2][0], pk[1][1] - pk[2][1]) + 0.5, h: 2, col: PIOMBO, ang: lk.ang });
    }

    // ---------- tamburo ellittico: zoccolo, muro, lesene, otto finestre, cornicione
    const zW = zC + 1.3, HW = zD - 1.25 - zW;
    ellittico([[EA + 0.28, 0], [EA + 0.28, 1.35], [EA, 1.6]], 28, CORN_T, zC + 0.9);
    ellittico([[EA, 0], [EA, HW + 0.1]], 32, CREMA, zW);
    ellittico([[EA, 0], [EA + 0.16, 0], [EA + 0.16, 0.46], [EA + 0.72, 0.95], [EA + 0.72, 1.25], [EA - 0.2, 1.25]], 32, CORN_T, zD - 1.25);
    // i dentelli del cornicione: da questa distanza sono una riga scura (presi uno per uno diventano puntini sparsi)
    ellittico([[EA + 0.19, 0], [EA + 0.19, 0.2]], 32, '#a79d80', zD - 1.02);
    for (let k = 0; k < 8; k++) {
      const th = (k * Math.PI) / 4;
      // finestra rettangolare con la cornice
      const l = tangente(th);
      const zF = zW + 3.6, s = l.len / 2;
      sagoma(l, s, zF - 0.28, rettangolo(2.5, 4.6), { col: LESENA, d: 0.1 });
      sagoma(l, s, zF, rettangolo(1.75, 3.95), { col: VETRO, d: 0.16 });
      sagoma(l, s, zF, rettangolo(0.06, 3.95), { col: '#7b838c', d: 0.18 });
      sagoma(l, s, zF + 1.3, rettangolo(1.75, 0.06), { col: '#7b838c', d: 0.18 });
      sagoma(l, s, zF + 2.65, rettangolo(1.75, 0.06), { col: '#7b838c', d: 0.18 });
      const [fx, fy] = l.p(s, 0.2);
      blocco(fx, fy, zF + 4.3, { lu: 3, h: 0.3, lv: 0.4, ang: l.ang, col: CORN_T });
      // tra le finestre, due lesene chiare accoppiate
      const l2 = tangente(th + Math.PI / 8);
      for (const u of [-0.95, 0.95]) {
        const [px, py] = l2.p(l2.len / 2 + u, 0.05);
        blocco(px, py, zW + 0.9, { lu: 1.35, h: HW - 0.9, lv: 0.14, ang: l2.ang, col: LESENA });
      }
    }

    // ---------- cupola: collare, calotta ellittica, otto costole (si vedono nella foto aerea)
    const zCup = zD;
    ellittico([[EA - 0.2, 0], [EA - 0.45, 0.42], [EA - 0.45, 0.8], [EA - 1, 1.02]], 28, CORN_T, zCup);
    const zCal = zCup + 0.95, R0 = EA - 1.05, HC = 7.8;   // stima: così la calotta passa i 40 m di cui parlano le fonti sull'affresco interno
    const ANGT = 1.34;                       // la calotta si ferma dove comincia la lanterna
    const prof = [];
    for (let k = 0; k <= 7; k++) { const a2 = (k / 7) * ANGT; prof.push([R0 * Math.cos(a2), HC * Math.sin(a2)]); }
    ellittico(prof, 28, PIOMBO, zCal);
    for (let k = 0; k < 8; k++) {
      const th = ((k + 0.5) * Math.PI) / 4;
      for (let j = 0; j < 7; j++) {
        const [r0, h0] = prof[j], [r1, h1] = prof[j + 1];
        const pa = E(th, r0 + 0.05), pb = E(th, r1 + 0.05);
        const dd = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) || 1;
        const lx = ((pb[1] - pa[1]) / dd) * 0.13, ly = (-(pb[0] - pa[0]) / dd) * 0.13;
        quad([pa[0] - lx, pa[1] - ly, zCal + h0], [pa[0] + lx, pa[1] + ly, zCal + h0], [pb[0] + lx, pb[1] + ly, zCal + h1], [pb[0] - lx, pb[1] - ly, zCal + h1], COSTOLA);
      }
    }

    // ---------- lanterna: tamburino a sei finestre, cupolino, palla e croce (scheda AFOM, misure stima)
    const zL = zCal + HC * Math.sin(ANGT) - 0.15, RL = 2.2, HL = 3.3;
    metti(tornio([[RL + 0.2, 0], [RL + 0.2, 0.4], [RL, 0.5]], 12), CORN_T, cx, cy, zL, 0, LISCIO);
    metti(tornio([[RL, 0], [RL, HL]], 12), CREMA, cx, cy, zL + 0.45, 0, LISCIO);
    metti(tornio([[RL, 0], [RL + 0.3, 0.18], [RL + 0.3, 0.45], [RL - 0.1, 0.5]], 12), CORN_T, cx, cy, zL + 0.45 + HL, 0, LISCIO);
    const zCu = zL + HL + 0.95;
    metti(tornio([[RL - 0.1, 0], [RL - 0.35, 0.55], [1.2, 1.05], [0.45, 1.35], [0.2, 1.42]], 12), PIOMBO, cx, cy, zCu, 0, LISCIO);
    metti(tornio([[0.2, 0], [0.3, 0.12], [0.3, 0.32], [0.08, 0.5], [0.001, 0.52]], 6), CORN_T, cx, cy, zCu + 1.38, 0, LISCIO);
    for (let k = 0; k < 6; k++) {
      const th = (k * Math.PI) / 3 + Math.PI / 2;
      const a1 = [cx + RL * Math.cos(th - 0.03), cy + RL * Math.sin(th - 0.03)], a2 = [cx + RL * Math.cos(th + 0.03), cy + RL * Math.sin(th + 0.03)];
      const l = lato(a1, a2);
      sagoma(l, l.len / 2, zL + 1, archetto(1.25, 2.55), { col: LESENA, d: 0.08 });
      sagoma(l, l.len / 2, zL + 1.1, archetto(0.95, 2.25), { col: VETRO, d: 0.13 });
    }
    {
      const lc = lato([cx, cy], [cx + Math.cos(ang), cy + Math.sin(ang)]);
      const zc = zCu + 1.85;
      blocco(cx, cy, zc, { lu: 0.1, h: 1.5, lv: 0.1, col: FERRO, ang });
      sagoma(lc, 0, zc + 0.85, rettangolo(0.75, 0.1), { col: FERRO, d: 0 });
    }
  },
};
