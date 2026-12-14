// Lingotto, ex fabbrica FIAT di Via Nizza (05/12/2026, notte). Giacomo Matté-Trucco, 1915-1923 (lavori fino al 1930).
// ATTENZIONE: il compito diceva "quadrato q_393910_4986205", ma lì c'è solo il Palazzo Esposizioni (Lingotto Fiere). Le due ali
// lunghe con la pista sul tetto stanno nel quadrato a nord, q_393910_4987205 (pezzo 375 della carta, 30 punti; ci sono anche
// l'Auditorium e il resto del cortile): è qui che il monumento è costruito. Coordinate: metri dall'angolo sud-ovest di quel quadrato.
// Misure ed etichette: ricerca/misure/lingotto.md.
//
// COME È FATTO (pianta, letta sulla carta tecnica: verificato come dato, dedotto come lettura)
// Un'unica U lunga e dritta, con la punta tonda a sud-sud-ovest. Asse a 22,5 gradi a est del nord (le pareti lunghe sono esattamente
// su quella direzione). Sistema ruotato: s = lungo l'asse verso nord-nord-est, w = a sinistra (verso ovest-nord-ovest).
// Origine = centro del tondo a sud (878,5; -29,7).
//   ala ovest   w da +15,7 a +40,0 (larga 24,4 m)       ala est   w da -40,3 a -16,0 (larga 24,3 m)
//   cortile tra le ali   31,3 m;  larghezza totale 80,3 m;  lunghezza dal punto più a sud (s = -35,4) al taglio a nord (s = 440,2): 475,6 m
//   punta tonda: raggio 35,5 m (cerchio calcolato sui 10 punti della carta)
//   gronda: carta, 30,9 m sul suolo (5 piani: 6,2 m l'uno, dedotto)
// La parte a nord (curva nord della pista e le traverse che chiudono i cortili) sta nei pezzi del quadrato a est (q_394910_4987205):
// restano com'è la carta e non sono toccati qui. Lo Scrigno (Pinacoteca Agnelli, pezzo "PINACOTECA..." 39 x 34 m, alto 35,5 m)
// è là: resta il blocco della carta.
//
// Verificato (en.wikipedia.org/wiki/Lingotto, 05/12/2026): 5 piani, pista sul tetto lunga 1.500 m, rampe elicoidali ai due capi.
// it.wikipedia (Lingotto, comprensorio): pista costruita 1926-27, giardino pensile "Pista 500" del 2022 (circa 40.000 piante),
// Pinacoteca nella struttura di vetro sul tetto. Stima (nessuna foto guardata, notte): larghezza della pista (11 m), sopraelevazione
// della curva sud (4 m), posizione e diametro della Bolla (14 m, sul tetto della traversa a s = 96), colori, finestre a nastro,
// posizione dei giardini sul tetto. NON fatte: le due rampe elicoidali (non si leggono sulla carta), la curva nord.
import { suolo, gronda } from './mon-comuni.js';

const MURO = '#d6d0bd', FASCIA = '#ece7d6', TETTO = '#8c8a84', PISTA = '#4f4f57', RIGA = '#e9e4d4', SPONDA = '#bdb7a6',
  VERDE = '#6f8f5a', VETRO_B = '#a9c8d8', ACCIAIO = '#575c66', ALTRI = '#d0c9b4', ALTRI_T = '#c6cacd';   // 09/12/2026: coperture dei cortili chiare (lucernari e vetrate nella foto aerea vera, 08/12): prima marroni

