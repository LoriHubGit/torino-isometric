// Arsenale della Pace (Sermig, ex Arsenale militare di Giuseppe Castellazzi, 1860) e Cortile del Maglio (25/11/2026):
// fatti a mano fuori dal centro, nel quadrato Porta Palazzo-Borgo Dora (angolo sud-ovest UTM 395910, 4992205).
// Coordinate: metri dall'angolo sud-ovest di quel quadrato. Misure ed etichette: ricerca/misure/arsenale.md.
//
// COSA È (dedotto dalla carta del Comune e dalla foto aerea 2023, sovrapposte; foto vere di Commons per i muri)
// Il vecchio Arsenale è un quadrilatero di bracci bassi in mattone rosso attorno a un grande cortile con prato:
//   braccio ovest   pezzi 71 (corpo, gronda 9,9 m) + 484 e 490 (due fasce basse ai lati, 7,8 e 7,9 m)
//   braccio nord    pezzi 485 e 621 (capannoni con tetto a denti di sega, i "shed"), 477, 308 e 210 (fascia lunga con tetto bianco)
//   braccio est     pezzi 1045, 733 e 169 (tetti piani grigi)
//   braccio sud     pezzi 226 e 211
// A est, verso Piazza Borgo Dora, c'è il corpo con tetti in coppi e un cortile interno: è il pezzo che la carta chiama
// ARSENALE DELLA PACE (936) con la sua torretta (927, alta 22,8 m).
// Il CORTILE DEL MAGLIO (pezzo 178 della carta) è il cortile sud, coperto da un tetto a piramide a gradoni con la fascia di
// vetro; i bracci est e sud lo chiudono (733 e 169).
// Non toccati (non sono sicuri): 833 e 91 (angolo sud-ovest verso strada) e 635 (muretto lungo e stretto a nord-ovest), 413 (tetto a pannelli).
//
// MISURE
// Verificate (carta tecnica del Comune, 25/11/2026): pianta di ogni pezzo, quota del suolo, gronda (12,6 m il corpo est, 8,4 il Maglio, 7,8-10,7 i bracci).
// Verificate (it.wikipedia "Servizio missionario giovani", 25/11/2026): ex arsenale progettato da Giuseppe Castellazzi nel 1860; Sermig dal 1983.
// Stima (dalle foto di Commons Torino_-_Arsenale_della_Pace_03 e _10, Cortile_del_Maglio.JPG e dalla foto aerea): mattone rosso,
//   finestre alte ad arco ogni 4,5 m circa, tetti bassi, pendenze, colori, la piramide del Maglio (altezza 6,5 m sopra la gronda), la torretta.
import { suolo, gronda } from './mon-comuni.js';

const MATTONE = '#a9684f', PIETRA = '#d9cfb8', ZOCCOLO = '#b9ad98', GRIGIO = '#6c6f73', BIANCO = '#d8d8d2', TEGOLE = '#bf6b50',
  VETRO = '#3a4352', CREMA = '#d9d3c0', ACCIAIO = '#8e949b', GRIGIO_C = '#7d7e80', VETRATA = '#566b82', ARDESIA = '#5e636c';
const MEZZO = 500; // metà lato del quadrato (1.000 m)

