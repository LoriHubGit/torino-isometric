// Stadio Olimpico Grande Torino (via Filadelfia / corso Agnelli, Torino), 05/12/2026 notte.
// Quadrato q_392910_4988205 (controllato: il pezzo "STADIO OLIMPICO GRANDE TORINO" sta tutto qui, x 690-846, y 153-387;
// il quadrato è quello del suo centro). Coordinate: metri dall'angolo sud-ovest di quel quadrato. Misure: ricerca/misure/olimpico.md.
//
// COME È FATTO
// La carta tecnica dà UN solo pezzo: un anello ovale con due anelli di punti (verificato, carta):
//   anello esterno 156 x 234 m, asse lungo nord-sud; anello interno (l'apertura sopra il campo) 134 x 212 m;
//   quota del terreno e gronda 20,65 m sopra il suolo. it.wikipedia 05/12/2026: stadio ellittico con assi circa 240 e 160 m (concorda);
//   campo 105 x 68 m; la copertura copre tutto l'impianto, circa un terzo in plastica semitrasparente; terzo anello continuo legato alla
//   copertura; 27 accessi nel progetto originale; pista di atletica tolta e sostituita da erba sintetica.
// Da quei fatti: l'anello della carta è la CORONA della copertura (muro esterno + tettoia), l'apertura è il vuoto sopra le gradinate.
// Dentro l'apertura: due gradinate a gradoni (basse e alte) con un corridoio in mezzo, la fascia attorno al campo e il campo con le righe.
// Quote delle gradinate, colori dei seggiolini, nervature della tettoia, posizione della parte trasparente, piloni esterni: STIME
// (nessuna foto guardata: tempo contato). Il testo di wikipedia non dice come sono i piloni: forma e numero sono stime.
// Torre di Maratona: pezzo "TORRE MARATONA" della carta (palazzo a torre, 39,6 m: verificato carta). it.wikipedia: è un torrino
// piezometrico (serbatoio d'acqua) costruito con lo stadio, non la torre littoria. Forma (fusto, serbatoio in cima): stima.
// NON c'è il braciere olimpico (it.wikipedia: alto 57 m): non so dove stia e non l'ho verificato.
import { suolo, gronda } from './mon-comuni.js';

const FACCIATA = '#cdc6b6', PILASTRO = '#e4ddcc', BUIO = '#4a4a4f', FASCIA_FIN = '#5d6268', TETTO = '#eceae4', NERVATURA = '#a9adb0',
  TRASLUCIDO = '#a7abb0', SEGG_A = '#8a3340', SEGG_B = '#a24552', CORRIDOIO = '#aaa598', PARAPETTO = '#d9d4c8',
  BORDO = '#8d8f90', PILONE = '#a6abb0', ERBA_C = '#7da15e', ERBA_A = '#5b9648', ERBA_B = '#68a553', LINEA = '#f1f2ee',
  CEMENTO = '#bdb7aa', CEMENTO_S = '#a49f93', SERBATOIO = '#aaa498', FESSURA = '#55565b';

