// Duomo di Torino (Cattedrale di San Giovanni Battista) e Cappella della Sindone. Rifatto a mano il 22/11/2026.
// Prima: i pezzi della carta ricolorati, con le finestre da palazzo. Ora: navata, navate laterali, transetto, tiburio e
// facciata di marmo costruiti da zero sulla pianta della carta. Campanile e Cappella della Sindone restano come prima
// (il campanile ritoccato il 21/11), con in più cornici e finestroni sul tamburo della Sindone.
//
// SISTEMA DI RIFERIMENTO: u = metri dalla facciata verso est-sud-est (lungo la chiesa), w = metri verso nord-nord-ovest.
// Origine F = centro della facciata. P(u, w) dà il punto della mappa.
//
// MISURE
// Verificato (carta tecnica, web/data/area.json): pianta (facciata 30 m, navata 14 m, navate 8 m, transetto da u 39 a 54 e
//   largo 36 m, tiburio ottagonale u 40-52), gronda navata 22,3 m, navate laterali 13,8 m, tiburio 31,3 m, campanile
//   (posto e lato), Sindone (esagono con lati lunghi di 9-11 m, gronda 43,7 m).
// Dedotto: la facciata guarda a ovest-nord-ovest (la carta ha la facciata sul lato corto da 30 m e la Sindone dalla parte opposta).
// Stima (nessuna foto guardata oggi; conoscenza della chiesa): facciata in due ordini con tre portali, finestrone
//   centrale, timpano e volute; ritmo e misure di finestre e lesene; pendenze dei tetti (la carta le dà troppo basse: 1,7 m
//   sulle navate); la cupola e la lanterna sopra il tiburio; colori. Tutto in ricerca/misure/duomo.md.
import { suolo, gronda } from './mon-comuni.js';

const MARMO = '#ebe5d7', MARMO_OMBRA = '#d3ccb8', FIANCO = '#cfc5af', TIBURIO = '#d6cdb8', ZOCCOLO = '#a8a092',
  TETTO = '#a39d91', BUIO = '#3a3538', PORTA = '#4b3d33', GRIGIO_CUPOLA = '#8c949b', MATTONE = '#a35c42',
  MATTONE_SCURO = '#8f5440', PIOMBO = '#7f868c', ORO = '#d8b04a', CREMA_C = '#e6dccb', CORNICE_S = '#b99e86';

// riferimento della chiesa (dalla carta: facciata da (581,7; 1732,6) a (594,8; 1759,6))
const F = [588.25, 1746.1], U = [0.8997, -0.4365], W = [0.4365, 0.8997];
const P = (u, w) => [F[0] + U[0] * u + W[0] * w, F[1] + U[1] * u + W[1] * w];
const ANG_U = Math.atan2(U[1], U[0]), ANG_W = Math.atan2(W[1], W[0]);
const aUW = (x, y) => [(x - F[0]) * U[0] + (y - F[1]) * U[1], (x - F[0]) * W[0] + (y - F[1]) * W[1]];

