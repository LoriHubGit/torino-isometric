// Basilica del Corpus Domini, Ascanio Vittozzi dal 1607, facciata con Carlo di Castellamonte; interno di Benedetto Alfieri, 1753.
// Sta su Piazza Corpus Domini, a circa 95 m dal Palazzo Civico (mon-civico.js): nessun pezzo in comune.
// Dietro, a nord-est, c'è la chiesa dello Spirito Santo con la cupola e il campanile (pezzi della carta: restano com'erano).
//
// COSA SI COSTRUISCE: il pezzo della carta "BASILICA DELCORPUS DOMINI" (così, con l'errore), nascosto e rifatto:
// navata, presbiterio un po' più largo verso est, tetti a capanna, facciata a due ordini con il coronamento.
//
// MISURE
// Verificate: pianta, gronda 18,1 m, sporgenze delle colonne sulla facciata (0,35-0,4 m) (carta tecnica del Comune, 13/11/2026);
//   facciata barocca con sei lesene e quattro colonne, statue di Bernardo Falconi (it.wikipedia "Basilica del Corpus Domini
//   (Torino)", 13/11/2026). La voce non parla di cupola, lanterna o campanile; dalla foto aerea 2023: tetto a capanna, niente cupola.
// Dedotte: facciata larga 17 m (carta); colonne della facciata nei punti dove la carta sporge.
// Stima (dalle foto di Commons "Torino,_chiesa_del_Corpus_Domini_01" e "Torino_Basilica_del_Corpus_Domini_Esterno_Facciata_1"):
//   quote dei due ordini (12 e 21 m), coronamento fino a 26 m, nicchie, portale, finestra alta, pinnacoli, statue;
//   fianchi di mattoni a vista (si vedono dietro la facciata nella foto) con i finestroni, pendenza dei tetti, retro.
import { suolo, gronda } from './mon-comuni.js';

const PIETRA = '#d7d4cb', PIETRA_CH = '#e6e3db', PIETRA_SC = '#bdb8ac', OMBRA = '#8e8a82', MARMO = '#e9e6de',
  MATTONE = '#a06b56', MATTONE_SC = '#86594a', COPPI = '#a5624a', PIOMBO = '#7f8487', LEGNO = '#5a3e2c', BUIO = '#3a3638';

