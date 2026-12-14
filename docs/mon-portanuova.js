// Stazione di Porta Nuova (Alessandro Mazzucchetti, 1861-1868), sul bordo ovest del quadrato: la facciata lunga su Corso
// Vittorio Emanuele II, con il grande arco a vetri al centro, e dietro l'atrio coperto da una volta a botte.
// Rifatta a mano il 14/11/2026: prima i pezzi della carta erano solo ricolorati, con il tetto piatto (voce 12 di monumenti-dati.js).
//
// COSA SI COSTRUISCE
//  1) la facciata: i tre pezzi davanti della carta (ala ovest, corpo centrale alto 34,8 m, ala est), nascosti e rifatti con il
//     portico ad archi al piano terra, il piano con i finestroni ad arco, il cornicione, i tetti a padiglione; nel corpo centrale
//     l'arcone: un blocco di pietra con la cima ad arco, la vetrata a mezzaluna con l'orologio, la fascia rossa con le rosette;
//  2) l'atrio dietro l'arcone (pezzo della carta alto 14,6 m), con la volta a botte e le strisce di vetro;
//  3) la testa della galleria laterale ovest a volta (pezzo alto 13,2 m), tagliata dove finisce il quadrato (x = 0);
//  4) le piccole volte scure sul pezzo con il nome della stazione; tutti gli altri pezzi della stazione restano della carta,
//     ricolorati (vetro sui due pezzi con il lucernario, rame sul padiglioncino verde).
//  La parte della stazione fuori dal quadrato non si costruisce.
//
// MISURE (fonti in ricerca/misure/portanuova.md)
// Verificate (carta tecnica del Comune, web/data/area.json, letta il 14/11/2026): piante e gronde (corpo centrale 34,8 m,
//   ali 26,7 e 26,0 m, atrio 14,6 m, galleria ovest 13,2 m); facciata lunga circa 129 m, simmetrica sul corpo centrale largo 30,4 m;
//   atrio largo 30 m e lungo 33,7 m dietro il corpo centrale.
// Dedotte: portico ad archi lungo tutta la facciata, piano con finestroni ad arco, arcone a mezzaluna vetrato con orologio e
//   fascia rossa a rosette (foto Commons "IMG 7160 - Torino - Stazione Porta Nuova", Giovanni Dall'Orto 2007); l'atrio ha una
//   volta a botte con vetrate tra le centine e una mezzaluna vetrata in fondo (foto Commons "Atrio della Stazione Torino Porta
//   Nuova"); dall'alto la volta dell'atrio è grigio chiara con due file di vetri scuri, le ali hanno tetti a padiglione grigio-bruni,
//   la galleria ovest è una volta bianca a costole con vetri, sul pezzo col nome ci sono file di piccole volte scure, due pezzi
//   hanno il lucernario di vetro (foto aerea 2023 del Comune).
// Stima: tutte le quote della facciata (portico fino a 10,5 m, finestroni, cornicione), larghezza delle campate (circa 6 m),
//   profondità del portico (5,5 m), forma della volta dell'atrio (mezzo cerchio sopra la gronda della carta), freccia della
//   galleria (6 m), pendenze dei tetti, colori dalle foto.
import { suolo, gronda } from './mon-comuni.js';

const MURO = '#b86a55', PIETRA = '#9a978f', PIETRA_CH = '#c9c4ba', FONDO_PORTICO = '#c7a487', TETTO = '#857469',
  METALLO = '#b9bcbb', VETRO_VOLTA = '#6f8796', VETRO = '#333b48', FASCIA = '#a85a45', ROSETTA = '#ddd3c0', GALLERIA = '#d9dcd8',
  VETRO_GAL = '#8fa6b2', BOTTI = '#5d6266', RAME = '#79a99c', VETRO_TETTO = '#8fa9b0', FERRO = '#2e2f33', MURO_CARTA = '#b4614d',
  TETTO_CARTA = '#8f8f8c', MONTANTE = '#c9c5bc';

