// Basilica di Superga (05/12/2026, notte): Filippo Juvarra, 1717-1731. Sta sulla collina a circa 670 m, nel quadrato
// q_402910_4992205 (angolo sud-ovest UTM 402910, 4992205). Coordinate: metri dall'angolo sud-ovest di quel quadrato, come nei suoi dati.
// Misure ed etichette: ricerca/misure/superga.md.
//
// COME È FATTA (pianta, letta sulla carta tecnica)
// L'asse della chiesa va da ovest-sud-ovest (facciata col pronao) a est-nord-est (convento dietro): 18,4 gradi sopra l'est.
// Sistema ruotato: u = lungo l'asse verso il convento, v = a sinistra di u (nord-nord-ovest). Origine M = punto di mezzo tra i
// due campanili (106,6; 457,5).
//   corpo rotondo   pezzi "98" (terrazza) e "51" (anello esterno): gronda 29 m sul suolo (verificato: carta)
//   pronao          fronte a u = -25,8, largo 15,3 m (v da -7,65 a 7,65): letto sul bordo dritto della carta (dedotto)
//   campanili       a u circa -1, v circa -27 e +27; gronda 42 m (verificato: carta)
//   presbiterio e ali: pezzi "71", "72", "2", "21", "53", "22", "41" della carta (gronda 15-25 m)
//   convento        quattro pezzi della carta (15, 24, 94, 47), attorno a un cortile con pozzo a pagoda (it.wikipedia)
// Verificato: lunghezza 51 m e altezza totale 75 m (it.wikipedia "Basilica di Superga"), 8 colonne corinzie nel pronao
// (it.wikipedia). Stima: tutte le altezze sopra la gronda (tamburo, cupola, lanterna, guglie), il diametro del tamburo,
// i colori (foto di Commons: Torino_Real_Basilica_di_Superga_Esterno_Facciata_2 e _Esterno_Cupola), finestre e retro.
import { suolo, gronda } from './mon-comuni.js';

const PIETRA = '#ece3cd', PIETRA_S = '#cbbfa4', ARANCIO = '#dcb062', OCRA = '#dba95e', GIALLO = '#dcb062',
  RAME = '#7d4a43', ARDESIA = '#46424a', TEGOLA = '#a9654a', BUIO = '#3a343a', ORO = '#c9a13f', BIANCO = '#f3ecda';

