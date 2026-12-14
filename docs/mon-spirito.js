// Chiesa dello Spirito Santo, Via Porta Palatina, davanti a Via Cappel Verde. Bernardino Quadri dal 1662; Giovanni Battista Feroggio
// la rifà dentro nel 1764-1767; campanile di Carlo di Castellamonte del 1629; facciata ritoccata nel 1891; rifatta dopo la bomba del 1943.
// Sta subito dietro il Corpus Domini (web/mon-corpus.js): i due muri si toccano, ma nessun pezzo è in comune.
//
// COSA SI COSTRUISCE: i tre pezzi della carta (corpo della chiesa con il buco ottagonale, tamburo "SPIRITO SANTO", campanile),
// nascosti e rifatti: corpo con il tetto di coppi calcolato dalla carta, facciata a due ordini su Via Porta Palatina, tamburo,
// cupola a otto spicchi coperta di coppi con le costole chiare, lanterna, campanile.
//
// MISURE (tutte le fonti in ricerca/misure/spirito.md)
// Verificate: pianta e gronde: corpo 20,2 m, tamburo ottagonale circa 12 x 12 m con gronda 25,0 m, campanile 4,1 x 4,7 m con gronda
//   43,1 m (carta tecnica del Comune, 13/11/2026). Pianta a croce greca, navata unica, presbiterio profondo, abside semicircolare;
//   facciata neoclassica a due piani con quattro lesene a coppie per piano, portale con architrave e piccolo baldacchino di pietra con il
//   crocifisso, finestrone nel secondo piano, timpano con una cornice vuota; cupola ellittica divisa in otto spicchi con aperture ovali e un
//   cupolino in cima (it.wikipedia "Chiesa dello Spirito Santo (Torino)", 13/11/2026).
// Dedotte: la facciata guarda a est-sud-est su Via Porta Palatina (OpenStreetMap nel progetto, foto di Commons, pianta del Touring Club);
//   la cupola è coperta di coppi con otto costole chiare e la lanterna è chiara (foto aerea 2023 del Comune, 25 cm per pixel);
//   il campanile ha il tetto a piramide con quattro spigoli (stessa foto aerea).
// Stima (dalle foto di Commons 3155TorinoSpiritoSanto, Chiesa_Santo_Spirito-Torino, Turin_mars_2015_-_2/-3/-4): tutte le quote della
//   facciata (primo ordine fino a 14 m, secondo fino a 20,3 m, timpano fino a 23 m), gradini e cancellata, altezza della cupola (4,1 m sopra
//   il tamburo), lanterna e cupolino, finestre del tamburo, forma del campanile sopra il tetto, retro e fianchi (nessuna foto).
import { suolo, gronda } from './mon-comuni.js';

const OCRA = '#dcc594', OCRA_SC = '#cdb383', BIANCO = '#e8e4d9', BIANCO_SC = '#d3cec2', PIETRA = '#b9b4a8', COPPI = '#a5624a',
  COSTOLA = '#d9d5ca', PIOMBO = '#8d9397', VERDE_PORTA = '#4e6a58', BUIO = '#3a3638', FERRO = '#2e2f33', TARGA = '#efece4',
  SCRITTA = '#8e897e', SIEPE = '#4f6b3c', VASO = '#8a6a55';

