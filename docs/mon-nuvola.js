// Nuvola Lavazza (centro direzionale Lavazza, via Bologna 32, progetto di Cino Zucchi, 2014-2018), costruita a mano il 12/12/2026.
// Quadrato q_396910_4992205. Misure ed etichette: ricerca/misure/nuvola.md.
// VERIFICATO (carta tecnica): tre pezzi senza nome intorno a (170, 520): la lama a cuneo a nord (31 m alla gronda), il corpo basso
//  che la prolunga a sud con la sua curva (15,5 m, 2.920 m2) e un pezzo basso a nord-ovest (5,9 m). it.wikipedia "Nuvola Lavazza" (letta
//  12/12/2026): Cino Zucchi, 2014-2018, oltre 30.000 m2 su 6 piani, facciata a specchio di vetro dalle forme sinuose; l'ex centrale Enel
//  del 1897 ("La Centrale") e l'area archeologica sono accanto, non fanno parte di questo luogo.
// VERIFICATO (foto aerea del Comune 2023, 12/12/2026): tetto del cuneo coperto da pannelli solari, con un blocco tecnico al centro;
//  a sud la copertura è un giardino verde con vialetti curvi.
// DEDOTTO (foto Commons "Retro museo Lavazza.jpg", guardata il 12/12/2026): parete di vetro scuro azzurrino con righe verticali e
//  fasce orizzontali ai piani.
// STIMA: tinte, passo delle righe verticali, quote dei piani (uno ogni 4,5 m), blocco tecnico sul tetto. NON FATTO: la pelle inclinata
//  di vetro a scaglie sul lato ovest (la carta la dà piatta), i vialetti del giardino, l'ex Centrale.
import { scegli, volume, centraSpillo, raggio } from './mon-nastri.js';

const VETRO = '#4a5d73', PANNELLO = '#1f2a37', FASCIA = '#4d5f72', MONT = '#5d7288', PANNELLI = '#2a3c68', BORDO = '#9aa3ad', VERDE = '#778a5c', BASSO = '#2f3b47', TECN = '#9b9d98';

export default {
  nome: 'Nuvola Lavazza',
  quadrato: 'q_396910_4992205',
  costruisci(t) {
    const cuneo = scegli(t, [[150, 200, 525, 565, 28]]);
    const sud = scegli(t, [[125, 190, 470, 510, 12]], (e) => e.g - e.b > 20);
    const nw = scegli(t, [[135, 155, 500, 520, 4]], (e) => e.g - e.b > 8);
    if (cuneo.length !== 1 || sud.length !== 1) return false;
    const a = volume(t, cuneo[0], { muro: VETRO, bande: FASCIA, nastro: 'vetro', piano: 4.5, passo: 0, pannelli: PANNELLO, passoPannelli: 1.9, tetto: PANNELLI, bordo: BORDO, minLato: 3, tutti: true });
    volume(t, sud[0], { muro: VETRO, bande: FASCIA, nastro: 'vetro', piano: 4.5, passo: 0, pannelli: PANNELLO, passoPannelli: 2.2, tetto: VERDE, bordo: BORDO, minLato: 3, tutti: true });
    for (const i of nw) volume(t, i, { muro: BASSO, bande: FASCIA, nastro: 'vetro', piano: 3, passo: 0, pannelli: PANNELLO, passoPannelli: 2.2, tetto: VERDE, bordo: BORDO, minLato: 3, tutti: true });
    // blocco tecnico al centro del tetto del cuneo (stima)
    let cx = 0, cy = 0;
    for (const [x, y] of a.pts) { cx += x; cy += y; }
    cx /= a.pts.length; cy /= a.pts.length;
    t.blocco(cx, cy, a.zg + 0.3, { lu: 6, h: 1.8, lv: 3.5, ang: Math.atan2(a.pts[1][1] - a.pts[0][1], a.pts[1][0] - a.pts[0][0]), col: TECN });
    centraSpillo(t, cx, cy, raggio(t, [...cuneo, ...sud, ...nw], cx, cy), a.zg);
  },
};