export default {
  nome: 'Lingotto',
  quadrato: 'q_393910_4987205',
  costruisci(t) {
    const { pezzoVicino, nascosti, lati, poligono, cornice, fascia, finestre, metti, tornio, colora, LISCIO } = t;

    // ---------- i pezzi della carta, per posizione (centri della carta del 05/12/2026), con controllo
    const ali = pezzoVicino(926.3, 66.5);
    if (!ali || ali.d > 3 || ali.e.r[0].length !== 60 || ali.e.d !== 'commerciale') return false;
    const hAli = ali.e.g - ali.e.b;
    if (hAli < 26 || hAli > 36) return false;
    nascosti.add(ali.i);
    const altri = [[892.4, 3.2], [930.5, 95.3], [961.7, 170.3], [926.4, 54.1], [904.4, 63.2], [915.4, 59.1]]
      .map(([x, y]) => pezzoVicino(x, y)).filter((p) => p && p.d < 3 && p.e.d === 'commerciale' && p.i !== ali.i);
    colora(altri.map((p) => p.i), ALTRI, ALTRI_T);          // Auditorium e traverse dei primi cortili: restano della carta, ricolorati

    // ---------- sistema ruotato
    const A = Math.PI / 8, U = [Math.sin(A), Math.cos(A)], V = [-U[1], U[0]];
    const O = [878.5, -29.7];
    const Pt = (s, w) => [O[0] + U[0] * s + V[0] * w, O[1] + U[1] * s + V[1] * w];

    // ---------- quote
    const zb = suolo(t, ali.e), gz = gronda(t, ali.e), dz = (gz - zb) / 5;
    const ring = []; for (let i = 0; i < ali.e.r[0].length; i += 2) ring.push([ali.e.r[0][i], ali.e.r[0][i + 1]]);

    // ---------- corpo: muri, cornicione, tetto, fasce dei piani, finestre a nastro
    poligono(ring, zb - 1.2, gz - zb + 0.2, MURO, LISCIO);
    cornice(ring, gz - 1.0, 1.0, 0.35, FASCIA);
    poligono(ring, gz, 0.1, TETTO, LISCIO);
    for (const l of lati(ring)) {
      if (l.len < 8) continue;
      if (l.len > 40) for (let k = 1; k < 5; k++) fascia(l, zb + k * dz - 0.3, { h: 0.6, sp: 0.3, col: FASCIA });
      for (let k = 0; k < 5; k++) {
        const n = Math.max(1, Math.round(l.len / 7.4));
        finestre(l, zb + k * dz + 1.5, { n, larga: Math.min(6.2, l.len / n - 1.0), alta: 3.0 });
      }
    }

    // ---------- triangoli a mano (punti [x, y, quota] della scena; antiorario visto da sopra = faccia in su)
    const [X0, Y0] = Pt(0, 0);
    const tri = (lista, col) => {
      const v = [];
      for (const [a, b, c] of lista) for (const p of [a, b, c]) v.push(p[0] - X0, p[2], -(p[1] - Y0));
      if (v.length) metti(t.triangoli(v), col, X0, Y0, 0);
    };
    const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
    const P3 = (s, w, h) => { const [x, y] = Pt(s, w); return [x, y, h]; };

    // ---------- pista sul tetto: due rettilinei sulle ali (w = +-28) e la curva sopraelevata a sud (centro nel tondo)
    const S1 = 440, WP = 5.5, wc = [28, -28], hT = gz + 0.14;
    const pisteDritte = [], righe = [], verde = [];
    for (const w of wc) {
      pisteDritte.push(...quad(P3(0, w - WP, hT), P3(S1, w - WP, hT), P3(S1, w + WP, hT), P3(0, w + WP, hT)));
      for (const [a, b] of [[w - WP, w - WP + 0.45], [w + WP - 0.45, w + WP]]) righe.push(...quad(P3(0, a, hT + 0.03), P3(S1, a, hT + 0.03), P3(S1, b, hT + 0.03), P3(0, b, hT + 0.03)));
      const l1 = w > 0 ? [w + WP + 1.2, w + WP + 5.2] : [w - WP - 5.2, w - WP - 1.2], l2 = w > 0 ? [w - WP - 5.2, w - WP - 1.2] : [w + WP + 1.2, w + WP + 5.2];
      for (const [a, b] of [l1, l2]) verde.push(...quad(P3(0, a, hT + 0.05), P3(S1 - 6, a, hT + 0.05), P3(S1 - 6, b, hT + 0.05), P3(0, b, hT + 0.05)));
    }
    tri(pisteDritte, PISTA); tri(righe, RIGA); tri(verde, VERDE);
    // curva sud: raggi 22,5 .. 33,5, il bordo esterno sale fino a 4 m (stima) a metà curva
    {
      const N = 18, rin = 22.5, rout = 33.5, HB = 4.0, su = [], muro = [], rg = [];
      const Q = (r, th, h) => P3(-r * Math.sin(th), r * Math.cos(th), h);
      for (let k = 0; k < N; k++) {
        const t0 = (k / N) * Math.PI, t1 = ((k + 1) / N) * Math.PI;
        const b0 = hT + HB * Math.sin(t0), b1 = hT + HB * Math.sin(t1);
        su.push(...quad(Q(rin, t0, hT), Q(rout, t0, b0), Q(rout, t1, b1), Q(rin, t1, hT)));
        muro.push(...quad(Q(rout, t0, gz), Q(rout, t1, gz), Q(rout, t1, b1), Q(rout, t0, b0)));
        const m0 = hT + HB * Math.sin(t0) * 0.0 + 0.04, ra = 0.45;
        rg.push(...quad(Q(rin, t0, m0), Q(rin + ra, t0, hT + 0.04 + HB * Math.sin(t0) * ra / (rout - rin)), Q(rin + ra, t1, hT + 0.04 + HB * Math.sin(t1) * ra / (rout - rin)), Q(rin, t1, m0)));
      }
      tri(su, PISTA); tri(muro, SPONDA); tri(rg, RIGA);
    }

    // ---------- la Bolla: sfera di vetro sul tetto della traversa (stima: diametro 14 m, posizione dal pezzo della carta)
    {
      const b = altri.find((p) => Math.hypot(p.cx - 915.4, p.cy - 59.1) < 2);
      if (b) {
        const R = 7, zB = gronda(t, b.e) + 0.1, prof = [[0.001, 0]];
        for (let k = 1; k <= 12; k++) { const a = (k / 12) * Math.PI; prof.push([R * Math.sin(a), R - R * Math.cos(a)]); }
        metti(tornio([[5.0, 0], [5.0, 1.0], [0.001, 1.0]], 12), ACCIAIO, b.cx, b.cy, zB, 0);
        metti(tornio(prof, 14), VETRO_B, b.cx, b.cy, zB + 1.0, 0);
        metti(tornio([[R + 0.2, R - 0.15], [R + 0.2, R + 0.15], [R - 0.2, R + 0.15]], 14), ACCIAIO, b.cx, b.cy, zB + 1.0, 0);
      }
    }
    void fascia;
  },
};

