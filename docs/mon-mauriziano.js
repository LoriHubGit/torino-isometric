// Ospedale Mauriziano Umberto I (largo Turati / corso Turati), 05/12/2026 sera. Ospedale a padiglioni separati (1881-1885).
// Quadrato q_394910_4989205 (il pezzo col nome "AZIENDA OSPEDALIERA ORDINE MAURIZIANO - PRESIDIO UMBERTO I" = corpo d'ingresso, centro
// 16,5 / 233,4, sta qui). Il complesso pero' sta a cavallo del confine tra i due quadrati: meta' dei padiglioni (x da -70 a 0 nel
// quadrato est) sta nel quadrato q_393910_4989205 (ovest, x da 930 a 1000). Il secondo oggetto esportato, MAURIZIANO_OVEST,
// costruisce da solo quei padiglioni nel quadrato ovest (stessa funzione, altri pezzi); senza spillo e senza nome nell'elenco.
// Misure: ricerca/misure/mauriziano.md.
//
// VERIFICATO (carta tecnica, letta 05/12/2026): i pezzi "servizi" scelti, con suolo e gronda propri (pianta, 'w', falde 'f' della carta);
//   corpo d'ingresso = pezzo col nome (18,4 m alla gronda, pianta di 14 vertici, 60 x 26 m circa).
// VERIFICATO (it.wikipedia, MuseoTorino, cercati il 05/12/2026): lavori iniziati l'11/11/1881, apertura il 7/6/1885; primo ospedale
//   italiano a padiglioni separati. Progetto di Giovanni Spantigati (direttore sanitario) e dell'ingegnere igienista Ambrogio
//   Perincioli: NON di Carlo Ceppi (la domanda del compito non trova conferma). Ampliamento 1911-12, rifacimenti 1926-30 (Chevalley);
//   la cappella e' stata ricostruita nel dopoguerra (Pestalozza, secondo la Guida Torino wiki).
// DEDOTTO: quali pezzi sono ottocenteschi (padiglioni alti 8-18 m, allungati, paralleli, "servizi", lungo l'asse nord-est dietro
//   l'ingresso). I blocchi piu' alti (23 m, 18 m a est) e i corpi bassi/lunghi (5 m) restano della carta: sono moderni o corridoi.
// STIMA (nessuna foto guardata, tempo contato): colori (intonaco chiaro, zoccolo e cornicione in mattone, tetti), ritmo delle finestre,
//   numero dei piani (un piano ogni 4,2 m circa). La chiesa/cappella centrale non ha un pezzo riconoscibile nella carta: NON costruita.
import { suolo, gronda } from './mon-comuni.js';

const INTONACO = '#dccfae', MATTONE = '#a8634e', PIETRA = '#e6dec8', TEGOLA = '#8a5a4a', ARDESIA = '#6b676c', VETRO = '#333b48';
const MAT = { conci: 0.8, terra: 0 };

// [centro x, centro y, gronda] dei pezzi della carta
const EST = [[16.5, 233.4, 259.64], [40.8, 256.3, 255.11], [17.6, 262.9, 249.66], [23.6, 249.3, 247.96], [21.8, 356.8, 254.63], [60.4, 403.7, 254.73],
  [59.2, 331.6, 255.22], [54.8, 339.5, 255.24], [56.1, 346.8, 252.18], [27.8, 311.5, 252.08], [32.5, 311.1, 256.23]];
const OVEST = [[969.2, 358.8, 256.99], [953.4, 387.5, 253.98], [984.1, 341.4, 253.81], [989.9, 388.7, 252.74], [937.9, 367.7, 252.27],
  [957.8, 301.4, 253.72], [965.7, 296.8, 258.24], [992.8, 288.9, 255.51], [988.5, 242.5, 256.83], [976.8, 262.2, 250.13],
  [991.5, 250.8, 250.94], [965.1, 326.8, 252.11]];

function trova(t, lista) {
  const out = [];
  for (const [cx, cy, g] of lista) {
    let best = null;
    t.edifici.forEach((e, i) => {
      if (Math.abs(e.g - g) > 0.03) return;
      const a = t.anello(e);
      let x = 0, y = 0;
      for (const [px, py] of a) { x += px; y += py; }
      const d = Math.hypot(x / a.length - cx, y / a.length - cy);
      if (d < 2.5 && (!best || d < best.d)) best = { d, i, e, a };
    });
    if (best) out.push(best);
  }
  return out;
}