export default {
  nome: 'Stadio Olimpico Grande Torino',
  quadrato: 'q_392910_4988205',
  // 08/12: dentro lo stadio il terreno dei dati sta 2-4 m sopra il campo e copriva le righe: si spiana alla quota della carta (e.b),
  // sull'apertura della carta allargata del 3% (resta sotto il muro). Stesso metodo di mon-allianz.js
  spiana: [{ quota: 244.45, poligono: [[699.8, 314.1], [703.1, 330.4], [708.7, 345.9], [711.1, 351.0], [718.3, 360.3], [727.2, 368.3], [730.4, 370.4], [743.2, 375.5], [756.6, 378.5], [770.3, 379.2], [791.0, 376.1], [801.2, 372.3], [810.4, 366.4], [818.1, 359.1], [823.2, 351.8], [829.6, 336.4], [833.8, 320.7], [836.0, 303.9], [836.9, 262.1], [834.4, 219.4], [831.8, 206.7], [826.9, 194.5], [820.1, 183.3], [813.3, 175.2], [802.4, 168.4], [788.5, 163.0], [775.0, 160.7], [761.3, 160.7], [747.8, 162.9], [731.4, 168.8], [722.0, 176.0], [714.0, 184.7], [708.0, 194.8], [703.8, 205.9], [700.8, 225.4], [698.2, 265.3], [698.6, 297.6]] }],
  costruisci(t) {
    const { pezzoVicino, nascosti, lato, lati, poligono, allarga, trave, blocco, lesene, fascia, sagoma, archetto, metti, triangoli, LISCIO } = t;

    // ---------- il pezzo della carta (anello a due giri) e la torre, con controllo
    const stadio = pezzoVicino(768, 270);
    if (!stadio || stadio.d > 25 || !/OLIMPICO/i.test(stadio.e.n || '') || !stadio.e.r || stadio.e.r.length < 2) return false;
    const e = stadio.e;
    const hG = gronda(t, e) - suolo(t, e);
    if (hG < 10 || hG > 40) return false;
    const aPunti = (a) => { const v = []; for (let i = 0; i < a.length; i += 2) v.push([a[i], a[i + 1]]); return v; };
    const EST = aPunti(e.r[0]), INT = aPunti(e.r[1]);
    nascosti.add(stadio.i);
    const torre = pezzoVicino(879.8, 356.0);
    const haTorre = torre && torre.d < 4 && /MARATONA/i.test(torre.e.n || '') && torre.e.g - torre.e.b > 20;
    if (haTorre) nascosti.add(torre.i);

    // ---------- centro e anelli ricampionati (32 punti a raggiera: i due anelli hanno così punti che si corrispondono)
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of EST) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const C = [(x0 + x1) / 2, (y0 + y1) / 2];
    const N = 32;
    const dist = (poly, th) => {
      const dx = Math.cos(th), dy = Math.sin(th);
      let best = Infinity;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-9) continue;
        const s = ((a[0] - C[0]) * ey - (a[1] - C[1]) * ex) / den, u = ((a[0] - C[0]) * dy - (a[1] - C[1]) * dx) / den;
        if (s > 0 && u >= 0 && u <= 1 && s < best) best = s;
      }
      return best;
    };
    const raggiera = (poly) => Array.from({ length: N }, (_, j) => { const th = (2 * Math.PI * j) / N, r = dist(poly, th); return [C[0] + r * Math.cos(th), C[1] + r * Math.sin(th)]; });
    const O = raggiera(EST), I = raggiera(INT);
    if (O.some(([x]) => !isFinite(x)) || I.some(([x]) => !isFinite(x))) return false;
    const lerp = (A, B, k) => A.map((p, j) => [p[0] + (B[j][0] - p[0]) * k, p[1] + (B[j][1] - p[1]) * k]);

    // ---------- quote (metri della scena)
    const zb = suolo(t, e);                  // suolo (verificato, carta)
    const zG = gronda(t, e);                 // gronda = tettoia (verificato, carta: 20,65 m sopra il suolo)

    // ---------- campo: 105 x 68 m, asse lungo nord-sud come lo stadio (campo: it.wikipedia; orientamento: dedotto dalla carta)
    const PL = 105, PW = 68;
    // fascia attorno al campo (ex pista, ora erba sintetica): anello interno scalato verso il centro (stima)
    const P = I.map(([x, y]) => [C[0] + (x - C[0]) * 0.67, C[1] + (y - C[1]) * 0.82]);
    poligono(P, zb - 1.0, 1.15, ERBA_C, LISCIO);                         // top a zb + 0,15
    const zE = zb + 0.15;
    const nStr = 15, sl = PL / nStr;
    for (let k = 0; k < nStr; k++) {
      const ya = C[1] - PL / 2 + k * sl;
      poligono([[C[0] - PW / 2, ya], [C[0] + PW / 2, ya], [C[0] + PW / 2, ya + sl], [C[0] - PW / 2, ya + sl]], zE, 0.2, k % 2 ? ERBA_B : ERBA_A, LISCIO);
    }
    // righe bianche (larghe 0,5 m per vedersi a pixel): perimetro, linea di metà campo, cerchio, aree di rigore (16,5 x 40,3 m)
    const zL = zE + 0.2, rigaH = 0.15;
    const riga = (a, b) => trave(a, b, zL, { h: rigaH, sp: 0.5, col: LINEA });
    const xa = C[0] - PW / 2, xb = C[0] + PW / 2, ya = C[1] - PL / 2, yb = C[1] + PL / 2;
    riga([xa, ya], [xb, ya]); riga([xb, ya], [xb, yb]); riga([xb, yb], [xa, yb]); riga([xa, yb], [xa, ya]);
    riga([xa, C[1]], [xb, C[1]]);
    for (let k = 0; k < 16; k++) {
      const a0 = (2 * Math.PI * k) / 16, a1 = (2 * Math.PI * (k + 1)) / 16;
      riga([C[0] + 9.15 * Math.cos(a0), C[1] + 9.15 * Math.sin(a0)], [C[0] + 9.15 * Math.cos(a1), C[1] + 9.15 * Math.sin(a1)]);
    }
    for (const [yy, dir] of [[ya, 1], [yb, -1]]) {
      const yy2 = yy + dir * 16.5, h = 20.15;
      riga([C[0] - h, yy], [C[0] - h, yy2]); riga([C[0] + h, yy], [C[0] + h, yy2]); riga([C[0] - h, yy2], [C[0] + h, yy2]);
    }

    // ---------- gradinate (dentro l'apertura): fascia, parete bassa, corridoio, gradinata alta. Ogni gradone è un solido con
    // il gradone precedente come buco, e sale andando in fuori (stima delle quote)
    const bassi = 7, alti = 8;
    const gradini = [];
    for (let k = 1; k <= bassi; k++) gradini.push({ t: 0.08 + (0.45 - 0.08) * (k / bassi), z: 1.0 + 8.5 * (k / bassi), col: k % 2 ? SEGG_A : SEGG_B });
    gradini.push({ t: 0.53, z: 9.7, col: CORRIDOIO });                               // corridoio piatto tra le due gradinate
    for (let k = 1; k <= alti; k++) gradini.push({ t: 0.53 + (0.995 - 0.53) * (k / alti), z: 9.7 + 8.0 * (k / alti), col: k % 2 ? SEGG_A : SEGG_B });
    // il gradone più esterno non può superare la gronda: la tettoia sta sopra
    const zMax = Math.min(17.7, hG - 2.5);
    const fz = zMax / 17.7;
    let dentro = P;
    for (const g of gradini) {                                                        // ogni gradone è l'anello tra il precedente e il suo bordo
      const fuoriG = lerp(P, I, g.t);
      poligono(fuoriG, zb - 0.5, g.z * fz + 0.5, g.col, LISCIO, [dentro]);
      dentro = fuoriG;
    }
    // parapetto in cima alla gradinata alta
    poligono(lerp(P, I, 0.995), zb + zMax, 0.7, PARAPETTO, LISCIO, [lerp(P, I, 0.97)]);

    // ---------- corona della copertura: muro esterno (tra i due anelli della carta) e tettoia
    const zMuro = zG - 0.9;
    poligono(O, zb - 1.5, zMuro - zb + 1.5, FACCIATA, LISCIO, [I]);
    // 08/12/2026, dalla foto aerea del Comune (2018): la copertura è un anello bianco largo che copre tutte le gradinate, con una
    // fascia interna grigia semitrasparente; apertura circa 98 x 182 m (dedotto: misurata sulla foto)
    const scala = (a, b) => I.map(([x, y]) => [C[0] + (x - C[0]) * a, C[1] + (y - C[1]) * b]);
    const Oe = allarga(O, 2.0), Rm = scala(0.88, 0.94), Ri = scala(0.73, 0.86);
    poligono(Oe, zMuro, 1.5, TETTO, LISCIO, [Rm]);
    poligono(Rm, zMuro + 0.5, 0.8, TRASLUCIDO, LISCIO, [Ri]);
    for (let j = 0; j < N; j++) trave(Ri[j], Oe[j], zMuro + 1.55, { h: 0.3, sp: 0.5, col: NERVATURA });
    // bordo della tettoia e fascia scura sotto (ombra)
    poligono(allarga(O, 2.2), zMuro - 0.35, 0.35, BORDO, LISCIO, [allarga(O, 1.0)]);

    // ---------- facciata: pilastri (ritmo di circa 7 m), fascia di finestre a nastro, 27 accessi ad arco
    const latiO = lati(O);
    const alt = zMuro - zb;
    let perimetro = 0;
    for (const l of latiO) perimetro += l.len;
    const passoAcc = perimetro / 27;
    let percorsa = 0, prossimo = passoAcc / 2;
    for (const l of latiO) {
      const n = Math.max(2, Math.round(l.len / 7));
      lesene(l, zb - 0.5, { da: 0.6, a: l.len - 0.6, n, larga: 1.1, alta: alt + 0.3, sp: 0.35, col: PILASTRO });
      fascia(l, zb + alt * 0.62, { h: 1.3, sp: 0.15, col: FASCIA_FIN });
      while (prossimo < percorsa + l.len) {
        const s = prossimo - percorsa;
        if (s > 1.5 && s < l.len - 1.5) sagoma(l, s, zb - 0.5, archetto(3.4, 5.0), { col: BUIO, d: 0.1 });
        prossimo += passoAcc;
      }
      percorsa += l.len;
    }

    // ---------- piloni esterni della copertura (16, a 3 m dal muro): stima della forma, wikipedia parla solo di "nuove strutture verticali"
    {
      const Op = allarga(O, 3.2);
      for (let j = 0; j < N; j += 2) {
        const [px, py] = Op[j], ang = Math.atan2(Op[j][1] - C[1], Op[j][0] - C[0]);
        blocco(px, py, zb - 1.0, { lu: 1.5, h: alt + 9.5, lv: 1.5, ang, col: PILONE });
        blocco(px, py, zb + alt + 8.5, { lu: 2.0, h: 1.0, lv: 2.0, ang, col: NERVATURA });
        // controventatura verso la tettoia: puntone orizzontale tra il pilone e il bordo
        const [qx, qy] = O[j];
        trave([px, py], [qx + (qx - C[0]) * 0.01, qy + (qy - C[1]) * 0.01], zMuro + 1.5, { h: 0.5, sp: 0.5, col: NERVATURA });
      }
    }

    // ---------- Torre di Maratona (torrino piezometrico: it.wikipedia; 39,6 m dalla carta; forma: stima)
    let torreExtent = [];
    if (haTorre) {
      const q = aPunti(torre.e.r[0]);
      let cx = 0, cy = 0;
      for (const [x, y] of q) { cx += x; cy += y; }
      cx /= q.length; cy /= q.length;
      torreExtent = q;
      const ang = Math.atan2(-3.9, 7.9);                                  // lato della carta (873,2;353,3 -> 881,1;349,4)
      const zt = suolo(t, torre.e), hT = gronda(t, torre.e) - zt;
      // 08/12: forma dalla foto di Commons "Vista dello Stadio Olimpico Grande Torino": torre dritta e squadrata fino in cima,
      // fianchi scuri e coste chiare in mezzo (prima era un fusto con un serbatoio tondo, stimato senza foto)
      const la = 8.4, m = la / 2, cs = Math.cos(ang), sn = Math.sin(ang);
      blocco(cx, cy, zt - 1.0, { lu: la, h: hT + 1.0, lv: la, ang, col: PILASTRO });
      const P2 = (u, w) => [cx + u * cs - w * sn, cy + u * sn + w * cs];
      for (const [a, b] of [[[-m, -m], [m, -m]], [[m, -m], [m, m]], [[m, m], [-m, m]], [[-m, m], [-m, -m]]]) {
        const l = lato(P2(...a), P2(...b));
        for (const s of [1.0, la / 2, la - 1.0]) lesene(l, zt + 5, { da: s - 0.75, a: s + 0.75, n: 1, larga: s === la / 2 ? 0.7 : 1.4, alta: hT - 6.5, sp: 0.15, col: FESSURA });
        sagoma(l, la / 2, zt, archetto(2.4, 4.0), { col: BUIO, d: 0.1 });
      }
    }

    // ---------- spillo "i": main.js mette lo spillo al centro del riquadro di tutti i punti; la torre sposterebbe il centro verso est.
    // Quattro punti senza superficie (non si vedono, non fanno ombra) tengono il riquadro in pari attorno al centro dello stadio
    // (stesso metodo di mon-valentino.js)
    {
      const R = Math.max(...[...O, ...torreExtent].map(([x, y]) => Math.max(Math.abs(x - C[0]), Math.abs(y - C[1])))) + 4;
      for (const [dx, dy] of [[R, R], [-R, -R], [R, -R], [-R, R]]) metti(triangoli([0, 0, 0, 0, 0, 0, 0, 0, 0]), TETTO, C[0] + dx, C[1] + dy, zG);
    }
  },
};
