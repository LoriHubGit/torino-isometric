// Attrezzi comuni ai 5 monumenti del 12/12/2026 (Palazzo Nuovo, Politecnico, Nuvola Lavazza, Molinette, Pala Alpitour).
// Ricostruiscono un pezzo della carta tecnica con muri, fasce di finestre a nastro, lesene e tetto, senza le finestre automatiche.
// Quote e pianta sono quelle della carta (verificato); tutto il resto lo decide ogni monumento (stime scritte nel suo file).
import { suolo, gronda } from './mon-comuni.js';

// indici dei pezzi della carta il cui centro cade in uno dei riquadri [xmin, xmax, ymin, ymax, altezza minima alla gronda]
export function scegli(t, riquadri, escludi = () => false) {
  const out = [];
  t.edifici.forEach((e, i) => {
    if (!e.r || !e.r[0]) return;
    const a = t.anello(e);
    let x = 0, y = 0;
    for (const [px, py] of a) { x += px; y += py; }
    x /= a.length; y /= a.length;
    const H = e.g - e.b;
    if (riquadri.some(([x0, x1, y0, y1, h0]) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && H >= h0) && !escludi(e, i)) out.push(i);
  });
  return out;
}

// opz: muro, bande, nastro ('finestre' = nastri scuri su muro chiaro; 'vetro' = fasce chiare su muro di vetro scuro),
// piano (m), passo (m tra le lesene, 0 = niente), lesene (colore), tetto, bordo, zoccolo, falde (tetto della carta se c'è),
// minLato (m), altezza (se si vuole una quota diversa dalla gronda della carta, metri sopra il suolo), vano (colore dei nastri scuri)
export function volume(t, i, o = {}) {
  const { poligono, allarga, lato, fascia, lesene, falde, nascosti, sagoma, rettangolo, LISCIO } = t;
  const e = t.edifici[i];
  nascosti.add(i);
  const zb = suolo(t, e), H = (o.altezza ?? (gronda(t, e) - zb)), zg = zb + H;
  let pts = t.anello(e);
  const w = (e.w && e.w[0]) || '';
  let area = 0;
  for (let k = 0; k < pts.length; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[(k + 1) % pts.length]; area += x0 * y1 - x1 * y0; }
  const lati = [];
  for (let k = 0; k < pts.length; k++) {
    const a = pts[k], b = pts[(k + 1) % pts.length];
    lati.push({ ...(area >= 0 ? { a, b } : { a: b, b: a }), esterno: o.tutti || w[k] !== '0' });
  }
  if (area < 0) pts = pts.slice().reverse();
  poligono(pts, zb - 1.2, H + 1.2, o.muro, o.fin || LISCIO);
  if (o.zoccolo) poligono(allarga(pts, 0.15), zb - 1.2, 1.9, o.zoccolo, LISCIO);
  const piano = o.piano || 3.6, n = Math.max(1, Math.round(H / piano)), ph = H / n;
  for (const l of lati) {
    if (!l.esterno) continue;
    const ln = lato(l.a, l.b);
    if (ln.len < (o.minLato || 8)) continue;
    for (let k = 0; k < n; k++) {
      if (o.nastro === 'vetro') { if (k && !o.senzaFasce) fascia(ln, zb + k * ph - 0.55, { h: 1.1, sp: 0.18, col: o.bande }); }
      else if (!o.pannelli && (k || n === 1)) fascia(ln, zb + k * ph + ph * 0.3, { h: ph * 0.42, sp: 0.1, col: o.vano || '#3b4550', da: 0.6, a: ln.len - 0.6 });
      // 12/12: vetri veri (fogli scuri sul muro): di notte si accendono da soli come le finestre degli altri palazzi
      if (o.pannelli) {
        const pas = o.passoPannelli || 3.4, larg = pas * 0.66, vet = o.nastro === 'vetro';
        const z = zb + k * ph + (vet ? 0.7 : ph * 0.28), alta = vet ? Math.min(6.5, ph - 1.5) : Math.min(1.8, ph * 0.46);
        for (let x = pas / 2 + 0.3; x < ln.len - larg / 2 - 0.2; x += pas) sagoma(ln, x, z, rettangolo(larg, alta), { col: o.pannelli, d: 0.1 });
      }
    }
    if (o.passo) lesene(ln, zb, { da: 0.4, a: ln.len - 0.4, n: Math.max(2, Math.round((ln.len - 0.8) / o.passo) + 1), larga: o.larghezzaLesene || 0.35, alta: H, sp: 0.22, col: o.lesene || o.bande });
  }
  const aFalde = o.falde && e.f && e.f.length;
  if (!aFalde) poligono(allarga(pts, 0.25), zg - 0.1, 0.6, o.bordo || o.bande || o.muro, LISCIO, [allarga(pts, -0.2)]);
  if (aFalde) falde(e, o.tetto);
  else poligono(allarga(pts, -0.1), zg, 0.3, o.tetto, LISCIO);
  return { e, pts, zb, zg, H };
}

// quattro punti senza superficie attorno a (cx, cy) a distanza R: tengono il riquadro del luogo (e quindi lo spillo "i") centrato lì
export function centraSpillo(t, cx, cy, R, z, col = '#888888') {
  for (const [dx, dy] of [[R, R], [-R, -R], [R, -R], [-R, R]]) t.metti(t.triangoli([0, 0, 0, 0, 0, 0, 0, 0, 0]), col, cx + dx, cy + dy, z);
}

// distanza massima (in x o y) dei punti dei pezzi scelti da (cx, cy), più 2 m: serve a centraSpillo
export function raggio(t, ids, cx, cy) {
  let R = 0;
  for (const i of ids) for (const [x, y] of t.anello(t.edifici[i])) R = Math.max(R, Math.abs(x - cx), Math.abs(y - cy));
  return R + 2;
}
