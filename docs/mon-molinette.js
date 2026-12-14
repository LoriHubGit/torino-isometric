// Ospedale Molinette (Città della Salute, corso Bramante 88-90, Torino), costruito a mano il 12/12/2026.
// Quadrato q_394910_4988205. Misure ed etichette: ricerca/misure/molinette.md.
// VERIFICATO (carta tecnica): il pezzo col nome "PRESIDIO OSPEDALIERO MOLINETTE | ASILO NIDO" sta a (680, 137), gronda 9,1 m; attorno ci sono
//  circa 55 pezzi (8-32 m alla gronda) in una pettinatura di padiglioni lunghi e paralleli, collegati da corpi bassi, più una lama di 32 m lungo
//  corso Bramante a est. it.wikipedia "Ospedale Molinette" (letta 12/12/2026): inaugurato nel 1935 da Vittorio Emanuele III, progetto di Eugenio
//  Mollino, 13 padiglioni all'origine (oggi "decine"), collegati da camminamenti coperti e tunnel; si trova in corso Bramante 88-90.
// DEDOTTO (foto aerea del Comune 2023, 12/12/2026): padiglioni con tetti a falde di coppi rossi; la lama lungo corso Bramante ha tetto piano
//  grigio; corpi bassi di collegamento con tetti piani.
// STIMA: quali pezzi appartengono all'ospedale (riquadri sulla pianta con altezza minima: restano fuori i pezzi bassi e le case lungo via
//  Cherasco), numero dei piani (uno ogni 3,8 m), tinte e nastri delle finestre. Nessuna foto da terra guardata. NON FATTO: la parte a sud nel
//  quadrato q_394910_4987205 (altri ospedali: Sant'Anna, Regina Margherita), cappella, camminamenti coperti.
import { scegli, volume, centraSpillo, raggio } from './mon-nastri.js';

const INTONACO = '#d9d0b8', LESENE = '#e8e1ce', VANO = '#4a5560', TETTO = '#8d8e8a', BORDO = '#cdc5ae', TEGOLA = '#9a5b48', ZOCCOLO = '#b4ab96', LAMA = '#bdbab0';

export default {
  nome: 'Ospedale Molinette',
  quadrato: 'q_394910_4988205',
  costruisci(t) {
    const ids = scegli(t, [[530, 770, -25, 285, 9], [770, 835, 40, 330, 12]]);
    if (ids.length < 25) return false;
    for (const i of ids) {
      const e = t.edifici[i], H = e.g - e.b, lama = H > 28;
      volume(t, i, { muro: lama ? LAMA : INTONACO, bande: LESENE, nastro: 'finestre', vano: VANO, pannelli: '#38434e', passoPannelli: 5.2, piano: 3.8, passo: 0, tetto: e.f && e.f.length ? TEGOLA : TETTO, falde: true, bordo: BORDO, minLato: 14, tutti: true });
    }
    centraSpillo(t, 650, 140, raggio(t, ids, 650, 140), 25 + (t.edifici[ids[0]].b - t.zMin));
    return true;
  },
};
