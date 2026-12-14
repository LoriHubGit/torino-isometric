// Pala Alpitour (oggi Inalpi Arena; via Filadelfia 82, Torino), costruito a mano il 12/12/2026. Quadrato q_392910_4988205
// (il pezzo "PALA ALPITOUR" sta a x 870-1008, y 153-330). Misure ed etichette: ricerca/misure/alpitour.md.
// VERIFICATO (carta tecnica): due pezzi sovrapposti, un anello esterno (rettangolo ruotato 178 x 90 m, gronda 17,7 m sopra il suolo)
//  e un corpo centrale rialzato (162 x 73 m, gronda 22,1 m, il pezzo col nome); un terzo pezzo sottile (548) ripete il contorno.
//  it.wikipedia "Inalpi Arena" (letta 12/12/2026): Arata Isozaki (progetto), costruzione 2003-2005, inaugurato il 13/12/2005, base
//  183 x 100 m, acciaio inox e vetro su un parallelepipedo; la pagina dà "12 m fuori terra", la carta invece 17,7 e 22,1 m: usata la carta.
// VERIFICATO (foto aerea del Comune 2023, 12/12/2026): tetto chiaro con una cornice piana e il corpo centrale rialzato con una griglia
//  regolare di lucernari quadrati.
// DEDOTTO (foto Commons "Pala Alpitour (Turin, ITA).jpg", guardata il 12/12/2026): facciata a scaglie metalliche color bronzo-oro con
//  tocchi verdi, base vetrata scura.
// STIMA: tinte, altezza delle fasce di scaglie, numero e posizione dei lucernari, fascia vetrata di 4 m in basso.
import { volume, centraSpillo } from './mon-nastri.js';

const SCAGLIE = '#a39467', SCAGLIE_V = '#8a8f66', SCAGLIE_C = '#b9aa7d', VETRO = '#33424a', TETTO = '#cbccc6', TETTO_C = '#d7d8d3',
  BORDO = '#9c9a90', CORPO = '#bdbcb4', LUCERN = '#eef0ee';

export default {
  nome: 'Pala Alpitour',
  quadrato: 'q_392910_4988205',
  costruisci(t) {
    const { nascosti, lati, fascia, blocco, sagoma, rettangolo } = t;
    // i tre pezzi stanno quasi nello stesso punto: si riconoscono dal nome, dai due anelli e dall'altezza
    let corpo = -1, anello = -1, sottile = -1;
    t.edifici.forEach((e, i) => {
      const a = t.anello(e);
      let x = 0, y = 0;
      for (const [px, py] of a) { x += px; y += py; }
      x /= a.length; y /= a.length;
      if (Math.hypot(x - 939, y - 242) > 6) return;
      if (/ALPITOUR/i.test(e.n || '')) corpo = i;
      else if (e.r.length === 2) anello = i;
      else if (e.g - e.b > 15 && e.r[0].length === 16) sottile = i;
    });
    if (corpo < 0 || anello < 0) return false;
    if (sottile >= 0) nascosti.add(sottile);

    // anello esterno: facciata a scaglie in fasce sottili alternate (oro e verdi) sopra una base vetrata scura
    const o = volume(t, anello, { muro: SCAGLIE, bande: SCAGLIE_V, nastro: 'vetro', piano: 2.5, passo: 0, tetto: TETTO, bordo: BORDO, minLato: 10, tutti: true });
    for (const l of lati(o.pts)) {
      if (l.len < 10) continue;
      fascia(l, o.zb - 0.3, { h: 4.3, sp: 0.35, col: VETRO });
      // vetri veri sulla base vetrata (12/12): di notte si accendono come le finestre dei palazzi vicini
      for (let x = 2.5; x < l.len - 2; x += 4.2) sagoma(l, x, o.zb + 0.2, rettangolo(3.2, 3.4), { col: '#27343c', d: 0.45 });
      for (let s = 0; s < l.len - 6; s += 9) fascia(l, o.zb + 5.2 + ((s * 7) % 5) * 1.6, { h: 1.0, sp: 0.3, col: SCAGLIE_C, da: s, a: s + 6 });
    }
    // corpo centrale rialzato: pareti chiare, tetto con la griglia dei lucernari
    const c = volume(t, corpo, { muro: CORPO, bande: TETTO_C, nastro: 'vetro', piano: 2.5, passo: 0, tetto: TETTO_C, bordo: BORDO, minLato: 10, tutti: true });
    const P = c.pts;                                   // quattro angoli: due lati lunghi e due corti
    const L = lati(P);
    let lung = L[0], corto = L[1];
    if (corto.len > lung.len) [lung, corto] = [corto, lung];
    const mx = P.reduce((s, p) => s + p[0], 0) / 4, my = P.reduce((s, p) => s + p[1], 0) / 4;
    const NU = 14, NV = 6;
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const u = (i + 0.5) / NU - 0.5, v = (j + 0.5) / NV - 0.5;
      blocco(mx + lung.ux * u * (lung.len - 8) + corto.ux * v * (corto.len - 8), my + lung.uy * u * (lung.len - 8) + corto.uy * v * (corto.len - 8), c.zg + 0.3,
        { lu: 2.2, h: 0.35, lv: 2.2, ang: lung.ang, col: LUCERN });
    }
    centraSpillo(t, mx, my, 100, c.zg);
  },
};