export default {
  nome: 'Basilica di Superga',
  quadrato: 'q_402910_4992205',
  costruisci(t) {
    const { pezzoVicino, nascosti, lati, lato, poligono, cornice, fascia, sagoma, archetto, disco, finestre, lesene, colonna,
      blocco, metti, tornio, capanna, padiglione, falde, giro, LISCIO } = t;

    // ---------- i pezzi della carta, per posizione (centri della carta del 05/12/2026), con controllo del tipo
    const centri = {
      rot: [99.1, 455.0, 'chiesa'], anello: [101.8, 457.3, 'chiesa'], p71: [121.7, 462.7, 'chiesa'], p72: [117.4, 472.2, 'chiesa'],
      p2: [122.9, 453.4, 'chiesa'], n53: [115.3, 439.8], r21: [103.2, 477.1, 'ricreativo'], c22: [97.3, 488.2, 'chiesa'],
      campS: [96.8, 482.9, 'campanile'], c41: [118.0, 428.2, 'chiesa'], campN: [114.2, 431.6, 'campanile'],
      chiostro: [138.8, 468.6], ala1: [142.3, 500.6, 'servizio pubblico'], ala2: [180.1, 457.3, 'servizio pubblico'],
      fondo: [192.7, 487.0, 'servizio pubblico'],
    };
    const Z = {};
    for (const [nome, [x, y, tipo]] of Object.entries(centri)) {
      const p = pezzoVicino(x, y);
      if (!p || p.d > 3 || (tipo && p.e.d !== tipo)) return false;
      Z[nome] = p;
    }
    if (!/SUPERGA/i.test(Z.rot.e.n || '')) return false;
    if (Z.rot.e.g - Z.rot.e.b < 24 || Z.rot.e.g - Z.rot.e.b > 35) return false;
    for (const p of Object.values(Z)) nascosti.add(p.i);

    // ---------- sistema ruotato
    const M = [106.6, 457.5], U = [0.948, 0.316], V = [-0.316, 0.948];
    const ANG = Math.atan2(U[1], U[0]), ANGV = ANG + Math.PI / 2;
    const Pt = (u, v) => [M[0] + U[0] * u + V[0] * v, M[1] + U[1] * u + V[1] * v];
    const rett = (u0, u1, v0, v1) => [Pt(u0, v0), Pt(u1, v0), Pt(u1, v1), Pt(u0, v1)];
    const F = {
      S: (u0, u1, v) => lato(Pt(u0, v), Pt(u1, v)), N: (u0, u1, v) => lato(Pt(u1, v), Pt(u0, v)),
      E: (v0, v1, u) => lato(Pt(u, v0), Pt(u, v1)), W: (v0, v1, u) => lato(Pt(u, v1), Pt(u, v0)),
    };
    const anelloDi = (e, k = 0) => { const a = e.r[k], v = []; for (let i = 0; i < a.length; i += 2) v.push([a[i], a[i + 1]]); return v; };
    const uv = ([x, y]) => [(x - M[0]) * U[0] + (y - M[1]) * U[1], (x - M[0]) * V[0] + (y - M[1]) * V[1]];

    // ---------- quote
    const z0 = suolo(t, Z.rot.e);                                  // suolo della basilica
    const hB = gronda(t, Z.rot.e) - z0;                            // gronda del corpo rotondo: carta (circa 29 m)
    const zT = z0 + hB;
    const C = [Z.rot.cx, Z.rot.cy];                                // centro della cupola (centro della pianta del pezzo 98)

    // ---------- corpo generico dalla pianta della carta: muri, cornicione, finestre, tetto della carta
    function corpo(p, col, { colTetto = TEGOLA, righe = true, arco = false, chiostro = false } = {}) {
      const e = p.e, z = suolo(t, e) - 1.2, gz = gronda(t, e), h = gz - z;
      const fuori = anelloDi(e, 0), buchi = e.r.slice(1).map((_, k) => anelloDi(e, k + 1));
      poligono(fuori, z, h, col, LISCIO, buchi);
      cornice(fuori, gz - 1.25, 1.1, 0.35, PIETRA_S, buchi);
      if (e.f && e.f.length) falde(e, colTetto);
      const zb = suolo(t, e), piani = Math.max(2, Math.floor((gz - zb - 1) / 6.4));
      const passo = (gz - zb - 2.5) / piani;
      const fin = (l, arcoSi) => {
        if (l.len < 3.4) return;
        const n = Math.max(1, Math.round(l.len / 5.8));
        for (let k = 0; k < piani; k++) {
          const a = arcoSi && k < 1;
          finestre(l, zb + 1.0 + k * passo, { n, larga: a ? 1.9 : 1.2, alta: a ? 4.0 : 2.2, arco: a, telaio: a ? PIETRA : null, margine: 0.2 });
        }
      };
      if (righe) for (const l of lati(fuori)) fin(l, arco);
      for (const b of buchi) {
        const p2 = giro(b);
        for (let i = 0; i < p2.length; i++) fin(lato(p2[(i + 1) % p2.length], p2[i]), chiostro);   // affacciati al cortile
      }
    }

    // =====================================================================================================
    // CORPO ROTONDO: anello esterno (pezzo 51) con finestre e lesene, terrazza (pezzo 98) con balaustra
    // =====================================================================================================
    {
      const e = Z.anello.e, fuori = anelloDi(e, 0), zA = suolo(t, e) - 1.5;
      const foro = [anelloDi(Z.rot.e, 0)];
      poligono(fuori, zA, gronda(t, e) - zA, ARANCIO, LISCIO, foro);
      cornice(fuori, gronda(t, e) - 1.65, 1.4, 0.45, PIETRA, foro);
      fascia(lati(fuori)[0], zA, { h: 0.1, sp: 0, col: ARANCIO });
      for (const l of lati(fuori)) {
        if (l.len < 3.0) continue;
        const n = Math.max(1, Math.round(l.len / 5.5));
        finestre(l, z0 + 1.6, { n, larga: 1.7, alta: 4.6, arco: true, telaio: PIETRA, margine: 0.22 });
        finestre(l, z0 + 9.4, { n, larga: 1.4, alta: 3.2, telaio: PIETRA, margine: 0.22 });
        finestre(l, z0 + 17.2, { n, larga: 1.2, alta: 2.6, margine: 0.2 });
        if (l.len > 5) lesene(l, z0 + 0.4, { n: 2, larga: 0.8, alta: hB - 2.2, sp: 0.3, col: PIETRA });
      }
      // terrazza e balaustra attorno al tamburo
      const t98 = anelloDi(Z.rot.e, 0);
      poligono(t98, z0 - 1.2, hB + 1.2, PIETRA, LISCIO);
      poligono(t98, zT, 1.1, PIETRA, LISCIO, [t.allarga(t98, -0.45)]);                 // balaustra (muretto)
      cornice(t98, zT - 0.7, 0.4, 0.3, PIETRA_S, []);
    }

    // =====================================================================================================
    // PRONAO: gradinata, 8 colonne (2 file di 4), trabeazione e frontone verso ovest-sud-ovest
    // =====================================================================================================
    // 08/12/2026: il bordo dritto della carta (u = -25,8) è il muro della chiesa, non il fronte del portico. Nella foto aerea del
    // Comune (2018) il portico sporge altri 12 m circa (dedotto: misurato sulla foto, corretto per l'inclinazione), col tetto di coppi.
    // Altezze: stima dalla foto di Commons "Basilica di superga.jpg" (la trabeazione arriva vicino al cornicione della chiesa).
    {
      const uM = -25.8, uF = -37.6, uc = (uM + uF) / 2, lu = uM - uF, hS = 2.4, zF = z0 + hS, hc = 16.6;
      for (let k = 0; k < 6; k++) {                                // pavimento e gradinata
        const uf = uF - 0.8 * k, [x, y] = Pt((uM + uf) / 2, 0);
        blocco(x, y, z0 - 2.5, { lu: uM - uf, h: 2.5 + hS - 0.4 * k, lv: 17.4, ang: ANG, col: PIETRA });
      }
      const col8 = [[-36.5, -6.7], [-36.5, -2.25], [-36.5, 2.25], [-36.5, 6.7], [-32.2, -6.7], [-32.2, 6.7], [-27.9, -6.7], [-27.9, 6.7]];
      for (const [u, v] of col8) { const [x, y] = Pt(u, v); colonna(x, y, zF, { r: 0.95, h: hc, col: BIANCO, lati: 8 }); }
      const lp = F.W(-7.2, 7.2, uM - 0.05);                        // portale e finestrone sul muro della chiesa
      sagoma(lp, 7.2, zF, archetto(4.2, 7.4), { col: PIETRA, d: 0.25 });
      sagoma(lp, 7.2, zF, archetto(3.0, 6.6), { col: BUIO, d: 0.35 });
      const [x, y] = Pt(uc, 0);
      blocco(x, y, zF + hc, { lu: lu + 0.4, h: 2.4, lv: 16.4, ang: ANG, col: BIANCO });       // trabeazione
      capanna(x, y, zF + hc + 2.4, { lu: lu + 1.0, lv: 17.2, h: 4.0, col: TEGOLA, colTimpano: BIANCO, ang: ANG });
    }

    // =====================================================================================================
    // TAMBURO, CUPOLA, LANTERNA (stima delle altezze; altezza totale 75 m verificata: it.wikipedia)
    // =====================================================================================================
    {
      let rm = 0;
      for (const [x, y] of anelloDi(Z.rot.e, 0)) rm += Math.hypot(x - C[0], y - C[1]);
      rm /= anelloDi(Z.rot.e, 0).length;
      const Rd = rm * 0.84, hd = 17, hCu = 14, hL = 7, hCap = 3, hFin = 4;
      const zD = zT + 0.4;
      // tamburo giallo con basamento e cornicione
      metti(tornio([[Rd + 1.1, 0], [Rd + 1.1, 1.0], [Rd, 1.3], [Rd, hd], [Rd + 0.9, hd], [Rd + 0.9, hd + 1.2], [Rd - 0.3, hd + 1.4]], 24), GIALLO, C[0], C[1], zD, 0);
      // 16 colonne addossate (8 coppie) e 8 finestre alte tra una coppia e l'altra
      for (let k = 0; k < 16; k++) {
        const a = (k + 0.5) * Math.PI / 8 + (k % 2 ? 0.0 : 0.0), r = Rd + 0.45;
        colonna(C[0] + r * Math.cos(a), C[1] + r * Math.sin(a), zD + 1.3, { r: 0.5, h: hd - 1.4, col: BIANCO, lati: 6 });
      }
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4 + Math.PI / 8 - Math.PI / 8;
        const x = C[0] + (Rd + 0.12) * Math.cos(a), y = C[1] + (Rd + 0.12) * Math.sin(a);
        blocco(x, y, zD + 4.0, { lu: 2.4, h: 7.5, lv: 0.35, ang: a + Math.PI / 2, col: BUIO });
        blocco(x, y, zD + 11.5, { lu: 2.8, h: 0.5, lv: 0.5, ang: a + Math.PI / 2, col: PIETRA });
      }
      // cupola di rame scuro con costoloni e finestrelle
      const zC = zD + hd + 1.4, Rc = Rd - 0.3, rl = 2.5, prof = [];
      for (let k = 0; k <= 10; k++) { const tt = (k / 10) * (Math.PI / 2) * 0.97; prof.push([Math.max(rl, Rc * Math.cos(tt)), hCu * Math.sin(tt)]); }
      metti(tornio(prof, 24), RAME, C[0], C[1], zC, 0);
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4 + Math.PI / 8, rr = Rc * 0.78, hh = hCu * 0.62;
        blocco(C[0] + rr * Math.cos(a), C[1] + rr * Math.sin(a), zC + hh, { lu: 1.5, h: 1.3, lv: 1.3, ang: a + Math.PI / 2, col: PIETRA_S });
      }
      // lanterna: cilindro con colonnine, cappello scuro, palla dorata e croce
      const zL = zC + hCu;
      metti(tornio([[rl + 0.5, 0], [rl + 0.5, 0.6], [rl, 0.8], [rl, hL], [rl + 0.5, hL], [rl + 0.5, hL + 0.5]], 12), PIETRA, C[0], C[1], zL, 0);
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4;
        colonna(C[0] + (rl + 0.1) * Math.cos(a), C[1] + (rl + 0.1) * Math.sin(a), zL + 0.8, { r: 0.28, h: hL - 0.9, col: BIANCO, lati: 6 });
      }
      const zK = zL + hL + 0.5;
      metti(tornio([[rl + 0.6, 0], [rl, 0.6], [rl * 0.8, hCap * 0.55], [rl * 0.45, hCap * 0.9], [0.15, hCap]], 12), RAME, C[0], C[1], zK, 0);
      metti(tornio([[0.1, 0], [0.55, 0.5], [0.1, 1.1]], 6), ORO, C[0], C[1], zK + hCap, 0);
      blocco(C[0], C[1], zK + hCap + 0.8, { lu: 0.25, h: hFin - 0.8, lv: 0.25, ang: 0, col: ORO });
      blocco(C[0], C[1], zK + hCap + 2.4, { lu: 1.5, h: 0.25, lv: 0.25, ang: 0, col: ORO });
    }

    // =====================================================================================================
    // CAMPANILI: fusto (pianta della carta), piano della cella con archi e pilastri, guglia scura a bulbo
    // =====================================================================================================
    for (const p of [Z.campS, Z.campN]) {
      const e = p.e, z = suolo(t, e) - 1.5, gz = gronda(t, e), fuori = anelloDi(e, 0);
      const zM = z + 31;                                          // fine del fusto pieno (stima)
      poligono(fuori, z, zM - z, ARANCIO, LISCIO);
      cornice(fuori, zM - 1.15, 1.0, 0.45, PIETRA, []);
      for (const l of lati(fuori)) {
        if (l.len < 3) continue;
        finestre(l, z + 4.0, { n: 1, larga: 1.3, alta: 3.0, telaio: PIETRA, margine: 0.2 });
        finestre(l, z + 12.5, { n: 1, larga: 1.3, alta: 3.2, arco: true, telaio: PIETRA, margine: 0.2 });
        lesene(l, z + 0.3, { n: 2, larga: 0.8, alta: zM - z - 1.6, sp: 0.3, col: PIETRA });
      }
      // piano della cella
      const [uc, vc] = uv([p.cx, p.cy]), s = 3.55, u0 = uc - s, u1 = uc + s, v0 = vc - s, v1 = vc + s;
      poligono(rett(u0, u1, v0, v1), zM, gz - zM, ARANCIO, LISCIO);
      cornice(rett(u0, u1, v0, v1), gz - 1.05, 0.9, 0.4, PIETRA, []);
      for (const l of [F.S(u0, u1, v0), F.N(u0, u1, v1), F.E(v0, v1, u1), F.W(v0, v1, u0)]) {
        sagoma(l, l.len / 2, zM + 2.2, archetto(2.2, 5.2), { col: PIETRA, d: 0.05 });
        sagoma(l, l.len / 2, zM + 2.2, archetto(1.7, 4.8), { col: BUIO, d: 0.1 });
        lesene(l, zM + 0.3, { n: 2, larga: 0.7, alta: gz - zM - 1.4, sp: 0.3, col: PIETRA });
      }
      disco(F.W(v0, v1, u0 - 0.35), (v1 - v0) / 2, zM - 5.0, { r: 1.2, col: BIANCO, sp: 0.05, d: 0.04 });   // orologio
      // balaustra e guglia a bulbo (stima: alta 14 m sopra la gronda)
      poligono(rett(u0 - 0.2, u1 + 0.2, v0 - 0.2, v1 + 0.2), gz, 0.9, PIETRA, LISCIO, [t.allarga(rett(u0 - 0.2, u1 + 0.2, v0 - 0.2, v1 + 0.2), -0.4)]);
      const [cx, cy] = Pt((u0 + u1) / 2, (v0 + v1) / 2);
      metti(tornio([[3.5, 0], [3.7, 0.5], [3.0, 1.8], [2.0, 3.4], [1.3, 5.2], [1.1, 6.6], [1.9, 7.8], [1.4, 8.8], [0.7, 10.4], [0.5, 12.2], [0.12, 14]], 8), ARDESIA, cx, cy, gz + 0.9);
      metti(tornio([[0.1, 0], [0.35, 0.4], [0.1, 0.9]], 6), ORO, cx, cy, gz + 0.9 + 14);
    }

    // =====================================================================================================
    // ALI, PRESBITERIO, CONVENTO (dalla pianta e dai tetti della carta)
    // =====================================================================================================
    corpo(Z.r21, ARANCIO); corpo(Z.n53, ARANCIO); corpo(Z.c22, ARANCIO); corpo(Z.c41, ARANCIO);
    corpo(Z.p71, OCRA, { arco: true }); corpo(Z.p72, OCRA); corpo(Z.p2, OCRA);
    corpo(Z.chiostro, OCRA, { chiostro: true });
    corpo(Z.ala1, OCRA); corpo(Z.ala2, OCRA); corpo(Z.fondo, OCRA, { colTetto: TEGOLA });

    // pozzo a pagoda al centro del cortile (it.wikipedia: struttura poligonale con tetto a pagoda sulla cisterna del 1727)
    {
      const h = anelloDi(Z.chiostro.e, 1);
      let cx = 0, cy = 0; for (const [x, y] of h) { cx += x; cy += y; } cx /= h.length; cy /= h.length;
      const zc = suolo(t, Z.chiostro.e) - 0.3;
      metti(tornio([[2.6, 0], [2.6, 3.0], [3.0, 3.0], [3.0, 3.4], [0.001, 3.4]], 8), PIETRA, cx, cy, zc, 0);
      metti(tornio([[3.8, 0], [3.0, 0.8], [2.4, 0.8], [1.6, 2.0], [0.9, 2.0], [0.001, 3.4]], 8), TEGOLA, cx, cy, zc + 3.4, 0);
    }

    // =====================================================================================================
    // SPILLO "i": il centro del riquadro di tutti i vertici deve cadere sulla cupola (stesso trucco di mon-valentino.js:
    // quattro triangoli di area zero attorno al centro della cupola, a quota massima).
    // =====================================================================================================
    {
      let R = 0;
      for (const p of Object.values(Z)) for (const [x, y] of anelloDi(p.e, 0)) R = Math.max(R, Math.abs(x - C[0]), Math.abs(y - C[1]));
      R += 2;
      for (const [dx, dy] of [[R, R], [-R, -R], [R, -R], [-R, R]]) {
        metti(t.triangoli([0, 0, 0, 0, 0, 0, 0, 0, 0]), PIETRA, C[0] + dx, C[1] + dy, zT);
      }
    }
    void padiglione; void fascia; void cornice;
  },
};
