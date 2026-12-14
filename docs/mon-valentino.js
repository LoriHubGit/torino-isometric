// Castello del Valentino (25/11/2026): primo monumento fatto a mano fuori dal centro, nel quadrato San Salvario-Valentino
// (angolo sud-ovest UTM 395910, 4989205). Coordinate: metri dall'angolo sud-ovest di quel quadrato, come nei suoi dati.
// Carlo e Amedeo di Castellamonte, 1620-1660; manica sud 1880. Misure ed etichette: ricerca/misure/valentino.md.
//
// COME È FATTO (pianta a U)
// Il castello è una U con il corpo centrale sul lato del Po (est-sud-est) e le due ali che vanno verso la città (ovest-nord-ovest).
// Il cortile d'onore si apre verso la città, NON verso il Po (it.wikipedia 25/11/2026): lato cortile = intonaco chiaro e loggia a
// tre archi; lato Po = mattone a vista, zoccolo bianco e doppio scalone. Il compito diceva "aperto verso il Po": sbagliato.
// La pianta è dritta in un sistema ruotato: u = verso il Po (est-sud-est, -24,9 gradi), v = a sinistra di u (nord-nord-est).
// Origine (684, 575). Le misure in u e v sono quelle degli anelli della carta tecnica (verificato: tutti i pezzi del castello
// sono rettangoli allineati a questo sistema, scarto sotto 0,5 m).
//   corpo centrale  u -9,5..9,5     v -9,5..35,3   (con avancorpo sul Po u 9,5..14  v 6,7..19)
//   padiglioni      u -14,8..9,4    v -20,4..-9,5  e  u -14,2..10,1  v 35,3..45,9   (tetti alti)
//   ali             u -59,9..-14,8  v -20,4..-10,2 e  u -59,3..-14,2  v 36,1..45,7
//   torri di testa  u -79,3..-59,9  (ali: 19,4 m)  e  arcate a un piano u -111..-79, più i due blocchi in fondo
// I pezzi della carta si nascondono tutti (11) e si ricostruiscono. La manica sud (pezzo "servizi" lungo 83 m, a sud del
// padiglione) resta il pezzo della carta, ricolorato in mattone: per it.wikipedia è la manica sud del castello (dedotto).
//
// Quote: gronda del corpo e delle ali dalla carta (verificato); sopra la gronda e le file di finestre sono stime dalle foto
// di Commons (Castello_valentino_-_fronte, TorinoCastelloValentino-large, Castello_del_Valentino_HDR, Torino_-_Castello_del_Valentino_-_Retro).
import { suolo, gronda } from './mon-comuni.js';

// 05/12/2026: lato cortile crema caldo e chiaro con decorazioni quasi bianche (foto castello-del-valentino_0 del giudice)
const MATTONE = '#aa664d', CREMA = '#efe3c6', PIETRA = '#dfd7c2', PIETRA_C = '#f4efe3', BASE = '#ddd6c5',
  ARDESIA = '#545a66', BUIO = '#3a3439', FERRO = '#3e3c41', FRONTONE = '#e8dcc0',
  SASSI = '#c6c3bb', SASSI_SCURI = '#77757a';   // acciottolato del cortile: sassi chiari e strisce grigio scuro

