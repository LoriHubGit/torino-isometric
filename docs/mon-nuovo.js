// Palazzo Nuovo (Università di Torino, via Sant'Ottavio 20), costruito a mano il 12/12/2026. Quadrato: il centro (area.json).
// Misure ed etichette: ricerca/misure/nuovo.md.
// VERIFICATO (carta tecnica): il complesso è fatto di 9 pezzi: una lama alta e stretta lunga circa 130 m (gronda 36,6 m sopra il suolo,
//  18 vertici), due corpi paralleli di 13,4 m sul lato nord-ovest (quello col nome "PALAZZO NUOVO..."), un'ala sud-est di 21 m, un
//  corpo di 8 m con cortile interno e altri corpi bassi. it.wikipedia (letta 12/12/2026): progetto di Gino Levi-Montalcini, Felice Bardelli,
//  Sergio Hutter e Domenico Morelli, costruito 1961-1966, inaugurato nel 1968, sei piani.
// DEDOTTO (foto Commons "Palazzo Nuovo (5995054765).jpg" e "Palazzo Nuovo.JPG", guardate il 12/12/2026): la lama è una parete di vetro
//  scuro con fasce di cemento chiaro a ogni piano e montanti verticali chiari; sul davanti c'è un corpo basso con tetto grigio.
// STIMA: numero dei piani (uno ogni 3,6 m), passo dei montanti, tinte. NON FATTO: scalinata d'ingresso e murales delle fiancate.
import { scegli, volume, centraSpillo, raggio } from './mon-nastri.js';

const VETRO = '#6a7681', PANNELLO = '#2b3641', CEMENTO = '#b2afa4', CEMENTO_C = '#bdbab0', TETTO = '#6a6c6b', MURO_B = '#b9b6ab', VANO = '#4a535c';

export default {
  nome: 'Palazzo Nuovo',
  costruisci(t) {
    const ids = scegli(t, [[1305, 1392, 1090, 1230, 3.5]]);
    const lama = ids.find((i) => t.edifici[i].g - t.edifici[i].b > 30);
    if (!lama || ids.length < 6) return false;
    let n = 0;
    for (const i of ids) {
      const H = t.edifici[i].g - t.edifici[i].b;
      if (H > 12) volume(t, i, { muro: VETRO, bande: CEMENTO, nastro: 'vetro', piano: 3.6, passo: 0, pannelli: PANNELLO, passoPannelli: 3.3, tetto: TETTO, bordo: CEMENTO, minLato: 6, tutti: true });
      else volume(t, i, { muro: MURO_B, bande: CEMENTO, nastro: 'finestre', vano: VANO, pannelli: '#37424c', passoPannelli: 3.4, piano: 3.6, passo: 0, tetto: TETTO, bordo: CEMENTO_C, minLato: 6 });
      n++;
    }
    // spillo "i" al centro della lama
    const e = t.edifici[lama], a = t.anello(e);
    let cx = 0, cy = 0;
    for (const [x, y] of a) { cx += x; cy += y; }
    cx /= a.length; cy /= a.length;
    centraSpillo(t, cx, cy, raggio(t, ids, cx, cy), e.g - t.zMin);
    return n > 0;
  },
};
