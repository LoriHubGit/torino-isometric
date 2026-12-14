// Sacro Cuore di Maria (25/11/2026): chiesa neogotica di San Salvario, Carlo Ceppi con Stefano Molli (progetto 1884),
// costruita 1890-1898, ricostruita 1947-1955 dopo le bombe del 1943 "fedele al progetto" (it.wikipedia 25/11/2026).
// Quadrato San Salvario-Valentino (angolo sud-ovest UTM 395910, 4989205). Coordinate: metri dall'angolo sud-ovest del quadrato.
// Misure ed etichette: ricerca/misure/sacrocuoremaria.md.
//
// COME È FATTA
// Facciata a sud-ovest (dedotto: i due campanili sono i pezzi "campanile" a sud della carta), asse della chiesa che va verso
// nord-nord-est. Dietro la navata c'è l'abside rotonda (anello basso) e sopra, al centro, il tamburo ottagonale con la cupola scura.
// Pianta dritta in un sistema ruotato: u = lungo la facciata (verso est-sud-est, -13,7 gradi), v = lungo la navata (verso l'abside).
// Origine (17, 651) = davanti alla facciata, a metà. Misure in u e v prese dagli anelli della carta (verificato, scarto sotto 0,6 m).
//   navata      u -9..10,2     v -3..32      (gronda 21,3 m, carta)
//   navate lat. u -13,3..-9 e 9..13,6   v 4..31   (gronda 8,5 m, carta)
//   campanili   u -12,9..-4,6 e 4,3..12,6   v -3,8..4,2   (carta: alti 35 m)
//   abside      cerchio di raggio 12,4 attorno a (1,5; 37,2)   (gronda 19 m, carta)
//   tamburo     ottagono con lato piatto verso -v, centro (1,5; 37,0), apotema 5,5   (gronda 31,3 m, carta)
// I 7 pezzi della carta si nascondono e si ricostruiscono. Colori da tre foto di Commons (intonaco color pesca, cupola e
// guglie in ardesia scura). Sopra le gronde (guglie, cupola, tetti) e tutte le finestre sono stime dalle foto.
import { suolo, gronda } from './mon-comuni.js';

const PL = '#dab48f', PL2 = '#e6c7a4', TRIM = '#eeddc2', OMBRA = '#c19a77', CORN = '#e3c4a0', ZOC = '#c4a082',
  ARDESIA = '#474d5b', ARDESIA2 = '#3a404d', FRIGIO = '#a98264', ORO = '#c2a27e',
  COPPI = '#a9654a', PIETRA_CUPOLA = '#b9ad97';   // 08/12: navata, navatelle e abside di coppi, cupola in pietra chiara (foto aerea 2018)

