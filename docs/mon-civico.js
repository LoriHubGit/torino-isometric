// Palazzo Civico (Palazzo di Città), Francesco Lanfranchi 1659-1663; ali di Benedetto Alfieri, 1758.
//
// COSA FA PARTE DEL PALAZZO (dedotto, vedi ricerca/misure/civico.md): tutto l'isolato tra Piazza Palazzo di Città,
// Via Garibaldi e Via Corte d'Appello. Il pezzo grande della carta (100 x 117 m, con 2 cortili) ha lo stesso tipo
// "amministrativo" del pezzo con il nome e arriva proprio sulle due vie dove Alfieri aggiunse le ali.
// Restano della carta i due pezzi interni più a ovest (21 m e 8 m): la nuova pianta li tocca e non lascia buchi.
//
// MISURE
// Verificate (carta tecnica del Comune): pianta, cortili, gronda 21,5 m, blocco centrale 26,3 m e 10,6 m di fronte.
//   Corpo centrale rialzato con orologio e due nicchie, portico, statue dei duchi Ferdinando ed Eugenio:
//   it.wikipedia "Palazzo Civico (Torino)", 07/11/2026.
// Dedotte: scala della foto frontale (mars 2015): 14,2 px/m in altezza e 14,4 px/m in larghezza, ancorata alla gronda e
//   al fronte del blocco centrale. In foto la cima del blocco viene 26,4 m: combacia con la carta (26,3).
//   Da questa scala: 11 campate; passo 4,2 m sulle ali e 3,4 m al centro; quote di archi, balaustra, finestre, cornici.
// Stima (a occhio, dalle foto): orologio, nicchie, statue, colonne, campanile di ferro, bandiere, pendenza dei tetti.
//   Facciate su Via Garibaldi, Via Corte d'Appello e lato ovest: nessuna foto trovata, stessa lingua della piazza.
//   Colori dei tetti e abbaini: dalla foto aerea 2023.
import { suolo, gronda } from './mon-comuni.js';

const MURO = '#e4dbc7', ALA = '#dfd4bd', CHIARO = '#f3eddf', PIETRA = '#cdc5b2', OMBRA = '#a59c88', FONDO = '#6f695f', BUIO = '#38343a',
  MARMO = '#dcd6c8', COPPI = '#a5624a', LAMIERA = '#858a8d', FERRO = '#3f4347', QUADRANTE = '#f6f3ea', LEGNO = '#4d3a2e';

// La pianta intera, in senso antiorario (fuori = a destra di chi cammina): dalla carta, somma dei pezzi del palazzo.
const PIANTA = [[254.1, 1674.8], [259.7, 1686.0], [262.3, 1691.4], [264.1, 1695.1], [264.4, 1694.8], [270.5, 1707.5], [271.7, 1707.0], [276.5, 1716.5],
  [275.1, 1717.2], [281.4, 1730.0], [280.9, 1730.2], [282.5, 1733.5], [285.3, 1739.1], [287.7, 1737.8], [293.0, 1749.2], [295.6, 1755.1], [290.4, 1758.2],
  [226.6, 1791.8], [203.4, 1748.8], [215.8, 1742.9], [224.2, 1760.6], [226.7, 1759.5], [227.3, 1759.7], [229.8, 1764.9], [230.4, 1764.6], [231.1, 1766.1],
  [230.5, 1766.4], [232.7, 1771.1], [276.2, 1750.7], [274.2, 1746.4], [273.6, 1746.4], [273.2, 1745.5], [273.5, 1744.9], [269.4, 1736.4], [266.7, 1737.6],
  [267.6, 1739.4], [259.4, 1743.2], [258.5, 1741.4], [229.6, 1754.7], [210.2, 1713.8], [198.3, 1719.1], [195.6, 1713.1], [196.2, 1712.8], [193.0, 1706.4]];
