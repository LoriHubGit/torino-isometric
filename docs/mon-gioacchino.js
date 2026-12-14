// Chiesa di San Gioacchino (25/11/2026): fatta a mano fuori dal centro, nel quadrato Porta Palazzo-Borgo Dora
// (angolo sud-ovest UTM 395910, 4992205). Coordinate: metri dall'angolo sud-ovest di quel quadrato.
// Carlo Ceppi, 1876-1882, stile eclettico (facciata ispirata al romanico abruzzese, mattoni e pietra di Sarnico);
// campanile neogotico di 45 m. Misure ed etichette: ricerca/misure/gioacchino.md.
//
// COME È FATTO
// La chiesa è un rettangolo dritto in un sistema ruotato: u = lungo la chiesa, dalla facciata (ovest-nord-ovest) verso l'abside
// (est-sud-est, -25,3 gradi); v = a sinistra di u (nord-nord-est). Origine (651,4, 436,8) = angolo sud-ovest della navata.
// Misure in u e v degli anelli della carta tecnica (verificato: scarto sotto 0,3 m):
//   navata centrale  u 0..51,6   v 0..16,7        gronda 29,6 m sopra il suolo (pezzo "S. GIOACCHINO", tetto a padiglione, colmo +3,5)
//   navata sud       u 0..54,9   v -5,4..0        gronda 20,0 m (tetto a una falda che sale di 2,2 m verso la navata)
//   navata nord      u 0..54,8   v 16,8..22,1     gronda 20,4 m (stesso tetto); uno scalino di 0,5 m nel muro a u 7,75
//   abside           u 51,5..57,4  v 1,4..15,2    sei lati, gronda 21,6 m, tetto a cono (dalla carta)
//   campanile        u 51,8..57,3  v 28,7..34,2   5,5 x 5,5 m, alto 44,5 m (it.wikipedia: 45 m)
// I 29,6 m sono la gronda della NAVATA CENTRALE (muri alti che spuntano sopra i tetti delle navate laterali: nella carta
// 't' del pezzo salgono da 22 m a 29,8 m), NON il campanile: il campanile è un pezzo a parte (44,5 m). it.wikipedia dà 21 m
// di "altezza" (probabilmente interna): la carta e le foto d'epoca (facciata alta quanto la navata) tornano con 29,6.
// Pezzi della carta nascosti e ricostruiti: navata, due navate laterali, abside, campanile. Il pezzo accanto al campanile
// (casa parrocchiale/sacrestia, 17,8 m) resta quello della carta.
//
// Quote: gronde e tetti dalla carta (verificato); suddivisione in ordini della facciata, finestre, oculi, rombi e fasce sono
// stime dalle foto di Commons (Torino, chiesa di San Gioacchino 01, 02, Campanile; foto Gabinio d'epoca "Vista da nord").
import { suolo, gronda } from './mon-comuni.js';

const MATTONE = '#b0654a', MATTONE_S = '#8f5440', FASCIA = '#d3bf9d', PIETRA = '#dad1ba', PIETRA_S = '#c9bea4',
  TETTO = '#6b707a', BUIO = '#3a3439', FERRO = '#3c3a40', VETRO = '#333b48', CERAMICA = '#7f9bb0', CROCE = '#3a3a40';

