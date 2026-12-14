// Le torri del Parco Dora, costruite a mano il 10/12/2026: le quattro torri di evaporazione dell'edificio di trattamento
// acque delle ex Ferriere (acciaieria Vitali) e la torre di raffreddamento Michelin. Stanno a circa 200 e 450 m dalla tettoia
// dello Strippaggio (web/mon-parcodora.js): per questo sono due luoghi a parte, ognuno col suo spillo.
// Quadrato q_394910_4993205; coordinate in metri dal suo angolo sud-ovest. Misure e fonti: ricerca/misure/torridora.md.
//
// VERIFICATO: pianta e gronda dell'edificio = pezzo "industriale" della carta del Comune (51,9 x 14,8 m, ruotato di -11,7 gradi);
//  quattro bocche tonde sul tetto = foto aeree del Comune 2018 e 2023; Michelin alta circa 30 m, diametro massimo 21,6 m e minimo
//  12 m, vasca tonda alla base (MuseoTorino); posizione della Michelin = foto aeree 2018 e 2023; colori dei quattro cilindri
//  (boccale di birra, verde, bianco, arancione) = it.wikipedia "Parco Dora" e foto Commons.
// DEDOTTO (misurato sulle foto): centri delle quattro torri sulla mezzeria dell'edificio ogni 13 m, raggio 4,85 m in cima;
//  altezza sopra il tetto circa 5,3 m; profilo della Michelin; gambe incrociate alte circa 3 m.
// STIMA: collare e colletto delle torri, griglia dentro le bocche, disegno semplificato del murale (arcobaleno e cappelli),
//  finestre basse sul fronte, tinte, bordo della vasca.
// NON FATTO: le vasche di decantazione a sud dell'edificio (restano il disegno del suolo), la scaletta della Michelin.
import { } from './mon-comuni.js';

const CEMENTO = '#9c978c', CEMENTO_CH = '#b0aba0', VANO = '#3a3b3a', BUIO = '#33332f', GRIGLIA = '#8d877a';

// barra a sezione quadrata tra due punti (x, y mappa, z scena)
const barra = (v, p0, p1, s) => {
  // coordinate locali del pezzo messo nell'origine (ox, oy): x = est, y = alto, z = -nord
  const d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const len = Math.hypot(...d) || 1;
  let a = [d[2], 0, -d[0]];
  const la = Math.hypot(...a);
  a = la > 1e-6 ? a.map((k) => (k / la) * s / 2) : [s / 2, 0, 0];
  const b = [(d[1] * a[2] - d[2] * a[1]) / len, (d[2] * a[0] - d[0] * a[2]) / len, (d[0] * a[1] - d[1] * a[0]) / len];
  const E = (p, i, j) => [p[0] + a[0] * i + b[0] * j, p[1] + a[1] * i + b[1] * j, p[2] + a[2] * i + b[2] * j];
  const C = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let k = 0; k < 4; k++) {
    const [i, j] = C[k], [m, n] = C[(k + 1) % 4];
    v.push(...E(p0, i, j), ...E(p1, i, j), ...E(p1, m, n), ...E(p0, i, j), ...E(p1, m, n), ...E(p0, m, n));
  }
};

