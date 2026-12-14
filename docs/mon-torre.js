// Torre Littoria (Grattacielo Reale Mutua), Armando Melis de Villa, 1934.
// Un corpo basso con l'angolo curvo su Via Viotti e Via Battisti, e sopra la torre sottile: mattone rosso, fasce chiare,
// i terrazzi tondi uno sull'altro in un angolo, una striscia di vetri sul vano scale, la torretta con la campana, l'antenna.
//
// MISURE (tutte le fonti in ricerca/misure/torre.md)
// Verificato: pianta e gronde dei quattro pezzi: torre 76,2 m, torretta 85,4 m, corpo basso 40,8 m, pezzo sud 11,1 m (carta tecnica);
//   87 m al tetto, 109 m con l'antenna, basamento di 9 piani lungo Via Viotti, fasce di mattone rosso e modanature chiare,
//   terrazzi angolari a est (it.wikipedia "Torre Littoria (Torino)", 07/11/2026).
// Dedotto: il pezzo da 40,8 m è il basamento di 9 piani (è lungo Via Viotti fino a Via Battisti); il pezzo piccolo da 85,4 m è la
//   torretta (sta dove le foto mettono la torretta e la carta ne dà la misura); i terrazzi stanno all'angolo nord-est
//   (confronto delle foto da Piazza Castello, Piazza Carignano e da est); il raggio dell'angolo curvo, 5,3 m, viene dai vertici della carta.
// Stima (a occhio dalle foto): altezza di fasce e finestre, numero di finestre, passo dei piani della torre (3,5 m), terrazzi,
//   stanza sul tetto, torretta, tetto-giardino del corpo basso (dalla foto aerea 2023), ala bassa su Via Battisti, tutto il lato sul cortile.
import { suolo, gronda } from './mon-comuni.js';

const MATTONE = '#94402f', MATTONE_SC = '#7f3729', PIETRA = '#d8d0bd', PIETRA_SC = '#c4bba6', CREMA = '#e6dfca', VETRO = '#3b4757', RIFLESSO = '#5d7b98',
  TENDA = '#d6c79c', BUIO = '#2e2c30', FERRO = '#35363a', TERRAZZA = '#a79c88', VERDE = '#5e7446', PIOMBO = '#8e9398', BLU = '#2f4f9e', LASTRA = '#4d4640';