export default {
  nome: 'Arsenale della Pace',
  quadrato: 'q_395910_4992205',
  costruisci(t) {
    const { pezzoVicino, nascosti, lato, poligono, cornice, sagoma, archetto, allarga, metti, triangoli, capanna, falde, LISCIO } = t;

    // ---------- i pezzi della carta: per posizione (centri della carta del 25/11/2026), con controllo dell'altezza
    // [nome, x, y, gronda sopra il suolo, opzioni]
    const SPEC = [
      ['ovest71', 418.9, 609.4, 9.9, { tetto: 'capanna', rise: 1.7, col: GRIGIO }],
      ['ovest484', 419.6, 593.1, 7.8, { tetto: 'piatto', col: GRIGIO }],
      ['ovest490', 423.0, 617.7, 7.9, { tetto: 'piatto', col: GRIGIO }],
      ['nord485', 435.7, 649.7, 9.8, { tetto: 'piatto', col: GRIGIO_C }],
      ['nord621', 437.3, 674.1, 9.8, { tetto: 'shed' }],
      ['nord477', 426.5, 681.2, 8.0, { tetto: 'piatto', col: BIANCO }],
      ['nord308', 419.0, 689.1, 10.7, { tetto: 'piatto', col: BIANCO }],
      ['nord210', 439.3, 701.2, 7.9, { tetto: 'piatto', col: BIANCO }],
      ['est1045', 462.8, 660.8, 9.9, { tetto: 'capanna', rise: 1.7, col: GRIGIO }],
      ['est733', 466.9, 602.0, 9.3, { tetto: 'piatto', col: GRIGIO }],
      ['est169', 465.3, 565.6, 10.7, { tetto: 'piatto', col: GRIGIO }],
      ['sud226', 450.2, 592.3, 8.0, { tetto: 'piatto', col: GRIGIO }],
      ['sud211', 448.9, 591.8, 9.9, { tetto: 'falde', col: GRIGIO_C }],
      ['maglio178', 441.8, 555.6, 8.4, { tetto: 'maglio' }],
      ['sermig936', 505.8, 630.4, 12.6, { tetto: 'falde', col: TEGOLE }],
      ['torre927', 513.7, 631.8, 22.8, { tetto: 'torretta' }],
    ];
    const Z = {};
    for (const [nome, x, y, h] of SPEC) {
      const p = pezzoVicino(x, y);
      if (!p || p.d > 0.6 || Math.abs(p.e.g - p.e.b - h) > 0.2) return false;
      Z[nome] = p;
    }
    if (!/ARSENALE/i.test(Z.sermig936.e.n || '') || !/MAGLIO/i.test(Z.maglio178.e.n || '')) return false;
    for (const p of Object.values(Z)) nascosti.add(p.i);

    const dirA = (ang) => [Math.cos(ang), Math.sin(ang)];
    const MAT = { conci: 0.75, terra: 0 };
    // triangoli in coordinate del quadrato: lista di [x, y, quota della scena]
    const T3 = (pts) => { const v = []; for (const [x, y, z] of pts) v.push(x - MEZZO, z, MEZZO - y); return v; };
    const metti3 = (pts, col) => metti(triangoli(T3(pts)), col, MEZZO, MEZZO, 0, 0);

    // anello della carta senza punti doppi (per cornici e lastre) e lati veri con il flag del muro esterno
    const anelloDi = (e) => { const a = e.r[0], out = []; for (let i = 0; i < a.length; i += 2) out.push([a[i], a[i + 1]]); return out; };
    const pulito = (r) => r.filter(([x, y], i) => { const [px, py] = r[(i + r.length - 1) % r.length]; return Math.hypot(x - px, y - py) > 0.3; });
    const area = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const [a, b] = r[i], [c, d] = r[(i + 1) % r.length]; s += a * d - c * b; } return s; };
    function muri(e) {
      const r = anelloDi(e), w = (e.w && e.w[0]) || '', ccw = area(r) > 0, out = [];
      for (let i = 0; i < r.length; i++) {
        const p = r[i], q = r[(i + 1) % r.length];
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.3) continue;
        out.push({ l: ccw ? lato(p, q) : lato(q, p), est: w[i] === '1' });
      }
      return out;
    }

    // finestra alta ad arco, con la cornice chiara (poche facce: sono tante)
    function finArco(l, s, z, larga, alta) {
      sagoma(l, s, z - 0.22, archetto(larga + 0.5, alta + 0.4, 4), { col: PIETRA, d: 0.06 });
      sagoma(l, s, z, archetto(larga, alta, 4), { col: VETRO, d: 0.12 });
    }
    function finestreMuro(l, zs, h, righe) {
      if (l.len < 5.5) return;
      const n = Math.max(1, Math.round((l.len - 2) / 4.5));
      for (const [dz, alta, larga] of righe) {
        for (let k = 0; k < n; k++) finArco(l, 1 + ((k + 0.5) * (l.len - 2)) / n, zs + dz, larga, alta);
      }
    }
    const righeDi = (h) => (h > 11 ? [[1.5, 3.8, 1.5], [6.5, 3.8, 1.5]] : h > 9.5 ? [[2.2, 4.8, 1.6]] : [[1.8, 4.2, 1.6]]);

    // tetto basso a due falde sopra una pianta quasi rettangolare (asse lungo = lato più lungo)
    function capannaSu(e, zG, rise, col) {
      const r = anelloDi(e);
      let best = 0, ang = 0;
      for (let i = 0; i < r.length; i++) {
        const [x0, y0] = r[i], [x1, y1] = r[(i + 1) % r.length], len = Math.hypot(x1 - x0, y1 - y0);
        if (len > best) { best = len; ang = Math.atan2(y1 - y0, x1 - x0); }
      }
      const [ux, uy] = dirA(ang), vx = -uy, vy = ux;
      let cx = 0, cy = 0;
      for (const [x, y] of r) { cx += x; cy += y; }
      cx /= r.length; cy /= r.length;
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (const [x, y] of r) {
        const u = (x - cx) * ux + (y - cy) * uy, v = (x - cx) * vx + (y - cy) * vy;
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
      }
      const mx = cx + ux * (u0 + u1) / 2 + vx * (v0 + v1) / 2, my = cy + uy * (u0 + u1) / 2 + vy * (v0 + v1) / 2;
      capanna(mx, my, zG + 0.25, { lu: u1 - u0 + 0.6, lv: v1 - v0 + 0.6, h: rise, col, colTimpano: col, ang });
    }

    // capannone con tetto a denti di sega (3 denti): pendio in coppi che sale verso nord, vetrata verticale a nord (foto aerea)
    function dentiDiSega(e, zG) {
      const r = anelloDi(e);
      // lato lungo sud (il più basso in y tra i due lunghi): asse u = verso est
      let sw = r[0], se = r[0];
      for (const p of r) { if (p[0] + p[1] * 0.2 < sw[0] + sw[1] * 0.2) sw = p; }
      // l'angolo: media dell'inclinazione dei due lati quasi orizzontali
      const rs = r.slice().sort((a, b) => a[1] - b[1]).slice(0, 2).sort((a, b) => a[0] - b[0]);
      sw = rs[0]; se = rs[1];
      const ang = Math.atan2(se[1] - sw[1], se[0] - sw[0]);
      const [ux, uy] = dirA(ang), vx = -uy, vy = ux;
      let cx = 0, cy = 0;
      for (const [x, y] of r) { cx += x; cy += y; }
      cx /= r.length; cy /= r.length;
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (const [x, y] of r) {
        const u = (x - cx) * ux + (y - cy) * uy, v = (x - cx) * vx + (y - cy) * vy;
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
      }
      const a = (u1 - u0) / 2, lv = v1 - v0, d = lv / 3, H = 2.6;
      const mx = cx + ux * (u0 + u1) / 2 + vx * (v0 + v1) / 2, my = cy + uy * (u0 + u1) / 2 + vy * (v0 + v1) / 2;
      // coordinate locali (u, quota, v): v positivo = a destra di u = verso sud
      for (let k = 0; k < 3; k++) {
        const zs = lv / 2 - k * d, zn = zs - d;
        metti(triangoli([-a, 0, zs, a, 0, zs, a, H, zn, -a, 0, zs, a, H, zn, -a, H, zn]), TEGOLE, mx, my, zG + 0.2, ang);            // pendio
        metti(triangoli([-a, 0, zn, a, H, zn, a, 0, zn, -a, 0, zn, -a, H, zn, a, H, zn]), VETRATA, mx, my, zG + 0.2, ang, LISCIO);    // vetrata nord
        metti(triangoli([a, 0, zs, a, 0, zn, a, H, zn, -a, 0, zs, -a, H, zn, -a, 0, zn]), MATTONE, mx, my, zG + 0.2, ang, LISCIO);    // fianchi
      }
    }

    // tronco di piramide tra due quadrilateri (antiorari, vista dall'alto) a due quote
    function tronco(base, zB, cima, zC, col) {
      const pts = [];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        pts.push([...base[i], zB], [...base[j], zB], [...cima[j], zC], [...base[i], zB], [...cima[j], zC], [...cima[i], zC]);
      }
      metti3(pts, col);
    }
    const riduci = (q, f) => {
      let cx = 0, cy = 0;
      for (const [x, y] of q) { cx += x; cy += y; }
      cx /= 4; cy /= 4;
      return q.map(([x, y]) => [cx + (x - cx) * f, cy + (y - cy) * f]);
    };

    // ---------- ogni pezzo: muri in mattone, zoccolo, cornicione, finestre sui muri esterni, tetto
    for (const [nome, , , h, o] of SPEC) {
      const p = Z[nome], e = p.e;
      const zs = suolo(t, e), zG = gronda(t, e), z0 = zs - 1.2;
      const ring = pulito(anelloDi(e));
      poligono(ring, z0, zG - z0, MATTONE, MAT);
      cornice(ring, zs - 1.2, 1.9, 0.1, ZOCCOLO);                  // zoccolo
      cornice(ring, zG - 0.8, 0.8, 0.28, PIETRA);                   // cornicione
      for (const { l, est } of muri(e)) if (est) finestreMuro(l, zs, h, righeDi(h));
      switch (o.tetto) {
        case 'piatto': poligono(allarga(ring, 0.1), zG, 0.3, o.col, LISCIO); break;
        case 'capanna': poligono(ring, zG, 0.2, o.col, LISCIO); capannaSu(e, zG, o.rise, o.col); break;
        case 'falde': poligono(ring, zG, 0.2, o.col, LISCIO); falde(e, o.col, zG); break;
        case 'shed': poligono(ring, zG, 0.2, GRIGIO, LISCIO); dentiDiSega(e, zG); break;
        case 'maglio': {
          // piramide a gradoni sopra il cortile coperto: pendio chiaro, fascia di vetro, coperchio piatto (quote: stima)
          const base = [[434.7, 539.7], [477.9, 547.0], [470.7, 589.0], [427.7, 581.6]];
          poligono(ring, zG, 0.25, GRIGIO, LISCIO);
          tronco(base, zG + 0.25, riduci(base, 0.5), zG + 4.4, CREMA);
          tronco(riduci(base, 0.5), zG + 4.4, riduci(base, 0.27), zG + 6.5, VETRATA);
          const c = riduci(base, 0.27);
          metti3([[...c[0], zG + 6.5], [...c[1], zG + 6.5], [...c[2], zG + 6.5], [...c[0], zG + 6.5], [...c[2], zG + 6.5], [...c[3], zG + 6.5]], ACCIAIO);
          break;
        }
        case 'torretta': {
          // la torretta sopra il tetto del corpo est: quattro lati con due file di finestre strette, cornice e lastra piana (stima)
          poligono(allarga(ring, 0.3), zG, 0.4, ACCIAIO, LISCIO);
          for (const { l } of muri(e)) {
            for (const dz of [-7.2, -3.6]) finArco(l, l.len / 2, zG + dz, 1.0, 2.4);
          }
          break;
        }
        default: break;
      }
    }
  },
};