export default {
  nome: 'Stazione di Porta Nuova',
  costruisci(t) {
    const { THREE, pezzoVicino, vicini, colora, anello, giro, nascosti, lato, poligono, cornice, fascia, sagoma, archetto,
      rettangolo, disco, finestra, blocco, metti, triangoli, padiglione, estrudi, LISCIO } = t;
    const acceso = (forza) => ({ liscio: true, vetro: 1, dentro: forza }); // di notte vetro illuminato da dentro (11/12)

    const prendi = (x, y, h) => { const p = pezzoVicino(x, y); return p && p.d < 2 && p.e.d === 'ferroviario' && Math.abs(p.e.g - p.e.b - h) < 2.5 ? p : null; };
    const ovest = prendi(34.6, 552.9, 26.7), centro = prendi(77.3, 537.6, 34.8), est = prendi(100.1, 519.3, 26.0);
    const atrio = prendi(62.6, 520.8, 14.6), gal = prendi(6.8, 530.0, 13.2), botti = prendi(32.2, 463.8, 13.2);
    if (!ovest || !centro || !est || !atrio) return false;
    const vicino = (punti, x, y) => punti.reduce((m, p) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(m[0] - x, m[1] - y) ? p : m));
    const pc = anello(centro.e);
    const E = vicino(pc, 87.0, 534.9), W = vicino(pc, 60.1, 549.1);
    if (Math.hypot(E[0] - 87.0, E[1] - 534.9) > 1.5 || Math.hypot(W[0] - 60.1, W[1] - 549.1) > 1.5) return false;
    for (const p of [ovest, centro, est, atrio, gal].filter(Boolean)) nascosti.add(p.i);

    // il riferimento: s lungo la facciata (0 = mezzo del corpo centrale, positivo verso ovest), d in fuori (verso il corso)
    const lw = Math.hypot(W[0] - E[0], W[1] - E[1]);
    const u = [(W[0] - E[0]) / lw, (W[1] - E[1]) / lw], n = [u[1], -u[0]];
    const C0 = [(E[0] + W[0]) / 2, (E[1] + W[1]) / 2];
    const P = (s, d) => [C0[0] + u[0] * s + n[0] * d, C0[1] + u[1] * s + n[1] * d];
    const sDi = (p) => (p[0] - C0[0]) * u[0] + (p[1] - C0[1]) * u[1];
    const dDi = (p) => (p[0] - C0[0]) * n[0] + (p[1] - C0[1]) * n[1];
    const angN = Math.atan2(n[1], n[0]), angU = Math.atan2(u[1], u[0]);
    const z0 = suolo(t, centro.e);
    const QP = 10.5, DP = 5.5;                         // portico: alto 10,5 m, profondo 5,5 m (stima)

    // ---------- attrezzi di questo file
    // superficie di triangoli in coordinate della mappa [x, y, z]; ogni faccia guarda via dal punto "dentro"
    const X0 = 60, Y0 = 520;
    function superficie(terne, col, dentro, fin = null) {
      const v = [];
      for (const [p, q, r] of terne) {
        const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], wx = r[0] - p[0], wy = r[1] - p[1], wz = r[2] - p[2];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, c = dentro(p);
        const giusto = nx * (p[0] - c[0]) + ny * (p[1] - c[1]) + nz * (p[2] - c[2]) >= 0;
        for (const s of giusto ? [p, q, r] : [p, r, q]) v.push(s[0] - X0, s[2], Y0 - s[1]);
      }
      if (v.length) metti(triangoli(v), col, X0, Y0, 0, 0, fin);
    }
    const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
    // anello senza punti doppi: con due punti uguali di fila three.js fa vertici non validi (NaN) nei solidi estrusi
    const pulito = (pts) => pts.filter((q, k) => Math.hypot(q[0] - pts[(k + 1) % pts.length][0], q[1] - pts[(k + 1) % pts.length][1]) > 0.05);
    // taglia un anello lungo una retta: tiene la parte con f(p) <= 0
    function taglia(pts, f) {
      const out = [];
      for (let k = 0; k < pts.length; k++) {
        const a = pts[k], b = pts[(k + 1) % pts.length], fa = f(a), fb = f(b);
        if (fa <= 0) out.push(a);
        if ((fa <= 0) !== (fb <= 0)) { const q = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]); }
      }
      return pulito(out);
    }
    // i lati con il muro esterno secondo la carta, nel verso giusto (il fuori a destra)
    function muriEsterni(e) {
      const p = anello(e);
      let area = 0;
      p.forEach((q, k) => { const r = p[(k + 1) % p.length]; area += q[0] * r[1] - r[0] * q[1]; });
      const out = [];
      p.forEach((q, k) => { const r = p[(k + 1) % p.length]; if (e.w[0][k] === '1') out.push(area > 0 ? [q, r] : [r, q]); });
      return out;
    }
    // un arco del portico tra due pilastri: riempitivo pieno sopra l'arco (rettangolo meno il mezzo cerchio)
    function arcata(l, s, z, larga, hPil, hTot, sp) {
      const r = larga / 2, pts = [[-r, hPil], [-r, hTot], [r, hTot], [r, hPil]];
      for (let k = 1; k < 8; k++) { const q = (k / 8) * Math.PI; pts.push([r * Math.cos(q), hPil + r * Math.sin(q)]); }
      sagoma(l, s, z, pts, { col: PIETRA, sp, d: -sp + 0.1 });
    }
    // portico lungo un tratto di muro: pilastri ai due capi e in mezzo, archi, fascia sopra
    function portico(l, zT) {
      const nb = Math.max(1, Math.round(l.len / 6.0)), passo = l.len / nb, pil = Math.min(1.5, passo * 0.25);
      for (let k = 0; k <= nb; k++) {
        const s = Math.min(l.len - pil / 2, Math.max(pil / 2, k * passo));
        const [x, y] = l.p(s, -0.55);
        blocco(x, y, z0 - 1.5, { lu: pil, h: 8.5, lv: 1.3, ang: l.ang, col: PIETRA, fin: { conci: 0.8 } });
        const [cx, cy] = l.p(s, -0.5);
        blocco(cx, cy, z0 + 6.6, { lu: pil + 0.3, h: 0.45, lv: 1.45, ang: l.ang, col: PIETRA_CH });
      }
      for (let k = 0; k < nb; k++) arcata(l, (k + 0.5) * passo, z0, passo - pil, 7.05, QP, 1.3);
      fascia(l, z0 + QP - 0.6, { h: 0.6, sp: 0.35, col: PIETRA_CH });
      return { nb, passo };
    }

    // =====================================================================================================
    // 1) LE ALI DELLA FACCIATA (ovest e est): portico, piano nobile, attico, tetti a padiglione
    function ala(p, tetti) {
      const e = p.e, zG = gronda(t, e), ring = pulito(giro(anello(e)));
      const terra = taglia(ring, (q) => dDi(q) + DP);                                    // il piano terra dietro il portico
      poligono(terra, z0 - 1.5, QP + 1.5, FONDO_PORTICO, LISCIO);
      poligono(ring, z0 + QP, zG - z0 - QP, MURO, LISCIO);
      cornice(ring, z0 + QP, 0.7, 0.2, PIETRA_CH);
      cornice(ring, z0 + 20.4, 0.5, 0.3, PIETRA_CH);
      cornice(ring, zG - 0.9, 0.9, 0.55, PIETRA_CH);
      // porte e vetrine dei negozi sul fondo del portico (stima)
      for (const [a, b] of muriEsterni({ ...e, r: [terra.flat()], w: [terra.map(() => '1').join('')] })) {
        const l = lato(a, b);
        if (Math.abs(dDi(l.p(l.len / 2)) + DP) > 0.3 || l.len < 4) continue;
        const nv = Math.max(1, Math.round(l.len / 6));
        for (let k = 0; k < nv; k++) sagoma(l, (l.len * (k + 0.5)) / nv, z0, archetto(2.6, 5.2), { col: VETRO, d: 0.06 });
      }
      for (const [a0, b0] of muriEsterni(e)) {
        // portico: la parte del muro dentro la fascia del portico
        let a = a0, b = b0;
        const da = dDi(a), db = dDi(b);
        if (Math.max(da, db) > -DP + 0.5) {
          if (da < -DP) { const q = (-DP - da) / (db - da); a = [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; }
          if (db < -DP) { const q = (-DP - db) / (da - db); b = [b[0] + (a[0] - b[0]) * q, b[1] + (a[1] - b[1]) * q]; }
          const lp = lato(a, b);
          if (lp.len > 2.5) portico(lp);
        }
        // piano nobile e attico
        const l = lato(a0, b0);
        if (l.len < 3.5) continue;
        const davanti = l.nx * n[0] + l.ny * n[1] > 0.9;
        const nb = Math.max(1, Math.round(l.len / 6.0)), passo = l.len / nb;
        for (let k = 0; k < nb; k++) {
          const s = (k + 0.5) * passo;
          if (davanti) {
            finestra(l, s, z0 + 12.2, { larga: 2.7, alta: 6.6, arco: true, telaio: PIETRA_CH, margine: 0.35, davanzale: PIETRA_CH });
            finestra(l, s, z0 + 21.8, { larga: 1.4, alta: 1.5, telaio: PIETRA_CH, margine: 0.18 });
          } else {
            finestra(l, s, z0 + 13.0, { larga: 1.6, alta: 3.4, arco: true, telaio: PIETRA_CH, margine: 0.22 });
            finestra(l, s, z0 + 21.8, { larga: 1.3, alta: 1.4, telaio: PIETRA_CH, margine: 0.15 });
          }
        }
        if (davanti) {
          for (let k = 0; k <= nb; k++) {
            const [x, y] = l.p(Math.min(l.len - 0.45, Math.max(0.45, k * passo)), 0.15);
            blocco(x, y, z0 + QP + 0.7, { lu: 0.9, h: 20.4 - QP - 0.7, lv: 0.3, ang: l.ang, col: PIETRA_CH });
          }
          fascia(l, zG, { h: 0.9, sp: 0.3, col: PIETRA_CH, fin: { righe: 0.45 } });         // balaustra sul cornicione
        }
      }
      // tetti a padiglione grigio-bruni (foto aerea): sui rettangoli della pianta dati in (s, d)
      for (const [s0, s1, d0, d1, h] of tetti) {
        const [x, y] = P((s0 + s1) / 2, (d0 + d1) / 2);
        const lu = Math.abs(s1 - s0) + 0.6, lv = Math.abs(d1 - d0) + 0.6;
        if (lu >= lv) padiglione(x, y, zG, { lu, lv, h, col: TETTO, ang: angU });
        else padiglione(x, y, zG, { lu: lv, lv: lu, h, col: TETTO, ang: angN });
      }
    }
    // rettangoli dei tetti presi dalla carta (s e d dei vertici): striscia lungo la facciata e blocco d'angolo
    const sd = (e) => anello(e).map((q) => [sDi(q), dDi(q)]);
    {
      const v = sd(ovest.e), sMax = Math.max(...v.map((q) => q[0])), dMin = Math.min(...v.map((q) => q[1]));
      const sBlocco = sDi(vicino(anello(ovest.e), 23.7, 541.9));                         // dove comincia il blocco d'angolo
      ala(ovest, [[15.2, sBlocco, -7.0, 0, 2.4], [sBlocco, sMax, dMin, 0.3, 4.0]]);
    }
    {
      const v = sd(est.e), sMin = Math.min(...v.map((q) => q[0])), dMin = Math.min(...v.map((q) => q[1]));
      const sBlocco = sDi(vicino(anello(est.e), 103.6, 518.0));
      ala(est, [[sBlocco, -15.2, -7.3, 0, 2.4], [sMin, sBlocco, dMin, 0.4, 4.0]]);
    }

    // =====================================================================================================
    // 2) IL CORPO CENTRALE: portico, arcone di pietra con la vetrata a mezzaluna, l'orologio, la fascia rossa a rosette
    {
      const e = centro.e, ring = pulito(giro(anello(e))), H = gronda(t, e) - z0;                // 34,3 m sopra il suolo
      const R = lw / 2, Ys = H - R;                                                       // l'arco esterno: raggio 15,2, imposta a 19,1 m
      const terra = taglia(ring, (q) => dDi(q) + DP);
      poligono(terra, z0 - 1.5, QP + 1.5, FONDO_PORTICO, LISCIO);
      const F = lato(P(-R, 0), P(R, 0));                                                  // la facciata del corpo centrale, s da est
      const pc2 = portico(F);
      for (let k = 0; k < pc2.nb; k++) {
        const l2 = lato(P(-R, -DP), P(R, -DP));
        sagoma(l2, (k + 0.5) * pc2.passo, z0, archetto(3.2, 6.0), { col: VETRO, d: 0.06 });
      }
      // l'arcone: blocco di pietra profondo quanto il pezzo, con la cima a mezzo cerchio
      const prof = [[-R, QP], [R, QP], [R, Ys]];
      for (let k = 1; k < 20; k++) { const q = (k / 20) * Math.PI; prof.push([R * Math.cos(q), Ys + R * Math.sin(q)]); }
      prof.push([-R, Ys]);
      const dep = -Math.min(...sd(e).map((q) => q[1]));
      const [ax, ay] = P(0, -dep / 2);
      estrudi(prof.map(([v, h]) => [-v, h]), dep, ax, ay, z0, { col: PIETRA, ang: angN, fin: { conci: 0.9 } });
      // vetrata: rettangolo con la mezzaluna sopra (raggio 11,5), montanti, traverse, l'orologio
      const RV = 11.5, zV = z0 + QP + 0.5;
      sagoma(F, R, zV, archetto(2 * RV, Ys - QP - 0.5 + RV, 16), { col: VETRO, d: 0.12, fin: acceso(0.62) });
      for (let v = -10; v <= 10; v += 2.5) {
        const hv = Ys + Math.sqrt(RV * RV - v * v) - (QP + 0.5) - 0.25;
        sagoma(F, R + v, zV, rettangolo(0.2, hv), { col: MONTANTE, d: 0.18 });
      }
      for (const zz of [z0 + 14.8, z0 + Ys]) sagoma(F, R, zz, rettangolo(2 * RV, 0.22), { col: MONTANTE, d: 0.18 });
      {
        const arcoInterno = [], r1 = 7.4, r2 = 7.65;
        for (let k = 0; k <= 12; k++) { const q = (k / 12) * Math.PI; arcoInterno.push([r2 * Math.cos(q), r2 * Math.sin(q)]); }
        for (let k = 12; k >= 0; k--) { const q = (k / 12) * Math.PI; arcoInterno.push([r1 * Math.cos(q), r1 * Math.sin(q)]); }
        sagoma(F, R, z0 + Ys, arcoInterno, { col: MONTANTE, d: 0.18 });
      }
      disco(F, R, z0 + 23.6, { r: 1.45, col: PIETRA_CH, d: 0.2, sp: 0.1 });
      disco(F, R, z0 + 23.6, { r: 1.2, col: '#efece4', d: 0.32 });
      sagoma(F, R, z0 + 23.6, rettangolo(0.12, 0.95), { col: FERRO, d: 0.36 });
      sagoma(F, R - 0.35, z0 + 23.55, rettangolo(0.75, 0.1), { col: FERRO, d: 0.36 });
      // fascia rossa dell'arco con le rosette chiare (a ferro di cavallo: scende fino al portico)
      {
        const a = RV + 0.4, b = RV + 2.4, giu = QP - Ys, pts = [[b, giu], [b, 0]];
        for (let k = 1; k < 20; k++) { const q = (k / 20) * Math.PI; pts.push([b * Math.cos(q), b * Math.sin(q)]); }
        pts.push([-b, 0], [-b, giu], [-a, giu], [-a, 0]);
        for (let k = 19; k >= 1; k--) { const q = (k / 20) * Math.PI; pts.push([a * Math.cos(q), a * Math.sin(q)]); }
        pts.push([a, 0], [a, giu]);
        sagoma(F, R, z0 + Ys, pts, { col: FASCIA, d: 0.05, sp: 0.1 });
        for (let k = 0; k <= 12; k++) {
          const q = (k / 12) * Math.PI, rr = (a + b) / 2;
          disco(F, R + rr * Math.cos(q), z0 + Ys + rr * Math.sin(q), { r: 0.45, col: ROSETTA, d: 0.17, tratti: 8 });
        }
      }
      // balcone sopra il portico, sotto la vetrata
      const [bx, by] = P(0, 0.5);
      blocco(bx, by, z0 + QP, { lu: 2 * RV + 1, h: 0.35, lv: 1.0, ang: angU, col: PIETRA_CH });
      sagoma(F, R, z0 + QP + 0.35, rettangolo(2 * RV + 0.8, 1.0), { col: FERRO, d: 0.95 });
    }

    // =====================================================================================================
    // 3) L'ATRIO: muri fino alla gronda della carta, volta a botte grigio chiara con due file di vetri, mezzaluna vetrata in fondo
    {
      const e = atrio.e, zA = gronda(t, e), ring = pulito(giro(anello(e))), v = sd(e);
      poligono(ring, z0 - 1.5, zA - (z0 - 1.5), MURO, LISCIO);
      cornice(ring, zA - 0.6, 0.6, 0.3, PIETRA_CH);
      const s0 = Math.min(...v.map((q) => q[0])), s1 = Math.max(...v.map((q) => q[0]));
      const dB = Math.min(...v.map((q) => q[1])), dF = -Math.min(...sd(centro.e).map((q) => q[1]));
      const RA = (s1 - s0) / 2, sc = (s0 + s1) / 2, lu = -dF - dB + 0.3;
      const volta = [];
      for (let k = 0; k <= 20; k++) { const q = (k / 20) * Math.PI; volta.push([RA * Math.cos(q), RA * Math.sin(q)]); }
      const [vx, vy] = P(sc, (dB - dF + 0.3) / 2);
      estrudi(volta.map(([a, b]) => [-a, b]), lu, vx, vy, zA, { col: METALLO, ang: angN });
      // vetri: strisce corte sui due fianchi della volta, come nella foto aerea
      for (const [q1, q2] of [[0.52, 1.08], [2.06, 2.62]]) {
        const pr = [];
        for (let k = 0; k <= 4; k++) { const q = q1 + ((q2 - q1) * k) / 4; pr.push([(RA + 0.12) * Math.cos(q), (RA + 0.12) * Math.sin(q)]); }
        for (let k = 4; k >= 0; k--) { const q = q1 + ((q2 - q1) * k) / 4; pr.push([(RA - 0.1) * Math.cos(q), (RA - 0.1) * Math.sin(q)]); }
        const nS = Math.floor(lu / 4.2);
        for (let k = 0; k < nS; k++) {
          const [gx, gy] = P(sc, -dF - 2.1 - k * 4.2 - (lu - nS * 4.2) / 2);
          estrudi(pr.map(([a, b]) => [-a, b]), 2.4, gx, gy, zA, { col: VETRO_VOLTA, ang: angN, fin: { dentro: 0.36 } });
        }
      }
      // in fondo: la mezzaluna vetrata
      const Fb = lato(P(s1, dB), P(s0, dB));
      sagoma(Fb, RA, zA + 0.2, archetto(2 * RA - 2.2, RA - 1.1, 14), { col: PIETRA_CH, d: 0.04, sp: 0.06 });
      sagoma(Fb, RA, zA + 0.4, archetto(2 * RA - 3, RA - 1.5, 14), { col: VETRO_VOLTA, d: 0.12, fin: acceso(0.62) });
      for (let k = -4; k <= 4; k++) {
        const v = k * 2.8, hv = Math.sqrt(Math.max(0, (RA - 1.5) ** 2 - v * v)) - 0.2;
        if (hv > 0.5) sagoma(Fb, RA + v, zA + 0.4, rettangolo(0.22, hv), { col: MONTANTE, d: 0.16 });
      }
    }

    // =====================================================================================================
    // 4) LA TESTA DELLA GALLERIA OVEST: volta bianca a costole con i vetri, tagliata sul bordo del quadrato (x = 0)
    if (gal) {
      const e = gal.e, zg = gronda(t, e), ring = pulito(giro(anello(e))), v = sd(e);
      poligono(ring, z0 - 1.5, zg - (z0 - 1.5), GALLERIA, LISCIO);
      cornice(ring, zg - 0.5, 0.5, 0.25, PIETRA_CH);
      const sE = sDi(vicino(anello(e), 4.7, 506.4));                                      // il fianco est della galleria (carta)
      const larga = 21, freccia = 6;                                                      // stima: larghezza dalla foto aerea, freccia
      const sC = sE + larga / 2;
      const dA = Math.min(...v.map((q) => q[1])), dB = Math.max(...v.map((q) => q[1]));
      // la galleria vera continua fuori dal quadrato: si tiene solo la parte con x >= 0
      const dMin = (s) => Math.max(dA, (-C0[0] - u[0] * s) / n[0]);
      const pt = (s, d, h) => { const [x, y] = P(s, d); return [x, y, h]; };
      const asse = (q) => { const d = dDi(q); const [x, y] = P(sC, d); return [x, y, zg - 3]; };
      const N = 12, pass = [];
      for (let k = 0; k <= N; k++) { const q = (k / N) * Math.PI; pass.push([sC - (larga / 2) * Math.cos(q), zg + freccia * Math.sin(q)]); }
      const tela = [], vetri = [], taglio = [];
      for (let k = 0; k < N; k++) {
        const [sa, ha] = pass[k], [sb, hb] = pass[k + 1];
        if (dMin(sa) >= dB && dMin(sb) >= dB) continue;
        const da = Math.min(dMin(sa), dB), db2 = Math.min(dMin(sb), dB);
        tela.push(...quad(pt(sa, da, ha), pt(sa, dB, ha), pt(sb, dB, hb), pt(sb, db2, hb)));
        taglio.push(...quad(pt(sa, da, ha), pt(sb, db2, hb), pt(sb, db2, zg), pt(sa, da, zg)));
        if (k === 0 || k === N - 1) continue;
        for (let dd = dB - 1.5; dd - 2 > dA; dd -= 3.2) {                                // vetri tra le costole
          const a1 = Math.max(dd - 2, da), b1 = Math.max(dd - 2, db2);
          if (a1 >= dd || b1 >= dd) continue;
          vetri.push(...quad(pt(sa, a1, ha + 0.08), pt(sa, dd, ha + 0.08), pt(sb, dd, hb + 0.08), pt(sb, b1, hb + 0.08)));
        }
      }
      superficie(tela, GALLERIA, asse, LISCIO);
      superficie(vetri, VETRO_GAL, asse, acceso(0.36));
      superficie(taglio, PIETRA_CH, () => { const [x, y] = P(sC, dB - 0.5); return [x, y, zg + 1]; }, LISCIO);
    }

    // =====================================================================================================
    // 5) GLI ALTRI PEZZI DELLA STAZIONE: restano della carta, ricolorati; piccole volte scure sul pezzo con il nome
    const altri = vicini(79.5, 537.3, 110, (x, i) => !nascosti.has(i) && (x.d === 'ferroviario' || /PORTA NUOVA/i.test(x.n || '')));
    colora(altri, MURO_CARTA, TETTO_CARTA);
    for (const [x, y, col] of [[52.8, 502.3, VETRO_TETTO], [47.4, 492.2, VETRO_TETTO], [35.6, 544.6, RAME]]) {
      const p = pezzoVicino(x, y);
      if (p && p.d < 2 && p.e.d === 'ferroviario' && !nascosti.has(p.i)) colora([p.i], MURO_CARTA, col);
    }
    if (botti) {
      const v = sd(botti.e), zb = gronda(t, botti.e);
      const s0 = Math.min(...v.map((q) => q[0])), s1 = Math.max(...v.map((q) => q[0]));
      const d0 = Math.min(...v.map((q) => q[1])), d1 = Math.max(...v.map((q) => q[1]));
      const nS = 5, ls = (s1 - s0) / nS, nD = 4, ld = (d1 - d0) / nD;
      const pr = [];
      for (let k = 0; k <= 6; k++) { const q = (k / 6) * Math.PI; pr.push([(ls / 2 - 0.4) * Math.cos(q), 1.5 * Math.sin(q)]); }
      for (let i = 0; i < nS; i++) for (let j = 0; j < nD; j++) {
        const [x, y] = P(s0 + (i + 0.5) * ls, d0 + (j + 0.5) * ld);
        estrudi(pr, ld - 1.2, x, y, zb, { col: BOTTI, ang: angN });
      }
    }
  },
};