export default {
  nome: 'Spirito Santo',
  costruisci(t) {
    const { pezzoVicino, anello, giro, nascosti, lato, lati, poligono, allarga, cornice, fascia, sagoma, archetto, rettangolo, disco,
      lesene, blocco, metti, tornio, triangoli, falde, LISCIO } = t;

    const tamb = pezzoVicino(414.8, 1698.8), corpo = pezzoVicino(414.6, 1701.7), camp = pezzoVicino(411.9, 1708.8);
    if (!tamb || tamb.d > 1.5 || tamb.e.n !== 'SPIRITO SANTO') return false;
    if (corpo.d > 1.5 || corpo.e.d !== 'chiesa' || corpo.e.r.length < 2 || corpo.i === tamb.i) return false;
    if (camp.d > 1.5 || camp.e.d !== 'campanile') return false;
    for (const p of [tamb, corpo, camp]) nascosti.add(p.i);

    const z0 = suolo(t, corpo.e), zG = gronda(t, corpo.e), zD = gronda(t, tamb.e), zK = gronda(t, camp.e);

    // ---------- attrezzi di questo file
    // superficie di triangoli in coordinate della mappa ([x, y, z]); la faccia guarda via dal punto "dentro" (le normali giuste
    // tengono pulita l'ombra: lezione dell'Egizio). fin = null: righe di coppi; LISCIO: colore pieno.
    const X0 = 415, Y0 = 1700;
    function superficie(terne, col, dentro, fin = null) {
      const v = [];
      for (const [p, q, r] of terne) {
        const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], wx = r[0] - p[0], wy = r[1] - p[1], wz = r[2] - p[2];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
        const c = dentro(p);
        const giusto = nx * (p[0] - c[0]) + ny * (p[1] - c[1]) + nz * (p[2] - c[2]) >= 0;
        for (const s of giusto ? [p, q, r] : [p, r, q]) v.push(s[0] - X0, s[2], Y0 - s[1]);
      }
      if (v.length) metti(triangoli(v), col, X0, Y0, 0, 0, fin);
    }
    const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
    const vicino = (punti, x, y) => punti.reduce((m, p) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(m[0] - x, m[1] - y) ? p : m));

    // ---------- il corpo della chiesa: la pianta della carta (con l'abside a ovest), intonaco ocra, cornicione
    const pc = anello(corpo.e);
    const giroC = giro(pc);
    poligono(giroC, z0 - 1.5, zG - 0.3 - (z0 - 1.5), OCRA_SC, LISCIO);
    cornice(giroC, z0 - 1.5, 2.0, 0.06, PIETRA);
    cornice(giroC, zG - 0.75, 0.45, 0.25, BIANCO_SC);
    falde(corpo.e, COPPI, zG);
    poligono(giroC, zG - 0.3, 0.06, '#9c604a', LISCIO);       // dove le falde della carta non arrivano: tetto piano di coppi
    // muri esterni dei fianchi (verso il cortile a nord e sopra i palazzi bassi): finestroni ad arco (stima, nessuna foto)
    {
      let area = 0;
      pc.forEach((q, k) => { const r = pc[(k + 1) % pc.length]; area += q[0] * r[1] - r[0] * q[1]; });
      const fuoriDestra = area > 0;          // anello antiorario: il fuori sta a destra di chi lo percorre
      pc.forEach((q, k) => {
        const r = pc[(k + 1) % pc.length];
        if (corpo.e.w[0][k] !== '1') return;
        const l = fuoriDestra ? lato(q, r) : lato(r, q);
        const [mx, my] = l.p(l.len / 2);
        if (l.len < 2.6 || mx > 421) return;  // la facciata si fa a parte
        sagoma(l, l.len / 2, z0 + 12.4, archetto(1.7, 3.6), { col: BIANCO_SC, d: 0.06 });
        sagoma(l, l.len / 2, z0 + 12.6, archetto(1.25, 3.2), { col: '#3a4250', d: 0.1 });
      });
    }

    // ---------- la facciata su Via Porta Palatina (verso est-sud-est). s = 0 all'angolo sud; m = metà
    const A = vicino(pc, 422.8, 1686.6), B = vicino(pc, 428.8, 1697.2);
    const F = lato(A, B), L = F.len, m = L / 2;
    const D = 0.4;                                                     // la faccia della facciata, davanti al muro della carta
    const lastra = (da, a, z, h, d0, d1, col, fin = LISCIO) => {
      const [x, y] = F.p((da + a) / 2, (d0 + d1) / 2);
      blocco(x, y, z, { lu: a - da, h, lv: d1 - d0, ang: F.ang, col, fin });
    };
    // quote sopra il suolo (stima dalle foto): piano dei gradini, fine del primo ordine, del secondo, punta del timpano
    const Q0 = 0.9, Q1 = 14.0, Q2 = 20.3, QT = 23.0, WU = 10.0;
    lastra(0, L, z0 - 1, Q1 - 0.7 + 1, -0.5, D, OCRA);
    lastra(m - WU / 2, m + WU / 2, z0 + Q1 - 0.8, Q2 - Q1 + 0.8, -0.5, D, OCRA);
    // zoccolo di pietra
    lastra(0, L, z0 - 1, Q0 + 1.15, -0.5, D + 0.12, PIETRA, { conci: 0.55 });

    // primo ordine: lesene a coppie con capitelli corinzi (Wikipedia), piedistalli
    const SL = [0.75, 2.2, L - 2.2, L - 0.75];
    for (const s of SL) {
      lastra(s - 0.65, s + 0.65, z0 + Q0, 1.15, D, D + 0.3, PIETRA);
      lesene(F, z0 + Q0 + 1.15, { da: s, a: s, n: 1, larga: 1.0, alta: 9.95, sp: D + 0.2, col: BIANCO });
      lastra(s - 0.68, s + 0.68, z0 + 11.25, 0.75, D, D + 0.32, BIANCO);       // capitello
      lastra(s - 0.55, s + 0.55, z0 + 11.05, 0.2, D, D + 0.26, BIANCO_SC);
    }
    // trabeazione: architrave, fregio, cornicione che sporge
    lastra(0, L, z0 + 12.0, 0.5, D, D + 0.3, BIANCO);
    lastra(0, L, z0 + 12.5, 0.8, D, D + 0.12, OCRA);
    lastra(-0.15, L + 0.15, z0 + 13.3, 0.25, D, D + 0.45, BIANCO);
    lastra(-0.3, L + 0.3, z0 + 13.55, 0.45, D, D + 0.75, BIANCO);
    // portale: cornice di pietra, porta verde, fregio con le rosette, baldacchino di pietra, crocifisso
    sagoma(F, m, z0 + Q0, rettangolo(3.3, 5.3), { col: BIANCO_SC, d: D, sp: 0.14 });
    sagoma(F, m, z0 + Q0, rettangolo(2.3, 4.6), { col: VERDE_PORTA, d: D + 0.16 });
    sagoma(F, m, z0 + Q0, rettangolo(0.06, 4.6), { col: '#34463b', d: D + 0.17 });
    sagoma(F, m, z0 + Q0 + 5.3, rettangolo(3.5, 0.75), { col: BIANCO, d: D, sp: 0.2 });
    for (const k of [-1.2, -0.4, 0.4, 1.2]) disco(F, m + k, z0 + Q0 + 5.68, { r: 0.18, col: BIANCO_SC, d: D + 0.22, tratti: 6 });
    lastra(m - 2.1, m + 2.1, z0 + Q0 + 6.05, 0.4, D, D + 0.85, BIANCO);       // il baldacchino
    sagoma(F, m, z0 + Q0 + 6.45, [[-1.7, 0], [1.7, 0], [0, 0.35]], { col: BIANCO_SC, d: D + 0.2, sp: 0.4 });
    sagoma(F, m, z0 + Q0 + 6.9, rettangolo(0.16, 1.4), { col: BIANCO_SC, d: D + 0.1, sp: 0.1 });   // il crocifisso
    sagoma(F, m, z0 + Q0 + 7.85, rettangolo(0.8, 0.14), { col: BIANCO_SC, d: D + 0.1, sp: 0.1 });
    // la lapide con l'iscrizione e il festone sotto
    sagoma(F, m, z0 + 9.3, rettangolo(3.1, 1.75), { col: BIANCO_SC, d: D, sp: 0.1 });
    sagoma(F, m, z0 + 9.45, rettangolo(2.75, 1.45), { col: TARGA, d: D + 0.12 });
    for (let k = 0; k < 5; k++) sagoma(F, m, z0 + 9.65 + k * 0.24, rettangolo(k % 2 ? 2.2 : 2.45, 0.07), { col: SCRITTA, d: D + 0.13 });
    sagoma(F, m, z0 + 8.95, [[-1.4, 0.35], [-0.7, 0.05], [0, 0], [0.7, 0.05], [1.4, 0.35], [0.7, 0.18], [0, 0.15], [-0.7, 0.18]], { col: BIANCO_SC, d: D + 0.06, sp: 0.08 });

    // secondo ordine: basamento, quattro lesene (scanalate, con il lambello: Wikipedia), finestrone ovale con la cornice ad arco
    lastra(m - WU / 2 - 0.1, m + WU / 2 + 0.1, z0 + Q1, 0.8, D, D + 0.18, BIANCO_SC);
    for (const u of [-4.45, -2.25, 2.25, 4.45]) {
      lesene(F, z0 + Q1 + 0.8, { da: m + u, a: m + u, n: 1, larga: 0.9, alta: 4.3, sp: D + 0.18, col: BIANCO });
      for (const k of [-0.22, 0, 0.22]) sagoma(F, m + u + k, z0 + Q1 + 1.2, rettangolo(0.07, 3.4), { col: BIANCO_SC, d: D + 0.19 }); // scanalature
      lastra(m + u - 0.6, m + u + 0.6, z0 + Q1 + 5.1, 0.5, D, D + 0.28, BIANCO);
    }
    // Ritocco del 21/11/2026: il finestrone è OVALE, più alto che largo (verificato sulla foto di Gabinio "Chiesa dello Spirito
    // Santo, la facciata vista da Via Cappel Verde", Commons: circa 1 a 1,27; anche Wikipedia dice "ovale"). Prima era tondo.
    {
      const ovaleF = (rx, ry) => { const p = []; for (let k = 0; k < 20; k++) { const q = (k / 20) * 2 * Math.PI; p.push([rx * Math.cos(q), ry * Math.sin(q)]); } return p; };
      sagoma(F, m, z0 + 17.1, ovaleF(1.4, 1.75), { col: BIANCO, d: D, sp: 0.15 });
      sagoma(F, m, z0 + 17.1, ovaleF(1.08, 1.37), { col: '#323a47', d: D + 0.17 });
    }
    sagoma(F, m, z0 + 17.08, rettangolo(2.16, 0.07), { col: '#6d747d', d: D + 0.18 });
    sagoma(F, m, z0 + 15.73, rettangolo(0.07, 2.74), { col: '#6d747d', d: D + 0.18 });
    {
      const arco = [];
      for (let k = 0; k <= 10; k++) { const q = (k / 10) * Math.PI; arco.push([2.25 * Math.cos(q), 2.0 * Math.sin(q)]); }
      const dentroArco = arco.slice().reverse().map(([u, h]) => [u * 0.86, h * 0.8]);
      sagoma(F, m, z0 + 17.4, [...arco, ...dentroArco], { col: BIANCO, d: D, sp: 0.3 });   // la cornice ad arco sopra il finestrone
    }
    // trabeazione e timpano
    lastra(m - WU / 2 - 0.1, m + WU / 2 + 0.1, z0 + Q2 - 1.0, 0.45, D, D + 0.25, BIANCO);
    lastra(m - WU / 2 - 0.1, m + WU / 2 + 0.1, z0 + Q2 - 0.55, 0.3, D, D + 0.12, OCRA);
    lastra(m - WU / 2 - 0.35, m + WU / 2 + 0.35, z0 + Q2 - 0.25, 0.35, D, D + 0.6, BIANCO);
    const WT = WU + 0.7, HT = QT - Q2;
    sagoma(F, m, z0 + Q2 + 0.1, [[-WT / 2 + 0.3, 0], [WT / 2 - 0.3, 0], [0, HT - 0.3]], { col: OCRA, d: -0.5, sp: D + 0.5 });
    sagoma(F, m, z0 + Q2 + 0.05, [[-WT / 2, 0], [0, HT], [WT / 2, 0], [WT / 2 - 0.75, 0], [0, HT - 0.55], [-WT / 2 + 0.75, 0]],
      { col: BIANCO, d: -0.2, sp: D + 0.8 });
    sagoma(F, m, z0 + Q2 + 0.75, rettangolo(1.9, 0.95), { col: BIANCO_SC, d: D, sp: 0.1 });   // la cornice oggi vuota
    sagoma(F, m, z0 + Q2 + 0.88, rettangolo(1.55, 0.68), { col: OCRA, d: D + 0.11 });
    {
      const [x, y] = F.p(m, 0);
      metti(tornio([[0.32, 0], [0.32, 0.35], [0.22, 0.4], [0.24, 0.62], [0.001, 0.8]], 6), BIANCO, x, y, z0 + QT - 0.15, 0, LISCIO);
      blocco(x, y, z0 + QT + 0.6, { lu: 0.12, h: 1.6, lv: 0.12, ang: F.ang, col: FERRO });
      blocco(x, y, z0 + QT + 1.6, { lu: 0.8, h: 0.1, lv: 0.12, ang: F.ang, col: FERRO });
    }

    // dietro la facciata: il tetto a capanna della prima campata, con il colmo appena sotto la punta del timpano (stima),
    // così da dietro il timpano non resta una lastra sola sopra il tetto
    {
      const [x, y] = F.p(m, -3.7);
      t.capanna(x, y, zG + 0.02, { lu: 6.6, lv: WU + 0.6, h: z0 + QT - 0.3 - (zG + 0.02), col: COPPI, colTimpano: OCRA_SC, ang: Math.atan2(F.ny, F.nx) });
    }
    // gradini, sagrato e cancellata di ferro (foto), due alberelli nei vasi accanto al portale
    for (let k = 0; k < 5; k++) lastra(0.3, L - 0.3, z0 - 1, 1 + Q0 - 0.18 * k, D, D + 1.0 + 0.55 * k, k % 2 ? '#c4bfb4' : '#b9b4a9');
    {
      const dc = D + 3.35, hc = 1.35;
      lastra(0.2, L - 0.2, z0 + hc - 0.08, 0.08, dc - 0.03, dc + 0.03, FERRO);
      lastra(0.2, L - 0.2, z0 + 0.12, 0.07, dc - 0.03, dc + 0.03, FERRO);
      const n = 30;
      for (let k = 0; k <= n; k++) {
        const s = 0.25 + (k * (L - 0.5)) / n;
        lastra(s - 0.025, s + 0.025, z0 - 0.2, hc + 0.2 + (k % 5 === 0 ? 0.2 : 0), dc - 0.025, dc + 0.025, FERRO);
      }
    }
    for (const s of [2.0, L - 2.0]) {
      const [x, y] = F.p(s, D + 0.6);
      metti(tornio([[0.32, 0], [0.38, 0.55], [0.001, 0.56]], 6), VASO, x, y, z0 + Q0, 0, LISCIO);
      metti(tornio([[0.45, 0], [0.38, 0.6], [0.001, 2.0]], 6), SIEPE, x, y, z0 + Q0 + 0.5, 0, LISCIO);
    }

    // ---------- il tamburo ottagonale (pianta della carta): intonaco, lesene sugli spigoli, finestre ovali, cornicione
    const ott = giro(anello(tamb.e));
    const no = ott.length;
    let ox = 0, oy = 0;
    for (const [x, y] of ott) { ox += x; oy += y; }
    ox /= no; oy /= no;
    poligono(ott, z0 - 1.5, zD - 0.7 - (z0 - 1.5), OCRA, LISCIO);
    cornice(ott, zD - 0.75, 0.35, 0.18, BIANCO_SC);
    cornice(ott, zD - 0.4, 0.45, 0.45, BIANCO);
    for (const l of lati(ott)) {
      for (const s of [0.3, l.len - 0.3]) {
        const [x, y] = l.p(s, 0.07);
        blocco(x, y, zG - 0.5, { lu: 0.6, h: zD - zG - 0.25, lv: 0.14, ang: l.ang, col: BIANCO });
      }
      // finestra ovale (le "aperture ovali" degli spicchi: dentro si vedono, fuori la posizione è stima)
      const ovale = (rx, ry) => { const p = []; for (let k = 0; k < 12; k++) { const q = (k / 12) * 2 * Math.PI; p.push([rx * Math.cos(q), ry * Math.sin(q)]); } return p; };
      sagoma(l, l.len / 2, zG + 2.3, ovale(0.75, 1.0), { col: BIANCO, d: 0.05, sp: 0.06 });
      sagoma(l, l.len / 2, zG + 2.3, ovale(0.5, 0.75), { col: '#353d4a', d: 0.13 });
    }

    // ---------- la cupola: otto spicchi di coppi che salgono curvi dai vertici della carta (ellittica come il tamburo), costole chiare
    let rMedio = 0;
    for (const [x, y] of ott) rMedio += Math.hypot(x - ox, y - oy);
    rMedio /= no;
    const RL = 1.6;                                                    // raggio della lanterna (foto aerea: circa 3,4 m di diametro)
    const PROF = [[0, 1.0], [1.5, 0.87], [2.75, 0.7], [3.6, 0.5], [4.1, (RL + 0.2) / rMedio]];   // [quota, frazione del raggio]: stima
    const zC = zD + 0.05;
    const punto = (k, j, piu = 0) => {
      const [h, f] = PROF[j];
      const [x, y] = ott[k % no];
      return [ox + (x - ox) * f, oy + (y - oy) * f, zC + h + piu];
    };
    const asse = (p) => [ox, oy, p[2] - 0.5];
    const spicchi = [];
    for (let k = 0; k < no; k++) for (let j = 0; j + 1 < PROF.length; j++) spicchi.push(...quad(punto(k, j), punto(k + 1, j), punto(k + 1, j + 1), punto(k, j + 1)));
    superficie(spicchi, COPPI, asse);
    // costole: un piccolo colmo chiaro su ogni spigolo
    const costole = [];
    for (let k = 0; k < no; k++) {
      for (let j = 0; j + 1 < PROF.length; j++) {
        const a = punto(k, j), b = punto(k, j + 1);
        const [xa, ya] = [a[0] - ox, a[1] - oy], la = Math.hypot(xa, ya) || 1;
        const tx = -ya / la * 0.16, ty = xa / la * 0.16;                 // di lato, lungo il giro
        const ca = [a[0] + xa / la * 0.04, a[1] + ya / la * 0.04, a[2] + 0.14], cb = [b[0] + (b[0] - ox) / la * 0.04, b[1] + (b[1] - oy) / la * 0.04, b[2] + 0.14];
        costole.push(...quad([a[0] - tx, a[1] - ty, a[2]], [b[0] - tx, b[1] - ty, b[2]], cb, ca));
        costole.push(...quad([b[0] + tx, b[1] + ty, b[2]], [a[0] + tx, a[1] + ty, a[2]], ca, cb));
      }
    }
    superficie(costole, COSTOLA, asse, LISCIO);

    // ---------- lanterna: collare, tamburino con sei finestrelle ad arco, cornice, cupolino di piombo, palla e croce
    const zL = zC + PROF[PROF.length - 1][0] - 0.1;
    metti(tornio([[RL + 0.35, 0], [RL + 0.35, 0.35], [RL + 0.05, 0.45]], 12), BIANCO, ox, oy, zL, 0, LISCIO);
    metti(tornio([[RL, 0], [RL, 2.3]], 12), BIANCO_SC, ox, oy, zL + 0.4, 0, LISCIO);
    for (let k = 0; k < 6; k++) {
      const q = (k / 6) * 2 * Math.PI + 0.3;
      const l = lato([ox + RL * Math.cos(q - 0.05), oy + RL * Math.sin(q - 0.05)], [ox + RL * Math.cos(q + 0.05), oy + RL * Math.sin(q + 0.05)]);
      sagoma(l, l.len / 2, zL + 0.8, archetto(0.7, 1.5), { col: BUIO, d: 0.06 });
    }
    metti(tornio([[RL, 0], [RL + 0.28, 0.15], [RL + 0.28, 0.42], [RL - 0.1, 0.48]], 12), BIANCO, ox, oy, zL + 2.7, 0, LISCIO);
    metti(tornio([[RL - 0.1, 0], [RL - 0.3, 0.45], [1.0, 0.95], [0.4, 1.25], [0.15, 1.32]], 12), PIOMBO, ox, oy, zL + 3.15, 0, LISCIO);
    metti(tornio([[0.12, 0], [0.24, 0.12], [0.24, 0.3], [0.001, 0.48]], 6), BIANCO, ox, oy, zL + 4.42, 0, LISCIO);
    {
      const zc = zL + 4.85;
      blocco(ox, oy, zc, { lu: 0.1, h: 1.4, lv: 0.1, ang: F.ang, col: FERRO });
      blocco(ox, oy, zc + 0.85, { lu: 0.7, h: 0.09, lv: 0.1, ang: F.ang, col: FERRO });
    }

    // ---------- il campanile (1629): pianta della carta, intonaco come la facciata, lesene d'angolo, cella con un arco per lato,
    // cornicione, tetto a piramide di coppi con gli spigoli chiari (foto aerea), palla in cima
    const pk = giro(anello(camp.e));
    let kx = 0, ky = 0;
    for (const [x, y] of pk) { kx += x; ky += y; }
    kx /= pk.length; ky /= pk.length;
    poligono(pk, z0 - 1, zK - 0.8 - (z0 - 1), OCRA, LISCIO);
    cornice(pk, zG + 0.6, 0.35, 0.12, BIANCO_SC);
    cornice(pk, zK - 14.5, 0.3, 0.1, BIANCO_SC);
    cornice(pk, zK - 7.4, 0.5, 0.18, BIANCO);
    cornice(pk, zK - 1.2, 0.45, 0.16, BIANCO_SC);
    cornice(pk, zK - 0.8, 0.6, 0.42, BIANCO);
    for (const l of lati(pk)) {
      const mm = l.len / 2;
      for (const s of [0.32, l.len - 0.32]) {
        const [x, y] = l.p(s, 0.06);
        blocco(x, y, zG + 0.95, { lu: 0.64, h: zK - 1.2 - zG - 0.95, lv: 0.12, ang: l.ang, col: BIANCO });
      }
      // cella campanaria
      sagoma(l, mm, zK - 6.9, archetto(2.05, 4.3), { col: BIANCO, d: 0.05, sp: 0.06 });
      sagoma(l, mm, zK - 6.75, archetto(1.5, 3.85), { col: BUIO, d: 0.12 });
      sagoma(l, mm, zK - 6.9, rettangolo(1.7, 0.85), { col: BIANCO_SC, d: 0.14, sp: 0.1 });   // il parapetto
      // finestrelle del fusto (stima)
      for (const z of [zG + 3.0, zK - 12.0]) {
        sagoma(l, mm, z - 0.12, rettangolo(0.85, 1.75), { col: BIANCO_SC, d: 0.05 });
        sagoma(l, mm, z, rettangolo(0.55, 1.5), { col: '#3a4250', d: 0.08 });
      }
    }
    {
      const base = allarga(pk, 0.32), zT = zK - 0.2, hT = 2.4, cima = [kx, ky, zT + hT];
      const falda = [];
      for (let k = 0; k < base.length; k++) {
        const a = base[k], b = base[(k + 1) % base.length];
        falda.push([[a[0], a[1], zT], [b[0], b[1], zT], cima]);
      }
      superficie(falda, COPPI, () => [kx, ky, zT - 1]);
      const spigoli = [];
      for (const a of base) {
        const dx = a[0] - kx, dy = a[1] - ky, ll = Math.hypot(dx, dy) || 1, tx = -dy / ll * 0.12, ty = dx / ll * 0.12;
        const p0 = [a[0], a[1], zT + 0.05], p1 = [kx, ky, cima[2] + 0.05];
        spigoli.push(...quad([p0[0] - tx, p0[1] - ty, p0[2]], [p1[0], p1[1], p1[2] - 0.05], [p1[0], p1[1], p1[2] + 0.05], [p0[0], p0[1], p0[2] + 0.12]));
        spigoli.push(...quad([p0[0] + tx, p0[1] + ty, p0[2]], [p0[0], p0[1], p0[2] + 0.12], [p1[0], p1[1], p1[2] + 0.05], [p1[0], p1[1], p1[2] - 0.05]));
      }
      superficie(spigoli, COSTOLA, () => [kx, ky, zT - 1], LISCIO);
      metti(tornio([[0.18, 0], [0.3, 0.15], [0.3, 0.38], [0.001, 0.55]], 6), BIANCO, kx, ky, cima[2] - 0.1, 0, LISCIO);
      blocco(kx, ky, cima[2] + 0.4, { lu: 0.08, h: 1.0, lv: 0.08, ang: F.ang, col: FERRO });
    }
  },
};
