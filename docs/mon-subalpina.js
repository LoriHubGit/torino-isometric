// Galleria Subalpina (Galleria dell'Industria Subalpina), Pietro Carrera 1873-1874: la galleria coperta di ferro e vetro
// tra Piazza Castello e Via Cesare Battisti (davanti a Piazza Carlo Alberto).
//
// COSA FA PARTE DELLA GALLERIA (dedotto, vedi ricerca/misure/subalpina.md): nella carta del Comune la sala è un vuoto
// in mezzo all'isolato, largo 11,5 m e lungo 45 m, con due strisce strette ai lati (1,6 m a est, alta 16,5 m;
// 1,5-2,3 m a ovest, alta 9,7 m). Il passaggio pedonale coperto di OpenStreetMap corre proprio lì dentro, da un capo
// all'altro. Si nascondono le due strisce e si rifanno: le strisce, il volume della sala fino all'imposta della volta,
// e la volta di vetro con le costole di ferro. I palazzi intorno (più alti, 23 m) restano quelli della carta.
//
// MISURE
// Verificate: pianta della sala e delle strisce, gronde delle strisce (carta tecnica del Comune, 13/11/2026);
//   sala 50 x 14 m, alta circa 18 m, ballatoio tutto intorno, copertura a volta di ferro battuto e vetro
//   (it.wikipedia "Galleria Subalpina", 13/11/2026). Percorso coperto: OpenStreetMap, via "Galleria dell'Industria Subalpina".
// Dedotte: chiave della volta a 18 m dal pavimento (Wikipedia); larghezza della volta = il vuoto della carta (11,5 m);
//   forma vista dall'alto (volta lunga, chiara in cima, testate smussate): foto aerea 2023 del Comune.
// Stima (dalle foto dell'interno su Commons, "Torino_Galleria_Subalpina_September_2015" e "Galleria_Subalpina"):
//   imposta della volta a 14 m, profilo a spicchi, testate a padiglione lunghe 4,5 m, costole ogni 3 m circa, colori.
import { suolo, gronda } from './mon-comuni.js';

const VETRO = '#7f9ea7', VETRO_ALTO = '#a5bfc4', RIFLESSO = '#c4d6d8', FERRO = '#4a5257', INTONACO = '#d8ccb4',
  LAMIERA = '#8a8f90', TERRAZZINO = '#b9b4a6';

