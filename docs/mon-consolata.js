// Santuario della Consolata (25/11/2026): monumento fatto a mano fuori dal centro, nel quadrato Porta Palazzo-Borgo Dora (angolo sud-ovest UTM 395910, 4992205).
// Coordinate: metri dall'angolo sud-ovest di quel quadrato, come nei suoi dati. Misure ed etichette: ricerca/misure/consolata.md.
//
// COME È FATTO
// Pianta della carta (pezzo "CONSOLATA SANTUARIO BASILICA"): la riscrivo in un sistema dritto lungo l'asse della chiesa.
//   a = lungo l'asse (verso nord-nord-est, 63,3 gradi dall'est), w = verso ovest-nord-ovest; origine = angolo sud-est del muro est (128,4 ; 94,0).
//   Il muro est (w = 0) è lungo 39 m e ha attaccato il pezzo 167 della carta (17,5 m, resta com'è).
//   Davanti (a = -7,6) c'è il pronao tetrastilo, largo 12,4 m: nella carta è dentro la pianta, lo scavo del portico lo ricavo io.
// Dalla piazza si vede, da sud: pronao con quattro colonne corinzie e frontone (it.wikipedia: pronao 1853, Marone e Boffa); dietro
//   l'aula ellittica di Sant'Andrea con la sua cupola bassa e lanterna; più indietro l'esagono di Guarini con tamburo, cupola e lanterna
//   di Juvarra; ai lati le cappelle ogivali (Ceppi 1899-1904) con le cupolette. A est il campanile romanico in mattoni (pezzo 50).
// Nascondo i due pezzi della carta (chiesa e campanile) e ricostruisco tutto; le falde della carta non le uso: tetto piano grigio
//   e sopra i tamburi (la carta dà solo il colmo a +6 m, che sta dentro i tamburi).
//
// MISURE
// Verificato (carta tecnica): pianta, gronda 15,9 m su tutto il perimetro, campanile 8,0 x 8,8 m alto 40,4 m alla gronda.
// Verificato (it.wikipedia "Santuario della Consolata", 25/11/2026): pronao tetrastilo con colonne corinzie, ingresso sul lato sud,
//   aula ellittica di Sant'Andrea, esagono guariniano, quattro cappelle ogivali ai lati del presbiterio, campanile con sette ordini di
//   archetti pensili, monofore, bifore e trifore, alto 40 m, a pianta quadrata, di mattoni.
// Dedotto: la posizione di ellisse ed esagono dentro la pianta (si vedono dalle foto: la cupola dell'aula sta dietro il pronao,
//   l'esagono dietro l'aula). Il portico sta nello scavo della pianta davanti alla facciata (a da -7,6 a -3,4).
// Stima (a occhio dalle foto di Commons "Santuario della Consolata (Turin).JPG", "Gabinio ... Vista Generale Da Nord Ovest 23P8",
//   "Santuario della Consolata campanile Torino.JPG"): altezza di colonne, tamburi, cupole, lanterne, guglie, quote dei piani del campanile,
//   forma del tetto del campanile (piramide bassa), colori, ritmo delle finestre.
import { suolo, gronda } from './mon-comuni.js';

const CREMA = '#e4dcc6', BIANCO = '#efe9d9', ZOCCOLO = '#b9b3a4', GRIGIO = '#8d9598', GRIGIO_C = '#a3aaaa', COLONNE = '#ebe5d4',
  MATTONE = '#a35c45', MATT_C = '#bd8a6c', BUIO = '#38343a', PIETRA = '#d7cfba', RAME = '#7f8c86', FERRO = '#3e3c41';

