// Chiesa dei Santi Martiri, Via Garibaldi 25, all'angolo con Via Botero. Chiesa dei Gesuiti: prima pietra il 13/04/1577, progetto
// attribuito a Pellegrino Tibaldi; finita (cupola esclusa) nel 1612; cupola nuova di Carlo Giulio Quadrio nel 1708-1711, dopo l'assedio.
//
// COSA SI COSTRUISCE: i sette pezzi della carta (navata, due strisce di cappelle, tamburo "SS. MARTIRI", coro con il transetto, sagrestia,
// campanile), nascosti e rifatti: muri di mattoni, facciata di pietra e intonaco su Via Garibaldi, tamburo, cupola di piombo con le costole,
// lanterna alta, campanile di mattoni con la cella.
//
// MISURE (tutte le fonti in ricerca/misure/martiri.md)
// Verificate: pianta e gronde: navata 24,9 m, tamburo tondo di circa 14,4 m di diametro con gronda 33,4 m, coro 21,3 m, cappelle 16,7 e
//   13,7 m, sagrestia 15,4 m, campanile 6,9 x 7,0 m con gronda 47,1 m (carta tecnica del Comune, 13/11/2026). Sei nicchie con sei statue
//   di legno di Francesco Borelli sulla facciata; cupola 1708-1711 (it.wikipedia "Chiesa dei Santi Martiri (Torino)", 13/11/2026).
// Dedotte: la facciata guarda a nord-nord-est su Via Garibaldi, il fianco con il campanile dà su Via Botero (carta e OpenStreetMap
//   nel progetto, foto di Commons); cupola chiara di piombo con molte costole e lanterna (foto aerea 2023 del Comune, 25 cm per pixel;
//   foto Gabinio 082B13); tetto del campanile a piramide (foto aerea).
// Stima (dalle foto di Commons 3263/3265TorinoSsMartiri, Chiesa_dei_santi_Martiri_Torino, Torino_Chiesa_dei_Santi_Martiri_Esterno_Facciata,
//   Gabinio 082B13): quote della facciata (basamento 3,3 m, primo ordine fino a 15 m, secondo fino a 25 m, timpano fino a 28,6 m),
//   posizione di lesene, nicchie, rilievi e portale; altezza della cupola (7,8 m sopra il tamburo) e della lanterna; finestre del tamburo,
//   dei fianchi e del coro; tetti della navata (più bassi di quelli calcolati dalla carta, per stare dietro il timpano) e delle cappelle.
import { suolo, gronda } from './mon-comuni.js';

const PIETRA = '#a39e94', PIETRA_SC = '#918c83', PIETRA_CH = '#c6c0b3', INTONACO = '#e8e1d2', PANNELLO = '#ddd6c6', MATTONE = '#9e6c56',
  MATTONE_SC = '#8a5e4c', COPPI = '#a5624a', PIOMBO = '#a8afb3', PIOMBO_SC = '#949ca1', COSTOLA = '#c9ced0', BRONZO = '#866a4c',
  LEGNO = '#3f4a3e', BUIO = '#38343a', VETRO = '#333b48', STEMMA = '#a8533c', ORO = '#c9a24a', FERRO = '#2e2f33', RILIEVO = '#d6cebd',
  FIGURA = '#ada492', TAMBURO = '#e2dbca';

