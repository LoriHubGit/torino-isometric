// Basilica di Maria Ausiliatrice (05/12/2026, notte): Valdocco, piazza Maria Ausiliatrice. Antonio Spezia, 1865-68 (prima pietra
// 27/04/1865, consacrata 09/06/1868); ampliamento 1935-52 di Giulio Valotti con la seconda cupola (it.wikipedia
// "Santuario di Maria Ausiliatrice", letta il 05/12/2026). Sta nel quadrato q_394910_4992205 (angolo sud-ovest UTM 394910,
// 4992205): trovata per nome ("BASILICA MARIA SS. AUSILIATRICE SANTUARIO", pezzo della cupola) e per posizione nella carta.
// Coordinate: metri dall'angolo sud-ovest di quel quadrato, come nei suoi dati. Misure ed etichette: ricerca/misure/ausiliatrice.md.
//
// COME È FATTA (pianta a croce latina, letta sulla carta tecnica)
// L'asse va dalla facciata (sud-sud-ovest, sulla piazza) verso il coro (nord-nord-est): 27,4 gradi sopra la direzione nord.
// Sistema ruotato: u = lungo l'asse verso il coro, v = a sinistra di u. Origine O = centro del fronte della navata (869,05; 580,75).
//   facciata        u = 0, larga 27,2 m (v da -13,6 a 13,6); avancorpo del timpano u -6,2..0, v +-8,1, gronda 23 m (carta)
//   navata          pezzo "136", gronda 15,9 m; ali laterali basse (pezzi "582", "72", "835", "656": 6-9 m)
//   cupola grande   pezzo "88", centro (880,1; 602,0), raggio circa 10 m, gronda 29,6 m (carta): e' il tamburo
//   transetto       due absidi tonde ai lati della cupola, 19,8 m (pezzi "1235" e "229")
//   campanili       due torri quadre di 5,6 m ai lati della cupola, 29,3 m (pezzi "915" e "544"): la carta li mette li'
//   coro            pezzo "1155" (16 m) con la seconda cupola (pezzo "1041", 12 lati, raggio 7,5 m, gronda 27,2 m)
// Verificato (it.wikipedia 05/12/2026): croce latina; facciata neorinascimentale ispirata a San Giorgio Maggiore di Palladio, con
// quattro colonne che reggono il timpano e le statue dei santi Solutore, Avventore e Ottavio; ai lati le statue di san Massimo e
// san Francesco di Sales; rosone con la statua di Gesu' tra i fanciulli; cupola minore di 19 m di diametro; statua dorata della
// Madonna sulla cupola (Camillo Boggio, 1867); due campanili con l'arcangelo Michele e l'arcangelo Gabriele in cima.
// Stima: tutte le altezze sopra la gronda della carta (attico, cupola, lanterna, statua, celle e guglie dei campanili), i colori,
// le finestre, il retro e le cupolette (qui solo le due cupole e le absidi).
import { suolo, gronda } from './mon-comuni.js';

const CREMA = '#dccfae', PIETRA = '#eee6d2', PIETRA_S = '#c9bd9f', OCRA = '#d2b57a', TEGOLA = '#8f8072', RAME = '#b8a862', VERDE = '#8fb8a4',
  RAME_S = '#a3934f', ORO = '#e2b53a', BUIO = '#3a343a', BIANCO = '#f3ecda', PIAZZA = '#cfc6b0';

