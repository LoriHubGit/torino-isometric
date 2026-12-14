// Torino Esposizioni (corso Massimo d'Azeglio, Valentino), 05/12/2026 notte. Salone B di Pier Luigi Nervi (1948, volta ondulata a
// nervature, abside a semicupola), Salone C (1950, tetto a padiglione su quattro arconi), corpo d'ingresso razionalista.
// Quadrato q_395910_4988205 (il salone B sta qui: pezzo "TORINO ESPOSIZIONI", centro y 998). Coordinate: metri dall'angolo sud-ovest.
// Il corpo d'ingresso e la rotonda stanno nel quadrato a nord (q_395910_4989205, y - 1000): qui si costruiscono con y + 1000 e
// il secondo oggetto esportato (ESPOSIZIONI_NORD) nasconde solo i pezzi della carta, come mon-villaregina-sud.js. Misure: ricerca/misure/esposizioni.md.
//
// VERIFICATO (carta tecnica, letta 05/12/2026): salone B = pezzi 320 + 109 (+ abside 417/424), rettangolo ruotato (lati 61,5 e -28,5 gradi)
//   di 112,6 x 79 m, gronda 15,1 m sopra il suolo (abside 14,3 m); salone C = pezzi 200/277/282, 50,4 x 65,5 m, tre gradini 12,4 / 13,4 / 14,0 m.
// VERIFICATO (fonti web 05/12/2026: MuseoTorino, openhousetorino, ingenio): Salone B di Nervi 1947-48, copertura in ferrocemento prefabbricato,
//   semicupola absidale a nervature; Salone C 1950, 50x60 m circa, volta a padiglione su quattro arconi.
// DEDOTTO: la quota della carta e' il colmo (come nel Palazzo del Lavoro); la volta e' una botte con la curva lungo la larghezza (v) e
//   ondulata lungo la lunghezza (u); il centro dell'abside viene da un cerchio passato sui punti della carta (raggio circa 30 m).
// STIMA: quota d'imposta della botte 6 m, profondita' delle onde 0,9 m e passo 5,6 m, nervature dell'abside (18 sul giro), vetrate,
//   colori, corpo d'ingresso (muro bianco, fascia di finestre, torretta di 4 x 4 m alta 7 m: nessuna foto guardata, tempo contato).
import { suolo, gronda } from './mon-comuni.js';

// 09/12/2026: volta e ingresso grigi come nella foto vera (Commons, guardata 08/12): prima crema-giallo
const CEMENTO = '#b7b9b8', CEMENTO_O = '#9c9fa0', MURO = '#d9d1bd', VETRO = '#566a73', PAVIM = '#aaa89f', INTONACO = '#cdcbc4',
  FASCIA = '#8c8f93', TETTO_C = '#a9a69b', BASEC = '#cfc7b3';

const O = [238.9, 996.9], U = [0.878, -0.478], V = [0.478, 0.878];
const ANG = Math.atan2(U[1], U[0]);
const P = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
const rett = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];       // antioraria
const W = (u, v, h) => [U[0] * u + V[0] * v, h, -(U[1] * u + V[1] * v)];             // punto locale della maglia (x, h, z = -y) rispetto a O

