// Palazzo Chiablese: il palazzo dei Savoia tra Piazza San Giovanni (il Duomo) e Piazza Castello, attaccato al Palazzo Reale.
//
// COSA SI COSTRUISCE (dedotto, vedi ricerca/misure/chiablese.md): cinque pezzi della carta tecnica del Comune.
//  1) il corpo lungo verso Piazza San Giovanni, con il nome "PALAZZO CHIABLESE": mattoni a vista, quattro file di finestre
//     con le persiane chiare, abbaini sul tetto, il tratto del portale verso il Palazzo Reale (foto K.Weise);
//  2) la manica su Via XX Settembre (pezzo monumentale senza nome, più alta: 21,6 m);
//  3) l'ala in mezzo ai due cortili (pezzo basso, 12,6 m): "due cortili separati da un'ala centrale" (it.wikipedia);
//  4) la manica su Piazza Castello e Piazzetta Reale: intonaco color albicocca, zoccolo grigio, finestre con le persiane
//     chiuse, fregio di riquadri color mattone sotto il tetto (foto da Palazzo Madama, Guglielmo di Rivoli 2025);
//  5) il voltone verso il Palazzo Reale: un passaggio coperto da Piazzetta Reale a Piazza San Giovanni (foto da Palazzo Madama
//     e foto Gabinio 1929). La voce "Palazzo Reale" di monumenti-dati.js lo colora come suo per vicinanza (75 m): qui viene
//     nascosto e rifatto con il Chiablese, perché in foto ha lo stesso intonaco della manica (VOLTONE = false lo lascia al Reale).
//
// MISURE
// Verificate (carta tecnica del Comune, letta il 13/11/2026): piante e gronde (corpo 17,6 m, manica di Via XX Settembre
//   21,6 m, ala centrale 12,6 m, manica di Piazza Castello 18,9 m, voltone 18,6 m), tetti (falde calcolate dalla carta).
//   it.wikipedia "Palazzo Chiablese" (13/11/2026): fine XVI secolo, rifatto da Benedetto Alfieri; facciata sobria in mattone
//   verso il Duomo, portale; due cortili separati da un'ala centrale.
// Dedotte (scala dalla foto da Palazzo Madama, circa 18,5 px/m sulla gronda di 18,9 m): manica di Piazza Castello con
//   finestre del piano terra da 1,6 a 4,6 m, finestre alte del piano nobile da 7 a 11,9 m, finestrelle sotto il tetto da
//   15,9 a 18 m; circa 20 campate su 84 m (passo 4,2 m).
// Stima: posizione e larghezza del tratto del portale, finestre del corpo su Piazza San Giovanni (dalla foto K.Weise, in
//   scorcio), tutti i cortili e la manica di Via XX Settembre (nessuna foto: mattoni e finestre come il corpo), colori,
//   misure del voltone (luce 3,6 m, imposta 3,6 m), abbaini.
import { suolo, gronda } from './mon-comuni.js';

const VOLTONE = true;

const MATTONE = '#a87560', MATTONE_CH = '#bf8f74', MATTONE_SC = '#8c604f', ZOCCOLO = '#a39c90', PIETRA = '#d9d0bf',
  ALBICOCCA = '#e4ae88', ALBICOCCA_SC = '#cf9a76', FREGIO = '#b0644a', GRIGIO = '#9c968c', CORNICIONE = '#efe3cf',
  PERSIANA = '#e8e2d2', PERSIANA_CH = '#ebe5d6', GRATA = '#3d4247', LEGNO = '#4d3a2e', BUIO = '#2f2c2e',
  TETTO_CORPO = '#7a675c', COPPI = '#a5634c', COPPI_CH = '#ad6a50', ABBAINO = '#d8d0c0';