export default {
  nome: 'Torre Littoria',
  costruisci(t) {
    const { cerca, pezzoVicino, anello, giro, nascosti, lato, lati, poligono, allarga, fascia, sagoma, archetto, rettangolo, blocco,
      metti, tornio, THREE, LISCIO } = t;
    const [nom] = cerca('TORRE LITTORIA');
    if (!nom) return false;
    const torre = { e: nom[0], i: nom[1] };
    const cima = pezzoVicino(490.3, 1424.65), base = pezzoVicino(480.4, 1392.9), basso = pezzoVicino(491.2, 1379.8);
    // controlli: la torretta è il pezzo più alto, il corpo basso è sui 40 m, il pezzo sud è basso
    if (cima.e.g - cima.e.b < 80 || base.e.g - base.e.b < 35 || base.e.g - base.e.b > 46 || basso.e.g - basso.e.b > 16) return false;
    for (const p of [torre, cima, base, basso]) nascosti.add(p.i);

    const z0 = suolo(t, base.e), zBase = gronda(t, base.e), zTorre = gronda(t, torre.e), zCima = gronda(t, cima.e), zBasso = gronda(t, basso.e);
    const ZTERRA = base.e.b - t.zMin;           // la quota a cui si riferiscono gli 87 e i 109 m

    // ---------- attrezzi
    // foglio orizzontale con una pianta qualsiasi (pavimenti, tetti piatti)
    const piano = (pts, z, col) => {
      const [X, Y] = pts[0];
      const geo = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x - X, y - Y))));
      geo.rotateX(-Math.PI / 2);
      metti(geo, col, X, Y, z, 0, LISCIO);
    };
    let semi = 1;
    const caso = () => { semi = (semi * 16807) % 2147483647; return (semi % 1000) / 1000; };
    // finestra: telaio chiaro, vetro; a volte la tenda abbassata color crema (foto da Via Battisti)
    const fin = (l, s, z, larga, alta) => {
      sagoma(l, s, z - 0.12, rettangolo(larga + 0.24, alta + 0.24), { col: CREMA, d: 0.06 });
      const r = caso();
      sagoma(l, s, z, rettangolo(larga, alta), { col: r > 0.85 ? RIFLESSO : VETRO, d: 0.11 });
      if (r < 0.42) {
        const q = 0.4 + 0.6 * caso();
        sagoma(l, s, z + alta * (1 - q), rettangolo(larga, alta * q), { col: TENDA, d: 0.13 });
      }
    };
    // lungo una spezzata: restituisce il lato giusto e la posizione su quel lato, per chi segue la curva
    const sulPercorso = (punti) => {
      const ls = punti.slice(0, -1).map((a, i) => lato(a, punti[i + 1]));
      const tot = ls.reduce((a, l) => a + l.len, 0);
      return { tot, a(s) { let r = s; for (const l of ls) { if (r <= l.len) return [l, r]; r -= l.len; } const u = ls[ls.length - 1]; return [u, u.len]; } };
    };

    // ---------- il corpo basso: la pianta della carta, con l'angolo rifatto in curva
    const a = giro(anello(base.e));
    let i0 = 0;
    a.forEach((p, i) => { if (p[0] < a[i0][0]) i0 = i; });
    const q = (k) => a[(i0 + k + a.length) % a.length];
    const N1 = q(-1), C1 = q(0), C3 = q(2), E1 = q(3), E2 = q(4), T1 = q(5), T2 = q(6), N2 = q(7);
    // X = dove si incontrerebbero i due muri dritti; l'arco è tangente a tutti e due
    const dir = (p, r) => { const d = Math.hypot(r[0] - p[0], r[1] - p[1]); return [(r[0] - p[0]) / d, (r[1] - p[1]) / d]; };
    const d1 = dir(C1, N1), d2 = dir(C3, E1);
    const den = d1[0] * d2[1] - d1[1] * d2[0];
    const tX = ((C3[0] - C1[0]) * d2[1] - (C3[1] - C1[1]) * d2[0]) / den;
    const X = [C1[0] + d1[0] * tX, C1[1] + d1[1] * tX];
    const fi = Math.acos(d1[0] * d2[0] + d1[1] * d2[1]);
    const R = 5.3, T = R / Math.tan(fi / 2);
    const bis = dir([0, 0], [d1[0] + d2[0], d1[1] + d2[1]]);
    const cc = [X[0] + (bis[0] * R) / Math.sin(fi / 2), X[1] + (bis[1] * R) / Math.sin(fi / 2)];
    const a0 = Math.atan2(X[1] + d1[1] * T - cc[1], X[0] + d1[0] * T - cc[0]);
    let a1 = Math.atan2(X[1] + d2[1] * T - cc[1], X[0] + d2[0] * T - cc[0]);
    if (a1 < a0) a1 += 2 * Math.PI; // il percorso gira in senso antiorario intorno al centro della curva: da Via Viotti a Via Battisti
    const arco = [];
    for (let k = 0; k <= 10; k++) { const w = a0 + ((a1 - a0) * k) / 10; arco.push([cc[0] + R * Math.cos(w), cc[1] + R * Math.sin(w)]); }
    // l'ala bassa su Via Battisti (foto 2026-06-10: l'ultima campata è più bassa di due piani): larga quanto la rientranza della carta
    const dEst = dir(E1, E2);
    const Q1 = [T1[0] - dEst[0] * Math.hypot(E2[0] - E1[0], E2[1] - E1[1]), T1[1] - dEst[1] * Math.hypot(E2[0] - E1[0], E2[1] - E1[1])];
    const corpo = [N1, ...arco, Q1, T1, T2, N2];
    const ala = [Q1, E1, E2, T1];
    const H = zBase - z0, PB = H / 9;           // 9 piani (it.wikipedia)
    const zAla = z0 + 7 * PB;

    poligono(corpo, z0 - 1.5, H + 1.5, MATTONE, { conci: 0.42 });
    poligono(ala, z0 - 1.5, zAla - z0 + 1.5, MATTONE, { conci: 0.42 });
    // i due piani bassi rivestiti di pietra
    for (const p of [corpo, ala]) poligono(allarga(p, 0.16), z0 - 1.5, 2 * PB + 1.5, PIETRA, { conci: 1.15 });
    // una fascia chiara per piano, sotto le finestre: gira tutta la pianta
    const FASCIA = 1.75;
    for (let k = 2; k < 9; k++) {
      const z = z0 + k * PB;
      poligono(allarga(corpo, 0.17), z - 0.2, FASCIA + 0.2, PIETRA, LISCIO);
      if (k < 7) poligono(allarga(ala, 0.17), z - 0.2, FASCIA + 0.2, PIETRA, LISCIO);
    }
    // cornice finale, parapetti, terrazze in cima
    poligono(allarga(corpo, 0.3), zBase - 0.35, 0.5, CREMA, LISCIO);
    poligono(allarga(ala, 0.3), zAla - 0.35, 0.5, CREMA, LISCIO);
    piano(allarga(corpo, -0.3), zBase + 0.16, TERRAZZA);
    piano(allarga(ala, -0.3), zAla + 0.16, TERRAZZA);

    // ---------- finestre del corpo basso, che seguono la curva
    const giroFuori = sulPercorso([N1, ...arco, E1]);
    const lv = Math.hypot(N1[0] - arco[0][0], N1[1] - arco[0][1]);   // Via Viotti
    const lc = (R * Math.abs(a1 - a0));                              // la curva
    const lb = giroFuori.tot - lv - lc;                              // Via Battisti
    const posti = [];
    for (let k = 0; k < 9; k++) posti.push({ s: (lv * (k + 0.5)) / 9, w: 1.9 });
    for (let k = 0; k < 3; k++) posti.push({ s: lv + (lc * (k + 0.5)) / 3, w: 1.75 });
    for (let k = 0; k < 4; k++) posti.push({ s: lv + lc + (lb * (k + 0.5)) / 4, w: 1.9, ala: k === 3 });
    for (const { s, w, ala: suAla } of posti) {
      const [l, sl] = giroFuori.a(s);
      // piano terra: vetrine scure con la pensilina
      sagoma(l, sl, z0 + 0.35, rettangolo(w + 0.7, PB - 1.25), { col: BUIO, d: 0.22 });
      sagoma(l, sl, z0 + 1.3, rettangolo(w + 0.3, PB - 2.5), { col: RIFLESSO, d: 0.24 });
      // primo piano, nella pietra
      fin2(l, sl, z0 + PB + 1.2, w, 2.2);
      for (let k = 2; k < 9; k++) {
        if (suAla && k >= 7) continue;
        fin2(l, sl, z0 + k * PB + FASCIA + 0.15, w, PB - FASCIA - 0.45);
      }
    }
    function fin2(l, s, z, w, h) {
      // finestra davanti alla fascia o al mattone: un po' più sporgente per stare davanti alla pietra dei piani bassi
      sagoma(l, s, z - 0.12, rettangolo(w + 0.24, h + 0.24), { col: CREMA, d: 0.2 });
      const r = caso();
      sagoma(l, s, z, rettangolo(w, h), { col: r > 0.85 ? RIFLESSO : VETRO, d: 0.24 });
      if (r < 0.42) {
        const qq = 0.35 + 0.65 * caso();
        sagoma(l, s, z + h * (1 - qq), rettangolo(w, h * qq), { col: TENDA, d: 0.26 });
      }
    }
    // pensilina scura sulle vetrine, nella parte curva e su Via Battisti (foto 2026-06-10)
    {
      const fuori = arco.map(([x, y]) => [cc[0] + ((x - cc[0]) * (R + 1)) / R, cc[1] + ((y - cc[1]) * (R + 1)) / R]);
      const dentro = arco.map(([x, y]) => [cc[0] + ((x - cc[0]) * (R - 0.4)) / R, cc[1] + ((y - cc[1]) * (R - 0.4)) / R]).reverse();
      poligono([...fuori, ...dentro], z0 + PB - 0.72, 0.28, LASTRA, LISCIO);
    }
    // sul cortile, dove si vede dall'alto: stessi piani, finestre più semplici (stima)
    const cortile = lato(T2, N2);
    for (let k = 3; k < 9; k++) for (let n = 0; n < 5; n++) fin(cortile, (cortile.len * (n + 0.5)) / 5, z0 + k * PB + FASCIA + 0.05, 1.7, PB - FASCIA - 0.45);

    // ---------- il pezzo basso a sud: pietra, vetrine, terrazza
    const pb = giro(anello(basso.e));
    poligono(pb, z0 - 1.5, zBasso - z0 + 1.5, PIETRA, { conci: 1.15 });
    poligono(allarga(pb, 0.2), zBasso - 0.25, 0.35, CREMA, LISCIO);
    piano(allarga(pb, -0.25), zBasso + 0.11, TERRAZZA);
    for (const l of lati(pb)) {
      if (Math.abs(l.len - 9.2) > 1.5) continue;           // solo i due lati lunghi: strada e cortile
      for (let n = 0; n < 3; n++) {
        const s = (l.len * (n + 0.5)) / 3;
        sagoma(l, s, z0 + 0.3, rettangolo(2.2, 3.1), { col: BUIO, d: 0.05 });
        sagoma(l, s, z0 + 1, rettangolo(1.8, 1.9), { col: RIFLESSO, d: 0.08 });
        fin(l, s, z0 + 5.8, 1.7, 2.6);
      }
    }

    // ---------- la torre: rettangolo dagli spigoli della carta
    const ta = anello(torre.e);
    const SE = ta.reduce((m, p) => (p[1] < m[1] ? p : m)), SW = ta.reduce((m, p) => (p[0] < m[0] ? p : m)), NE = ta.reduce((m, p) => (p[0] > m[0] ? p : m));
    const NW = anello(cima.e).reduce((m, p) => (p[1] > m[1] ? p : m));
    const LU = Math.hypot(SE[0] - SW[0], SE[1] - SW[1]), LV = Math.hypot(NE[0] - SE[0], NE[1] - SE[1]);
    const U = [(SE[0] - SW[0]) / LU, (SE[1] - SW[1]) / LU], V = [(NE[0] - SE[0]) / LV, (NE[1] - SE[1]) / LV];
    const P = (u, v) => [SW[0] + U[0] * u + V[0] * v, SW[1] + U[1] * u + V[1] * v];
    const rett = [SW, SE, NE, NW];
    const [sud, est, nord, ovest] = lati(rett);
    poligono(rett, z0 - 1.5, zTorre - z0 + 1.5, MATTONE, { conci: 0.42 });
    // in cima, due piani tutti di pietra chiara e la cornice
    const PT = (zTorre - zBase) / 10;           // dieci piani sopra il corpo basso, stima dalle foto (3,5 m l'uno)
    const zChiaro = zTorre - 2 * PT;
    poligono(allarga(rett, 0.08), zChiaro, 2 * PT, PIETRA, { conci: 1.15 });
    poligono(allarga(rett, 0.32), zTorre - 0.3, 0.42, CREMA, LISCIO);
    poligono(allarga(rett, 0.16), zChiaro - 0.14, 0.2, CREMA, LISCIO);

    // finestre della torre, una fila per piano
    const riga = (k) => zBase + k * PT + 1;
    // lato sud (sopra il corpo basso): tre file (foto 2026-06-10)
    for (let k = 0; k < 10; k++) for (const u of [3, 6.5, 10]) fin(sud, u, riga(k), 1.75, 1.8);
    // lato est: tre file libere e una dietro i terrazzi (foto Torino, torre Littoria 01 e Piazza Carignano)
    for (let k = -8; k < 10; k++) for (const v of [1.9, 5.3, 8.5, 12.2]) fin(est, v, riga(k), 1.75, 1.8);
    // lato nord: mattone con finestre piccole, a destra la striscia di pietra alta come tutta la torre (foto Torrelittoria e TorreLittoriaBase)
    fascia(nord, z0 - 1, { h: zChiaro - z0 + 1, sp: 0.08, col: PIETRA, da: LU - 3.8, a: LU, fin: { conci: 1.15 } });
    for (let k = -4; k < 10; k++) for (const s of [3.1, 5.5, 7.9]) fin(nord, s, riga(k) + 0.2, 0.95, 1.3);

    // lato ovest: la striscia del vano scale con i vetri (foto Torre Littoria 2022 e DettaglioTorreLittoria3)
    const STR = 5.6;                            // larghezza della striscia di pietra: stima
    fascia(ovest, z0 - 0.5, { h: zTorre - z0 + 0.5, sp: 0.1, col: PIETRA, da: 0, a: STR, fin: { conci: 1.15 } });
    {
      const m = STR / 2, zV = z0 + 6.6, hV = zTorre - 0.8 - zV;
      sagoma(ovest, m, zV - 0.15, rettangolo(2.7, hV + 0.3), { col: PIETRA_SC, d: 0.14 });
      sagoma(ovest, m, zV, rettangolo(2.4, hV), { col: '#7f9aa8', d: 0.18 });
      for (const u of [-0.4, 0.4]) sagoma(ovest, m + u, zV, rettangolo(0.09, hV), { col: '#a9a59a', d: 0.2 });
      for (let n = 1; n * 1.18 < hV; n++) sagoma(ovest, m, zV + n * 1.18, rettangolo(2.4, n % 3 === 0 ? 0.2 : 0.09), { col: n % 3 === 0 ? PIETRA_SC : '#a9a59a', d: 0.2 });
      // la lastra con la scritta "Proprietà della Società Reale Mutua" e la porta
      sagoma(ovest, m, z0 + 4.5, rettangolo(5, 1.9), { col: CREMA, d: 0.16 });
      for (const zz of [5.5, 5.05]) sagoma(ovest, m, z0 + zz, rettangolo(3.8, 0.13), { col: MATTONE_SC, d: 0.18 });
      sagoma(ovest, m, z0, rettangolo(2.6, 3.7), { col: BUIO, d: 0.15 });
    }
    // il resto del lato ovest continua il corpo basso (9 piani larghi), poi le fasce strette della torre
    for (let k = 0; k < 9; k++) {
      const zf = z0 + k * PB;
      if (k >= 2) fascia(ovest, zf - 0.2, { h: FASCIA + 0.2, sp: 0.17, col: PIETRA, da: STR, a: LV + 0.1 });
      else if (k === 0) fascia(ovest, z0 - 1, { h: 2 * PB + 1, sp: 0.16, col: PIETRA, da: STR, a: LV + 0.1, fin: { conci: 1.15 } });
    }
    for (let n = 0; n < 3; n++) {
      const s = STR + ((LV - STR) * (n + 0.5)) / 3;
      sagoma(ovest, s, z0 + 0.35, rettangolo(2.4, PB - 1.25), { col: BUIO, d: 0.22 });
      sagoma(ovest, s, z0 + 1.3, rettangolo(2.2, PB - 2.5), { col: RIFLESSO, d: 0.24 });
      fin2(ovest, s, z0 + PB + 1.2, 1.9, 2.2);
      for (let k = 2; k < 9; k++) fin2(ovest, s, z0 + k * PB + FASCIA + 0.15, 1.9, PB - FASCIA - 0.45);
      for (let k = 0; k < 8; k++) fin(ovest, s, riga(k), 1.75, 1.8);
    }
    for (let k = 0; k < 8; k++) fascia(ovest, zBase + k * PT - 0.15, { h: 0.9, sp: 0.12, col: PIETRA, da: STR, a: LV + 0.1 });

    // ---------- i terrazzi tondi all'angolo nord-est: mezzi cerchi uno sull'altro, parapetto chiaro a griglia, stima
    {
      const VE = 9.7, usc = 1.25, Ra = 1.55;      // da dove comincia sul lato est, quanto sporge, raggio dello spigolo
      const piantaT = [P(LU, VE), P(LU + usc, VE)];
      const c = P(LU + usc - Ra, LV + usc - Ra);
      for (let k = 0; k <= 5; k++) {
        const w = (k / 5) * (Math.PI / 2);
        piantaT.push([c[0] + Ra * (Math.cos(w) * U[0] + Math.sin(w) * V[0]), c[1] + Ra * (Math.cos(w) * U[1] + Math.sin(w) * V[1])]);
      }
      piantaT.push(P(LU - 2.4, LV + usc), P(LU - 2.4, LV), P(LU, LV));
      const dentro = allarga(piantaT, -0.13);
      for (let k = -4; k < 10; k++) {
        const zT = zBase + k * PT + 0.15;
        poligono(piantaT, zT - 0.22, 1.32, CREMA, { righe: 0.33, terra: 0 });
        piano(dentro, zT + 1.11, PIETRA_SC);
      }
    }

    // ---------- il tetto: pavimento, stanza di mattone a nord, scritta sul lato sud
    piano(allarga(rett, -0.3), zTorre + 0.13, TERRAZZA);
    const stanza = [P(0.8, 7.2), P(LU - 1, 7.2), P(LU - 1, LV - 0.1), P(0.8, LV - 0.1)];
    poligono(stanza, zTorre, 3.2, MATTONE, { conci: 0.42 });
    poligono(allarga(stanza, 0.26), zTorre + 3.2, 0.24, LASTRA, LISCIO);
    // REALE MUTUA, lettere azzurre su un telaio (foto RetroTorreLittoria1): solo una fila di macchie, stima
    {
      const zS = zTorre + 0.9, y = 0.55;
      sagoma(sud, LU / 2, zS - 0.3, rettangolo(10.2, 0.16), { col: FERRO, d: -y });
      for (const u of [-4.8, -1.6, 1.6, 4.8]) sagoma(sud, LU / 2 + u, zTorre, rettangolo(0.12, 1), { col: FERRO, d: -y });
      const lettere = [-4.7, -3.95, -3.2, -2.45, -1.7, 0.2, 0.95, 1.7, 2.45, 3.2];
      for (const u of lettere) sagoma(sud, LU / 2 + u, zS, rettangolo(0.56, 1.05), { col: BLU, d: -y });
    }

    // ---------- la torretta: mattone, poi la cella chiara con gli archi, ringhiera, antenna
    const pc = giro(anello(cima.e));
    const zCella = zCima - 4.1;
    poligono(pc, zTorre - 0.2, zCella - zTorre + 0.2, MATTONE, { conci: 0.42 });
    poligono(pc, zCella, zCima - zCella, CREMA, LISCIO);
    poligono(allarga(pc, 0.12), zCella - 0.2, 0.25, PIETRA, LISCIO);
    poligono(allarga(pc, 0.28), zCima - 0.25, 0.35, PIETRA, LISCIO);
    for (const l of lati(pc)) {
      sagoma(l, l.len / 2, zCella + 0.35, archetto(2.2, 3.05), { col: PIETRA_SC, d: 0.05 });
      sagoma(l, l.len / 2, zCella + 0.45, archetto(1.8, 2.75), { col: BUIO, d: 0.08 });
      // la campana
      sagoma(l, l.len / 2, zCella + 1.2, [[-0.48, 0], [0.48, 0], [0.26, 0.5], [0.22, 1], [-0.22, 1], [-0.26, 0.5]], { col: '#8d7a4c', d: 0.1 });
      // ringhiera in cima
      const n = 6;
      sagoma(l, l.len / 2, zCima + 0.95, rettangolo(l.len + 0.5, 0.08), { col: FERRO, d: 0.26 });
      for (let k = 0; k <= n; k++) sagoma(l, -0.25 + (k * (l.len + 0.5)) / n, zCima + 0.1, rettangolo(0.07, 0.9), { col: FERRO, d: 0.26 });
    }
    const [cxx, cyy] = [(pc[0][0] + pc[2][0]) / 2, (pc[0][1] + pc[2][1]) / 2];
    // antenna fino a 109 m (it.wikipedia). La bandiera sta in cima (foto), la sua misura è una stima.
    const zAnt = ZTERRA + 109;
    metti(tornio([[0.2, 0], [0.13, (zAnt - zCima) * 0.4], [0.07, zAnt - zCima], [0.001, zAnt - zCima + 0.05]], 4), FERRO, cxx, cyy, zCima, 0, LISCIO);
    for (const [ux, uy] of [[1.2, 0.6], [-1.1, 0.9], [0.5, -1.2]]) {
      metti(tornio([[0.05, 0], [0.03, 2.6], [0.001, 2.65]], 3), FERRO, cxx + U[0] * ux + V[0] * uy, cyy + U[1] * ux + V[1] * uy, zCima, 0, LISCIO);
    }
    {
      const l = lato([cxx, cyy], [cxx + U[0], cyy + U[1]]);
      const zF = zAnt - 2.3, w = 1.25;
      [['#3e8a55', 0], ['#efece2', 1], ['#c23b36', 2]].forEach(([col, n]) => sagoma(l, (n + 0.5) * w, zF, rettangolo(w, 2.2), { col, d: 0 }));
    }

    // ---------- sul tetto del corpo basso: la cupoletta grigia, un torrino, le fioriere (foto aerea 2023 e foto da Via Battisti)
    {
      const [dx, dy] = [cc[0] + 3.2, cc[1] + 3.2];
      metti(tornio([[3, 0], [3, 0.45], [2.7, 1], [1.8, 1.7], [0.7, 2.1], [0.001, 2.15]], 12), PIOMBO, dx, dy, zBase + 0.16, 0, LISCIO);
      const dVia = dir(C1, N1), n = [dVia[1], -dVia[0]];   // n = verso l'interno del tetto
      for (const [s, lar, lun] of [[6, 1, 9], [18, 1, 7]]) {
        const x = C1[0] + dVia[0] * s + n[0] * 1.2, y = C1[1] + dVia[1] * s + n[1] * 1.2;
        blocco(x, y, zBase + 0.15, { lu: lun, h: 0.7, lv: lar, ang: Math.atan2(dVia[1], dVia[0]), col: VERDE });
      }
      const [tx, ty] = P(6, -6);
      blocco(tx, ty, zBase + 0.15, { lu: 5, h: 2.8, lv: 3.4, ang: Math.atan2(U[1], U[0]), col: PIETRA_SC });
      blocco(tx, ty, zBase + 2.95, { lu: 5.4, h: 0.2, lv: 3.8, ang: Math.atan2(U[1], U[0]), col: LASTRA });
    }
  },
};