export default {
  nome: 'San Gioacchino',
  quadrato: 'q_395910_4992205',
  costruisci(t) {
    const { pezzoVicino, nascosti, lato, poligono, cornice, fascia, sagoma, archetto, finestra, finestre, lesene, disco,
      blocco, falde, anello, LISCIO } = t;

    // ---------- i pezzi della carta: per posizione (centri del 25/11/2026), con controllo del tipo
    const centri = { nave: [678.4, 433.3], aN: [685.2, 441.4], aS: [683.1, 420.7], abside: [704.7, 421.7], camp: [714.2, 441.9] };
    const Z = {};
    for (const [nome, [x, y]] of Object.entries(centri)) {
      const p = pezzoVicino(x, y);
      if (!p || p.d > 3) return false;
      Z[nome] = p;
    }
    if (!/GIOACCHINO/i.test(Z.nave.e.n || '') || Z.nave.e.d !== 'chiesa' || Z.camp.e.d !== 'campanile') return false;
    for (const p of Object.values(Z)) nascosti.add(p.i);

    // ---------- quote (metri della scena)
    const zP = suolo(t, Z.nave.e);
    const zB = Math.min(...Object.values(Z).map((p) => suolo(t, p.e))) - 1.0;           // base dei muri (sotto il suolo)
    const zN = gronda(t, Z.nave.e);                                                    // gronda navata centrale: carta
    const zAS = gronda(t, Z.aS.e), zAN = gronda(t, Z.aN.e), zA = (zAS + zAN) / 2;      // gronde navate laterali: carta
    const zAp = gronda(t, Z.abside.e);                                                 // gronda abside: carta
    const zT = gronda(t, Z.camp.e);                                                    // cima del campanile (sotto il tetto basso): carta
    if (zN - zA < 6 || zN - zA > 12 || zT - zN < 10) return false;
    const H = zN - zP, hA = zA - zP, HT = zT - zP;

    // ---------- sistema ruotato
    const O = [651.4, 436.8], U = [0.9035, -0.4275], V = [0.4275, 0.9035];
    const ANG = Math.atan2(U[1], U[0]);
    const Pt = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
    const rett = (u0, u1, v0, v1) => [Pt(u0, v0), Pt(u1, v0), Pt(u1, v1), Pt(u0, v1)];
    const MAT = { conci: 0.75, terra: 0 };
    const sul = (l, d) => lato(l.p(0, d), l.p(l.len, d));
    void sul;

    // =====================================================================================================
    // MURI E TETTI (anelli veri della carta)
    // =====================================================================================================
    poligono(anello(Z.nave.e), zB, zN - zB, MATTONE, MAT);
    poligono(anello(Z.aS.e), zB, zAS - zB, MATTONE, MAT);
    poligono(anello(Z.aN.e), zB, zAN - zB, MATTONE, MAT);
    poligono(anello(Z.abside.e), zB, zAp - zB, MATTONE, MAT);
    falde(Z.nave.e, TETTO);
    falde(Z.aS.e, TETTO);
    falde(Z.aN.e, TETTO);
    falde(Z.abside.e, TETTO);
    // cornicioni di pietra: navata (tutto intorno, anche sulla facciata), navate laterali, abside
    cornice(anello(Z.nave.e), zN - 1.2, 1.2, 0.55, PIETRA);
    cornice(anello(Z.aS.e), zAS - 0.9, 0.9, 0.45, PIETRA);
    cornice(anello(Z.aN.e), zAN - 0.9, 0.9, 0.45, PIETRA);
    cornice(anello(Z.abside.e), zAp - 0.9, 0.9, 0.4, PIETRA);

    // =====================================================================================================
    // FIANCHI (navate laterali + muri alti della navata)
    // =====================================================================================================
    const SA = lato(Pt(0, -5.3), Pt(54.9, -5.3));                       // muro sud, s = u
    const NA = lato(Pt(7.7, 22.08), Pt(0.3, 22.08));                    // muro nord, parte vicina alla facciata, s = 7,7 - u
    const NB = lato(Pt(54.8, 21.2), Pt(7.8, 21.5));                     // muro nord, resto, s = 54,8 - u
    const CS = lato(Pt(0, 0), Pt(51.6, 0)), CN = lato(Pt(51.6, 16.7), Pt(0, 16.7));   // muri alti della navata (sopra i tetti)
    const nord = (u) => (u < 7.75 ? { l: NA, s: 7.7 - u } : { l: NB, s: 54.8 - u });
    const NBAI = 9, U0 = 2.6, U1 = 49.0, passo = (U1 - U0) / NBAI;
    const campata = (i) => U0 + (i + 0.5) * passo;
    const fasciaFianchi = (z, h, sp, col) => {
      fascia(SA, z, { h, sp, col });
      fascia(NA, z, { h, sp, col, da: 0, a: 7.4 });
      fascia(NB, z, { h, sp, col, da: 0, a: 47.0 });
    };
    fasciaFianchi(zP - 0.6, 2.9, 0.25, PIETRA);                        // zoccolo
    fasciaFianchi(zP + 8.0, 0.45, 0.18, FASCIA);                       // marcapiano
    fasciaFianchi(zA - 3.4, 0.4, 0.18, FASCIA);                        // sotto il cornicione
    // oculi delle navate laterali, uno per campata
    for (let i = 0; i < NBAI; i++) {
      const u = campata(i), zc = zP + 13.8;
      const facce = [{ l: SA, s: u }, nord(u)];
      for (const { l, s } of facce) {
        disco(l, s, zc, { r: 1.2, col: PIETRA, d: 0.06 });
        disco(l, s, zc, { r: 0.85, col: VETRO, d: 0.14 });
      }
    }
    // lesene in mattone più chiaro tra le campate
    for (let k = 0; k <= NBAI; k++) {
      const u = U0 + k * passo;
      if (Math.abs(u - 7.75) < 0.6) continue;
      const { l, s } = nord(u);
      lesene(SA, zP + 2.3, { da: u, a: u, n: 1, larga: 0.7, alta: hA - 5.0, sp: 0.16, col: FASCIA });
      lesene(l, zP + 2.3, { da: s, a: s, n: 1, larga: 0.7, alta: hA - 5.0, sp: 0.16, col: FASCIA });
    }
    // muri alti: finestre ad arco (una per campata), lesene, fascia a archetti sotto il cornicione
    const zC = zA + 2.2;                                                // dove il tetto laterale tocca il muro alto
    for (const [l, inv] of [[CS, false], [CN, true]]) {
      for (let i = 0; i < NBAI; i++) {
        const u = campata(i), s = inv ? 51.6 - u : u;
        finestra(l, s, zC + 1.2, { larga: 1.6, alta: 4.0, arco: true, telaio: PIETRA, margine: 0.2 });
      }
      for (let k = 0; k <= NBAI; k++) {
        const u = U0 + k * passo, s = inv ? 51.6 - u : u;
        lesene(l, zC + 0.3, { da: s, a: s, n: 1, larga: 0.7, alta: zN - zC - 1.9, sp: 0.16, col: FASCIA });
      }
      fascia(l, zC + 0.15, { h: 0.4, sp: 0.15, col: FASCIA });
      // archetti sotto il cornicione (fila di piccoli archi ciechi, due per campata)
      finestre(l, zN - 2.7, { da: 1.5, a: 50.1, n: NBAI * 2, larga: 1.0, alta: 1.1, arco: true, col: MATTONE_S, margine: 0 });
    }

    // =====================================================================================================
    // ABSIDE E CAPPELLE DI TESTA
    // =====================================================================================================
    const lAb = [
      lato(Pt(51.5, 1.4), Pt(56.1, 3.9)), lato(Pt(56.1, 3.9), Pt(57.4, 5.7)), lato(Pt(57.4, 5.7), Pt(57.4, 10.2)),
      lato(Pt(57.4, 10.2), Pt(56.1, 12.5)), lato(Pt(56.1, 12.5), Pt(52.4, 15.0)),
    ];
    for (const l of lAb) {
      fascia(l, zP - 0.6, { h: 2.9, sp: 0.22, col: PIETRA });
      const n = l.len > 4 ? (l.len > 5 ? 2 : 1) : 1;
      finestre(l, zP + 7.2, { n, larga: n === 2 ? 1.2 : 1.1, alta: 4.6, arco: true, telaio: PIETRA, margine: 0.2 });
    }
    // fronti delle due cappelle (est): finestra ad arco e fascia
    for (const [v0, v1, u] of [[-5.2, 3.0, 54.9], [13.6, 21.2, 54.8]]) {
      const l = lato(Pt(u, v0), Pt(u, v1));
      fascia(l, zP - 0.6, { h: 2.9, sp: 0.22, col: PIETRA });
      finestre(l, zP + 6.0, { n: 2, larga: 1.2, alta: 4.0, arco: true, telaio: PIETRA, margine: 0.2 });
    }

    // =====================================================================================================
    // FACCIATA (ovest-nord-ovest): lato lungo 27,5 m, da v -5,4 a 22,1; s = 22,1 - v
    // =====================================================================================================
    const FA = lato(Pt(0, 22.1), Pt(0, -5.4));
    const sV = (v) => 22.1 - v;
    const G = 8.9;                                                      // fine del primo ordine (stima: foto 02, 3/10 dell'altezza)
    const zG = zP + G, zGal = zG + 0.8;                                 // sopra il primo ordine c'è la galleria piccola
    poligono(rett(-2.2, 0, -5.8, 22.5), zP - 0.35, 0.5, PIETRA_S, LISCIO);   // sagrato: un gradino
    // primo ordine: zoccolo di pietra fino all'imposta degli archi, cornice sopra
    fascia(FA, zP - 0.5, { h: 4.9, sp: 0.3, col: PIETRA });
    fascia(FA, zG - 0.3, { h: 0.7, sp: 0.5, col: PIETRA });
    // cinque arconi: i due laterali sono larghi quanto le navate (5,4 m), i tre centrali quanto una campata della navata
    const centriV = [-2.7, 2.78, 8.35, 13.93, 19.4];
    centriV.forEach((v, k) => {
      const s = sV(v), lat = k === 0 || k === 4, w = lat ? 5.1 : 5.4;
      sagoma(FA, s, zP + 0.2, archetto(w, 7.9), { col: PIETRA, d: 0.08 });
      if (lat) {
        sagoma(FA, s, zP + 0.2, archetto(w - 0.9, 7.0), { col: MATTONE, d: 0.1 });                // lunetta di mattoni
        sagoma(FA, s, zP + 0.2, [[-1.9, 0], [1.9, 0], [1.9, 3.9], [-1.9, 3.9]], { col: PIETRA, d: 0.12 });
        for (const dv of [-1.15, 0, 1.15]) finestra(FA, s + dv, zP + 0.9, { larga: 0.75, alta: 2.3, telaio: PIETRA_S, margine: 0.12 });
        disco(FA, s, zP + 5.6, { r: 0.95, col: PIETRA, sp: 0.1, d: 0.12 });
        disco(FA, s, zP + 5.6, { r: 0.62, col: VETRO, d: 0.2 });
      } else {
        sagoma(FA, s, zP + 0.2, archetto(w - 1.0, 7.1), { col: BUIO, d: 0.1 });                   // portale
        sagoma(FA, s, zP + 0.2, [[-1.65, 0], [1.65, 0], [1.65, 4.7], [-1.65, 4.7]], { col: FERRO, d: 0.14 });   // portone
        sagoma(FA, s, zP + 5.0, archetto(3.5, 2.0), { col: VETRO, d: 0.14 });                     // lunetta a vetri
      }
    });
    // colonne/pilastri di pietra ai confini degli arconi
    for (const v of [-5.4 + 0.3, -0.0, 5.57, 11.14, 16.7, 22.1 - 0.3]) {
      lesene(FA, zP + 0.1, { da: sV(v), a: sV(v), n: 1, larga: 0.9, alta: G - 0.5, sp: 0.4, col: PIETRA });
    }
    // galleria piccola (sopra il primo ordine): tre gruppi, uno per ala e uno al centro
    const galleria = (v0, v1, n, z, alta, larga) => finestre(FA, z, { da: sV(v1), a: sV(v0), n, larga, alta, arco: true, telaio: PIETRA, margine: 0.12 });
    fascia(FA, zG + 0.4, { h: 2.8, sp: 0.14, col: FASCIA });
    galleria(-5.0, -0.5, 3, zGal, 1.7, 0.8);
    galleria(0.9, 15.8, 10, zGal, 1.7, 0.8);
    galleria(17.2, 21.7, 3, zGal, 1.7, 0.8);
    fascia(FA, zG + 3.3, { h: 0.6, sp: 0.42, col: PIETRA });
    // ali: triangolo di muro che segue il tetto a una falda (sale di 2,2 m verso la navata) e rombi
    sagoma(FA, 22.1, zA, [[0, 0], [5.4, 0], [0, 2.2]], { col: MATTONE, d: 0.1 });                 // ala sud
    sagoma(FA, 0, zA, [[0, 0], [5.4, 0], [5.4, 2.2]], { col: MATTONE, d: 0.1 });                  // ala nord
    // rombi (campo di losanghe di pietra su mattone): reticolo in (v, quota); evita il rosone
    const zRos = zP + 20.0, vRos = 8.35, rRos = 2.9;
    function rombi(v0, v1, z0, z1, w, h, evita) {
      for (let j = 0; ; j++) {
        const zc = z0 + h / 2 + j * h / 2;
        if (zc + h / 2 > z1) break;
        for (let i = 0; ; i++) {
          const vc = v0 + w / 2 + (j % 2 ? w / 2 : 0) + i * w;
          if (vc + w / 2 > v1) break;
          if (evita && Math.hypot(vc - vRos, zc - zRos) < rRos + 0.5) continue;
          const hw = w / 2 * 0.96, hh = h / 2 * 0.96, s = sV(vc);
          sagoma(FA, s, zc - hh, [[0, 0], [hw, hh], [0, 2 * hh], [-hw, hh]], { col: PIETRA, d: 0.09 });
          sagoma(FA, s, zc - hh * 0.66, [[0, 0], [hw * 0.66, hh * 0.66], [0, 2 * hh * 0.66], [-hw * 0.66, hh * 0.66]], { col: MATTONE, d: 0.11 });
        }
      }
    }
    const zTop = zN - 4.5 - zP;                                         // base della galleria alta (quota relativa)
    rombi(0.3, 16.4, G + 4.2, zTop - 0.5, 3.3, 3.4, true);
    rombi(-5.0, -0.4, G + 4.2, hA - 1.0, 2.4, 2.8, false);
    rombi(16.9, 21.8, G + 4.2, hA - 1.0, 2.4, 2.8, false);
    // rosone: anello di pietra, vetro scuro, raggi, mozzo
    disco(FA, sV(vRos), zRos, { r: rRos, col: PIETRA, d: 0.08 });
    disco(FA, sV(vRos), zRos, { r: rRos - 0.45, col: PIETRA_S, d: 0.12 });
    disco(FA, sV(vRos), zRos, { r: rRos - 0.7, col: VETRO, d: 0.16 });
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6, c = Math.cos(a), s2 = Math.sin(a), w = 0.07, r0 = 0.45, r1 = rRos - 0.75;
      sagoma(FA, sV(vRos), zRos, [[r0 * c - w * s2, r0 * s2 + w * c], [r1 * c - w * s2, r1 * s2 + w * c], [r1 * c + w * s2, r1 * s2 - w * c], [r0 * c + w * s2, r0 * s2 - w * c]], { col: PIETRA, d: 0.2 });
    }
    disco(FA, sV(vRos), zRos, { r: 0.5, col: PIETRA, d: 0.24 });
    // galleria alta: sotto il cornicione della navata, tra due pilastri
    fascia(FA, zN - 4.5, { h: 0.5, sp: 0.4, col: PIETRA, da: sV(16.7), a: sV(0) });
    fascia(FA, zN - 4.0, { h: 2.7, sp: 0.14, col: FASCIA, da: sV(16.7), a: sV(0) });
    finestre(FA, zN - 3.7, { da: sV(16.0), a: sV(0.7), n: 14, larga: 0.8, alta: 2.3, arco: true, telaio: PIETRA, margine: 0.12 });
    // pilastri della facciata che salgono sopra la galleria alta, e angoli delle ali
    for (const v of [0.0, 16.7]) {
      const [x, y] = Pt(0.45, v);
      blocco(x, y, zP + G + 3.3, { lu: 0.9, h: zN - zP - G - 3.3 + 1.5, lv: 1.7, ang: ANG, col: FASCIA });
    }
    for (const v of [-5.2, 21.9]) {
      const [x, y] = Pt(0.3, v);
      blocco(x, y, zP, { lu: 0.7, h: hA - 0.2, lv: 0.7, ang: ANG, col: PIETRA });
    }

    // =====================================================================================================
    // CAMPANILE (neogotico, mattoni, tondi di ceramica, cella campanaria con tre archi)
    // =====================================================================================================
    {
      const tu0 = 51.8, tu1 = 57.3, tv0 = 28.7, tv1 = 34.2;
      const rc = rett(tu0, tu1, tv0, tv1);
      poligono(rc, zB, zT - zB, MATTONE, MAT);
      cornice(rc, zT - 1.3, 1.3, 0.38, MATTONE_S);                     // cornice a mensole in cima
      falde(Z.camp.e, TETTO);                                           // tetto bassissimo dalla carta
      const facce = [
        lato(Pt(tu0, tv0), Pt(tu1, tv0)),   // sud
        lato(Pt(tu1, tv0), Pt(tu1, tv1)),   // est
        lato(Pt(tu1, tv1), Pt(tu0, tv1)),   // nord
        lato(Pt(tu0, tv1), Pt(tu0, tv0)),   // ovest
      ];
      const tondi = (l, zq) => {                                         // fila di 5 tondi di ceramica, uno bianco e uno azzurro
        for (let k = 0; k < 5; k++) disco(l, 0.55 + k * (l.len - 1.1) / 4, zq, { r: 0.27, col: k % 2 ? CERAMICA : PIETRA, d: 0.08 });
      };
      for (const l of facce) {
        const z = (rel) => zT - rel;
        fascia(l, zP - 0.4, { h: 1.9, sp: 0.2, col: PIETRA });           // zoccolo
        tondi(l, z(2.1));
        // cella campanaria: tre archi
        finestre(l, z(6.0), { n: 3, larga: 0.95, alta: 3.6, arco: true, telaio: PIETRA, margine: 0.14 });
        fascia(l, z(7.4), { h: 0.35, sp: 0.25, col: FASCIA });
        tondi(l, z(6.9));
        // arcatelle cieche (quattro per lato)
        finestre(l, z(10.6), { n: 4, larga: 0.9, alta: 2.0, arco: true, col: MATTONE_S, margine: 0 });
        fascia(l, z(12.3), { h: 0.35, sp: 0.25, col: FASCIA });
        tondi(l, z(11.8));
        // finestra a due luci
        finestre(l, z(17.7), { n: 2, larga: 0.55, alta: 2.3, arco: true, telaio: PIETRA, margine: 0.12 });
        fascia(l, z(20.2), { h: 0.35, sp: 0.25, col: FASCIA });
        tondi(l, z(19.7));
        // parte bassa: feritoie e fasce
        finestre(l, z(29.0), { n: 1, larga: 0.5, alta: 2.0, arco: true, telaio: PIETRA, margine: 0.1 });
        fascia(l, z(31.0), { h: 0.35, sp: 0.25, col: FASCIA });
        fascia(l, z(37.5), { h: 0.35, sp: 0.25, col: FASCIA });
      }
      // croce di ferro sul tetto
      const [cx, cy] = Pt((tu0 + tu1) / 2, (tv0 + tv1) / 2);
      blocco(cx, cy, zT + 1.2, { lu: 0.14, h: 1.7, lv: 0.14, ang: ANG, col: CROCE });
      blocco(cx, cy, zT + 2.3, { lu: 0.14, h: 0.14, lv: 0.8, ang: ANG, col: CROCE });
    }
    void HT; void H; void zGal;
  },
};
