// Borgo e Rocca Medievale (25/11/2026): monumento fatto a mano fuori dal centro, nel quadrato San Salvario-Valentino
// (angolo sud-ovest UTM 395910, 4989205). Coordinate: metri dall'angolo sud-ovest di quel quadrato, come nei suoi dati.
// Alfredo d'Andrade e altri, 1882-1884, per l'Esposizione generale italiana. Misure ed etichette: ricerca/misure/borgomedievale.md.
//
// COME È FATTO
// Il Borgo sta sul lato del Po (a est): la via maestra corre da nord (torre-porta, da Viale Virgilio) verso sud, dove la Rocca
// chiude il borgo (it.wikipedia "Borgo Medioevale di Torino", 25/11/2026: "lato lungo che si affaccia sul fiume Po", "torre-porta
// con ponte levatoio", "Rocca ... quattro piani"). Sulla carta tecnica i pezzi sono 34 (nessuno col nome tranne il 588):
//   Rocca (mattone, merli, gronda 9,9-15,5 m): 588 (il pezzo col nome), 247, 184, 653, 670, 847, 257, 394, 203 (basso, ciottoli)
//     e la torre tonda 743 (20,5 m, angolo sud-est). Il cortile della Rocca è il buco tra 184, 588, 847 e 653.
//   Torre-porta: 144 (17,2 m), isolata a nord dell'abitato.
//   Case a ovest della via (551, 554, 440, 29, 689, 243, 759, 760, 677, 505, 94, 393, 281, 351, 173) e a est (498, 803, 410,
//   166, 106, 555, 652) con la torre tonda 235 (16,5 m, angolo nord-est). Tutti i pezzi si nascondono e si ricostruiscono.
// Non ci sono nella carta (quindi non ci sono nel modello): le mura di cinta tra la porta e le case, il ponte levatoio vero
// (messo a stima), la chiesa e le fontane del borgo.
//
// Quote: gronda di ogni pezzo dalla carta (verificato); sopra la gronda (merli, coni, tetti dei pezzi senza falde) e le file di
// finestre sono stime dalle foto di Commons (Castello_del_Borgo, Borgomedievale_castello, Borgo_medievale_di_Torino_(_Vista_dal_Po_),
// A_spasso_nel_Borgo_-_veduta_alta, Borgo_Medievale_entrance, Torrione_elevato_nel_Borgo_Medievale_di_Torino).
import { suolo, gronda } from './mon-comuni.js';

const MATTONE = '#a85f47', MATTONE2 = '#9a5842', MATTONE_C = '#bb7452', INT1 = '#d9c9a4', INT2 = '#cfab92', PIETRA = '#d8cdb0',
  CIOTT = '#b69a70', LEGNO = '#4d392d', TETTO = '#b86c4e', TETTO2 = '#a65c44', PORTA = '#bcb6a3', BUIO = '#3a3439',
  FRESCO_R = '#a14b3f', FRESCO_V = '#80977a', FASCIA_B = '#d6cdb8';

// pezzi della carta: [x, y, altezza gronda-suolo (controllo), ruolo, opzioni]. Centri della carta del 25/11/2026.
// ruoli: R = Rocca (mattone e merli), M = muro di ciottoli basso, C = casa, T = torre tonda, G = torre-porta
const PEZZI = [
  [554.5, 33.1, 12.8, 'R'], [552.6, 38.8, 12.3, 'R'], [550.6, 19.8, 15.4, 'R'], [557.3, 18.5, 15.5, 'R'], [553.2, 8.6, 14.5, 'R'],
  [561.5, 24.3, 12.3, 'R'], [564.6, 23.8, 9.9, 'R'], [561.2, 18.0, 12.3, 'R'], [559.7, 15.0, 4.9, 'M'], [561.1, 17.8, 20.5, 'T', { r: 1.95 }],
  [560.3, 78.0, 17.2, 'G'],
  [550.9, 63.8, 8.6, 'C', { mur: MATTONE }], [554.5, 63.5, 8.4, 'C', { mur: INT1 }], [545.4, 58.5, 7.7, 'C', { mur: MATTONE, balcone: 1 }],
  [548.6, 56.1, 7.5, 'C', { mur: INT2 }], [552.2, 55.6, 7.4, 'C', { mur: MATTONE2 }], [539.3, 45.6, 7.8, 'C', { mur: MATTONE }],
  [541.6, 45.3, 13.4, 'C', { mur: MATTONE2, merli: 1 }], [546.5, 49.2, 18.8, 'C', { mur: MATTONE2, merli: 1 }],
  [544.1, 42.3, 13.6, 'C', { mur: MATTONE }], [533.2, 41.0, 7.1, 'C', { mur: INT1 }], [536.2, 35.3, 7.9, 'C', { mur: MATTONE }],
  [535.8, 28.9, 8.0, 'C', { mur: INT2, balcone: 1 }], [541.1, 23.6, 11.2, 'C', { mur: MATTONE }], [536.7, 22.4, 11.6, 'C', { mur: MATTONE2, portico: 1 }],
  [532.1, 19.3, 3.3, 'C', { mur: INT1 }],
  [571.8, 66.9, 8.7, 'C', { mur: INT1 }], [569.5, 71.3, 11.0, 'C', { mur: MATTONE, balcone: 1 }], [564.9, 70.0, 10.1, 'C', { mur: MATTONE2 }],
  [560.7, 58.3, 8.4, 'C', { mur: MATTONE }], [565.4, 57.4, 8.6, 'C', { mur: INT1, portico: 1 }], [573.3, 69.9, 7.4, 'C', { mur: INT2 }],
  [575.3, 73.2, 9.0, 'C', { mur: MATTONE }], [576.1, 75.3, 16.5, 'T', { r: 2.1 }],
];