export default {
  nome: 'Corpus Domini',
  costruisci(t) {
    const { pezzoVicino, anello, nascosti, lato, poligono, cornice, fascia, sagoma, archetto, rettangolo, disco, finestra,
      lesene, colonna, blocco, estrudi, capanna, metti, tornio, triangoli, LISCIO } = t;

    const p = pezzoVicino(400.65, 1675.57);
    if (!p || p.d > 1 || !(p.e.n || '').includes('CORPUS DOMINI')) return false;
    nascosti.add(p.i);

    const z0 = suolo(t, p.e), zG = gronda(t, p.e), H = zG - z0;
    // asse della chiesa (dalla facciata verso l'abside, azimut 29); v verso ovest-nord-ovest. Origine: angolo est della facciata.
    const O = [404.6, 1663.4], U = [0.484, 0.875], V = [-U[1], U[0]];
    const P = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
    const aU = Math.atan2(U[1], U[0]);

    // ---------- il corpo: mattoni a vista (foto), zoccolo di pietra, cornicione
    const giro = anello(p.e);
    poligono(giro, z0 - 1.5, H + 1.5, MATTONE, { conci: 0.55 });
    cornice(giro, z0 - 1.5, 2.1, 0.08, PIETRA_SC);
    cornice(giro, zG - 0.9, 0.4, 0.2, MATTONE_SC);
    cornice(giro, zG - 0.5, 0.5, 0.45, PIETRA_SC);
    // fianchi: finestroni alti con la cornice di pietra (stima). Ovest sul vicolo; est sopra il basso fabbricato (11,7 m)
    for (const [a, b] of [[[390.4, 1672.2], [397.5, 1684.9]], [[404.6, 1663.4], [410.9, 1674.9]], [[413.2, 1673.6], [420.1, 1684.7]]]) {
      const l = lato(a, b);
      const dentro = (l.nx * (402 - a[0]) + l.ny * (1678 - a[1])) > 0;  // il lato giusto: il fuori guarda via dalla chiesa
      const w = dentro ? lato(b, a) : l;
      for (const s of [w.len * 0.3, w.len * 0.72]) {
        finestra(w, s, z0 + 12.3, { larga: 2.0, alta: 3.8, arco: true, telaio: PIETRA_SC, margine: 0.3, davanzale: PIETRA_SC });
      }
    }

    // ---------- tetti: navata a capanna dietro la facciata, presbiterio a capanna più basso, tetto piano sul pezzo a est
    const ze = zG + 0.05, hN = 5.0, X0 = 400, Y0 = 1680;
    function falda(punti, col) {   // punti [x, y, z] assoluti, convessa: girata in senso antiorario visto da sopra
      let area = 0;
      punti.forEach((q, k) => { const r = punti[(k + 1) % punti.length]; area += q[0] * r[1] - r[0] * q[1]; });
      if (area < 0) punti = punti.slice().reverse();
      const v = [];
      for (let k = 1; k + 1 < punti.length; k++) for (const q of [punti[0], punti[k], punti[k + 1]]) v.push(q[0] - X0, q[2], Y0 - q[1]);
      metti(triangoli(v), col, X0, Y0, 0, 0, null);
    }
    const uS = (v) => (-1.06 / 17) * v + 0.15;                             // bordo sud del tetto: subito dietro la lastra della facciata
    const q = (u, v, z) => [...P(u, v), z];
    const VO = 17.1, VE = -0.3, VC = 8.4, UN = 15.5;
    falda([q(uS(VO), VO, ze), q(UN, VO, ze), q(UN, VC, ze + hN), q(uS(VC), VC, ze + hN)], COPPI);
    falda([q(uS(VE), VE, ze), q(uS(VC), VC, ze + hN), q(UN, VC, ze + hN), q(UN, VE, ze)], COPPI);
    { const [x, y] = P(UN + 0.15, VC); estrudi([[-8.7, 0], [8.7, 0], [0, hN - 0.12]], 0.3, x, y, ze, { col: MATTONE, ang: aU, fin: { conci: 0.55 } }); }
    { const [x, y] = P(20.83, 4.72); capanna(x, y, ze, { lu: 10.65, lv: 16.45, h: 4.4, col: COPPI, colTimpano: MATTONE, ang: aU }); }
    poligono([P(13.1, -3.3), P(15.5, -3.3), P(15.5, 0.2), P(13.1, 0.2)], zG, 0.1, PIOMBO);

    // ---------- la facciata (su Piazza Corpus Domini, verso sud-sud-ovest). s = 0 all'angolo ovest; sc = metà
    const F = lato([389.2, 1670.7], [404.6, 1663.4]);
    const sc = F.len / 2;
    const h1 = 12.2, h2 = 21.0, hc = 24.6;                                  // fine del primo ordine, del secondo, del coronamento
    // la lastra di pietra della facciata, con la sagoma del coronamento (davanti al muro di mattoni)
    const curva = [];
    for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI; curva.push([4.6 * Math.cos(a), h2 + 1 + (hc - h2) * Math.sin(a)]); }
    const hw = F.len / 2;
    sagoma(F, sc, z0 - 1, [[-hw, 0], [hw, 0], [hw, h2 + 1], [4.6, h2 + 1], ...curva.slice(1, -1), [-4.6, h2 + 1], [-hw, h2 + 1]],
      { col: PIETRA, sp: 0.55, d: -0.1 });
    const D = 0.45;                                                        // la faccia della lastra: copre le sporgenze della carta
    // basamento
    fascia(F, z0 - 1, { h: 2.6, sp: D + 0.45, col: PIETRA_SC, fin: { conci: 0.6 } });
    fascia(F, z0 + 1.5, { h: 0.25, sp: D + 0.55, col: PIETRA_CH });
    // gradini davanti al portale
    for (let k = 0; k < 3; k++) { const [x, y] = F.p(sc, D + 0.6 + 0.45 * k); blocco(x, y, z0 - 1, { lu: 4.4 + 0.6 * k, h: 1.45 - 0.3 * k, lv: 0.9, ang: F.ang, col: PIETRA_SC }); }

    // statua su piedistallo dentro una nicchia (figura semplificata, abbastanza per leggerla come statua)
    function statua(s, z, alta) {
      const [x, y] = F.p(s, D + 0.4);
      blocco(x, y, z, { lu: 0.9, h: 0.35, lv: 0.6, ang: F.ang, col: PIETRA_CH });
      const k = alta / 2.6;
      metti(tornio([[0.4 * k, 0], [0.33 * k, 0.5 * k], [0.27 * k, 1.2 * k], [0.34 * k, 1.85 * k], [0.15 * k, 2.05 * k], [0.001, 2.05 * k]], 6), MARMO, x, y, z + 0.35, 0, LISCIO);
      metti(tornio([[0.1 * k, 0], [0.19 * k, 0.12 * k], [0.17 * k, 0.34 * k], [0.001, 0.44 * k]], 6), MARMO, x, y, z + 0.35 + 2.05 * k, 0, LISCIO);
      const [xb, yb] = F.p(s + 0.35 * k, D + 0.45);
      blocco(xb, yb, z + 0.35 + 1.1 * k, { lu: 0.18, h: 0.75 * k, lv: 0.2, ang: F.ang, col: MARMO }); // il braccio
    }
    function nicchia(s, z, larga, alta) {
      sagoma(F, s, z - 0.3, archetto(larga + 0.5, alta + 0.5), { col: PIETRA_CH, d: D + 0.04, sp: 0.12 });
      sagoma(F, s, z, archetto(larga, alta), { col: OMBRA, d: D + 0.17 });
    }

    // ---------- primo ordine: quattro colonne su piedistalli, lesene dietro, due nicchie con le statue, il portale
    const COL = [-7.0, -3.6, 3.6, 7.0];
    for (const c of COL) {
      const s = sc + c;
      lesene(F, z0 + 1.75, { da: s, a: s, n: 1, larga: 1.25, alta: 8.4, sp: D + 0.18, col: PIETRA_CH, capitello: PIETRA_CH });
      const [x, y] = F.p(s, D + 0.62);
      blocco(x, y, z0 + 1.4, { lu: 1.25, h: 1.5, lv: 1.25, ang: F.ang, col: PIETRA_SC });
      colonna(x, y, z0 + 2.9, { r: 0.42, h: 7.3, col: PIETRA_CH });
    }
    // le lesene ai due capi
    for (const s of [0.45, F.len - 0.45]) lesene(F, z0 + 1.75, { da: s, a: s, n: 1, larga: 0.9, alta: 8.4, sp: D + 0.16, col: PIETRA_CH, capitello: PIETRA_CH });
    for (const k of [-1, 1]) {
      nicchia(sc + k * 5.3, z0 + 3.4, 1.35, 3.5);
      statua(sc + k * 5.3, z0 + 3.45, 2.7);
      sagoma(F, sc + k * 5.3, z0 + 7.9, rettangolo(1.6, 1.3), { col: PIETRA_CH, d: D, sp: 0.14 });          // riquadro sopra la nicchia
    }
    // portale: cornice, porta di legno, timpano spezzato con lo stemma, riquadro sopra
    sagoma(F, sc, z0 - 0.3, rettangolo(3.5, 6.4), { col: PIETRA_CH, d: D, sp: 0.16 });
    sagoma(F, sc, z0 - 0.3, rettangolo(2.5, 5.6), { col: LEGNO, d: D + 0.2 });
    sagoma(F, sc, z0 + 1.9, rettangolo(0.08, 3.3), { col: '#3e2a1f', d: D + 0.21 });
    for (const k of [-1, 1]) sagoma(F, sc, z0 + 6.2, [[k * 2.3, 0], [k * 0.75, 0], [k * 0.75, 1.0]], { col: PIETRA_CH, d: D + 0.1, sp: 0.35 });
    disco(F, sc, z0 + 6.9, { r: 0.55, col: PIETRA_CH, sp: 0.2, d: D + 0.12, tratti: 10 });
    sagoma(F, sc, z0 + 7.6, rettangolo(2.8, 1.8), { col: PIETRA_CH, d: D, sp: 0.12 });
    // trabeazione del primo ordine: architrave, fregio, cornicione che sporge sopra le colonne
    fascia(F, z0 + 10.15, { h: 0.5, sp: D + 0.7, col: PIETRA_CH });
    fascia(F, z0 + 10.65, { h: 0.85, sp: D + 0.5, col: PIETRA });
    fascia(F, z0 + 11.5, { h: 0.7, sp: D + 1.15, col: PIETRA_CH });

    // ---------- secondo ordine: lesene, finestrone ad arco con due colonnine, nicchie con le statue
    for (const c of COL) {
      lesene(F, z0 + 12.2, { da: sc + c, a: sc + c, n: 1, larga: 1.1, alta: 6.9, sp: D + 0.3, col: PIETRA_CH, capitello: PIETRA_CH });
      const [x, y] = F.p(sc + c, D + 0.42);
      blocco(x, y, z0 + 12.2, { lu: 1.3, h: 0.8, lv: 0.75, ang: F.ang, col: PIETRA_SC });
    }
    sagoma(F, sc, z0 + 13.0, archetto(3.2, 5.6), { col: PIETRA_CH, d: D, sp: 0.15 });
    sagoma(F, sc, z0 + 13.4, archetto(2.3, 4.8), { col: BUIO, d: D + 0.17 });            // il vetro, davanti alla lastra
    for (const k of [-1, 1]) { const [x, y] = F.p(sc + k * 1.45, D + 0.35); colonna(x, y, z0 + 13.0, { r: 0.18, h: 3.6, col: PIETRA_CH, lati: 6 }); }
    { const [x, y] = F.p(sc, D + 0.3); blocco(x, y, z0 + 13.0, { lu: 3.5, h: 0.3, lv: 0.6, ang: F.ang, col: PIETRA_CH }); } // balconcino
    for (const k of [-1, 1]) {
      nicchia(sc + k * 5.3, z0 + 13.6, 1.3, 3.4);
      statua(sc + k * 5.3, z0 + 13.65, 2.5);
    }
    // trabeazione del secondo ordine
    fascia(F, z0 + 19.1, { h: 0.45, sp: D + 0.55, col: PIETRA_CH, da: 0.5, a: F.len - 0.5 });
    fascia(F, z0 + 19.55, { h: 0.75, sp: D + 0.4, col: PIETRA, da: 0.5, a: F.len - 0.5 });
    fascia(F, z0 + 20.3, { h: 0.7, sp: D + 0.95, col: PIETRA_CH, da: 0.3, a: F.len - 0.3 });

    // ---------- coronamento: frontone curvo con la cornice, ovale al centro, croce, pinnacoli sopra le lesene
    const cornCurva = [];
    for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI; cornCurva.push([4.85 * Math.cos(a), (hc - h2) * Math.sin(a) + 0.25]); }
    const cornDentro = cornCurva.slice().reverse().map(([u, hh]) => [u * 0.9, hh * 0.86 - 0.05]);
    sagoma(F, sc, z0 + h2, [...cornCurva, ...cornDentro], { col: PIETRA_CH, d: D, sp: 0.75 });
    disco(F, sc, z0 + h2 + 1.6, { r: 1.05, col: PIETRA_CH, sp: 0.15, d: D, tratti: 12 });
    disco(F, sc, z0 + h2 + 1.6, { r: 0.75, col: OMBRA, d: D + 0.17, tratti: 12 });
    { const [x, y] = F.p(sc, D + 0.25);
      blocco(x, y, z0 + hc, { lu: 1.0, h: 0.7, lv: 0.6, ang: F.ang, col: PIETRA_CH });
      blocco(x, y, z0 + hc + 0.7, { lu: 0.16, h: 1.9, lv: 0.16, ang: F.ang, col: '#6e6a62' });
      blocco(x, y, z0 + hc + 1.85, { lu: 0.9, h: 0.15, lv: 0.16, ang: F.ang, col: '#6e6a62' }); }
    function pinnacolo(s, z) {
      const [x, y] = F.p(s, D + 0.45);
      blocco(x, y, z, { lu: 0.9, h: 0.6, lv: 0.9, ang: F.ang, col: PIETRA_CH });
      metti(tornio([[0.35, 0], [0.42, 0.3], [0.2, 0.6], [0.3, 0.9], [0.12, 1.4], [0.001, 1.75]], 8), PIETRA_CH, x, y, z + 0.6, 0, LISCIO);
    }
    for (const c of [-7.0, -5.4, 5.4, 7.0]) pinnacolo(sc + c, z0 + h2 + 1.0);
  },
};
