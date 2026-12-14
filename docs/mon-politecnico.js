// Politecnico di Torino, sede centrale (corso Duca degli Abruzzi 24), costruito a mano il 12/12/2026. Quadrato q_393910_4990205.
// Misure ed etichette: ricerca/misure/politecnico.md.
// VERIFICATO (carta tecnica): la sede è spezzata in circa 70 pezzi (gronda da 8 a 30 m): la corte quadrata chiusa a ovest (ala ovest di 25 m,
//  ali nord e sud, ala est), il pettine di corpi paralleli lungo corso Duca degli Abruzzi e il gruppo di dipartimenti a sud. Molti pezzi portano
//  il nome di un dipartimento del Politecnico (Meccanica, Elettronica, Energia, Ambiente, Gestionale...).
// VERIFICATO (it.wikipedia "Politecnico di Torino", letta 12/12/2026): il complesso di corso Duca degli Abruzzi, inaugurato nel novembre 1958
//  dopo la distruzione della sede di Ingegneria nei bombardamenti del dicembre 1942, sorge dove nel 1911 c'era lo Stadium; è la
//  "Cittadella Politecnica". La pagina non dà architetto, materiali né dimensioni.
// DEDOTTO (foto aerea del Comune 2023, 12/12/2026): corte con due prati; tetti piani grigi, i corpi lungo corso Duca con coperture chiare e
//  qualche tetto a falde rosso nel pettine.
// STIMA: quali pezzi appartengono al Politecnico (scelti con riquadri sulla pianta e altezza minima; restano fuori i pezzi bassi e un corpo
//  a nord-ovest), numero dei piani (uno ogni 3,8 m), passo delle lesene, tinte. Nessuna foto da terra guardata. NON FATTO: Aula Magna, portici.
import { scegli, volume, centraSpillo, raggio } from './mon-nastri.js';

const INTONACO = '#d6cdb6', LESENE = '#e7e0cd', VANO = '#4b5762', TETTO = '#8e8f8b', BORDO = '#cbc3ad', TEGOLA = '#9a5b48', ZOCCOLO = '#b2aa95';

export default {
  nome: 'Politecnico di Torino',
  quadrato: 'q_393910_4990205',
  costruisci(t) {
    const ids = scegli(t, [[450, 640, 540, 745, 12], [615, 745, 545, 830, 8], [560, 680, 480, 600, 8]]);
    if (ids.length < 40) return false;
    let tri = 0;
    for (const i of ids) {
      const e = t.edifici[i], H = e.g - e.b;
      volume(t, i, { muro: INTONACO, bande: LESENE, nastro: 'finestre', vano: VANO, pannelli: '#38434e', passoPannelli: 5.2, piano: 3.8, passo: 0, tutti: H > 20, lesene: LESENE, larghezzaLesene: 0.7, tetto: e.f && e.f.length ? TEGOLA : TETTO, falde: true, bordo: BORDO, zoccolo: ZOCCOLO, minLato: 12 });
      tri++;
    }
    // spillo "i" sul pettine lungo corso Duca degli Abruzzi (centro circa (690, 690))
    centraSpillo(t, 690, 690, raggio(t, ids, 690, 690), 30 + (t.edifici[ids[0]].b - t.zMin));
    return tri > 0;
  },
};