export default {
  nome: 'Santi Martiri',
  costruisci(t) {
    const { THREE, pezzoVicino, anello, giro, nascosti, lato, lati, poligono, cornice, sagoma, archetto, rettangolo, disco,
      lesene, blocco, metti, tornio, triangoli, capanna, falde, colonna, LISCIO } = t;

    const tamb = pezzoVicino(145.9, 1676.9);
    if (!tamb || tamb.d > 1.5 || tamb.e.n !== 'SS. MARTIRI') return false;
    const nave = pezzoVicino(155.1, 1694.6), ovest = pezzoVicino(143.6, 1697.1), est = pezzoVicino(165.2, 1691.1),
      coro = pezzoVicino(144.5, 1668.8), sacr = pezzoVicino(149.6, 1667.1), camp = pezzoVicino(155.2, 1677.0);
    const ok = (p, f) => p && p.d < 1.5 && f(p.e);
    if (!ok(nave, (e) => e.d === 'chiesa' && e.g - e.b > 22) || !ok(ovest, (e) => e.d === 'chiesa') || !ok(est, (e) => e.d === 'chiesa')
      || !ok(coro, (e) => e.m === 1 && !e.n) || !ok(sacr, (e) => e.m === 1) || !ok(camp, (e) => e.d === 'campanile')) return false;
    const tutti = [tamb, nave, ovest, est, coro, sacr, camp];
    if (new Set(tutti.map((p) => p.i)).size !== tutti.length) return false;
    for (const p of tutti) nascosti.add(p.i);

    const z0 = suolo(t, nave.e), zN = gronda(t, nave.e), zT = gronda(t, tamb.e), zK = gronda(t, camp.e);

    // ---------- attrezzi di questo file
    const X0 = 150, Y0 = 1680;
    // triangoli in coordinate della mappa [x, y, z]; ognuno guarda via dal punto "dentro"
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
    // i muri esterni di un pezzo della carta, con il "fuori" giusto
    const muriEsterni = (e) => {
      const p = anello(e);
      let area = 0;
      p.forEach((q, k) => { const r = p[(k + 1) % p.length]; area += q[0] * r[1] - r[0] * q[1]; });
      const out = [];
      p.forEach((q, k) => { const r = p[(k + 1) % p.length]; if (e.w[0][k] === '1') out.push(area > 0 ? lato(q, r) : lato(r, q)); });
      return out;
    };
    // distanza di un punto dalla retta per a e b
    const distanza = (a, b) => { const l = lato(a, b); return (x, y) => Math.abs((x - a[0]) * l.nx + (y - a[1]) * l.ny); };
    // tetto a una falda su una pianta qualsiasi: quota(x, y) = altezza sopra zb
    function tettoInclinato(punti, zb, quota, col) {
      const p = giro(punti);
      const tr = THREE.ShapeUtils.triangulateShape(p.map(([x, y]) => new THREE.Vector2(x, y)), []);
      superficie(tr.map((t3) => t3.map((k) => [p[k][0], p[k][1], zb + quota(p[k][0], p[k][1])])), col, (q) => [q[0], q[1], q[2] - 5]);
    }

    // ---------- la facciata: retta tra l'angolo su Via Botero (est) e quello verso ovest. s = 0 all'angolo est
    const pN = anello(nave.e);
    const PE = vicino(anello(est.e), 172.9, 1702.5), PW = vicino(anello(ovest.e), 153.3, 1713.2);
    const F = lato(PE, PW), L = F.len;
    const U = [F.nx, F.ny];                                            // verso Via Garibaldi (fuori dalla facciata)
    const sDi = (p) => (p[0] - PE[0]) * F.ux + (p[1] - PE[1]) * F.uy;
    const dDi = (p) => (p[0] - PE[0]) * F.nx + (p[1] - PE[1]) * F.ny;
    // la campata del portale: nella carta è un poco rientrata
    const sR0 = sDi(vicino(pN, 164.7, 1706.6)), sR1 = sDi(vicino(pN, 160.4, 1708.9));
    const m = (sR0 + sR1) / 2, wR = sR1 - sR0;
    const sNE = sDi(vicino(pN, 170.4, 1704.2)) - 0.55, sNO = sDi(vicino(pN, 154.7, 1712.5));   // i due spigoli della navata

    // ---------- muri: mattoni a vista (foto), zoccolo di pietra, cornicione di pietra
    const pezziMuro = [[nave, zN], [ovest, gronda(t, ovest.e)], [est, gronda(t, est.e)], [coro, gronda(t, coro.e)], [sacr, gronda(t, sacr.e)]];
    for (const [p, zg] of pezziMuro) {
      const g = giro(anello(p.e));
      poligono(g, z0 - 1.5, zg - 0.3 - (z0 - 1.5), MATTONE, { conci: 0.55 });
      cornice(g, z0 - 1.5, 2.6, 0.08, PIETRA);
      cornice(g, zg - 0.95, 0.5, 0.18, PIETRA_CH);
      cornice(g, zg - 0.45, 0.45, 0.42, PIETRA_CH);
    }
    // finestre delle cappelle, del coro e della sagrestia (stima: nessuna foto da vicino)
    for (const [p, z, larga, alta, ogni] of [[est, z0 + 7.6, 1.6, 3.2, 6.5], [coro, z0 + 9.5, 2.0, 4.4, 7], [sacr, z0 + 5.5, 1.1, 2.0, 4.5]]) {
      for (const l of muriEsterni(p.e)) {
        const [mx, my] = l.p(l.len / 2);
        if (dDi([mx, my]) > -1.5 || l.len < 3) continue;                 // non sulla facciata
        const n = Math.max(1, Math.floor((l.len - 2) / ogni));
        for (let k = 0; k < n; k++) {
          const s = l.len * (k + 0.5) / n;
          const dalFronte = -dDi(l.p(s));
          if (p === est && dalFronte < 5.5) continue;                     // la prima campata è la facciata che gira l'angolo
          sagoma(l, s, z - 0.25, archetto(larga + 0.5, alta + 0.5), { col: PIETRA_CH, d: 0.05, sp: 0.06 });
          sagoma(l, s, z, archetto(larga, alta), { col: VETRO, d: 0.13 });
        }
      }
    }

    // ---------- tetti
    // navata: capanna di coppi dal fronte fino al tamburo, il colmo appena sotto la punta del timpano (stima)
    let tx = 0, ty = 0;
    const pt = anello(tamb.e);
    for (const [x, y] of pt) { tx += x; ty += y; }
    tx /= pt.length; ty /= pt.length;
    let RT = 0;
    for (const [x, y] of pt) RT += Math.hypot(x - tx, y - ty);
    RT /= pt.length;
    const dT = dDi([tx, ty]);
    // i due muri alti della navata, sopra i tetti delle cappelle: finestroni ad arco, e l'occhio vicino alla facciata (foto 3265). Stima
    for (const [a, b] of [[vicino(pN, 157.6, 1679.6), vicino(pN, 170.7, 1703.6)], [vicino(pN, 136.7, 1680.3), vicino(pN, 154.7, 1712.5)]]) {
      let l = lato(a, b);
      const [mx, my] = l.p(l.len / 2);
      if (l.nx * (tx - mx) + l.ny * (ty - my) > 0) l = lato(b, a);      // il fuori guarda via dal tamburo
      const dA = dDi(l.a), dB = dDi(l.b);
      const sDa = (d) => { const s = ((d - dA) / (dB - dA)) * l.len; return s > 1 && s < l.len - 1 ? s : null; };   // s alla distanza d dal fronte
      const sOcchio = sDa(-3.6);
      if (sOcchio !== null) {
        disco(l, sOcchio, z0 + 21.0, { r: 1.25, col: PIETRA_CH, d: 0.05, sp: 0.06, tratti: 14 });
        disco(l, sOcchio, z0 + 21.0, { r: 0.9, col: VETRO, d: 0.13, tratti: 14 });
      }
      for (const d of [-10.5, -17.5, -24.5]) {
        if (d < dT + RT + 1) continue;
        const s = sDa(d);
        if (s === null) continue;
        sagoma(l, s, z0 + 18.8, archetto(2.3, 4.4), { col: PIETRA_CH, d: 0.05, sp: 0.06 });
        sagoma(l, s, z0 + 19.05, archetto(1.8, 3.9), { col: VETRO, d: 0.13 });
      }
    }
    {
      const d0 = -0.35, lu = d0 - dT, sc = (sNE + sNO) / 2;
      const [cx, cy] = F.p(sc, (d0 + dT) / 2);
      capanna(cx, cy, zN + 0.02, { lu, lv: sNO - sNE + 0.7, h: 3.35, col: COPPI, colTimpano: MATTONE_SC, ang: Math.atan2(U[1], U[0]) });
    }
    // coro e transetto: il tetto calcolato dalla carta; dove le falde non arrivano (la striscia attorno al tamburo) un tetto piano di coppi
    falde(coro.e, COPPI, gronda(t, coro.e));
    poligono(giro(anello(coro.e)), gronda(t, coro.e), 0.03, '#9c604a', LISCIO);
    // cappelle e sagrestia: una falda che scende verso fuori
    {
      const lineaO = distanza(vicino(pN, 154.7, 1712.5), vicino(pN, 136.7, 1680.3));
      tettoInclinato(anello(ovest.e), gronda(t, ovest.e) + 0.05, (x, y) => Math.max(0, 1.3 - 0.33 * lineaO(x, y)), COPPI);
      const lineaE = distanza(vicino(pN, 170.7, 1703.6), vicino(pN, 157.6, 1679.6));
      tettoInclinato(anello(est.e), gronda(t, est.e) + 0.05, (x, y) => Math.max(0, 0.95 - 0.38 * lineaE(x, y)), COPPI);
      const ps = anello(sacr.e), strada = distanza(vicino(ps, 148.8, 1660.0), vicino(ps, 155.9, 1672.7));
      tettoInclinato(ps, gronda(t, sacr.e) + 0.05, (x, y) => Math.min(1.4, 0.32 * strada(x, y)), COPPI);
    }

    // ---------- facciata (pietra grigia e intonaco chiaro, foto). Quote sopra il suolo, stima dalle foto
    const D = 0.5, DU = D + 0.17;              // fronte del primo ordine; il secondo un poco più avanti, davanti ai mattoni della carta
    const lastra = (da, a, z, h, d0, d1, col, fin = LISCIO) => {
      const [x, y] = F.p((da + a) / 2, (d0 + d1) / 2);
      blocco(x, y, z, { lu: a - da, h, lv: d1 - d0, ang: F.ang, col, fin });
    };
    const QB = 3.3, Q1 = 15.0, Q2 = 25.0, QT = 28.6, WU = 15.0;
    const R0 = m - wR / 2, R1 = m + wR / 2;
    // muro del primo ordine, con la campata del portale rientrata
    lastra(0, R0, z0 - 1, 14.1, -0.6, D, INTONACO);
    lastra(R1, L, z0 - 1, 14.1, -0.6, D, INTONACO);
    lastra(R0, R1, z0 - 1, 14.1, -0.6, D - 0.45, INTONACO);
    // basamento di pietra con i riquadri chiari
    lastra(0, R0, z0 - 1, 1 + QB, -0.6, D + 0.12, PIETRA);
    lastra(R1, L, z0 - 1, 1 + QB, -0.6, D + 0.12, PIETRA);
    lastra(R0, R1, z0 - 1, 1.9, -0.6, D - 0.3, PIETRA);
    lastra(-0.1, L + 0.1, z0 + QB - 0.2, 0.35, D, D + 0.3, PIETRA_CH);
    const SP = [0.7, m - 6.75, m - 3.15, m + 3.15, m + 6.75, L - 0.7];  // le sei lesene del primo ordine
    const baie = [(SP[0] + SP[1]) / 2, (SP[1] + SP[2]) / 2, (SP[3] + SP[4]) / 2, (SP[4] + SP[5]) / 2];
    for (const s of baie) sagoma(F, s, z0 + 0.5, rettangolo(2.0, 2.3), { col: PANNELLO, d: D + 0.13 });
    // lesene di pietra grigia, con il piedistallo nel basamento e il capitello chiaro
    for (const s of SP) {
      lastra(s - 0.85, s + 0.85, z0 - 1, 1 + QB, D, D + 0.42, PIETRA_SC);
      lesene(F, z0 + QB, { da: s, a: s, n: 1, larga: 1.4, alta: 9.1, sp: D + 0.32, col: PIETRA });
      lastra(s - 0.9, s + 0.9, z0 + 12.35, 0.65, D, D + 0.5, PIETRA_CH);
    }
    // trabeazione del primo ordine
    lastra(-0.1, L + 0.1, z0 + 13.0, 0.55, D, D + 0.42, PIETRA_CH);
    lastra(-0.1, L + 0.1, z0 + 13.55, 0.7, D, D + 0.25, INTONACO);
    lastra(-0.35, L + 0.35, z0 + 14.25, 0.75, D, D + 0.95, PIETRA_CH);
    lastra(-0.35, L + 0.35, z0 + 14.18, 0.07, D + 0.6, D + 0.9, '#77736b');      // la riga scura dei dentelli
    // nicchie con le statue (quattro nel primo ordine), timpanino sopra, riquadro con il rilievo più in alto
    function statua(l, s, z, alta, d) {
      const [x, y] = l.p(s, d);
      const k = alta / 2.6;
      blocco(x, y, z, { lu: 0.9 * k, h: 0.3, lv: 0.6 * k, ang: l.ang, col: PIETRA_CH });
      metti(tornio([[0.4 * k, 0], [0.34 * k, 0.5 * k], [0.27 * k, 1.2 * k], [0.33 * k, 1.85 * k], [0.15 * k, 2.05 * k], [0.001, 2.05 * k]], 6), BRONZO, x, y, z + 0.3, 0, LISCIO);
      metti(tornio([[0.1 * k, 0], [0.19 * k, 0.12 * k], [0.17 * k, 0.34 * k], [0.001, 0.44 * k]], 6), BRONZO, x, y, z + 0.3 + 2.05 * k, 0, LISCIO);
    }
    function nicchia(l, s, z, larga, alta, d, timpano) {
      sagoma(l, s, z - 0.3, archetto(larga + 0.6, alta + 0.55), { col: PIETRA_CH, d, sp: 0.12 });
      sagoma(l, s, z, archetto(larga, alta), { col: '#8e897f', d: d + 0.14 });
      statua(l, s, z + 0.05, alta * 0.78, d + 0.42);
      if (timpano) sagoma(l, s, z + alta + 0.35, [[-larga / 2 - 0.55, 0], [larga / 2 + 0.55, 0], [0, 0.75]], { col: PIETRA_CH, d, sp: 0.35 });
    }
    for (const s of baie) {
      nicchia(F, s, z0 + 4.3, 1.55, 3.6, D, true);
      sagoma(F, s, z0 + 9.4, rettangolo(2.3, 2.5), { col: PIETRA_CH, d: D, sp: 0.12 });
      sagoma(F, s, z0 + 9.55, rettangolo(1.95, 2.2), { col: RILIEVO, d: D + 0.13 });
      sagoma(F, s, z0 + 9.75, [[-0.35, 0], [0.4, 0], [0.3, 1.0], [0.45, 1.25], [0.1, 1.75], [-0.25, 1.4], [-0.45, 0.6]], { col: FIGURA, d: D + 0.14, sp: 0.06 });
    }
    // portale: cornice, porta, iscrizione, timpano curvo spezzato con lo stemma, grande rilievo sopra
    const Dp = D - 0.45;
    sagoma(F, m, z0 + 0.9, rettangolo(4.1, 7.0), { col: PIETRA_CH, d: Dp, sp: 0.2 });
    sagoma(F, m, z0 + 0.9, rettangolo(3.0, 6.2), { col: LEGNO, d: Dp + 0.22 });
    sagoma(F, m, z0 + 0.9, rettangolo(0.07, 6.2), { col: '#2d362c', d: Dp + 0.23 });
    for (const h of [2.0, 4.0]) sagoma(F, m, z0 + 0.9 + h, rettangolo(3.0, 0.07), { col: '#2d362c', d: Dp + 0.23 });
    sagoma(F, m, z0 + 7.3, rettangolo(3.6, 0.65), { col: '#6f6a60', d: Dp + 0.22 });
    for (let k = 0; k < 2; k++) sagoma(F, m, z0 + 7.45 + k * 0.22, rettangolo(3.0, 0.06), { col: '#c9b47a', d: Dp + 0.23 });
    for (const lato2 of [-1, 1]) {
      const arco = [];
      for (let k = 0; k <= 5; k++) { const q = (k / 10) * Math.PI; arco.push([lato2 * 2.4 * Math.cos(q), 1.3 * Math.sin(q)]); }
      const dentro2 = arco.slice().reverse().map(([u, h]) => [u * 0.82, h * 0.6]);
      sagoma(F, m, z0 + 8.0, [...arco, ...dentro2], { col: PIETRA_CH, d: Dp + 0.05, sp: 0.5 });
    }
    disco(F, m, z0 + 9.05, { r: 0.75, col: ORO, d: Dp + 0.3, sp: 0.15, tratti: 12 });
    disco(F, m, z0 + 9.05, { r: 0.55, col: STEMMA, d: Dp + 0.46, tratti: 12 });
    sagoma(F, m, z0 + 10.1, rettangolo(4.6, 2.6), { col: PIETRA_CH, d: Dp, sp: 0.15 });
    sagoma(F, m, z0 + 10.25, rettangolo(4.2, 2.3), { col: RILIEVO, d: Dp + 0.16 });
    for (const u of [-1.2, 1.2]) sagoma(F, m + u, z0 + 10.4, [[-0.5, 0], [0.5, 0], [0.35, 1.2], [0.5, 1.6], [0.1, 1.95], [-0.3, 1.5], [-0.55, 0.7]], { col: FIGURA, d: Dp + 0.17, sp: 0.06 });
    // gradini davanti al portale (foto)
    for (let k = 0; k < 5; k++) lastra(m - 4.6 - 0.25 * k, m + 4.6 + 0.25 * k, z0 - 1, 1.9 - 0.18 * k, Dp, D + 0.4 + 0.5 * k, k % 2 ? '#b5afa3' : '#a9a397');

    // timpanino sopra la campata del portale
    {
      const W = 7.9, H = 1.9;
      sagoma(F, m, z0 + Q1, [[-W / 2 + 0.4, 0], [W / 2 - 0.4, 0], [0, H - 0.35]], { col: INTONACO, d: D - 0.3, sp: 0.6 });
      sagoma(F, m, z0 + Q1 - 0.05, [[-W / 2, 0], [0, H], [W / 2, 0], [W / 2 - 0.7, 0], [0, H - 0.45], [-W / 2 + 0.7, 0]], { col: PIETRA_CH, d: D - 0.3, sp: 1.15 });
    }

    // secondo ordine: muro, piedistallo, quattro lesene, due nicchie con le statue, finestrone ad arco con le colonnine
    lastra(m - WU / 2, m + WU / 2, z0 + Q1 - 0.6, Q2 - Q1 + 0.6, -0.6, DU - 0.15, INTONACO);
    lastra(m - WU / 2 - 0.1, m + WU / 2 + 0.1, z0 + Q1, 1.2, DU - 0.15, DU + 0.1, PIETRA);
    for (const u of [-6.75, -3.15, 3.15, 6.75]) {
      lesene(F, z0 + Q1 + 1.2, { da: m + u, a: m + u, n: 1, larga: 1.25, alta: 6.6, sp: DU + 0.12, col: PIETRA });
      lastra(m + u - 0.8, m + u + 0.8, z0 + Q2 - 2.6, 0.6, DU - 0.15, DU + 0.3, PIETRA_CH);
    }
    for (const u of [-4.95, 4.95]) nicchia(F, m + u, z0 + Q1 + 2.1, 1.35, 3.2, DU - 0.15, true);
    sagoma(F, m, z0 + Q1 + 1.7, archetto(3.5, 5.6), { col: PIETRA_CH, d: DU - 0.15, sp: 0.18 });
    sagoma(F, m, z0 + Q1 + 2.0, archetto(2.6, 4.9), { col: VETRO, d: DU + 0.05 });
    sagoma(F, m, z0 + Q1 + 2.0, rettangolo(0.07, 4.2), { col: '#6d747d', d: DU + 0.06 });
    sagoma(F, m, z0 + Q1 + 4.2, rettangolo(2.6, 0.07), { col: '#6d747d', d: DU + 0.06 });
    for (const u of [-1.55, 1.55]) { const [x, y] = F.p(m + u, DU + 0.15); colonna(x, y, z0 + Q1 + 2.0, { r: 0.2, h: 3.4, col: PIETRA_CH, lati: 6 }); }
    {
      const arco = [];
      for (let k = 0; k <= 8; k++) { const q = (k / 8) * Math.PI; arco.push([2.05 * Math.cos(q), 0.8 * Math.sin(q)]); }
      sagoma(F, m, z0 + Q1 + 7.5, [...arco, ...arco.slice().reverse().map(([u, h]) => [u * 0.85, h * 0.45])], { col: PIETRA_CH, d: DU - 0.15, sp: 0.45 });
    }
    // trabeazione con i modiglioni e il timpano grande
    lastra(m - WU / 2 - 0.15, m + WU / 2 + 0.15, z0 + Q2 - 2.0, 0.55, DU - 0.15, DU + 0.3, PIETRA_CH);
    lastra(m - WU / 2 - 0.15, m + WU / 2 + 0.15, z0 + Q2 - 1.45, 0.7, DU - 0.15, DU + 0.1, INTONACO);
    lastra(m - WU / 2 - 0.45, m + WU / 2 + 0.45, z0 + Q2 - 0.75, 0.75, DU - 0.15, DU + 0.85, PIETRA_CH);
    for (let k = 0; k < 15; k++) {
      const s = m - WU / 2 + (k + 0.5) * WU / 15;
      lastra(s - 0.16, s + 0.16, z0 + Q2 - 1.0, 0.25, DU + 0.1, DU + 0.65, PIETRA_CH);
    }
    {
      const W = WU + 1.0, H = QT - Q2;
      sagoma(F, m, z0 + Q2, [[-W / 2 + 0.4, 0], [W / 2 - 0.4, 0], [0, H - 0.4]], { col: INTONACO, d: -0.6, sp: DU + 0.45 });
      sagoma(F, m, z0 + Q2 - 0.05, [[-W / 2, 0], [0, H], [W / 2, 0], [W / 2 - 0.85, 0], [0, H - 0.6], [-W / 2 + 0.85, 0]], { col: PIETRA_CH, d: -0.4, sp: DU + 1.25 });
      const [x, y] = F.p(m, DU - 0.1);
      metti(tornio([[0.35, 0], [0.35, 0.3], [0.25, 0.45], [0.3, 1.0], [0.12, 1.25], [0.001, 1.35]], 6), BRONZO, x, y, z0 + Q2 + 0.6, 0, LISCIO);
      const [cx, cy] = F.p(m, 0);
      blocco(cx, cy, z0 + QT - 0.1, { lu: 0.7, h: 0.5, lv: 0.6, ang: F.ang, col: PIETRA_CH });
      blocco(cx, cy, z0 + QT + 0.4, { lu: 0.12, h: 1.5, lv: 0.12, ang: F.ang, col: FERRO });
      blocco(cx, cy, z0 + QT + 1.3, { lu: 0.75, h: 0.1, lv: 0.12, ang: F.ang, col: FERRO });
    }
    // il basamento di pietra e la prima lesena girano l'angolo su Via Botero (foto 3265)
    {
      const l = muriEsterni(est.e).find((q) => q.len > 10);
      if (l) {
        // s misurato dall'angolo della facciata
        const S = (s) => (Math.hypot(l.a[0] - PE[0], l.a[1] - PE[1]) < 1 ? s : l.len - s);
        const [x1, y1] = l.p(S(2.7), 0.12);
        blocco(x1, y1, z0 - 1, { lu: 5.4, h: 1 + QB, lv: 0.24, ang: l.ang, col: PIETRA });
        lesene(l, z0 + QB, { da: S(4.8), a: S(4.8), n: 1, larga: 1.2, alta: 9.1, sp: 0.3, col: PIETRA });
        lesene(l, z0 + QB, { da: S(0.55), a: S(0.55), n: 1, larga: 1.0, alta: 9.1, sp: 0.35, col: PIETRA });
        const [x2, y2] = l.p(S(2.7), 0.2);
        blocco(x2, y2, z0 + 13.0, { lu: 5.4, h: 2.0, lv: 0.4, ang: l.ang, col: PIETRA_CH });
      }
    }

    // ---------- il tamburo tondo (pianta della carta): intonaco chiaro, otto finestre tra coppie di lesene, cornicione
    const NL = 24;
    metti(tornio([[RT, 0], [RT, zT - 0.8 - (z0 - 1.5)]], NL), TAMBURO, tx, ty, z0 - 1.5, 0, LISCIO);
    metti(tornio([[RT + 0.15, 0], [RT + 0.15, 0.4], [RT + 0.55, 0.75], [RT + 0.55, 1.05], [RT - 0.2, 1.05]], NL), PIETRA_CH, tx, ty, zT - 0.85, 0, LISCIO);
    const tangente = (q, r = RT) => lato([tx + r * Math.cos(q - 0.03), ty + r * Math.sin(q - 0.03)], [tx + r * Math.cos(q + 0.03), ty + r * Math.sin(q + 0.03)]);
    for (let k = 0; k < 8; k++) {
      const q = (k / 8) * 2 * Math.PI + 0.2;
      const l = tangente(q);
      sagoma(l, l.len / 2, zN + 1.6, archetto(2.2, 4.6), { col: PIETRA_CH, d: 0.04, sp: 0.06 });
      sagoma(l, l.len / 2, zN + 1.85, archetto(1.6, 4.1), { col: VETRO, d: 0.12 });
      const l2 = tangente(q + Math.PI / 8);
      for (const u of [-0.6, 0.6]) {
        const [x, y] = l2.p(l2.len / 2 + u, 0.05);
        blocco(x, y, zN - 0.5, { lu: 0.75, h: zT - zN - 0.3, lv: 0.14, ang: l2.ang, col: PIETRA_CH });
      }
    }

    // ---------- la cupola (Quadrio, 1708-1711): calotta di piombo un poco rialzata, sedici costole chiare
    const zC = zT + 0.2, RC = RT - 0.25, HC = 7.8, ANG = 1.36;
    const prof = [];
    for (let k = 0; k <= 8; k++) { const a = (k / 8) * ANG; prof.push([RC * Math.cos(a), HC * Math.sin(a)]); }
    metti(tornio([[RT - 0.1, 0], [RC + 0.05, 0.25], [RC, 0.3]], NL), PIOMBO_SC, tx, ty, zC - 0.2, 0, LISCIO);
    metti(tornio(prof, 32), PIOMBO, tx, ty, zC, 0, LISCIO);
    const costole = [];
    for (let k = 0; k < 16; k++) {
      const q = (k / 16) * 2 * Math.PI;
      const c = Math.cos(q), s = Math.sin(q), lx = -s * 0.14, ly = c * 0.14;
      for (let j = 0; j + 1 < prof.length; j++) {
        const [r0, h0] = prof[j], [r1, h1] = prof[j + 1];
        const a = [tx + c * (r0 + 0.05), ty + s * (r0 + 0.05), zC + h0 + 0.03], b = [tx + c * (r1 + 0.05), ty + s * (r1 + 0.05), zC + h1 + 0.03];
        const am = [tx + c * (r0 + 0.17), ty + s * (r0 + 0.17), zC + h0 + 0.1], bm = [tx + c * (r1 + 0.17), ty + s * (r1 + 0.17), zC + h1 + 0.1];
        costole.push(...quad([a[0] - lx, a[1] - ly, a[2]], [b[0] - lx, b[1] - ly, b[2]], bm, am));
        costole.push(...quad([b[0] + lx, b[1] + ly, b[2]], [a[0] + lx, a[1] + ly, a[2]], am, bm));
      }
    }
    superficie(costole, COSTOLA, (p) => [tx, ty, p[2] - 2], LISCIO);

    // ---------- lanterna alta (foto Gabinio): otto finestre ad arco tra lesene, cornice, cupolino di piombo, palla e croce
    const zL = zC + HC * Math.sin(ANG) - 0.2, RL = 1.8, HL = 4.4;
    metti(tornio([[RL + 0.35, 0], [RL + 0.35, 0.45], [RL, 0.55]], 16), PIETRA_CH, tx, ty, zL, 0, LISCIO);
    metti(tornio([[RL, 0], [RL, HL]], 16), TAMBURO, tx, ty, zL + 0.5, 0, LISCIO);
    for (let k = 0; k < 8; k++) {
      const q = (k / 8) * 2 * Math.PI + 0.2;
      const l = tangente(q, RL);
      sagoma(l, l.len / 2, zL + 1.1, archetto(0.85, 2.6), { col: BUIO, d: 0.05 });
      const [x, y] = tangente(q + Math.PI / 8, RL).p(0.03, 0.05);
      blocco(x, y, zL + 0.6, { lu: 0.35, h: HL - 0.2, lv: 0.12, ang: q + Math.PI / 8 + Math.PI / 2, col: PIETRA_CH });
    }
    metti(tornio([[RL, 0], [RL + 0.35, 0.2], [RL + 0.35, 0.5], [RL - 0.1, 0.55]], 16), PIETRA_CH, tx, ty, zL + 0.5 + HL, 0, LISCIO);
    const zCu = zL + HL + 1.0;
    metti(tornio([[RL - 0.1, 0], [RL - 0.3, 0.6], [1.15, 1.25], [0.45, 1.75], [0.18, 1.85]], 16), PIOMBO, tx, ty, zCu, 0, LISCIO);
    metti(tornio([[0.18, 0], [0.3, 0.15], [0.3, 0.4], [0.001, 0.6]], 8), ORO, tx, ty, zCu + 1.8, 0, LISCIO);
    blocco(tx, ty, zCu + 2.3, { lu: 0.12, h: 1.6, lv: 0.12, ang: F.ang, col: FERRO });
    blocco(tx, ty, zCu + 3.3, { lu: 0.8, h: 0.1, lv: 0.12, ang: F.ang, col: FERRO });

    // ---------- il campanile su Via Botero: mattoni, lesene d'angolo e cornici di pietra, cella con un arco per lato e la balaustra,
    // cornicione, tetto basso a piramide (foto aerea), palla
    const pk = giro(anello(camp.e));
    let kx = 0, ky = 0;
    for (const [x, y] of pk) { kx += x; ky += y; }
    kx /= pk.length; ky /= pk.length;
    poligono(pk, z0 - 1, zK - 0.9 - (z0 - 1), MATTONE, { conci: 0.55 });
    cornice(pk, z0 - 1, 2.6, 0.1, PIETRA);
    for (const z of [zN + 0.4, zK - 16.5, zK - 8.3]) cornice(pk, z, 0.55, 0.2, PIETRA_CH);
    cornice(pk, zK - 1.3, 0.5, 0.22, PIETRA_CH);
    cornice(pk, zK - 0.9, 0.75, 0.55, PIETRA_CH);
    for (const l of lati(pk)) {
      const mm = l.len / 2;
      for (const s of [0.45, l.len - 0.45]) {
        const [x, y] = l.p(s, 0.08);
        blocco(x, y, z0 + 1.5, { lu: 0.9, h: zK - 1.3 - z0 - 1.5, lv: 0.16, ang: l.ang, col: PIETRA_CH });
      }
      sagoma(l, mm, zK - 7.6, archetto(3.0, 5.6), { col: PIETRA_CH, d: 0.06, sp: 0.08 });
      sagoma(l, mm, zK - 7.4, archetto(2.3, 5.1), { col: BUIO, d: 0.15 });
      sagoma(l, mm, zK - 7.7, rettangolo(2.7, 1.05), { col: PIETRA_CH, d: 0.17, sp: 0.12 });            // balaustra
      for (let k = 0; k < 5; k++) sagoma(l, mm - 1.0 + k * 0.5, zK - 7.5, rettangolo(0.16, 0.7), { col: '#aaa395', d: 0.3 });
      for (const z of [zK - 14.0, zN + 2.0]) {
        sagoma(l, mm, z - 0.2, rettangolo(1.2, 2.4), { col: PIETRA_CH, d: 0.06 });
        sagoma(l, mm, z, rettangolo(0.8, 2.0), { col: VETRO, d: 0.1 });
      }
    }
    {
      const base = t.allarga(pk, 0.5), zt = zK - 0.15, ht = 2.6, cima = [kx, ky, zt + ht];
      const falda = [];
      for (let k = 0; k < base.length; k++) {
        const a = base[k], b = base[(k + 1) % base.length];
        falda.push([[a[0], a[1], zt], [b[0], b[1], zt], cima]);
      }
      superficie(falda, COPPI, () => [kx, ky, zt - 1]);
      const spigoli = [];
      for (const a of base) {
        const dx = a[0] - kx, dy = a[1] - ky, ll = Math.hypot(dx, dy) || 1, ox = -dy / ll * 0.14, oy = dx / ll * 0.14;
        const p0 = [a[0], a[1], zt + 0.05], p1 = [kx, ky, cima[2]];
        spigoli.push(...quad([p0[0] - ox, p0[1] - oy, p0[2]], [p1[0], p1[1], p1[2] - 0.05], [p1[0], p1[1], p1[2] + 0.06], [p0[0], p0[1], p0[2] + 0.14]));
        spigoli.push(...quad([p0[0] + ox, p0[1] + oy, p0[2]], [p0[0], p0[1], p0[2] + 0.14], [p1[0], p1[1], p1[2] + 0.06], [p1[0], p1[1], p1[2] - 0.05]));
      }
      superficie(spigoli, PIETRA_CH, () => [kx, ky, zt - 1], LISCIO);
      metti(tornio([[0.22, 0], [0.36, 0.18], [0.36, 0.45], [0.001, 0.68]], 6), PIETRA_CH, kx, ky, cima[2] - 0.1, 0, LISCIO);
    }
  },
};
