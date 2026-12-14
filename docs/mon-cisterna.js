// Palazzo Cisterna (Palazzo Dal Pozzo della Cisterna), Via Maria Vittoria 12: sede della Città metropolitana di Torino.
//
// COSA SI COSTRUISCE (vedi ricerca/misure/cisterna.md): tre pezzi della carta tecnica del Comune, nascosti e rifatti.
//  1) il palazzo, con il nome "PALAZZO CISTERNA": una C attorno al cortile grande, con la facciata su Via Maria Vittoria
//     (il lato più lungo, 58,4 m), il fianco su Via Carlo Alberto, il lato verso il giardino e un secondo cortile a est;
//  2) il corpo basso (16,2 m) tra il cortile e il giardino, pezzo monumentale senza nome: nella foto aerea ha il tetto piano
//     chiaro (terrazza);
//  3) la torretta nell'angolo del cortile (14,2 m), pezzo monumentale senza nome.
//  La sagoma del palazzo su OpenStreetMap (relazione 15753152, letta il 14/11/2026) comprende 1) e 2); il palazzo lungo Via
//  Bogino (monumentale, 19 m) e quello all'angolo di Via Bogino non ne fanno parte: restano come li disegna la mappa.
//
// MISURE
// Verificate: piante, gronde (20,1 / 16,2 / 14,2 m) e falde dei tetti (carta tecnica, web/data/area.json, letta il 14/11/2026);
//   tre piani (OpenStreetMap, building:levels=3); facciata rifatta da Dellala di Beinasco nel 1773-1778 (it.wikipedia,
//   "Palazzo Dal Pozzo della Cisterna", letta il 14/11/2026).
// Dedotte (foto di Commons "Façade of the Palazzo Cisterna (Turino)" di K.Weise e "ID 01L2190002 Palazzo Cisterna Torino 01-07"
//   di Matthewlunas): piano terra a bugnato con finestre a grata, portale ad arco tra due colonne che reggono un balcone con
//   balaustra lungo tre campate, piano nobile con le persiane e i timpani alterni (triangolo e arco), secondo piano più basso,
//   cornicione; intonaco chiaro color crema. Portale in mezzo alla facciata, sull'asse del cortile (pianta della carta).
// Stima: tutte le quote (scala presa sulla gronda di 20,1 m), numero di campate (15 su Via Maria Vittoria, 13 su Via Carlo
//   Alberto), colori, il fianco su Via Carlo Alberto (nessuna foto: come la facciata, senza portale), cortili e lato del
//   giardino (nessuna foto), abbaini e lucernario (dalla foto aerea 2023), terrazza del corpo basso, torretta.
import { suolo, gronda } from './mon-comuni.js';

const INTONACO = '#e3dabf', INTONACO_SC = '#d3c8aa', BUGNATO = '#ddd3b8', PIETRA = '#eee7d6', PIETRA_GR = '#a9a59b',
  ZOCCOLO = '#8e8a82', PERSIANA = '#8d7f78', GRATA = '#3b4045', LEGNO = '#4e3a2d', COPPI = '#a5634c', TERRAZZA = '#cfcac0',
  LAMIERA = '#b6b2a8', METALLO = '#6f7479', ABBAINO = '#d9d0bb';