// =====================================================================================================================
// PARTE EST (05/12/2026, sera): secondo oggetto nel quadrato q_394910_4987205. Misure ed etichette: ricerca/misure/lingotto.md.
// Le ali lunghe (anche il tratto che passa il confine x = 1000) le costruisce gia' l'oggetto di sopra. Qui restano i pezzi della
// carta del quadrato est: riempimenti dei gradini del muro est, la traversa con lo Scrigno, il moncone nord (dove a sud c'e' quello
// della rampa), la testa a nord con la curva della pista. Sistema ruotato identico (stessa origine, spostata di -1000 in x).
// VERIFICATO (carta, 05/12/2026): pezzi e quote in EST_NASCOSTI. DEDOTTO: la testa nord e' lo specchio del tondo sud (centro della
// curva a s = 433,9: punta nord della carta a s = 469,4, punta sud a s = -35,5). STIMA: come nel sud (raggi, sopraelevazione 4 m,
// colori, finestre); footprint dello Scrigno rientrato di 1,2 m; il vetro a nastro dello Scrigno.
const EST_O = [878.5 - 1000, -29.7];
const EU = [Math.sin(Math.PI / 8), Math.cos(Math.PI / 8)], EV = [-EU[1], EU[0]];
const pe = (s, w) => [EST_O[0] + EU[0] * s + EV[0] * w, EST_O[1] + EU[1] * s + EV[1] * w];
const sDi = (p) => (p[0] - EST_O[0]) * EU[0] + (p[1] - EST_O[1]) * EU[1];
const wDi = (p) => (p[0] - EST_O[0]) * EV[0] + (p[1] - EST_O[1]) * EV[1];
const ANG_E = Math.atan2(EU[1], EU[0]);
// [centro x, centro y, gronda, numero di punti] dei pezzi della carta (quadrato est) che si ricostruiscono
const EST_NASCOSTI = [[17.8, 208.9, 264.12, 4], [66.4, 322.5, 264.13, 4], [1.0, 265.4, 263.83, 4], [7.8, 282.0, 268.65, 4], [14.8, 299.0, 263.66, 4],
  [45.9, 374.2, 264.12, 4], [48.0, 379.4, 264.14, 4], [54.0, 395.0, 264.80, 11], [56.7, 393.6, 268.85, 25], [71.0, 369.9, 264.12, 4],
  [82.1, 365.3, 268.23, 4], [24.6, 389.1, 264.16, 4], [13.1, 393.8, 268.29, 4], [86.0, 370.2, 268.33, 4]];