// i due cortili (quello vicino alla piazza è il Cortile d'Onore)
const CORTILI = [
  [[226.9, 1702.9], [217.2, 1707.9], [220.7, 1714.6], [225.4, 1712.2], [226.1, 1713.6], [245.3, 1703.7], [243.1, 1699.2], [248.5, 1696.5], [247.9, 1695.5],
    [249.0, 1695.0], [247.6, 1692.2], [237.9, 1697.2], [238.2, 1697.8], [236.4, 1698.7], [236.1, 1698.1], [229.6, 1701.5], [230.5, 1703.3], [227.7, 1704.5]],
  [[231.0, 1723.3], [237.3, 1736.9], [256.7, 1728.1], [255.4, 1725.4], [251.6, 1717.1], [250.3, 1714.4]],
];
// il blocco centrale rialzato (i due pezzi da 26,3 m della carta)
const BLOCCO = [[271.7, 1707.0], [276.5, 1716.5], [269.6, 1719.8], [264.0, 1722.4], [259.4, 1712.7], [264.8, 1710.2]];
// quote sopra il suolo, in metri (dedotte dalla foto frontale, vedi sopra)
const Q = { arco: 6.5, cornice: 7.45, balaustra: 8.15, f1: 9.55, alta1: 3.1, frontone: 12.9, fascia: 15.6, f2: 16.95, alta2: 1.9, trabeazione: 20.1 };

