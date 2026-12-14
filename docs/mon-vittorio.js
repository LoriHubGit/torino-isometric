// Piazza Vittorio Veneto: i palazzi porticati che chiudono la piazza (Giuseppe Frizzi, dal 1825), da Via Po al Po.
//
// COSA SI COSTRUISCE (dedotto, vedi ricerca/misure/vittorio.md)
// Nella carta tecnica del Comune ogni palazzo della piazza ha davanti una striscia a parte, profonda 6-7 m: è la manica sopra
// il portico ("area a porticato" della carta, stessa pianta). Qui si nascondono e si rifanno a mano solo quelle strisce:
//  - 11 sul lato nord-est e 11 sul lato sud-ovest, in 4 isolati per lato (separati dalle vie);
//  - verso Via Po, le due curve (1 pezzo a nord, 3 a sud) e le due logge basse davanti ai palazzi della testata: lì la carta
//    disegna il portico fuori dalla pianta dei palazzi (aree 204 e 155 della carta), e nella foto aerea sopra c'è una terrazza
//    chiara, non un tetto: si costruiscono a un piano, con la terrazza e la balaustra.
// I corpi dei palazzi dietro le strisce (cortili, retri) restano come li disegna la mappa. Il pavimento della piazza è di
// web/piazze.js; il ponte e i Murazzi hanno i loro file: qui non si toccano.
// Ogni pezzo nascosto perde i portici automatici di web/main.js: qui si rifanno tutti (pilastri, archi, soffitto, muro dei negozi,
// archi di testa sulle vie), con la profondità della carta. Nessun portico dipinto.
//
// MISURE
// Verificate (carta tecnica del Comune, letta il 13/11/2026): piante delle strisce, profondità dei portici (6,1-7,3 m), gronde
//   (da 19,8 a 25,8 m sopra il suolo; la piazza scende di circa 6 m verso il fiume e i palazzi si alzano: la gronda resta quasi
//   alla stessa quota), aree a porticato delle due logge. it.wikipedia "Piazza Vittorio Veneto (Torino)" (07/11/2026, in
//   ricerca/monumenti_da_fare.md): 360 x 111 m, dislivello di 7,19 m, portici dell'architetto Giuseppe Frizzi.
//   Carta: la piazza è larga 104 m tra i fronti (111 m nelle fonti, forse misurati fino al fondo dei portici).
// Dedotte (foto "Piazza Vittorio palazzi" di fronte, scala presa sulla gronda di circa 21 m: 19,8 px/m): archi a tutto sesto
//   larghi circa 4,2 m, campata 5,3 m, chiave dell'arco a 6,7 m, fascia sopra il portico a 7,2-7,7 m; primo piano con frontoni
//   alternati (triangolo e arco) e balconi di ferro; riquadri chiari tra le finestre; persiane grigie; abbaini sul tetto.
//   Tre piani sopra il portico (it.wikipedia, 13/11/2026); verso il fiume "i portici sono leggermente più alti" (it.wikipedia).
// Stima: altezza del portico (7,2 m verso Via Po, fino a 9 m verso il fiume: 0,4 m per ogni metro di palazzo in più), colori
//   (intonaco crema, persiane grigie, coppi bruni), pendenza della falda verso la piazza (2,6 m sulla striscia), abbaini (uno
//   ogni due campate), le logge (altezza come i portici), i lati corti sulle vie (un arco e una colonna di finestre).
import { suolo, gronda } from './mon-comuni.js';

// Crema più carico di quello della foto: con un crema chiaro e spento la tavolozza della mappa rende i muri grigio-lilla
// (foto Kaggle 13/11, come era successo ai gialli della Cavallerizza).
const MURO = '#e8d29c', PANNELLO = '#efdfb4', CORNICE = '#f3e8cc', PILASTRO = '#e0c990', PERSIANA = '#7e8179', FERRO = '#3e4144',
  FONDO = '#d4bf8c', NEGOZIO = '#3a4048', TETTO = '#8f6556', TERRAZZA = '#e2d7bf', ABBAINO = '#ead6a4';
const PASSO = 5.3, PW = 1.15, PD = 0.9, HP = 7.2, HR = 2.6;          // campata, pilastro (largo, profondo), portico, falda (vedi sopra)