// pezzi del corpo d'ingresso (carta, quadrato nord, 25/11/2026): anello, suolo, gronda; y + 1000 nella scena del quadrato sud
const INGRESSO = [
  { c: [278.4, 79.0], b: 231.76, g: 240.70, r: [[268.8, 91.0], [270.1, 90.2], [264.7, 80.2], [263.4, 80.9], [260.2, 75.0], [283.4, 62.5], [286.3, 67.9], [287.0, 67.6], [292.8, 78.5], [292.2, 78.8], [295.1, 84.2], [272.0, 96.9]] },
  { c: [288.6, 92.3], b: 231.87, g: 240.43, r: [[276.8, 94.0], [296.6, 83.4], [300.5, 90.6], [280.7, 101.2]] },
  { c: [288.0, 104.1], b: 231.98, g: 240.49, r: [[280.7, 101.2], [289.5, 96.5], [295.2, 107.1], [286.4, 111.8]] },
  { c: [304.3, 83.4], b: 231.82, g: 237.52, r: [[309.3, 89.9], [301.3, 90.2], [300.5, 90.6], [296.6, 83.4], [308.2, 77.2], [311.4, 83.1]] },
  { c: [304.0, 99.2], b: 231.92, g: 242.25, r: [[316.3, 95.5], [312.6, 97.5], [312.4, 105.0], [307.6, 108.6], [301.3, 107.4], [299.0, 104.8], [295.2, 107.1], [289.5, 96.5], [305.0, 89.4], [309.4, 89.8]] },
  { c: [306.0, 105.0], b: 231.99, g: 237.75, r: [[317.5, 103.5], [313.9, 109.9], [305.5, 113.2], [298.7, 110.9], [295.2, 107.1], [299.0, 104.8], [304.7, 108.8], [310.5, 107.2], [313.4, 101.7], [312.6, 97.5], [316.3, 95.5]], tonda: true },
];

// secondo oggetto: nasconde nel quadrato nord i pezzi dell'ingresso (costruiti dal primo). Torna false: niente geometria, niente secondo spillo.
export const ESPOSIZIONI_NORD = {
  nome: 'Torino Esposizioni (ingresso)',
  quadrato: 'q_395910_4989205',
  costruisci(t) {
    for (const s of INGRESSO) {
      const p = t.pezzoVicino(s.c[0], s.c[1]);
      if (p && p.d < 3 && Math.abs(p.e.g - s.g) < 0.3) t.nascosti.add(p.i);
    }
    return false;
  },
};

