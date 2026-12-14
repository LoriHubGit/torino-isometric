// Palazzo Reale di Torino. Rifatto a mano il 22/11/2026.
// Prima: i pezzi della carta ricolorati, con finestre da palazzo qualunque. Ora: facciata su Piazzetta Reale con il corpo
// centrale e i due padiglioni d'angolo più alti (uno a ovest e uno a est), quattro file di finestre con il loro ritmo,
// zoccolo e piano terra a bugnato, lesene e cornici di pietra chiara, portale, tetti a coppi; cortile d'onore; i lati est e
// nord (verso i Giardini Reali); la cancellata di Piazzetta Reale con le statue dei Dioscuri.
//
// SISTEMA DI RIFERIMENTO: origine O = angolo sud-ovest del corpo centrale; u = metri lungo la facciata (verso est-sud-est),
// w = metri verso l'interno del palazzo (nord-nord-est). P(u, w) dà il punto della mappa.
//
// MISURE
// Verificato (carta tecnica, web/data/area.json, letta il 22/11/2026): pianta (tutto è un rettangolo allineato a u e w:
//   facciata sud a w = -20, da u -24 a u 86; corpo centrale u 0-62; cortile d'onore u 7-55 e w 8-52); gronda del corpo
//   30,3 m sopra il suolo; i due padiglioni 37,1 m (ovest, il pezzo che la carta chiama "MUSEO DIOCESANO") e 38,5 m (est);
//   falde dei tetti (alte fino a 4 m); il tratto stretto di 4 m a u 29-33 è un pezzo della carta nel mezzo della facciata.
//   Piazzetta Reale: la manica del Chiablese (lato ovest, u -34..-15) e l'Armeria Reale (lato est, u 73..88) la chiudono.
// Dedotto (foto Gabinio "Palazzo Reale, veduta dall'alto di Palazzo Madama con la cancellata e le statue dei Dioscuri",
//   dati/giudice/riferimenti/M04_1.jpg, guardata il 22/11/2026): facciata piatta con tre ordini di finestre e piano terra
//   più basso; i padiglioni più alti con un ordine in più; il portale rettangolare a sinistra del centro (messo sul pezzo
//   stretto di u 29-33); la cancellata con pilastri bianchi e due gruppi di statue ai lati del passaggio.
// Stima (nessuna misura sulle foto): altezze dei piani e delle finestre, ritmo delle campate (5,2 m), colori (intonaco
//   ocra chiaro, pietra chiara), posizione della cancellata (w = -66) e del passaggio, forma delle statue, tutti i lati
//   est, nord e ovest, il cortile (nessuna foto: stessi ordini della facciata), i comignoli.
// Misure e fonti: ricerca/misure/palazzo_reale.md
import { suolo, gronda } from './mon-comuni.js';

const INTONACO = '#d8cbaf', INTONACO_OMBRA = '#cbbd9f', PIETRA = '#e9e2d0', PIETRA_BASSA = '#c4bba7', ZOCCOLO = '#8f897b',
  COPPI = '#8d5844', CAPITELLO = '#efe9da', BUIO = '#2f2b2c', FERRO = '#2c292b', MARMO = '#e6e1d3', MARMO_OMBRA = '#cfc8b6',
  MATTONE = '#a05d47', PORTA = '#4a3b31';

const O = [648.5, 1691.5], U = [0.8997, -0.4365], W = [0.4365, 0.8997];
const P = (u, w) => [O[0] + U[0] * u + W[0] * w, O[1] + U[1] * u + W[1] * w];
const ANG = Math.atan2(U[1], U[0]);

