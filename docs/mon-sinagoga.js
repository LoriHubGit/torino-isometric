// Sinagoga (Tempio Israelitico), Enrico Petiti 1880-1884. Fa da modello per i monumenti nuovi.
//
// COME È FATTO UN MONUMENTO
// 1) I pezzi della carta si prendono per posizione (t.pezzoVicino) o per nome (t.cerca), mai per numero.
// 2) Si nascondono (t.nascosti.add) e si ricostruiscono interi: così nessun muro manca.
//    Un pezzo tenuto ha i muri verso i vicini non disegnati: se il vicino si toglie, si vede il vuoto.
// 3) Sui muri si lavora con t.lato / t.lati: l.p(s, d) è il punto a s metri lungo il muro, d metri in fuori.
// 4) Modi del muro (ultimo parametro di poligono e blocco): t.LISCIO, { conci: 0.8 } (pietra o mattoni, altezza
//    di un corso), { righe: 0.9 } (fasce alterne). Senza niente: righe di coppi, giuste solo per i tetti.
// 5) Tutti i lati vanno finiti, anche il retro: da qualche parte si guarda sempre.
//
// MISURE
// Verificate: gronda del corpo 19,5 m e delle torri 27,4 m, pianta 40,2 x 25,1 m (carta tecnica del Comune);
//   torri alte 27 m con cupole a cipolla, sala 35 x 22 x 16 m (it.wikipedia "Sinagoga di Torino", 07/11/2026).
// Dedotto: la facciata guarda a nord (Via San Pio V, OpenStreetMap; dal lato sud ci sono palazzi bassi attaccati).
// Stima (a occhio, dalle foto di Commons Turin_Synagogue_1, _3, _5a e Coupoles_de_la_Synagogue_de_Turin):
//   quote delle cornici, finestre e portali, tutta la parte sopra le torri (cipolla, tamburo, punta), tetto, retro.
import { suolo, gronda } from './mon-comuni.js';

const PIETRA = '#928d82', PIETRA_BASE = '#7c7870', CREMA = '#ece3cd', RIGHE = '#efe4c8', ROSSO = '#a54c3c',
  ARDESIA = '#8d8f90', CIPOLLA = '#dedcd4', COPPI = '#a5624a', LEGNO = '#4c3a30', BUIO = '#332d33', METALLO = '#5d6066';