// asse della piazza (carta): u verso il fiume (sud-est), v verso nord-est; centro a metà piazza
const C0 = [1359, 787], AU = (-43.6 * Math.PI) / 180, U = [Math.cos(AU), Math.sin(AU)], V = [-U[1], U[0]];
const xy = (u, v) => [C0[0] + u * U[0] + v * V[0], C0[1] + u * U[1] + v * V[1]];
const uOf = ([x, y]) => (x - C0[0]) * U[0] + (y - C0[1]) * U[1];

// gli isolati: centro di ogni striscia della carta (media dei vertici) e altezza attesa, per riconoscerla
const ISOLATI = [
  { dir: 'NE', pezzi: [[1297.7, 929.1, 19.8], [1311.9, 915.8, 21.2]] },
  { dir: 'NE', pezzi: [[1340.5, 889.1, 21.7], [1356.7, 873.9, 23.9], [1373.0, 858.6, 24.5]] },
  { dir: 'NE', pezzi: [[1394.6, 837.6, 21.8], [1412.4, 821.4, 22.7], [1434.8, 800.2, 23.4], [1450.6, 784.9, 22.4]] },
  { dir: 'NE', pezzi: [[1478.0, 759.4, 22.8], [1501.8, 737.0, 23.7]] },
  { dir: 'SW', pezzi: [[1232.4, 841.1, 20.7]] },
  { dir: 'SW', pezzi: [[1268.1, 805.1, 20.8], [1291.6, 782.8, 21.5]] },
  { dir: 'SW', pezzi: [[1319.2, 757.4, 23.9], [1328.8, 747.8, 23.2], [1346.8, 730.7, 24.3], [1364.8, 713.6, 23.7], [1375.1, 704.4, 24.7]] },
  { dir: 'SW', pezzi: [[1395.3, 685.0, 24.8], [1413.0, 668.1, 25.8], [1430.9, 651.2, 25.6]] },
];
// le curve verso Via Po: il fuori di ogni lato si misura verso un punto della piazza
const CURVE = [
  { rif: xy(-150, 5), pezzi: [[1262.7, 916.9, 19.8]] },
  { rif: xy(-160, 10), pezzi: [[1229.3, 895.9, 22.9], [1229.7, 884.2, 19.8], [1233.8, 874.0, 19.9]] },
];
// le due logge basse della testata (aree a porticato 204 e 155 della carta) e il pezzo accanto da cui prendono il suolo
const LOGGE = [
  { pts: [[1277.2, 911.0], [1280.6, 914.8], [1293.4, 928.9], [1297.6, 924.9], [1298.2, 924.4], [1282.1, 907.2]], vicino: [1262.7, 916.9] },
  { pts: [[1230.4, 860.4], [1235.5, 865.9], [1239.2, 869.8], [1241.0, 867.8], [1243.4, 865.6], [1235.6, 857.4]], vicino: [1233.8, 874.0] },
];
// lati non di facciata che restano aperti perché il portico continua (in Via Po o nelle logge): metà del lato (carta)
const APERTI = [[1278.9, 912.9], [1248.1, 917.6], [1226.9, 903.6], [1237.3, 867.8]];