export default {
  nome: 'Basilica di Maria Ausiliatrice',
  quadrato: 'q_394910_4992205',
  costruisci(t) {
    const { pezzoVicino, nascosti, lati, lato, poligono, cornice, sagoma, archetto, rettangolo, disco, finestre, lesene, colonna,
      blocco, metti, tornio, capanna, falde, giro, fascia, LISCIO } = t;

    // ---------- i pezzi della carta, per posizione (centri della carta del 05/12/2026), con controllo del tipo
    const centri = {
      rot: [880.1, 602.2, 'chiesa'], facc: [867.8, 578.3, 'chiesa'], nav: [875.0, 591.7, 'chiesa'], abS: [868.6, 608.9, 'chiesa'],
      abN: [892.3, 597.0, 'chiesa'], coro: [886.1, 611.9, 'chiesa'], cup2: [889.8, 621.6, 'chiesa'], f1: [882.3, 619.2, 'chiesa'],
      f2: [887.5, 629.1, 'chiesa'], f3: [892.1, 614.1, 'chiesa'], f4: [897.3, 623.9, 'chiesa'], laE: [901.4, 600.7, 'chiesa'],
      laO: [864.9, 614.7, 'chiesa'], p835: [891.4, 582.9], p656: [857.9, 597.5], retro: [896.6, 637.0, 'chiesa'],
      campO: [865.9, 600.4, 'campanile'], campE: [886.7, 589.4, 'campanile'],
    };
    const Z = {};
    for (const [nome, [x, y, tipo]] of Object.entries(centri)) {
      const p = pezzoVicino(x, y);
      if (!p || p.d > 3 || (tipo && p.e.d !== tipo)) return false;
      Z[nome] = p;
    }
    if (!/AUSILIATRICE/i.test(Z.rot.e.n || '')) return false;
    if (Z.rot.e.g - Z.rot.e.b < 24 || Z.rot.e.g - Z.rot.e.b > 35) return false;
    for (const p of Object.values(Z)) nascosti.add(p.i);

    // ---------- sistema ruotato
    const O = [869.05, 580.75], U = [0.4604, 0.8877], V = [-0.8877, 0.4604];
    const ANG = Math.atan2(U[1], U[0]), ANGV = ANG + Math.PI / 2;
    const Pt = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
    const rett = (u0, u1, v0, v1) => [Pt(u0, v0), Pt(u1, v0), Pt(u1, v1), Pt(u0, v1)];
    const F = {
      S: (u0, u1, v) => lato(Pt(u0, v), Pt(u1, v)), N: (u0, u1, v) => lato(Pt(u1, v), Pt(u0, v)),
      E: (v0, v1, u) => lato(Pt(u, v0), Pt(u, v1)), W: (v0, v1, u) => lato(Pt(u, v1), Pt(u, v0)),   // W = la facciata (guarda -u)
    };
    const anelloDi = (e, k = 0) => { const a = e.r[k], v = []; for (let i = 0; i < a.length; i += 2) v.push([a[i], a[i + 1]]); return v; };
    const uv = ([x, y]) => [(x - O[0]) * U[0] + (y - O[1]) * U[1], (x - O[0]) * V[0] + (y - O[1]) * V[1]];
    void uv;

    // ---------- quote (metri della scena)
    const z0 = suolo(t, Z.rot.e);                                   // suolo della basilica
    const zT = gronda(t, Z.rot.e);                                  // gronda del tamburo grande: carta (29,6 m sopra il suolo)
    const hB = zT - z0;
    const zFac = gronda(t, Z.facc.e);                               // gronda dell'avancorpo (entablatura): carta, 23 m
    const zNav = gronda(t, Z.nav.e);                                // gronda delle ali della facciata: carta, 15,9 m
    const C = [Z.rot.cx, Z.rot.cy];
    const C2 = [Z.cup2.cx, Z.cup2.cy];
    const zT2 = gronda(t, Z.cup2.e);
    const raggio = (p, c) => { const a = anelloDi(p.e, 0); return a.reduce((s, [x, y]) => s + Math.hypot(x - c[0], y - c[1]), 0) / a.length; };
    const rm = raggio(Z.rot, C), rm2 = raggio(Z.cup2, C2);

    // ---------- corpo generico dalla pianta della carta: muri, cornicione, finestre (dove il muro e' esterno o alto), tetto della carta
    function corpo(p, col, { colTetto = TEGOLA, arco = true, finestreSu = true, tetto = true } = {}) {
      const e = p.e, z = suolo(t, e) - 1.2, gz = gronda(t, e), h = gz - z, zb = suolo(t, e), hh = gz - zb;
      const pts = anelloDi(e, 0), buchi = e.r.slice(1).map((_, k) => anelloDi(e, k + 1));
      poligono(pts, z, h, col, LISCIO, buchi);
      cornice(pts, gz - 1.0, 0.9, 0.3, PIETRA_S, buchi);
      if (tetto && e.f && e.f.length) falde(e, colTetto);
      if (!finestreSu) return;
      // area: segno per capire da che parte e' l'esterno (antiorario: l'esterno sta a destra di chi va da a a b)
      let area = 0;
      for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; area += x0 * y1 - x1 * y0; }
      const w = (e.w && e.w[0]) || '';
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const l = area >= 0 ? lato(a, b) : lato(b, a);
        if (l.len < 3.4) continue;
        const n = Math.max(1, Math.round(l.len / 5.8));
        if (w[i] === '1') {
          const piani = Math.max(1, Math.floor((hh - 1) / 6.2)), passo = (hh - 2.5) / piani;
          for (let k = 0; k < piani; k++) {
            const a2 = arco && k < 1;
            finestre(l, zb + 1.0 + k * passo, { n, larga: a2 ? 1.7 : 1.2, alta: a2 ? 3.6 : 2.2, arco: a2, telaio: a2 ? PIETRA : null, margine: 0.2 });
          }
        } else if (hh > 12) {
          finestre(l, gz - 6.2, { n, larga: 1.5, alta: 3.4, arco: true, telaio: PIETRA, margine: 0.2 });
        }
      }
    }

    // =====================================================================================================
    // LE PARTI BASSE E LE ABSIDI (dalla pianta e dai tetti della carta)
    // =====================================================================================================
    corpo(Z.laE, OCRA); corpo(Z.laO, OCRA); corpo(Z.p835, OCRA, { finestreSu: false }); corpo(Z.p656, OCRA, { finestreSu: false });
    corpo(Z.retro, OCRA);
    corpo(Z.abS, CREMA); corpo(Z.abN, CREMA);                        // transetto: absidi tonde
    corpo(Z.coro, CREMA);
    for (const k of ['f1', 'f2', 'f3', 'f4']) corpo(Z[k], CREMA, { finestreSu: false, tetto: false });
    corpo(Z.nav, CREMA, { finestreSu: true });                       // navata: finestre in alto sui fianchi; la facciata la fa il blocco sotto

    // =====================================================================================================
    // FACCIATA (modello: San Giorgio Maggiore di Palladio): avancorpo con quattro colonne e timpano, ali laterali con mezzi timpani
    // =====================================================================================================
    {
      const zS = z0 + 1.2;                                         // pavimento del pronao (stima)
      const vT = 8.1;                                              // mezza larghezza dell'avancorpo (carta: 16,2 m)
      // gradinata (4 gradini, stima)
      for (let k = 0; k < 4; k++) {
        const uf = -6.2 - 0.9 * (4 - k), [x, y] = Pt((uf - 3.4) / 2, 0);
        blocco(x, y, z0 - 0.4, { lu: -3.4 - uf, h: 0.4 + 0.3 * (k + 1), lv: 19.0, ang: ANG, col: PIETRA });
      }
      // sagrato davanti alla scalinata (stima: la piazza vera e' piu' grande)
      {
        const pv = rett(-14.5, -9.6, -11, 11);
        poligono(pv, z0 - 0.5, 0.55, PIAZZA, LISCIO);
      }
      // corpo dell'avancorpo, dietro le colonne: u -3,4..0
      const zCT = zFac - 2.65;                                     // sopra le colonne parte l'entablatura (stima)
      {
        const [x, y] = Pt(-1.7, 0);
        blocco(x, y, z0 - 1.5, { lu: 3.4, h: zFac - z0 + 1.5, lv: 2 * vT, ang: ANG, col: CREMA });
        const [bx, by] = Pt(-4.8, 0);
        blocco(bx, by, zCT, { lu: 2.8, h: zFac - zCT, lv: 2 * vT, ang: ANG, col: PIETRA });                 // trabeazione sulle colonne
        const lf = F.W(-vT, vT, -6.2);
        fascia(lf, zFac - 0.9, { h: 0.9, sp: 0.35, col: PIETRA_S });                                       // cornice
        fascia(lf, zCT + 0.5, { h: 0.18, sp: 0.15, col: PIETRA_S });
      }
      // quattro colonne giganti
      for (const v of [-6.0, -2.0, 2.0, 6.0]) {
        const [x, y] = Pt(-5.3, v);
        colonna(x, y, zS, { r: 0.95, h: zCT - zS, col: BIANCO, lati: 8 });
      }
      // muro dietro le colonne (u = -3,4): tre portali ad arco, due riquadri a rilievo, rosone con il Cristo tra i fanciulli
      {
        const l = F.W(-vT, vT, -3.4), lp = lato(l.p(0, 0.05), l.p(l.len, 0.05)), m = vT;
        sagoma(lp, m, zS, archetto(3.6, 7.2), { col: PIETRA, d: 0.05 });
        sagoma(lp, m, zS, archetto(2.9, 6.6), { col: BUIO, d: 0.1 });
        for (const s of [m - 4.0, m + 4.0]) {
          sagoma(lp, s, zS, archetto(2.6, 5.4), { col: PIETRA, d: 0.05 });
          sagoma(lp, s, zS, archetto(2.0, 4.9), { col: BUIO, d: 0.1 });
          sagoma(lp, s, zS + 8.0, rettangolo(3.2, 6.0), { col: PIETRA_S, d: 0.05, sp: 0.1 });               // altorilievo
          sagoma(lp, s, zS + 8.4, rettangolo(2.5, 5.2), { col: CREMA, d: 0.18 });
        }
        disco(lp, m, zS + 13.2, { r: 2.3, col: PIETRA, sp: 0.1, d: 0.05, tratti: 20 });                    // rosone
        disco(lp, m, zS + 13.2, { r: 1.7, col: '#4a5566', d: 0.2, tratti: 20 });
        sagoma(lp, m, zS + 8.0, rettangolo(1.4, 2.6), { col: PIETRA_S, d: 0.06, sp: 0.15 });               // il gruppo del Cristo
      }
      // timpano (stima: alto 3,4 m) e le tre statue dei santi sulla cima
      {
        const [x, y] = Pt(-3.1, 0);
        capanna(x, y, zFac, { lu: 6.2, lv: 2 * vT + 0.6, h: 3.4, col: PIETRA_S, colTimpano: PIETRA, ang: ANG });
        const lt = F.W(-vT, vT, -6.25);
        disco(lt, vT, zFac + 1.2, { r: 0.7, col: PIETRA_S, sp: 0.05, d: 0.03 });
        const santo = [[0.55, 0], [0.55, 0.5], [0.4, 1.8], [0.3, 2.3], [0.22, 2.55], [0.26, 2.9], [0.12, 3.2], [0.001, 3.3]];
        const [sx, sy] = Pt(-5.6, 0);
        metti(tornio(santo, 8), BIANCO, sx, sy, zFac + 3.4, 0);
        for (const v of [-7.4, 7.4]) { const [ex, ey] = Pt(-6.0, v); metti(tornio(santo, 8), BIANCO, ex, ey, zFac, 0); }
      }
      // ali della facciata: lesene, nicchia con statua (san Massimo, san Francesco di Sales), mezzo timpano che sale verso il centro
      for (const sd of [1, -1]) {
        const v0 = sd > 0 ? vT : -13.6, v1 = sd > 0 ? 13.6 : -vT;
        const l = F.W(v0, v1, 0), lp = lato(l.p(0, 0.08), l.p(l.len, 0.08));
        lesene(lp, z0 + 0.3, { n: 2, larga: 0.9, alta: zNav - z0 - 1.6, sp: 0.3, col: PIETRA });
        const sm = l.len / 2;
        sagoma(lp, sm, z0 + 3.2, archetto(1.9, 4.6), { col: PIETRA, d: 0.05 });
        sagoma(lp, sm, z0 + 3.2, archetto(1.4, 4.1), { col: '#5a5260', d: 0.1 });
        const [nx, ny] = lp.p(sm, 0.3);
        metti(tornio([[0.45, 0], [0.45, 0.4], [0.33, 1.7], [0.25, 2.2], [0.2, 2.45], [0.22, 2.8], [0.001, 3.1]], 8), BIANCO, nx, ny, z0 + 3.4, 0);
        sagoma(lp, sm, z0 + 9.2, rettangolo(1.5, 2.6), { col: '#3f4452', d: 0.05 });                    // finestrone
        const zG = zNav;                                                                                 // gronda dell'ala (carta)
        // il mezzo timpano e' un triangolo rettangolo con l'angolo alto verso il centro: s = 0 sta verso v1 (lato esterno per sd>0)
        const alto = zFac - zG;
        const tri = sd > 0 ? [[0, 0], [l.len, 0], [l.len, alto]] : [[0, 0], [l.len, 0], [0, alto]];
        // per sd<0 il lato parte dall'interno (v = -vT): s = 0 e' il centro; l'angolo alto sta a s = 0
        sagoma(lp, 0, zG, tri, { col: CREMA, sp: 0.6, d: -0.2 });
      }
    }

    // =====================================================================================================
    // CUPOLA GRANDE: tamburo con finestre (dalla carta), attico, calotta di rame, lanterna, statua dorata della Madonna
    // =====================================================================================================
    {
      const ring = anelloDi(Z.rot.e, 0);
      poligono(ring, z0 - 1.2, hB + 1.2, CREMA, LISCIO);
      cornice(ring, zT - 1.3, 1.3, 0.5, PIETRA, []);
      cornice(ring, z0 + 19.0, 0.6, 0.35, PIETRA_S, []);
      for (const l of lati(ring)) {
        if (l.len < 3.0) continue;
        finestre(l, z0 + 21.2, { n: 1, larga: 1.6, alta: 4.8, arco: true, telaio: PIETRA, margine: 0.22 });
      }
      // attico sopra il cornicione, con balaustra
      const Ra = rm * 0.9, hA = 4.6, zA = zT;
      metti(tornio([[Ra + 0.7, 0], [Ra + 0.7, 0.7], [Ra, 0.9], [Ra, hA - 0.9], [Ra + 0.4, hA - 0.9], [Ra + 0.4, hA], [Ra - 0.2, hA + 0.2]], 28), CREMA, C[0], C[1], zA, 0);
      for (let k = 0; k < 14; k++) {
        const a = (k + 0.5) * 2 * Math.PI / 14;
        blocco(C[0] + (Ra + 0.05) * Math.cos(a), C[1] + (Ra + 0.05) * Math.sin(a), zA + 1.2, { lu: 1.5, h: 2.3, lv: 0.35, ang: a + Math.PI / 2, col: BUIO });
      }
      // calotta di rame (stima: alta 9,5 m, un po' slanciata) con 8 abbaini
      const zC = zA + hA, Rc = Ra - 0.25, rl = 2.5, hCu = 9.5, prof = [];
      for (let k = 0; k <= 12; k++) { const tt = (k / 12) * (Math.PI / 2) * 0.96; prof.push([Math.max(rl, Rc * Math.cos(tt)), hCu * Math.sin(tt)]); }
      metti(tornio(prof, 28), RAME, C[0], C[1], zC, 0);
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4 + Math.PI / 8, rr = Rc * 0.8, hh2 = hCu * 0.5;
        blocco(C[0] + rr * Math.cos(a), C[1] + rr * Math.sin(a), zC + hh2, { lu: 1.5, h: 1.2, lv: 1.3, ang: a + Math.PI / 2, col: PIETRA_S });
        blocco(C[0] + (rr + 0.7) * Math.cos(a), C[1] + (rr + 0.7) * Math.sin(a), zC + hh2 + 0.15, { lu: 0.7, h: 0.8, lv: 0.12, ang: a + Math.PI / 2, col: BUIO });
      }
      // lanterna con otto colonnine, cappello di rame, piedistallo e statua
      const zL = zC + hCu - 0.1;
      metti(tornio([[rl + 0.5, 0], [rl + 0.5, 0.6], [rl, 0.8], [rl, 5.2], [rl + 0.5, 5.2], [rl + 0.5, 5.8]], 14), PIETRA, C[0], C[1], zL, 0);
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4;
        colonna(C[0] + (rl + 0.1) * Math.cos(a), C[1] + (rl + 0.1) * Math.sin(a), zL + 0.8, { r: 0.28, h: 4.3, col: BIANCO, lati: 6 });
      }
      const zK = zL + 5.8;
      metti(tornio([[rl + 0.6, 0], [rl, 0.5], [rl * 0.75, 1.6], [rl * 0.4, 2.5], [1.0, 2.8], [0.001, 2.8]], 14), RAME_S, C[0], C[1], zK, 0);
      // piedistallo
      const zP = zK + 2.8;
      metti(tornio([[1.1, 0], [1.1, 0.4], [0.8, 0.6], [0.8, 1.6], [1.0, 1.7], [0.001, 1.8]], 8), PIETRA, C[0], C[1], zP, 0);
      // statua dorata della Madonna (stima: alta 5,5 m; verso la piazza): veste, testa, corona, braccio col Bambino, scettro
      const zM = zP + 1.8;
      metti(tornio([[0.95, 0], [0.95, 0.3], [0.78, 0.5], [0.66, 2.2], [0.54, 3.5], [0.4, 3.9], [0.25, 4.1], [0.001, 4.1]], 10), ORO, C[0], C[1], zM, 0);
      metti(tornio([[0.2, 4.0], [0.33, 4.3], [0.3, 4.7], [0.15, 4.95], [0.001, 5.0]], 8), ORO, C[0], C[1], zM, 0);
      metti(tornio([[0.45, 5.0], [0.5, 5.3], [0.3, 5.5], [0.001, 5.5]], 8), ORO, C[0], C[1], zM, 0);           // corona
      const fx = -Math.cos(ANG), fy = -Math.sin(ANG);                                                    // verso la facciata
      blocco(C[0] + fx * 0.9, C[1] + fy * 0.9, zM + 2.3, { lu: 0.45, h: 1.0, lv: 0.9, ang: ANG, col: ORO });   // Bambino
      blocco(C[0] - fx * 0.0 + Math.cos(ANGV) * 1.0, C[1] + Math.sin(ANGV) * 1.0, zM + 1.8, { lu: 0.14, h: 3.6, lv: 0.14, ang: 0, col: ORO }); // scettro
    }

    // =====================================================================================================
    // SECONDA CUPOLA (Valotti, sul coro): tamburo dalla carta con finestre, calotta, piccola lanterna con croce
    // =====================================================================================================
    {
      const ring = anelloDi(Z.cup2.e, 0), h2 = zT2 - z0;
      poligono(ring, z0 - 1.2, h2 + 1.2, CREMA, LISCIO);
      cornice(ring, zT2 - 1.2, 1.2, 0.45, PIETRA, []);
      for (const l of lati(ring)) {
        if (l.len < 2.6) continue;
        finestre(l, z0 + 18.0, { n: 1, larga: 1.3, alta: 4.0, arco: true, telaio: PIETRA, margine: 0.2 });
      }
      const Rc = rm2 * 0.95, rl = 1.6, hCu = 7.0, prof = [];
      for (let k = 0; k <= 10; k++) { const tt = (k / 10) * (Math.PI / 2) * 0.96; prof.push([Math.max(rl, Rc * Math.cos(tt)), hCu * Math.sin(tt)]); }
      metti(tornio([[Rc + 0.6, 0], [Rc + 0.6, 0.7], [Rc, 0.9], [Rc, 1.2]], 24), PIETRA, C2[0], C2[1], zT2, 0);
      metti(tornio(prof, 24), VERDE, C2[0], C2[1], zT2 + 1.2, 0);
      const zL = zT2 + 1.2 + hCu - 0.1;
      metti(tornio([[rl + 0.4, 0], [rl + 0.4, 0.5], [rl, 0.7], [rl, 3.4], [rl + 0.4, 3.4], [rl + 0.4, 3.9]], 12), PIETRA, C2[0], C2[1], zL, 0);
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3;
        colonna(C2[0] + (rl + 0.05) * Math.cos(a), C2[1] + (rl + 0.05) * Math.sin(a), zL + 0.7, { r: 0.22, h: 2.6, col: BIANCO, lati: 6 });
      }
      metti(tornio([[rl + 0.5, 0], [rl, 0.4], [rl * 0.5, 1.4], [0.001, 1.8]], 12), VERDE, C2[0], C2[1], zL + 3.9, 0);
      blocco(C2[0], C2[1], zL + 5.5, { lu: 0.2, h: 2.2, lv: 0.2, ang: 0, col: ORO });
      blocco(C2[0], C2[1], zL + 6.6, { lu: 1.1, h: 0.2, lv: 0.2, ang: 0, col: ORO });
    }

    // =====================================================================================================
    // CAMPANILI: fusto (pianta della carta), cella con quattro archi, cupolino di rame, angelo dorato (Michele e Gabriele)
    // =====================================================================================================
    for (const [p, nome] of [[Z.campO, 'M'], [Z.campE, 'G']]) {
      const e = p.e, z = suolo(t, e) - 1.5, gz = gronda(t, e), ring = anelloDi(e, 0);
      poligono(ring, z, gz - z, CREMA, LISCIO);
      cornice(ring, gz - 1.0, 1.0, 0.4, PIETRA, []);
      cornice(ring, z0 + 14.5, 0.5, 0.3, PIETRA_S, []);
      for (const l of lati(ring)) {
        if (l.len < 3) continue;
        finestre(l, z0 + 17.0, { n: 1, larga: 1.0, alta: 2.8, arco: true, telaio: PIETRA, margine: 0.18 });
        finestre(l, z0 + 23.2, { n: 1, larga: 1.0, alta: 2.4, telaio: PIETRA, margine: 0.18 });
        lesene(l, z + 0.3, { n: 2, larga: 0.6, alta: gz - z - 2.0, sp: 0.25, col: PIETRA });
      }
      // cella delle campane (stima: 5,6 m) piu' stretta di 1 m, con un arco per lato
      const [uc, vc] = uv([p.cx, p.cy]), s = 2.35, hc = 5.6;
      const cella = rett(uc - s, uc + s, vc - s, vc + s);
      poligono(cella, gz, hc, CREMA, LISCIO);
      for (const l of [F.S(uc - s, uc + s, vc - s), F.N(uc - s, uc + s, vc + s), F.E(vc - s, vc + s, uc + s), F.W(vc - s, vc + s, uc - s)]) {
        sagoma(l, l.len / 2, gz + 0.5, archetto(2.3, 4.4), { col: PIETRA, d: 0.05 });
        sagoma(l, l.len / 2, gz + 0.5, archetto(1.7, 4.0), { col: BUIO, d: 0.1 });
      }
      cornice(cella, gz + hc - 0.8, 0.8, 0.45, PIETRA, []);
      const [cx, cy] = Pt(uc, vc), zq = gz + hc;
      metti(tornio([[3.5, 0], [3.5, 0.3], [2.9, 0.9], [2.3, 2.0], [1.4, 3.4], [0.9, 4.2], [0.6, 4.6]], 10), RAME, cx, cy, zq, 0);   // cupolino
      // angelo dorato con la tromba (Michele e Gabriele, stima: alto 3,4 m)
      const za = zq + 4.6;
      metti(tornio([[0.5, 0], [0.5, 0.3], [0.38, 0.5], [0.3, 1.6], [0.22, 2.1], [0.12, 2.5], [0.001, 2.55]], 8), ORO, cx, cy, za, 0);
      metti(tornio([[0.2, 2.3], [0.3, 2.6], [0.26, 3.0], [0.001, 3.2]], 8), ORO, cx, cy, za, 0);
      blocco(cx, cy, za + 1.2, { lu: 0.1, h: 1.6, lv: 1.9, ang: ANG, col: ORO });                         // ali
      blocco(cx + Math.cos(ANGV) * 0.0 - Math.cos(ANG) * 0.6, cy - Math.sin(ANG) * 0.6, za + 2.1, { lu: 0.1, h: 0.1, lv: 0.1, ang: 0, col: ORO });
      void nome;
    }

    // =====================================================================================================
    // SPILLO "i": il centro del riquadro di tutti i vertici deve cadere sulla cupola grande (stesso trucco di mon-valentino.js:
    // quattro triangoli di area zero attorno al centro della cupola, a quota massima). Dedotto da main.js (come in Valentino).
    // =====================================================================================================
    {
      let R = 0;
      for (const p of Object.values(Z)) for (const [x, y] of anelloDi(p.e, 0)) R = Math.max(R, Math.abs(x - C[0]), Math.abs(y - C[1]));
      R += 2;
      for (const [dx, dy] of [[R, R], [-R, -R], [R, -R], [-R, R]]) {
        metti(t.triangoli([0, 0, 0, 0, 0, 0, 0, 0, 0]), CREMA, C[0] + dx, C[1] + dy, zT);
      }
    }
    void giro; void rettangolo; void disco;
  },
};