export default {
  nome: 'Palazzo Reale',
  costruisci(t) {
    const { cerca, centro, vicini, colora, metti, scatola, nascosti, edifici, lato, poligono, sagoma, archetto, rettangolo,
      finestra, lesene, fascia, falde, blocco, anello, LISCIO } = t;
    const reale = cerca('PALAZZO REALE');
    if (!reale.length) return false;
    const [e353, i353] = reale[0];

    // ---------- trovare i pezzi per posizione (u, w), non per numero
    const dentro = (ring, x, y) => {
      let s = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) s = !s;
      }
      return s;
    };
    const pezzoA = (u, w) => {
      const [x, y] = P(u, w);
      for (let i = 0; i < edifici.length; i++) if (dentro(anello(edifici[i]), x, y)) return i;
      return -1;
    };
    const sonde = { centro1: [15, -10], centro2: [47, -10], padE: [74, -10], padO: [-12, -12], neE: [75, 50], nord1: [12, 59.7], nord2: [50, 59.2] };
    const ix = {};
    for (const [k, [u, w]] of Object.entries(sonde)) { ix[k] = pezzoA(u, w); if (ix[k] < 0) return false; }
    const eCentro1 = edifici[ix.centro1], eCentro2 = edifici[ix.centro2], ePadE = edifici[ix.padE], ePadO = edifici[ix.padO],
      eNE = edifici[ix.neE], eNord1 = edifici[ix.nord1], eNord2 = edifici[ix.nord2];
    if (pezzoA(30, 3) !== i353) return false;
    // la carta non è più quella di oggi: i padiglioni devono essere i più alti
    if (gronda(t, ePadE) - gronda(t, eCentro1) < 4 || gronda(t, ePadO) - gronda(t, eCentro1) < 4) return false;
    const mio = [i353, ix.centro1, ix.centro2, ix.padE, ix.padO, ix.neE, ix.nord1, ix.nord2];
    for (const i of mio) nascosti.add(i);

    // gli altri pezzi del complesso restano ricolorati come prima (ali verso il Duomo e il Chiablese, raccordo con la Sindone)
    const c = centro(e353);
    const altri = vicini(c.cx, c.cy, 75, (e, i) => e.m && !/SINDONE|CATTEDRALE|ARMERIA|CHIABLESE/i.test(e.n || '') &&
      e.d !== 'chiesa' && e.d !== 'campanile' && !mio.includes(i));
    colora(altri, '#ddd5c4', COPPI);

    const z0 = suolo(t, eCentro2);                                          // il suolo più basso del palazzo
    const Hc = gronda(t, eCentro1) - z0, HE = gronda(t, ePadE) - z0, HO = gronda(t, ePadO) - z0;

    // ---------- i volumi: un solido per pezzo, alto quanto la sua gronda; tetti dalle falde della carta
    const lista = (a) => { const v = []; for (let i = 0; i < a.length; i += 2) v.push([a[i], a[i + 1]]); return v; };
    const solido = (e, col = INTONACO) => {
      const zb = suolo(t, e) - 1.5;
      poligono(anello(e), zb, gronda(t, e) - zb, col, LISCIO, e.r.slice(1).map(lista));
      falde(e, COPPI);
    };
    for (const e of [e353, eCentro1, eCentro2, ePadE, ePadO, eNE]) solido(e);
    // strisce a nord (la carta le disegna con piccole rientranze): un rettangolo pulito alto come il corpo
    {
      const zb = z0 - 1.5, h = gronda(t, eNord1) - zb;
      poligono([P(0, 58.3), P(61.9, 58.1), P(61.9, 61.3), P(0, 61.3)], zb, h, INTONACO);
      falde(eNord1, COPPI); falde(eNord2, COPPI);
    }

    // ---------- il disegno di un prospetto: file di finestre, bugnato, cornici, lesene
    const FILE = {
      centrale: { bande: [8.6, 20.7, 27.9], righe: [
        { z: 2.1, larga: 1.5, alta: 3.6 }, { z: 10.3, larga: 2.0, alta: 6.6, nobile: true }, { z: 22.0, larga: 1.4, alta: 3.8 }] },
      padiglione: { bande: [8.6, 19.7, 28.6], righe: [
        { z: 2.1, larga: 1.5, alta: 3.6 }, { z: 10.0, larga: 2.0, alta: 6.8, nobile: true },
        { z: 21.0, larga: 1.8, alta: 5.6, arco: true }, { z: 30.2, larga: 1.3, alta: 3.4 }] },
      fianco: { bande: [8.6, 20.7, 27.9], righe: [
        { z: 2.1, larga: 1.4, alta: 3.4 }, { z: 10.4, larga: 1.8, alta: 6.2 }, { z: 22.0, larga: 1.3, alta: 3.6 }] },
    };
    function prospetto(l, { tipo, H, da = 0, a = l.len, passo = 5.2, centri = null, lesena = true, sogliaAlta = 0 }) {
      const f = FILE[tipo];
      const nb = Math.max(1, Math.floor((a - da) / passo));
      const cs = centri || Array.from({ length: nb }, (_, i) => da + ((i + 0.5) * (a - da)) / nb);
      fascia(l, z0 - 0.6, { h: 1.5, sp: 0.5, col: ZOCCOLO, da, a });
      fascia(l, z0 + 0.8, { h: f.bande[0] - 0.2, sp: 0.2, col: PIETRA_BASSA, da, a, fin: { conci: 1.0 } });
      for (const [k, zb] of f.bande.entries()) {
        fascia(l, z0 + zb, { h: k === 0 ? 0.7 : 0.6, sp: k === 0 ? 0.55 : 0.45, col: PIETRA, da, a });
      }
      fascia(l, z0 + H - 1.5, { h: 1.5, sp: 1.0, col: PIETRA, da, a });
      fascia(l, z0 + H - 2.2, { h: 0.4, sp: 0.55, col: PIETRA, da, a });
      for (const s of cs) {
        for (const r of f.righe) {
          if (r.z < sogliaAlta) continue;
          finestra(l, s, z0 + r.z, { larga: r.larga, alta: r.alta, arco: !!r.arco, telaio: PIETRA, margine: 0.25,
            davanzale: r.nobile ? PIETRA : null, cimasa: r.nobile ? PIETRA : null });
        }
      }
      if (lesena) {
        // lesene tra le campate dell'ordine nobile e agli estremi
        const mezzi = [da + 0.5];
        for (let i = 0; i + 1 < cs.length; i++) mezzi.push((cs[i] + cs[i + 1]) / 2);
        mezzi.push(a - 0.5);
        const z1 = z0 + f.bande[0] + 0.7, alta = f.bande[f.bande.length - 1] - f.bande[0] - 0.6;
        for (const s of mezzi) lesene(l, z1, { da: s, a: s, n: 1, larga: 0.85, alta, sp: 0.28, col: PIETRA, capitello: CAPITELLO });
      }
    }

    // ================= FACCIATA su Piazzetta Reale (sud) =================
    const lCentro = lato(P(0, -19.9), P(61.8, -20.1));
    const lPadO = lato(P(-24, -19.3), P(0, -19.7));
    const lPadE = lato(P(61.8, -20.6), P(85.8, -20.6));
    // corpo centrale: 5 campate per parte attorno al portale (a u = 31,45, sopra il pezzo stretto della carta)
    const centriC = [];
    for (let k = -5; k <= 5; k++) if (k !== 0) centriC.push(31.45 + 5.2 * k);
    prospetto(lCentro, { tipo: 'centrale', H: Hc, centri: centriC });
    // portale: cornice di pietra, porta scura, balcone sopra, finestra nobile con frontone
    {
      const s = 31.45;
      sagoma(lCentro, s, z0 + 0.3, rettangolo(5.6, 8.4), { col: PIETRA, sp: 0.6, d: 0.1 });
      sagoma(lCentro, s, z0 + 0.3, rettangolo(3.4, 5.8), { col: PORTA, sp: 0.62, d: 0.1 });
      sagoma(lCentro, s, z0 + 6.2, archetto(3.4, 2.1), { col: BUIO, sp: 0.64, d: 0.1 });
      for (const sx of [-2.6, 2.6]) lesene(lCentro, z0 + 0.3, { da: s + sx, a: s + sx, n: 1, larga: 0.7, alta: 8.4, sp: 0.8, col: PIETRA, capitello: CAPITELLO });
      const [bx, by] = lCentro.p(s, 0.9);
      metti(scatola(6.6, 0.45, 1.8), PIETRA, bx, by, z0 + 8.9, lCentro.ang, LISCIO);                 // balcone
      sagoma(lCentro, s, z0 + 9.4, rettangolo(6.2, 1.0), { col: FERRO, d: 1.78 });                   // ringhiera
      finestra(lCentro, s, z0 + 10.3, { larga: 2.4, alta: 6.6, telaio: PIETRA, margine: 0.3, cimasa: PIETRA, davanzale: PIETRA });
      sagoma(lCentro, s, z0 + 17.5, [[-2.2, 0], [2.2, 0], [0, 1.4]], { col: PIETRA, sp: 0.5, d: 0.1 });  // frontone
    }
    // padiglioni: quattro campate larghe 6 m, lesene d'angolo
    prospetto(lPadO, { tipo: 'padiglione', H: HO, centri: [3, 9, 15, 21] });
    prospetto(lPadE, { tipo: 'padiglione', H: HE, centri: [3, 9, 15, 21] });
    // stemma sopra il portale non c'è nelle foto: niente. Ai piedi della facciata, una balaustra bassa di pietra (stima).

    // ================= LATI (stima) =================
    // est: padiglione, ala est, padiglione nord-est
    prospetto(lato(P(86.0, -20.6), P(86.0, -1.4)), { tipo: 'fianco', H: HE, passo: 5, lesena: false });
    prospetto(lato(P(83.6, -1.3), P(84.7, 40.8)), { tipo: 'fianco', H: Hc, passo: 5.2 });
    prospetto(lato(P(87.6, 40.7), P(88.1, 61.0)), { tipo: 'fianco', H: Hc, passo: 5.2 });
    // nord (Giardini Reali): da est a ovest, fuori a nord
    prospetto(lato(P(61.9, 61.3), P(0, 61.3)), { tipo: 'fianco', H: Hc, passo: 5.2 });
    // lato ovest del padiglione nord-est, sopra al tetto del corpo accanto: solo l'ordine alto
    prospetto(lato(P(61.9, 58.1), P(61.9, 40.7)), { tipo: 'fianco', H: Hc, passo: 5.4, lesena: false, sogliaAlta: 21 });
    // ovest del padiglione ovest e del palazzo (sopra ai pezzi bassi vicini)
    prospetto(lato(P(-23.6, -4.5), P(-24, -19.3)), { tipo: 'fianco', H: HO, passo: 5, lesena: false });
    prospetto(lato(P(0, 38), P(0, 6.4)), { tipo: 'fianco', H: Hc, passo: 5.4, sogliaAlta: 21 });

    // ================= CORTILE D'ONORE (stima: nessuna foto) =================
    {
      const q = lista(e353.r[1]).map(([x, y]) => [x, y]);                   // rettangolo del cortile, in senso orario: il dentro sta a destra
      for (let i = 0; i < q.length; i++) {
        const l = lato(q[i], q[(i + 1) % q.length]);
        prospetto(l, { tipo: 'fianco', H: Hc, da: 0.5, a: l.len - 0.5, passo: 5.4 });
      }
    }

    // ================= TETTI: comignoli (stima) =================
    for (const [u, w] of [[8, 4], [20, 3], [45, 3], [58, 4], [4, 22], [4, 40], [58, 26], [74, 30], [76, 12], [20, 56], [48, 56], [80, 50]]) {
      const [x, y] = P(u, w);
      metti(scatola(0.9, 2.6, 0.9), MATTONE, x, y, z0 + Hc + 1.5, ANG, LISCIO);
      metti(scatola(1.15, 0.25, 1.15), PIETRA, x, y, z0 + Hc + 4.0, ANG, LISCIO);
    }
    for (const [u, w, H] of [[-12, -12, HO], [74, -9, HE]]) {              // e due sui padiglioni
      const [x, y] = P(u + 4, w - 2);
      metti(scatola(1.0, 2.8, 1.0), MATTONE, x, y, z0 + H + 2.0, ANG, LISCIO);
    }

    // ================= CANCELLATA di Piazzetta Reale e DIOSCURI (stima della posizione) =================
    {
      const Wf = -66, uA = -14.5, uB = 72.6, passaDa = 14, passaA = 32;
      const zf = z0 - 0.3;
      const lf = lato(P(uA, Wf), P(uB, Wf));                                // fuori = verso sud, la piazza
      const sS = (u) => u - uA;
      const tratti = [[uA, passaDa], [passaA, uB]];
      for (const [a, b] of tratti) {
        const da = sS(a), aa = sS(b);
        fascia(lf, zf, { h: 0.7, sp: 0.55, col: PIETRA_BASSA, da, a: aa });          // basamento
        fascia(lf, zf + 0.7, { h: 0.1, sp: 0.1, col: FERRO, da, a: aa });
        fascia(lf, zf + 2.25, { h: 0.12, sp: 0.1, col: FERRO, da, a: aa });          // traverse
        const n = Math.round((b - a) / 0.9);
        for (let i = 0; i <= n; i++) {                                                 // sbarre: fogli sottili
          const s = da + (i * (aa - da)) / n;
          sagoma(lf, s, zf + 0.7, rettangolo(0.1, 1.7), { col: FERRO, d: 0.04 });
          sagoma(lf, s, zf + 2.4, [[-0.1, 0], [0.1, 0], [0, 0.35]], { col: FERRO, d: 0.04 });
        }
      }
      // pilastri bianchi con cappello
      const pil = [-14.5, -8.9, -3.2, 2.5, 8.2, 14, 32, 37.8, 43.6, 49.4, 55.2, 61, 66.8, 72.6];
      for (const u of pil) {
        const [x, y] = P(u, Wf - 0.3);
        const grosso = u === 14 || u === 32;
        const lp = grosso ? 2.4 : 1.2;
        metti(scatola(lp, grosso ? 2.4 : 2.9, lp), MARMO, x, y, zf, ANG, LISCIO);
        metti(scatola(lp + 0.35, 0.3, lp + 0.35), MARMO_OMBRA, x, y, zf + (grosso ? 2.4 : 2.9), ANG, LISCIO);
        if (!grosso) metti(scatola(0.5, 0.5, 0.5), MARMO, x, y, zf + 3.2, ANG, LISCIO);
      }
      // i Dioscuri: un giovane in piedi accanto a un cavallo, su un piedistallo ai lati del passaggio
      for (const [u, verso] of [[14, -1], [32, 1]]) {
        const base = zf + 2.7;
        const m = (du, dw, lu, h, lv, dz, col = MARMO) => {
          const [x, y] = P(u, Wf - 0.3);                                      // centro del piedistallo
          const [px, py] = [x + U[0] * du + W[0] * dw, y + U[1] * du + W[1] * dw];
          metti(scatola(lu, h, lv), col, px, py, base + dz, ANG, LISCIO);
        };
        const gx = -verso;                                                      // il cavallo guarda verso il passaggio
        for (const [a, b] of [[-0.8, 0.28], [-0.8, -0.28], [0.8, 0.28], [0.8, -0.28]]) m(a, b - 0.6, 0.26, 1.5, 0.26, 0);
        m(0, -0.6, 2.4, 1.0, 0.8, 1.5);                                         // corpo
        m(gx * 1.15, -0.6, 0.65, 1.4, 0.55, 2.0);                               // collo
        m(gx * 1.6, -0.6, 0.8, 0.55, 0.4, 3.0);                                 // testa
        m(-gx * 1.25, -0.6, 0.5, 0.5, 0.18, 2.1);                               // coda
        m(0, 0.55, 0.45, 1.1, 0.35, 0);                                         // il giovane: gambe
        m(0, 0.55, 0.55, 1.0, 0.35, 1.1);                                       // busto
        m(0, 0.55, 0.3, 0.32, 0.3, 2.1);                                        // testa
        m(0, 0.0, 0.18, 1.2, 0.18, 1.5);                                        // braccio alzato verso le briglie
      }
    }
    void blocco; void MATTONE; void INTONACO_OMBRA;
  },
};