export default {
  nome: 'Galleria Subalpina',
  costruisci(t) {
    const { pezzoVicino, anello, nascosti, poligono, cornice, metti, triangoli } = t;

    // ---------- le due strisce della carta ai lati della sala
    const est = pezzoVicino(695.78, 1300.37);   // striscia est, 16,5 m
    const ovest = pezzoVicino(684.89, 1299.89); // striscia ovest, 9,7 m
    if (!est || !ovest || est.d > 1 || ovest.d > 1) return false;
    if (Math.abs(est.e.g - est.e.b - 16.5) > 1.5 || Math.abs(ovest.e.g - ovest.e.b - 9.7) > 1.5) return false;
    nascosti.add(est.i);
    nascosti.add(ovest.i);

    const z0 = suolo(t, est.e);
    const zImp = z0 + 13.5, zChiave = z0 + 17.5;                            // 14 e 18 m dal pavimento

    // ---------- le strisce: rifatte uguali, con il tetto piano
    for (const p of [est, ovest]) {
      const giro = anello(p.e), zG = gronda(t, p.e);
      poligono(giro, z0 - 1.5, zG - z0 + 1.5, INTONACO);
      poligono(giro, zG, 0.08, p === est ? LAMIERA : TERRAZZINO);
      cornice(giro, zG - 0.35, 0.3, 0.12, '#c4b89f');
    }
    // ---------- il volume della sala fino all'imposta della volta (dentro non si vede: il vetro qui è opaco)
    // contorno: i lati interni delle due strisce e i muri dei palazzi ai due capi (carta)
    const SALA = [[685.3, 1278.0], [706.1, 1316.3], [706.1, 1317.3], [700.9, 1320.3], [701.8, 1322.1], [698.8, 1323.6], [698.0, 1322.1],
      [696.2, 1322.4], [675.5, 1284.0], [675.7, 1282.8], [680.3, 1280.1], [679.7, 1278.9], [682.7, 1277.3], [683.4, 1278.5]];
    poligono(SALA, z0 - 1.5, zImp - z0 + 1.5, INTONACO);
    cornice(SALA, zImp - 0.4, 0.4, 0.15, '#c4b89f');

    // ---------- la volta. Asse: la media dei due lati interni della sala; u lungo la sala verso Piazza Castello, v verso ovest
    const dE = [706.1 - 685.3, 1316.3 - 1278.0], dO = [696.2 - 675.5, 1322.4 - 1284.0];
    const lE = Math.hypot(...dE), lO = Math.hypot(...dO);
    const U = [(dE[0] / lE + dO[0] / lO) / 2, (dE[1] / lE + dO[1] / lO) / 2];
    { const n = Math.hypot(...U); U[0] /= n; U[1] /= n; }
    const V = [-U[1], U[0]];
    const E0 = [685.3, 1278.0];
    const LARGA = (675.5 - E0[0]) * V[0] + (1284.0 - E0[1]) * V[1];       // 11,5 m tra i due lati interni
    const P = (u, v, z) => [E0[0] + U[0] * u + V[0] * v, E0[1] + U[1] * u + V[1] * v, z];
    const U0 = 0.3, U1 = 44.5, TESTA = 4.5;                                // dove la volta tocca i muri ai capi; testate
    // profilo a spicchi da un lato all'altro: [v, quota sopra l'imposta] (stima dalle foto dell'interno)
    const h = zChiave - zImp, w = LARGA;
    const PROF = [[0, 0], [0.09 * w, 0.42 * h], [0.24 * w, 0.78 * h], [0.38 * w, 0.96 * h], [0.5 * w, h],
      [0.62 * w, 0.96 * h], [0.76 * w, 0.78 * h], [0.91 * w, 0.42 * h], [w, 0]];
    const X0 = 700, Y0 = 1300;
    // di notte il vetro è illuminato da dentro (11/12): `forza` per i vetri, niente per il ferro
    function falda(punti, col, forza = 0) {   // punti [x, y, z] assoluti, convessa: girata in senso antiorario visto da sopra
      let area = 0;
      punti.forEach((p, k) => { const q = punti[(k + 1) % punti.length]; area += p[0] * q[1] - q[0] * p[1]; });
      if (area < 0) punti = punti.slice().reverse();
      const v = [];
      for (let k = 1; k + 1 < punti.length; k++) for (const p of [punti[0], punti[k], punti[k + 1]]) v.push(p[0] - X0, p[2], Y0 - p[1]);
      metti(triangoli(v), col, X0, Y0, 0, 0, forza ? { dentro: forza } : null);
    }
    // la parte dritta: un vetro per campata e per spicchio, alcuni più chiari (il cielo riflesso)
    const ua = U0 + TESTA, ub = U1 - TESTA, nC = Math.round((ub - ua) / 3.0), passo = (ub - ua) / nC;
    const caso = (a, b) => Math.abs(Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;
    for (let c = 0; c < nC; c++) {
      const u0 = ua + c * passo, u1 = u0 + passo;
      for (let k = 0; k + 1 < PROF.length; k++) {
        const [va, ha] = PROF[k], [vb, hb] = PROF[k + 1];
        const alto = k === 3 || k === 4;
        const col = caso(c, k) > 0.8 ? RIFLESSO : alto ? VETRO_ALTO : VETRO;
        falda([P(u0, va, zImp + ha), P(u0, vb, zImp + hb), P(u1, vb, zImp + hb), P(u1, va, zImp + ha)], col, alto ? 0.36 : 0.62);
      }
    }
    // le testate a padiglione: dagli spicchi della volta ai due angoli del muro di testa, all'imposta
    for (const [uV, uM] of [[ua, U0], [ub, U1]]) {
      const sx = P(uM, 0, zImp), dx = P(uM, w, zImp);
      for (let k = 0; k + 1 < PROF.length; k++) {
        const [va, ha] = PROF[k], [vb, hb] = PROF[k + 1];
        const angolo = k < 4 ? sx : dx;
        falda([P(uV, va, zImp + ha), P(uV, vb, zImp + hb), angolo], k === 3 || k === 4 ? VETRO_ALTO : VETRO, k === 3 || k === 4 ? 0.36 : 0.62);
      }
      falda([sx, dx, P(uV, w / 2, zChiave)], VETRO, 0.62);
    }
    // costole di ferro: archi trasversali a ogni campata, 6 cm sopra il vetro
    const SU = 0.06, MEZZA = 0.16;
    for (let c = 0; c <= nC; c++) {
      const u = ua + c * passo;
      for (let k = 0; k + 1 < PROF.length; k++) {
        const [va, ha] = PROF[k], [vb, hb] = PROF[k + 1];
        falda([P(u - MEZZA, va, zImp + ha + SU), P(u - MEZZA, vb, zImp + hb + SU), P(u + MEZZA, vb, zImp + hb + SU), P(u + MEZZA, va, zImp + ha + SU)], FERRO);
      }
    }
    // costole lungo la volta (a ogni piega) e il colmo, fino alle testate
    for (let k = 1; k + 1 < PROF.length; k++) {
      const [v, hh] = PROF[k], mz = k === 4 ? 0.22 : MEZZA, alza = hh + SU + 0.01;
      falda([P(ua, v - mz, zImp + alza), P(ub, v - mz, zImp + alza), P(ub, v + mz, zImp + alza), P(ua, v + mz, zImp + alza)], FERRO);
    }
    // le gronde di lamiera lungo i due lati, dove la volta posa sui muri
    for (const v of [0, w]) {
      const d = v === 0 ? 1 : -1;
      falda([P(U0, v - d * 0.25, zImp + 0.05), P(U1, v - d * 0.25, zImp + 0.05), P(U1, v + d * 0.35, zImp + 0.12), P(U0, v + d * 0.35, zImp + 0.12)], FERRO);
    }
  },
};