export default {
  nome: 'Palazzo Cisterna',
  costruisci(t) {
    const { cerca, pezzoVicino, anello, nascosti, lato, poligono, allarga, cornice, fascia, sagoma, archetto, rettangolo,
      finestra, blocco, capanna, padiglione, colonna, disco, metti, triangoli, falde, LISCIO } = t;

    // ---------- i pezzi della carta (nome e posizione, con controlli sulle altezze)
    const lista = cerca('PALAZZO CISTERNA');
    if (!lista.length) return false;
    const [eP, iP] = lista[0];
    if (Math.abs(eP.g - eP.b - 20.1) > 2.5) return false;
    const giusto = (p, h) => p && p.d < 3 && p.e.m && !p.e.n && Math.abs(p.e.g - p.e.b - h) < 2;
    const basso = pezzoVicino(611.1, 1026.6), torretta = pezzoVicino(631.4, 1043.9);
    const conBasso = giusto(basso, 16.2), conTorretta = giusto(torretta, 14.2);
    nascosti.add(iP);
    if (conBasso) nascosti.add(basso.i);
    if (conTorretta) nascosti.add(torretta.i);

    // ---------- aiuti (giroW e quotaTetto vengono da web/mon-chiablese.js)
    // anello in senso antiorario con i segni dei muri esterni allineati ai lati
    function giroW(e) {
      const p = anello(e), w = e.w[0].split(''), n = p.length;
      let A = 0;
      for (let k = 0; k < n; k++) { const [x0, y0] = p[k], [x1, y1] = p[(k + 1) % n]; A += x0 * y1 - x1 * y0; }
      if (A >= 0) return { p, w };
      return { p: p.slice().reverse(), w: p.map((_, j) => w[(((n - 2 - j) % n) + n) % n]) };
    }
    // quota del tetto della carta in un punto (null se il punto non sta sotto una falda); zG = quota della gronda
    function quotaTetto(e, x, y, zG) {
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
          return zG + h0 + pa * (x - x0) + pb * (y - y0);
        }
      }
      return null;
    }
    // muri sotto i bordi delle falde che stanno sopra la gronda: timpani sui lati e bordi aperti tra due falde.
    // Sotto un colmo o un compluvio il muro resta coperto dal tetto e non si vede. Ogni muro sta 4 cm dentro la sua falda,
    // perché non tremoli con il muro del vicino sullo stesso filo.
    function muriSottoFalde(e, zG, col) {
      const v = [];
      let X0 = null, Y0 = null;
      for (const an of e.f || []) {
        const a = an[0];
        if (X0 === null) { X0 = a[0][0]; Y0 = a[0][1]; }
        let A = 0;
        for (let k = 0; k < a.length; k++) { const p0 = a[k], p1 = a[(k + 1) % a.length]; A += p0[0] * p1[1] - p1[0] * p0[1]; }
        const verso = A >= 0 ? 0.04 : -0.04;                                // l'interno della falda sta a sinistra se gira in senso antiorario
        for (let k = 0; k < a.length; k++) {
          const [xa, ya, ha] = a[k], [xb, yb, hb] = a[(k + 1) % a.length];
          const L = Math.hypot(xb - xa, yb - ya);
          if ((ha < 0.03 && hb < 0.03) || L < 0.05) continue;
          const nx = (-(yb - ya) / L) * verso, ny = ((xb - xa) / L) * verso;
          const xa1 = xa + nx - X0, za1 = Y0 - (ya + ny), xb1 = xb + nx - X0, zb1 = Y0 - (yb + ny);
          v.push(xa1, zG - 0.05, za1, xb1, zG - 0.05, zb1, xb1, zG + Math.max(0, hb), zb1,
            xa1, zG - 0.05, za1, xb1, zG + Math.max(0, hb), zb1, xa1, zG + Math.max(0, ha), za1);
        }
      }
      if (v.length) metti(triangoli(v), col, X0, Y0, 0, 0, LISCIO);
    }
    // finestra con le due persiane aperte ai lati
    function conPersiane(l, s, z, larga, alta, telaio = PIETRA) {
      finestra(l, s, z, { larga, alta, telaio, margine: 0.14 });
      for (const k of [-1, 1]) sagoma(l, s + k * (larga / 2 + 0.14 + larga / 4), z, rettangolo(larga / 2, alta), { col: PERSIANA, d: 0.14 });
    }
    // timpano sopra una finestra: triangolo (tri = true) o arco ribassato, in rilievo, con la cornicetta sotto
    function frontone(l, s, z, larga, tri) {
      const pts = tri ? [[-larga / 2, 0], [larga / 2, 0], [0, 0.72]] : [];
      if (!tri) for (let k = 0; k <= 8; k++) { const q = Math.PI * (k / 8); pts.push([(larga / 2) * Math.cos(q), 0.55 * Math.sin(q)]); }
      sagoma(l, s, z + 0.2, pts, { col: PIETRA, sp: 0.16, d: 0.12 });
      const [x, y] = l.p(s, 0.2);
      blocco(x, y, z, { lu: larga + 0.15, h: 0.2, lv: 0.34, ang: l.ang, col: PIETRA });
    }
    // abbaino sul tetto: cassetta con la finestra e il suo tettino, "dentro" metri dietro il filo del muro
    function abbaino(e, l, s, zG, { dentro = 1.4, larga = 1.3, alta = 1.6, prof = 2.0 } = {}) {
      const [x, y] = l.p(s, -dentro);
      const zr = quotaTetto(e, x, y, zG);
      if (zr === null || zr < zG + 0.3) return;
      const [cx, cy] = l.p(s, -dentro - prof / 2);
      blocco(cx, cy, zr - 0.4, { lu: larga, h: alta + 0.4, lv: prof, ang: l.ang, col: ABBAINO });
      capanna(cx, cy, zr + alta, { lu: prof + 0.2, lv: larga + 0.3, h: 0.7, col: COPPI, colTimpano: ABBAINO, ang: l.ang + Math.PI / 2 });
      const lf = lato(l.p(0, -dentro), l.p(l.len, -dentro));
      finestra(lf, s, zr + 0.12, { larga: larga - 0.5, alta: alta - 0.45, telaio: PIETRA, margine: 0.08 });
    }

    // =====================================================================================================
    // 1) IL PALAZZO
    const z0 = suolo(t, eP), zG = gronda(t, eP), H = zG - z0;
    const { p: giro, w: segni } = giroW(eP);
    const tutti = giro.map((q, k) => ({ l: lato(q, giro[(k + 1) % giro.length]), w: segni[k] }));
    // la facciata è il lato più lungo (Via Maria Vittoria); subito dopo, girando in senso antiorario, Via Carlo Alberto
    let iF = 0;
    tutti.forEach((x, k) => { if (x.l.len > tutti[iF].l.len) iF = k; });
    const fac = tutti[iF].l, via2 = tutti[(iF + 1) % tutti.length].l;
    const conVia2 = tutti[(iF + 1) % tutti.length].w === '1' && Math.abs(via2.len - 50.4) < 4;
    // quanto un punto sta dietro il filo della facciata
    const dietro = (q) => -((q[0] - fac.a[0]) * fac.nx + (q[1] - fac.a[1]) * fac.ny);
    const prof = Math.max(...giro.map(dietro));
    const giardino = [], cortile = [];
    tutti.forEach(({ l, w }, k) => {
      if (k === iF || (conVia2 && l === via2) || w !== '1' || l.len < 1) return;
      const m = l.p(l.len / 2);
      if (l.nx * fac.nx + l.ny * fac.ny < -0.9 && dietro(m) > prof - 2.5) giardino.push(l); else cortile.push(l);
    });

    poligono(giro, z0 - 1.5, H + 1.5, INTONACO);
    cornice(giro, z0 - 1.5, 2.4, 0.12, ZOCCOLO);                            // zoccolo di pietra grigia
    cornice(giro, z0 + 6.6, 0.45, 0.3, PIETRA);                             // marcapiano sopra il piano terra
    cornice(giro, zG - 1.35, 0.5, 0.32, PIETRA);                            // cornicione in due gradini
    cornice(giro, zG - 0.85, 0.85, 0.7, PIETRA);
    falde(eP, COPPI);
    muriSottoFalde(eP, zG, INTONACO);

    // ---------- le due facciate su strada
    // n campate; portale = il portale con le colonne e il balcone nella campata di mezzo;
    // estendi = [all'inizio, alla fine]: il bugnato gira attorno all'angolo (solo dove l'angolo è libero)
    function facciataStrada(l, { n, portale = false, estendi = [false, false] }) {
      const P = l.len / n, mezzo = Math.floor(n / 2);
      const da = estendi[0] ? -0.3 : 0, a = estendi[1] ? l.len + 0.3 : l.len;
      fascia(l, z0 - 1.5, { h: 2.4, sp: 0.3, col: ZOCCOLO, da, a });        // zoccolo di pietra
      fascia(l, z0 + 0.9, { h: 5.7, sp: 0.2, col: BUGNATO, da, a, fin: { righe: 0.55 } });  // piano terra a bugnato
      // le finestre del piano terra stanno sul filo dello zoccolo e del bugnato, se no il rilievo le coprirebbe
      const lz = lato(l.p(0, 0.3), l.p(l.len, 0.3)), lb = lato(l.p(0, 0.2), l.p(l.len, 0.2));
      fascia(l, z0 + 7.05, { h: 1.25, sp: 0.06, col: INTONACO_SC, da: 0.9, a: l.len - 0.9 }); // fascia sotto il piano nobile
      fascia(l, zG - 2.3, { h: 0.28, sp: 0.14, col: PIETRA });              // fregio sotto il cornicione
      // lesene sui piani alti: ai due capi e attorno alle tre campate di mezzo
      const sLesene = [0.45, l.len - 0.45];
      if (portale) sLesene.push((mezzo - 1) * P, (mezzo + 2) * P);
      for (const s of sLesene) {
        const [x, y] = l.p(s, 0.12);
        blocco(x, y, z0 + 7.05, { lu: 0.9, h: H - 8.4, lv: 0.24, ang: l.ang, col: PIETRA });
        const [cx, cy] = l.p(s, 0.18);
        blocco(cx, cy, zG - 1.75, { lu: 1.15, h: 0.4, lv: 0.36, ang: l.ang, col: PIETRA });   // capitello
      }
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) * P;
        const asse = portale && k === mezzo;
        // piano terra: finestrella della cantina e finestra con la grata (nella campata del portale, niente)
        if (!asse) {
          finestra(lz, s, z0 + 0.05, { larga: 0.9, alta: 0.55, col: GRATA });
          finestra(lb, s, z0 + 1.5, { larga: 1.45, alta: 3.0, col: GRATA, telaio: PIETRA, margine: 0.16, cimasa: PIETRA });
        }
        // riquadro sotto la finestra del piano nobile, poi la finestra con le persiane e il timpano (alterni dal mezzo)
        sagoma(l, s, z0 + 7.3, rettangolo(1.9, 0.75), { col: PIETRA, d: 0.08 });
        const wPN = asse ? 1.6 : 1.4, hPN = asse ? 3.7 : 3.4;
        conPersiane(l, s, z0 + 8.5, wPN, hPN);
        frontone(l, s, z0 + 8.5 + hPN + 0.3, wPN + 0.8, Math.abs(k - mezzo) % 2 === 1);
        // secondo piano: finestra più bassa con la cornicetta
        conPersiane(l, s, z0 + 14.2, 1.25, 2.2);
        const [cx, cy] = l.p(s, 0.15);
        blocco(cx, cy, z0 + 16.55, { lu: 1.9, h: 0.22, lv: 0.3, ang: l.ang, col: PIETRA });
      }
      if (!portale) return;
      // il portale: arco con il portone di legno, due colonne di pietra grigia su piedistalli, il balcone con la balaustra
      const s = (mezzo + 0.5) * P;
      sagoma(l, s, z0 - 0.4, archetto(4.0, 6.2), { col: PIETRA, d: 0.33 });       // davanti allo zoccolo (30 cm)
      sagoma(l, s, z0 - 0.4, archetto(3.1, 5.7), { col: LEGNO, d: 0.38 });
      sagoma(l, s, z0 + 1.0, rettangolo(2.6, 3.0), { col: '#5c4535', d: 0.41 });   // riquadri del portone
      for (const q of [-1, 1]) {
        const [x, y] = l.p(s + q * 2.65, 0.75);
        blocco(x, y, z0 - 1, { lu: 1.0, h: 2.3, lv: 1.0, ang: l.ang, col: PIETRA_GR });
        colonna(x, y, z0 + 1.3, { r: 0.36, h: 5.3, col: PIETRA_GR });
      }
      const largo = 3 * P - 0.8;
      const [bx, by] = l.p(s, 0.8);
      blocco(bx, by, z0 + 6.6, { lu: largo, h: 0.45, lv: 1.6, ang: l.ang, col: PIETRA });
      sagoma(l, s, z0 + 7.05, rettangolo(largo - 0.1, 1.0), { col: PIETRA, d: 1.42, sp: 0.14 });   // balaustra davanti
      for (const q of [-1, 1]) {
        const [x, y] = l.p(s + q * (largo / 2 - 0.08), 0.8);
        blocco(x, y, z0 + 7.05, { lu: 0.16, h: 1.0, lv: 1.5, ang: l.ang, col: PIETRA });           // balaustra ai fianchi
      }
      for (const q of [-1.5, -0.5, 0.5, 1.5]) {                                                     // mensole sotto il balcone
        if (Math.abs(q) < 1) continue;
        const [x, y] = l.p(s + q * P * 0.9, 0.55);
        blocco(x, y, z0 + 5.4, { lu: 0.5, h: 1.2, lv: 1.0, ang: l.ang, col: PIETRA });
      }
      disco(l, s, z0 + 13.65, { r: 0.38, col: PIETRA, d: 0.12, sp: 0.12, tratti: 10 });            // stemma sopra il timpano
    }
    facciataStrada(fac, { n: 15, portale: true, estendi: [false, true] });
    if (conVia2) facciataStrada(via2, { n: 13, estendi: [true, true] });
    else cortile.push(via2);

    // ---------- lato del giardino: finestre come sulla strada, senza bugnato; al piano terra porte-finestre (stima)
    for (const l of giardino) {
      const n = Math.max(1, Math.round(l.len / 3.9)), P = l.len / n;
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) * P;
        finestra(l, s, z0 + 0.3, { larga: 1.4, alta: 3.6, telaio: PIETRA, margine: 0.15 });
        conPersiane(l, s, z0 + 8.5, 1.4, 3.3);
        conPersiane(l, s, z0 + 14.2, 1.25, 2.1);
        const [cx, cy] = l.p(s, 0.15);
        blocco(cx, cy, z0 + 12.1, { lu: 2.0, h: 0.22, lv: 0.3, ang: l.ang, col: PIETRA });
      }
    }
    // ---------- cortili: finestre semplici su tre file (stima)
    for (const l of cortile) {
      if (l.len < 2.5) continue;
      const n = Math.max(1, Math.round(l.len / 3.9)), P = l.len / n;
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) * P;
        finestra(l, s, z0 + 1.4, { larga: 1.25, alta: 2.8, telaio: PIETRA, margine: 0.12 });
        finestra(l, s, z0 + 8.5, { larga: 1.3, alta: 3.2, telaio: PIETRA, margine: 0.12 });
        finestra(l, s, z0 + 14.2, { larga: 1.2, alta: 2.0, telaio: PIETRA, margine: 0.12 });
      }
    }

    // ---------- sul tetto: abbaini sulla falda verso Via Maria Vittoria e Via Carlo Alberto, lucernario, comignoli
    for (let k = 0; k < 12; k++) abbaino(eP, fac, 4.6 + (k * (fac.len - 9.2)) / 11, zG);
    if (conVia2) for (let k = 0; k < 8; k++) abbaino(eP, via2, 6 + (k * (via2.len - 12)) / 7, zG);
    {
      // lucernario quadrato sul tetto della manica di facciata (foto aerea: riquadro scuro vicino all'angolo del cortile)
      const [x, y] = fac.p(fac.len * 0.78, -8.5), zr = quotaTetto(eP, x, y, zG);
      if (zr !== null) {
        blocco(x, y, zr - 0.6, { lu: 3.4, h: 1.3, lv: 3.4, ang: fac.ang, col: METALLO });
        padiglione(x, y, zr + 0.7, { lu: 3.6, lv: 3.6, h: 0.9, col: '#7d8a91', ang: fac.ang });
      }
    }
    for (const [l, s, d] of [[fac, 9, -6], [fac, 22, -6.5], [fac, 37, -6], [fac, 50, -6.5], [via2, 14, -6], [via2, 32, -6]]) {
      if (l === via2 && !conVia2) continue;
      const [x, y] = l.p(s, d), zr = quotaTetto(eP, x, y, zG);
      if (zr !== null) blocco(x, y, zr - 0.4, { lu: 0.8, h: 1.9, lv: 0.6, ang: l.ang, col: INTONACO_SC });
    }

    // =====================================================================================================
    // 2) IL CORPO BASSO TRA CORTILE E GIARDINO: tetto piano a terrazza con la balaustra (foto aerea: chiaro)
    if (conBasso) {
      const e = basso.e, a0 = suolo(t, e), aG = gronda(t, e), { p: g, w } = giroW(e);
      poligono(g, a0 - 1.5, aG - a0 + 1.5, INTONACO);
      cornice(g, a0 - 1.5, 2.4, 0.12, ZOCCOLO);
      cornice(g, aG - 0.6, 0.6, 0.45, PIETRA);
      poligono(allarga(g, -0.1), aG, 0.08, TERRAZZA);
      poligono(allarga(g, 0.1), aG, 1.0, PIETRA, LISCIO, [allarga(g, -0.12)]);   // balaustra (parapetto pieno)
      g.forEach((q, k) => {
        const l = lato(q, g[(k + 1) % g.length]);
        if (w[k] !== '1' || l.len < 4) return;
        // tre arcate al piano terra (stima: il passaggio dal cortile al giardino), due file di finestre sopra
        for (let j = 0; j < 3; j++) {
          const s = ((j + 0.5) * l.len) / 3;
          sagoma(l, s, a0 - 0.4, archetto(3.0, 5.2), { col: PIETRA, d: 0.1 });
          sagoma(l, s, a0 - 0.4, archetto(2.4, 4.8), { col: '#3a3633', d: 0.14 });
          conPersiane(l, s, a0 + 7.6, 1.3, 3.0);
          finestra(l, s, a0 + 12.3, { larga: 1.15, alta: 1.8, telaio: PIETRA, margine: 0.12 });
        }
      });
    }

    // =====================================================================================================
    // 3) LA TORRETTA NELL'ANGOLO DEL CORTILE (stima: intonaco, finestre piccole, tetto chiaro come nella foto aerea)
    if (conTorretta) {
      const e = torretta.e, a0 = suolo(t, e), aG = gronda(t, e), { p: g, w } = giroW(e);
      poligono(g, a0 - 1.5, aG - a0 + 1.5, INTONACO);
      cornice(g, aG - 0.5, 0.5, 0.35, PIETRA);
      falde(e, LAMIERA);
      muriSottoFalde(e, aG, INTONACO);
      g.forEach((q, k) => {
        const l = lato(q, g[(k + 1) % g.length]);
        if (w[k] !== '1' || l.len < 3) return;
        for (const s of [l.len * 0.3, l.len * 0.7]) for (const z of [a0 + 1.4, a0 + 6.0, a0 + 10.2]) finestra(l, s, z, { larga: 1.0, alta: 2.2, telaio: PIETRA, margine: 0.1 });
      });
    }
  },
};