// ------------------------------------------------------------ le quattro torri di evaporazione
export const TORRI_DORA = {
  nome: 'Torri di evaporazione (Parco Dora)',
  quadrato: 'q_394910_4993205',
  costruisci(t) {
    const { pezzoVicino, nascosti, metti, tornio, quota, zMin, lato, sagoma, rettangolo, blocco, triangoli, LISCIO } = t;
    const p = pezzoVicino(119.0, 998.5);
    if (!p || p.d > 4 || p.e.d !== 'industriale') return false;
    nascosti.add(p.i);

    const O = [93.55, 1003.75];                       // mezzo del lato ovest dell'edificio
    const ang = Math.atan2(993.2 - O[1], 144.35 - O[0]);
    const U = [Math.cos(ang), Math.sin(ang)], V = [-U[1], U[0]];
    const P = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
    const LU = 51.9, LV = 14.8;
    const [cx, cy] = P(LU / 2, 0);
    const zt = quota(cx, cy);
    const ZD = p.e.g - zMin;                          // tetto dell'edificio (gronda della carta)

    // ---------- edificio di cemento, orlo del tetto
    blocco(cx, cy, zt - 1.2, { lu: LU, h: ZD - (zt - 1.2), lv: LV, ang, col: CEMENTO });
    for (const v of [-LV / 2 + 0.2, LV / 2 - 0.2]) { const [x, y] = P(LU / 2, v); blocco(x, y, ZD, { lu: LU, h: 0.5, lv: 0.4, ang, col: CEMENTO_CH }); }
    for (const u of [0.2, LU - 0.2]) { const [x, y] = P(u, 0); blocco(x, y, ZD, { lu: 0.4, h: 0.5, lv: LV, ang, col: CEMENTO_CH }); }

    // ---------- i due fronti: fascia bassa di aperture scure
    const sud = lato(P(0, -LV / 2), P(LU, -LV / 2)), nord = lato(P(LU, LV / 2), P(0, LV / 2));
    for (const l of [sud, nord]) for (let s = 1.6; s < LU - 1; s += 2.6) sagoma(l, s, zt + 0.5, rettangolo(1.6, 2.0), { col: VANO, d: 0.06 });

    // ---------- murale sul fronte sud: cappelli (parte bassa di tre torri) e nastro arcobaleno
    const TORRI = [7.1, 20.1, 33.2, 46.2];
    const COLORI = ['#2c2b2e', '#6fae3f', '#d8d5cc', '#cc8430'];
    const HZ = ZD - zt;                                // altezza del muro
    TORRI.forEach((u, k) => {
      const col = COLORI[k];
      sagoma(sud, u, zt + HZ * 0.42, rettangolo(k ? 7.4 : 6.6, HZ * 0.58), { col, d: 0.07 });
      if (!k) {                                        // il boccale: manico e croce celtica
        sagoma(sud, u + 3.8, zt + HZ * 0.55, rettangolo(0.9, 3.0), { col: '#c9c4b6', d: 0.08 });
        sagoma(sud, u, zt + HZ * 0.56, rettangolo(0.6, 3.2), { col: '#c9a23c', d: 0.10 });
        sagoma(sud, u, zt + HZ * 0.74, rettangolo(2.2, 0.6), { col: '#c9a23c', d: 0.10 });
        return;
      }
      sagoma(sud, u, zt + HZ * 0.34, rettangolo(10.4, 1.1), { col, d: 0.09 });          // tesa del cappello
      sagoma(sud, u, zt + HZ * 0.43, rettangolo(7.4, 1.7), { col: '#2c2b2e', d: 0.10 }); // nastro
      sagoma(sud, u, zt + HZ * 0.425, rettangolo(2.2, 1.9), { col: '#e0b23a', d: 0.11 }); // fibbia
      sagoma(sud, u, zt + HZ * 0.455, rettangolo(1.1, 1.0), { col: '#2c2b2e', d: 0.12 });
    });
    const ARCO = ['#c8403a', '#e08a30', '#e4c93c', '#4f9a4a', '#3f6fb4'];
    const onda = (s) => zt + HZ * (0.66 + 0.17 * Math.sin(s * 0.31 + 0.6));
    ARCO.forEach((col, i) => {
      for (let s = 0.4; s < LU - 0.6; s += 1.6) {
        const a = onda(s) - i * 0.46, b = onda(s + 1.6) - i * 0.46;
        sagoma(sud, s, 0, [[0, a], [1.65, b], [1.65, b + 0.48], [0, a + 0.48]], { col, d: 0.14 });
      }
    });

    // ---------- le quattro torri sul tetto
    TORRI.forEach((u, k) => {
      const [x, y] = P(u, 0);
      const col = k ? COLORI[k] : '#d6d2c8';           // la prima: schiuma bianca sopra, nero sotto
      const basso = k ? COLORI[k] : '#2c2b2e';
      metti(tornio([[4.25, 0], [4.25, 1.15]], 20), basso, x, y, ZD, 0, LISCIO);
      metti(tornio([[4.55, 1.15], [4.55, 1.45], [4.3, 1.45]], 20), k ? col : '#2c2b2e', x, y, ZD, 0, LISCIO);
      if (k) metti(tornio([[4.3, 1.45], [4.85, 5.3]], 20), col, x, y, ZD, 0, LISCIO);
      else {
        metti(tornio([[4.3, 1.45], [4.5, 2.9]], 20), basso, x, y, ZD, 0, LISCIO);
        metti(tornio([[4.5, 2.9], [4.85, 5.3]], 20), col, x, y, ZD, 0, LISCIO);
      }
      metti(tornio([[4.85, 5.3], [4.5, 5.3], [4.2, 3.2]], 20), '#c2b99f', x, y, ZD, 0, LISCIO);   // orlo e interno alto
      metti(tornio([[4.2, 3.2], [0.001, 3.2]], 20), BUIO, x, y, ZD, 0, LISCIO);                   // fondo buio
      const v = [];                                    // griglia di travi dentro la bocca
      for (const d of [-2.4, -0.8, 0.8, 2.4]) {
        const h = Math.sqrt(4.2 * 4.2 - d * d);
        barra(v, [U[0] * d - V[0] * h, 0, -(U[1] * d - V[1] * h)], [U[0] * d + V[0] * h, 0, -(U[1] * d + V[1] * h)], 0.28);
        barra(v, [V[0] * d - U[0] * h, 0, -(V[1] * d - U[1] * h)], [V[0] * d + U[0] * h, 0, -(V[1] * d + U[1] * h)], 0.28);
      }
      metti(triangoli(v), GRIGLIA, x, y, ZD + 3.6, 0, LISCIO);
    });
  },
};

