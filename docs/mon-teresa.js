// Chiesa di Santa Teresa, Via Santa Teresa, vicino a Piazza San Carlo. Iniziata nel 1642 per i Carmelitani (Andrea Costaguta, poi
// Alessandro Valperga); facciata del 1764 di Carlo Filippo Aliberti, pagata dal cardinale Roero; danni della guerra nel 1943.
//
// COSA SI COSTRUISCE: i sei pezzi della carta (corpo a croce latina con il buco ottagonale, tamburo "S.TERESA DI GESU'", le due strisce
// di cappelle, la sagrestia accanto al coro, il campanile), nascosti e rifatti: corpo intonacato con i tetti a capanna a croce, facciata
// di pietra grigia a due ordini con le colonne, le statue e i vasi, tamburo, cupola a otto falde di coppi, lanterna, campanile.
//
// MISURE (tutte le fonti in ricerca/misure/teresa.md)
// Verificate: pianta e gronde: corpo 21,6 m, tamburo ottagonale circa 14 x 14 m con gronda 25,6 m, cappelle 13,8-13,9 m, sagrestia 19,2 m,
//   campanile 5,2 x 4,9 m con gronda 27,8 m (carta tecnica del Comune, 13/11/2026). Croce latina, navata unica, sei cappelle, cupola
//   all'incrocio con il transetto; facciata del 1764 di Aliberti: nel primo ordine paraste ai lati e quattro colonne con capitelli compositi
//   ai lati del portale con il timpano a lunetta e i festoni; nel secondo colonne e paraste, e tra le colonne le statue della Religione
//   (a sinistra) e della Carità (a destra) ai lati del finestrone (it.wikipedia "Chiesa di Santa Teresa (Torino)", 13/11/2026).
// Dedotte: la facciata guarda a nord-nord-est su Via Santa Teresa, con il sagrato davanti (OpenStreetMap nel progetto, foto Gabinio 077B77);
//   la parte centrale della facciata sporge di circa 2 m (carta); cupola a otto falde di coppi con una lanterna tonda chiara di circa 5 m di
//   diametro, tetti a capanna a croce (foto aerea 2023 del Comune, 25 cm per pixel).
// Stima (dalle foto di Commons Torino,_chiesa_di_Santa_Teresa, Chiesa_Santa_Teresa_Torino, Gabinio 077B77): quote della facciata
//   (primo ordine fino a 13,2 m, secondo fino a 23,4 m, timpano fino a 26,2 m), posizione di colonne, paraste, vasi e statue; pendenza
//   dei tetti (colmi a circa 24,2 m, sotto il cornicione del tamburo); altezza della cupola (4 m) e della lanterna; il campanile sopra il tetto
//   (nessuna foto); fianchi, retro e finestre (nessuna foto).
import { suolo, gronda } from './mon-comuni.js';

const PIETRA = '#aaa59c', PIETRA_CH = '#c4bfb5', PIETRA_SC = '#959088', ALA = '#cbc2ac', MURO = '#cfc3a6', MURO_SC = '#bfb295',
  COPPI = '#a5624a', COPPI_PIANO = '#9c604a', COSTOLA = '#d6d1c4', PIOMBO = '#8e9497', LANTERNA = '#d8cfb6', LEGNO = '#5a3e2c',
  BUIO = '#38343a', VETRO = '#333b48', FERRO = '#2e2f33', STATUA = '#d9d4c8', SCRITTA = '#5e5a53';