export default {
  nome: 'Borgo Medievale',
  quadrato: 'q_395910_4989205',
  costruisci(t) {
    const { pezzoVicino, nascosti, anello, lato, poligono, allarga, cornice, fascia, sagoma, archetto, rettangolo, finestre,
      blocco, metti, tornio, capanna, padiglione, falde, pianta, trave, LISCIO } = t;

    // ---------- i pezzi della carta: per posizione, con controllo dell'altezza
    const P = [];
    for (const [x, y, h, k, o] of PEZZI) {
      const p = pezzoVicino(x, y);
      if (!p || p.d > 1.5 || Math.abs(p.e.g - p.e.b - h) > 0.4) return false;
      P.push({ ...p, k, o: o || {}, ring: anello(p.e), z0: suolo(t, p.e), zg: gronda(t, p.e) });
    }
    if (!/BORGO/i.test(P[0].e.n || '')) return false;
    for (const p of P) nascosti.add(p.i);

    const dentro = ([x, y], r) => {
      let c = false;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [xi, yi] = r[i], [xj, yj] = r[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    const MAT = { conci: 0.7, terra: 0 };

    // merli a coda di rondine semplificati: una sola sagoma a pettine lungo tutto il muro (dalla foto Castello_del_Borgo)
    function merli(l, z, { h = 1.35, sp = 0.45, d = 0, col, s0 = 0, s1 = l.len, passo = 1.7, pieno = 0.95 }) {
      const lun = s1 - s0, n = Math.max(1, Math.round(lun / passo)), pas = lun / n, base = 0.45;
      const pts = [[0, 0], [lun, 0]];
      for (let k = n - 1; k >= 0; k--) {
        const a = k * pas + (pas - pieno) / 2, b = a + pieno;
        pts.push([b, base], [b, h], [a, h], [a, base]);
      }
      sagoma(l, s0, z, pts, { col, sp, d });
    }

    // ---------- un pezzo con muri, finestre, cornicioni e tetto
    for (const p of P) {
      const { e, ring, z0, zg, k, o } = p;
      if (k === 'T') continue;
      const col = k === 'R' ? MATTONE : k === 'M' ? CIOTT : k === 'G' ? PORTA : o.mur;
      poligono(ring, z0 - 2, zg - z0 + 2, col, k === 'G' ? LISCIO : MAT);
      const n = ring.length;
      let lungo = null;
      for (let i = 0; i < n; i++) {
        const a = ring[i], b = ring[(i + 1) % n], l = lato(a, b);
        if (l.len < 1.2) continue;
        // vicino dall'altra parte del muro: se esiste, il muro si vede solo sopra la sua gronda
        const fuoriPt = l.p(l.len / 2, 0.45);
        let zb = z0;
        for (const q of P) if (q !== p && dentro(fuoriPt, q.ring)) zb = Math.max(zb, q.zg);
        const H = zg - zb;
        if (H < 1.6) continue;
        if (!lungo || (zb === z0 && l.len > lungo.l.len)) lungo = { l, zb };
        if (zb > z0 && l.len < 2.0) continue;
        const da = 0.7, aa = l.len - 0.7, nn = Math.max(1, Math.round((aa - da) / (k === 'R' ? 4.2 : 3.3)));
        if (k === 'R') {
          if (zb === z0) fascia(l, z0 - 0.5, { h: 3.0, sp: 0.4, col: PIETRA });                      // zoccolo a scarpa
          if (H > 5 && l.len > 2.5) finestre(l, zb + Math.min(4.2, H - 3.4), { da, a: aa, n: nn, larga: 0.7, alta: 1.7, arco: true, telaio: PIETRA, margine: 0.2 });
          if (H > 11 && l.len > 2.5) finestre(l, zb + 8.4, { da, a: aa, n: nn, larga: 0.6, alta: 1.3, telaio: PIETRA, margine: 0.18 });
          fascia(l, zg - 2.0, { h: 0.4, sp: 0.35, col: FASCIA_B });
          fascia(l, zg - 1.55, { h: 0.95, sp: 0.55, col: LEGNO });                                    // archetti pensili: banda scura
          fascia(l, zg - 0.6, { h: 0.6, sp: 0.6, col: MATTONE_C });
          merli(l, zg, { col: MATTONE, d: 0.15 });
        } else if (k === 'C') {
          const piani = Math.max(1, Math.floor((H - 0.6) / 3.3)), passo = (H - 0.6) / piani;
          if (l.len > 2.2) {
            for (let r = 0; r < piani; r++) {
              finestre(l, zb + 0.9 + r * passo, { da, a: aa, n: nn, larga: 0.85, alta: 1.45, arco: r === 0 && H > 5, telaio: PIETRA, margine: 0.18 });
            }
          }
          fascia(l, zg - 0.55, { h: 0.55, sp: 0.45, col: LEGNO });
          if (o.merli) { fascia(l, zg - 0.05, { h: 0.5, sp: 0.5, col: MATTONE_C }); merli(l, zg + 0.45, { col: o.mur, d: 0.05 }); }
        } else if (k === 'G') {
          fascia(l, zb - 0.5, { h: 3.4, sp: 0.35, col: PIETRA });
          fascia(l, zg - 1.9, { h: 0.45, sp: 0.35, col: FASCIA_B });
          fascia(l, zg - 1.45, { h: 0.95, sp: 0.55, col: MATTONE2 });
          fascia(l, zg - 0.5, { h: 0.5, sp: 0.6, col: MATTONE_C });
          merli(l, zg, { col: PORTA, d: 0.15, h: 1.5 });
        } else if (k === 'M') {
          merli(l, zg, { col: CIOTT, d: 0.0, h: 0.9, sp: 0.5 });
        }
      }
      // piani sporgenti e portici sul lato lungo
      if (lungo && zb0(p, lungo)) {
        const { l, zb } = lungo, m = l.len / 2;
        if (o.balcone && l.len > 3) {
          const w = Math.min(l.len - 1.4, 6), [x, y] = l.p(m, 0.5), [x2, y2] = l.p(m, 0.95);
          blocco(x, y, zb + 3.5, { lu: w, h: 0.22, lv: 1.0, ang: l.ang, col: LEGNO });
          blocco(x2, y2, zb + 3.7, { lu: w, h: 0.95, lv: 0.1, ang: l.ang, col: LEGNO });
        }
        if (o.portico && l.len > 4) {
          const na = Math.max(2, Math.floor((l.len - 0.8) / 3.2)), pa = (l.len - 0.8) / na;
          for (let q = 0; q < na; q++) {
            const s = 0.4 + (q + 0.5) * pa;
            sagoma(l, s, zb, archetto(pa - 0.7, 3.2), { col: PIETRA, d: 0.05 });
            sagoma(l, s, zb, archetto(pa - 1.3, 2.9), { col: BUIO, d: 0.1 });
          }
        }
      }
      // tetto: le falde della carta se ci sono, altrimenti
      if (k === 'C') {
        if (e.f && e.f.length) falde(e, TETTO);
        else {
          const g = pianta([[e, p.i]]);
          const lu = Math.max(g.lu, g.lv), lv = Math.min(g.lu, g.lv);
          const ang = g.lu >= g.lv ? g.ang : g.ang + Math.PI / 2;
          const h = Math.min(3.6, 0.45 * lv + 0.4);
          if (o.merli || lv < 4.6) padiglione(g.cx, g.cy, zg, { lu: lu + 0.7, lv: lv + 0.7, h, col: TETTO2, ang });
          else capanna(g.cx, g.cy, zg, { lu: lu + 0.7, lv: lv + 0.7, h, col: TETTO2, colTimpano: o.mur, ang });
        }
        // comignolo
        const c = e.f && e.f.length ? t.centro(e) : null;
        if (c && ring.length <= 6) blocco(c.cx + 0.5, c.cy, zg + 1.4, { lu: 0.7, h: 1.7, lv: 0.7, ang: 0, col: MATTONE2 });
      } else if (k === 'G') {
        const g = pianta([[e, p.i]]);
        padiglione(g.cx, g.cy, zg - 0.2, { lu: g.lu - 1.2, lv: g.lv - 1.2, h: 3.4, col: TETTO, ang: g.ang });
      } else if (k === 'R' || k === 'M') {
        if (e.f && e.f.length) falde(e, TETTO);
        else poligono(allarga(ring, -0.5), zg, 0.14, TETTO2, LISCIO);
      }
    }
    function zb0(p, lungo) { return lungo.zb === p.z0; }

    // ---------- torre-porta (pezzo 144): due passaggi ad arco sulle facce corte, affreschi sopra, ponte levatoio a nord
    {
      const p = P.find((q) => q.k === 'G'), { ring, z0, zg } = p;
      const ls = ring.map((a, i) => lato(a, ring[(i + 1) % ring.length]));
      const corte = ls.slice().sort((a, b) => a.len - b.len).slice(0, 2);
      const lunghe = ls.filter((q) => !corte.includes(q));
      for (const l of corte) {
        const m = l.len / 2;
        sagoma(l, m, z0, archetto(3.5, 4.7), { col: PIETRA, d: 0.06 });
        sagoma(l, m, z0, archetto(2.7, 4.2), { col: BUIO, d: 0.14 });
        sagoma(l, m - 1.1, z0 + 5.4, rettangolo(1.6, 2.6), { col: FRESCO_R, d: 0.1 });
        sagoma(l, m + 1.1, z0 + 5.4, rettangolo(1.6, 2.6), { col: FRESCO_V, d: 0.1 });
        finestre(l, z0 + 9.6, { da: 0.9, a: l.len - 0.9, n: 2, larga: 0.7, alta: 1.5, arco: true, telaio: PIETRA, margine: 0.2 });
      }
      for (const l of lunghe) {
        sagoma(l, l.len / 2, z0 + 5.2, rettangolo(2.2, 3.0), { col: FRESCO_V, d: 0.1 });
        finestre(l, z0 + 9.6, { da: 0.9, a: l.len - 0.9, n: 2, larga: 0.7, alta: 1.5, telaio: PIETRA, margine: 0.2 });
      }
      // ponte levatoio a stima sulla faccia corta più a nord
      const nord = corte[0].p(corte[0].len / 2, 0)[1] > corte[1].p(corte[1].len / 2, 0)[1] ? corte[0] : corte[1];
      const a = nord.p(nord.len / 2, 0.05), b = nord.p(nord.len / 2, 4.6);
      trave(a, b, z0 - 0.45, { h: 0.3, sp: 2.4, col: LEGNO });
      for (const sd of [-1.3, 1.3]) {
        const a2 = nord.p(nord.len / 2 + sd, 0.05), b2 = nord.p(nord.len / 2 + sd, 4.6);
        trave(a2, b2, z0 - 0.15, { h: 0.7, sp: 0.1, col: LEGNO });
      }
    }

    // ---------- torri tonde (743 della Rocca, 235 del borgo): fusto di mattone, balzo con merletti, tamburo, cono di coppi
    for (const p of P.filter((q) => q.k === 'T')) {
      const { ring, z0, zg } = p, r = p.o.r;
      let cx = 0, cy = 0;
      for (const [x, y] of ring) { cx += x; cy += y; }
      cx /= ring.length; cy /= ring.length;
      const zb = z0 - 2, Hs = zg - 3.0 - zb;
      const prof = [[r * 1.2, 0], [r * 1.2, 2.2], [r * 1.05, 3.0], [r, 3.4], [r, Hs], [r + 0.55, Hs + 0.45], [r + 0.55, Hs + 0.95], [r + 0.3, Hs + 1.05],
        [r + 0.3, zg - zb], [r + 0.3, zg - zb]];
      metti(tornio(prof, 14), p.o.mur || MATTONE, cx, cy, zb, 0, MAT);
      // fascia scura dei beccatelli sotto il tamburo
      metti(tornio([[r + 0.2, Hs + 0.5], [r + 0.62, Hs + 0.5], [r + 0.62, Hs + 0.95], [r + 0.2, Hs + 0.95]], 14), LEGNO, cx, cy, zb, 0, LISCIO);
      // aperture del tamburo
      for (let q = 0; q < 4; q++) {
        const an = q * Math.PI / 2 + 0.4, rr = r + 0.32;
        blocco(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr, zg - 2.0, { lu: 0.7, h: 1.1, lv: 0.14, ang: -an + Math.PI / 2, col: BUIO });
      }
      metti(tornio([[r + 0.85, 0], [0.001, 2.6]], 14), TETTO, cx, cy, zg, 0);
      blocco(cx, cy, zg + 2.5, { lu: 0.14, h: 1.1, lv: 0.14, col: LEGNO });
    }
    void cornice; void padiglione;
  },
};