export default {
  nome: 'Sinagoga',
  costruisci(t) {
    const { pezzoVicino, pianta, nascosti, lato, lati, poligono, cornice, fascia, sagoma, archetto, disco,
      finestra, finestre, colonna, blocco, tornio, metti, capanna, padiglione, LISCIO } = t;
    const corpo = pezzoVicino(330.3, 286.6);
    if (!corpo || corpo.e.d !== 'sinagoga' || corpo.e.g - corpo.e.b > 25) return false;
    const torri = [[330, 305], [346, 297], [331, 268], [315, 276]].map(([x, y]) => pezzoVicino(x, y));
    const tutti = [corpo, ...torri];
    if (torri.some((p) => p.e.d !== 'sinagoga')) return false;
    for (const p of tutti) nascosti.add(p.i);

    const z0 = suolo(t, corpo.e);
    const zGronda = gronda(t, corpo.e);
    const P0 = pianta(tutti.map((p) => [p.e, p.i]));
    const a = Math.sin(P0.ang) >= 0 ? P0.ang : P0.ang + Math.PI;           // verso nord, lungo l'asse lungo
    const U = [Math.cos(a), Math.sin(a)], V = [-U[1], U[0]];                // V = verso ovest
    const LU = P0.lu, LV = P0.lv;
    const P = (u, v) => [P0.cx + U[0] * u + V[0] * v, P0.cy + U[1] * u + V[1] * v];
    const TORRE = 7.2;                                                      // lato medio delle torri (carta: 7,0-7,5)

    // quote delle cornici, sopra il suolo. Q1: stima dalle foto. Q2: la cornice delle torri prosegue quella del corpo (foto).
    const Q1 = 8.8, Q2 = zGronda - z0 - 0.4;
    // La pianta si rifà da un rettangolo: si scosta dalla carta di meno di 30 cm, e così torri e corpo combaciano.
    // Il corpo sta 15 cm dentro le torri, che in foto sporgono appena.
    const pianta4 = t.allarga([P(-LU / 2, -LV / 2), P(LU / 2, -LV / 2), P(LU / 2, LV / 2), P(-LU / 2, LV / 2)], -0.15);
    const [est, nord, ovest, sud] = lati(pianta4);
    // lati rivolti a est, nord, ovest, sud: l'anello parte da sud-est e gira in senso antiorario
    const liberi = [est, ovest]; // tra le torri: i due fianchi lunghi
    const T1 = TORRE - 0.15;     // dove finisce la torre, misurato lungo un lato del corpo

    // ---------- corpo: pieno, a fasce crema e ocra
    poligono(pianta4, z0 - 1.5, zGronda - z0 + 1.5, RIGHE, { righe: 0.85, terra: 0 });
    // ---------- tetto basso a capanna, coppi (colore dalla foto aerea: rossiccio; pendenza: stima)
    const lunghezzaTetto = LU - 2.4;
    const [cx, cy] = P(0, 0);
    capanna(cx, cy, zGronda + 0.35, { lu: lunghezzaTetto, lv: LV - 3, h: 4.2, col: COPPI, colTimpano: CREMA, ang: a });

    // ---------- fianchi lunghi: due file di finestroni ad arco, cornici, zoccolo di pietra
    for (const l of liberi) {
      const da = T1, ca = l.len - T1;
      fascia(l, z0 - 1, { h: 3, sp: 0.35, col: PIETRA_BASE, da, a: ca, fin: { conci: 0.7 } });
      fascia(l, z0 + Q1 - 0.35, { h: 0.5, sp: 0.5, col: CREMA, da, a: ca });
      fascia(l, z0 + Q1 + 0.15, { h: 0.4, sp: 0.28, col: ROSSO, da, a: ca });
      finestre(l, z0 + 2.6, { da, a: ca, n: 9, larga: 1.35, alta: 5.2, arco: true, telaio: CREMA, margine: 0.28 });
      finestre(l, z0 + Q1 + 1.2, { da, a: ca, n: 9, larga: 1.35, alta: 5.4, arco: true, telaio: CREMA, margine: 0.28 });
      fascia(l, zGronda - 1.5, { h: 1.1, sp: 0.2, col: ROSSO, da, a: ca });
      fascia(l, zGronda - 0.4, { h: 0.75, sp: 0.75, col: CREMA, da, a: ca });
    }

    // ---------- le quattro torri
    const posti = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; // stesso ordine dei pezzi: nord-ovest, nord-est, sud-est, sud-ovest
    torri.forEach((p, n) => {
      const [su, sv] = posti[n];
      const pts = [P(su * LU / 2, sv * LV / 2), P(su * (LU / 2 - TORRE), sv * LV / 2), P(su * (LU / 2 - TORRE), sv * (LV / 2 - TORRE)), P(su * LU / 2, sv * (LV / 2 - TORRE))];
      const [ccx, ccy] = P(su * (LU - TORRE) / 2, sv * (LV - TORRE) / 2);
      const c = { cx: ccx, cy: ccy };
      const zT = gronda(t, p.e);                                            // 27,4 m: carta
      poligono(pts, z0 - 1.5, zT - z0 + 1.5, PIETRA, { conci: 0.75 });
      cornice(pts, z0 - 1.5, 3.1, 0.2, PIETRA_BASE);                        // zoccolo liscio più scuro
      cornice(pts, z0 + Q1 - 0.35, 0.5, 0.42, CREMA);                       // primo marcapiano
      cornice(pts, z0 + Q1 + 0.15, 0.45, 0.24, ROSSO);
      cornice(pts, z0 + Q2 - 1.1, 1.1, 0.12, ROSSO);                        // secondo marcapiano, come il corpo
      cornice(pts, z0 + Q2, 0.75, 0.6, CREMA);
      cornice(pts, zT - 2.6, 1.3, 0.1, ROSSO);                              // fascia rossa in alto
      cornice(pts, zT - 1.3, 0.5, 0.42, CREMA);                             // cornicione
      cornice(pts, zT - 0.8, 0.8, 0.62, CREMA);
      const sale = c.cy - P0.cy, va = c.cx - P0.cx;
      for (const l of lati(pts)) {
        const fuori = l.nx * va + l.ny * sale > 0;                          // lato che guarda via dal corpo
        const m = l.len / 2;
        // merli a punta del cornicione: una fila per lato (dalla foto Coupoles)
        for (let k = 0; k < 7; k++) {
          const s = (k + 0.5) * (l.len + 1.2) / 7 - 0.6;
          sagoma(l, s, zT, [[-0.36, 0], [0.36, 0], [0, 0.9]], { col: CREMA, sp: 0.3, d: 0.42 });
        }
        // ordine in alto: due finestre gemelle ad arco
        for (const k of [-1, 1]) finestra(l, m + k * 1.25, z0 + Q2 + 1.5, { larga: 1, alta: 3.4, arco: true, telaio: CREMA, margine: 0.2 });
        if (!fuori) continue;
        // ordine di mezzo: finestrone con arco chiaro
        finestra(l, m, z0 + Q1 + 2, { larga: 2.5, alta: 5.2, arco: true, telaio: CREMA, margine: 0.38 });
        // piano terra: portale chiuso nell'arco chiaro
        sagoma(l, m, z0 + 1.7, archetto(3.9, 5.9), { col: CREMA, d: 0.06, sp: 0.12 });
        sagoma(l, m, z0 + 1.7, archetto(3, 5.4), { col: '#b5aa96', d: 0.2 });
        sagoma(l, m, z0 + 1.7, archetto(2, 3.3), { col: LEGNO, d: 0.26 });
      }
      // sopra la torre: base di piombo, tamburo con gli oblò, cipolla, punta
      const zB = zT + 0.1;
      padiglione(c.cx, c.cy, zB, { lu: TORRE - 0.7, lv: TORRE - 0.7, h: 2.1, col: ARDESIA, ang: a });
      const zD = zB + 1.4;
      metti(tornio([[2.05, 0], [2.05, 2.6], [2.4, 2.6], [2.4, 2.85], [0.001, 2.85]], 12), '#cfc5ad', c.cx, c.cy, zD, 0, LISCIO);
      const raggio = 2.05;
      for (let k = 0; k < 6; k++) {
        const an = (k / 6) * 2 * Math.PI;
        const l = lato([c.cx + Math.cos(an) * raggio, c.cy + Math.sin(an) * raggio], [c.cx + Math.cos(an) * raggio + Math.sin(an), c.cy + Math.sin(an) * raggio - Math.cos(an)]);
        disco(l, 0, zD + 1.3, { r: 0.42, col: BUIO, d: 0.05, tratti: 8 });
      }
      const zC = zD + 2.85;
      // cipolla, profilo dalla foto Coupoles: larga in basso, stretta in punta
      const prof = [[1.95, 0], [2.55, 0.55], [2.95, 1.35], [3.1, 2.2], [2.95, 3.05], [2.45, 3.85], [1.65, 4.6], [0.95, 5.2], [0.55, 5.7]];
      metti(tornio(prof, 16), CIPOLLA, c.cx, c.cy, zC);
      metti(tornio([[0.75, 0], [0.75, 0.25], [0.5, 0.95], [0.2, 1.3], [0.001, 1.35]], 8), ARDESIA, c.cx, c.cy, zC + 5.6, 0, LISCIO);
      metti(tornio([[0.09, 0], [0.09, 1.5], [0.001, 1.6]], 4), METALLO, c.cx, c.cy, zC + 6.9, 0, LISCIO);
    });

    // ---------- le due facciate tra le torri: la grande arcata a fasce, con il rosone
    for (const [l, davanti] of [[nord, true], [sud, false]]) {
      const m = l.len / 2, larga = l.len - 2 * T1;
      const zArco = z0 + Q1 + 2.6;                                          // dove parte l'arco
      const altoArco = zGronda + 2.8 - zArco;
      // contorno: rettangolo con sopra una mezza ellisse (si alza oltre il tetto)
      const arco = (w, h) => {
        const pts = [[-w / 2, 0], [w / 2, 0]];
        for (let k = 0; k <= 14; k++) { const q = (k / 14) * Math.PI; pts.push([(w / 2) * Math.cos(q), zArco - (z0 + Q1) + h * Math.sin(q)]); }
        return pts;
      };
      fascia(l, z0 + Q1 - 0.35, { h: 0.5, sp: 0.5, col: CREMA, da: T1, a: l.len - T1 });
      sagoma(l, m, z0 + Q1, arco(larga + 0.8, altoArco + 1), { col: CREMA, sp: 0.55, d: 0 });
      sagoma(l, m, z0 + Q1, arco(larga + 0.05, altoArco + 0.45), { col: ROSSO, sp: 0.62, d: 0 });
      sagoma(l, m, z0 + Q1, arco(larga - 0.75, altoArco), { col: RIGHE, sp: 0.68, d: 0, fin: { righe: 0.8, terra: 0 } });
      disco(l, m, z0 + Q1 + 4.6, { r: 3.05, col: CREMA, sp: 0.1, d: 0.68 });
      disco(l, m, z0 + Q1 + 4.6, { r: 2.5, col: '#3a4552', d: 0.8 });
      for (let k = 0; k < 6; k++) { // i raggi del rosone
        const q = (k / 6) * Math.PI, c0 = Math.cos(q), s0 = Math.sin(q), b = 0.09;
        sagoma(l, m, z0 + Q1 + 4.6, [[-2.5 * c0 - b * s0, -2.5 * s0 + b * c0], [-2.5 * c0 + b * s0, -2.5 * s0 - b * c0], [2.5 * c0 + b * s0, 2.5 * s0 - b * c0], [2.5 * c0 - b * s0, 2.5 * s0 + b * c0]], { col: CREMA, d: 0.86 });
      }
      disco(l, m, z0 + Q1 + 4.6, { r: 0.55, col: CREMA, d: 0.9, tratti: 10 });
      // piano terra in pietra: tre archi
      fascia(l, z0 - 1, { h: Q1 + 0.7, sp: 0.4, col: PIETRA, da: T1, a: l.len - T1, fin: { conci: 0.75 } });
      const passo = (larga - 0.8) / 3;
      for (let k = -1; k <= 1; k++) {
        const s = m + k * passo;
        sagoma(l, s, z0 + 1.7, archetto(passo - 0.5, 6.4), { col: CREMA, sp: 0.1, d: 0.4 });
        sagoma(l, s, z0 + 1.7, archetto(passo - 1, 6), { col: davanti ? BUIO : '#b5aa96', d: 0.52 });
      }
      if (davanti) {
        // portico: colonne davanti agli archi, gradini
        for (let k = 0; k < 4; k++) {
          const s = m + (k - 1.5) * passo;
          const [x, y] = l.p(s, 0.85);
          colonna(x, y, z0 + 1.7, { r: 0.34, h: 4.8, col: '#a7a294' });
        }
        for (let k = 0; k < 4; k++) {
          const [x, y] = l.p(m, 0.9 + 0.6 * k);
          blocco(x, y, z0 - 1, { lu: larga + 0.6 + 0.5 * k, h: 2.7 - 0.45 * (k + 1), lv: 1.3, ang: l.ang, col: '#b9b2a2' });
        }
      }
    }
  },
};