// ------------------------------------------------------------ la torre di raffreddamento Michelin
export const TORRE_MICHELIN = {
  nome: 'Torre di raffreddamento Michelin',
  quadrato: 'q_394910_4993205',
  costruisci(t) {
    const { metti, tornio, quota, triangoli, LISCIO } = t;
    const cx = 23.5, y0 = 561.0;                       // foto aeree del Comune: UTM 394933,5 E, 4993766 N
    let zb = Infinity, za = -Infinity;
    for (let k = 0; k < 16; k++) {
      const q = quota(cx + 11.8 * Math.cos((k * Math.PI) / 8), y0 + 11.8 * Math.sin((k * Math.PI) / 8));
      if (q < zb) zb = q;
      if (q > za) za = q;
    }
    if (!isFinite(zb)) return false;
    const ZA = za + 0.12;                              // acqua nella vasca
    const LATI = 28;

    // ---------- vasca tonda: bordo e acqua scura
    metti(tornio([[12.2, 0], [12.2, ZA + 0.55 - (zb - 0.4)], [11.5, ZA + 0.55 - (zb - 0.4)], [11.5, ZA - (zb - 0.4)]], LATI), '#a7a297', cx, y0, zb - 0.4, 0, LISCIO);
    metti(tornio([[11.5, 0], [0.001, 0]], LATI), '#2f3a3b', cx, y0, ZA, 0, LISCIO);

    // ---------- gambe incrociate sotto il guscio
    const HG = 3.2, v = [];
    const n = 28;
    for (let k = 0; k < n; k++) {
      const a = (k * 2 * Math.PI) / n, b = ((k + 0.5) * 2 * Math.PI) / n, c = ((k + 1) * 2 * Math.PI) / n;
      const basso = (ag) => [10.8 * Math.cos(ag), 0, -10.8 * Math.sin(ag)];
      const alto = [10.0 * Math.cos(b), HG, -10.0 * Math.sin(b)];
      barra(v, basso(a), alto, 0.42);
      barra(v, basso(c), alto, 0.42);
    }
    metti(triangoli(v), '#6d675c', cx, y0, ZA, 0, LISCIO);
    metti(tornio([[8.6, 0], [8.6, HG]], LATI), BUIO, cx, y0, ZA, 0, LISCIO);   // i listelli all'interno, in ombra

    // ---------- il guscio a iperboloide (raggio, quota sopra l'acqua), di un colore solo (con due toni uscivano strisce)
    const PROFILO = [[10.2, 3.2], [9.1, 6.4], [8.1, 9.8], [7.25, 13.5], [6.55, 17.4], [6.1, 21.0], [6.0, 23.4], [6.2, 26.6], [6.6, 29.6]];
    metti(tornio(PROFILO, LATI), '#c4beb1', cx, y0, ZA, 0, LISCIO);
    metti(tornio([[10.35, 3.0], [10.35, 3.5], [10.05, 3.5]], LATI), '#8f897d', cx, y0, ZA, 0, LISCIO);          // trave di base
    metti(tornio([[6.6, 29.6], [6.85, 29.6], [6.85, 30.2], [6.3, 30.2]], LATI), '#8f897d', cx, y0, ZA, 0, LISCIO); // orlo
    // interno scuro
    metti(tornio([[6.3, 30.2], [5.75, 22.0], [6.6, 15.0]], LATI), '#4a4841', cx, y0, ZA, 0, LISCIO);
    metti(tornio([[6.6, 15.0], [0.001, 15.0]], LATI), BUIO, cx, y0, ZA, 0, LISCIO);
  },
};

export default TORRI_DORA;
