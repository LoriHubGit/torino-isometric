// Teatro Carignano: il teatro del Settecento su Piazza Carignano, di fronte a Palazzo Carignano (che qui non si tocca).
//
// COSA SI COSTRUISCE (dedotto, vedi ricerca/misure/teatro-carignano.md): quattro pezzi della carta tecnica del Comune.
//  1) il corpo centrale, con il nome "TEATRO CARIGNANO" (25,5 x 15,2 m, gronda 23 m): l'unico muro esterno è la facciata;
//  1b) le due ali laterali che sporgono sulla piazza (pezzi senza nome, gronda 23,2 m): it.wikipedia dice che l'edificio del
//     teatro ha "due ali laterali aggettanti che ospitano locali commerciali" e che il teatro è la parte centrale (CON_ALI);
//  2) la sala, dietro (pezzo monumentale senza nome, gronda 16,6 m, tetto chiaro e quasi piatto nella foto aerea).
// Si nasconde anche un pezzo alto 8,5 m attaccato alla facciata che oggi non c'è (NASCONDI_DAVANTI, vedi sotto): forse è la
// "bussola" di legno degli anni Trenta davanti all'ingresso, tolta con l'ultimo restauro (it.wikipedia; non verificato).
//
// MISURE
// Verificate (carta tecnica del Comune, letta il 13/11/2026): piante, gronde (23,0 m e 16,6 m), facciata lunga 25,5 m
//   verso est-sud-est. it.wikipedia "Teatro Carignano" (07/11/2026, in ricerca/monumenti_da_fare.md): Alfieri 1752-1753,
//   rifatto da Ferroggio dopo l'incendio del 1786; facciata chiara, tetto a falde con abbaini, ingresso con due colonne e balcone.
// Dedotte (foto Gianni Careddu "Torino, teatro Carignano (01)", di fronte, e Zairon "Torino Teatro Carignano", in scorcio):
//   cinque campate con l'ingresso in mezzo; piano terra ad archi; lesene giganti sul primo e secondo piano; finestre del primo
//   piano con i frontoni, del secondo con la cornice dritta; cornicione; un piano sopra il cornicione. Tetto a capanna
//   con il colmo parallelo alla facciata e abbaini sulle due falde (foto aerea 2023 del Comune).
// Stima: tutte le quote (scala presa sulla gronda di 23 m), colori (intonaco grigio-azzurro, pietra chiara, persiane grigio-verdi),
//   pendenza del tetto (4,5 m), la sala (muri, finestre, tetto: si vede solo un lato, nessuna foto).
// 14/11/2026: il colmo del corpo centrale continua fino alla punta del tetto dell'ala sud (niente più timpano in vista);
//   il tetto della sala usa la forma della carta ma alto il 30% (circa 1,6 m invece di 5,2): quasi piatto come nella foto aerea.
import { suolo, gronda } from './mon-comuni.js';

const NASCONDI_DAVANTI = true, CON_ALI = true;
// TETTO_SALA (ritocco del 21/11/2026): era '#9fb0ab', grigio-verde come la lamiera nella foto aerea, ma la tavolozza della mappa
// lo faceva uscire color menta (visto nelle foto Kaggle). Ora un grigio neutro, che resta grigio.

const INTONACO = '#c6cbd4', INTONACO_SC = '#b4b9c3', PIETRA = '#ebe4d4', PIETRA_SC = '#d6cdb9', PERSIANA = '#7f877c',
  LEGNO = '#5a4232', VETRO_PORTA = '#3d4650', FERRO = '#3f4246', TETTO = '#7c6d66', TETTO_NORD = '#a2654f', TETTO_SALA = '#96938e', SALA = '#d8cfbd';