// costruisce un padiglione: muri, zoccolo, cornicione, finestre sui lati esterni, tetto della carta
function padiglione(t, p, entrata, cappella = false) {
  const { poligono, allarga, lato, finestre, falde, nascosti } = t;
  const { e } = p;
  nascosti.add(p.i);
  const zb = suolo(t, e), zg = gronda(t, e), H = zg - zb;
  let pts = p.a.slice();
  let w = (e.w && e.w[0]) || '';
  // anello antiorario: il "fuori" di lato() sta a destra di chi va da a a b
  let area = 0;
  for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; area += x0 * y1 - x1 * y0; }
  const lati = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const esterno = w[i] !== '0';
    lati.push(area >= 0 ? { a, b, esterno } : { a: b, b: a, esterno });
  }
  if (area < 0) pts = pts.slice().reverse();
  poligono(pts, zb - 1.2, H + 1.2, entrata ? '#e2d2a8' : INTONACO, entrata ? MAT : t.LISCIO);
  poligono(allarga(pts, 0.18), zb - 1.2, 1.5, MATTONE, t.LISCIO);                 // zoccolo
  poligono(allarga(pts, 0.3), zg - 0.7, 0.7, entrata ? PIETRA : MATTONE, t.LISCIO); // cornicione
  const piani = cappella ? 1 : Math.max(1, Math.round(H / 4.2)), ph = H / piani;
  for (const l of lati) {
    if (!l.esterno) continue;
    const ln = lato(l.a, l.b);
    if (ln.len < 5) continue;
    const dentro = (s, d) => ln.p(s, d);
    void dentro;
    const fuori = lato(ln.p(0, 0.1), ln.p(ln.len, 0.1));
    const nf = Math.max(1, Math.floor((ln.len - 2) / (entrata ? 4.2 : 5.2)));
    if (cappella) {
      // cappella: una sola fila di finestre alte, a tutto sesto, con cornice di pietra (stima)
      finestre(fuori, zb + 3.2, { da: 1.5, a: ln.len - 1.5, n: Math.max(1, Math.floor((ln.len - 3) / 5.5)), larga: 1.6, alta: 4.6,
        telaio: PIETRA, margine: 0.25, arco: true });
      continue;
    }
    for (let k = 0; k < Math.min(piani, entrata ? 4 : 3); k++) {
      const z = zb + 0.9 + k * ph + (k === 0 && piani > 1 ? 0.3 : 0);
      finestre(fuori, z, { da: 1, a: ln.len - 1, n: nf, larga: 1.3, alta: Math.min(2.1, ph * 0.5),
        telaio: entrata ? PIETRA : null, margine: 0.2, arco: entrata && k === 0 });
    }
  }
  // tetto: falde della carta (a padiglione o a due spioventi); se manca, tetto piano
  if (e.f && e.f.length) falde(e, entrata ? ARDESIA : TEGOLA);
  else poligono(pts, zg, 0.3, ARDESIA, t.LISCIO);
}

export const MAURIZIANO_OVEST = {
  nome: 'Ospedale Mauriziano Umberto I',
  quadrato: 'q_393910_4989205',
  costruisci(t) {
    for (const p of trova(t, OVEST)) padiglione(t, p, false);
    return false;
  },
};

export default {
  nome: 'Ospedale Mauriziano Umberto I',
  quadrato: 'q_394910_4989205',
  costruisci(t) {
    const pezzi = trova(t, EST);
    const ing = pezzi.find((p) => /MAURIZIANO/i.test(p.e.n || ''));
    if (!ing) return false;
    for (const p of pezzi) padiglione(t, p, p === ing);
    // cappella (06/12/2026): pezzo della carta "SS. ANNUNZIATA SS. MAURIZIO E LAURO", centro (16,9; 491,5), 25 x 12,6 m, gronda 11 m, tetto a padiglione
    {
      const [c] = trova(t, [[16.9, 491.5, 252.7]]);
      if (c && /ANNUNZIATA/i.test(c.e.n || '')) padiglione(t, c, false, true);
    }
    // spillo "i" sul corpo d'ingresso (come mon-ogr.js): quattro triangoli senza area portano il riquadro in pari attorno all'ingresso
    const zb = suolo(t, ing.e);
    let bx = 0, by = 0;
    for (const [x, y] of ing.a) { bx += x; by += y; }
    bx /= ing.a.length; by /= ing.a.length;
    let R = 0;
    for (const p of pezzi) for (const [x, y] of p.a) R = Math.max(R, Math.abs(x - bx), Math.abs(y - by));
    R += 2; // la cappella (y 478-505) non entra nel calcolo: lo spillo resta sull'ingresso
    for (const [dx, dy] of [[R, R], [-R, -R], [R, -R], [-R, R]]) t.metti(t.triangoli([0, 0, 0, 0, 0, 0, 0, 0, 0]), MATTONE, bx + dx, by + dy, zb + 10);
    void VETRO;
  },
};