export default {
  nome: 'Palazzo Chiablese',
  costruisci(t) {
    const { cerca, pezzoVicino, anello, nascosti, lato, poligono, cornice, fascia, sagoma, archetto, rettangolo, finestra,
      blocco, capanna, metti, triangoli, falde, zMin, LISCIO } = t;

    // ---------- i pezzi della carta (nome o posizione, con controlli sulle altezze)
    const nome = cerca('PALAZZO CHIABLESE');
    if (!nome.length) return false;
    const [eC, iC] = nome[0];
    const alto = (p, h) => p && p.d < 3 && p.e.m && Math.abs(p.e.g - p.e.b - h) < 2;
    const via = pezzoVicino(542.3, 1666.3), ala = pezzoVicino(558.7, 1665.0), man = pezzoVicino(592.4, 1643.0);
    const vol = pezzoVicino(616.9, 1684.6);
    if (!alto(via, 21.6) || !alto(ala, 12.6) || !alto(man, 18.9)) return false;
    const conVoltone = VOLTONE && alto(vol, 18.6) && !vol.e.n;
    nascosti.add(iC);
    for (const p of [via, ala, man]) nascosti.add(p.i);
    if (conVoltone) nascosti.add(vol.i);

    const conci = { conci: 0.55 };
    const X0 = 580, Y0 = 1670;
    // anello in senso antiorario con i segni dei muri esterni allineati ai lati
    function giroW(e) {
      const p = anello(e), w = e.w[0].split(''), n = p.length;
      let A = 0;
      for (let k = 0; k < n; k++) { const [x0, y0] = p[k], [x1, y1] = p[(k + 1) % n]; A += x0 * y1 - x1 * y0; }
      if (A >= 0) return { p, w };
      return { p: p.slice().reverse(), w: p.map((_, j) => w[(((n - 2 - j) % n) + n) % n]) };
    }
    // i lati esterni di un pezzo (lunghi almeno "min" metri)
    function esterni(e, min = 2.5) {
      const { p, w } = giroW(e), out = [];
      p.forEach((q, k) => { const l = lato(q, p[(k + 1) % p.length]); if (w[k] === '1' && l.len >= min) out.push(l); });
      return out;
    }
    // muri sopra i vicini più bassi (dalla carta, come fa la mappa): chiudono i vuoti sotto le falde
    // Ogni muro sta 4 cm dentro il pezzo: il vicino disegna il suo sullo stesso filo, e due muri sovrapposti tremolano.
    function timpani(e, col, fin = LISCIO) {
      const zg = gronda(t, e), v = [], g = giroW(e).p;
      const dentroG = (x, y) => {
        let d = false;
        for (let i = 0, j = g.length - 1; i < g.length; j = i++) {
          if ((g[i][1] > y) !== (g[j][1] > y) && x < ((g[j][0] - g[i][0]) * (y - g[i][1])) / (g[j][1] - g[i][1]) + g[i][0]) d = !d;
        }
        return d;
      };
      for (const tt of e.t || []) for (let j = 0; j + 1 < tt.length; j++) {
        let [xa, ya, ga, sa] = tt[j], [xb, yb, gb, sb] = tt[j + 1];
        const a0 = Math.max(ga - zMin, zg - 0.05), b0 = Math.max(gb - zMin, zg - 0.05), a1 = sa - zMin, b1 = sb - zMin;
        if (a1 <= a0 + 0.02 && b1 <= b0 + 0.02) continue;
        const ll = Math.hypot(xb - xa, yb - ya) || 1, nx = -(yb - ya) / ll, ny = (xb - xa) / ll;
        const k = dentroG((xa + xb) / 2 + nx * 0.3, (ya + yb) / 2 + ny * 0.3) ? 0.04 : -0.04;
        xa += nx * k; ya += ny * k; xb += nx * k; yb += ny * k;
        const A = [xa - X0, a0, Y0 - ya], B = [xb - X0, b0, Y0 - yb], A2 = [xa - X0, Math.max(a0, a1), Y0 - ya], B2 = [xb - X0, Math.max(b0, b1), Y0 - yb];
        v.push(...A, ...B, ...B2, ...A, ...B2, ...A2);
      }
      if (v.length) metti(triangoli(v), col, X0, Y0, 0, 0, fin);
    }
    // quota del tetto della carta in un punto (null se il punto non sta sotto una falda)
    function quotaTetto(e, x, y) {
      for (const anelli of e.f || []) {
        const a = anelli[0];
        let dentro = false;
        for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
          if ((a[i][1] > y) !== (a[j][1] > y) && x < ((a[j][0] - a[i][0]) * (y - a[i][1])) / (a[j][1] - a[i][1]) + a[i][0]) dentro = !dentro;
        }
        if (!dentro) continue;
        for (let k = 1; k + 1 < a.length; k++) {
          const [x0, y0, h0] = a[0], [x1, y1, h1] = a[k], [x2, y2, h2] = a[k + 1];
          const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
          if (Math.abs(det) < 0.5) continue;
          const pa = ((h1 - h0) * (y2 - y0) - (h2 - h0) * (y1 - y0)) / det, pb = ((x1 - x0) * (h2 - h0) - (x2 - x0) * (h1 - h0)) / det;
          return gronda(t, e) + h0 + pa * (x - x0) + pb * (y - y0);
        }
      }
      return null;
    }
    // finestra con le due persiane aperte ai lati
    function conPersiane(l, s, z, larga, alta, { telaio = PIETRA, col = PERSIANA, davanzale = null } = {}) {
      finestra(l, s, z, { larga, alta, telaio, margine: 0.12, davanzale });
      for (const k of [-1, 1]) sagoma(l, s + k * (larga / 2 + 0.12 + larga / 4), z, rettangolo(larga / 2, alta), { col, d: 0.13 });
    }
    // file di finestre su un lato: n campate uguali; file = [{ z, h, w, tipo }] (tipo: 'persiane', 'chiusa', 'grata', 'nuda')
    function campate(l, file, { passo = 4, da = 0.7, a = l.len - 0.7, salta = () => false } = {}) {
      const n = Math.max(1, Math.round((a - da) / passo));
      for (let k = 0; k < n; k++) {
        const s = da + ((k + 0.5) * (a - da)) / n;
        if (salta(s, k, n)) continue;
        for (const f of file) {
          if (f.tipo === 'persiane') conPersiane(l, s, f.z, f.w, f.h, { telaio: f.telaio || PIETRA });
          else if (f.tipo === 'chiusa') finestra(l, s, f.z, { larga: f.w, alta: f.h, col: f.col || PERSIANA_CH, telaio: f.telaio || PIETRA, margine: 0.14 });
          else if (f.tipo === 'grata') finestra(l, s, f.z, { larga: f.w, alta: f.h, col: GRATA, telaio: f.telaio || PIETRA, margine: 0.12 });
          else finestra(l, s, f.z, { larga: f.w, alta: f.h, telaio: f.telaio || null, margine: 0.12 });
        }
      }
    }
    // abbaino: cassetta sul tetto con la finestra e il suo tettino, "dentro" metri dietro il filo del muro
    function abbaino(e, l, s, { dentro = 1.3, larga = 1.6, alta = 2.0, prof = 2.4, col = ABBAINO, tetto = TETTO_CORPO }) {
      const [x, y] = l.p(s, -dentro);
      const zr = quotaTetto(e, x, y);
      if (zr === null) return;
      const [cx, cy] = l.p(s, -dentro - prof / 2);
      blocco(cx, cy, zr - 0.4, { lu: larga, h: alta + 0.4, lv: prof, ang: l.ang, col });
      capanna(cx, cy, zr + alta, { lu: prof + 0.2, lv: larga + 0.35, h: 0.85, col: tetto, colTimpano: col, ang: l.ang + Math.PI / 2 });
      const lf = lato(l.p(0, -dentro), l.p(l.len, -dentro));
      finestra(lf, s, zr + 0.15, { larga: larga - 0.6, alta: alta - 0.55, telaio: PIETRA, margine: 0.1 });
    }

    // =====================================================================================================
    // 1) IL CORPO SU PIAZZA SAN GIOVANNI (mattoni a vista, foto K.Weise e Gabinio)
    const z0 = suolo(t, eC), zG = gronda(t, eC), H = zG - z0;
    const giroC = giroW(eC).p;
    poligono(giroC, z0 - 1.5, H + 1.5, MATTONE, conci);
    cornice(giroC, z0 - 1.5, 2.5, 0.08, ZOCCOLO);                          // zoccolo intonacato (foto K.Weise)
    cornice(giroC, zG - 0.55, 0.55, 0.32, MATTONE_SC);                      // cornicione di mattoni
    falde(eC, TETTO_CORPO);
    timpani(eC, MATTONE, conci);
    // la facciata su Piazza San Giovanni: tre lati quasi in fila, da sud-est (voltone) a nord-ovest (Via XX Settembre)
    const fronte = [lato([609.6, 1683.9], [589.4, 1695.5]), lato([589.4, 1695.5], [577.8, 1702.7]), lato([577.8, 1702.7], [550.8, 1716.5])];
    const fileC = [{ z: z0 + 1.4, h: 2.0, w: 1.2, tipo: 'grata' }, { z: z0 + 5.0, h: 2.2, w: 1.2, tipo: 'persiane' },
      { z: z0 + 8.6, h: 2.8, w: 1.3, tipo: 'persiane' }, { z: z0 + 12.7, h: 2.2, w: 1.2, tipo: 'persiane' }];
    const PORTALE = 13.5;                                                   // il tratto del portale, da sud-est (stima)
    campate(fronte[0], fileC, { da: PORTALE + 0.4, passo: 3.9 });
    campate(fronte[1], fileC, { passo: 3.9 });
    campate(fronte[2], fileC, { passo: 3.9, a: fronte[2].len - 0.9 });
    // abbaini sul tetto verso la piazza, uno ogni due campate (foto K.Weise)
    for (const [l, n] of [[fronte[0], 2], [fronte[1], 2], [fronte[2], 4]]) {
      for (let k = 0; k < n; k++) abbaino(eC, l, l === fronte[0] ? PORTALE + ((k + 0.5) * (l.len - PORTALE)) / n : ((k + 0.5) * l.len) / n, {});
    }
    // il tratto del portale: avanza di poco, piano terra a bugne, portale ad arco, finestre alte con il balcone
    {
      const l = fronte[0], m = PORTALE / 2;
      fascia(l, z0 - 1, { h: H + 0.6, sp: 0.25, col: MATTONE_CH, da: 0, a: PORTALE, fin: conci });
      fascia(l, z0 - 1, { h: 7.0, sp: 0.38, col: MATTONE_CH, da: 0.2, a: PORTALE - 0.2, fin: { righe: 0.55 } });
      fascia(l, z0 + 6.0, { h: 0.45, sp: 0.5, col: PIETRA, da: 0, a: PORTALE });
      fascia(l, zG - 0.6, { h: 0.6, sp: 0.55, col: MATTONE_SC, da: 0, a: PORTALE });
      sagoma(l, m, z0 - 0.4, archetto(4.4, 6.0), { col: PIETRA, d: 0.4 });
      sagoma(l, m, z0 - 0.4, archetto(3.5, 5.5), { col: LEGNO, d: 0.46 });
      for (const k of [-1, 1]) finestra(l, m + k * 4.4, z0 + 1.6, { larga: 1.3, alta: 2.4, col: GRATA, telaio: PIETRA, margine: 0.14 });
      for (const k of [-1, 0, 1]) {
        const s = m + k * 4.4;
        finestra(l, s, z0 + 7.3, { larga: 1.6, alta: 3.4, telaio: PIETRA, margine: 0.2, cimasa: PIETRA });
        const [bx, by] = l.p(s, 0.55);
        blocco(bx, by, z0 + 6.9, { lu: 2.4, h: 0.25, lv: 0.6, ang: l.ang, col: PIETRA });   // balconcino con la balaustra
        sagoma(l, s, z0 + 7.15, rettangolo(2.3, 0.85), { col: PIETRA, d: 0.82 });
        conPersiane(l, s, z0 + 12.5, 1.25, 2.3);
      }
    }
    // gli altri lati esterni del corpo (Via XX Settembre, i due cortili): mattoni e finestre, senza persiane nei cortili (stima)
    for (const l of esterni(eC)) {
      if (fronte.some((f) => Math.hypot(f.a[0] - l.a[0], f.a[1] - l.a[1]) < 0.2)) continue;
      const strada = Math.abs(l.ux * 0.44 + l.uy * 0.9) > 0.95 && l.a[0] < 552;     // il lato su Via XX Settembre
      campate(l, strada ? fileC : fileC.map((f) => ({ ...f, tipo: f.tipo === 'grata' ? 'grata' : 'nuda' })), { passo: 3.9 });
    }

    // =====================================================================================================
    // 2) LA MANICA SU VIA XX SETTEMBRE (21,6 m: cinque file di finestre, stima)
    {
      const e = via.e, a0 = suolo(t, e), aG = gronda(t, e), g = giroW(e).p;
      poligono(g, a0 - 1.5, aG - a0 + 1.5, MATTONE, conci);
      cornice(g, a0 - 1.5, 2.5, 0.08, ZOCCOLO);
      cornice(g, aG - 0.6, 0.6, 0.35, MATTONE_SC);
      falde(e, COPPI_CH);
      timpani(e, MATTONE, conci);
      const file = [{ z: a0 + 1.4, h: 2.0, w: 1.2, tipo: 'grata' }, { z: a0 + 5.0, h: 2.2, w: 1.2, tipo: 'persiane' },
        { z: a0 + 8.8, h: 2.8, w: 1.3, tipo: 'persiane' }, { z: a0 + 13.0, h: 2.3, w: 1.2, tipo: 'persiane' },
        { z: a0 + 17.0, h: 1.8, w: 1.1, tipo: 'persiane' }];
      for (const l of esterni(e)) {
        const strada = l.len > 40;                                          // il lato lungo su Via XX Settembre (52 m)
        campate(l, strada ? file : file.map((f) => ({ ...f, tipo: f.tipo === 'grata' ? 'grata' : 'nuda' })), { passo: 3.9 });
      }
    }

    // =====================================================================================================
    // 3) L'ALA IN MEZZO AI DUE CORTILI (12,6 m: tre file di finestre, stima)
    {
      const e = ala.e, a0 = suolo(t, e), aG = gronda(t, e), g = giroW(e).p;
      poligono(g, a0 - 1.5, aG - a0 + 1.5, MATTONE, conci);
      cornice(g, a0 - 1.5, 2.4, 0.08, ZOCCOLO);
      cornice(g, aG - 0.5, 0.5, 0.3, MATTONE_SC);
      falde(e, COPPI_CH);
      timpani(e, MATTONE, conci);
      const file = [{ z: a0 + 1.3, h: 2.2, w: 1.2, tipo: 'grata' }, { z: a0 + 5.0, h: 2.4, w: 1.2, tipo: 'nuda' }, { z: a0 + 8.9, h: 2.1, w: 1.2, tipo: 'nuda' }];
      for (const l of esterni(e)) campate(l, file, { passo: 3.9 });
    }

    // =====================================================================================================
    // 4) LA MANICA SU PIAZZA CASTELLO (intonaco albicocca, foto da Palazzo Madama)
    const m0 = suolo(t, man.e), mG = gronda(t, man.e), mH = mG - m0;
    {
      const e = man.e, g = giroW(e).p;
      poligono(g, m0 - 1.5, mH + 1.5, ALBICOCCA);
      cornice(g, m0 - 1.5, 2.6, 0.1, GRIGIO);                               // zoccolo di pietra grigia
      cornice(g, mG - 0.5, 0.5, 0.55, CORNICIONE);
      falde(e, COPPI);
      timpani(e, ALBICOCCA);
      // comignoli sul tetto (foto: tanti, in fila)
      const piazza = lato([589.3, 1605.9], [623.3, 1673.4]);
      for (let k = 0; k < 9; k++) {
        const s = 4 + k * 8.4, [x, y] = piazza.p(s, -3.2), zr = quotaTetto(e, x, y);
        if (zr !== null) blocco(x, y, zr - 0.3, { lu: 0.7, h: 1.6, lv: 0.55, ang: piazza.ang, col: ALBICOCCA_SC });
      }
      // la facciata sulla piazza: zoccolo, finestre con la grata, piano nobile con le persiane chiuse, fregio e finestrelle
      fascia(piazza, m0 + 5.4, { h: 0.25, sp: 0.12, col: ALBICOCCA_SC });
      fascia(piazza, mG - 4.3, { h: 0.3, sp: 0.1, col: ALBICOCCA_SC });
      const fileM = [{ z: m0 + 1.6, h: 3.0, w: 1.4, tipo: 'grata', telaio: PERSIANA_CH }, { z: m0 + 7.0, h: 4.6, w: 1.55, tipo: 'chiusa' },
        { z: mG - 3.0, h: 1.9, w: 1.25, tipo: 'chiusa' }];
      const nM = 18, pM = piazza.len / nM;
      campate(piazza, fileM, { da: 0, a: piazza.len, passo: pM, salta: (s, k) => k === nM - 1 });
      for (let k = 0; k <= nM; k++) {                                       // i riquadri color mattone tra le finestrelle
        const s = k * pM;
        sagoma(piazza, Math.min(piazza.len - 0.9, Math.max(0.9, s)), mG - 3.25, rettangolo(k === 0 || k === nM ? 1.2 : 2.2, 2.45), { col: FREGIO, d: 0.06 });
      }
      // l'ultima campata, vicino al voltone: un arco cieco scuro (porta) e sopra le finestre come le altre
      const sU = piazza.len - pM / 2;
      sagoma(piazza, sU, m0 - 0.4, archetto(3.2, 5.6), { col: ALBICOCCA_SC, d: 0.05 });
      sagoma(piazza, sU, m0 - 0.4, archetto(2.6, 5.2), { col: BUIO, d: 0.1 });
      finestra(piazza, sU, m0 + 7.0, { larga: 1.55, alta: 4.6, col: PERSIANA_CH, telaio: PIETRA, margine: 0.14 });
      finestra(piazza, sU, mG - 3.0, { larga: 1.25, alta: 1.9, col: PERSIANA_CH, telaio: PIETRA, margine: 0.14 });
      // gli altri lati esterni (cortile): intonaco, finestre semplici (stima)
      const fileCortile = [{ z: m0 + 1.6, h: 2.4, w: 1.2, tipo: 'grata', telaio: PERSIANA_CH }, { z: m0 + 7.2, h: 3.4, w: 1.3, tipo: 'nuda', telaio: PERSIANA_CH },
        { z: mG - 3.0, h: 1.8, w: 1.1, tipo: 'nuda', telaio: PERSIANA_CH }];
      for (const l of esterni(e)) if (l.len < 60) campate(l, fileCortile, { passo: 4.2 });
    }

    // =====================================================================================================
    // 5) IL VOLTONE: passaggio coperto tra Piazzetta Reale e Piazza San Giovanni (stesso intonaco della manica)
    if (conVoltone) {
      const e = vol.e, v0 = suolo(t, e), vG = gronda(t, e), g = giroW(e).p;
      const LUCE = 3.6, IMPOSTA = 3.6, SOPRA = 6.2;                        // larghezza, imposta dell'arco, dove comincia il pieno (stima)
      const M1 = [625.1, 1676.9], M2 = [611.6, 1687.5];                    // metà dei due lati del passaggio (carta)
      const L = Math.hypot(M2[0] - M1[0], M2[1] - M1[1]), ax = [(M2[0] - M1[0]) / L, (M2[1] - M1[1]) / L], nx = [-ax[1], ax[0]];
      // taglia la pianta con una retta parallela al passaggio, a "off" metri dall'asse; tiene il lato con segno "verso"
      const taglia = (pts, off, verso) => {
        const f = (p) => verso * ((p[0] - M1[0]) * nx[0] + (p[1] - M1[1]) * nx[1] - off), out = [];
        pts.forEach((p, k) => {
          const q = pts[(k + 1) % pts.length], fp = f(p), fq = f(q);
          if (fp >= 0) out.push(p);
          if ((fp >= 0) !== (fq >= 0)) { const u = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]); }
        });
        return out;
      };
      for (const [off, verso] of [[LUCE / 2, 1], [-LUCE / 2, -1]]) {
        const pila = taglia(g, off, verso);
        if (pila.length >= 3) poligono(pila, v0 - 1.5, SOPRA + 1.5, ALBICOCCA);
      }
      poligono(g, v0 + SOPRA, vG - v0 - SOPRA, ALBICOCCA);
      cornice(g, vG - 0.5, 0.5, 0.55, CORNICIONE);
      falde(e, COPPI);
      timpani(e, ALBICOCCA);
      // le due facce: l'arco (pieno sopra la luce), zoccolo ai lati, finestre sopra
      const arcoPieno = (w, hi, top) => {
        const r = w / 2, pts = [[-r, top], [-r, hi]];
        for (let k = 0; k <= 10; k++) { const q = Math.PI * (1 - k / 10); pts.push([r * Math.cos(q), hi + r * Math.sin(q)]); }
        pts.push([r, hi], [r, top]);
        return pts;
      };
      // la cornice dell'arco: anello tra il raggio r e il raggio R, dall'imposta in su
      const ghiera = (r, R) => {
        const pts = [];
        for (let k = 0; k <= 10; k++) { const q = Math.PI * (1 - k / 10); pts.push([R * Math.cos(q), R * Math.sin(q)]); }
        for (let k = 10; k >= 0; k--) { const q = Math.PI * (1 - k / 10); pts.push([r * Math.cos(q), r * Math.sin(q)]); }
        return pts;
      };
      for (const [l, col] of [[lato([623.3, 1673.4], [626.9, 1680.4]), ALBICOCCA], [lato([613.6, 1691.1], [609.6, 1683.9]), ALBICOCCA]]) {
        const m = l.len / 2;
        sagoma(l, m, v0, arcoPieno(LUCE, IMPOSTA, SOPRA), { col, d: -0.3, sp: 0.3 });
        sagoma(l, m, v0 + IMPOSTA, ghiera(LUCE / 2, LUCE / 2 + 0.45), { col: PIETRA, d: 0.04 });
        finestra(l, m, v0 + 8.0, { larga: 1.5, alta: 4.2, col: PERSIANA_CH, telaio: PIETRA, margine: 0.14 });
        finestra(l, m, vG - 3.0, { larga: 1.2, alta: 1.8, col: PERSIANA_CH, telaio: PIETRA, margine: 0.12 });
        fascia(l, v0 - 1.0, { h: 2.1, sp: 0.1, col: GRIGIO, da: 0, a: m - LUCE / 2 });
        fascia(l, v0 - 1.0, { h: 2.1, sp: 0.1, col: GRIGIO, da: m + LUCE / 2, a: l.len });
      }
      // dentro il passaggio: soffitto un po' più scuro e lastricato
      const piano = taglia(taglia(g, LUCE / 2, -1), -LUCE / 2, 1);
      if (piano.length >= 3) poligono(piano, v0 + SOPRA - 0.05, 0.05, ALBICOCCA_SC);
    }
  },
};