export default {
  nome: 'Sacro Cuore di Maria',
  quadrato: 'q_395910_4989205',
  costruisci(t) {
    const { pezzoVicino, nascosti, lato, poligono, cornice, fascia, sagoma, archetto, rettangolo, disco, finestre, finestra,
      blocco, metti, capanna, estrudi, lesene, tornio, LISCIO } = t;

    // ---------- i pezzi della carta (centri 25/11/2026), con controllo del tipo
    const centri = {
      nave: [20.1, 662.3, 'chiesa'], latO: [10.9, 669.3, 'chiesa'], latE: [32.0, 663.4, 'chiesa'],
      torE: [25.5, 647.7, 'campanile'], torO: [7.8, 652.5, 'campanile'], tamburo: [27.3, 686.7, 'chiesa'], abside: [28.4, 687.2, 'chiesa'],
    };
    const Z = {};
    for (const [nome, [x, y, tipo]] of Object.entries(centri)) {
      const p = pezzoVicino(x, y);
      if (!p || p.d > 3 || p.e.d !== tipo) return false;
      Z[nome] = p;
    }
    if (!/SACRO CUORE DI MARIA/i.test(Z.nave.e.n || '')) return false;
    for (const p of Object.values(Z)) nascosti.add(p.i);

    // ---------- quote (metri della scena)
    const z0 = suolo(t, Z.nave.e);
    const zN = gronda(t, Z.nave.e);                                          // gronda navata: carta
    const zL = gronda(t, Z.latO.e) / 2 + gronda(t, Z.latE.e) / 2;            // gronda navate laterali: carta
    const zA = gronda(t, Z.abside.e);                                        // gronda abside: carta
    const zD = gronda(t, Z.tamburo.e);                                       // gronda tamburo: carta
    const zT = (gronda(t, Z.torE.e) + gronda(t, Z.torO.e)) / 2;              // cima dei campanili (sotto la guglia): carta
    if (zN - z0 < 17 || zN - z0 > 24 || zT - z0 < 28 || zD - zA < 8 || zL - z0 < 6) return false;

    // ---------- sistema ruotato
    const O = [17, 651], U = [0.9715, -0.237], V = [0.237, 0.9715];
    const ANG = Math.atan2(U[1], U[0]), ANGV = ANG + Math.PI / 2;
    const Pt = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
    const rett = (u0, u1, v0, v1) => [Pt(u0, v0), Pt(u1, v0), Pt(u1, v1), Pt(u0, v1)];
    const F = {
      S: (u0, u1, v) => lato(Pt(u0, v), Pt(u1, v)),   // guarda -v; s = u - u0
      N: (u0, u1, v) => lato(Pt(u1, v), Pt(u0, v)),   // guarda +v; s = u1 - u
      E: (v0, v1, u) => lato(Pt(u, v0), Pt(u, v1)),   // guarda +u; s = v - v0
      W: (v0, v1, u) => lato(Pt(u, v1), Pt(u, v0)),   // guarda -u; s = v1 - v
    };
    const prisma = (u0, u1, v0, v1, za, zb, col) => poligono(rett(u0, u1, v0, v1), za, zb - za, col, LISCIO);
    const giroCorn = (u0, u1, v0, v1, z, h, sp, col) => cornice(rett(u0, u1, v0, v1), z, h, sp, col);
    // fila di archetti ciechi (fregio ad archi pensili) lungo un muro
    function fregio(l, z, { da = 0, a = l.len, passo = 0.75, h = 0.55, col = FRIGIO }) {
      const n = Math.max(1, Math.round((a - da) / passo));
      for (let k = 0; k < n; k++) sagoma(l, da + ((k + 0.5) * (a - da)) / n, z, archetto((a - da) / n * 0.66, h, 4), { col, d: 0.07 });
    }
    // un ottagono regolare con i lati piatti allineati agli assi u e v; apotema a, centro (cu, cv), in senso antiorario
    const ottagono = (cu, cv, a, extra = 0) => {
      const R = (a + extra) / Math.cos(Math.PI / 8), pts = [];
      for (let k = 0; k < 8; k++) {
        const th = ANG + Math.PI / 8 + (k * Math.PI) / 4;
        const [cx, cy] = Pt(cu, cv);
        pts.push([cx + R * Math.cos(th), cy + R * Math.sin(th)]);
      }
      return pts;
    };
    // croce piccola in cima: x, y mondo, z base
    const croce = (x, y, z, s = 1) => {
      blocco(x, y, z, { lu: 0.16 * s, h: 1.5 * s, lv: 0.16 * s, ang: ANG, col: ORO });
      blocco(x, y, z + 0.8 * s, { lu: 0.8 * s, h: 0.16 * s, lv: 0.16 * s, ang: ANG, col: ORO });
    };

    const UC = -0.15;                                                         // asse della facciata (u)

    // =====================================================================================================
    // NAVATA
    // =====================================================================================================
    prisma(-9, 10.2, -3, 32.6, z0 - 1.5, zN, PL);
    giroCorn(-9, 10.2, -3, 32.6, zN - 1.0, 1.0, 0.4, CORN);
    // tetto a capanna basso (carta: le falde salgono 4 m sopra la gronda), ardesia
    {
      const [cx, cy] = Pt(0.6, 15.4);
      capanna(cx, cy, zN + 0.3, { lu: 34.4, lv: 19.6, h: 4.0, col: COPPI, colTimpano: PL, ang: ANGV });
    }
    // fregio sotto il cornicione (fianchi)
    const fE = F.E(-3, 32.6, 10.2), fO = F.W(-3, 32.6, -9);
    for (const l of [fE, fO]) {
      fregio(l, zN - 1.9, { da: 1.2, a: l.len - 2.5 });
      // contrafforti piatti e finestre della parte alta (sopra i tetti delle navate laterali)
      lesene(l, z0 + 9.2, { da: 7.75, a: 33.25, n: 4, larga: 0.9, alta: zN - z0 - 11.2, sp: 0.4, col: PL2 });
      for (const vc of [9.0, 17.5, 26.0]) {
        const s = vc + 3;
        for (const dx of [-0.65, 0.65]) finestra(l, s + dx, z0 + 11.5, { larga: 0.7, alta: 3.4, arco: true, telaio: TRIM, margine: 0.14 });
        disco(l, s, z0 + 17.4, { r: 1.2, col: ORO, d: 0.1, tratti: 20 });
        disco(l, s, z0 + 17.4, { r: 0.92, col: '#333b48', d: 0.15, tratti: 20 });
        disco(l, s, z0 + 17.4, { r: 0.28, col: '#56718f', d: 0.19, tratti: 10 });
      }
    }

    // =====================================================================================================
    // FACCIATA tra i campanili: grande arco con il rosone, tre portali, fregio, croce
    // =====================================================================================================
    const zF = zN + 3.2;                                                      // sommità della facciata (stima)
    prisma(-4.9, 4.4, -3, -1.6, zN - 0.2, zF, PL);
    giroCorn(-4.9, 4.4, -3, -1.6, zF - 0.7, 0.7, 0.35, CORN);
    const fF = F.S(-9, 10.2, -3);                                             // s = u + 9
    const sC = UC + 9;
    {
      sagoma(fF, sC, z0 - 0.2, archetto(9.0, 15.2, 12), { col: TRIM, d: 0.06 });
      sagoma(fF, sC, z0 - 0.2, archetto(8.2, 14.4, 12), { col: OMBRA, d: 0.1 });
      disco(fF, sC, z0 + 9.2, { r: 3.0, col: TRIM, d: 0.13, tratti: 28 });
      disco(fF, sC, z0 + 9.2, { r: 2.7, col: ORO, d: 0.16, tratti: 28 });
      disco(fF, sC, z0 + 9.2, { r: 2.25, col: '#333b48', d: 0.2, tratti: 28 });
      disco(fF, sC, z0 + 9.2, { r: 1.2, col: '#56718f', d: 0.24, tratti: 16 });
      disco(fF, sC, z0 + 9.2, { r: 0.45, col: '#333b48', d: 0.28, tratti: 8 });
      // arcatella sotto il rosone e fascia
      finestre(fF, z0 + 4.5, { da: sC - 3.4, a: sC + 3.4, n: 7, larga: 0.55, alta: 1.2, arco: true, telaio: TRIM, margine: 0.08 });
      fascia(fF, z0 + 4.0, { h: 0.3, sp: 0.2, col: TRIM, da: sC - 4.1, a: sC + 4.1 });
      // tre portali ad arco
      finestre(fF, z0 + 0.0, { da: sC - 3.8, a: sC + 3.8, n: 3, larga: 1.7, alta: 3.5, arco: true, telaio: TRIM, margine: 0.25 });
      // fregio ad archi pensili in cima
      fregio(fF, zF - 1.5, { da: 4.1, a: 13.3 + 0.4, passo: 0.8 });
      // croce in rilievo
      const zc = zN - 1.2;
      sagoma(fF, sC, zc, rettangolo(0.4, 2.8), { col: TRIM, sp: 0.06, d: 0.08 });
      sagoma(fF, sC, zc + 1.7, rettangolo(1.5, 0.4), { col: TRIM, sp: 0.06, d: 0.08 });
      // zoccolo
      fascia(fF, z0 - 1.5, { h: 1.9, sp: 0.2, col: ZOC, da: 4.1, a: 13.4 });
    }

    // =====================================================================================================
    // CAMPANILI
    // =====================================================================================================
    const zS = zT - 4.6;                                                      // dove finisce il fusto quadrato e comincia la cella
    function campanile(est) {
      const u0 = est ? 4.3 : -12.9, u1 = est ? 12.6 : -4.6, v0 = -3.8, v1 = 4.2;
      prisma(u0, u1, v0, v1, z0 - 1.5, zS, PL);
      for (const [z, h] of [[z0 + 6.4, 0.35], [z0 + 14.0, 0.35], [z0 + 21.4, 0.35]]) giroCorn(u0, u1, v0, v1, z, h, 0.3, CORN);
      giroCorn(u0, u1, v0, v1, zS - 1.0, 1.0, 0.45, CORN);
      const lS = F.S(u0, u1, v0), lExt = est ? F.E(v0, v1, u1) : F.W(v0, v1, u0), lInt = est ? F.W(v0, v1, u0) : F.E(v0, v1, u1);
      const lB = F.N(u0, u1, v1);
      const w = u1 - u0, c = w / 2;
      // fronte
      fascia(lS, z0 - 1.5, { h: 1.9, sp: 0.22, col: ZOC });
      lesene(lS, z0 + 0.4, { n: 2, larga: 0.95, alta: zS - z0 - 1.9, sp: 0.4, col: PL2 });
      finestra(lS, c, z0 + 0.2, { larga: 2.0, alta: 4.2, arco: true, telaio: TRIM, margine: 0.25 });
      for (const dx of [-0.95, 0.95]) finestra(lS, c + dx, z0 + 7.5, { larga: 0.8, alta: 2.6, arco: true, telaio: TRIM, margine: 0.16 });
      disco(lS, c, z0 + 12.0, { r: 1.45, col: ORO, d: 0.1, tratti: 20 });
      disco(lS, c, z0 + 12.0, { r: 1.1, col: '#333b48', d: 0.15, tratti: 20 });
      disco(lS, c, z0 + 12.0, { r: 0.35, col: '#56718f', d: 0.2, tratti: 8 });
      for (const dx of [-0.8, 0.8]) finestra(lS, c + dx, z0 + 16.2, { larga: 0.55, alta: 1.9, arco: true, telaio: TRIM, margine: 0.12 });
      fregio(lS, z0 + 21.8 + 0.4, { da: 0.9, a: w - 0.9, passo: 0.7 });
      for (const dx of [-0.95, 0.95]) finestra(lS, c + dx, z0 + 24.2, { larga: 0.5, alta: 2.4, arco: true, telaio: TRIM, margine: 0.12 });
      // fianco esterno e fianco interno e retro
      for (const [l, nn] of [[lExt, 1], [lInt, 1], [lB, 1]]) {
        const cl = l.len / 2;
        lesene(l, z0 + 0.4, { n: 2, larga: 0.9, alta: zS - z0 - 1.9, sp: 0.35, col: PL2 });
        if (l !== lInt) finestra(l, cl, z0 + 0.8, { larga: 1.2, alta: 3.0, arco: true, telaio: TRIM, margine: 0.2 });
        for (const zz of [z0 + 8.6, z0 + 16.5, z0 + 24.0]) {
          if (l === lInt && zz + 2.4 < zF + 0.2) continue;       // il fianco interno è coperto dalla facciata fin sotto il suo fregio
          for (let k = 0; k < nn; k++) finestra(l, cl, zz, { larga: 0.6, alta: 2.4, arco: true, telaio: TRIM, margine: 0.14 });
        }
      }
      // cella campanaria: ottagono con le aperture ad arco
      const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, [cx, cy] = Pt(cu, cv);
      cornice(ottagono(cu, cv, 3.1), zS, 0.4, 0.35, CORN);
      poligono(ottagono(cu, cv, 3.1), zS, zT - zS, PL2, LISCIO);
      poligono(ottagono(cu, cv, 3.1, 0.45), zT - 0.7, 0.7, CORN, LISCIO);
      for (const l of t.lati(ottagono(cu, cv, 3.1))) {
        const sc = l.len / 2;
        sagoma(l, sc, zS + 0.5, archetto(1.7, 3.4, 8), { col: OMBRA, d: 0.05 });
        sagoma(l, sc, zS + 0.5, archetto(1.35, 3.1, 8), { col: '#2c2a30', d: 0.09 });
        sagoma(l, sc, zS + 0.5, rettangolo(0.16, 3.0), { col: TRIM, d: 0.13 });
      }
      // guglietti ai quattro angoli del fusto e guglia ottagonale in ardesia
      for (const [du, dv] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const [px, py] = Pt(cu + du * (w / 2 - 0.55), cv + dv * ((v1 - v0) / 2 - 0.55));
        metti(tornio([[0.6, 0], [0.6, 1.5], [0.42, 2.0], [0.0, 3.6]], 4, Math.PI / 4), PL2, px, py, zS - 0.4, ANG);
        metti(tornio([[0.4, 0], [0.4, 0.5], [0.0, 1.9]], 4, Math.PI / 4), ARDESIA, px, py, zS + 3.0, ANG);
      }
      metti(tornio([[3.6, 0], [3.3, 0.4], [2.5, 2.7], [1.6, 6.0], [0.9, 9.0], [0.45, 11.3], [0.04, 13.2]], 8, Math.PI / 8), ARDESIA, cx, cy, zT, ANG);
      croce(cx, cy, zT + 13.0, 1.0);
    }
    campanile(true);
    campanile(false);

    // =====================================================================================================
    // NAVATE LATERALI (basse), tetti a una falda
    // =====================================================================================================
    function laterale(est) {
      const u0 = est ? 9.0 : -13.3, u1 = est ? 13.6 : -9.0, v0 = 4.0, v1 = 31.0;
      prisma(u0, u1, v0, v1, z0 - 1.5, zL, PL);
      giroCorn(u0, u1, v0, v1, zL - 0.8, 0.8, 0.3, CORN);
      const l = est ? F.E(v0, v1, u1) : F.W(v0, v1, u0);
      fascia(l, z0 - 1.5, { h: 1.9, sp: 0.2, col: ZOC });
      fregio(l, zL - 1.6, { da: 0.8, a: l.len - 0.8, passo: 0.7, h: 0.5 });
      lesene(l, z0 + 0.3, { n: 4, larga: 0.8, alta: zL - z0 - 1.2, sp: 0.3, col: PL2 });
      finestre(l, z0 + 1.2, { da: 0.6, a: l.len - 0.6, n: 3, larga: 1.1, alta: 4.0, arco: true, telaio: TRIM, margine: 0.2 });
      // tetto a una falda: alto verso la navata
      const uc = (u0 + u1) / 2, [cx, cy] = Pt(uc, (v0 + v1) / 2);
      const alto = est ? u0 : u1, x = (u) => -(u - uc);
      const bassa = est ? u1 : u0;
      estrudi([[x(alto), 0], [x(bassa) + (est ? -0.3 : 0.3), 0], [x(bassa) + (est ? -0.3 : 0.3), 0.35], [x(alto), 2.7]], v1 - v0 + 0.5, cx, cy, zL, { col: COPPI, ang: ANGV });
      // muro di testa verso la facciata e verso l'abside
      for (const lt of [F.S(u0, u1, v0), F.N(u0, u1, v1)]) {
        finestre(lt, z0 + 1.4, { n: 1, larga: 1.0, alta: 3.4, arco: true, telaio: TRIM, margine: 0.18 });
      }
    }
    laterale(true);
    laterale(false);

    // =====================================================================================================
    // ABSIDE rotonda (anello basso) con tetto a cono
    // =====================================================================================================
    const CU = 1.5, CV = 37.1, RA = 12.4, NS = 28, TH0 = -25.7;
    {
      const pts = [];
      for (let k = 0; k < NS; k++) {
        const th = ((TH0 + (k * 360) / NS) * Math.PI) / 180;
        pts.push(Pt(CU + RA * Math.cos(th), CV + RA * Math.sin(th)));
      }
      poligono(pts, z0 - 1.5, zA - z0 + 1.5, PL, LISCIO);
      cornice(pts, zA - 0.9, 0.9, 0.4, CORN);
      const ls = t.lati(pts);                                                  // stesso ordine antiorario dei punti
      for (let k = 0; k < 18; k++) {
        const l = ls[k];
        const c = l.len / 2;
        fascia(l, z0 - 1.5, { h: 1.9, sp: 0.2, col: ZOC });
        finestra(l, c, z0 + 1.0, { larga: 0.95, alta: 3.1, arco: true, telaio: TRIM, margine: 0.18 });
        fascia(l, z0 + 5.5, { h: 0.3, sp: 0.18, col: TRIM });
        for (const dx of [-0.5, 0.5]) finestra(l, c + dx, z0 + 7.0, { larga: 0.5, alta: 2.5, arco: true, telaio: TRIM, margine: 0.1 });
        disco(l, c, z0 + 11.7, { r: 0.78, col: ORO, d: 0.09, tratti: 14 });
        disco(l, c, z0 + 11.7, { r: 0.58, col: '#333b48', d: 0.13, tratti: 14 });
        fascia(l, z0 + 13.6, { h: 0.3, sp: 0.18, col: TRIM });
        fregio(l, zA - 2.0, { da: 0.12, a: l.len - 0.12, passo: 0.6, h: 0.6 });
      }
      // tetto a cono basso verso il tamburo
      const [cx, cy] = Pt(CU, CV);
      metti(tornio([[RA + 0.7, 0], [RA + 0.3, 0.5], [7.6, 2.9], [5.6, 3.3]], NS), COPPI, cx, cy, zA, ANG + (TH0 * Math.PI) / 180);
    }

    // =====================================================================================================
    // TAMBURO OTTAGONALE e CUPOLA
    // =====================================================================================================
    {
      const CUd = 1.5, CVd = 37.0, A = 5.5;
      const oct = ottagono(CUd, CVd, A);
      poligono(oct, z0 - 1.5, zD - z0 + 1.5, PL2, LISCIO);
      cornice(oct, zD - 0.8, 0.8, 0.4, CORN);
      for (const l of t.lati(oct)) {
        const c = l.len / 2;
        for (const dx of [-0.6, 0.6]) finestra(l, c + dx, zA + 3.9, { larga: 0.55, alta: 2.3, arco: true, telaio: TRIM, margine: 0.1 });
        disco(l, c, zD - 3.3, { r: 1.12, col: ORO, d: 0.09, tratti: 18 });
        disco(l, c, zD - 3.3, { r: 0.86, col: '#333b48', d: 0.13, tratti: 18 });
        disco(l, c, zD - 3.3, { r: 0.26, col: '#56718f', d: 0.17, tratti: 8 });
        fregio(l, zD - 1.55, { da: 0.2, a: l.len - 0.2, passo: 0.62, h: 0.55 });
      }
      const [cx, cy] = Pt(CUd, CVd);
      // cupola ottagonale scura
      metti(tornio([[6.5, 0], [6.5, 0.4], [6.0, 1.7], [5.0, 3.1], [3.4, 4.3], [1.7, 5.2], [0.8, 5.7], [0.6, 6.8], [0.0, 7.4]], 8, Math.PI / 8), PIETRA_CUPOLA, cx, cy, zD, ANG);
      // quattro pinnacoli con abbaino ai vertici alterni
      for (let k = 0; k < 8; k += 2) {
        const th = ANG + Math.PI / 8 + (k * Math.PI) / 4, R = 5.9;
        const px = cx + R * Math.cos(th), py = cy + R * Math.sin(th);
        metti(tornio([[0.62, 0], [0.62, 1.6], [0.45, 2.1], [0.0, 3.9]], 4, Math.PI / 4), PL2, px, py, zD - 0.2, ANG);
      }
      // guglia sottile in cima
      metti(tornio([[0.5, 0], [0.32, 3.0], [0.05, 8.3]], 8, Math.PI / 8), ARDESIA, cx, cy, zD + 7.0, ANG);
      croce(cx, cy, zD + 15.1, 1.0);
    }
    void disco;
  },
};