export default {
  nome: 'Palazzo Civico',
  costruisci(t) {
    const { pezzoVicino, nascosti, lato, poligono, fascia, sagoma, archetto, rettangolo, disco, finestra, finestre, lesene, colonna, blocco,
      metti, tornio, falde, padiglione, capanna, LISCIO } = t;

    const pezzi = [[270.6, 1713.4], [264.4, 1716.3], [277.8, 1727.8], [263.8, 1698.8], [256.9, 1719.7], [251.3, 1705.0], [231.9, 1731.1], [249.5, 1738.5], [291.6, 1753.5]]
      .map(([x, y]) => pezzoVicino(x, y));
    const [centro, , , , , , , grande, testa] = pezzi;
    if (!(centro.e.n || '').includes('PALAZZO DI CITTA') || grande.e.r.length !== 3 || grande.e.d !== 'amministrativo') return false;
    for (const p of pezzi) nascosti.add(p.i);

    const z0 = suolo(t, centro.e);
    const zG = gronda(t, grande.e);    // 21,5 m: carta
    const zT = gronda(t, centro.e);    // 26,3 m: carta
    const zTesta = gronda(t, testa.e); // 23,3 m: carta

    // ---------- il volume: su cortili e retro bastano le finestre automatiche, sulle vie e sulla piazza c'è la "pelle" fatta a mano
    poligono(PIANTA, z0 - 1.5, zG - z0 + 1.5, ALA, { piano: 4, terra: 1.5 }, CORTILI);
    poligono(PIANTA, zG, 0.12, COPPI, null, CORTILI); // copre il tetto piano dove non arrivano le falde

    // ---------- attrezzi delle facciate
    // muro e cornici di un tratto: zoccolo a conci fino alla balaustra, muro liscio sopra, cornici
    function tratto(l, { da = 0, a = l.len } = {}) {
      fascia(l, z0 - 1, { h: Q.balaustra + 1, sp: 0.05, col: PIETRA, da, a, fin: { conci: 0.62 } });
      fascia(l, z0 + Q.balaustra, { h: zG - z0 - Q.balaustra, sp: 0.05, col: MURO, da, a });
      fascia(l, z0 + Q.cornice, { h: 0.7, sp: 0.32, col: CHIARO, da, a });
      fascia(l, z0 + Q.fascia, { h: 0.3, sp: 0.26, col: CHIARO, da, a });
      fascia(l, z0 + Q.fascia + 0.85, { h: 0.3, sp: 0.24, col: CHIARO, da, a });
      fascia(l, z0 + Q.trabeazione, { h: 0.3, sp: 0.2, col: CHIARO, da, a });
      fascia(l, zG - 0.75, { h: 0.25, sp: 0.38, col: MURO, da, a });
      fascia(l, zG - 0.5, { h: 0.55, sp: 0.75, col: CHIARO, da, a });
      for (let s = da + 0.45; s < a - 0.2; s += 0.9) sagoma(l, s, zG - 1.05, rettangolo(0.32, 0.3), { col: OMBRA, d: 0.1 }); // mensole sotto il cornicione
    }
    function arco(l, s, larga = 2.8, alta = Q.arco) {
      sagoma(l, s, z0, archetto(larga + 1, alta + 0.5), { col: CHIARO, d: 0.08 });
      sagoma(l, s, z0, archetto(larga, alta), { col: FONDO, d: 0.12 });
      sagoma(l, s, z0, archetto(larga - 0.7, alta - 1.3), { col: BUIO, d: 0.15 });
      const [x, y] = l.p(s, 0.15);
      blocco(x, y, z0 + alta - 0.15, { lu: 0.55, h: 0.75, lv: 0.3, ang: l.ang, col: CHIARO }); // chiave dell'arco
    }
    const curvo = (w, h) => { const p = [[-w / 2, 0], [w / 2, 0]]; for (let k = 1; k <= 3; k++) { const q = (k / 4) * Math.PI; p.push([(w / 2) * Math.cos(q), h * Math.sin(q)]); } return p; };
    const punta = (w, h) => [[-w / 2, 0], [w / 2, 0], [0, h]];
    function nobile(l, s, frontone = curvo) { // finestra del primo piano, con il frontone
      finestra(l, s, z0 + Q.f1, { larga: 1.4, alta: Q.alta1, telaio: CHIARO, margine: 0.22 });
      sagoma(l, s, z0 + Q.frontone, rettangolo(2.5, 0.22), { col: CHIARO, sp: 0.22, d: 0.05 });
      sagoma(l, s, z0 + Q.frontone + 0.22, frontone(2.6, 0.85), { col: CHIARO, sp: 0.2, d: 0.05 });
    }
    function secondo(l, s) { // finestra del secondo piano
      finestra(l, s, z0 + Q.f2, { larga: 1.3, alta: Q.alta2, telaio: CHIARO, margine: 0.17, cimasa: CHIARO });
    }
    function balaustra(l, da, a, d = 0.42) {
      for (let s = da + 0.2; s < a - 0.1; s += 0.45) sagoma(l, s, z0 + Q.balaustra + 0.25, rettangolo(0.2, 0.82), { col: CHIARO, d });
      const [x, y] = l.p((da + a) / 2, d / 2 + 0.05);
      blocco(x, y, z0 + Q.balaustra, { lu: a - da, h: 0.25, lv: d + 0.2, ang: l.ang, col: CHIARO });
      blocco(x, y, z0 + Q.balaustra + 1.05, { lu: a - da, h: 0.18, lv: d + 0.2, ang: l.ang, col: CHIARO });
    }
    function bugne(l, s, alta = Q.cornice, larga = 0.9) { // pilastro a fasce tra due archi
      const [x, y] = l.p(s, 0.11);
      blocco(x, y, z0 - 1, { lu: larga, h: alta + 1, lv: 0.22, ang: l.ang, col: PIETRA, fin: { conci: 0.62 } });
    }

    // ---------- la facciata sulla piazza, da sud a nord: 11 campate
    const fine2S = lato([259.7, 1686.0], [262.3, 1691.4]);
    const padS = lato([262.3, 1691.4], [264.1, 1695.1]);
    const alaS = lato([264.4, 1694.8], [270.5, 1707.5]);
    const fronte = lato([271.7, 1707.0], [276.5, 1716.5]);
    const alaN = lato([275.1, 1717.2], [281.4, 1730.0]);
    const padN = lato([280.9, 1730.2], [282.5, 1733.5]);
    const fine2N = lato([282.5, 1733.5], [285.3, 1739.1]);
    for (const l of [fine2S, padS, alaS, lato([264.1, 1695.1], [264.4, 1694.8]), lato([270.5, 1707.5], [271.7, 1707.0]), lato([276.5, 1716.5], [275.1, 1717.2]), alaN, lato([281.4, 1730.0], [280.9, 1730.2]), padN, fine2N]) tratto(l);

    // le ali: tre campate da 4,2 m, con le lesene piatte tra una e l'altra sopra la balaustra
    const passo = 4.2;
    for (const [l, verso] of [[alaS, 1], [alaN, -1]]) {
      // verso = da che parte sta il centro del palazzo
      const dalCentro = (k) => (verso > 0 ? l.len - 0.85 - passo * (k + 0.5) : 0.85 + passo * (k + 0.5));
      for (let k = 0; k < 3; k++) {
        const s = dalCentro(k);
        arco(l, s);
        nobile(l, s);
        secondo(l, s);
      }
      for (let k = 0; k <= 3; k++) bugne(l, verso > 0 ? l.len - 0.85 - passo * k : 0.85 + passo * k);
      balaustra(l, 0.1, l.len - 0.1);
      const da = 0.85, a = l.len - 0.85;
      const n = 4;
      lesene(l, z0 + Q.f1 - 0.35, { da: verso > 0 ? a - 3 * passo : da, a: verso > 0 ? a : da + 3 * passo, n, larga: 0.72, alta: Q.fascia - Q.f1 + 0.35, sp: 0.14, col: CHIARO, capitello: CHIARO });
      lesene(l, z0 + Q.fascia + 1.15, { da: verso > 0 ? a - 3 * passo : da, a: verso > 0 ? a : da + 3 * passo, n, larga: 0.72, alta: Q.trabeazione - Q.fascia - 1.15, sp: 0.14, col: CHIARO, capitello: CHIARO });
    }
    // le testate: un arco e il frontone a punta (foto), con le fasce di bugne all'angolo
    for (const l of [padS, padN]) {
      const s = l.len / 2;
      arco(l, s, 2.5);
      nobile(l, s, punta);
      secondo(l, s);
      balaustra(l, s - 1.3, s + 1.3);
      lesene(l, z0 + Q.f1 - 0.35, { da: 0.35, a: l.len - 0.35, n: 2, larga: 0.6, alta: Q.fascia - Q.f1 + 0.35, sp: 0.14, col: CHIARO, capitello: CHIARO });
      lesene(l, z0 + Q.fascia + 1.15, { da: 0.35, a: l.len - 0.35, n: 2, larga: 0.6, alta: Q.trabeazione - Q.fascia - 1.15, sp: 0.14, col: CHIARO, capitello: CHIARO });
    }
    // i due pezzi di raccordo ai lati: fasce di bugne d'angolo, una finestra per piano, balconcino
    for (const l of [fine2S, fine2N]) {
      const s = l.len / 2;
      finestra(l, s, z0 + 2.2, { larga: 1.3, alta: 3, telaio: CHIARO, margine: 0.2 });
      finestra(l, s, z0 + Q.f1, { larga: 1.4, alta: Q.alta1, telaio: CHIARO, margine: 0.22, cimasa: CHIARO });
      secondo(l, s);
      balaustra(l, s - 1.1, s + 1.1);
      for (let k = 0; k < 9; k++) { // bugne d'angolo
        const [x, y] = l.p(l === fine2S ? l.len - 0.5 : 0.5, 0.09);
        blocco(x, y, z0 + Q.balaustra + 1 + k * 1.28, { lu: k % 2 ? 0.9 : 1.2, h: 0.72, lv: 0.18, ang: l.ang, col: CHIARO });
      }
    }

    // ---------- il corpo centrale: tre campate più strette, colonne libere, statue, balcone, attico con l'orologio
    const m = fronte.len / 2, L = fronte.len;
    poligono(BLOCCO, z0 - 1.5, zT - z0 + 1.5, MURO);
    // zoccolo sotto il balcone
    fascia(fronte, z0 - 1, { h: Q.balaustra + 1, sp: 0.05, col: PIETRA, fin: { conci: 0.62 } });
    fascia(fronte, z0 + Q.fascia, { h: 0.3, sp: 0.26, col: CHIARO });
    fascia(fronte, z0 + Q.fascia + 0.85, { h: 0.3, sp: 0.24, col: CHIARO });
    fascia(fronte, z0 + Q.trabeazione, { h: 0.3, sp: 0.2, col: CHIARO });
    fascia(fronte, zG - 0.75, { h: 0.25, sp: 0.38, col: MURO });
    fascia(fronte, zG - 0.5, { h: 0.55, sp: 0.75, col: CHIARO });
    for (let s = 0.45; s < L - 0.2; s += 0.9) sagoma(fronte, s, zG - 1.05, rettangolo(0.32, 0.3), { col: OMBRA, d: 0.1 });
    arco(fronte, m, 3.8);
    for (const k of [-1, 0, 1]) { nobile(fronte, m + k * 3.4); secondo(fronte, m + k * 3.4); }
    for (const su of [[Q.f1 - 0.35, Q.fascia - Q.f1 + 0.35], [Q.fascia + 1.15, Q.trabeazione - Q.fascia - 1.15]]) {
      for (const k of [-5, -1.7, 1.7, 5]) lesene(fronte, z0 + su[0], { da: m + k, a: m + k, n: 1, larga: 0.72, alta: su[1], sp: 0.14, col: CHIARO, capitello: CHIARO });
    }
    // i due basamenti delle statue, le quattro colonne, la trabeazione che regge il balcone
    const DC = 0.9; // quanto stanno fuori dal muro: stima
    for (const v of [-1, 1]) {
      const sc = m + v * 3.6;
      const [xb, yb] = fronte.p(sc, DC);
      blocco(xb, yb, z0 - 1, { lu: 3.65, h: 2.6, lv: 2.1, ang: fronte.ang, col: PIETRA, fin: { conci: 0.62 } });
      blocco(xb, yb, z0 + 1.45, { lu: 3.9, h: 0.22, lv: 2.3, ang: fronte.ang, col: CHIARO });
      for (const w of [-1.55, 1.55]) {
        const [xc, yc] = fronte.p(sc + w, DC);
        colonna(xc, yc, z0 + 1.65, { r: 0.37, h: 5.8, col: MARMO });
      }
      // la statua, sul suo piedistallo: la figura è una stima, abbastanza per leggerla come statua
      const [xs, ys] = fronte.p(sc, DC - 0.15);
      blocco(xs, ys, z0 + 1.65, { lu: 1, h: 1.1, lv: 1, ang: fronte.ang, col: MARMO });
      metti(tornio([[0.42, 0], [0.34, 0.5], [0.3, 1.1], [0.36, 1.65], [0.18, 1.85], [0.001, 1.85]], 6), MARMO, xs, ys, z0 + 2.75, 0, LISCIO);
      metti(tornio([[0.11, 0], [0.2, 0.12], [0.18, 0.32], [0.001, 0.42]], 6), MARMO, xs, ys, z0 + 4.6, 0, LISCIO);
      const [xb2, yb2] = fronte.p(sc + v * 0.42, DC + 0.05);
      blocco(xb2, yb2, z0 + 3.8, { lu: 0.2, h: 0.85, lv: 0.25, ang: fronte.ang, col: MARMO }); // il braccio
    }
    fascia(fronte, z0 + Q.cornice, { h: 0.7, sp: 1.55, col: CHIARO, da: -0.15, a: L + 0.15 });
    // balcone
    const [xB, yB] = fronte.p(m, 0.9);
    blocco(xB, yB, z0 + Q.balaustra, { lu: L + 0.5, h: 0.28, lv: 1.8, ang: fronte.ang, col: CHIARO });
    for (let s = -0.1; s < L + 0.1; s += 0.45) sagoma(fronte, s, z0 + Q.balaustra + 0.28, rettangolo(0.2, 0.8), { col: CHIARO, d: 1.65 });
    const [xR, yR] = fronte.p(m, 1.65);
    blocco(xR, yR, z0 + Q.balaustra + 1.08, { lu: L + 0.5, h: 0.2, lv: 0.28, ang: fronte.ang, col: CHIARO });
    for (const s of [-0.2, L + 0.2]) {
      const [x, y] = fronte.p(s, 0.95);
      blocco(x, y, z0 + Q.balaustra + 1.08, { lu: 0.28, h: 0.2, lv: 1.6, ang: fronte.ang, col: CHIARO });
      blocco(x, y, z0 + Q.balaustra + 0.28, { lu: 0.2, h: 0.8, lv: 1.5, ang: fronte.ang, col: MURO });
    }
    // le bandiere sul balcone (ci sono in tutte le foto): Italia, Europa, Torino
    [[m - 2.2, ['#3f8a52', '#efece2', '#c8413a']], [m - 0.7, ['#2f4f9c']], [m + 0.7, ['#3f6fb0', '#e8d35a', '#3f6fb0']], [m + 2.2, ['#2f4f9c']]].forEach(([s, colori]) => {
      const [x, y] = fronte.p(s, 1.5);
      blocco(x, y, z0 + Q.balaustra + 0.3, { lu: 0.09, h: 4.6, lv: 0.09, ang: fronte.ang, col: FERRO });
      const w = 0.95 / colori.length;
      colori.forEach((c, k) => sagoma(fronte, s + 0.1 + (k + 0.5) * w, z0 + Q.balaustra + 2.75, rettangolo(w, 2.05), { col: c, d: 1.5 }));
    });

    // ---------- l'attico: si legge da lontano, è la firma del palazzo
    const ZA = zG - z0; // base dell'attico sopra il suolo
    const QT = zT - z0;
    for (const k of [-5.05, -2.1, 2.1, 5.05]) lesene(fronte, z0 + ZA + 0.05, { da: m + k, a: m + k, n: 1, larga: 0.72, alta: QT - ZA - 1.15, sp: 0.2, col: CHIARO, capitello: CHIARO });
    // orologio (la cornice grigia e il quadrante bianco si vedono in tutte le foto)
    const QO = 23.2;
    disco(fronte, m, z0 + QO, { r: 1.6, col: CHIARO, sp: 0.1, d: 0.05, tratti: 14 });
    disco(fronte, m, z0 + QO, { r: 1.3, col: OMBRA, d: 0.17, tratti: 16 });
    disco(fronte, m, z0 + QO, { r: 1.08, col: QUADRANTE, d: 0.2, tratti: 16 });
    for (let k = 0; k < 12; k++) {
      const q = (k / 12) * 2 * Math.PI, c = Math.cos(q), s = Math.sin(q), b = 0.05, r0 = 0.82, r1 = 1.0;
      sagoma(fronte, m, z0 + QO, [[r0 * c - b * s, r0 * s + b * c], [r0 * c + b * s, r0 * s - b * c], [r1 * c + b * s, r1 * s - b * c], [r1 * c - b * s, r1 * s + b * c]], { col: FERRO, d: 0.22 });
    }
    sagoma(fronte, m, z0 + QO, [[-0.06, -0.08], [0.06, -0.08], [0.06, 0.82], [-0.06, 0.82]], { col: FERRO, d: 0.24 });
    sagoma(fronte, m, z0 + QO, [[-0.08, 0.06], [-0.08, -0.06], [0.55, -0.06], [0.55, 0.06]], { col: FERRO, d: 0.24 });
    // le due nicchie, ciascuna con un busto
    for (const k of [-1, 1]) {
      const s = m + k * 3.35;
      sagoma(fronte, s, z0 + 22.25, archetto(1.75, 2.6), { col: CHIARO, d: 0.08 });
      sagoma(fronte, s, z0 + 22.35, archetto(1.25, 2.3), { col: OMBRA, d: 0.13 });
      const [x, y] = fronte.p(s, 0.18);
      blocco(x, y, z0 + 22.25, { lu: 0.7, h: 0.5, lv: 0.3, ang: fronte.ang, col: CHIARO });
      metti(tornio([[0.28, 0], [0.3, 0.28], [0.13, 0.42], [0.2, 0.6], [0.001, 0.82]], 6), CHIARO, x, y, z0 + 22.75, 0, LISCIO);
    }
    // i fianchi e il retro del blocco, sopra i tetti: lesene d'angolo e una finestra quadra
    const giroBlocco = [lato([276.5, 1716.5], [269.6, 1719.8]), lato([269.6, 1719.8], [264.0, 1722.4]), lato([264.0, 1722.4], [259.4, 1712.7]), lato([259.4, 1712.7], [264.8, 1710.2]), lato([264.8, 1710.2], [271.7, 1707.0])];
    for (const l of giroBlocco) {
      if (l.len > 8) finestre(l, z0 + 23, { n: 3, larga: 1.2, alta: 1.7, telaio: CHIARO, margine: 0.14 });
      else finestra(l, l.len / 2, z0 + 23, { larga: 1.2, alta: 1.7, telaio: CHIARO, margine: 0.14 });
    }
    // cornicione in cima al blocco, che gira tutto intorno, e il tetto di lamiera con il lucernario (foto aerea)
    poligono(t.allarga(BLOCCO, 0.22), zT - 1.05, 0.3, MURO);
    poligono(t.allarga(BLOCCO, 0.5), zT - 0.75, 0.4, CHIARO);
    poligono(t.allarga(BLOCCO, 0.22), zT - 0.35, 0.4, CHIARO);
    poligono(BLOCCO, zT + 0.05, 0.05, LAMIERA);
    blocco(266.8, 1714.8, zT + 0.05, { lu: 3.4, h: 0.45, lv: 2.4, ang: fronte.ang, col: '#5f7f9c' });
    // il campaniletto di ferro sopra il centro, un po' indietro (si vede in Torino_Municipio_di_Torino_1)
    const [xC, yC] = fronte.p(m, -2.6);
    metti(tornio([[1.05, 0], [1.05, 0.3], [0.4, 0.42], [0.32, 1.35], [0.9, 1.55], [0.82, 1.75], [0.12, 2.5], [0.05, 3.2], [0.001, 3.2]], 8), FERRO, xC, yC, zT + 0.1, 0, LISCIO);

    // ---------- l'ala nord sulla piazza, che sporge di 2,7 m (carta). Quattro campate
    const alaP = lato([287.7, 1737.8], [295.6, 1755.1]);
    tratto(alaP);
    const fianco = lato([285.3, 1739.1], [287.7, 1737.8]);
    tratto(fianco);
    for (let k = 0; k < 4; k++) {
      const s = ((k + 0.5) * alaP.len) / 4;
      if (k === 1) sagoma(alaP, s, z0, archetto(2.8, 5.2), { col: LEGNO, d: 0.12 });
      else finestra(alaP, s, z0 + 2.2, { larga: 1.4, alta: 3, telaio: CHIARO, margine: 0.2 });
      nobile(alaP, s, k % 2 ? curvo : punta);
      secondo(alaP, s);
    }
    balaustra(alaP, 0.5, alaP.len - 0.5);

    // ---------- le ali sulle due vie: Via Garibaldi e Via Corte d'Appello. Nessuna foto: stessa lingua, più semplice (stima)
    const garibaldi = lato([193.0, 1706.4], [254.1, 1674.8]);
    const appello = lato([290.4, 1758.2], [226.6, 1791.8]);
    for (const l of [garibaldi, appello]) {
      fascia(l, z0 - 1, { h: 6.6, sp: 0.05, col: PIETRA, fin: { conci: 0.62 } });
      fascia(l, z0 + 5.6, { h: zG - z0 - 5.6, sp: 0.05, col: ALA });
      fascia(l, z0 + 5.4, { h: 0.45, sp: 0.28, col: CHIARO });
      fascia(l, z0 + 11, { h: 0.25, sp: 0.16, col: CHIARO });
      fascia(l, z0 + 15.8, { h: 0.25, sp: 0.16, col: CHIARO });
      fascia(l, zG - 0.75, { h: 0.25, sp: 0.38, col: ALA });
      fascia(l, zG - 0.5, { h: 0.55, sp: 0.75, col: CHIARO });
      const n = Math.round(l.len / 4.3), p = l.len / n;
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) * p;
        if (k === Math.floor(n / 2)) { // il portone, a metà
          sagoma(l, s, z0, archetto(3.6, 5.3), { col: CHIARO, d: 0.08 });
          sagoma(l, s, z0, archetto(2.8, 4.8), { col: LEGNO, d: 0.13 });
        } else finestra(l, s, z0 + 1.6, { larga: 1.3, alta: 2.8, telaio: CHIARO, margine: 0.17 });
        finestra(l, s, z0 + 6.9, { larga: 1.35, alta: 3, telaio: CHIARO, margine: 0.2, cimasa: CHIARO });
        finestra(l, s, z0 + 12, { larga: 1.3, alta: 2.6, telaio: CHIARO, margine: 0.15 });
        finestra(l, s, z0 + 16.7, { larga: 1.25, alta: 2.1, telaio: CHIARO, margine: 0.13 });
      }
      lesene(l, z0 + 5.85, { da: 0.4, a: l.len - 0.4, n: 6, larga: 0.7, alta: zG - z0 - 6.6, sp: 0.12, col: CHIARO });
    }
    // lato ovest: su un vicolo stretto, finestre semplici
    const ovest = lato([226.6, 1791.8], [203.4, 1748.8]);
    fascia(ovest, z0 - 1, { h: zG - z0 + 1, sp: 0.05, col: ALA });
    fascia(ovest, z0 - 1, { h: 6.4, sp: 0.09, col: PIETRA, fin: { conci: 0.62 } });
    fascia(ovest, zG - 0.5, { h: 0.55, sp: 0.6, col: CHIARO });
    for (const z of [1.6, 6.9, 12, 16.7]) finestre(ovest, z0 + z, { passo: 4.4, larga: 1.25, alta: z === 16.7 ? 2.1 : 2.7, telaio: CHIARO, margine: 0.14 });

    // ---------- il blocchetto da 23,3 m all'angolo nord (carta)
    const P1515 = [[287.4, 1751.7], [293.0, 1749.2], [295.6, 1755.1], [290.3, 1758.0]];
    poligono(P1515, z0 - 1, zTesta - z0 + 1, ALA);
    poligono(t.allarga(P1515, 0.3), zTesta - 0.4, 0.45, CHIARO);
    for (const l of t.lati(P1515)) finestra(l, l.len / 2, zG + 0.25, { larga: 1, alta: 1.1, telaio: CHIARO, margine: 0.1 });
    padiglione(291.45, 1753.65, zTesta + 0.05, { lu: 7.2, lv: 7.0, h: 1.9, col: COPPI, ang: Math.atan2(5.9, 2.6) });

    // ---------- i tetti, ala per ala. La pendenza è una stima (0,5 = 27 gradi); le ali si incontrano e fanno da sole compluvi e displuvi.
    const PEND = 0.5;
    function ala(a, b, largo, { col = COPPI, colDentro = col, cutA = largo / 2, cutB = largo / 2, sporto = 0.35 } = {}) {
      const l = lato(a, b), u = [l.ux, l.uy], n = [-l.nx, -l.ny]; // n verso dentro
      const h = (largo / 2 + sporto) * PEND;
      const A = l.p(-sporto, sporto), B = l.p(l.len + sporto, sporto);
      const C = [B[0] + n[0] * (largo + sporto), B[1] + n[1] * (largo + sporto)], D = [A[0] + n[0] * (largo + sporto), A[1] + n[1] * (largo + sporto)];
      const mid = (p, q, s) => [(p[0] + q[0]) / 2 + u[0] * s, (p[1] + q[1]) / 2 + u[1] * s, h];
      const R0 = mid(A, D, cutA), R1 = mid(B, C, -cutB);
      const f = (...pp) => [pp.map((p) => [p[0], p[1], p.length > 2 ? p[2] : 0])];
      falde({ f: [f(A, B, R1, R0), f(A, R0, D)] }, col, zG + 0.12);
      falde({ f: [f(C, D, R0, R1), f(B, C, R1)] }, colDentro, zG + 0.12);
    }
    ala([193.0, 1706.4], [254.1, 1674.8], 12.4);                                   // Via Garibaldi
    ala([254.1, 1674.8], [270.9, 1709.3], 15.2, { cutB: 0 });                      // piazza, sud
    ala([275.1, 1717.2], [285.3, 1739.1], 13.5, { cutA: 0, cutB: 0 });             // piazza, nord
    ala([287.7, 1737.8], [295.0, 1753.8], 15.6);                                   // l'ala che sporge
    ala([290.4, 1758.2], [226.6, 1791.8], 13.2, { colDentro: LAMIERA });           // Via Corte d'Appello
    ala([226.6, 1791.8], [203.4, 1748.8], 13.7);                                   // lato ovest
    ala([229.6, 1754.7], [204.5, 1701.7], 14.7);                                   // ala interna, nord-sud
    ala([269.4, 1736.4], [229.6, 1754.7], 13, { col: LAMIERA });                   // ala interna, est-ovest
    ala([226.1, 1713.6], [250.0, 1701.3], 10.6, { col: LAMIERA });                 // tra i due cortili
    ala([255.4, 1725.4], [251.6, 1717.1], 7.5);                                    // pezzetto dietro il blocco centrale

    // abbaini sulle falde verso le due vie (foto aerea: uno ogni 7 m circa), comignoli
    function abbaino(l, s) {
      const dentro = 2.1;
      const [x, y] = l.p(s, -dentro);
      const zb = zG + 0.12 + dentro * PEND - 0.25;
      blocco(x, y, zb, { lu: 1.5, h: 1.55, lv: 1.6, ang: l.ang, col: ALA });
      capanna(x, y, zb + 1.55, { lu: 2.4, lv: 1.9, h: 0.75, col: COPPI, ang: l.ang + Math.PI / 2 });
      sagoma(l, s, zb + 0.32, rettangolo(0.85, 1.05), { col: '#3a4552', d: -dentro + 0.81 });
    }
    for (const l of [garibaldi, appello]) for (let s = 4; s < l.len - 3; s += 7.3) abbaino(l, s);
    for (const [x, y] of [[213.6, 1702.7], [235.8, 1691.2], [256.5, 1695.8], [274.3, 1730.9], [265.2, 1764], [238.6, 1778], [220.7, 1766.6], [223.4, 1724.5], [252, 1738]]) {
      blocco(x, y, zG + 2.2, { lu: 0.9, h: 2.2, lv: 0.7, ang: garibaldi.ang, col: '#a8836c' });
      blocco(x, y, zG + 4.4, { lu: 1.1, h: 0.2, lv: 0.9, ang: garibaldi.ang, col: '#6f5b4d' });
    }
  },
};