export default {
  nome: 'Duomo e Cappella della Sindone',
  costruisci(t) {
    const { THREE, cerca, centro, vicini, colora, tornio, metti, scatola, appiattisci, nascosti, edifici, lato, lati, poligono,
      cornice, fascia, sagoma, archetto, rettangolo, disco, finestra, finestre, lesene, blocco, capanna, triangoli, anello,
      LISCIO } = t;
    const duomo = cerca('CATTEDRALE');
    if (!duomo.length) return false;
    const [eT, iT] = duomo[0];
    const cT = centro(eT);
    const [uT, wT] = aUW(cT.cx, cT.cy);
    if (Math.abs(uT - 46.2) > 3 || Math.abs(wT - 0.5) > 3) return false;   // la carta non è più quella di oggi

    // ---------- i pezzi della carta: navata (22,8 m), navata nord e sud (14 m), tiburio. Gli altri restano ricolorati.
    let iN = -1, iNord = -1, iSud = -1;
    const resto = [];
    for (const i of vicini(cT.cx, cT.cy, 60, (e) => e.d === 'chiesa' && !/SINDONE/i.test(e.n || ''))) {
      if (i === iT) continue;
      const e = edifici[i], c = centro(e), [u, w] = aUW(c.cx, c.cy), h = e.g - e.b;
      if (u < -1 || u > 72 || Math.abs(w) > 26) continue;
      if (u < 45 && h > 20) iN = i; else if (u < 45 && w > 0) iNord = i; else if (u < 45) iSud = i; else resto.push(i);
    }
    if (iN < 0 || iNord < 0 || iSud < 0) return false;
    const eN = edifici[iN], eNord = edifici[iNord], eSud = edifici[iSud];
    for (const i of [iN, iNord, iSud, iT]) nascosti.add(i);
    colora(resto, FIANCO, TETTO);                                           // blocco del Palazzo e sagrestia: si vedono poco

    const z0 = suolo(t, eN);
    const zA = gronda(t, eNord), zN = gronda(t, eN), zT = gronda(t, eT);
    const hA = zA - z0, hN = zN - z0;
    const ringN = anello(eN), ringNord = anello(eNord), ringSud = anello(eSud), ringT = anello(eT);

    // ---------- attrezzi miei: facce a mano (coordinate locali: x, quota, -y rispetto a F)
    const loc = (x, y, z) => [x - F[0], z, F[1] - y];
    const dv = (dx, dy, dz) => [dx, dz, -dy];
    const Pw = (u, w, h) => { const [x, y] = P(u, w); return [x, y, z0 + h]; };
    // una faccia (poligono convesso) con la normale verso "rif"
    function facce(lista, col, rif, fin = LISCIO) {
      const v = [];
      for (const pts of lista) {
        const q = pts.map(([x, y, z]) => loc(x, y, z));
        for (let k = 1; k + 1 < q.length; k++) {
          let [a, b, c] = [q[0], q[k], q[k + 1]];
          const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
            (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
          const r = typeof rif === 'function' ? rif(pts) : rif;
          if (n[0] * r[0] + n[1] * r[1] + n[2] * r[2] < 0) [b, c] = [c, b];
          v.push(...a, ...b, ...c);
        }
      }
      if (v.length) metti(triangoli(v), col, F[0], F[1], 0, 0, fin);
    }
    // tetto: come facce, ma senza fin (compaiono le righe di coppi)
    const tetto = (lista, col) => facce(lista, col, [0, 1, 0], null);
    // anello ridotto o ingrandito attorno al centro del tiburio
    const scalato = (k) => ringT.map(([x, y]) => [cT.cx + (x - cT.cx) * k, cT.cy + (y - cT.cy) * k]);
    // fascia di facce tra due anelli (uno sotto l'altro), per cupole a poligoni
    function fasciaAnelli(rA, zA_, rB, zB_, col) {
      const lista = [];
      const n = rA.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        lista.push([[...rA[i], zA_], [...rA[j], zA_], [...rB[j], zB_], [...rB[i], zB_]]);
      }
      facce(lista, col, (pts) => {
        const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length - cT.cx, my = pts.reduce((s, p) => s + p[1], 0) / pts.length - cT.cy;
        return [mx, 0.7, -my];
      });
    }
    function punta(r, zz, zApice, col) {
      const lista = r.map((p, i) => [[...p, zz], [...r[(i + 1) % r.length], zz], [cT.cx, cT.cy, zApice]]);
      facce(lista, col, (pts) => {
        const mx = pts.reduce((s, p) => s + p[0], 0) / 3 - cT.cx, my = pts.reduce((s, p) => s + p[1], 0) / 3 - cT.cy;
        return [mx, 0.8, -my];
      });
    }

    // ---------- corpo: navata alta, navate laterali, transetto (tutto in un pezzo con la navata), zoccolo e cornici
    poligono(ringN, z0 - 1.5, hN + 1.5, FIANCO, LISCIO);
    poligono(ringNord, z0 - 1.5, hA + 1.5, FIANCO, LISCIO);
    poligono(ringSud, z0 - 1.5, hA + 1.5, FIANCO, LISCIO);
    for (const r of [ringNord, ringSud]) {
      cornice(r, z0 - 1, 1.9, 0.18, ZOCCOLO);
      cornice(r, zA - 0.9, 0.9, 0.3, MARMO_OMBRA);
    }
    cornice(ringN, z0 - 1, 1.9, 0.18, ZOCCOLO);
    // ---------- tiburio ottagonale
    poligono(ringT, zN, zT - zN, TIBURIO, LISCIO);

    // ---------- tetti (la carta li dà troppo bassi: pendenze a stima)
    const [cx1, cy1] = P(23.2, 0.15);
    capanna(cx1, cy1, zN, { lu: 46.2, lv: 14.2, h: 3.2, col: TETTO, colTimpano: MARMO, ang: ANG_U });          // navata
    const [cx2, cy2] = P(46.45, -2.3);
    capanna(cx2, cy2, zN, { lu: 36.4, lv: 15.4, h: 3.4, col: TETTO, colTimpano: FIANCO, ang: ANG_W });          // transetto
    // navate laterali: tetto a una falda appoggiato alla navata
    tetto([[Pw(0.1, 15.3, hA - 0.2), Pw(38.8, 15.3, hA - 0.2), Pw(38.8, 7.0, hA + 2.6), Pw(0.1, 7.0, hA + 2.6)]], TETTO);
    tetto([[Pw(0.1, -15.3, hA - 0.2), Pw(35.6, -15.3, hA - 0.2), Pw(35.6, -6.7, hA + 2.6), Pw(0.1, -6.7, hA + 2.6)]], TETTO);
    tetto([[Pw(35.6, -15.3, hA - 0.2), Pw(39, -15.3, hA - 0.2), Pw(39, -6.7, hA + 2.6), Pw(35.6, -6.7, hA + 2.6)]], TETTO);
    // timpanetti d'estremità delle falde (verso la facciata)
    facce([[Pw(0.1, 15.3, hA - 0.2), Pw(0.1, 7.0, hA - 0.2), Pw(0.1, 7.0, hA + 2.6)]], FIANCO, dv(-U[0], -U[1], 0));
    facce([[Pw(0.1, -15.3, hA - 0.2), Pw(0.1, -6.7, hA - 0.2), Pw(0.1, -6.7, hA + 2.6)]], FIANCO, dv(-U[0], -U[1], 0));
    // cappella a sud-est della navata sud: piccolo tetto a due falde
    const [cx3, cy3] = P(37.35, -17.6);
    capanna(cx3, cy3, zA, { lu: 5.2, lv: 3.4, h: 1.3, col: TETTO, colTimpano: FIANCO, ang: ANG_W });

    // ================= FACCIATA di marmo bianco (stima: nessuna foto guardata) =================
    // s = 0 a nord, 30 a sud; centro 15; navata larga da s 7,9 a 22,1
    const fac = lato(P(0, 15), P(0, -15));
    const S0 = 7.9, S1 = 22.1, SC = 15;
    // gradini
    for (const [lv, top] of [[2.8, 0.25], [1.7, 0.6]]) {
      const [x, y] = fac.p(SC, lv / 2);
      blocco(x, y, z0 - 1.5, { lu: 31.6, h: 1.5 + top, lv, ang: fac.ang, col: '#bdb6a6' });
    }
    fascia(fac, z0 - 0.4, { h: 1.8, sp: 0.45, col: '#cfc8b6' });                            // zoccolo
    fascia(fac, z0 + 1.3, { h: hA - 2.3, sp: 0.25, col: MARMO });                           // ordine basso
    fascia(fac, z0 + hA - 2.2, { h: 0.5, sp: 0.45, col: MARMO_OMBRA });                     // architrave
    fascia(fac, z0 + hA - 1.0, { h: 1.0, sp: 0.85, col: MARMO_OMBRA });                     // cornicione
    fascia(fac, zA, { h: hN - hA, sp: 0.25, col: MARMO, da: S0, a: S1 });                   // ordine alto, solo sopra la navata
    fascia(fac, zN - 0.9, { h: 0.9, sp: 0.7, col: MARMO_OMBRA, da: S0 - 0.8, a: S1 + 0.8 });
    // lesene del piano basso
    for (const s of [0.7, S0, 12.2, 17.8, S1, 29.3]) {
      lesene(fac, z0 + 1.4, { da: s, a: s, n: 1, larga: 0.9, alta: hA - 3.6, sp: 0.3, col: MARMO_OMBRA, capitello: '#e0d9c6' });
    }
    // portale centrale (grande) e due laterali, con cornice rilevata
    sagoma(fac, SC, z0 + 1.3, archetto(5.2, 9.4), { col: MARMO_OMBRA, sp: 0.5, d: 0.1 });
    sagoma(fac, SC, z0 + 1.3, archetto(4.0, 8.4), { col: PORTA, sp: 0.56, d: 0.1 });
    sagoma(fac, SC, z0 + 1.3, rettangolo(0.18, 5.4), { col: MARMO_OMBRA, sp: 0.6, d: 0.1 });  // montante tra i battenti
    for (const s of [4.3, 25.7]) {
      sagoma(fac, s, z0 + 1.3, archetto(3.2, 6.3), { col: MARMO_OMBRA, sp: 0.4, d: 0.1 });
      sagoma(fac, s, z0 + 1.3, archetto(2.3, 5.5), { col: PORTA, sp: 0.46, d: 0.1 });
      finestra(fac, s, z0 + 8.6, { larga: 1.4, alta: 2.3, telaio: MARMO_OMBRA, margine: 0.3 });
    }
    // nicchie e riquadri nelle campate accanto al portale grande
    for (const s of [10.05, 19.95]) {
      sagoma(fac, s, z0 + 3.6, archetto(1.3, 3.4), { col: '#b5ac98', sp: 0.2, d: 0.1 });
      sagoma(fac, s, z0 + 8.2, rettangolo(2.2, 2.2), { col: '#ddd5c0', sp: 0.2, d: 0.1 });
    }
    // ordine alto: finestrone ad arco, lesene, nicchie
    finestra(fac, SC, zA + 1.3, { larga: 2.8, alta: 5.2, arco: true, telaio: MARMO_OMBRA, margine: 0.38 });
    lesene(fac, zA + 0.3, { da: 8.5, a: 21.5, n: 2, larga: 0.8, alta: hN - hA - 1.3, sp: 0.3, col: MARMO_OMBRA, capitello: '#e0d9c6' });
    for (const s of [10.9, 19.1]) sagoma(fac, s, zA + 2.2, archetto(0.9, 2.4), { col: '#b5ac98', sp: 0.2, d: 0.1 });
    // timpano con oculo
    sagoma(fac, SC, zN, [[-8, 0], [8, 0], [0, 3.8]], { col: MARMO, sp: 0.55, d: 0 });
    sagoma(fac, SC, zN + 0.35, [[-6.2, 0], [6.2, 0], [0, 2.9]], { col: '#e0d8c3', sp: 0.62, d: 0 });
    disco(fac, SC, zN + 1.2, { r: 1.05, col: MARMO_OMBRA, sp: 0.1, d: 0.62, tratti: 12 });
    disco(fac, SC, zN + 1.2, { r: 0.72, col: BUIO, d: 0.74, tratti: 12 });
    // volute laterali: dal cornicione delle navate alla navata (curva concava)
    for (const [ancora, verso] of [[S0, -1], [S1, 1]]) {
      const wv = 5.0, hv = 6.6, pts = [[0, 0], [verso * wv, 0]];
      for (let k = 1; k <= 8; k++) { const q = (k / 8) * (Math.PI / 2); pts.push([verso * wv * (1 - Math.sin(q)), hv * (1 - Math.cos(q))]); }
      sagoma(fac, ancora, zA, pts, { col: MARMO, sp: 0.45, d: 0 });
      disco(fac, ancora + verso * 4.0, zA + 1.0, { r: 0.8, col: MARMO_OMBRA, sp: 0.15, d: 0.3, tratti: 10 });
    }

    // ================= FIANCHI =================
    // fianco nord: lato esterno della navata laterale e muro alto della navata (spigoli veri della carta)
    const an = anello(eNord), as = anello(eSud), ac = ringN;
    const muroNord = lato(an[3], an[0]);                                    // da est a ovest, fuori a nord
    const muroSud = lato(as[0], as[1]);                                     // da ovest a est, fuori a sud
    const altoNord = lato(ac[0], ac[1]);                                    // muro della navata sopra la navata laterale
    const altoSud = lato(ac[2], ac[3]);
    for (const l of [muroNord, muroSud]) {
      const da = 1.2, a = l.len - 0.5;
      lesene(l, z0 + 0.8, { da, a, n: 7, larga: 0.9, alta: hA - 2.4, sp: 0.25, col: MARMO_OMBRA, capitello: '#ded6c1' });
      finestre(l, z0 + 4.2, { da, a, n: 6, larga: 1.7, alta: 5.4, arco: true, telaio: MARMO_OMBRA, margine: 0.22 });
    }
    for (const l of [altoNord, altoSud]) {
      const da = 0.8, a = l.len - 0.4;
      finestre(l, z0 + 17.0, { da, a, n: 6, larga: 1.5, alta: 3.3, arco: true, telaio: MARMO_OMBRA, margine: 0.22 });
      fascia(l, zN - 0.9, { h: 0.9, sp: 0.45, col: MARMO_OMBRA, da: 0, a: l.len });
    }
    // fianco sud del transetto
    const ts = lato(P(35.7, -20.15), P(54.0, -20.15));
    fascia(ts, z0 - 1, { h: 1.9, sp: 0.2, col: ZOCCOLO });
    fascia(ts, zN - 0.9, { h: 0.9, sp: 0.45, col: MARMO_OMBRA, da: 3.3, a: ts.len });
    fascia(ts, zA - 0.9, { h: 0.9, sp: 0.4, col: MARMO_OMBRA, da: 0, a: 3.3 });
    lesene(ts, z0 + 0.8, { da: 3.8, a: 16.8, n: 4, larga: 0.9, alta: hN - 2.4, sp: 0.25, col: MARMO_OMBRA, capitello: '#ded6c1' });
    finestre(ts, z0 + 5.6, { da: 3.8, a: 16.8, n: 3, larga: 2.0, alta: 7.2, arco: true, telaio: MARMO_OMBRA, margine: 0.25 });
    finestre(ts, z0 + 16.2, { da: 3.8, a: 16.8, n: 3, larga: 1.6, alta: 3.0, arco: true, telaio: MARMO_OMBRA, margine: 0.2 });
    finestra(ts, 1.65, z0 + 4.4, { larga: 1.2, alta: 4.4, arco: true, telaio: MARMO_OMBRA, margine: 0.2 });
    disco(ts, 10.75, zN + 1.3, { r: 1.3, col: MARMO_OMBRA, sp: 0.1, d: 0.3, tratti: 12 });
    disco(ts, 10.75, zN + 1.3, { r: 0.95, col: BUIO, d: 0.42, tratti: 12 });

    // ================= TIBURIO, cupola e lanterna (stima) =================
    cornice(ringT, zT - 0.8, 0.8, 0.35, MARMO_OMBRA);
    cornice(ringT, zN + 0.1, 0.5, 0.18, MARMO_OMBRA);
    for (const l of lati(ringT)) {
      finestra(l, l.len / 2, zN + 3.8, { larga: 1.5, alta: 4.0, arco: true, telaio: MARMO_OMBRA, margine: 0.22 });
      lesene(l, zN + 0.6, { da: 0.35, a: l.len - 0.35, n: 2, larga: 0.6, alta: zT - zN - 1.6, sp: 0.2, col: MARMO_OMBRA });
    }
    const profilo = [[1.0, 0], [0.97, 0.9], [0.88, 2.0], [0.74, 3.1], [0.55, 4.0], [0.38, 4.6], [0.3, 5.0]];
    for (let k = 0; k + 1 < profilo.length; k++) {
      fasciaAnelli(scalato(profilo[k][0]), zT + profilo[k][1], scalato(profilo[k + 1][0]), zT + profilo[k + 1][1], GRIGIO_CUPOLA);
    }
    const zL = zT + 5.0;
    poligono(scalato(0.3), zL, 3.0, MARMO, LISCIO);                          // lanterna
    for (const l of lati(scalato(0.3))) finestra(l, l.len / 2, zL + 0.7, { larga: 0.55, alta: 1.7, arco: true });
    cornice(scalato(0.3), zL + 3.0, 0.4, 0.2, MARMO_OMBRA);
    punta(scalato(0.34), zL + 3.4, zL + 5.6, GRIGIO_CUPOLA);
    metti(tornio([[0.1, 0], [0.1, 1.4], [0.001, 1.5]], 4), ORO, cT.cx, cT.cy, zL + 5.6, 0, LISCIO);

    // ================= CAMPANILE (ritocco del 21/11 mantenuto) =================
    for (const i of vicini(cT.cx, cT.cy, 70, (e) => e.d === 'campanile' && e.g - e.b > 40)) {
      const e = edifici[i];
      const c = centro(e);
      const p = t.pianta([[e, i]]);
      nascosti.add(i);
      const zc = suolo(t, e);
      const lq = Math.min(p.lu, p.lv);
      // Dalla foto di Gabinio "Palazzo Reale, veduta dall'alto" (dati/giudice/riferimenti/M04_1.jpg, guardata il 21/11/2026):
      // fusto di mattoni quasi cieco, in alto una finestra ad arco con un oculo sopra per lato; cella chiara di Juvarra con
      // un'apertura ad arco alta per lato e una finestrella sopra; cornici. Stime: le quote e le misure delle aperture.
      metti(scatola(lq, 48, lq), MATTONE, c.cx, c.cy, zc, p.ang, { conci: 0.9 });
      metti(scatola(lq * 0.92, 12, lq * 0.92), CREMA_C, c.cx, c.cy, zc + 48, p.ang, LISCIO);
      metti(scatola(lq + 0.5, 0.5, lq + 0.5), CREMA_C, c.cx, c.cy, zc + 47.6, p.ang, LISCIO);
      metti(scatola(lq + 0.3, 0.45, lq + 0.3), CREMA_C, c.cx, c.cy, zc + 59.6, p.ang, LISCIO);
      const quadro = (mezzo) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [c.cx + mezzo * (u * Math.cos(p.ang) - v * Math.sin(p.ang)),
        c.cy + mezzo * (u * Math.sin(p.ang) + v * Math.cos(p.ang))]);
      for (const l of lati(quadro(lq / 2))) {
        sagoma(l, l.len / 2, zc + 36.5, archetto(1.5, 3.8), { col: '#3a3538', d: 0.05 });
        disco(l, l.len / 2, zc + 43.6, { r: 0.75, col: '#3a3538', d: 0.05, tratti: 10 });
        sagoma(l, l.len / 2, zc + 22, rettangolo(0.6, 1.8), { col: '#3a3538', d: 0.05 });
      }
      for (const l of lati(quadro(lq * 0.46))) {
        sagoma(l, l.len / 2, zc + 49.6, archetto(Math.min(2.4, l.len * 0.4), 6.2), { col: '#3a3538', d: 0.05 });
        sagoma(l, l.len / 2, zc + 57.2, rettangolo(0.9, 1.1), { col: '#3a3538', d: 0.05 });
      }
      metti(tornio([[(lq / 2) * Math.SQRT2, 0], [0.1, 3]], 4, Math.PI / 4), PIOMBO, c.cx, c.cy, zc + 60, p.ang);
    }

    // ================= CAPPELLA DELLA SINDONE (come prima, con cornici e finestroni sul tamburo) =================
    const sindone = cerca('SINDONE');
    if (sindone.length) {
      const [es, is] = sindone[0];
      const cs = centro(es);
      appiattisci(is);
      colora([is], MATTONE_SCURO, MATTONE_SCURO);
      const z = gronda(t, es);
      // sui muri alti della carta (esagono con i lati lunghi di 9-11 m): finestroni ad arco e cornice in alto (stima)
      const ringS = anello(es);
      for (const l of lati(ringS)) {
        if (l.len > 7) finestra(l, l.len / 2, z - 15.0, { larga: 2.6, alta: 9.0, arco: true, telaio: CORNICE_S, margine: 0.35 });
      }
      cornice(ringS, z - 0.9, 0.9, 0.35, CORNICE_S);
      const r = Math.min(9.5, cs.r * 0.85);
      metti(tornio([[r, 0], [r, 5], [r * 1.05, 5], [r * 1.05, 5.8]], 6), MATTONE_SCURO, cs.cx, cs.cy, z, 0, LISCIO);
      // i vertici di un tornio a 6 lati stanno agli angoli (k * 60 - 90) gradi; la faccia sta in mezzo
      const esagono = (rr, fase) => Array.from({ length: 6 }, (_, k) => {
        const a = ((k * 60 + fase) * Math.PI) / 180 - Math.PI / 2;
        return [cs.cx + rr * Math.cos(a), cs.cy + rr * Math.sin(a)];
      });
      for (const l of lati(esagono(r, 0))) finestra(l, l.len / 2, z + 0.9, { larga: 3.0, alta: 3.5, arco: true, telaio: CORNICE_S, margine: 0.25 });
      // sei livelli di archetti, ognuno ruotato di 30 gradi e più stretto
      let zz = z + 5.8;
      for (let k = 0; k < 6; k++) {
        const rr = r * (0.92 - k * 0.12);
        metti(tornio([[rr, 0], [rr, 1.4], [rr * 0.86, 1.6]], 6, (k % 2) * (Math.PI / 6)), PIOMBO, cs.cx, cs.cy, zz, 0);
        for (const l of lati(esagono(rr, (k % 2) * 30))) sagoma(l, l.len / 2, zz + 0.25, archetto(Math.min(1.3, l.len * 0.4), 1.0), { col: BUIO, d: 0.04 });
        zz += 1.6;
      }
      metti(tornio([[1.6, 0], [1.6, 2.2], [0.3, 4.2]], 6), PIOMBO, cs.cx, cs.cy, zz, 0);
      metti(new THREE.SphereGeometry(0.7, 6, 4), ORO, cs.cx, cs.cy, zz + 4.6, 0);
    }
    void rettangolo; void MATTONE; void disco;
  },
};