export default {
  nome: 'Castello del Valentino',
  quadrato: 'q_395910_4989205',
  // 10/12: nel cortile il terreno dei dati (229,0-229,4 m) stava qualche decimetro sopra il selciato (circa 229,1 m) e lo
  // copriva a chiazze. Si spiana a 228,9 m, con almeno 8 m di margine attorno al selciato (celle da 5 m). Metodo di mon-allianz.js.
  // Poligono in metri dall'angolo del quadrato: u -126..-5, v -22..47 del sistema ruotato qui sotto.
  spiana: [{ quota: 228.9, poligono: [[560.5, 608.1], [670.2, 557.1], [699.3, 619.7], [589.5, 670.7]] }],
  costruisci(t) {
    const { pezzoVicino, nascosti, lato, poligono, cornice, fascia, sagoma, archetto, rettangolo, disco, finestre,
      blocco, metti, capanna, padiglione, estrudi, lesene, colora, LISCIO } = t;

    // ---------- i pezzi della carta: per posizione (centri della carta del 25/11/2026), con controllo del tipo
    const centri = {
      corpo: [691.1, 585.9], centro: [683.4, 589.4], pavS: [675.4, 562.5], pavN: [699.3, 612.6],
      alaS: [643.8, 576.8], alaN: [667.9, 627.5], torS: [614.6, 590.6], torN: [638.3, 640.7],
      arcS1: [599.4, 594.6], arcS2: [577.8, 605.9], arcN: [609.5, 654.3],
    };
    const Z = {};
    for (const [nome, [x, y]] of Object.entries(centri)) {
      const p = pezzoVicino(x, y);
      if (!p || p.d > 3 || p.e.d !== 'castello') return false;
      Z[nome] = p;
    }
    if (!/VALENTINO/i.test(Z.corpo.e.n || '')) return false;
    for (const p of Object.values(Z)) nascosti.add(p.i);
    const manica = pezzoVicino(660.7, 513.2);
    if (manica && manica.d < 3 && manica.e.d === 'servizi' && manica.e.g - manica.e.b > 15) colora([manica.i], MATTONE, ARDESIA);

    // ---------- quote (metri della scena)
    const zR = suolo(t, Z.corpo.e);                                         // terreno sul lato del Po (basso)
    const zP = (suolo(t, Z.alaS.e) + suolo(t, Z.alaN.e)) / 2;               // terrazza del cortile (circa 7 m più su)
    const zEb = gronda(t, Z.corpo.e);                                       // gronda del corpo: carta
    const zEw = (gronda(t, Z.alaS.e) + gronda(t, Z.alaN.e)) / 2;            // gronda delle ali: media dei due pezzi (differiscono di 0,5 m)
    const zEt = zEw + 2.4;                                                  // gronda delle torri di testa: stima (circa un piano sopra l'ala)
    const zTt = (gronda(t, Z.torS.e) + gronda(t, Z.torN.e)) / 2 + 0.8;      // colmo delle torri di testa: carta + stima
    // 05/12/2026: il valore della carta (23-25 m sopra la terrazza) è la GRONDA dei padiglioni, non il colmo. Prova (stima dalla foto
    // del cortile): accanto all'ala il muro del padiglione sale 1,6 volte la gronda dell'ala (13,3 m) = circa 21 m; col tetto sopra.
    // Prima la gronda era messa a 14,3 m e il tetto finiva dove il vero comincia: per questo i tetti sembravano bassi.
    const zEp = (gronda(t, Z.pavS.e) + gronda(t, Z.pavN.e)) / 2;            // gronda dei padiglioni: carta
    const zTp = zEp + 8.8;                                                  // colmo: stima (tetto = 0,37 volte il muro, dalla foto del cortile)
    const zA = (gronda(t, Z.arcS1.e) + gronda(t, Z.arcS2.e) + gronda(t, Z.arcN.e)) / 3; // arcate a un piano: carta
    if (zEb - zP < 5 || zEb - zP > 12 || zEp - zP < 15 || zEp - zP > 30) return false;
    const hW = zEw - zP, hB = zEb - zP, hT = zEt - zP, hP = zEp - zP;

    // ---------- sistema ruotato
    const O = [684, 575], U = [0.907, -0.421], V = [0.421, 0.907];
    const ANG = Math.atan2(U[1], U[0]), ANGV = ANG + Math.PI / 2;
    const Pt = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
    const rett = (u0, u1, v0, v1) => [Pt(u0, v0), Pt(u1, v0), Pt(u1, v1), Pt(u0, v1)];
    // facce: S (guarda -v), N (+v), E (+u, verso il Po), W (-u, verso la città). s si conta dal primo punto.
    const F = {
      S: (u0, u1, v) => lato(Pt(u0, v), Pt(u1, v)),   // s = u - u0
      N: (u0, u1, v) => lato(Pt(u1, v), Pt(u0, v)),   // s = u1 - u
      E: (v0, v1, u) => lato(Pt(u, v0), Pt(u, v1)),   // s = v - v0
      W: (v0, v1, u) => lato(Pt(u, v1), Pt(u, v0)),   // s = v1 - v
    };
    const fuori = (l, d) => lato(l.p(0, d), l.p(l.len, d));                 // lo stesso muro spostato in fuori (sopra la "pelle")
    const prisma = (u0, u1, v0, v1, z0, z1, col, fin = LISCIO) => poligono(rett(u0, u1, v0, v1), z0, z1 - z0, col, fin);
    const fasciaGiro = (u0, u1, v0, v1, z, h, sp, col) => cornice(rett(u0, u1, v0, v1), z, h, sp, col);
    const MAT = { conci: 0.75, terra: 0 };
    const pelle = (l, z0, z1) => fascia(l, z0, { h: z1 - z0, sp: 0.2, col: CREMA });   // intonaco chiaro sul lato cortile
    const dirA = (ang) => [Math.cos(ang), Math.sin(ang)];

    // ---------- abbaino (finestrella nel tetto) con tettuccio a due falde; n = angolo della normale in fuori
    function abbaino(cx, cy, n, z, h = 1.9, larga = 1.15) {
      const ux = -Math.sin(n), uy = Math.cos(n), nx = Math.cos(n), ny = Math.sin(n), prof = 1.5;
      blocco(cx, cy, z, { lu: larga, h, lv: prof, ang: n + Math.PI / 2, col: CREMA });
      const fc = [cx + nx * (prof / 2 + 0.02), cy + ny * (prof / 2 + 0.02)];
      const l = lato([fc[0] - ux * larga / 2, fc[1] - uy * larga / 2], [fc[0] + ux * larga / 2, fc[1] + uy * larga / 2]);
      sagoma(l, larga / 2, z + 0.3, rettangolo(0.62, h - 0.6), { col: '#333b48', d: 0.04 });
      capanna(cx + nx * 0.1, cy + ny * 0.1, z + h, { lu: prof + 0.3, lv: larga + 0.35, h: 0.85, col: ARDESIA, colTimpano: PIETRA, ang: n });
    }
    // altezza della falda di un tetto a padiglione (mezza larghezza b, altezza h) a distanza d dal colmo
    const falda = (d, b, h) => Math.max(0, h * (1 - d / b));

    // =====================================================================================================
    // CORPO CENTRALE (verso il Po)
    // =====================================================================================================
    prisma(-9.5, 9.5, -9.5, 35.3, zR - 1.5, zEb, MATTONE, MAT);
    prisma(9.5, 14, 6.7, 19, zR - 1.5, zEb, MATTONE, MAT);                    // avancorpo sul Po
    fasciaGiro(-9.5, 9.5, -9.5, 35.3, zEb - 0.9, 0.9, 0.4, PIETRA);            // cornicione
    fasciaGiro(-9.5, 9.5, -9.5, 35.3, zP + 3.95, 0.25, 0.28, PIETRA);          // marcapiano
    const passoB = (hB - 0.9) / 2, righeB = [[0.7, 2.9], [0.7 + passoB, 2.7]];

    // --- lato Po (est): zoccolo bianco fino alla terrazza, due file di finestre
    for (const [v0, v1] of [[-9.5, 6.7], [19, 35.3]]) {
      const l = F.E(v0, v1, 9.5);
      fascia(l, zR - 1.5, { h: zP - zR + 1.8, sp: 0.25, col: BASE });
      for (const [dz, alta] of righeB) finestre(l, zP + dz, { n: 4, larga: 1.3, alta, telaio: PIETRA, margine: 0.22 });
      lesene(l, zP + 0.2, { n: 2, larga: 0.8, alta: hB - 1.1, sp: 0.28, col: PIETRA });
      // piccole finestre dello zoccolo
      finestre(fuori(l, 0.25), zR + 2.2, { n: 3, larga: 1.0, alta: 2.4, margine: 0.2, telaio: PIETRA });
    }
    {
      // avancorpo: portale ad arco nello zoccolo, tre finestre ad arco con balcone, fila di finestre in alto
      const l = F.E(6.7, 19, 14);
      fascia(l, zR - 1.5, { h: zP - zR + 1.8, sp: 0.25, col: BASE });
      const lp = fuori(l, 0.25);
      sagoma(lp, 6.15, zR + 0.0, archetto(3.4, 5.4), { col: PIETRA, d: 0.05 });
      sagoma(lp, 6.15, zR + 0.0, archetto(2.7, 4.9), { col: BUIO, d: 0.1 });
      finestre(l, zP + 0.7, { da: 2, a: 10.3, n: 3, larga: 1.5, alta: 3.1, arco: true, telaio: PIETRA, margine: 0.22 });
      finestre(l, zP + 0.7 + passoB, { da: 1.4, a: 10.9, n: 3, larga: 1.3, alta: 2.5, telaio: PIETRA, margine: 0.22 });
      const [bx, by] = l.p(6.15, 0.75);
      blocco(bx, by, zP + 0.15, { lu: 9.4, h: 0.35, lv: 1.4, ang: ANGV, col: BASE });
      const [px, py] = l.p(6.15, 1.35);
      blocco(px, py, zP + 0.5, { lu: 9.4, h: 0.9, lv: 0.22, ang: ANGV, col: BASE });
      lesene(l, zP + 0.2, { n: 2, larga: 0.8, alta: hB - 1.1, sp: 0.28, col: PIETRA });
      for (const l2 of [F.S(9.5, 14, 6.7), F.N(9.5, 14, 19)]) {
        fascia(l2, zR - 1.5, { h: zP - zR + 1.8, sp: 0.25, col: BASE });
        for (const [dz, alta] of righeB) finestre(l2, zP + dz, { n: 1, larga: 1.3, alta, telaio: PIETRA, margine: 0.22 });
      }
      // timpano sul Po: occhio tondo
      disco(F.E(6.7, 19, 14.45), 6.15, zEb + 2.9, { r: 0.8, col: PIETRA, sp: 0.05, d: 0.04 });
      disco(F.E(6.7, 19, 14.45), 6.15, zEb + 2.9, { r: 0.55, col: BUIO, d: 0.1 });
    }
    // --- doppio scalone: due rampe che salgono verso l'avancorpo (it.wikipedia 25/11/2026: "doppio scalone monumentale" sul lato est)
    {
      const N = 12, alz = (zP + 0.3 - zR) / N;
      for (let k = 0; k < N; k++) {
        for (const [lato0, dir] of [[6.7, -1], [19, 1]]) {
          const v = lato0 + dir * (N - k - 0.5);
          const [x, y] = Pt(11, v);
          blocco(x, y, zR - 0.6, { lu: 3, h: alz * (k + 1) + 0.6, lv: 1, ang: ANG, col: BASE });
        }
      }
    }
    // --- lato cortile (ovest): intonaco, finestre; al centro la loggia a tre archi
    {
      const l = F.W(-9.5, 35.3, -9.5);                                          // s = 35,3 - v
      pelle(l, zP - 0.8, zEb);
      const lp = fuori(l, 0.2);
      for (const [da, a] of [[0, 17.8], [27.1, 44.8]]) {
        for (const [dz, alta] of righeB) finestre(lp, zP + dz, { da, a, n: 4, larga: 1.3, alta, telaio: PIETRA_C, margine: 0.22 });
      }
      const m = 22.45;                                                            // centro della loggia (v = 12,85)
      for (const k of [-1, 0, 1]) {
        sagoma(lp, m + k * 3.0, zP + 0.0, archetto(2.8, 4.3), { col: PIETRA_C, d: 0.05 });
        sagoma(lp, m + k * 3.0, zP + 0.0, archetto(2.3, 3.9), { col: BUIO, d: 0.1 });
        sagoma(lp, m + k * 3.0, zP + 0.7 + passoB, archetto(1.9, 3.2), { col: PIETRA_C, d: 0.05 });
        sagoma(lp, m + k * 3.0, zP + 0.7 + passoB, archetto(1.5, 2.9), { col: BUIO, d: 0.1 });
      }
      const [bx, by] = lp.p(m, 0.45);
      blocco(bx, by, zP + 3.7, { lu: 9.2, h: 0.28, lv: 0.9, ang: ANGV, col: BASE });
      lesene(lp, zP + 0.1, { da: m - 4.6, a: m + 4.6, n: 4, larga: 0.7, alta: hB - 1.0, sp: 0.2, col: PIETRA });
    }
    // --- tetto: mansarda lungo il corpo, in croce un frontone verso il Po e uno verso il cortile
    {
      const [cx, cy] = Pt(0, 12.9);
      estrudi([[-10, 0], [10, 0], [7.3, 4.4], [0, 6.4], [-7.3, 4.4]], 45.4, cx, cy, zEb, { col: ARDESIA, ang: ANGV });
      const [gx, gy] = Pt(2.25, 12.85);
      capanna(gx, gy, zEb, { lu: 24.3, lv: 12.8, h: 7.6, col: ARDESIA, colTimpano: FRONTONE, ang: ANG });
      // frontone verso il cortile: occhio tondo e stemma
      disco(F.W(6.7, 19, -9.9), 6.15, zEb + 2.9, { r: 0.8, col: PIETRA, sp: 0.05, d: 0.04 });
      disco(F.W(6.7, 19, -9.9), 6.15, zEb + 2.9, { r: 0.5, col: BUIO, d: 0.1 });
      // abbaini: sui due versanti, ai lati del frontone
      const vv = [-7.3, -2.9, 1.6, 6.0, 19.7, 24.1, 28.6, 33.0];
      for (const v of vv) {
        for (const lato0 of [1, -1]) {
          const d = 8.4, [x, y] = Pt(lato0 * d, v);
          abbaino(x, y, lato0 > 0 ? ANG : ANG + Math.PI, zEb + 1.0, 2.2);
        }
      }
    }

    // --- le due torrette ai capi del corpo centrale, lato cortile: tetto a padiglione ripido (foto del cortile: si vedono
    // dietro i padiglioni; misure a occhio = stima: 8 x 7,5 m, muro 2,6 m sopra la gronda del corpo, tetto alto 5,8 m)
    for (const [v0, v1] of [[-9.5, -2.0], [27.8, 35.3]]) {
      const u0 = -9.5, u1 = -1.5, zT0 = zEb + 2.6;
      prisma(u0, u1, v0, v1, zEb - 0.5, zT0, CREMA);
      fasciaGiro(u0, u1, v0, v1, zT0 - 0.6, 0.6, 0.3, PIETRA);
      const lw = F.W(v0, v1, u0), ln = v0 < 0 ? F.N(u0, u1, v1) : F.S(u0, u1, v0);
      finestre(fuori(lw, 0.15), zEb + 0.2, { n: 1, larga: 1.2, alta: 1.9, telaio: PIETRA_C, margine: 0.2 });
      finestre(fuori(ln, 0.15), zEb + 0.2, { n: 1, larga: 1.2, alta: 1.9, telaio: PIETRA_C, margine: 0.2 });
      const [cx, cy] = Pt((u0 + u1) / 2, (v0 + v1) / 2);
      padiglione(cx, cy, zT0, { lu: u1 - u0 + 0.7, lv: v1 - v0 + 0.7, h: 5.8, col: ARDESIA, ang: ANG, taglio: (v1 - v0) / 2 + 0.35 + 0.8 });
    }

    // =====================================================================================================
    // PADIGLIONI D'ANGOLO (tetti alti in ardesia): sud = pezzo "65", nord = pezzo "621" della carta
    // =====================================================================================================
    // cinque piani (it.wikipedia 25/11/2026: "cinque piani fuori terra" per i padiglioni d'angolo)
    const NP = 5, passoP = (hP - 0.9) / NP, altP = [3.3, 3.1, 3.0, 2.8, 2.3], righeP = altP.map((a, k) => [0.8 + k * passoP, a]);
    function padiglioneAngolo(sd, u0, u1, v0, v1) {
      prisma(u0, u1, v0, v1, zR - 1.5, zEp, MATTONE, MAT);
      fasciaGiro(u0, u1, v0, v1, zEp - 1.0, 1.0, 0.5, PIETRA);
      for (let k = 1; k < NP; k++) fasciaGiro(u0, u1, v0, v1, zP + 0.1 + k * passoP, 0.3, 0.3, PIETRA);
      const fuoriFaccia = sd === 'S' ? F.S(u0, u1, v0) : F.N(u0, u1, v1);      // lato esterno, lungo
      const lE = F.E(v0, v1, u1), lW = F.W(v0, v1, u0);
      const lIn = sd === 'S' ? F.N(u0, -9.5, v1) : F.S(u0, -9.5, v0);          // pezzetto verso il cortile
      // lato esterno (mattone): per il padiglione sud, solo la parte non coperta dalla manica sud (s < 10,2)
      const fine = sd === 'S' ? 10.2 : fuoriFaccia.len;
      for (const [dz, alta] of righeP) finestre(fuoriFaccia, zP + dz, { da: 0, a: fine, n: Math.round(fine / 3.4), larga: 1.3, alta, telaio: PIETRA, margine: 0.22 });
      lesene(fuoriFaccia, zP + 0.2, { da: 0, a: sd === 'S' ? fine : fuoriFaccia.len, n: 2, larga: 0.85, alta: hP - 1.3, sp: 0.3, col: PIETRA });
      // lato Po: zoccolo bianco, cinque file di finestre
      fascia(lE, zR - 1.5, { h: zP - zR + 1.8, sp: 0.25, col: BASE });
      for (const [dz, alta] of righeP) finestre(lE, zP + dz, { n: 3, larga: 1.3, alta, telaio: PIETRA, margine: 0.22 });
      finestre(fuori(lE, 0.25), zR + 2.2, { n: 2, larga: 1.0, alta: 2.4, margine: 0.2, telaio: PIETRA });
      lesene(lE, zP + 0.2, { n: 2, larga: 0.85, alta: hP - 1.3, sp: 0.3, col: PIETRA });
      // lato cortile (intonaco)
      for (const [l, n] of [[lW, 3], [lIn, 1]]) {
        pelle(l, zP - 0.8, zEp);
        const lp = fuori(l, 0.2);
        for (const [dz, alta] of righeP) finestre(lp, zP + dz, { n, larga: 1.3, alta, telaio: PIETRA_C, margine: 0.22 });
        lesene(lp, zP + 0.1, { n: 2, larga: 0.85, alta: hP - 1.2, sp: 0.2, col: PIETRA_C });
      }
      // tetto alto a padiglione alla francese (stima: alto 0,37 volte il muro; colmo corto), due ordini di abbaini e comignoli
      const [cx, cy] = Pt((u0 + u1) / 2, (v0 + v1) / 2);
      const lu = u1 - u0 + 0.9, lv = v1 - v0 + 0.9, h = zTp - zEp, b = lv / 2;
      const corsa = b + 2.5;                                                   // le falde dei lati corti sono più lunghe: colmo corto (stima)
      padiglione(cx, cy, zEp, { lu, lv, h, col: ARDESIA, ang: ANG, taglio: corsa });
      // altezza del tetto nel punto (du, dv) rispetto al centro: la più bassa tra la falda lunga e quella corta
      const tetto = (du, dv) => h * Math.max(0, Math.min(1 - Math.abs(dv) / b, (lu / 2 - Math.abs(du)) / corsa));
      const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, dc = 3.7;
      for (const du of [-5.4, -1.8, 1.8, 5.4]) {
        for (const s of [1, -1]) {
          const [x, y] = Pt(mu + du, mv + s * dc);
          abbaino(x, y, s > 0 ? ANGV : ANGV + Math.PI, zEp + tetto(du, dc + 0.75) - 0.45, 1.9);
        }
      }
      for (const s of [1, -1]) {
        const du = s * (lu / 2 - dc), [x, y] = Pt(mu + du, mv);
        abbaino(x, y, s > 0 ? ANG : ANG + Math.PI, zEp + tetto(du + s * 0.75, 0) - 0.45, 1.9);
      }
      // secondo ordine, più in alto e più piccolo
      for (const du of [-2.4, 2.4]) {
        for (const s of [1, -1]) {
          const [x, y] = Pt(mu + du, mv + s * 1.9);
          abbaino(x, y, s > 0 ? ANGV : ANGV + Math.PI, zEp + tetto(du, 1.9 + 0.6) - 0.3, 1.5, 0.95);
        }
      }
      // comignoli sulla cresta
      for (const du of [-2.8, 2.8]) {
        const [x, y] = Pt((u0 + u1) / 2 + du, (v0 + v1) / 2);
        blocco(x, y, zEp + h - 1.4, { lu: 1.1, h: 3.0, lv: 1.1, ang: ANG, col: PIETRA });
      }
    }
    padiglioneAngolo('S', -14.8, 9.4, -20.4, -9.5);
    padiglioneAngolo('N', -14.2, 10.1, 35.3, 45.9);

    // =====================================================================================================
    // ALI LUNGHE, TORRI DI TESTA, ARCATE A UN PIANO
    // =====================================================================================================
    const passoW = (hW - 0.9) / 3, righeW = [[0.8, 2.9], [0.8 + passoW, 2.7], [0.8 + 2 * passoW, 2.2]];
    // sd = 'S' (ala sud, cortile a +v) o 'N' (ala nord, cortile a -v)
    function ala(sd, u0, u1, v0, v1) {
      prisma(u0, u1, v0, v1, zP - 1.5, zEw, MATTONE, MAT);
      fasciaGiro(u0, u1, v0, v1, zEw - 0.9, 0.9, 0.4, PIETRA);
      for (let k = 1; k <= 2; k++) fasciaGiro(u0, u1, v0, v1, zP + 0.1 + k * passoW, 0.3, 0.28, PIETRA);
      const lOut = sd === 'S' ? F.S(u0, u1, v0) : F.N(u0, u1, v1);
      const lIn = sd === 'S' ? F.N(u0, u1, v1) : F.S(u0, u1, v0);
      const n = Math.round(lOut.len / 4.5);
      for (const [dz, alta] of righeW) finestre(lOut, zP + dz, { n, larga: 1.3, alta, telaio: PIETRA, margine: 0.22 });
      pelle(lIn, zP - 0.8, zEw);
      const lp = fuori(lIn, 0.2);
      finestre(lp, zP + 0.5, { n, larga: 1.6, alta: 3.5, arco: true, telaio: PIETRA_C, margine: 0.2 });
      finestre(lp, zP + righeW[1][0], { n, larga: 1.3, alta: righeW[1][1], telaio: PIETRA_C, margine: 0.22 });
      finestre(lp, zP + righeW[2][0], { n, larga: 1.3, alta: righeW[2][1], telaio: PIETRA_C, margine: 0.22 });
      // tetto a mansarda con abbaini
      const [cx, cy] = Pt((u0 + u1) / 2, (v0 + v1) / 2);
      estrudi([[-5.6, 0], [5.6, 0], [3.7, 3.0], [0, 4.2], [-3.7, 3.0]], u1 - u0 + 0.4, cx, cy, zEw, { col: ARDESIA, ang: ANG });
      for (let k = 0; k < n; k++) {
        const u = u0 + (k + 0.5) * (u1 - u0) / n;
        for (const s of [1, -1]) {
          const [x, y] = Pt(u, (v0 + v1) / 2 + s * 4.5);
          abbaino(x, y, s > 0 ? ANGV : ANGV + Math.PI, zEw + 0.0, 2.1);
        }
      }
    }
    ala('S', -59.9, -14.8, -20.4, -10.2);
    ala('N', -59.3, -14.2, 36.1, 45.7);

    // torri di testa (pezzi "14" e "414" della carta)
    const passoT = (hT - 0.9) / 4, righeT = [[0.8, 2.9], [0.8 + passoT, 2.7], [0.8 + 2 * passoT, 2.6], [0.8 + 3 * passoT, 2.0]];
    function torre(sd, u0, u1, v0, v1) {
      prisma(u0, u1, v0, v1, zP - 1.5, zEt, MATTONE, MAT);
      fasciaGiro(u0, u1, v0, v1, zEt - 1.0, 1.0, 0.45, PIETRA);
      for (let k = 1; k <= 3; k++) fasciaGiro(u0, u1, v0, v1, zP + 0.1 + k * passoT, 0.3, 0.28, PIETRA);
      const lOut = sd === 'S' ? F.S(u0, u1, v0) : F.N(u0, u1, v1);
      const lIn = sd === 'S' ? F.N(u0, u1, v1) : F.S(u0, u1, v0);
      const lW = F.W(v0, v1, u0), lE = F.E(v0, v1, u1);
      for (const [dz, alta] of righeT) finestre(lOut, zP + dz, { n: 5, larga: 1.3, alta, telaio: PIETRA, margine: 0.22 });
      lesene(lOut, zP + 0.2, { n: 2, larga: 0.85, alta: hT - 1.3, sp: 0.3, col: PIETRA });
      for (const l of [lIn, lW]) {
        pelle(l, zP - 0.8, zEt);
        const lp = fuori(l, 0.2);
        const n = l === lIn ? 5 : 3;
        for (const [dz, alta] of righeT) finestre(lp, zP + dz, { n, larga: 1.3, alta, telaio: PIETRA_C, margine: 0.22 });
        lesene(lp, zP + 0.1, { n: 2, larga: 0.85, alta: hT - 1.2, sp: 0.2, col: PIETRA });
      }
      void lE;
      const [cx, cy] = Pt((u0 + u1) / 2, (v0 + v1) / 2);
      const lu = u1 - u0 + 0.9, lv = v1 - v0 + 0.9, h = zTt - zEt, b = lv / 2;
      padiglione(cx, cy, zEt, { lu, lv, h, col: ARDESIA, ang: ANG });
      for (const du of [-3.2, 3.2]) {
        for (const s of [1, -1]) {
          const [x, y] = Pt((u0 + u1) / 2 + du, (v0 + v1) / 2 + s * 3.4);
          abbaino(x, y, s > 0 ? ANGV : ANGV + Math.PI, zEt + falda(3.4 + 0.75, b, h) - 0.4, 1.6, 1.05);
        }
      }
    }
    torre('S', -79.3, -59.9, -20.4, -9.7);
    torre('N', -79.0, -59.2, 35.0, 45.7);

    // arcate a un piano con terrazza e balaustra, e i blocchi in fondo (pezzi "730", "79", "138")
    // L'arcata sud ha un buco nella carta (u -100..-91 senza pezzo): nelle foto è continua, la riempio (dedotto).
    function arcata(sd, u0, u1, v0, v1) {
      prisma(u0, u1, v0, v1, zP - 1.5, zA, CREMA);
      fasciaGiro(u0, u1, v0, v1, zA - 0.5, 0.5, 0.25, PIETRA);
      poligono(t.allarga(rett(u0, u1, v0, v1), 0.1), zA, 0.95, BASE, LISCIO, [t.allarga(rett(u0, u1, v0, v1), -0.35)]);   // balaustra
      const l = sd === 'S' ? F.N(u0, u1, v1) : F.S(u0, u1, v0);                 // faccia verso il cortile
      const n = Math.round(l.len / 4);
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) * l.len / n;
        sagoma(l, s, zP + 0.0, archetto(3.2, 4.9), { col: PIETRA, d: 0.04 });
        sagoma(l, s, zP + 0.0, archetto(2.6, 4.4), { col: BUIO, d: 0.08 });
      }
    }
    function bloccoFondo(u0, u1, v0, v1) {
      prisma(u0, u1, v0, v1, zP - 1.5, zA + 1.6, CREMA);
      fasciaGiro(u0, u1, v0, v1, zA + 1.1, 0.5, 0.25, PIETRA);
      for (const l of [F.W(v0, v1, u0), F.S(u0, u1, v0), F.N(u0, u1, v1)]) {
        finestre(l, zP + 1.6, { n: Math.max(1, Math.round(l.len / 4)), larga: 1.2, alta: 2.4, telaio: PIETRA_C, margine: 0.2 });
      }
      const [cx, cy] = Pt((u0 + u1) / 2, (v0 + v1) / 2);
      padiglione(cx, cy, zA + 1.6, { lu: u1 - u0 + 0.8, lv: v1 - v0 + 0.8, h: 2.6, col: ARDESIA, ang: ANG });
    }
    arcata('S', -111.4, -79.3, -20.4, -15.3);
    arcata('N', -107.1, -79.0, 40.3, 45.8);
    bloccoFondo(-116.8, -111.3, -20.4, -14.3);
    bloccoFondo(-116.8, -107.1, 35.3, 45.9);

    // cancellata tra i due blocchi in fondo (it.wikipedia: nuova cancellata 1862-66): pilastri e sbarra, stima dalle foto
    {
      const u = -117.4, v0 = -14.3, v1 = 35.3, n = 16;
      for (let k = 0; k <= n; k++) {
        const [x, y] = Pt(u, v0 + (k * (v1 - v0)) / n);
        blocco(x, y, zP - 0.2, { lu: 0.5, h: 2.6, lv: 0.5, ang: ANG, col: BASE });
      }
      const [x, y] = Pt(u, (v0 + v1) / 2);
      blocco(x, y, zP + 1.9, { lu: 0.18, h: 0.18, lv: v1 - v0, ang: ANG, col: FERRO });
      blocco(x, y, zP + 0.4, { lu: 0.18, h: 0.18, lv: v1 - v0, ang: ANG, col: FERRO });
    }
    // =====================================================================================================
    // CORTILE D'ONORE: acciottolato di sassi chiari con strisce curve grigio scuro che convergono verso il corpo centrale e un
    // disegno al centro (foto del cortile, 05/12/2026). Forme e posizioni: stima dalla foto, non misurate. Pochi poligoni, appena
    // sopra la terrazza. Il disegno vero ha anche anelli più piccoli: qui sono un anello grande, un cuore e due ovali.
    // =====================================================================================================
    {
      const vc = 12.9, uA = -78, uB = -10.2, mezzo = 22.4, uS = -106;   // uS: dove finiscono le strisce (10/12)                  // centro del cortile, estremi in u, mezza larghezza in v
      const zB = zP + 0.08, zS = zB + 0.06;
      poligono(rett(uA, uB, vc - mezzo, vc + mezzo), zB, 0.06, SASSI, LISCIO);
      // 10/12: il selciato continua fino alla cancellata, tra le due arcate (foto del cortile presa dall'ingresso)
      poligono(rett(-111.3, uA, -15.3, 40.3), zB, 0.06, SASSI, LISCIO);
      // strisce: lato "s" (1 = nord, -1 = sud), "dentro" e "fuori" = distanza dall'asse presso il corpo (u = uB) e presso l'ingresso (u = uA)
      const striscia = (s, dentro, fuori, largaD, largaF) => {
        const N = 14, A = [], B = [];
        for (let k = 0; k <= N; k++) {
          const q = k / N, u = uB + (uS - uB) * q;
          const w = largaD + (largaF - largaD) * q;
          let d = dentro + (fuori - dentro) * Math.pow(q, 1.35);
          d = Math.min(d, mezzo - 0.3 - w / 2);                             // non esce dal cortile
          A.push(Pt(u, vc + s * (d - w / 2)));
          B.push(Pt(u, vc + s * (d + w / 2)));
        }
        poligono([...A, ...B.reverse()], zS, 0.05, SASSI_SCURI, LISCIO);
      };
      for (const s of [1, -1]) {
        striscia(s, 5.5, 14.5, 3.4, 5.2);        // la striscia interna, larga
        striscia(s, 14.0, 26.0, 2.2, 4.0);       // quella esterna, più sottile
      }
      // anello grande davanti al corpo (ellisse, due sassi di spessore)
      const ell = (uc, vcc, ru, rv, n = 28) => Array.from({ length: n }, (_, k) => Pt(uc + ru * Math.cos((2 * Math.PI * k) / n), vcc + rv * Math.sin((2 * Math.PI * k) / n)));
      poligono(ell(-22, vc, 7.5, 15.5), zS, 0.05, SASSI_SCURI, LISCIO, [ell(-22, vc, 6.7, 14.7)]);
      poligono(ell(-22, vc, 3.4, 7.5, 20), zS, 0.05, SASSI_SCURI, LISCIO, [ell(-22, vc, 2.6, 6.7, 20)]);
      // cuore (due lobi e una punta verso l'ingresso) e due ovali ai lati
      const cuore = [];
      for (let k = 0; k < 24; k++) {
        const a = (2 * Math.PI * k) / 24, vv = 16 * Math.pow(Math.sin(a), 3), uu = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
        cuore.push(Pt(-39 - uu * 0.62, vc + vv * 0.5));                     // la punta guarda l'ingresso (u più negativo)
      }
      poligono(cuore, zS, 0.05, SASSI_SCURI, LISCIO);
      for (const s of [1, -1]) poligono(ell(-33, vc + s * 8.5, 2.2, 3.3, 14), zS, 0.05, SASSI_SCURI, LISCIO);
    }

    // =====================================================================================================
    // SPILLO "i": main.js mette lo spillo sul centro del riquadro di TUTTI i vertici del luogo (a quota massima + 2 m), compresa la
    // manica sud lontana e la cancellata: il centro cadeva fuori dal castello e lo spillo finiva sul palazzo dietro (foto
    // Kaggle 05/12/2026). Qui il riquadro si porta in pari attorno al centro del corpo centrale con quattro punti senza superficie
    // (triangoli di area zero: non si vedono, non fanno ombra, non prendono il puntatore). Dedotto da main.js:1817 e 2214.
    // =====================================================================================================
    {
      const [bx, by] = Pt(0, 12.9);
      // R = la distanza massima di un punto del castello (gli angoli della pianta, la cancellata e la manica sud) dal centro del corpo,
      // sui due assi del mondo: più stretto di così il riquadro non resterebbe in pari, più largo rimpicciolisce le foto dei giudici
      const punti = [Pt(-117.4, -20.4), Pt(-117.4, 45.9), Pt(14, -20.4), Pt(14, 45.9)];
      if (manica && manica.d < 3) for (const [x, y] of t.anello(manica.e)) punti.push([x, y]);
      const R = Math.max(...punti.map(([x, y]) => Math.max(Math.abs(x - bx), Math.abs(y - by)))) + 2;
      for (const [dx, dy] of [[R, R], [-R, -R], [R, -R], [-R, R]]) {
        t.metti(t.triangoli([0, 0, 0, 0, 0, 0, 0, 0, 0]), CREMA, bx + dx, by + dy, zEb);
      }
    }
    void metti; void dirA; void disco;
  },
};