// restano della carta, ricolorati come l'Auditorium: cinema nel cortile e le due strisce di 15 m ai lati del moncone
const EST_COLORATI = [[30.1, 336.1, 248.67, 12], [37.2, 383.8, 248.69, 4], [58.8, 374.9, 248.67, 4]];
function trovaEst(t, lista) {
  const out = [];
  for (const [cx, cy, g, n] of lista) {
    let best = null;
    t.edifici.forEach((e, i) => {
      if (Math.abs(e.g - g) > 0.02 || e.r[0].length !== n * 2) return;
      const a = t.anello(e);
      let x = 0, y = 0;
      for (const [px, py] of a) { x += px; y += py; }
      const d = Math.hypot(x / a.length - cx, y / a.length - cy);
      if (d < 3 && (!best || d < best.d)) best = { d, i, e };
    });
    if (!best) return null;
    out.push(best);
  }
  return out;
}

export const LINGOTTO_EST = {
  // 06/12/2026: stesso nome del primo oggetto, cosi' i due condividono il gruppo (numero) e quindi UNO spillo "i" solo. Prima il nome era
  // 'Lingotto (est)': main.js (gruppoDi) gli dava un luogo suo, senza scheda, e sulla mappa c'erano due spilli (verificato nelle foto nm8).
  // Per il banco: "Lingotto" trova il primo oggetto, ma il gruppo e' lo stesso: con --quadrato q_394910_4987205 si vede la parte est.
  nome: 'Lingotto',
  quadrato: 'q_394910_4987205',
  costruisci(t) {
    const { nascosti, lati, poligono, cornice, fascia, finestre, metti, blocco, colora, LISCIO } = t;
    const pn = trovaEst(t, EST_NASCOSTI), pc = trovaEst(t, EST_COLORATI);
    if (!pn || !pc) return false;
    const pinac = pn[3];
    if (!/PINACOTECA/i.test(pinac.e.n || '')) return false;
    for (const q of pn) nascosti.add(q.i);
    colora(pc.map((p) => p.i), ALTRI, ALTRI_T);

    // quote: le stesse della parte ovest (suolo 233,19 e gronda 264,14 della carta, stesso zero)
    const zb = pinac.e.b - t.zMin + 0.5, gz = 264.14 - t.zMin, dz = (gz - zb) / 5, hT = gz + 0.14;

    // corpo come nella parte ovest. ok(l): il lato si vede da fuori? kMin(l): primo piano con finestre (sopra i tetti bassi)
    const corpo = (ring, ok = () => true, kMin = () => 0) => {
      poligono(ring, zb - 1.2, gz - zb + 0.2, MURO, LISCIO);
      cornice(ring, gz - 1.0, 1.0, 0.35, FASCIA);
      poligono(ring, gz, 0.1, TETTO, LISCIO);
      for (const l of lati(ring)) {
        if (l.len < 8 || !ok(l)) continue;
        if (l.len > 40) for (let k = 1; k < 5; k++) fascia(l, zb + k * dz - 0.3, { h: 0.6, sp: 0.3, col: FASCIA });
        for (let k = kMin(l); k < 5; k++) {
          const n = Math.max(1, Math.round(l.len / 7.4));
          finestre(l, zb + k * dz + 1.5, { n, larga: Math.min(6.2, l.len / n - 1.0), alta: 3.0 });
        }
      }
    };
    const rett = (s0, s1, w0, w1) => [pe(s0, w0), pe(s1, w0), pe(s1, w1), pe(s0, w1)];
    const suW = (l, w) => Math.abs(wDi(l.a) - w) < 0.5 && Math.abs(wDi(l.b) - w) < 0.5;
    const suS = (l, s) => Math.abs(sDi(l.a) - s) < 0.3 && Math.abs(sDi(l.b) - s) < 0.3;

    // 1) riempimento del gradino del muro est (pezzo alto 31 m, s 265-282): finestre solo sulla faccia esterna
    corpo(rett(265.0, 282.4, -40.3, -34.35), (l) => suW(l, -40.3));
    // 2) striscia esterna del muro est (s 354-440, larga 2,7 m): porta il muro a w = -40,2 come nel resto dell'ala
    corpo(rett(354.35, 440.2, -40.2, -37.55), (l) => suW(l, -40.2));

    // 3) traversa tra le ali (collo di 15 m, corpo largo come il cortile, collo); niente finestre sui lati contro le ali (w = +-16)
    const trav = [pe(313.6, -7.6), pe(325.5, -7.6), pe(325.5, -16.1), pe(349.4, -16.1), pe(349.4, -7.6), pe(362.3, -7.6), pe(362.3, 7.3),
      pe(349.4, 7.3), pe(349.4, 15.7), pe(325.5, 15.7), pe(325.5, 7.3), pe(313.6, 7.3)];
    corpo(trav, (l) => !(Math.abs(Math.abs(wDi(l.a)) - 16) < 0.6 && Math.abs(Math.abs(wDi(l.b)) - 16) < 0.6));
    // Scrigno (Pinacoteca Agnelli): scatola d'acciaio sul tetto della traversa, alta 4,5 m come dice la carta (268,65 contro 264,14)
    {
      const [cx, cy] = pe(337.5, -0.2), z0 = gz + 0.1, lu = 21.6, lv = 29.4, hh = gz + 4.5 - z0;
      blocco(cx, cy, z0, { lu, h: hh - 0.15, lv, ang: ANG_E, col: ACCIAIO });          // 0,15 m piu' basso del bordo: niente facce sovrapposte
      blocco(cx, cy, z0 + 1.4, { lu: lu + 0.3, h: 1.6, lv: lv + 0.3, ang: ANG_E, col: VETRO_B });
      blocco(cx, cy, z0 + hh - 0.3, { lu: lu + 0.6, h: 0.3, lv: lv + 0.6, ang: ANG_E, col: SPONDA });
    }

    // 4) moncone nord (15 x 11 m, specchio di quello a sud): sopra il cinema (15,5 m) solo le finestre dei piani alti
    corpo(rett(434.2, 445.45, -7.55, 7.4), () => true, () => 3);

    // 5) testa nord: chiusure sulle ali (s 440-445) e tondo a gradini della carta (s fino a 470,8)
    const testa = [pe(440.2, -40.1), pe(458.3, -40.1), pe(458.3, -33.9), pe(464.3, -27.5), pe(464.3, -21.8), pe(470.8, -15.3), pe(470.8, 15.9), pe(464.2, 22.1),
      pe(464.1, 28.3), pe(458.2, 34.6), pe(458.1, 40.55), pe(440.2, 40.55), pe(440.2, 15.7), pe(445.45, 15.7), pe(445.45, -16.0), pe(440.2, -16.0)];
    corpo(testa, (l) => !suS(l, 440.2), (l) => (suS(l, 445.45) ? 3 : 0));    // contro le ali: niente; verso il cortile: sopra il cinema

    // pista: curva nord = specchio della curva sud. Centro s = 433,9; raggi 22,5 .. 33,5; bordo esterno fino a 4 m (stima) a meta' curva
    {
      const [X0, Y0] = pe(0, 0);
      const Q = (r, th, h) => { const [x, y] = pe(433.9 + r * Math.sin(th), r * Math.cos(th)); return [x, y, h]; };
      const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
      const N = 18, rin = 22.5, rout = 33.5, HB = 4.0, ra = 0.45;
      const su = [], mur = [], rg = [];
      for (let k = 0; k < N; k++) {
        const t0 = (k / N) * Math.PI, t1 = ((k + 1) / N) * Math.PI;
        const b0 = hT + HB * Math.sin(t0), b1 = hT + HB * Math.sin(t1), da = HB * ra / (rout - rin);
        su.push(...quad(Q(rin, t0, hT), Q(rin, t1, hT), Q(rout, t1, b1), Q(rout, t0, b0)));
        mur.push(...quad(Q(rout, t0, gz), Q(rout, t0, b0), Q(rout, t1, b1), Q(rout, t1, gz)));
        rg.push(...quad(Q(rin, t0, hT + 0.04), Q(rin, t1, hT + 0.04), Q(rin + ra, t1, hT + 0.04 + da * Math.sin(t1)), Q(rin + ra, t0, hT + 0.04 + da * Math.sin(t0))));
      }
      for (const [lista, col] of [[su, PISTA], [mur, SPONDA], [rg, RIGA]]) {
        const v = [];
        for (const [a, b, c] of lista) for (const p of [a, b, c]) v.push(p[0] - X0, p[2], -(p[1] - Y0));
        metti(t.triangoli(v), col, X0, Y0, 0);
      }
    }
    return false;                    // niente spillo e niente nome nell'elenco: la scheda e' quella del Lingotto (parte ovest)
  },
};