export default {
  nome: 'Santuario della Consolata',
  quadrato: 'q_395910_4992205',
  costruisci(t) {
    const { THREE, pezzoVicino, nascosti, lato, lati, poligono, cornice, allarga, fascia, sagoma, archetto, rettangolo, disco,
      finestre, finestra, colonna, blocco, estrudi, metti, tornio, padiglione, LISCIO } = t;

    // ---------- i pezzi della carta: chiesa e campanile
    const ch = pezzoVicino(114.6, 117.2), cm = pezzoVicino(131.9, 83.7);
    if (!ch || ch.d > 6 || !/CONSOLATA/i.test(ch.e.n || '')) return false;
    if (!cm || cm.d > 3 || cm.e.d !== 'campanile') return false;
    nascosti.add(ch.i);
    nascosti.add(cm.i);

    // ---------- quote
    const z0 = suolo(t, ch.e), zG = gronda(t, ch.e), hG = zG - z0;          // gronda: carta (15,9 m sopra il suolo, circa)
    if (hG < 12 || hG > 20) return false;
    const zc0 = suolo(t, cm.e), zcT = gronda(t, cm.e);                       // campanile: carta (40,4 m)
    if (zcT - zc0 < 35 || zcT - zc0 > 45) return false;

    // ---------- sistema dritto lungo l'asse
    const ANGA = Math.atan2(34.6, 17.4);                                     // direzione del muro est (carta): asse della chiesa
    const A = [Math.cos(ANGA), Math.sin(ANGA)], W = [-A[1], A[0]], O = [128.4, 94.0];
    const G = (a, w) => [O[0] + A[0] * a + W[0] * w, O[1] + A[1] * a + W[1] * w];
    const angE = ANGA - Math.PI / 2;                                         // direzione verso est (lungo la facciata)
    // un muro che guarda in fuori nella direzione n (vettore unitario nel piano), centrato in P, con la lunghezza data
    const muroTang = (P, n, len = 1) => {
      const ux = -n[1], uy = n[0];
      return lato([P[0] - ux * len / 2, P[1] - uy * len / 2], [P[0] + ux * len / 2, P[1] + uy * len / 2]);
    };
    // punto e normale (verso fuori) di un'ellisse in (a, w), parametro q
    const puntoEll = (a0, w0, ra, rw, q) => {
      const pa = a0 + ra * Math.cos(q), pw = w0 + rw * Math.sin(q);
      let na = Math.cos(q) / ra, nw = Math.sin(q) / rw;
      const m = Math.hypot(na, nw); na /= m; nw /= m;
      return { P: G(pa, pw), n: [A[0] * na + W[0] * nw, A[1] * na + W[1] * nw] };
    };

    // =====================================================================================================
    // CORPO: pianta della carta, con il portico scavato davanti
    // =====================================================================================================
    const anello = [
      [0, 0], [38.8, 0], [38.9, 16.4], [37.9, 22.5], [36.8, 26.0], [38.1, 28.6], [36.1, 31.1], [32.9, 31.4], [30.4, 34.0], [27.2, 35.2],
      [22.7, 34.8], [22.9, 37.7], [17.0, 38.3], [16.7, 35.1], [12.7, 34.5], [9.4, 32.8], [2.4, 34.2], [-2.5, 32.7], [-4.5, 30.9], [-7.3, 25.4],
      [-7.6, 23.3], [-3.4, 23.3], [-3.4, 10.9], [-7.6, 10.9], [-6.4, 7.8], [-3.6, 3.4], [-2.2, 2.3],
    ].map(([a, w]) => G(a, w));
    poligono(anello, z0 - 1.5, hG + 1.5, CREMA, LISCIO);
    cornice(anello, z0 - 1.5, 2.6, 0.14, ZOCCOLO);                               // zoccolo
    cornice(anello, zG - 1.1, 0.5, 0.38, BIANCO);                                // cornicione
    cornice(anello, zG - 0.6, 0.6, 0.18, PIETRA);
    poligono(allarga(anello, -0.1), zG, 0.6, GRIGIO, LISCIO);                    // tetto piano (stima)
    const muri = lati(anello);
    for (const l of muri) {
      if (l.len < 2.6) continue;
      const m = l.p(l.len / 2, 0);
      const wm = (m[0] - O[0]) * W[0] + (m[1] - O[1]) * W[1];
      if (wm < 1.2 && Math.abs(l.len - 38.8) < 1) continue;                      // muro est: coperto dal pezzo 167 della carta
      const n = Math.max(1, Math.floor(l.len / 4.3));
      finestre(l, z0 + 6.4, { n, larga: 1.3, alta: 4.2, arco: true, telaio: BIANCO, margine: 0.22 });
      if (l.len > 5) finestre(l, z0 + 2.6, { n, larga: 1.1, alta: 2.0, telaio: PIETRA, margine: 0.2 });
    }
    // fascia più chiara ai due lati del pronao (le "ali" della facciata, con la lunetta vista in foto)
    {
      const lf = lato(G(-3.4, 23.3), G(-3.4, 10.9));                              // facciata dietro il pronao: guarda a sud, s = 0 a ovest
      // portale ad arco, due nicchie, lunetta sopra il frontone
      sagoma(lf, 6.2, z0 + 1.2, archetto(3.0, 6.4), { col: PIETRA, d: 0.05, sp: 0.1 });
      sagoma(lf, 6.2, z0 + 1.2, archetto(2.3, 5.8), { col: BUIO, d: 0.18 });
      for (const s of [1.7, 10.7]) sagoma(lf, s, z0 + 2.6, archetto(1.5, 4.2), { col: PIETRA, d: 0.05, sp: 0.1 });
      for (const s of [1.7, 10.7]) sagoma(lf, s, z0 + 2.6, archetto(1.0, 3.8), { col: '#58565a', d: 0.16 });
      disco(lf, 6.2, z0 + 13.2, { r: 1.0, col: PIETRA, sp: 0.1, d: 0.06 });
      disco(lf, 6.2, z0 + 13.2, { r: 0.7, col: BUIO, d: 0.18 });
      fascia(lf, z0 + 10.9, { h: 0.4, sp: 0.2, col: PIETRA, da: 0, a: 12.4 });
    }

    // =====================================================================================================
    // PRONAO TETRASTILO con colonne corinzie, trabeazione e frontone
    // =====================================================================================================
    {
      const wC = 17.1, aF = -7.2, aB = -3.4;
      // gradini: tre, i più lontani sono i più bassi
      for (let k = 0; k < 3; k++) {
        const a1 = aF - 1.8 + k * 0.9, lu = aB - a1, [gx, gy] = G(a1 + lu / 2, wC);
        blocco(gx, gy, z0 - 0.5, { lu, h: 0.5 + 0.4 * (k + 1), lv: 13.4 - 0.4 * (2 - k) * 0 - 0.5 * (2 - k), ang: ANGA, col: PIETRA });
      }
      const zB = z0 + 1.2, hC = 9.0;
      for (const w of [wC - 5.2, wC - 1.95, wC + 1.95, wC + 5.2]) {
        const [x, y] = G(aF + 0.8, w);
        colonna(x, y, zB, { r: 0.58, h: hC, col: COLONNE, lati: 10 });
        // capitello corinzio (blocco un po' più largo) e abaco
        blocco(x, y, zB + hC - 0.9, { lu: 1.7, h: 0.5, lv: 1.7, ang: ANGA, col: COLONNE });
        blocco(x, y, zB + hC - 0.4, { lu: 1.95, h: 0.4, lv: 1.95, ang: ANGA, col: BIANCO });
      }
      // trabeazione, frontone
      const lu = aB - aF + 0.5, [ex, ey] = G((aF + aB) / 2 - 0.15, wC);
      blocco(ex, ey, zB + hC, { lu, h: 1.5, lv: 13.0, ang: ANGA, col: BIANCO });
      const hf = 2.3;
      estrudi([[-6.5, 0], [6.5, 0], [0, hf]], lu, ex, ey, zB + hC + 1.5, { col: BIANCO, ang: ANGA, fin: LISCIO });
      // fronte del frontone: campo interno più scuro
      const lfr = lato(G(aF - 0.4, wC + 5.4), G(aF - 0.4, wC - 5.4));             // guarda a sud
      sagoma(lfr, 5.4, zB + hC + 1.7, [[-4.6, 0], [4.6, 0], [0, 1.6]], { col: '#d6cdb6', d: 0.0 });
      // statue sul frontone (San Massimo e Valfrè, 1910: it.wikipedia): due figurine ai lati
      for (const w of [wC + 5.9, wC - 5.9]) {
        const [x, y] = G((aF + aB) / 2, w);
        blocco(x, y, zB + hC + 1.5, { lu: 0.6, h: 0.5, lv: 0.6, ang: ANGA, col: PIETRA });
        blocco(x, y, zB + hC + 2.0, { lu: 0.5, h: 1.7, lv: 0.5, ang: ANGA, col: BIANCO });
      }
    }

    // =====================================================================================================
    // AULA ELLITTICA DI SANT'ANDREA (dietro il pronao): tamburo ellittico, cornice, cupola bassa, lanterna
    // =====================================================================================================
    {
      const a0 = 7.0, w0 = 17.5, ra = 10.0, rw = 12.6, hT = 7.4;
      const parte = (prof, col, z, fin = LISCIO) => {
        const g = tornio(prof, 40);
        g.scale(ra, 1, rw);
        metti(g, col, G(a0, w0)[0], G(a0, w0)[1], z, ANGA, fin);
      };
      parte([[1.0, 0], [1.0, hT]], CREMA, zG - 0.3);
      parte([[1.0, 0], [1.0, 0.3], [1.045, 0.3], [1.045, 0.9], [1.0, 0.9], [1.0, 1.2]], BIANCO, zG + hT - 1.2);
      parte([[1.0, 0], [0.97, 0.9], [0.8, 2.0], [0.55, 2.9], [0.2, 3.5], [0.05, 3.6]], '#a9654a', zG + hT);   // 08/12: coppi (foto aerea 2018)
      // lanterna con punta
      const [lx, ly] = G(a0, w0), zL = zG + hT + 3.5;
      metti(tornio([[1.5, 0], [1.5, 2.2], [1.8, 2.2], [1.8, 2.5], [0.001, 2.5]], 10), CREMA, lx, ly, zL, 0, LISCIO);
      metti(tornio([[1.1, 0], [0.9, 1.0], [0.4, 1.6], [0.001, 1.9]], 10), GRIGIO, lx, ly, zL + 2.5, 0, LISCIO);
      metti(tornio([[0.1, 0], [0.1, 1.5], [0.001, 1.6]], 4), FERRO, lx, ly, zL + 4.4, 0, LISCIO);
      // finestre sul tamburo (una ogni 30 gradi circa) e pannelli
      for (let k = 0; k < 14; k++) {
        const q = (k + 0.5) / 14 * 2 * Math.PI, { P, n } = puntoEll(a0, w0, ra - 0.02, rw - 0.02, q);
        // salta quelle che stanno dentro il corpo alto o dietro: si vedono solo se non coperte (le teniamo tutte, sono poche)
        const l = muroTang(P, n, 1);
        finestra(l, 0.5, zG + 1.6, { larga: 1.2, alta: 3.4, arco: true, telaio: BIANCO, margine: 0.2 });
      }
    }

    // =====================================================================================================
    // ESAGONO DI GUARINI: tamburo, cupola a 12 spicchi, lanterna di Juvarra con punta
    // =====================================================================================================
    {
      const a0 = 25.0, w0 = 18.5, r = 9.0, hT = 9.2;
      const ang = ANGA;
      const e1 = [Math.cos(ang), Math.sin(ang)], e2 = [Math.sin(ang), -Math.cos(ang)];
      const [cx, cy] = G(a0, w0);
      const V = (phi, rr) => [cx + rr * (Math.sin(phi) * e1[0] + Math.cos(phi) * e2[0]), cy + rr * (Math.sin(phi) * e1[1] + Math.cos(phi) * e2[1])];
      const hex = (rr) => [0, 1, 2, 3, 4, 5].map((k) => V(k * Math.PI / 3, rr));
      const zT = zG - 0.3;
      poligono(hex(r), zT, hT, CREMA, LISCIO);
      cornice(hex(r), zT + hT - 1.4, 0.6, 0.3, BIANCO);
      cornice(hex(r), zT + hT - 0.8, 0.8, 0.5, BIANCO);
      cornice(hex(r), zT, 1.4, 0.2, PIETRA);
      for (let j = 0; j < 6; j++) {
        const phi = Math.PI / 6 + j * Math.PI / 3, n = [Math.sin(phi) * e1[0] + Math.cos(phi) * e2[0], Math.sin(phi) * e1[1] + Math.cos(phi) * e2[1]];
        const P = [cx + n[0] * r * Math.cos(Math.PI / 6), cy + n[1] * r * Math.cos(Math.PI / 6)];
        const l = muroTang(P, n, r);
        finestra(l, r / 2, zT + 2.6, { larga: 2.0, alta: 5.0, arco: true, telaio: BIANCO, margine: 0.3 });
        for (const s of [1.3, r - 1.3]) finestra(l, s, zT + 4.4, { larga: 0.8, alta: 2.0, telaio: PIETRA, margine: 0.15 });
        // lesene d'angolo (due per faccia, agli estremi)
        for (const s of [0.45, r - 0.45]) {
          const [x, y] = l.p(s, 0.15);
          metti(new THREE.BoxGeometry(0.7, hT - 1.6, 0.3).translate(0, (hT - 1.6) / 2, 0), PIETRA, x, y, zT + 0.4, l.ang, LISCIO);
        }
      }
      // cupola a 12 spicchi (alta, un po' ovoidale: Bertola 1703)
      const zD = zT + hT;
      const prof = [[8.6, 0], [8.8, 0.4], [8.3, 1.8], [7.4, 3.6], [6.0, 5.4], [4.4, 6.8], [2.9, 7.8], [1.9, 8.3]];
      metti(tornio(prof, 12), RAME, cx, cy, zD, ang);
      // nervature: 12 travetti sottili non servono, bastano le facce piane
      // lanterna (ottagono con finestre e cornice), cupolino, guglia
      const zN = zD + 8.2, rn = 2.0;
      const ott = (rr) => Array.from({ length: 8 }, (_, k) => [cx + rr * Math.cos(k * Math.PI / 4 + Math.PI / 8), cy + rr * Math.sin(k * Math.PI / 4 + Math.PI / 8)]);
      poligono(ott(rn), zN, 4.2, CREMA, LISCIO);
      cornice(ott(rn), zN, 0.5, 0.25, BIANCO);
      cornice(ott(rn), zN + 3.7, 0.5, 0.3, BIANCO);
      for (let k = 0; k < 8; k++) {
        const q = k * Math.PI / 4 + Math.PI / 8 + Math.PI / 8, n = [Math.cos(q), Math.sin(q)];
        const P = [cx + n[0] * rn * Math.cos(Math.PI / 8), cy + n[1] * rn * Math.cos(Math.PI / 8)];
        finestra(muroTang(P, n, 1), 0.5, zN + 0.9, { larga: 0.8, alta: 2.4, arco: true, telaio: BIANCO, margine: 0.12 });
      }
      metti(tornio([[1.7, 0], [1.4, 0.9], [0.8, 1.8], [0.3, 2.4], [0.001, 2.6]], 8), GRIGIO, cx, cy, zN + 4.2, 0, LISCIO);
      metti(tornio([[0.12, 0], [0.12, 3.0], [0.001, 3.3]], 4), FERRO, cx, cy, zN + 6.7, 0, LISCIO);
      blocco(cx, cy, zN + 8.2, { lu: 1.1, h: 0.14, lv: 0.14, ang: 0, col: FERRO });       // croce
      blocco(cx, cy, zN + 7.5, { lu: 0.14, h: 1.1, lv: 0.14, ang: 0, col: FERRO });
    }

    // =====================================================================================================
    // QUATTRO CAPPELLE OGIVALI con cupolette (Ceppi 1899-1904): tamburo, cupola, lanterna, guglia
    // =====================================================================================================
    for (const [a, w, r] of [[36.4, 26.8, 2.6], [27.2, 31.6, 2.6], [11.4, 31.8, 2.6], [-1.2, 29.2, 2.6]]) {
      const [cx, cy] = G(a, w);
      const z1 = zG - 0.3;
      metti(tornio([[r, 0], [r, 3.0], [r * 1.12, 3.0], [r * 1.12, 3.5], [r, 3.5]], 12), CREMA, cx, cy, z1, 0, LISCIO);
      metti(tornio([[r * 1.0, 0], [r * 0.95, 0.6], [r * 0.75, 1.5], [r * 0.45, 2.3], [0.5, 2.8], [0.45, 3.0]], 12), RAME, cx, cy, z1 + 3.5, 0, LISCIO);
      metti(tornio([[0.55, 0], [0.55, 1.2], [0.75, 1.2], [0.75, 1.4], [0.001, 1.4]], 8), CREMA, cx, cy, z1 + 6.4, 0, LISCIO);
      metti(tornio([[0.45, 0], [0.2, 0.7], [0.001, 1.0]], 8), GRIGIO, cx, cy, z1 + 7.8, 0, LISCIO);
      metti(tornio([[0.07, 0], [0.07, 1.2], [0.001, 1.3]], 4), FERRO, cx, cy, z1 + 8.8, 0, LISCIO);
      for (let k = 0; k < 4; k++) {
        const q = k * Math.PI / 2 + Math.PI / 4, n = [Math.cos(q), Math.sin(q)];
        finestra(muroTang([cx + n[0] * (r - 0.02), cy + n[1] * (r - 0.02)], n, 1), 0.5, z1 + 0.6, { larga: 0.9, alta: 2.0, arco: true, telaio: BIANCO, margine: 0.15 });
      }
    }

    // =====================================================================================================
    // CAMPANILE DI SANT'ANDREA: mattoni, ordini di archetti pensili, monofore, bifore e trifore, tetto a piramide bassa
    // =====================================================================================================
    {
      const pts = [[137.5, 85.6], [130.4, 89.4], [126.1, 81.7], [133.5, 78.0]];  // carta (pezzo 50)
      const H = zcT - zc0;
      poligono(pts, zc0 - 1.5, H + 1.5, MATTONE, { conci: 0.6, terra: 0 });
      cornice(pts, zc0 - 1.5, 1.8, 0.12, MATT_C);
      // fasce: archetti pensili ai limiti dei piani (quote: stima dalla foto)
      const bande = [5.8, 10.6, 15.4, 20.2, 25.0, 29.8, 34.6, H - 1.1];
      for (const b of bande) cornice(pts, zc0 + b, 0.45, 0.15, MATT_C);
      const piani = [
        { z: 6.4, n: 2, larga: 0.45, alta: 2.4, fin: 0 }, { z: 11.2, n: 1, larga: 0.5, alta: 2.6, fin: 0 },
        { z: 16.0, n: 1, larga: 1.5, alta: 3.0, fin: 1 }, { z: 20.8, n: 1, larga: 2.2, alta: 3.2, fin: 2 },
        { z: 25.6, n: 1, larga: 2.6, alta: 3.2, fin: 2 }, { z: 30.4, n: 1, larga: 3.2, alta: 3.2, fin: 3 },
        { z: 35.2, n: 1, larga: 3.4, alta: 3.1, fin: 3 },
      ];
      for (const l of lati(pts)) {
        for (const p of piani) {
          const m = l.len / 2;
          if (p.fin === 0) {
            for (let k = 0; k < p.n; k++) finestra(l, p.n === 1 ? m : m + (k ? 1 : -1) * 1.4, zc0 + p.z, { larga: p.larga, alta: p.alta, col: BUIO, arco: true, margine: 0 });
          } else {
            // bifora (fin 1-2) o trifora (fin 3): archetti vicini separati da colonnine
            const k = p.fin === 3 ? 3 : (p.fin === 2 ? 2 : 1), w1 = p.larga / k;
            sagoma(l, m, zc0 + p.z - 0.15, archetto(p.larga + 0.5, p.alta + 0.4), { col: MATT_C, d: 0.05 });
            for (let i = 0; i < k; i++) sagoma(l, m + (i - (k - 1) / 2) * w1, zc0 + p.z, archetto(w1 * 0.78, p.alta), { col: BUIO, d: 0.12 });
          }
        }
      }
      // tetto a piramide bassa, grigio scuro (stima dalla foto)
      const cx = (137.5 + 126.1) / 2, cy = (85.6 + 81.7) / 2 + 0.0;
      const cc = [(pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2];
      void cx; void cy;
      metti(tornio([[Math.hypot(pts[0][0] - cc[0], pts[0][1] - cc[1]) * 1.04, 0], [0.05, 4.2]], 4, Math.PI / 4), '#6c6b70', cc[0], cc[1], zcT, Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]), LISCIO);
    }
    void padiglione; void rettangolo; void angE;
  },
};