export default {
  nome: 'Torino Esposizioni',
  quadrato: 'q_395910_4988205',
  costruisci(t) {
    const { pezzoVicino, nascosti, poligono, lati, finestre, lesene, padiglione, blocco, metti, triangoli, anello, LISCIO } = t;

    // ---------- pezzi della carta, con controllo
    // cerco il pezzo per quota di gronda e centro (piu' pezzi hanno lo stesso centro: la quota li distingue)
    const cerca = (x, y, g) => {
      let best = null;
      t.edifici.forEach((e, i) => {
        if (Math.abs(e.g - g) > 0.05) return;
        const a = anello(e); let cx = 0, cy = 0;
        for (const [px, py] of a) { cx += px; cy += py; }
        const d = Math.hypot(cx / a.length - x, cy / a.length - y);
        if (d < 12 && (!best || d < best.d)) best = { d, e, i };
      });
      return best;
    };
    const pB = cerca(304, 998, 243.06), pS = cerca(304, 956, 242.62), pA = cerca(370, 964, 241.79), pA2 = cerca(367, 964, 241.81);
    const pC1 = cerca(334, 899, 239.95), pC2 = cerca(334, 899, 241.35), pC3 = cerca(334, 899, 242.05);
    if (!pB || !pS || !pA || !pA2) return false;
    if (!/ESPOSIZIONI/i.test(pB.e.n || '')) return false;
    const zb = suolo(t, pB.e), H = gronda(t, pB.e) - zb;                 // colmo della volta: carta
    if (H < 10 || H > 22) return false;
    const Hap = gronda(t, pA.e) - suolo(t, pA.e);                         // colmo dell'abside: carta (14,3 m)
    for (const p of [pB, pS, pA, pA2, pC1, pC2, pC3]) if (p) nascosti.add(p.i);

    // ---------- il salone B: rettangolo u 0..LU, v V0..V1 (carta: 112,6 x 79 m)
    const LU = 112.6, V0 = -15.7, V1 = 63.3, vm = (V0 + V1) / 2, hw = (V1 - V0) / 2;
    const HS = 6.0;                                                       // quota d'imposta della botte: stima
    poligono(t.allarga(rett(0, LU, V0, V1), 0.4), zb - 1.5, 1.7, PAVIM, LISCIO);
    poligono(rett(0, LU, V0, V1), zb - 0.5, HS + 0.5, MURO, { conci: 1.2 });
    // finestre lungo i due lati lunghi
    {
      const L = lati(rett(0, LU, V0, V1));
      for (const k of [0, 2]) {
        finestre(L[k], zb + 1.6, { n: 20, larga: 2.4, alta: 3.2, margine: 0.4, telaio: CEMENTO });
        lesene(L[k], zb + 0.2, { n: 2, larga: 0.9, alta: HS - 0.2, sp: 0.3, col: CEMENTO });
      }
    }

    // ---------- la volta ondulata (botte con curva lungo v, onde lungo u): sempre in discesa dal colmo ai bordi
    const PER = LU / 20, ONDA = 0.9;
    const alto = (u, v) => { const w = (v - vm) / hw, q = 1 - w * w; return HS + (H - HS) * q - ONDA * 0.5 * (1 - Math.cos((2 * Math.PI * u) / PER)) * q; };
    const tri = (arr, a, b, c, vogl) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      if (nx * vogl[0] + ny * vogl[1] + nz * vogl[2] >= 0) arr.push(...a, ...b, ...c); else arr.push(...a, ...c, ...b);
    };
    const NU = 80, NV = 18, vault = [], rib = [];
    for (let i = 0; i < NU; i++) {
      for (let j = 0; j < NV; j++) {
        const u0 = (i * LU) / NU, u1 = ((i + 1) * LU) / NU, v0 = V0 + (j * (V1 - V0)) / NV, v1 = V0 + ((j + 1) * (V1 - V0)) / NV;
        const a = W(u0, v0, alto(u0, v0)), b = W(u1, v0, alto(u1, v0)), c = W(u1, v1, alto(u1, v1)), d = W(u0, v1, alto(u0, v1));
        tri(vault, a, b, c, [0, 1, 0]); tri(vault, a, c, d, [0, 1, 0]);
      }
    }
    metti(triangoli(vault), CEMENTO, O[0], O[1], zb, 0, LISCIO);
    // pareti di testa (u = 0 e u = LU): riempiono la curva della botte; al centro la vetrata
    for (const uu of [0, LU]) {
      const out = [uu === 0 ? -U[0] : U[0], 0, uu === 0 ? U[1] : -U[1]], wall = [], glass = [];
      for (let j = 0; j < NV; j++) {
        const v0 = V0 + (j * (V1 - V0)) / NV, v1 = V0 + ((j + 1) * (V1 - V0)) / NV;
        const a = W(uu, v0, HS), b = W(uu, v1, HS), c = W(uu, v1, alto(uu, v1)), d = W(uu, v0, alto(uu, v0));
        tri(wall, a, b, c, out); tri(wall, a, c, d, out);
        const f0 = (v0 - vm) / hw, f1 = (v1 - vm) / hw;
        if (Math.abs(f0) < 0.62 && Math.abs(f1) < 0.62) {
          const o = 0.08, g = (u, v, h) => { const p = W(u + (uu === 0 ? -o : o), v, h); return p; };
          tri(glass, g(uu, v0, HS + 0.8), g(uu, v1, HS + 0.8), g(uu, v1, alto(uu, v1) - 2.2), out);
          tri(glass, g(uu, v0, HS + 0.8), g(uu, v1, alto(uu, v1) - 2.2), g(uu, v0, alto(uu, v0) - 2.2), out);
        }
      }
      metti(triangoli(wall), CEMENTO, O[0], O[1], zb, 0, LISCIO);
      if (glass.length) metti(triangoli(glass), VETRO, O[0], O[1], zb, 0, LISCIO);
    }
    // cordolo di bordo sui lati lunghi
    for (const v of [V0, V1]) { const [x, y] = P(LU / 2, v); blocco(x, y, zb + HS - 0.2, { lu: LU, h: 0.7, lv: 0.7, ang: ANG, col: CEMENTO_O }); }

    // ---------- abside a semicupola con nervature: cerchio passato sui punti dei pezzi dell'abside (dedotto), tagliato dal piano u = LU
    {
      const pts = [...anello(pA.e), ...anello(pA2.e)];
      const cc = pts.reduce((s, q) => [s[0] + q[0] / pts.length, s[1] + q[1] / pts.length], [0, 0]);
      // cerchio ai minimi quadrati (Kasa) sui punti piu' lontani dal centro grezzo (l'arco esterno)
      const dist = (q) => Math.hypot(q[0] - cc[0], q[1] - cc[1]), dmax = Math.max(...pts.map(dist));
      const arco = pts.filter((q) => dist(q) > dmax * 0.8);
      let Sx = 0, Sy = 0, Sxx = 0, Syy = 0, Sxy = 0, Sz = 0, Sxz = 0, Syz = 0;
      for (const [x, y] of arco) { const z = x * x + y * y; Sx += x; Sy += y; Sxx += x * x; Syy += y * y; Sxy += x * y; Sz += z; Sxz += x * z; Syz += y * z; }
      const n = arco.length;
      const det3 = (m) => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
      const M = [Sxx, Sxy, Sx, Sxy, Syy, Sy, Sx, Sy, n], B = [Sxz, Syz, Sz], D = det3(M);
      const col = (k) => { const m = M.slice(); for (let r = 0; r < 3; r++) m[r * 3 + k] = B[r]; return det3(m) / D; };
      const A = col(0), Bq = col(1), Cq = col(2);                                   // x^2+y^2 = A x + B y + C
      const ccx = A / 2, ccy = Bq / 2, Rc = Math.sqrt(Cq + ccx * ccx + ccy * ccy);
      const uc = (ccx - O[0]) * U[0] + (ccy - O[1]) * U[1], vc = (ccx - O[0]) * V[0] + (ccy - O[1]) * V[1];
      if (!(Rc > 15 && Rc < 45) || uc < LU - 1 || uc > LU + 15 || Math.abs(vc - vm) > 20) return false;
      const dd = uc - LU;                                                          // distanza del centro dal piano della parete (positiva)
      const Rth = (th) => { const c = Math.cos(th); return c < 0 ? Math.min(Rc, dd / -c) : Rc; };
      const HB = 5.5, NR = 8, NA = 72, NRIB = 18;
      const hd = (rho, th) => HB + (Hap - HB) * (1 - rho * rho) - 0.5 * 0.5 * (1 - Math.cos(NRIB * th)) * rho * (1 - rho) * 4;
      const Q = (r, th) => [W(uc + r * Math.cos(th), vc + r * Math.sin(th), 0)[0], 0, W(uc + r * Math.cos(th), vc + r * Math.sin(th), 0)[2]];
      const Pd = (r, th) => { const q = Q(r, th); q[1] = hd(r / Rc, th); return q; };
      const dome = [], rim = [];
      for (let j = 0; j < NA; j++) {
        const t0 = -Math.PI + (j * 2 * Math.PI) / NA, t1 = -Math.PI + ((j + 1) * 2 * Math.PI) / NA;
        const R0 = Rth(t0), R1 = Rth(t1);
        for (let i = 0; i < NR; i++) {
          const f0 = i / NR, f1 = (i + 1) / NR;
          const a = Pd(f0 * R0, t0), b = Pd(f1 * R0, t0), c = Pd(f1 * R1, t1), d = Pd(f0 * R1, t1);
          tri(dome, a, b, c, [0, 1, 0]); if (i > 0) tri(dome, a, c, d, [0, 1, 0]);
        }
        if (R0 > Rc - 0.01 && R1 > Rc - 0.01) {
          const m = (t0 + t1) / 2, a = Q(Rc, t0), b = Q(Rc, t1), a2 = Pd(Rc, t0), b2 = Pd(Rc, t1);
          const fuori = W(Math.cos(m), 0, 0).slice(); fuori[0] = U[0] * Math.cos(m) + V[0] * Math.sin(m); fuori[1] = 0; fuori[2] = -(U[1] * Math.cos(m) + V[1] * Math.sin(m));
          tri(rim, a, b, b2, fuori); tri(rim, a, b2, a2, fuori);
        }
      }
      t.ricevi(false);   // 05/12/2026: la semicupola con nervature si faceva ombra da sola (macchia scura in cima): non riceve ombra
      metti(triangoli(dome), CEMENTO, O[0], O[1], zb, 0, LISCIO);
      t.ricevi(true);
      metti(triangoli(rim), VETRO, O[0], O[1], zb, 0, LISCIO);
    }

    // ---------- salone C: due gradini e tetto a padiglione, quattro grandi arconi (stima: arconi disegnati sulle facce)
    if (pC1) {
      const c = anello(pC1.e), zc = suolo(t, pC1.e), hc = gronda(t, pC1.e) - zc;
      const top = pC3 ? gronda(t, pC3.e) - zc : hc + 1.6;
      poligono(c, zc - 1.5, hc + 1.5, BASEC, { conci: 1.0 });
      const cx = c.reduce((s, q) => s + q[0], 0) / 4, cy = c.reduce((s, q) => s + q[1], 0) / 4;
      padiglione(cx, cy, zc + hc, { lu: 65.5 + 0.8, lv: 50.4 + 0.8, h: top - hc + 1.0, col: TETTO_C, ang: ANG });
      for (const l of lati(c)) {
        const arc = t.archetto(Math.min(l.len * 0.6, 34), 9);
        t.sagoma(l, l.len / 2, zc + 0.2, arc, { col: VETRO, d: 0.12 });
      }
    }

    // ---------- corpo d'ingresso razionalista e rotonda (carta del quadrato nord, y + 1000): muri bianchi, fascia di finestre, tetto piano
    {
      const dz = 231.8 - 227.97;                                                   // il suolo a nord e' circa 3,8 m piu' alto (carta)
      const zi = zb + dz;
      let maxH = 0, tx = 0, ty = 0;
      for (const s of INGRESSO) {
        const ring = s.r.map(([x, y]) => [x, y + 1000]);
        const h = s.g - s.b;
        poligono(ring, zi - 1.5, h + 1.5, INTONACO, LISCIO);
        // rotonda: fascia alta di vetrate sopra lo zoccolo (foto vera 08/12: cilindro vetrato su base bianca; quote: stima)
        if (s.tonda) poligono(t.allarga(ring, 0.12), zi + h * 0.45, h * 0.5, VETRO, LISCIO);
        poligono(t.allarga(ring, 0.15), zi + h - 0.6, 0.6, FASCIA, LISCIO);           // cornice di coronamento
        if (!s.tonda) for (const l of lati(ring)) if (l.len > 6) finestre(l, zi + 1.4, { n: Math.max(1, Math.round(l.len / 3.2)), larga: 2.0, alta: Math.max(1.6, h - 3.4), margine: 0.35, telaio: FASCIA });
        if (h > maxH) { maxH = h; tx = s.c[0]; ty = s.c[1] + 1000; }
      }
      // 09/12/2026: tolta la torretta (era una stima senza foto; nella foto vera c'e' solo un camino piccolo)
      blocco(tx, ty, zi + maxH - 0.2, { lu: 1.6, h: 2.4, lv: 1.6, ang: ANG, col: FASCIA });
    }

    // ---------- spillo "i": riquadro di tutti i vertici portato in pari attorno al centro del salone B con quattro triangoli senza area
    {
      const [bx, by] = P(LU * 0.55, vm);
      const punti = [P(-3, V0 - 3), P(LU + 32, V1 + 3), P(LU + 32, V0 - 3), P(0, 125), [330, 1115]];
      const R = Math.max(...punti.map(([x, y]) => Math.max(Math.abs(x - bx), Math.abs(y - by)))) + 2;
      for (const [dx, dy] of [[R, R], [-R, -R], [R, -R], [-R, R]]) metti(triangoli([0, 0, 0, 0, 0, 0, 0, 0, 0]), CEMENTO, bx + dx, by + dy, zb + H);
    }
  },
};