export default {
  nome: 'Santa Teresa',
  costruisci(t) {
    const { THREE, pezzoVicino, anello, giro, nascosti, lato, lati, poligono, allarga, cornice, sagoma, archetto, rettangolo, disco,
      lesene, blocco, metti, tornio, triangoli, capanna, colonna, LISCIO } = t;

    const tamb = pezzoVicino(247.1, 1217.3);
    if (!tamb || tamb.d > 1.5 || !(tamb.e.n || '').startsWith('S.TERESA')) return false;
    const corpo = pezzoVicino(251.3, 1225.2), ovest = pezzoVicino(244.4, 1237.5), est = pezzoVicino(266.3, 1233.8),
      sacr = pezzoVicino(248.1, 1200.5), camp = pezzoVicino(235.1, 1216.7);
    const ok = (p, f) => p && p.d < 1.5 && f(p.e);
    if (!ok(corpo, (e) => e.d === 'chiesa' && e.r.length > 1) || !ok(ovest, (e) => e.d === 'chiesa') || !ok(est, (e) => e.d === 'chiesa')
      || !ok(sacr, (e) => e.d === 'chiesa') || !ok(camp, (e) => e.d === 'campanile')) return false;
    const tutti = [tamb, corpo, ovest, est, sacr, camp];
    if (new Set(tutti.map((p) => p.i)).size !== tutti.length) return false;
    for (const p of tutti) nascosti.add(p.i);

    const z0 = suolo(t, corpo.e), zG = gronda(t, corpo.e), zT = gronda(t, tamb.e), zK = gronda(t, camp.e);

    // ---------- attrezzi di questo file
    const X0 = 250, Y0 = 1220;
    function superficie(terne, col, dentro, fin = null) {
      const v = [];
      for (const [p, q, r] of terne) {
        const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], wx = r[0] - p[0], wy = r[1] - p[1], wz = r[2] - p[2];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
        const c = dentro(p);
        const giusto = nx * (p[0] - c[0]) + ny * (p[1] - c[1]) + nz * (p[2] - c[2]) >= 0;
        for (const s of giusto ? [p, q, r] : [p, r, q]) v.push(s[0] - X0, s[2], Y0 - s[1]);
      }
      if (v.length) metti(triangoli(v), col, X0, Y0, 0, 0, fin);
    }
    const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
    const vicino = (punti, x, y) => punti.reduce((m, p) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(m[0] - x, m[1] - y) ? p : m));
    const muriEsterni = (e) => {
      const p = anello(e);
      let area = 0;
      p.forEach((q, k) => { const r = p[(k + 1) % p.length]; area += q[0] * r[1] - r[0] * q[1]; });
      const out = [];
      p.forEach((q, k) => { const r = p[(k + 1) % p.length]; if (e.w[0][k] === '1') out.push(area > 0 ? lato(q, r) : lato(r, q)); });
      return out;
    };
    function tettoInclinato(punti, zb, quota, col) {
      const p = giro(punti);
      const tr = THREE.ShapeUtils.triangulateShape(p.map(([x, y]) => new THREE.Vector2(x, y)), []);
      superficie(tr.map((t3) => t3.map((k) => [p[k][0], p[k][1], zb + quota(p[k][0], p[k][1])])), col, (q) => [q[0], q[1], q[2] - 5]);
    }

    // ---------- il riferimento: la retta della facciata, dall'angolo est (cappelle di destra) a quello ovest. s lungo, d in fuori (verso nord)
    const pC = anello(corpo.e);
    const E = vicino(anello(est.e), 272.2, 1238.6), W = vicino(anello(ovest.e), 251.6, 1249.7);
    const F = lato(E, W), L = F.len;
    const U = [F.nx, F.ny], angU = Math.atan2(U[1], U[0]), angF = F.ang;
    const sDi = (p) => (p[0] - E[0]) * F.ux + (p[1] - E[1]) * F.uy;
    const dDi = (p) => (p[0] - E[0]) * F.nx + (p[1] - E[1]) * F.ny;
    const P = (s, d) => F.p(s, d);
    // le parti della croce, dai vertici della carta
    const sNE = sDi(vicino(pC, 257.6, 1221.1)), sNO = sDi(vicino(pC, 244.7, 1228.2));          // muri della navata
    const dTN = dDi(vicino(pC, 244.7, 1228.2)), dTS = dDi(vicino(pC, 255.2, 1207.0));          // transetto: lato nord e sud
    const sTE = sDi(vicino(pC, 261.6, 1219.0)), sTO = sDi(vicino(pC, 239.8, 1230.8));          // capi del transetto
    const dCS = dDi(vicino(pC, 232.0, 1202.7));                                                 // fondo del coro
    const sCE = sDi(vicino(pC, 243.6, 1196.5)), sCO = sDi(vicino(pC, 232.0, 1202.7));          // muri del coro
    const pt = giro(anello(tamb.e));
    let tx = 0, ty = 0;
    for (const [x, y] of pt) { tx += x; ty += y; }
    tx /= pt.length; ty /= pt.length;
    const sT = sDi([tx, ty]), dT = dDi([tx, ty]);

    // ---------- il corpo: la pianta della carta, ma il davanti tagliato a 1,6 m dalla retta (lì c'è la facciata di pietra)
    const pianta = giro(pC).map((p) => { const d = dDi(p); return d > 1.6 ? [p[0] - U[0] * (d - 1.6), p[1] - U[1] * (d - 1.6)] : p; });
    poligono(pianta, z0 - 1.5, zG - 0.3 - (z0 - 1.5), MURO, LISCIO);
    cornice(pianta, z0 - 1.5, 2.2, 0.08, PIETRA_SC);
    cornice(pianta, zG - 0.85, 0.45, 0.2, PIETRA_CH);
    cornice(pianta, zG - 0.4, 0.4, 0.42, PIETRA_CH);
    poligono(pianta, zG + 0.01, 0.03, COPPI_PIANO, LISCIO);                                    // dove i tetti non arrivano
    // cappelle e sagrestia: intonaco, cornicione, tetto a una falda verso fuori
    for (const p of [ovest, est, sacr]) {
      const g = giro(anello(p.e)), zg = gronda(t, p.e);
      poligono(g, z0 - 1.5, zg - 0.3 - (z0 - 1.5), MURO_SC, LISCIO);
      cornice(g, z0 - 1.5, 2.2, 0.08, PIETRA_SC);
      cornice(g, zg - 0.7, 0.4, 0.3, PIETRA_CH);
    }
    {
      const lineaO = (x, y) => Math.abs(sDi([x, y]) - sNO), lineaE = (x, y) => Math.abs(sDi([x, y]) - sNE), lineaS = (x, y) => Math.abs(sDi([x, y]) - sCE);
      tettoInclinato(anello(ovest.e), gronda(t, ovest.e) + 0.05, (x, y) => Math.max(0, 2.6 * (1 - lineaO(x, y) / 8)), COPPI);
      tettoInclinato(anello(est.e), gronda(t, est.e) + 0.05, (x, y) => Math.max(0, 1.7 * (1 - lineaE(x, y) / 4.6)), COPPI);
      tettoInclinato(anello(sacr.e), gronda(t, sacr.e) + 0.05, (x, y) => Math.max(0, 1.6 * (1 - lineaS(x, y) / 4.5)), COPPI);
    }
    // finestre dei fianchi: sopra i tetti delle cappelle (navata e capi del transetto), sul coro e sulle cappelle verso fuori (stima)
    const finestrone = (l, s, z, larga, alta) => {
      sagoma(l, s, z - 0.25, archetto(larga + 0.5, alta + 0.5), { col: PIETRA_CH, d: 0.05, sp: 0.06 });
      sagoma(l, s, z, archetto(larga, alta), { col: VETRO, d: 0.12 });
    };
    for (const [a, b] of [[vicino(pC, 257.6, 1221.1), vicino(pC, 268.3, 1241.9)], [vicino(pC, 244.7, 1228.2), vicino(pC, 254.8, 1248.1)]]) {
      let l = lato(a, b);
      const [mx, my] = l.p(l.len / 2);
      if (l.nx * (tx - mx) + l.ny * (ty - my) > 0) l = lato(b, a);
      for (const f of [0.25, 0.55, 0.85]) finestrone(l, l.len * f, z0 + 16.8, 1.8, 3.0);
    }
    for (const p of [corpo, ovest, est]) {
      for (const l of muriEsterni(p.e)) {
        const [mx, my] = l.p(l.len / 2);
        if (dDi([mx, my]) > -2 || l.len < 3.5) continue;
        const alto = p === corpo ? 14.5 : 7.5;
        const n = Math.max(1, Math.floor(l.len / 5.5));
        for (let k = 0; k < n; k++) finestrone(l, l.len * (k + 0.5) / n, z0 + alto, 1.6, 3.4);
      }
    }

    // ---------- tetti a capanna a croce (foto aerea): navata, transetto, coro. Colmi appena sotto il cornicione del tamburo (stima)
    const HC = Math.max(2.5, zT - 0.9 - zG);
    {
      const dF = 1.6, lu = dF - dT, [x, y] = P((sNE + sNO) / 2, (dF + dT) / 2);
      capanna(x, y, zG + 0.02, { lu, lv: sNO - sNE + 0.6, h: HC, col: COPPI, colTimpano: MURO, ang: angU });
    }
    {
      const [x, y] = P((sTE + sTO) / 2, (dTN + dTS) / 2);
      capanna(x, y, zG + 0.02, { lu: sTO - sTE + 0.6, lv: dTN - dTS + 0.6, h: HC, col: COPPI, colTimpano: MURO, ang: angF });
    }
    {
      const lu = dT - dCS + 0.3, [x, y] = P((sCE + sCO) / 2, (dT + dCS - 0.3) / 2);
      capanna(x, y, zG + 0.02, { lu, lv: sCO - sCE + 0.6, h: HC, col: COPPI, colTimpano: MURO, ang: angU });
    }

    // ---------- facciata (1764): pietra grigia. Parte centrale che sporge (s da 4 a 19,9), due ali basse con la balaustra e i vasi
    const S0 = 4.0, S1 = 19.9, sc = (S0 + S1) / 2, DF = 2.3;
    const lastra = (da, a, z, h, d0, d1, col, fin = LISCIO) => {
      const [x, y] = P((da + a) / 2, (d0 + d1) / 2);
      blocco(x, y, z, { lu: a - da, h, lv: d1 - d0, ang: angF, col, fin });
    };
    const QS = 1.2, Q1 = 13.2, Q2 = 23.4, QT = 26.2;
    // gradini e sagrato
    for (let k = 0; k < 5; k++) lastra(sc - 6.5 - 0.3 * k, sc + 6.5 + 0.3 * k, z0 - 1, 1 + QS - 0.24 * k, 0, DF + 0.9 + 0.55 * k, k % 2 ? '#b3ada2' : '#a7a195');
    // ali
    for (const [a, b] of [[0, S0], [S1, L]]) {
      lastra(a, b, z0 - 1, Q1 - 0.7 + 1, -0.4, 0.4, ALA);
      lastra(a, b, z0 - 1, 1 + QS + 0.6, -0.4, 0.55, PIETRA_SC);
      const fuori = a === 0 ? a + 0.5 : b - 0.5, m = (a + b) / 2 + (a === 0 ? 0.25 : -0.25);
      lesene(F, z0 + QS + 0.6, { da: fuori, a: fuori, n: 1, larga: 0.9, alta: Q1 - QS - 1.9, sp: 0.6, col: PIETRA });
      sagoma(F, m, z0 + 3.0, rettangolo(2.3, 6.8), { col: PIETRA_CH, d: 0.4, sp: 0.1 });
      sagoma(F, m, z0 + 3.2, rettangolo(1.9, 6.4), { col: ALA, d: 0.52 });
      lastra(a, b, z0 + Q1 - 0.7, 0.7, 0.4, 0.95, PIETRA_CH);
      // balaustra
      lastra(a, b, z0 + Q1, 0.25, -0.4, 0.5, PIETRA_CH);
      lastra(a, b, z0 + Q1 + 0.85, 0.2, -0.4, 0.5, PIETRA_CH);
      for (let k = 0; k < Math.floor((b - a) / 0.45); k++) {
        const s = a + 0.25 + k * 0.45;
        const [x, y] = P(s, 0.2);
        metti(tornio([[0.1, 0], [0.15, 0.15], [0.08, 0.35], [0.12, 0.5], [0.1, 0.6]], 5), PIETRA_CH, x, y, z0 + Q1 + 0.25, 0, LISCIO);
      }
    }
    // la parte centrale: muro di pietra, basamento
    lastra(S0, S1, z0 - 1, Q1 + 1 - 0.7, -0.3, DF, PIETRA);
    lastra(S0, S1, z0 - 1, 1 + QS, -0.3, DF + 0.15, PIETRA_SC);
    // primo ordine: quattro colonne composite su piedistalli alti, paraste ai lati, lesene dietro le colonne
    const C1 = [-5.3, -2.9, 2.9, 5.3];
    for (const u of [-7.45, 7.45]) {
      lastra(sc + u - 0.6, sc + u + 0.6, z0 + QS, 2.0, DF, DF + 0.35, PIETRA_SC);
      lesene(F, z0 + QS + 2.0, { da: sc + u, a: sc + u, n: 1, larga: 1.0, alta: 8.1, sp: DF + 0.25, col: PIETRA });
      lastra(sc + u - 0.65, sc + u + 0.65, z0 + 10.4, 0.9, DF, DF + 0.4, PIETRA_CH);
    }
    for (const u of C1) {
      const [x, y] = P(sc + u, DF + 0.85);
      lastra(sc + u - 0.75, sc + u + 0.75, z0 + QS, 2.0, DF, DF + 1.6, PIETRA_SC);
      lastra(sc + u - 0.82, sc + u + 0.82, z0 + QS + 1.85, 0.2, DF, DF + 1.7, PIETRA_CH);
      colonna(x, y, z0 + QS + 2.0, { r: 0.45, h: 7.2, col: PIETRA_CH, lati: 10 });
      metti(tornio([[0.42, 0], [0.62, 0.45], [0.78, 0.75], [0.78, 0.95], [0.001, 0.95]], 10), PIETRA_CH, x, y, z0 + 10.35, 0, LISCIO);
      lesene(F, z0 + QS + 2.0, { da: sc + u, a: sc + u, n: 1, larga: 0.9, alta: 8.1, sp: DF + 0.15, col: PIETRA });
    }
    // cancellate tra i piedistalli delle coppie di colonne (foto)
    for (const k of [-1, 1]) {
      const da = sc + k * 2.9, a = sc + k * 5.3, s0 = Math.min(da, a) + 0.75, s1 = Math.max(da, a) - 0.75;
      lastra(s0, s1, z0 + QS + 1.9, 0.06, DF + 1.0, DF + 1.06, FERRO);
      for (let j = 0; j <= 8; j++) { const s = s0 + (j * (s1 - s0)) / 8; lastra(s - 0.025, s + 0.025, z0 + QS, 1.95, DF + 1.0, DF + 1.05, FERRO); }
    }
    // portale: cornice, porta di legno, timpano a lunetta con i festoni
    sagoma(F, sc, z0 + QS, rettangolo(3.6, 6.1), { col: PIETRA_CH, d: DF, sp: 0.18 });
    sagoma(F, sc, z0 + QS, rettangolo(2.6, 5.3), { col: LEGNO, d: DF + 0.2 });
    sagoma(F, sc, z0 + QS, rettangolo(0.06, 5.3), { col: '#3e2a1f', d: DF + 0.21 });
    for (const h of [1.8, 3.6]) sagoma(F, sc, z0 + QS + h, rettangolo(2.6, 0.06), { col: '#3e2a1f', d: DF + 0.21 });
    {
      const arco = [];
      for (let k = 0; k <= 10; k++) { const q = (k / 10) * Math.PI; arco.push([2.1 * Math.cos(q), 1.25 * Math.sin(q)]); }
      sagoma(F, sc, z0 + QS + 6.15, [...arco, ...arco.slice().reverse().map(([u, h]) => [u * 0.85, h * 0.7])], { col: PIETRA_CH, d: DF, sp: 0.4 });
      sagoma(F, sc, z0 + QS + 6.15, arco.map(([u, h]) => [u * 0.85, h * 0.7]), { col: PIETRA, d: DF + 0.05 });
      sagoma(F, sc, z0 + QS + 6.4, [[-1.3, 0.3], [-0.6, 0], [0, -0.05], [0.6, 0], [1.3, 0.3], [0.6, 0.15], [0, 0.12], [-0.6, 0.15]], { col: PIETRA_CH, d: DF + 0.1, sp: 0.1 });
    }
    // trabeazione con l'iscrizione nel fregio ("I.B. CARD ROVERO MDCCLXIV": qui solo righe scure)
    lastra(S0 - 0.1, S1 + 0.1, z0 + 11.3, 0.5, DF, DF + 1.2, PIETRA_CH);
    lastra(S0 - 0.1, S1 + 0.1, z0 + 11.8, 0.7, DF, DF + 1.05, PIETRA);
    for (let k = 0; k < 22; k++) sagoma(F, sc - 5.25 + k * 0.5, z0 + 11.98, rettangolo(0.32, 0.34), { col: SCRITTA, d: DF + 1.06 });
    lastra(S0 - 0.35, S1 + 0.35, z0 + 12.5, 0.7, DF, DF + 1.5, PIETRA_CH);

    // secondo ordine: attico, quattro colonne e due paraste, le statue, il finestrone con lo stemma
    lastra(S0, S1, z0 + Q1 - 0.5, Q2 - Q1 + 0.5, -0.3, DF, PIETRA);
    lastra(S0 - 0.05, S1 + 0.05, z0 + Q1, 1.4, DF, DF + 0.45, PIETRA_SC);
    for (const u of [-7.45, 7.45]) {
      lesene(F, z0 + Q1 + 1.4, { da: sc + u, a: sc + u, n: 1, larga: 1.0, alta: 6.4, sp: DF + 0.25, col: PIETRA });
      lastra(sc + u - 0.65, sc + u + 0.65, z0 + 21.0, 0.9, DF, DF + 0.4, PIETRA_CH);
    }
    for (const u of [-5.0, -2.5, 2.5, 5.0]) {
      const [x, y] = P(sc + u, DF + 0.6);
      lastra(sc + u - 0.6, sc + u + 0.6, z0 + Q1 + 1.4, 0.4, DF, DF + 1.2, PIETRA_SC);
      colonna(x, y, z0 + Q1 + 1.8, { r: 0.38, h: 6.0, col: PIETRA_CH, lati: 10 });
      metti(tornio([[0.36, 0], [0.52, 0.4], [0.66, 0.7], [0.66, 0.9], [0.001, 0.9]], 10), PIETRA_CH, x, y, z0 + 20.95, 0, LISCIO);
    }
    for (const u of [-3.75, 3.75]) {
      const [x, y] = P(sc + u, DF + 0.65);
      lastra(sc + u - 0.55, sc + u + 0.55, z0 + Q1 + 1.4, 1.3, DF, DF + 1.1, PIETRA_SC);
      metti(tornio([[0.45, 0], [0.4, 0.6], [0.32, 1.4], [0.4, 2.1], [0.18, 2.35], [0.001, 2.35]], 6), STATUA, x, y, z0 + Q1 + 2.7, 0, LISCIO);
      metti(tornio([[0.12, 0], [0.22, 0.14], [0.2, 0.38], [0.001, 0.5]], 6), STATUA, x, y, z0 + Q1 + 5.05, 0, LISCIO);
      const [xb, yb] = P(sc + u + (u < 0 ? 0.4 : -0.4), DF + 0.8);
      blocco(xb, yb, z0 + Q1 + 3.7, { lu: 0.2, h: 1.0, lv: 0.25, ang: angF, col: STATUA });
    }
    sagoma(F, sc, z0 + Q1 + 1.9, archetto(2.9, 5.0), { col: PIETRA_CH, d: DF, sp: 0.15 });
    sagoma(F, sc, z0 + Q1 + 2.2, archetto(2.2, 4.4), { col: VETRO, d: DF + 0.16 });
    sagoma(F, sc, z0 + Q1 + 2.2, rettangolo(0.06, 4.0), { col: '#7b838c', d: DF + 0.17 });
    for (const h of [1.3, 2.6]) sagoma(F, sc, z0 + Q1 + 2.2 + h, rettangolo(2.2, 0.06), { col: '#7b838c', d: DF + 0.17 });
    disco(F, sc, z0 + Q1 + 7.75, { r: 0.8, col: PIETRA_CH, d: DF, sp: 0.35, tratti: 10 });                         // lo stemma del cardinale
    sagoma(F, sc, z0 + Q1 + 8.3, [[-0.6, 0], [0.6, 0], [0.45, 0.45], [0, 0.6], [-0.45, 0.45]], { col: PIETRA_CH, d: DF + 0.1, sp: 0.3 });
    // trabeazione e timpano, con i vasi a fiamma e la croce
    lastra(S0 - 0.1, S1 + 0.1, z0 + 21.9, 0.45, DF, DF + 0.5, PIETRA_CH);
    lastra(S0 - 0.1, S1 + 0.1, z0 + 22.35, 0.4, DF, DF + 0.3, PIETRA);
    lastra(S0 - 0.4, S1 + 0.4, z0 + 22.75, 0.65, DF, DF + 0.95, PIETRA_CH);
    {
      const Wt = S1 - S0 + 0.8, Ht = QT - Q2;
      sagoma(F, sc, z0 + Q2, [[-Wt / 2 + 0.4, 0], [Wt / 2 - 0.4, 0], [0, Ht - 0.4]], { col: PIETRA, d: -0.3, sp: DF + 0.3 });
      sagoma(F, sc, z0 + Q2 - 0.05, [[-Wt / 2, 0], [0, Ht], [Wt / 2, 0], [Wt / 2 - 0.8, 0], [0, Ht - 0.6], [-Wt / 2 + 0.8, 0]], { col: PIETRA_CH, d: -0.2, sp: DF + 1.1 });
    }
    const vaso = (s, d, z, k = 1) => {
      const [x, y] = P(s, d);
      blocco(x, y, z, { lu: 0.8 * k, h: 0.45 * k, lv: 0.8 * k, ang: angF, col: PIETRA_CH });
      metti(tornio([[0.2 * k, 0], [0.42 * k, 0.3 * k], [0.4 * k, 0.65 * k], [0.18 * k, 0.85 * k], [0.28 * k, 0.95 * k], [0.12 * k, 1.35 * k], [0.001, 1.75 * k]], 6),
        PIETRA_CH, x, y, z + 0.45 * k, 0, LISCIO);
    };
    for (const u of [-7.45, 7.45]) vaso(sc + u, DF + 0.3, z0 + Q2);
    for (const u of [-2.4, 2.4]) vaso(sc + u, DF + 0.4, z0 + Q2 + (QT - Q2) * (1 - 2.4 / ((S1 - S0) / 2 + 0.4)) - 0.1, 0.9);
    vaso(sc, DF + 0.4, z0 + QT - 0.1, 0.9);
    for (const s of [1.0, S0 - 0.5, S1 + 0.5, L - 1.0]) vaso(s, 0.15, z0 + Q1 + 1.05, 0.75);
    {
      const [x, y] = P(sc, DF + 0.3);
      blocco(x, y, z0 + QT + 1.55, { lu: 0.14, h: 2.0, lv: 0.14, ang: angF, col: FERRO });
      blocco(x, y, z0 + QT + 2.8, { lu: 0.9, h: 0.12, lv: 0.14, ang: angF, col: FERRO });
    }

    // ---------- il tamburo ottagonale: intonaco, lesene sugli spigoli, finestre, cornicione
    poligono(pt, z0 - 1.5, zT - 0.7 - (z0 - 1.5), MURO, LISCIO);
    cornice(pt, zT - 0.75, 0.35, 0.18, PIETRA_CH);
    cornice(pt, zT - 0.4, 0.45, 0.45, PIETRA_CH);
    for (const l of lati(pt)) {
      for (const s of [0.3, l.len - 0.3]) {
        const [x, y] = l.p(s, 0.07);
        blocco(x, y, zG - 0.5, { lu: 0.6, h: zT - zG - 0.25, lv: 0.14, ang: l.ang, col: PIETRA_CH });
      }
      sagoma(l, l.len / 2, zG + 0.9, rettangolo(1.6, 2.4), { col: PIETRA_CH, d: 0.05, sp: 0.06 });
      sagoma(l, l.len / 2, zG + 1.1, rettangolo(1.2, 2.0), { col: VETRO, d: 0.12 });
    }

    // ---------- la cupola: otto falde di coppi che salgono curve dai vertici della carta, costole chiare (foto aerea)
    const no = pt.length;
    let rMedio = 0;
    for (const [x, y] of pt) rMedio += Math.hypot(x - tx, y - ty);
    rMedio /= no;
    const RL = 2.35;
    const PROF = [[0, 1.0], [1.4, 0.85], [2.6, 0.66], [3.5, 0.48], [4.0, (RL + 0.2) / rMedio]];
    const zC = zT + 0.05;
    const punto = (k, j) => { const [h, f] = PROF[j]; const [x, y] = pt[k % no]; return [tx + (x - tx) * f, ty + (y - ty) * f, zC + h]; };
    const asse = (p) => [tx, ty, p[2] - 0.5];
    const falde8 = [];
    for (let k = 0; k < no; k++) for (let j = 0; j + 1 < PROF.length; j++) falde8.push(...quad(punto(k, j), punto(k + 1, j), punto(k + 1, j + 1), punto(k, j + 1)));
    superficie(falde8, COPPI, asse);
    const costole = [];
    for (let k = 0; k < no; k++) {
      for (let j = 0; j + 1 < PROF.length; j++) {
        const a = punto(k, j), b = punto(k, j + 1);
        const xa = a[0] - tx, ya = a[1] - ty, la = Math.hypot(xa, ya) || 1, xb = b[0] - tx, yb = b[1] - ty, lb = Math.hypot(xb, yb) || 1;
        const ox = -ya / la * 0.17, oy = xa / la * 0.17;
        const ca = [a[0] + xa / la * 0.05, a[1] + ya / la * 0.05, a[2] + 0.15], cb = [b[0] + xb / lb * 0.05, b[1] + yb / lb * 0.05, b[2] + 0.15];
        costole.push(...quad([a[0] - ox, a[1] - oy, a[2]], [b[0] - ox, b[1] - oy, b[2]], cb, ca));
        costole.push(...quad([b[0] + ox, b[1] + oy, b[2]], [a[0] + ox, a[1] + oy, a[2]], ca, cb));
      }
    }
    superficie(costole, COSTOLA, asse, LISCIO);
    // lanterna tonda e larga (foto aerea): collare, tamburino con otto finestre, cornice, cupolino di piombo, palla e croce
    const zL = zC + PROF[PROF.length - 1][0] - 0.1;
    metti(tornio([[RL + 0.3, 0], [RL + 0.3, 0.35], [RL, 0.45]], 16), PIETRA_CH, tx, ty, zL, 0, LISCIO);
    metti(tornio([[RL, 0], [RL, 2.6]], 16), LANTERNA, tx, ty, zL + 0.4, 0, LISCIO);
    for (let k = 0; k < 8; k++) {
      const q = (k / 8) * 2 * Math.PI + 0.2;
      const l = lato([tx + RL * Math.cos(q - 0.04), ty + RL * Math.sin(q - 0.04)], [tx + RL * Math.cos(q + 0.04), ty + RL * Math.sin(q + 0.04)]);
      sagoma(l, l.len / 2, zL + 0.8, archetto(0.75, 1.75), { col: BUIO, d: 0.05 });
    }
    metti(tornio([[RL, 0], [RL + 0.3, 0.15], [RL + 0.3, 0.42], [RL - 0.1, 0.48]], 16), PIETRA_CH, tx, ty, zL + 3.0, 0, LISCIO);
    metti(tornio([[RL - 0.1, 0], [RL - 0.4, 0.55], [1.4, 1.1], [0.5, 1.5], [0.18, 1.58]], 16), PIOMBO, tx, ty, zL + 3.45, 0, LISCIO);
    metti(tornio([[0.16, 0], [0.28, 0.14], [0.28, 0.36], [0.001, 0.55]], 6), PIETRA_CH, tx, ty, zL + 5.0, 0, LISCIO);
    blocco(tx, ty, zL + 5.45, { lu: 0.12, h: 1.5, lv: 0.12, ang: angF, col: FERRO });
    blocco(tx, ty, zL + 6.35, { lu: 0.75, h: 0.1, lv: 0.12, ang: angF, col: FERRO });

    // ---------- campanile (nessuna foto: forma stimata, gronda della carta): intonaco, cornici, cella con un arco per lato, tetto a piramide
    const pk = giro(anello(camp.e));
    let kx = 0, ky = 0;
    for (const [x, y] of pk) { kx += x; ky += y; }
    kx /= pk.length; ky /= pk.length;
    poligono(pk, z0 - 1, zK - 0.8 - (z0 - 1), MURO, LISCIO);
    cornice(pk, zG + 0.3, 0.35, 0.12, PIETRA_CH);
    cornice(pk, zK - 1.1, 0.4, 0.16, PIETRA_CH);
    cornice(pk, zK - 0.8, 0.6, 0.42, PIETRA_CH);
    for (const l of lati(pk)) {
      for (const s of [0.35, l.len - 0.35]) {
        const [x, y] = l.p(s, 0.06);
        blocco(x, y, zG - 1, { lu: 0.7, h: zK - zG, lv: 0.12, ang: l.ang, col: PIETRA_CH });
      }
      sagoma(l, l.len / 2, zK - 5.4, archetto(2.0, 3.9), { col: PIETRA_CH, d: 0.05, sp: 0.06 });
      sagoma(l, l.len / 2, zK - 5.25, archetto(1.45, 3.5), { col: BUIO, d: 0.12 });
    }
    {
      const base = allarga(pk, 0.4), zt = zK - 0.2, ht = 2.4, cima = [kx, ky, zt + ht];
      const falda = [];
      for (let k = 0; k < base.length; k++) {
        const a = base[k], b = base[(k + 1) % base.length];
        falda.push([[a[0], a[1], zt], [b[0], b[1], zt], cima]);
      }
      superficie(falda, COPPI, () => [kx, ky, zt - 1]);
      metti(tornio([[0.18, 0], [0.3, 0.15], [0.3, 0.38], [0.001, 0.55]], 6), PIETRA_CH, kx, ky, cima[2] - 0.1, 0, LISCIO);
      blocco(kx, ky, cima[2] + 0.4, { lu: 0.08, h: 1.0, lv: 0.08, ang: angF, col: FERRO });
    }
  },
};