export default {
  nome: 'Teatro Carignano',
  costruisci(t) {
    const { THREE, cerca, pezzoVicino, anello, nascosti, lato, poligono, cornice, fascia, sagoma, archetto, rettangolo, finestra,
      colonna, blocco, capanna, pianta, metti, triangoli, allarga, falde, zMin, LISCIO } = t;

    const lista = cerca('TEATRO CARIGNANO');
    if (!lista.length) return false;
    const [eF, iF] = lista[0];
    if (Math.abs(eF.g - eF.b - 23) > 2) return false;
    const sala = pezzoVicino(524.6, 1293.9);
    const conSala = sala && sala.d < 3 && sala.e.m && Math.abs(sala.e.g - sala.e.b - 16.6) < 2;
    nascosti.add(iF);
    if (conSala) nascosti.add(sala.i);
    // Davanti alla facciata la carta ha un pezzo "servizio pubblico" alto 8,5 m (6 x 2,6 m, attaccato alle ultime due campate):
    // nella foto aerea 2023 e nelle due foto della facciata non c'è niente di così alto, e la mappa lo disegna come un palazzetto
    // con le finestre che copre l'ingresso. Si nasconde (NASCONDI_DAVANTI = false lo rimette). La statua di Gioberti, più in là
    // nella piazza, la disegna web/piazze.js.
    const davanti = pezzoVicino(548.6, 1285.1);
    if (NASCONDI_DAVANTI && davanti && davanti.d < 2 && !davanti.e.m && !davanti.e.n && davanti.e.g - davanti.e.b < 10) nascosti.add(davanti.i);

    // anello in senso antiorario con i segni dei muri esterni allineati ai lati
    function giroW(e) {
      const p = anello(e), w = e.w[0].split(''), n = p.length;
      let A = 0;
      for (let k = 0; k < n; k++) { const [x0, y0] = p[k], [x1, y1] = p[(k + 1) % n]; A += x0 * y1 - x1 * y0; }
      if (A >= 0) return { p, w };
      return { p: p.slice().reverse(), w: p.map((_, j) => w[(((n - 2 - j) % n) + n) % n]) };
    }
    // finestra con le due persiane aperte ai lati
    function conPersiane(l, s, z, larga, alta, telaio = PIETRA) {
      finestra(l, s, z, { larga, alta, telaio, margine: 0.13 });
      for (const k of [-1, 1]) sagoma(l, s + k * (larga / 2 + 0.13 + larga / 4), z, rettangolo(larga / 2, alta), { col: PERSIANA, d: 0.14 });
    }
    // frontone sopra una finestra: triangolo (tri = true) o arco ribassato, in rilievo
    function frontone(l, s, z, larga, tri) {
      const pts = tri ? [[-larga / 2, 0], [larga / 2, 0], [0, 0.75]] : [];
      if (!tri) for (let k = 0; k <= 8; k++) { const q = Math.PI * (k / 8); pts.push([(larga / 2) * Math.cos(q), 0.55 * Math.sin(q)]); }
      sagoma(l, s, z + 0.18, pts, { col: PIETRA, sp: 0.18, d: 0.12 });
      const [x, y] = l.p(s, 0.2);
      blocco(x, y, z, { lu: larga + 0.15, h: 0.2, lv: 0.32, ang: l.ang, col: PIETRA });
    }

    // muri sopra i vicini più bassi (dalla carta, come fa la mappa), 4 cm dentro il pezzo perché non tremolino col vicino.
    // k < 1 abbassa i muri insieme al tetto (falde basse, vedi faldeBasse)
    function timpani(e, col, k0 = 1) {
      const zg = gronda(t, e), g = giroW(e).p, X0 = 530, Y0 = 1290, v = [];
      const dentroG = (x, y) => {
        let d = false;
        for (let i = 0, j = g.length - 1; i < g.length; j = i++) {
          if ((g[i][1] > y) !== (g[j][1] > y) && x < ((g[j][0] - g[i][0]) * (y - g[i][1])) / (g[j][1] - g[i][1]) + g[i][0]) d = !d;
        }
        return d;
      };
      for (const tt of e.t || []) for (let j = 0; j + 1 < tt.length; j++) {
        let [xa, ya, ga, sa] = tt[j], [xb, yb, gb, sb] = tt[j + 1];
        const a0 = Math.max(ga - zMin, zg - 0.05), b0 = Math.max(gb - zMin, zg - 0.05);
        const a1 = Math.max(a0, zg + (sa - zMin - zg) * k0), b1 = Math.max(b0, zg + (sb - zMin - zg) * k0);
        if (a1 <= a0 + 0.02 && b1 <= b0 + 0.02) continue;
        const ll = Math.hypot(xb - xa, yb - ya) || 1, nx = -(yb - ya) / ll, ny = (xb - xa) / ll;
        const k = dentroG((xa + xb) / 2 + nx * 0.3, (ya + yb) / 2 + ny * 0.3) ? 0.04 : -0.04;
        xa += nx * k; ya += ny * k; xb += nx * k; yb += ny * k;
        v.push(xa - X0, a0, Y0 - ya, xb - X0, b0, Y0 - yb, xb - X0, b1, Y0 - yb, xa - X0, a0, Y0 - ya, xb - X0, b1, Y0 - yb, xa - X0, a1, Y0 - ya);
      }
      if (v.length) metti(triangoli(v), col, X0, Y0, 0, 0, LISCIO);
    }
    // le falde della carta, ma con le altezze moltiplicate per k (14/11/2026: la carta rifatta dà alla sala un tetto a padiglione
    // alto 5,2 m sopra la gronda; nella foto aerea 2023 è una copertura di lamiera quasi piatta)
    function faldeBasse(e, col, k) {
      const zg = gronda(t, e), X0 = 530, Y0 = 1290, v = [];
      for (const anelli of e.f || []) {
        const v2 = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
        const tr = THREE.ShapeUtils.triangulateShape(v2(anelli[0]), anelli.slice(1).map(v2));
        const tutti = anelli.flat();
        for (const t3 of tr) for (const q of t3) v.push(tutti[q][0] - X0, zg + tutti[q][2] * k, Y0 - tutti[q][1]);
      }
      if (v.length) metti(triangoli(v), col, X0, Y0, 0, 0, LISCIO);   // lamiera: colore pieno, senza righe di coppi né ghiaia
    }

    // =====================================================================================================
    // 1) IL CORPO DELLA FACCIATA
    const z0 = suolo(t, eF), zG = gronda(t, eF), H = zG - z0;
    const giro = giroW(eF).p;
    poligono(giro, z0 - 1.5, H + 1.5, INTONACO);
    const f = lato([537.5, 1267.6], [549.5, 1290.1]);                      // la facciata: da sud a nord, il fuori guarda a est
    const L = f.len;
    // quote sopra il suolo (stima dalla foto di fronte, scala presa sulla gronda)
    const Q_TERRA = 6.8, Q_P1 = 8.0, Q_P2 = 13.0, Q_CORN = 16.3, Q_P3 = 18.5;
    // campate: 4,6 m ai lati, 7,1 m in mezzo per l'ingresso
    const larghe = [4.6, 4.6, 7.1, 4.6, 4.6], tot = larghe.reduce((a, b) => a + b, 0);
    const bordi = [0];
    for (const w of larghe) bordi.push(bordi[bordi.length - 1] + (w * L) / tot);
    const centri = larghe.map((_, k) => (bordi[k] + bordi[k + 1]) / 2);

    // piano terra in pietra chiara a fasce, con la cornice sopra
    fascia(f, z0 - 1, { h: Q_TERRA + 1, sp: 0.22, col: PIETRA_SC, fin: { righe: 0.6 } });
    fascia(f, z0 + Q_TERRA, { h: 0.6, sp: 0.42, col: PIETRA });
    // gli archi del piano terra: in mezzo l'ingresso con le due colonne e il balcone, ai lati porte di legno e finestre
    centri.forEach((s, k) => {
      if (k === 2) {
        sagoma(f, s, z0 - 0.4, archetto(4.6, 6.4), { col: PIETRA, d: 0.24 });
        sagoma(f, s, z0 - 0.4, archetto(3.9, 6.0), { col: VETRO_PORTA, d: 0.3 });
        sagoma(f, s, z0 + 3.4, rettangolo(3.9, 0.25), { col: PIETRA, d: 0.34 });         // traversa sopra le porte a vetri
        for (const q of [-1, 1]) { const [x, y] = f.p(s + q * 2.75, 0.75); colonna(x, y, z0 - 0.3, { r: 0.33, h: 5.8, col: PIETRA }); }
        const [bx, by] = f.p(s, 0.75);
        blocco(bx, by, z0 + 5.5, { lu: 6.6, h: 0.45, lv: 1.5, ang: f.ang, col: PIETRA });   // il balcone sopra le colonne
        sagoma(f, s, z0 + 5.95, rettangolo(6.4, 0.95), { col: FERRO, d: 1.42 });            // ringhiera di ferro
      } else if (k === 1 || k === 3) {
        sagoma(f, s, z0 - 0.4, archetto(2.9, 5.6), { col: PIETRA, d: 0.24 });
        sagoma(f, s, z0 - 0.4, archetto(2.3, 5.2), { col: VETRO_PORTA, d: 0.28 });
        sagoma(f, s, z0 - 0.4, rettangolo(2.3, 3.7), { col: LEGNO, d: 0.31 });
      } else {
        sagoma(f, s, z0 - 0.4, archetto(3.0, 5.6), { col: PIETRA, d: 0.24 });
        sagoma(f, s, z0 - 0.4, archetto(2.4, 5.2), { col: VETRO_PORTA, d: 0.28 });
        sagoma(f, s, z0 - 0.4, rettangolo(2.4, 3.5), { col: LEGNO, d: 0.31 });
      }
    });
    // lesene giganti tra le campate (primo e secondo piano), con il capitello
    for (const k of [1, 2, 3, 4]) {
      const [x, y] = f.p(bordi[k], 0.14);
      blocco(x, y, z0 + Q_TERRA + 0.6, { lu: 0.8, h: Q_CORN - Q_TERRA - 0.6, lv: 0.28, ang: f.ang, col: PIETRA });
      const [cx, cy] = f.p(bordi[k], 0.2);
      blocco(cx, cy, z0 + Q_CORN - 0.45, { lu: 1.1, h: 0.35, lv: 0.4, ang: f.ang, col: PIETRA_SC });
    }
    // primo piano: finestre con i frontoni (triangolo e arco alternati), la porta-finestra sul balcone in mezzo
    centri.forEach((s, k) => {
      const largo = k === 2 ? 1.7 : 1.35, alto = k === 2 ? 3.3 : 2.9;
      conPersiane(f, s, z0 + Q_P1 - (k === 2 ? 0.6 : 0), largo, alto);
      frontone(f, s, z0 + Q_P1 - (k === 2 ? 0.6 : 0) + alto + 0.15, largo + 0.7, k !== 1 && k !== 3);
      if (k !== 2) {                                                        // balconcino di ferro
        const [x, y] = f.p(s, 0.35);
        blocco(x, y, z0 + Q_P1 - 0.3, { lu: largo + 0.9, h: 0.18, lv: 0.6, ang: f.ang, col: PIETRA });
        sagoma(f, s, z0 + Q_P1 - 0.12, rettangolo(largo + 0.8, 0.85), { col: FERRO, d: 0.62 });
      }
    });
    // secondo piano: finestre con la cornice dritta
    centri.forEach((s, k) => {
      const largo = k === 2 ? 1.45 : 1.25;
      conPersiane(f, s, z0 + Q_P2, largo, 2.25);
      const [x, y] = f.p(s, 0.15);
      blocco(x, y, z0 + Q_P2 + 2.4, { lu: largo + 0.6, h: 0.22, lv: 0.3, ang: f.ang, col: PIETRA });
    });
    // cornicione, piano sopra il cornicione, gronda
    fascia(f, z0 + Q_CORN, { h: 0.5, sp: 0.35, col: PIETRA });
    fascia(f, z0 + Q_CORN + 0.5, { h: 0.55, sp: 0.75, col: PIETRA });
    centri.forEach((s) => conPersiane(f, s, z0 + Q_P3, 1.15, 1.95));
    fascia(f, zG - 0.75, { h: 0.35, sp: 0.3, col: PIETRA });
    fascia(f, zG - 0.4, { h: 0.4, sp: 0.6, col: PIETRA });
    // cornici d'angolo (fasce verticali chiare ai due capi)
    for (const s of [0.3, L - 0.3]) { const [x, y] = f.p(s, 0.12); blocco(x, y, z0 + Q_TERRA + 0.6, { lu: 0.6, h: H - Q_TERRA - 1.4, lv: 0.24, ang: f.ang, col: PIETRA }); }

    // tetto a capanna, colmo parallelo alla facciata (foto aerea), con gli abbaini sulle due falde.
    // 14/11/2026: nella foto aerea il colmo del corpo centrale continua nel tetto dell'ala sud e finisce sulla sua punta (dedotto):
    // prima il tetto finiva con un timpano di intonaco che restava in vista sopra l'ala. Ora la capanna arriva fino a sA, il punto
    // del colmo sopra il mezzo dell'ala, dove si chiude dentro il tetto dell'ala (fatto più giù, con la punta proprio lì).
    const prof = 15.2, hT = 4.5, dColmo = -7.6;
    const alaSud = CON_ALI ? pezzoVicino(531.4, 1264.1) : null;
    const conAlaSud = alaSud && alaSud.d <= 3 && !alaSud.e.n && Math.abs(alaSud.e.g - alaSud.e.b - 23.2) <= 2;
    let sA = 0;
    if (conAlaSud) {
      const pp = pianta([[alaSud.e, alaSud.i]]);
      sA = Math.min(-2, (pp.cx - f.a[0]) * f.ux + (pp.cy - f.a[1]) * f.uy);
    }
    const [cx, cy] = f.p((L + sA) / 2, dColmo);
    capanna(cx, cy, zG, { lu: L - sA, lv: prof + 0.9, h: hT, col: TETTO, colTimpano: INTONACO, ang: f.ang });
    const retro = lato(f.p(L, -prof), f.p(0, -prof));                       // il lato verso la sala: il fuori guarda a ovest
    for (const [l, ss] of [[f, centri], [retro, [0.2, 0.4, 0.6, 0.8].map((q) => q * L)]]) {
      for (const s of ss) {
        const dentro = 1.6, larga = 1.4, alta = 1.7, pr = 2.2;
        const zr = zG + (hT * (dentro + 0.45)) / (prof / 2 + 0.45);
        const [ax, ay] = l.p(s, -dentro - pr / 2);
        blocco(ax, ay, zr - 0.4, { lu: larga, h: alta + 0.4, lv: pr, ang: l.ang, col: INTONACO });
        capanna(ax, ay, zr + alta, { lu: pr + 0.2, lv: larga + 0.3, h: 0.7, col: TETTO, colTimpano: INTONACO, ang: l.ang + Math.PI / 2 });
        const lf = lato(l.p(0, -dentro), l.p(l.len, -dentro));
        finestra(lf, s, zr + 0.15, { larga: larga - 0.55, alta: alta - 0.5, telaio: PIETRA, margine: 0.1 });
      }
    }
    // comignoli (stima)
    for (const s of [3.5, L - 3.5]) { const [x, y] = f.p(s, -7.6); blocco(x, y, zG + hT - 1.2, { lu: 0.8, h: 2.2, lv: 0.6, ang: f.ang, col: INTONACO_SC }); }

    // =====================================================================================================
    // 1b) LE DUE ALI LATERALI. it.wikipedia (13/11/2026): l'edificio del teatro ha "due ali laterali aggettanti che ospitano
    //     locali commerciali" e il teatro è la parte centrale; intonaco chiaro su tutti i lati. Nelle foto la facciata delle ali è la
    //     stessa del corpo centrale. Qui: stesse quote, archi dei negozi al piano terra, stesse finestre; tetto dell'ala sud a
    //     padiglione (foto aerea), dell'ala nord con le falde della carta (coppi più rossi nella foto aerea). CON_ALI = false le
    //     lascia come le disegna la mappa.
    function facciataAla(l, a0, aG, ricca) {
      const n = Math.max(1, Math.round(l.len / 4.3)), P = l.len / n;
      if (ricca) {
        fascia(l, a0 - 1, { h: Q_TERRA + 1, sp: 0.22, col: PIETRA_SC, fin: { righe: 0.6 } });
        fascia(l, a0 + Q_TERRA, { h: 0.6, sp: 0.42, col: PIETRA });
        fascia(l, a0 + Q_CORN, { h: 0.5, sp: 0.35, col: PIETRA });
        fascia(l, a0 + Q_CORN + 0.5, { h: 0.55, sp: 0.75, col: PIETRA });
        for (const s of [0.3, l.len - 0.3]) { const [x, y] = l.p(s, 0.12); blocco(x, y, a0 + Q_TERRA + 0.6, { lu: 0.6, h: aG - a0 - Q_TERRA - 1.4, lv: 0.24, ang: l.ang, col: PIETRA }); }
      } else fascia(l, a0 + Q_CORN + 0.2, { h: 0.45, sp: 0.3, col: PIETRA });
      fascia(l, aG - 0.75, { h: 0.35, sp: 0.3, col: PIETRA });
      fascia(l, aG - 0.4, { h: 0.4, sp: 0.6, col: PIETRA });
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) * P;
        if (ricca && P > 3.2) {                                             // negozi ad arco al piano terra
          sagoma(l, s, a0 - 0.4, archetto(Math.min(3.0, P - 1.2), 5.6), { col: PIETRA, d: 0.24 });
          sagoma(l, s, a0 - 0.4, archetto(Math.min(2.4, P - 1.8), 5.2), { col: VETRO_PORTA, d: 0.28 });
        } else finestra(l, s, a0 + 1.6, { larga: 1.2, alta: 2.4, telaio: PIETRA, margine: 0.12 });
        conPersiane(l, s, a0 + Q_P1, 1.3, 2.8);
        if (ricca) frontone(l, s, a0 + Q_P1 + 2.95, 2.0, k % 2 === 0);
        conPersiane(l, s, a0 + Q_P2, 1.25, 2.25);
        conPersiane(l, s, a0 + Q_P3, 1.15, 1.95);
      }
    }
    if (CON_ALI) {
      for (const [x, y, tipo] of [[531.4, 1264.1, 'sud'], [548.6, 1311.2, 'nord']]) {
        const p = pezzoVicino(x, y);
        if (!p || p.d > 3 || p.e.n || Math.abs(p.e.g - p.e.b - 23.2) > 2) continue;
        nascosti.add(p.i);
        const e = p.e, a0 = suolo(t, e), aG = gronda(t, e), { p: g, w } = giroW(e);
        poligono(g, a0 - 1.5, aG - a0 + 1.5, INTONACO);
        cornice(g, a0 - 1.5, 2.0, 0.06, PIETRA_SC);
        g.forEach((q, k) => {
          const l = lato(q, g[(k + 1) % g.length]);
          if (w[k] !== '1' || l.len < 3.5) return;
          facciataAla(l, a0, aG, l.nx * f.nx + l.ny * f.ny > -0.5);         // i lati verso ovest (cortili, retro): più semplici
        });
        if (tipo === 'sud') {
          // falde dai lati (con 40 cm di sporgenza) alla punta, che sta sul colmo del corpo centrale e 5 cm più su
          const [px, py] = f.p(sA, dColmo), zP = zG + hT + 0.05, X0 = 530, Y0 = 1290, v = [];
          const bordo = allarga(g, 0.4);
          for (let k = 0; k < bordo.length; k++) {
            const [ax, ay] = bordo[k], [bx, by] = bordo[(k + 1) % bordo.length];
            v.push(ax - X0, aG + 0.02, Y0 - ay, bx - X0, aG + 0.02, Y0 - by, px - X0, zP, Y0 - py);
          }
          metti(triangoli(v), TETTO, X0, Y0, 0, 0);
        } else {
          falde(e, TETTO_NORD);
          timpani(e, INTONACO);
        }
      }
    }

    // =====================================================================================================
    // 2) LA SALA, dietro: si vede solo il lato verso nord (stima: intonaco chiaro, finestroni alti, tetto chiaro della carta)
    if (!conSala) return;
    const e = sala.e, s0 = suolo(t, e), sG = gronda(t, e), { p: gs, w } = giroW(e);
    poligono(gs, s0 - 1.5, sG - s0 + 1.5, SALA);
    cornice(gs, sG - 0.6, 0.6, 0.4, PIETRA);
    cornice(gs, s0 - 1.5, 2.6, 0.08, PIETRA_SC);
    faldeBasse(e, TETTO_SALA, 0.3);
    timpani(e, SALA, 0.3);
    // finestroni ad arco sui lati esterni lunghi, finestrelle tonde sopra (stima)
    gs.forEach((q, k) => {
      const l = lato(q, gs[(k + 1) % gs.length]);
      if (w[k] !== '1' || l.len < 3.5) return;
      const n = Math.max(1, Math.round(l.len / 4));
      for (let i = 0; i < n; i++) {
        const s = ((i + 0.5) * l.len) / n;
        finestra(l, s, s0 + 4.5, { larga: 1.5, alta: 5.0, arco: true, telaio: PIETRA, margine: 0.2 });
        finestra(l, s, s0 + 1.2, { larga: 1.2, alta: 1.8, telaio: PIETRA, margine: 0.14 });
      }
    });
  },
};