export default {
  nome: 'Piazza Vittorio Veneto',
  costruisci(t) {
    const { THREE, pezzoVicino, anello, nascosti, lato, lati, poligono, fascia, sagoma, rettangolo, finestra, blocco, capanna,
      metti, triangoli, LISCIO } = t;
    const X0 = 1360, Y0 = 790;

    // ---------- i pezzi della carta
    const trova = ([x, y, h]) => { const p = pezzoVicino(x, y); return p && p.d < 3 && Math.abs(p.e.g - p.e.b - h) < 2 ? p : null; };
    const isolati = ISOLATI.map((b) => ({ ...b, pezzi: b.pezzi.map(trova).filter(Boolean) }));
    const curve = CURVE.map((c) => ({ ...c, pezzi: c.pezzi.map(trova).filter(Boolean) }));
    const tutti = [...isolati, ...curve].flatMap((b) => b.pezzi);
    if (tutti.length < 22) return false;                                    // dati diversi da quelli misurati: si lascia la mappa
    for (const p of tutti) nascosti.add(p.i);

    // ---------- attrezzi
    const dentroAnello = (g, x, y) => {
      let d = false;
      for (let i = 0, j = g.length - 1; i < g.length; j = i++) {
        if ((g[i][1] > y) !== (g[j][1] > y) && x < ((g[j][0] - g[i][0]) * (y - g[i][1])) / (g[j][1] - g[i][1]) + g[i][0]) d = !d;
      }
      return d;
    };
    function giroW(e) {                                                     // anello antiorario con i segni dei muri esterni
      const p = anello(e), w = e.w[0].split(''), n = p.length;
      let A = 0;
      for (let k = 0; k < n; k++) { const [x0, y0] = p[k], [x1, y1] = p[(k + 1) % n]; A += x0 * y1 - x1 * y0; }
      if (A >= 0) return { g: p, w };
      return { g: p.slice().reverse(), w: p.map((_, j) => w[(((n - 2 - j) % n) + n) % n]) };
    }
    function conPersiane(l, s, z, larga, alta) {
      finestra(l, s, z, { larga, alta, telaio: CORNICE, margine: 0.12 });
      for (const k of [-1, 1]) sagoma(l, s + k * (larga / 2 + 0.12 + larga / 4), z, rettangolo(larga / 2, alta), { col: PERSIANA, d: 0.13 });
    }
    // arco del portico tra due pilastri distanti P: il muro pieno tra l'imposta e la fascia, con il vuoto a semicerchio
    function arco(l, s, P, L, col = MURO) {
      const r = (P - PW) / 2, top = L.zP - L.z0, hs = top - 0.5 - r, pts = [[-P / 2, top], [-P / 2, hs], [-r, hs]];
      for (let k = 1; k < 6; k++) { const q = Math.PI * (1 - k / 6); pts.push([r * Math.cos(q), hs + r * Math.sin(q)]); }
      pts.push([r, hs], [P / 2, hs], [P / 2, top]);
      sagoma(l, s, L.z0, pts, { col, d: 0.03 });
    }
    function pilastro(l, s, L) {
      const [x, y] = l.p(s, -PD / 2);
      blocco(x, y, L.z0 - 1.5, { lu: PW, h: L.zP - L.z0 + 1.48, lv: PD, ang: l.ang, col: PILASTRO, fin: { righe: 0.5 } });
    }
    // testata del portico su una via: muro con un arco largo al massimo 4,2 m
    function testata(l, L) {
      const W = l.len, a = Math.min(2.1, W / 2 - 0.7), top = L.zP - L.z0, hs = top - 0.6 - a;
      const pts = [[-W / 2, -1.5], [-a, -1.5], [-a, hs]];
      for (let k = 1; k < 6; k++) { const q = Math.PI * (1 - k / 6); pts.push([a * Math.cos(q), hs + a * Math.sin(q)]); }
      pts.push([a, hs], [a, -1.5], [W / 2, -1.5], [W / 2, top], [-W / 2, top]);
      sagoma(l, W / 2, L.z0, pts, { col: PILASTRO, d: 0.02, fin: { righe: 0.5 } });
    }
    // le finestre di una campata, piano per piano (frontoni alternati e balconi al primo piano, riquadri chiari tra le finestre)
    function facciata(l, s, P, L, k) {
      for (let i = 0; i < L.n; i++) {
        const zf = L.su + i * L.hp, ultimo = i === L.n - 1;
        if (i === 0) {
          const h = Math.min(2.9, L.hp - 1.1), zw = zf + 0.5;
          conPersiane(l, s, zw, 1.3, h);
          sagoma(l, s, zw + h + 0.08, rettangolo(2.2, 0.17), { col: CORNICE, d: 0.12 });
          if (k % 2 === 0) sagoma(l, s, zw + h + 0.25, [[-1.05, 0], [1.05, 0], [0, 0.6]], { col: CORNICE, d: 0.11 });
          else {
            const pts = [];
            for (let q = 0; q <= 6; q++) { const a = Math.PI * (q / 6); pts.push([1.0 * Math.cos(a), 0.45 * Math.sin(a)]); }
            sagoma(l, s, zw + h + 0.25, pts, { col: CORNICE, d: 0.11 });
            const [x, y] = l.p(s, 0.35);                                    // balcone di ferro
            blocco(x, y, zw - 0.22, { lu: 2.5, h: 0.18, lv: 0.7, ang: l.ang, col: CORNICE });
            sagoma(l, s, zw - 0.04, rettangolo(2.4, 0.95), { col: FERRO, d: 0.68 });
          }
        } else {
          const h = Math.min(ultimo ? 1.7 : 2.3, L.hp - (ultimo ? 1.5 : 1.2)), zw = zf + (ultimo ? 0.6 : 0.55);
          conPersiane(l, s, zw, ultimo ? 1.1 : 1.25, h);
          if (!ultimo) sagoma(l, s, zw + h + 0.15, rettangolo(1.9, 0.18), { col: CORNICE, d: 0.1 });
          if (s + P / 2 < l.len - 0.6) sagoma(l, s + P / 2, zw, rettangolo(Math.max(0.6, P - 3.3), h), { col: PANNELLO, d: 0.04 });
        }
      }
    }
    // abbaino sulla falda verso la piazza: cassetta, finestra ad arco, tettino a capanna
    function abbaino(l, s, q) {
      const dentro = 1.5, prof = 2.0, larga = 1.5, alta = 1.9;
      const zr = q.L.zG + (HR * dentro) / q.D;
      const [cx, cy] = l.p(s, -dentro - prof / 2);
      blocco(cx, cy, zr - 0.4, { lu: larga, h: alta + 0.4, lv: prof, ang: l.ang, col: ABBAINO });
      capanna(cx, cy, zr + alta, { lu: prof + 0.2, lv: larga + 0.3, h: 0.75, col: TETTO, colTimpano: ABBAINO, ang: l.ang + Math.PI / 2 });
      const lf = lato(l.p(0, -dentro), l.p(l.len, -dentro));
      finestra(lf, s, zr + 0.15, { larga: larga - 0.6, alta: alta - 0.5, arco: true, telaio: CORNICE, margine: 0.1 });
    }

    // ---------- preparazione di ogni striscia: lati di facciata, di fondo e di testa; quote
    function prepara(p, fuori, nPiani, hPortico = HP) {
      const e = p.e, { g, w } = giroW(e);
      const z0 = suolo(t, e), zG = gronda(t, e), zP = z0 + hPortico, su = zP + 0.55, giu = zG - 1.2;
      const L = { z0, zG, zP, su, n: nPiani, hp: (giu - su) / nPiani };
      const fronti = [], altri = [];
      g.forEach((a, k) => {
        const l = lato(a, g[(k + 1) % g.length]);
        if (l.len < 0.05) return;
        const m = l.p(l.len / 2), d = fuori(m), dot = l.nx * d[0] + l.ny * d[1];
        if (w[k] === '1' && dot > 0.6 && l.len > 1.5) fronti.push(l);
        else altri.push({ l, esterno: w[k] === '1', fondo: dot < -0.6 });
      });
      return { p, e, g, L, fronti, altri };
    }
    // Tre piani sopra il portico dappertutto (it.wikipedia: "pilastri e arcate a tutto sesto al piano porticato e altri tre piani
    // sovrastanti"). Verso il fiume la piazza scende e i palazzi della carta sono più alti fino a 5 m: Wikipedia dice che laggiù i
    // portici sono un po' più alti. Qui il portico cresce di 0,4 m per ogni metro in più (al massimo 9 m, stima), uguale in tutto
    // l'isolato; il resto lo prendono i piani.
    const hPorticoDi = (b) => {
      const hMedia = b.pezzi.reduce((s, p) => s + p.e.g - p.e.b, 0) / b.pezzi.length;
      return Math.min(9, HP + 0.4 * Math.max(0, hMedia - 20.7));
    };
    const strisce = [];
    for (const b of isolati) {
      const d = b.dir === 'NE' ? [-V[0], -V[1]] : [V[0], V[1]], hb = hPorticoDi(b);
      b.q = b.pezzi.map((p) => prepara(p, () => d, 3, hb));
      strisce.push(...b.q);
    }
    for (const c of curve) {
      c.q = c.pezzi.map((p) => prepara(p, ([x, y]) => { const dx = c.rif[0] - x, dy = c.rif[1] - y, m = Math.hypot(dx, dy); return [dx / m, dy / m]; }, 3));
      strisce.push(...c.q);
    }
    const anelliMiei = strisce.map((q) => q.g);

    // ---------- il corpo di ogni striscia: pieno sopra il portico, fasce, lati di testa e di fondo, tetto
    for (const q of strisce) {
      const { g, L } = q;
      poligono(g, L.zP, L.zG - L.zP, MURO);                                // il suo fondo è il soffitto del portico
      for (const f of q.fronti) {
        fascia(f, L.zP - 0.1, { h: 0.6, sp: 0.3, col: CORNICE });           // fascia sopra il portico
        fascia(f, L.zG - 0.95, { h: 0.45, sp: 0.35, col: CORNICE });        // cornicione in due gradini
        fascia(f, L.zG - 0.5, { h: 0.5, sp: 0.75, col: CORNICE });
      }
      for (const { l, esterno, fondo } of q.altri) {
        const m = l.p(l.len / 2), [ox, oy] = l.p(l.len / 2, 0.6);
        const aperto = APERTI.some(([x, y]) => Math.hypot(x - m[0], y - m[1]) < 0.8) ||
          anelliMiei.some((a) => a !== g && dentroAnello(a, ox, oy));
        if (aperto) continue;
        if (esterno && !fondo && l.len >= 3) {
          // testata su una via o sul lungo Po: arco al piano terra, fasce e una colonna di finestre sopra
          testata(l, L);
          fascia(l, L.zP - 0.1, { h: 0.6, sp: 0.3, col: CORNICE });
          fascia(l, L.zG - 0.95, { h: 0.45, sp: 0.35, col: CORNICE });
          fascia(l, L.zG - 0.5, { h: 0.5, sp: 0.75, col: CORNICE });
          if (l.len >= 4.5) for (let i = 0; i < L.n; i++) conPersiane(l, l.len / 2, L.su + i * L.hp + 0.55, 1.2, Math.min(2.2, L.hp - 1.3));
        } else {
          // muro chiuso al piano terra: in fondo al portico i negozi, ai lati un muro pieno
          sagoma(l, l.len / 2, L.z0 - 1.5, rettangolo(l.len, L.zP - L.z0 + 1.5), { col: FONDO, d: -0.04 });
          if (fondo) {
            const n = Math.max(1, Math.round(l.len / PASSO));
            for (let k = 0; k < n; k++) {
              const s = ((k + 0.5) * l.len) / n;
              sagoma(l, s, L.z0 + 0.1, [[-1.4, 0], [1.4, 0], [1.4, 3.6], [0.9, 4.6], [0, 4.85], [-0.9, 4.6], [-1.4, 3.6]], { col: NEGOZIO, d: -0.12 });
            }
          }
        }
      }
      // tetto: falda che sale dalla gronda sulla piazza fino al fondo della striscia, muri di chiusura dove serve
      const dist = (x, y) => Math.min(...q.fronti.map((f) => {
        const sx = x - f.a[0], sy = y - f.a[1], s = Math.max(0, Math.min(f.len, sx * f.ux + sy * f.uy));
        return Math.hypot(sx - f.ux * s, sy - f.uy * s);
      }));
      q.D = q.fronti.length ? Math.max(1, ...g.map(([x, y]) => dist(x, y))) : 1;
      const h = ([x, y]) => (q.fronti.length ? L.zG + HR * Math.min(1, dist(x, y) / q.D) : L.zG);
      const v = [];
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(g.map(([x, y]) => new THREE.Vector2(x, y)), [])) {
        let A = g[i], B = g[j], Cc = g[k];
        if ((B[0] - A[0]) * (Cc[1] - A[1]) - (Cc[0] - A[0]) * (B[1] - A[1]) < 0) [B, Cc] = [Cc, B];
        for (const P of [A, B, Cc]) v.push(P[0] - X0, h(P), Y0 - P[1]);
      }
      if (v.length) metti(triangoli(v), TETTO, X0, Y0, 0, 0);
      const vs = [];
      g.forEach((A, k) => {
        const B = g[(k + 1) % g.length], ha = h(A), hb = h(B);
        if (ha < L.zG + 0.05 && hb < L.zG + 0.05) return;
        const ll = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ix = (-(B[1] - A[1]) / ll) * 0.04, iy = ((B[0] - A[0]) / ll) * 0.04;
        const a = [A[0] + ix - X0, Y0 - A[1] - iy], b = [B[0] + ix - X0, Y0 - B[1] - iy], z = L.zG - 0.05;
        vs.push(a[0], z, a[1], b[0], z, b[1], b[0], hb, b[1], a[0], z, a[1], b[0], hb, b[1], a[0], ha, a[1]);
      });
      if (vs.length) metti(triangoli(vs), MURO, X0, Y0, 0, 0, LISCIO);
    }

    // ---------- gli isolati dritti: campate uguali lungo tutto il fronte, anche dove cambia il pezzo della carta
    for (const b of isolati) {
      const fr = b.q.flatMap((q) => q.fronti.map((f) => ({ f, q })));
      if (!fr.length) continue;
      const verso = b.dir === 'NE' ? 1 : -1;
      fr.sort((A, B) => verso * (uOf(A.f.a) - uOf(B.f.a)));
      const F = lato(fr[0].f.a, fr[fr.length - 1].f.b);
      const nb = Math.max(1, Math.round((F.len - PW) / PASSO)), P = (F.len - PW) / nb;
      // il lato della carta (e il suo pezzo) che contiene il punto s del fronte
      const dove = (s) => {
        const [x, y] = F.p(s);
        let best = null;
        for (const { f, q } of fr) {
          const ss = (x - f.a[0]) * f.ux + (y - f.a[1]) * f.uy, fuori = Math.max(0, -ss, ss - f.len);
          if (!best || fuori < best.fuori) best = { f, q, ss: Math.min(f.len, Math.max(0, ss)), fuori };
        }
        return best;
      };
      for (let k = 0; k <= nb; k++) { const d = dove(PW / 2 + k * P); pilastro(d.f, d.ss, d.q.L); }
      for (let k = 0; k < nb; k++) {
        const d = dove(PW / 2 + (k + 0.5) * P);
        arco(d.f, d.ss, P, d.q.L);
        facciata(d.f, d.ss, P, d.q.L, k);
        if (k % 2 === 1) abbaino(d.f, d.ss, d.q);
      }
      // cantonali a bugne ai due capi del fronte
      for (const [f, s, q] of [[fr[0].f, 0.45, fr[0].q], [fr[fr.length - 1].f, fr[fr.length - 1].f.len - 0.45, fr[fr.length - 1].q]]) {
        const [x, y] = f.p(s, 0.15);
        blocco(x, y, q.L.zP + 0.5, { lu: 0.9, h: q.L.zG - q.L.zP - 1.45, lv: 0.3, ang: f.ang, col: PILASTRO, fin: { righe: 0.6 } });
      }
      // comignoli (stima): uno ogni tre campate, verso il fondo della striscia
      for (let k = 1; k < nb; k += 3) {
        const d = dove(PW / 2 + k * P), [x, y] = d.f.p(d.ss, -5);
        blocco(x, y, d.q.L.zG + HR * Math.min(1, 5 / d.q.D) - 0.4, { lu: 0.7, h: 1.7, lv: 0.6, ang: d.f.ang, col: FONDO });
      }
    }

    // ---------- le curve verso Via Po: ogni lato di facciata ha le sue campate, i pilastri sugli spigoli
    for (const c of curve) {
      for (const q of c.q) {
        q.fronti.forEach((f, j) => {
          const nb = Math.max(1, Math.round(f.len / 4.6)), P = f.len / nb;
          // sullo spigolo tra due lati di facciata il pilastro lo mette il lato che finisce lì
          const giaFatto = q.fronti.some((o) => o !== f && Math.hypot(o.b[0] - f.a[0], o.b[1] - f.a[1]) < 0.1);
          for (let k = 0; k <= nb; k++) if (k > 0 || !giaFatto) pilastro(f, k * P, q.L);
          for (let k = 0; k < nb; k++) { arco(f, (k + 0.5) * P, P, q.L); facciata(f, (k + 0.5) * P, P, q.L, k + j); }
        });
      }
    }

    // ---------- le due logge basse della testata: portico a un piano, terrazza chiara con la balaustra
    for (const lg of LOGGE) {
      const vic = pezzoVicino(lg.vicino[0], lg.vicino[1]);
      if (!vic || vic.d > 3) continue;
      const z0 = suolo(t, vic.e), L = { z0, zP: z0 + HP, zG: z0 + HP + 0.7 };
      const g = lg.pts;
      poligono(g, L.zP, 0.6, CORNICE);
      poligono(g, L.zP + 0.6, 0.05, TERRAZZA);
      for (const l of lati(g)) {
        const dot = l.nx * U[0] + l.ny * U[1], [ox, oy] = l.p(l.len / 2, 0.6);
        if (dot < -0.8 || l.len < 1.5) continue;                            // contro il palazzo: niente
        if (anelliMiei.some((a) => dentroAnello(a, ox, oy))) continue;      // continua nel portico vicino
        // balaustra sulla terrazza
        sagoma(l, l.len / 2, L.zP + 0.65, rettangolo(l.len, 0.95), { col: CORNICE, sp: 0.2, d: -0.2 });
        if (dot > 0.8) {                                                    // il fronte sulla piazza: arcate
          const nb = Math.max(1, Math.round((l.len - PW) / PASSO)), P = (l.len - PW) / nb;
          for (let k = 0; k <= nb; k++) pilastro(l, PW / 2 + k * P, L);
          for (let k = 0; k < nb; k++) arco(l, PW / 2 + (k + 0.5) * P, P, L);
        } else testata(l, L);                                               // i capi aperti: un arco
      }
    }
  },
};
