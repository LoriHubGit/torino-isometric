// Elenco dei monumenti costruiti a mano. Ogni voce ha un nome e una funzione che li costruisce
// con gli strumenti di monumenti.js. Misure in metri sopra il suolo.
// Fonti: ricerca/monumenti.json (Wikipedia, MuseoTorino, siti ufficiali) e carta tecnica del Comune.
// Le misure segnate "stima" non sono state trovate nelle fonti: sono proporzioni a occhio.
// Pianta e posizione vengono sempre dalla carta tecnica (edificio con lo stesso nome).

const PIETRA = '#dcd4c2', PIETRA_SCURA = '#b7ae9b', MATTONE = '#a35c42', MATTONE_SCURO = '#8f5440',
  PIOMBO = '#7f868c', GRIGIO_CUPOLA = '#8c949b', COPPI = '#9c5b44', ORO = '#d8b04a',
  OCRA = '#dcae63', CREMA = '#e8d9ae', MARMO = '#e7e2d6', ROSSO_PN = '#b4503e';

import { suolo, gronda, daAzimut } from './mon-comuni.js';
// Dal 07/11/2026 ogni monumento nuovo ha il suo file web/mon-*.js, così più agenti lavorano senza toccarsi.
import SINAGOGA from './mon-sinagoga.js';
import MUSEO_EGIZIO from './mon-egizio.js';
import TORRE_LITTORIA from './mon-torre.js';
import PALAZZO_CIVICO from './mon-civico.js';
import TEATRO_REGIO from './mon-regio.js';
import MAURIZIANA from './mon-mauriziana.js';
import SAN_FILIPPO from './mon-filippo.js';
import FETTA from './mon-fetta.js';
import DUOMO from './mon-duomo.js';
import REALE from './mon-reale.js';
import CAVALLERIZZA from './mon-cavallerizza.js';
import SUBALPINA from './mon-subalpina.js';
import CORPUS from './mon-corpus.js';
import PONTE from './mon-ponte.js'; // 11. Ponte Vittorio Emanuele I, rifatto a mano il 13/11/2026
import MURAZZI from './mon-murazzi.js'; // Murazzi del Po, 13/11/2026
import SPIRITO from './mon-spirito.js'; // Spirito Santo, 13/11/2026
import MARTIRI from './mon-martiri.js'; // Santi Martiri, 13/11/2026
import TERESA from './mon-teresa.js'; // Santa Teresa, 13/11/2026
import CHIABLESE from './mon-chiablese.js'; // Palazzo Chiablese, 13/11/2026
import TEATRO_CARIGNANO from './mon-teatro-carignano.js'; // Teatro Carignano, 13/11/2026
import VITTORIO from './mon-vittorio.js'; // Piazza Vittorio Veneto (i palazzi porticati), 13/11/2026
import CISTERNA from './mon-cisterna.js'; // Palazzo Cisterna, 14/11/2026
import BAROLO from './mon-barolo.js'; // Palazzo Barolo, 14/11/2026
import SAN_CARLO from './mon-sancarlo.js'; // 9. Chiese gemelle di Piazza San Carlo, rifatte a mano il 14/11/2026
import PORTA_NUOVA from './mon-portanuova.js'; // 12. Stazione di Porta Nuova, rifatta a mano il 14/11/2026
import VALENTINO from './mon-valentino.js'; // Castello del Valentino, quadrato q_395910_4989205, 25/11/2026 (primo fuori dal centro)
import VILLA_REGINA from './mon-villaregina.js'; // Villa della Regina, quadrato q_397910_4990205, 25/11/2026
import VILLA_REGINA_SUD from './mon-villaregina-sud.js'; // Villa della Regina (parte sud), quadrato q_397910_4989205, 25/11/2026
import CONSOLATA from './mon-consolata.js'; // Santuario della Consolata, quadrato q_395910_4992205, 25/11/2026
import BORGO_MEDIEVALE from './mon-borgomedievale.js'; // Borgo Medievale, quadrato q_395910_4989205, 25/11/2026
import SACRO_CUORE_GESU from './mon-sacrocuoregesu.js'; // Sacro Cuore di Gesù, quadrato q_394910_4989205, 25/11/2026
import CIMITERO from './mon-cimitero.js'; // Cimitero Monumentale, quadrato q_396910_4992205, 25/11/2026
import SACRO_CUORE_MARIA from './mon-sacrocuoremaria.js'; // Sacro Cuore di Maria, quadrato q_395910_4989205, 25/11/2026
import PORTA_PALAZZO from './mon-portapalazzo.js'; // Mercato di Porta Palazzo, quadrato q_395910_4992205, 25/11/2026
import SUPERGA from './mon-superga.js'; // Basilica di Superga, quadrato q_402910_4992205, 05/12/2026
import LINGOTTO, { LINGOTTO_EST } from './mon-lingotto.js'; // Lingotto, quadrato q_393910_4987205 (le ali con la pista; il Palazzo Esposizioni sta nel quadrato a sud), 05/12/2026
import REGIONE from './mon-regione.js'; // Grattacielo della Regione Piemonte, quadrato q_393910_4986205, 06/12/2026
import AUSILIATRICE from './mon-ausiliatrice.js'; // Basilica di Maria Ausiliatrice, quadrato q_394910_4992205, 05/12/2026
import OLIMPICO from './mon-olimpico.js'; // Stadio Olimpico Grande Torino, quadrato q_392910_4988205, 05/12/2026
import ALLIANZ from './mon-allianz.js'; // Allianz Stadium, quadrato q_392910_4995205, 05/12/2026
import LAVORO from './mon-lavoro.js'; // Palazzo del Lavoro (Nervi), quadrato q_394910_4985205, 05/12/2026
import VELA from './mon-vela.js'; // Palazzo a Vela, quadrato q_394910_4986205, 05/12/2026
import INTESA from './mon-intesa.js'; // Grattacielo Intesa Sanpaolo, quadrato q_393910_4991205, 05/12/2026
import ARSENALE from './mon-arsenale.js'; // Arsenale della Pace, quadrato q_395910_4992205, 25/11/2026
import SAN_GIOACCHINO from './mon-gioacchino.js'; // San Gioacchino, quadrato q_395910_4992205, 25/11/2026
import ESPOSIZIONI, { ESPOSIZIONI_NORD } from './mon-esposizioni.js'; // Torino Esposizioni (salone B di Nervi), quadrato q_395910_4988205 (+ ingresso nel quadrato nord), 05/12/2026
import OGR, { OGR_SUD } from './mon-ogr.js'; // Officine Grandi Riparazioni, quadrato q_393910_4991205 (+ ala sud nel quadrato q_393910_4990205), 05/12/2026
import MASTIO from './mon-mastio.js'; // Mastio della Cittadella, quadrato q_394910_4991205, 05/12/2026
import FARO from './mon-faro.js'; // Faro della Vittoria, quadrato q_398910_4986205 (colle della Maddalena), 05/12/2026
import MAURIZIANO, { MAURIZIANO_OVEST } from './mon-mauriziano.js'; // Ospedale Mauriziano Umberto I, quadrato q_394910_4989205 (+ padiglioni nel quadrato ovest q_393910_4989205), 05/12/2026
import PORTA_SUSA from './mon-portasusa.js'; // Stazione di Porta Susa, quadrato q_394910_4991205, 09/12/2026
import PARCO_DORA, { PARCO_DORA_OVEST } from './mon-parcodora.js'; // Parco Dora (Strippaggio), quadrato q_394910_4993205, 10/12/2026
import TORRI_DORA, { TORRE_MICHELIN } from './mon-torridora.js'; // Parco Dora: quattro torri di evaporazione e torre Michelin, 10/12/2026
import NUOVO from './mon-nuovo.js'; // Palazzo Nuovo, centro, 12/12/2026
import ALPITOUR from './mon-alpitour.js'; // Pala Alpitour, quadrato q_392910_4988205, 12/12/2026
import NUVOLA from './mon-nuvola.js'; // Nuvola Lavazza, quadrato q_396910_4992205, 12/12/2026
import POLITECNICO from './mon-politecnico.js'; // Politecnico di Torino (sede centrale), quadrato q_393910_4990205, 12/12/2026
import MOLINETTE from './mon-molinette.js'; // Ospedale Molinette, quadrato q_394910_4988205, 12/12/2026
import MAUTO from './mon-mauto.js'; // Museo Nazionale dell'Automobile, quadrato q_394910_4987205, 10/12/2026

// Palazzo Madama, il corpo di Juvarra verso Piazza Castello (ritocco del 21/11/2026; prima era il pezzo della carta solo
// ricolorato, con le finestre automatiche da palazzo). Pianta e altezza: carta tecnica (62 x 10-11 m, 26,7 m: verificato).
// Dalle foto (Gabinio, "Palazzo Madama, Piazza Castello, vista da ovest", 028P13, e "PalazzoMadamaTorino.JPG" di Ste73ve,
// Wikimedia Commons, guardate il 21/11/2026): nove campate; piano terra a bugnato con tre portali ad arco al centro; piano
// nobile con finestroni ad arco e una finestra quadrata sopra ognuno; lesene giganti sulle ali, quattro colonne staccate
// davanti alle tre campate centrali, che sporgono; trabeazione; balaustra con quattro statue al centro e vasi sulle ali.
// Foto aerea 2023 del Comune: tetto di lamiera grigio-azzurra più basso della balaustra.
// Dedotto (dalla foto di Gabinio, confrontando la balaustra con la gronda delle torri, che la carta dà): la quota della carta
// è la cima della balaustra. Stime (proporzioni lette sulle foto): piano terra 31% dell'altezza, capitelli al 77%, cornice
// al 90%; sporgenze, misure di finestre, colonne, statue e vasi; i colori. Le due testate hanno una campata sola (stima).
function facciataJuvarra(t, [e, i]) {
  const { nascosti, anello, giro, lati, lato, poligono, allarga, cornice, fascia, finestra, lesene, colonna, sagoma, archetto,
    rettangolo, blocco, tornio, metti, LISCIO } = t;
  nascosti.add(i);
  const p = giro(anello(e)), ll = lati(p), n = ll.length;
  const z0 = suolo(t, e), H = gronda(t, e) - z0, H1 = H * 0.31, H2 = H * 0.77, H3 = H * 0.9;
  const PJ = '#e9e2d3', BUGNE = '#d8cfbd', CHIARO = '#f4efe4', LAMIERA = '#8d99a6', BUIO = '#3a3538';
  // corpo: bugnato sotto, liscio sopra; marcapiano, trabeazione, balaustra tutto intorno, tetto di lamiera dentro
  poligono(p, z0 - 1.5, H1 + 1.5, BUGNE, { conci: 1.0 });
  poligono(p, z0 + H1, H3 - H1, PJ, LISCIO);
  cornice(p, z0 + H1 - 0.45, 0.45, 0.3, CHIARO);
  cornice(p, z0 + H2, H3 - H2 - 0.5, 0.2, PJ);
  cornice(p, z0 + H3 - 0.5, 0.5, 0.8, CHIARO);
  const dentro = allarga(p, -0.45);
  poligono(allarga(p, 0.1), z0 + H3, H - H3 - 0.25, PJ, LISCIO, [dentro]);
  cornice(p, z0 + H - 0.25, 0.25, 0.25, CHIARO, [allarga(p, -0.2)]);
  poligono(dentro, z0 + H3, 0.6, LAMIERA, LISCIO);
  let im = 0;
  for (let k = 1; k < n; k++) if (ll[k].len > ll[im].len) im = k;
  const lm = ll[im], zN = z0 + H1, hO = H2 - H1;
  // Il centro che sporge è un pezzo a parte della carta, senza nome: una striscia di 20,8 x 1,7 m davanti alla facciata
  // (verificato, carta: è il contorno visto dall'alto, cioè la trabeazione sopra le colonne). Si nasconde e dà le misure.
  let sA = lm.len / 3, sB = (lm.len * 2) / 3, SP0 = 1.9;
  const av = t.pezzoVicino(...lm.p(lm.len / 2, 1));
  if (av && av.d < 4 && av.i !== i && !av.e.n && av.e.g - av.e.b > 20) {
    nascosti.add(av.i);
    const ss = [], dd = [];
    for (const [x, y] of anello(av.e)) { ss.push((x - lm.a[0]) * lm.ux + (y - lm.a[1]) * lm.uy); dd.push((x - lm.a[0]) * lm.nx + (y - lm.a[1]) * lm.ny); }
    sA = Math.min(...ss); sB = Math.max(...ss); SP0 = Math.max(...dd);
  }
  const Bc = (sB - sA) / 3, SP1 = 0.4;
  const vaso = (x, y) => metti(tornio([[0.3, 0], [0.52, 0.55], [0.26, 1.0], [0.36, 1.3], [0.001, 1.55]], 6), CHIARO, x, y, z0 + H, 0, LISCIO);
  const statua = (x, y) => metti(tornio([[0.45, 0], [0.55, 1.0], [0.34, 1.9], [0.2, 2.2], [0.28, 2.5], [0.001, 2.85]], 6), CHIARO, x, y, z0 + H, 0, LISCIO);
  const piedistallo = (l, s, d = 0) => { const [x, y] = l.p(s, d - 0.15); blocco(x, y, z0 + H3, { lu: 1.2, h: H - H3 + 0.05, lv: 0.75, ang: l.ang, col: CHIARO }); return [x, y]; };
  const riquadro = (l, s, larga, d) => sagoma(l, s, z0 + H3 + 0.45, rettangolo(larga, H - H3 - 1.1), { col: BUGNE, d });
  // una campata normale: finestra del piano terra, finestrone ad arco con il suo balconcino, finestra quadrata sopra
  function campata(l, s) {
    finestra(l, s, z0 + 2.4, { larga: 1.7, alta: 3.3, telaio: CHIARO, margine: 0.28, cimasa: CHIARO });
    fascia(l, zN, { h: 1.05, sp: 0.4, da: s - 1.75, a: s + 1.75, col: CHIARO });
    finestra(l, s, zN + 1.2, { larga: 2.5, alta: hO * 0.58, arco: true, telaio: CHIARO, margine: 0.3 });
    finestra(l, s, zN + 1.2 + hO * 0.58 + 0.9, { larga: 2.0, alta: hO * 0.16, telaio: CHIARO, margine: 0.25 });
  }
  // ali: tre campate per parte tra quattro lesene giganti; sopra ogni lesena un piedistallo della balaustra con il vaso
  for (const [da, a] of [[0.7, sA - 0.9], [sB + 0.9, lm.len - 0.7]]) {
    const passo = (a - da) / 3;
    lesene(lm, zN, { da, a, n: 4, larga: 1.0, alta: hO, sp: 0.3, col: CHIARO, capitello: CHIARO });
    for (let k = 0; k < 4; k++) vaso(...piedistallo(lm, da + k * passo));
    for (let k = 0; k < 3; k++) { campata(lm, da + (k + 0.5) * passo); riquadro(lm, da + (k + 0.5) * passo, passo - 1.8, 0.14); }
  }
  // centro: zoccolo a bugnato che sporge con i tre portali, parete del piano nobile, quattro colonne staccate,
  // trabeazione e balaustra che le seguono, quattro statue
  fascia(lm, z0 - 1.5, { h: H1 + 1.5, sp: SP0, da: sA - 0.2, a: sB + 0.2, col: BUGNE, fin: { conci: 1.0 } });
  fascia(lm, zN - 0.45, { h: 0.45, sp: SP0 + 0.3, da: sA - 0.5, a: sB + 0.5, col: CHIARO });
  fascia(lm, zN, { h: hO, sp: SP1, da: sA, a: sB, col: PJ });
  fascia(lm, z0 + H2, { h: H3 - H2 - 0.5, sp: SP0, da: sA - 0.2, a: sB + 0.2, col: PJ });
  fascia(lm, z0 + H3 - 0.5, { h: 0.5, sp: SP0 + 0.7, da: sA - 0.9, a: sB + 0.9, col: CHIARO });
  fascia(lm, z0 + H3, { h: H - H3 - 0.25, sp: SP0, da: sA - 0.1, a: sB + 0.1, col: PJ });
  fascia(lm, z0 + H - 0.25, { h: 0.25, sp: SP0 + 0.25, da: sA - 0.3, a: sB + 0.3, col: CHIARO });
  const l0 = lato(lm.p(sA, SP0), lm.p(sB, SP0)), l1 = lato(lm.p(sA, SP1), lm.p(sB, SP1));
  for (let k = 0; k < 3; k++) {
    const s = (k + 0.5) * Bc;
    sagoma(l0, s, z0 - 0.2, archetto(3.5, 6.4), { col: CHIARO, d: 0.05 });
    sagoma(l0, s, z0 - 0.2, archetto(2.9, 6.0), { col: BUIO, d: 0.1 });
    finestra(l1, s, zN + 1.0, { larga: 3.4, alta: hO * 0.6, arco: true, telaio: CHIARO, margine: 0.3 });
    finestra(l1, s, zN + 1.0 + hO * 0.6 + 0.8, { larga: 3.4, alta: hO * 0.17, telaio: CHIARO, margine: 0.25 });
    riquadro(l0, s, Bc - 2.2, 0.04);
  }
  for (let k = 0; k < 4; k++) {
    const s = sA + 0.75 + (k * (sB - sA - 1.5)) / 3;
    const [x, y] = lm.p(s, SP0 - 0.85);
    colonna(x, y, zN, { r: 0.75, h: hO, col: CHIARO, lati: 10 });
    statua(...piedistallo(lm, s, SP0 - 0.5));
  }
  // le due testate: una campata tra due lesene
  for (const l of [ll[(im + n - 1) % n], ll[(im + 1) % n]]) {
    lesene(l, zN, { da: 0.7, a: l.len - 0.7, n: 2, larga: 1.0, alta: hO, sp: 0.3, col: CHIARO, capitello: CHIARO });
    campata(l, l.len / 2);
    for (const s of [0.7, l.len - 0.7]) vaso(...piedistallo(l, s));
    riquadro(l, l.len / 2, l.len - 3.2, 0.14);
  }
}

export const MONUMENTI = [
  {
    // 1. Mole Antonelliana: corpo 45,45 m, cupola fino a 85,85 m, tempietto e lanterna fino a 113 m,
    //    guglia con 10 terrazzini, stella a 167,5 m (it.wikipedia, MuseoTorino; ricerca/monumenti.json).
    //    Profilo della cupola (16/11/2026): larghezza del lato, vista di fronte, misurata su una foto dritta presa da lontano
    //    ("Mole_Antonelliana_from_Piazza_Statuto.jpg", Vale maio, CC BY-SA 3.0, Wikimedia Commons), con la scala presa tra la
    //    punta (167,5 m) e la terrazza (85,85 m): ±1 m. La cupola tiene quasi tutta la larghezza fino a 58 m, poi si stringe
    //    ("a goccia"). Misure e controlli in ricerca/misure_foto_16-11.md. Prima era il profilo di OpenStreetMap (non
    //    verificato), più stretto di 6-8 m tra 54 e 71 m: è in archivio/2026-11-16_misure_monumenti/.
    nome: 'Mole Antonelliana',
    costruisci(t) {
      const { THREE, cerca, pianta, metti, tornio, scatola, prisma, nascosti, lati, lesene, sagoma, archetto, disco, padiglione, LISCIO } = t;
      const lista = cerca('MOLE ANTONELLIANA');
      if (!lista.length) return false;
      const [e, i] = lista[0];
      nascosti.add(i);
      const p = pianta(lista);
      const z0 = suolo(t, e), R2 = Math.SQRT2;
      // 14/12/2026 (Lorenzo: «citazione omessa»): il corpo era un blocco solo fino a 38 m, con gli avancorpi
      // alti quanto il colonnato. Le foto vere mostrano tre scalini. Pianta dalla carta del Comune (assi a 61,4 gradi; u lungo la
      // facciata, v verso via Montebello, in metri dal centro del corpo): corpo 39,6 x 39,8; due ali dietro, 12,95 di fronte e
      // 5,5 di sporgenza; portico davanti 28,9 x 3,8 con sei appoggi. Il centro è quello del corpo, non dell'impronta con il
      // portico: prima la cupola stava 2,15 m troppo avanti. Quote (±1 m) da tre foto di Commons: Gabinio 049B10 e 049B12
      // (CC BY 3.0 it), "from Piazza Statuto" (Vale maio): fascia a 13 m, gronda a 22,5 m, muro del piano rientrato dove finisce
      // il tetto basso (circa 26,5 m sulle ali), base delle colonne a 32,1 m, gronda alta a 38,3 m.
      p.ang = (61.4 * Math.PI) / 180;
      p.cx += 2.15 * Math.sin(p.ang); p.cy -= 2.15 * Math.cos(p.ang);
      const Q = (u, v) => [p.cx + u * Math.cos(p.ang) - v * Math.sin(p.ang), p.cy + u * Math.sin(p.ang) + v * Math.cos(p.ang)];
      // Ritocco del 21/11/2026: dal tetto del corpo in su tutto segue le misure prese sulla stessa foto dritta da Piazza Statuto
      // (Vale maio, CC BY-SA 3.0; scala 13,78 pixel per metro tra la stella a 167,5 m e la terrazza a 85,85 m: ±1 m; i ritagli
      // con il righello sono descritti in ricerca/blocco_21-11/ritocchi.md). Prima: scatolone di 39,5 m fino a 45,4 m, tempietto
      // come scatola scura, lanterna larga 10,4 m, guglia a dieci gradini larghi da 10 a 4,5 m.
      // Misurato sulla foto: colonnato del corpo fino a 38,3 m; tetto scuro fino a 40,3 m; fascia delle lunette da 40,3 a 47,7 m,
      // larga 32,7 m, sei lunette per lato; cornice; la cupola parte svasata a 48,5 m (34,6 m) e a 51,7 m è larga 32,4 m.
      const quadrato = (mezzo) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [p.cx + mezzo * (u * Math.cos(p.ang) - v * Math.sin(p.ang)),
        p.cy + mezzo * (u * Math.sin(p.ang) + v * Math.cos(p.ang))]);
      // un pezzo uguale sui quattro lati di un quadrato largo "larga": scatola lunga lu, alta h, spessa sp, a filo del bordo
      const suiLati = (larga, lu, h, sp, z, col, u = 0) => {
        for (let k = 0; k < 4; k++) {
          const q = p.ang + (k * Math.PI) / 2, d = larga / 2 - sp / 2;
          metti(scatola(lu, h, sp), col, p.cx + u * Math.cos(q) - d * Math.sin(q), p.cy + u * Math.sin(q) + d * Math.cos(q), z0 + z, q, LISCIO);
        }
      };
      const ARDESIA_M = '#5f6168', OMBRA = '#4f5158', CHIARA = '#e9dfc6';
      const PIETRA_C = '#d8cfba';
      // 1) corpo basso con le ali e il portico, fino alla gronda di 22,5 m
      prisma(e, z0 - 0.5, 22.4, PIETRA_C, { piano: 7.4 });
      // uno strato (fascia o cornice) che segue corpo, ali e portico, sporgente di s
      const strato = (z, h, s, col) => {
        for (const [ua, ub, va, vb] of [[-19.8, 19.8, -19.65, 20.15], [-25.3, 25.3, -19.65, -6.7], [-14.4, 14.5, 10, 23.95]]) {
          metti(scatola(ub - ua + 2 * s, h, vb - va + 2 * s), col, ...Q((ua + ub) / 2, (va + vb) / 2), z0 + z, p.ang, LISCIO);
        }
      };
      strato(13.0, 0.5, 0.2, CHIARA);
      strato(21.7, 0.8, 0.55, CHIARA);
      // portico: cinque vani scuri e sei colonne fino alla fascia
      for (let k = 0; k < 6; k++) {
        const u = -13.5 + k * 5.35;
        if (k < 5) metti(scatola(3.7, 11.2, 0.3), OMBRA, ...Q(u + 2.68, 23.2), z0 + 0.6, p.ang, LISCIO);
        metti(tornio([[0.95, 0], [0.95, 0.5], [0.72, 0.7], [0.64, 11.4], [0.95, 12.1], [0.95, 12.6]], 8), CHIARA, ...Q(u, 23.6), z0 + 0.4, 0, LISCIO);
      }
      // tetti bassi di lastre: attorno al corpo, sulle due ali (un padiglione solo, che passa sotto il piano rientrato), sul portico
      metti(tornio([[20.4 * R2, 0], [18.6 * R2, 1.3], [0.001, 1.3]], 4, Math.PI / 4), ARDESIA_M, ...Q(0, 0.25), z0 + 22.5, p.ang);
      padiglione(...Q(0, -13.18), z0 + 22.5, { lu: 51.8, lv: 14.15, h: 4, col: ARDESIA_M, ang: p.ang });
      padiglione(...Q(0.05, 18), z0 + 22.5, { lu: 30.1, lv: 13, h: 3.7, col: ARDESIA_M, ang: p.ang });
      // 2) piano rientrato, largo 37,3 m: muro liscio con le lesene, poi il loggiato con diciotto colonne per lato
      metti(scatola(37.3, 10.1, 37.3), PIETRA_C, p.cx, p.cy, z0 + 22, p.ang, LISCIO);
      metti(scatola(37.9, 0.5, 37.9), CHIARA, p.cx, p.cy, z0 + 31.7, p.ang, LISCIO);
      metti(scatola(33.6, 5.4, 33.6), '#a89f8c', p.cx, p.cy, z0 + 32.2, p.ang, LISCIO);
      for (let k = 0; k < 18; k++) {
        const u = -18.2 + (k * 36.4) / 17;
        suiLati(37.2, 0.62, 5.4, 0.62, 32.2, CHIARA, u);
        suiLati(37.6, 0.6, 4.2, 0.3, 27.3, CHIARA, u);
      }
      metti(scatola(38.4, 1.1, 38.4), CHIARA, p.cx, p.cy, z0 + 37.4, p.ang, LISCIO);
      metti(tornio([[(39.2 / 2) * R2, 0], [(33.4 / 2) * R2, 2.0], [0.001, 2.0]], 4, Math.PI / 4), ARDESIA_M, p.cx, p.cy, z0 + 38.5, p.ang);
      metti(scatola(32.7, 7.4, 32.7), PIETRA, p.cx, p.cy, z0 + 40.3, p.ang, LISCIO);
      metti(scatola(33.7, 0.8, 33.7), CHIARA, p.cx, p.cy, z0 + 47.7, p.ang, LISCIO);
      for (const l of lati(quadrato(32.7 / 2))) {
        lesene(l, z0 + 40.5, { da: 0.45, a: l.len - 0.45, n: 7, larga: 0.75, alta: 7.2, sp: 0.2, col: CHIARA });
        for (let k = 0; k < 6; k++) {
          const s = 0.45 + ((k + 0.5) * (l.len - 0.9)) / 6;
          sagoma(l, s, z0 + 42.4, archetto(4.5, 2.45), { col: CHIARA, d: 0.04 });
          sagoma(l, s, z0 + 42.6, archetto(4.0, 2.0), { col: '#56606b', d: 0.09 });
        }
      }
      // [larghezza del lato, quota sopra il suolo] in metri: misurato su foto il 16/11/2026 (da 51,7 m in su) e il 21/11/2026
      // (la gronda svasata tra 48,5 e 50,5 m), ±1 m
      const prof = [[34.6, 48.5], [33.2, 49.8], [32.6, 50.5], [32.4, 51.7], [32, 53.9], [30.5, 58.3], [28.3, 62.6], [25.5, 67], [22.3, 71.3],
        [18.4, 75.7], [13.7, 80], [11.1, 82.2], [9.5, 85.85]];
      metti(tornio(prof.map(([l, h]) => [(l / 2) * R2, h - 48.5]), 4, Math.PI / 4), '#9b9a96', p.cx, p.cy, z0 + 48.5, p.ang);
      // costoloni rosati sugli spigoli della cupola
      const su = new THREE.Vector3(0, 1, 0);
      for (const s of [-1, 1]) for (const q of [-1, 1]) {
        for (let k = 2; k + 1 < prof.length; k++) {
          const [la, ha] = prof[k], [lb, hb] = prof[k + 1];
          const v1 = new THREE.Vector3((s * la) / 2 * 1.01, ha, (q * la) / 2 * 1.01);
          const v2 = new THREE.Vector3((s * lb) / 2 * 1.01, hb, (q * lb) / 2 * 1.01);
          const d = v2.clone().sub(v1);
          const g = new THREE.CylinderGeometry(0.45, 0.45, d.length(), 4);
          g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(su, d.clone().normalize()));
          g.translate((v1.x + v2.x) / 2, (v1.y + v2.y) / 2, (v1.z + v2.z) / 2);
          metti(g, '#c9a79a', p.cx, p.cy, z0, p.ang);
        }
      }
      // Terrazza panoramica (85,85 m) con la balaustra, larga 12,9 m. Tempietto: due ordini di sei colonne per lato, largo
      // 10,3 m, fino a 98,3 m; quattro frontoni con l'oculo (cima a 102,6 m); tetto ripido di pietra fino a 107,6 m, dove è
      // largo 6,1 m. Tutte misure prese sulla foto (±1 m); 98,33 e 107 m li dà anche il comunicato del Comune (ricerca/monumenti.md).
      metti(scatola(12.9, 0.5, 12.9), PIETRA, p.cx, p.cy, z0 + 85.6, p.ang, LISCIO);
      suiLati(12.9, 12.9, 1.1, 0.3, 86.1, CHIARA);
      metti(scatola(8.6, 11.9, 8.6), OMBRA, p.cx, p.cy, z0 + 86.1, p.ang, LISCIO);
      for (let k = 0; k < 6; k++) for (const [zc, hc] of [[86.1, 5.9], [92.5, 5.5]]) suiLati(10.3, 0.6, hc, 0.6, zc, CHIARA, -4.85 + k * 1.94);
      metti(scatola(10.6, 0.5, 10.6), PIETRA, p.cx, p.cy, z0 + 92.0, p.ang, LISCIO);
      metti(scatola(10.9, 0.9, 10.9), PIETRA, p.cx, p.cy, z0 + 98.0, p.ang, LISCIO);
      for (const l of lati(quadrato(10.9 / 2))) {
        sagoma(l, l.len / 2, z0 + 98.9, [[-5.45, 0], [5.45, 0], [0, 3.7]], { col: CHIARA, sp: 0.5, d: -0.45 });
        disco(l, l.len / 2, z0 + 100.2, { r: 0.6, col: OMBRA, d: 0.09, tratti: 10 });
      }
      metti(tornio([[10.3, 98.9], [9.6, 100.5], [9.1, 101.8], [8.3, 103.5], [7.2, 105.5], [6.3, 107.2], [6.1, 107.6]].map(([l, h]) => [(l / 2) * R2, h - 98.9]), 4, Math.PI / 4),
        '#a79f8b', p.cx, p.cy, z0 + 98.9, p.ang);
      // Lanterna tonda: colonne larghe in tutto 6,2 m, cornice di 7,1 m, da 107,6 a 114,9 m (misurato sulla foto; it.wikipedia
      // dice 113 m per la cima e 15 m di diametro, che sulla foto non tornano: resta scritto come dubbio in ritocchi.md)
      const anelli = (r, n, rc, zc, hc) => { for (let k = 0; k < n; k++) { const q = ((k + 0.5) / n) * 2 * Math.PI;
        metti(new THREE.CylinderGeometry(rc, rc, hc, 6).translate(0, hc / 2, 0), CHIARA, p.cx + r * Math.cos(q), p.cy + r * Math.sin(q), z0 + zc, 0, LISCIO); } };
      metti(tornio([[3.5, 0], [3.5, 0.9], [0.001, 0.9]], 12), PIETRA, p.cx, p.cy, z0 + 107.6, p.ang, LISCIO);
      metti(tornio([[2.1, 0], [2.1, 5.4], [0.001, 5.4]], 12), OMBRA, p.cx, p.cy, z0 + 108.5, p.ang, LISCIO);
      anelli(2.8, 8, 0.3, 108.5, 5.4);
      metti(tornio([[3.1, 0], [3.55, 0.45], [3.55, 1.0], [0.001, 1.0]], 12), PIETRA, p.cx, p.cy, z0 + 113.9, p.ang, LISCIO);
      // Guglia. Da 114,9 a 127,7 m un tamburo a colonne largo 4,2 m in due ordini, con un terrazzino a 123 m; poi la guglia
      // piena che si stringe da 4,1 a 1,8 m fino a 148 m, con tre fasce; terrazzino con la ringhiera a 148 m (3,5 m);
      // tratto sottile fino ai terrazzini di 156,5 e 160 m (2,4 m); punta fino a 165 m; stella a 167,5 m.
      metti(tornio([[1.45, 0], [1.45, 12.4], [0.001, 12.4]], 8, Math.PI / 8), OMBRA, p.cx, p.cy, z0 + 114.9, p.ang, LISCIO);
      anelli(1.9, 8, 0.2, 114.9, 7.9);
      anelli(1.9, 8, 0.2, 123.3, 4.0);
      metti(tornio([[2.45, 0], [2.45, 0.5], [0.001, 0.5]], 8, Math.PI / 8), PIETRA, p.cx, p.cy, z0 + 122.8, p.ang, LISCIO);
      metti(tornio([[2.25, 0], [2.25, 0.5], [0.001, 0.5]], 8, Math.PI / 8), PIETRA, p.cx, p.cy, z0 + 127.2, p.ang, LISCIO);
      const GUGLIA = '#a9a9a4', FERRO_M = '#4a4b4f';
      metti(tornio([[2.05, 127.7], [1.95, 130], [2.07, 130], [2.07, 130.3], [1.9, 130.3], [1.62, 135.6], [1.74, 135.6], [1.74, 135.9], [1.6, 135.9],
        [1.3, 141], [1.42, 141], [1.42, 141.3], [1.28, 141.3], [0.92, 148]].map(([r, h]) => [r, h - 127.7]), 8, Math.PI / 8), GUGLIA, p.cx, p.cy, z0 + 127.7, p.ang, LISCIO);
      const terrazzino = (zc, r) => {
        metti(tornio([[r * 0.5, 0], [r, 0.15], [r, 0.4], [0.001, 0.4]], 8, Math.PI / 8), PIETRA_SCURA, p.cx, p.cy, z0 + zc, p.ang, LISCIO);
        metti(tornio([[r - 0.04, 0], [r - 0.04, 0.95]], 8, Math.PI / 8), FERRO_M, p.cx, p.cy, z0 + zc + 0.4, p.ang, LISCIO);
      };
      terrazzino(148, 1.75);
      metti(tornio([[0.72, 0], [0.62, 8.1]], 8, Math.PI / 8), GUGLIA, p.cx, p.cy, z0 + 148.4, p.ang, LISCIO);
      terrazzino(156.4, 1.2);
      metti(tornio([[0.6, 0], [0.55, 3.3]], 8, Math.PI / 8), GUGLIA, p.cx, p.cy, z0 + 156.8, p.ang, LISCIO);
      terrazzino(160, 1.15);
      metti(tornio([[0.55, 0], [0.1, 4.6]], 8, Math.PI / 8), GUGLIA, p.cx, p.cy, z0 + 160.4, p.ang, LISCIO);
      metti(new THREE.SphereGeometry(0.3, 6, 4), ORO, p.cx, p.cy, z0 + 165.2, p.ang);
      metti(new THREE.OctahedronGeometry(0.9, 0), ORO, p.cx, p.cy, z0 + 166.6, p.ang);
    },
  },
  // 2. Palazzo Reale: dal 22/11/2026 rifatto a mano in web/mon-reale.js (la versione vecchia è in git, ece3306)
  REALE,
  {
    // 3. Palazzo Madama: castello in mattone, facciata di Juvarra in pietra bianca (62,3 x 12,3 m, gronda 25,3 m).
    //    Le quattro torri del castello sono ROTONDE (correzione del 14/11/2026; prima uscivano quadrate con il tetto a piramide):
    //    lo mostrano la foto aerea 2023 del Comune (quattro tetti tondi) e la foto Commons "Palazzo degli Acaja, side view
    //    (Italy, 2010) (edit)". La carta le disegna come quadrati di circa 7 m (gronde 32,9-33,8 m, verificato): qui si nascondono
    //    e si rifanno a 16 lati sullo stesso centro. Stime (dalla foto, scala presa sulla gronda della carta): diametro 10,4 m
    //    (la foto aerea dà circa 12,5 m compreso il tetto che sporge), zoccolo a scarpa, giro di beccatelli a 6,4 m dalla cima,
    //    ultimo piano con otto aperture ad arco, tetto conico basso di coppi alto 2,7 m, largo 12,5 m (foto aerea).
    nome: 'Palazzo Madama',
    costruisci(t) {
      const { cerca, centro, vicini, colora, tornio, metti, nascosti, edifici, lato, sagoma, archetto, rettangolo } = t;
      const juvarra = cerca('PALAZZO MADAMA');
      const acaja = cerca('CASTELLO DEGLI ACAJA');
      if (!acaja.length) return false;
      const c = centro(acaja[0][0]);
      const tutti = vicini(c.cx, c.cy, 45, (e) => e.m || e.d === 'castello');
      const torri = tutti.filter((i) => { const e = edifici[i]; return e.d === 'castello' && e.g - e.b > 28 && centro(e).r < 8; });
      colora(tutti.filter((i) => !torri.includes(i)), '#9b6a55', COPPI);
      if (juvarra.length) facciataJuvarra(t, juvarra[0]);
      const MURO_T = '#9b6a55', MURO_CH = '#ad7b64', BUIO = '#3a3538', R = 5.2;
      for (const i of torri) {
        const e = edifici[i], ce = centro(e);
        nascosti.add(i);
        const z0 = suolo(t, e), zG = gronda(t, e), H = zG - z0;
        // fusto con lo zoccolo a scarpa, beccatelli, ultimo piano un po' più largo, cornice, tetto conico che sporge
        metti(tornio([[R + 0.5, 0], [R + 0.5, 1.7], [R, 4.5], [R, H - 6.4 + 1.5]], 16), MURO_T, ce.cx, ce.cy, z0 - 1.5, 0, { conci: 0.9, curvo: true });
        metti(tornio([[R, 0], [R + 0.6, 0.9], [R + 0.6, 1.3]], 16), MURO_CH, ce.cx, ce.cy, z0 + H - 6.4, 0, { liscio: true });
        metti(tornio([[R + 0.6, 0], [R + 0.6, 5.1]], 16), MURO_T, ce.cx, ce.cy, z0 + H - 5.1, 0, { conci: 0.9, curvo: true });
        metti(tornio([[R + 0.6, 0], [R + 0.95, 0.3], [R + 0.95, 0.55], [0.001, 0.55]], 16), MURO_CH, ce.cx, ce.cy, zG - 0.1, 0, { liscio: true });
        metti(tornio([[R + 1.05, 0], [R * 0.5, 1.6], [0.3, 2.6], [0.001, 2.7]], 16), COPPI, ce.cx, ce.cy, zG + 0.4);
        // un pezzetto di muro tangente al cerchio di raggio rr, nella direzione q (il fuori guarda via dal centro)
        const tangente = (rr, q) => lato([ce.cx + rr * Math.cos(q) + 0.9 * Math.sin(q), ce.cy + rr * Math.sin(q) - 0.9 * Math.cos(q)],
          [ce.cx + rr * Math.cos(q) - 0.9 * Math.sin(q), ce.cy + rr * Math.sin(q) + 0.9 * Math.cos(q)]);
        for (let k = 0; k < 8; k++) {
          const q = ((k + 0.5) / 8) * 2 * Math.PI;
          const l = tangente(R + 0.6, q);
          sagoma(l, l.len / 2, zG - 4.3, archetto(1.3, 2.7), { col: BUIO, d: 0.04 });
          if (k % 2 === 0) { const lf = tangente(R, q); sagoma(lf, lf.len / 2, z0 + H * 0.45, rettangolo(0.45, 1.6), { col: BUIO, d: 0.04 }); }   // feritoie
        }
      }
    },
  },
  // 4. Duomo, campanile e Cappella della Sindone: dal 22/11/2026 rifatto a mano in web/mon-duomo.js (la versione vecchia è in git, ece3306)
  DUOMO,
  {
    // 5. Gran Madre di Dio: come il Pantheon. Nella carta tecnica è in tre pezzi: il camminamento
    //    rialzato intorno (gronda 7,3 m), l'anello esterno del cilindro (circa 37 m, gronda 28,6 m,
    //    con il buco al centro) e il cilindro interno (30 m, gronda 29,8 m). Pezzi che si toccano
    //    hanno i muri di confine "interni", che la mappa non disegna: la chiesa sembrava vuota.
    //    Per questo il cilindro lo costruisco io, pieno, sulla pianta del Comune.
    //    Pronao di 6 colonne verso nord-ovest (azimut 311), più una colonna dietro ogni colonna
    //    d'angolo (it.wikipedia: "6 davanti più 2 dentro"), su un basamento con scalinata.
    //    Stime: altezza della cupola, profondità e altezza del pronao, gradini.
    nome: 'Gran Madre di Dio',
    costruisci(t) {
      const { THREE, cerca, centro, vicini, colora, metti, tornio, scatola, appiattisci, edifici, nascosti } = t;
      const gm = cerca('GRAN MADRE');
      if (!gm.length) return false;
      const [e, i] = gm[0];
      const c = centro(e);
      let anello = null, base = null;
      for (const k of vicini(c.cx, c.cy, 40, (x) => x.d === 'chiesa' || x.m)) {
        if (k === i) continue;
        const x = edifici[k];
        if (x.r.length > 1 && x.g - x.b > 20) anello = k;           // l'anello: alto e con il buco
        else if (x.g - x.b < 12) base = k;                           // il camminamento intorno
      }
      nascosti.add(i);
      if (anello !== null) nascosti.add(anello);
      if (base !== null) { colora([base], PIETRA_SCURA, PIETRA_SCURA); appiattisci(base); }
      const z0 = suolo(t, e);
      const Ri = c.r;                                                  // cilindro interno, circa 15 m
      const Ro = anello !== null ? centro(edifici[anello]).r : Ri + 2; // anello esterno, circa 18 m
      const H1 = (anello !== null ? gronda(t, edifici[anello]) : gronda(t, e) - 1.2) - z0;
      const H2 = gronda(t, e) - z0;
      const zBase = base !== null ? gronda(t, edifici[base]) : z0 + 6.3;
      const L = 48; // lati dei cilindri
      // cilindro esterno: zoccolo più scuro, muro, cornice chiara che sporge
      metti(tornio([[Ro + 0.5, 0], [Ro + 0.5, 1.4], [0.001, 1.4]], L), PIETRA_SCURA, c.cx, c.cy, z0);
      metti(tornio([[Ro, 0], [Ro, H1 - 1.8], [0.001, H1 - 1.8]], L), PIETRA, c.cx, c.cy, z0 + 1.4);
      metti(tornio([[Ro + 0.5, 0], [Ro + 0.5, 0.9], [Ro + 1, 0.9], [Ro + 1, 1.8], [0.001, 1.8]], L), MARMO, c.cx, c.cy, z0 + H1 - 0.4);
      // attico: il cilindro interno che spunta sopra la cornice
      metti(tornio([[Ri, 0], [Ri, H2 - H1 + 1.4], [0.001, H2 - H1 + 1.4]], L), PIETRA, c.cx, c.cy, z0 + H1 + 1.4);
      // cupola bassa con tre anelli a gradini alla base, come il Pantheon
      const GRIGIO_GM = '#8a969e';
      let zz = z0 + H2 + 1.4;
      for (let s = 0; s < 3; s++) {
        const rs = Ri - 0.6 - s * 1.4;
        metti(tornio([[rs, 0], [rs, 0.9], [0.001, 0.9]], L), GRIGIO_GM, c.cx, c.cy, zz);
        zz += 0.9;
      }
      t.cupola(c.cx, c.cy, zz, { r: Ri - 4.4, h: 7.5, lati: L, colCupola: GRIGIO_GM, lanterna: 0 }); // stima

      // pronao verso il ponte: avancorpo pieno attaccato al cilindro, poi il portico con le colonne
      const dir = daAzimut(311);
      const ux = Math.cos(dir), uy = Math.sin(dir);                    // verso il ponte
      const largo = 24, hCol = 15, D = Ro + 9;                         // stime
      const a = (d) => [c.cx + ux * d, c.cy + uy * d];
      const zp = zBase;
      // basamento sotto il pronao e scalinata verso il ponte
      const dIn = 8, dFuori = D + 1.5;
      metti(scatola(dFuori - dIn, zp - z0, largo + 4), PIETRA_SCURA, ...a((dIn + dFuori) / 2), z0, dir);
      for (let k = 0; k < 4; k++) {
        const hk = (zp - z0) * (1 - (k + 1) / 5);
        metti(scatola(2, hk, largo + 8), PIETRA_SCURA, ...a(dFuori + 1 + 2 * k), z0, dir);
      }
      // avancorpo: blocco pieno tra il cilindro e il portico, con il portone scuro
      const dAv = Ro + 4;
      metti(scatola(dAv - dIn, hCol + 1.4, largo - 1.5), PIETRA, ...a((dIn + dAv) / 2), zp, dir);
      metti(scatola(0.4, 9, 4.5), '#5b4a3c', ...a(dAv + 0.1), zp, dir);
      // portico: 6 colonne davanti, tetto e frontone fino al cilindro
      t.pronao(...a(D), zp, { largo, profondo: D - dIn, h: hCol, colonne: 6, col: MARMO, ang: dir + Math.PI / 2 });
      // una colonna dietro ogni colonna d'angolo
      const rc = Math.min(0.9, largo / 6 / 4);
      for (const lato of [-1, 1]) {
        const u = lato * (largo / 2 - rc);
        const [bx, by] = a(D - 2.6);
        metti(new THREE.CylinderGeometry(rc, rc, hCol, 8).translate(0, hCol / 2, 0), MARMO,
          bx + u * Math.cos(dir + Math.PI / 2), by + u * Math.sin(dir + Math.PI / 2), zp);
      }
    },
  },
  {
    // 6. San Lorenzo (Guarini): tamburo 33 m, cupola ocra con finestroni, lanterna fino a 50 m
    //    (it.wikipedia). Altezza della sola cupola: stima (33 -> 42 m, poi lanterna 8 m).
    nome: 'San Lorenzo',
    costruisci(t) {
      const sl = t.cerca('S. LORENZO');
      if (!sl.length) return false;
      const [e, i] = sl[0];
      const c = t.centro(e);
      t.colora(t.vicini(c.cx, c.cy, 25, (x) => x.d === 'chiesa'), OCRA, COPPI);
      t.appiattisci(i);
      const z = gronda(t, e);
      t.cupola(c.cx, c.cy, z, { r: c.r * 0.92, h: 9, lanterna: 8 - 0.5, rl: 2, lati: 8, colCupola: '#cfa458', colLanterna: '#e2c27f', punta: 0.5 });
    },
  },
  {
    // 7. Palazzo Carignano: mattone rosso-bruno a vista (en.wikipedia; OpenStreetMap building:material=brick).
    nome: 'Palazzo Carignano',
    costruisci(t) {
      const pc = t.cerca('PALAZZO CARIGNANO');
      if (!pc.length) return false;
      t.colora(pc.map(([, i]) => i), '#a4583d', COPPI);
    },
  },
  {
    // 8. Porta Palatina: due torri a 16 lati alte 30 m, muro centrale (interturrio), tratto di mura romane di 40 m alto 9,5 m
    //    (MuseoTorino, it.wikipedia, scheda ICCD: ricerca/monumenti.md).
    //    Ritocco del 21/11/2026. Prima la posizione veniva da Wikidata, perché la porta "non era nella carta": ma nei dati rifatti
    //    il 14/11 la carta ce l'ha (pezzo con il nome PORTA PALATINA, alto 22,5 m), e la mappa disegnava tutte e due le cose,
    //    spostate di 4-5 m una dall'altra. Ora il pezzo della carta si nasconde e le torri stanno sui suoi due quadrati
    //    (centri misurati sulla carta il 21/11/2026: verificato; lato dei quadrati 8,0-8,6 m, quindi torri larghe 8,3 m).
    //    Dalla foto "Porta Palatina Torino.JPG" (Commons, guardata il 21/11/2026; è presa da sud: il palazzo della Polizia, che
    //    nella carta sta a ovest, è a sinistra): torre ovest con i merli, torre est senza; muro centrale alto circa due terzi
    //    delle torri, con una fila di nove finestre rettangolari sopra, una di nove finestre ad arco sotto e quattro fornici
    //    alla base (due grandi in mezzo, due piccoli ai lati); finestre ad arco sulle torri a più livelli.
    //    Stime (dalla foto, scala presa sui 30 m delle torri): muro alto 20,4 m e spesso 2,4 m, quote e misure delle finestre.
    nome: 'Porta Palatina',
    costruisci(t) {
      const { metti, tornio, scatola, quota, cerca, nascosti, lato, sagoma, archetto, rettangolo, blocco } = t;
      const dir = daAzimut(117);
      let ovest = [559.6 - Math.cos(dir) * 13.8, 1918.5 - Math.sin(dir) * 13.8], est = [559.6 + Math.cos(dir) * 13.8, 1918.5 + Math.sin(dir) * 13.8];
      const carta = cerca('PORTA PALATINA');
      if (carta.length) { nascosti.add(carta[0][1]); ovest = [543.35, 1927.8]; est = [567.65, 1915.35]; }
      const l = lato(ovest, est), D = l.len, z0 = quota((ovest[0] + est[0]) / 2, (ovest[1] + est[1]) / 2);
      const MATT = '#b4643f', BUIO = '#3a3538', R = 4.15, HT = 30, HW = 20.4, MURO = { conci: 0.8 };
      const torre = ([tx, ty], merli) => {
        metti(tornio([[R + 0.6, 0], [R + 0.25, 3.5], [R, 3.5], [R, HT + 1], [0.001, HT + 1]], 16), MATT, tx, ty, z0 - 1, 0, { conci: 0.8, curvo: true });
        const faccia = (j) => { const q = ((j + 0.5) * Math.PI) / 8, rr = R * Math.cos(Math.PI / 16);
          return [q, lato([tx + rr * Math.cos(q) + 0.7 * Math.sin(q), ty + rr * Math.sin(q) - 0.7 * Math.cos(q)],
            [tx + rr * Math.cos(q) - 0.7 * Math.sin(q), ty + rr * Math.sin(q) + 0.7 * Math.cos(q)])]; };
        for (let j = 0; j < 16; j++) {
          const [q, lf] = faccia(j);
          for (const [zc, quali] of [[8.4, j % 4 === 1], [13.4, j % 2 === 0], [19.9, j % 2 === 1], [25.4, j % 2 === 0]]) {
            if (quali) sagoma(lf, lf.len / 2, z0 + zc, archetto(0.9, 2.2), { col: BUIO, d: 0.04 });
          }
          if (merli && j % 2 === 0) blocco(tx + (R - 0.4) * Math.cos(q), ty + (R - 0.4) * Math.sin(q), z0 + HT, { lu: 0.7, h: 1.5, lv: 1.25, ang: q, col: MATT });
        }
      };
      torre(ovest, true);
      torre(est, false);
      // muro centrale: la faccia verso la città (sud-sud-ovest) sta 2,4 m dietro la linea dei centri delle torri (carta: 3,4 m)
      const s0 = R - 0.4, s1 = D - R + 0.4, LW = s1 - s0;
      blocco(...l.p(D / 2, 1.2), z0 - 1, { lu: LW, h: HW + 1, lv: 2.4, ang: l.ang, col: MATT, fin: MURO });
      for (const f of [lato(l.p(s0, 2.4), l.p(s1, 2.4)), lato(l.p(s1, 0), l.p(s0, 0))]) {
        for (let k = 0; k < 9; k++) {
          const s = (LW * (k + 0.5)) / 9;
          sagoma(f, s, z0 + 15.8, rettangolo(0.9, 1.7), { col: BUIO, d: 0.04 });
          sagoma(f, s, z0 + 9.4, archetto(1.0, 2.3), { col: BUIO, d: 0.04 });
        }
        for (const u of [-2.6, 2.6]) sagoma(f, LW / 2 + u, z0 - 0.2, archetto(3.6, 5.6), { col: BUIO, d: 0.04 });
        for (const u of [-6.7, 6.7]) sagoma(f, LW / 2 + u, z0 - 0.2, archetto(1.9, 3.7), { col: BUIO, d: 0.04 });
      }
      // tratto di mura romane, dopo la torre est
      metti(scatola(40, 9.5, 2), '#a08a74', ...l.p(D + R + 20, 1), z0, l.ang, { conci: 0.7 });
    },
  },
  // 9. Chiese gemelle di Piazza San Carlo: dal 14/11/2026 rifatte a mano in web/mon-sancarlo.js (facciate, campanile in fondo)
  SAN_CARLO,
  {
    // 10. Santa Maria al Monte dei Cappuccini: corpo intonacato (pezzo con il nome, gronda 19,5 m, con il buco del tiburio) e
    //     tiburio ottagonale (pezzo nel buco, gronda 33,9 m: verificato, carta) con il tamburo, l'attico, una cupola bassa a otto
    //     spicchi e la lanterna. Correzione del 14/11/2026: prima la cupola stava sul corpo (19,5 m), quasi tutta dentro il tiburio
    //     (si vedeva solo un anello grigio), e sopra il tiburio restava il tetto a piramide arancione calcolato dalla carta.
    //     Foto aerea 2023 del Comune: cupola chiara a spicchi, tetto del corpo grigio chiaro (dedotto); foto Gabinio "Chiesa di
    //     Santa Maria al Monte dei Cappuccini, vista frontale" (Commons): tamburo con finestre, cornice, attico a pannelli, cupola
    //     appena visibile, lanterna con il cupolino. Stime: quote delle cornici (28,2 m), finestre.
    //     16/11/2026: sopra la gronda del tiburio tetto, lanterna, cupolino e croce rifatti con le misure prese da foto (sotto).
    nome: 'Santa Maria al Monte',
    costruisci(t) {
      const { cerca, centro, vicini, colora, appiattisci, nascosti, edifici, anello, giro, poligono, cornice, lati, finestra, sagoma,
        archetto, rettangolo, tornio, metti, blocco, LISCIO } = t;
      const sm = cerca('S. MARIA DEL MONTE');
      if (!sm.length) return false;
      const [e, i] = sm[0];
      const c = centro(e);
      colora(vicini(c.cx, c.cy, 20, (x) => x.d === 'chiesa' || x.m), CREMA, COPPI);
      const tb = vicini(c.cx, c.cy, 6, (x, k) => k !== i && x.d === 'chiesa' && x.g - x.b > 28);
      if (!tb.length) { colora([i], CREMA, '#b3ada3'); appiattisci(i); return; }
      nascosti.add(tb[0]);
      // Corpo basso rifatto a mano (ritocco del 21/11/2026): prima era il pezzo della carta con le finestre automatiche da
      // palazzo e il tetto piatto grigio chiaro. Pianta, gronda (19,5 m) e falde: carta (verificato). Dalle foto (Zairon,
      // "Torino Chiesa di Santa Maria del Monte dei Cappucini 4", 2020, CC BY-SA 4.0, e Gabinio, vista frontale col sagrato,
      // Wikimedia Commons, guardate il 21/11/2026): muri crema, lesene e cornici grigie, tra le lesene nicchie e finestre ad arco
      // con la cornice grigia, tetti bassi di lastre scure che salgono verso il tiburio, portale con i gradini verso il piazzale.
      // Stime (scala presa sulla gronda del tiburio nella foto di Gabinio): fascia a 6 m, nicchie da 8,7 a 14,3 m, trabeazione
      // alta 1,4 m; quali lati hanno la nicchia e quali la finestra; il lato del portale (quello che guarda più a nord-ovest).
      {
        nascosti.add(i);
        const GRIGIO = '#a09d95', NICCHIA = '#d6c697', LASTRE_C = '#5f5e5d', BUIO_C = '#3a3538';
        const an = anello(e), pc = giro(an), nl = pc.length, girato = pc[0] !== an[0] && (pc[0][0] !== an[0][0] || pc[0][1] !== an[0][1]);
        const zB = suolo(t, e), zG = gronda(t, e), HB = zG - zB, w = (e.w && e.w[0]) || '';
        poligono(pc, zB - 1.5, HB + 1.5 - 0.3, CREMA, LISCIO);   // 30 cm sotto la gronda: sopra ci stanno le falde
        cornice(pc, zB - 1.5, 2.3, 0.15, GRIGIO);
        cornice(pc, zB + 5.8, 0.35, 0.2, GRIGIO);
        cornice(pc, zG - 1.4, 0.9, 0.15, GRIGIO);
        cornice(pc, zG - 0.75, 0.5, 0.5, GRIGIO);
        t.falde(e, LASTRE_C);
        const ls = lati(pc);
        let porta = -1, meglio = -2;
        ls.forEach((l, k) => {
          const esterno = w[girato ? (nl - 2 - k + nl) % nl : k] === '1';
          if (!esterno || l.len < 2.2) return;
          const versoNO = l.nx * -0.766 + l.ny * 0.643;   // quanto il lato guarda ad azimut 310
          if (l.len > 4 && versoNO > meglio) { meglio = versoNO; porta = k; }
        });
        ls.forEach((l, k) => {
          const esterno = w[girato ? (nl - 2 - k + nl) % nl : k] === '1';
          if (!esterno || l.len < 2.2) return;
          for (const s of [0.4, l.len - 0.4]) { const [x, y] = l.p(s, 0.12); blocco(x, y, zB + 6.15, { lu: 0.6, h: HB - 6.15 - 1.4, lv: 0.25, ang: l.ang, col: GRIGIO }); }
          const larga = Math.min(1.6, l.len - 2.0);
          if (larga < 0.7) return;
          if (l.len >= 3.4) {
            sagoma(l, l.len / 2, zB + 8.4, archetto(larga + 0.6, 6.2), { col: GRIGIO, d: 0.06 });
            sagoma(l, l.len / 2, zB + 8.7, archetto(larga, 5.6), { col: k % 2 ? BUIO_C : NICCHIA, d: 0.12 });
          } else {
            sagoma(l, l.len / 2, zB + 8.9, rettangolo(larga + 0.5, 4.4), { col: GRIGIO, d: 0.06 });
            sagoma(l, l.len / 2, zB + 9.15, rettangolo(larga, 3.9), { col: NICCHIA, d: 0.12 });
          }
          if (k === porta) {
            sagoma(l, l.len / 2, zB - 0.3, rettangolo(3.0, 5.6), { col: GRIGIO, d: 0.06 });
            sagoma(l, l.len / 2, zB - 0.3, rettangolo(2.2, 4.9), { col: '#4a3a2e', d: 0.12 });
            for (let g = 0; g < 3; g++) { const [x, y] = l.p(l.len / 2, 0.5 + g * 0.45); blocco(x, y, zB - 1.5, { lu: 4.6 + g * 0.5, h: 1.5 + 0.6 - g * 0.22, lv: 0.9 + g * 0.9, ang: l.ang, col: '#b9b4a8' }); }
          }
        });
      }
      const et = edifici[tb[0]], pt = giro(anello(et));
      let tx = 0, ty = 0;
      for (const [x, y] of pt) { tx += x; ty += y; }
      tx /= pt.length; ty /= pt.length;
      const rV = pt.reduce((m, [x, y]) => m + Math.hypot(x - tx, y - ty), 0) / pt.length;
      const z0 = suolo(t, et), zT = gronda(t, et), zC = gronda(t, e), CORNICE = '#a09d95', BUIO = '#3a3538';   // cornici grigie: foto di Zairon (21/11/2026; prima crema chiaro)
      // tamburo e attico ottagonali, con le cornici e le finestre
      poligono(pt, z0 - 1.5, zT - 0.9 - (z0 - 1.5), CREMA, LISCIO);
      cornice(pt, zC - 0.2, 0.5, 0.25, CORNICE);
      cornice(pt, z0 + 28.0, 0.35, 0.25, CORNICE);
      cornice(pt, z0 + 28.35, 0.45, 0.5, CORNICE);
      cornice(pt, zT - 0.9, 0.4, 0.3, CORNICE);
      cornice(pt, zT - 0.5, 0.5, 0.6, CORNICE);
      for (const l of lati(pt)) {
        if (l.len < 2) continue;
        finestra(l, l.len / 2, z0 + 22.3, { larga: 1.5, alta: 3.6, telaio: CORNICE, margine: 0.25, cimasa: CORNICE });
        sagoma(l, l.len / 2, z0 + 29.6, archetto(l.len * 0.6, 3.0), { col: CORNICE, d: 0.04, sp: 0.06 });
        for (const s of [0.3, l.len - 0.3]) { const [x, y] = l.p(s, 0.06); blocco(x, y, zC + 0.3, { lu: 0.55, h: zT - zC - 1.2, lv: 0.12, ang: l.ang, col: CORNICE }); }
      }
      // Sopra la gronda del tiburio (zT = 33,9 m): misure prese il 16/11/2026 su due foto dritte e da lontano di Zairon
      // ("Torino_Chiesa_di_Santa_Maria_del_Monte_dei_Cappucini_3.jpg" e "_4.jpg", Wikimedia Commons, CC BY-SA 4.0),
      // scala dal tiburio della carta (17,4 m tra due spigoli): ±1,5 m. Dettagli in ricerca/misure/cappuccini.md.
      // Tetto a otto falde di lastre scure alto 3,4 m (fino a 37,3 m), con i displuvi e l'anello di piombo chiari; lanterna
      // ottagonale di circa 4 m con finestre ad arco e lesene, cornice in cima a 41 m; cupolino chiaro fino a 43,2 m;
      // palla e croce fino a 46,9 m. Prima (14/11) qui c'era una cupola bassa grigio chiara di 1,8 m e tutto finiva a 40,8 m.
      // I vertici delle forme a otto lati stanno sugli spigoli del tiburio: angolo q0 (tornio) e qv (direzioni sulla mappa).
      const qv = Math.atan2(pt[0][1] - ty, pt[0][0] - tx), q0 = qv + Math.PI / 2;
      const LASTRE = '#5f5e5d', PIOMBO_C = '#a9adb0', FERRO = '#2e2f33', rG = rV + 0.65, rC = 2.3;
      metti(tornio([[rG, 0], [rG, 0.2], [rC, 3.4], [0.001, 3.4]], 8, q0), LASTRE, tx, ty, zT);       // falde
      metti(tornio([[rC, 0], [rC, 0.15], [0.001, 0.15]], 8, q0), PIOMBO_C, tx, ty, zT + 3.35, 0, LISCIO); // anello di piombo
      // displuvi: listelli chiari dagli spigoli della gronda all'anello (coordinate locali: x = est, z = sud)
      const su = new t.THREE.Vector3(0, 1, 0);
      for (let k = 0; k < 8; k++) {
        const q = qv + (k * Math.PI) / 4, c = Math.cos(q), s = Math.sin(q);
        const v1 = new t.THREE.Vector3(rG * c, 0.25, -rG * s), v2 = new t.THREE.Vector3(rC * c, 3.4, -rC * s), d = v2.clone().sub(v1);
        const g = new t.THREE.CylinderGeometry(0.14, 0.14, d.length(), 4);
        g.applyQuaternion(new t.THREE.Quaternion().setFromUnitVectors(su, d.clone().normalize()));
        g.translate((v1.x + v2.x) / 2, (v1.y + v2.y) / 2, (v1.z + v2.z) / 2);
        metti(g, PIOMBO_C, tx, ty, zT);
      }
      // lanterna: zoccolo, corpo con finestre ad arco e lesene sugli spigoli, cornice scura che sporge (fino a 41 m)
      const rL = 1.85, aL = rL * Math.cos(Math.PI / 8);
      metti(tornio([[1.95, 0], [1.95, 0.3], [0.001, 0.3]], 8, q0), CREMA, tx, ty, zT + 3.5, 0, LISCIO);
      metti(tornio([[rL, 0], [rL, 2.6], [0.001, 2.6]], 8, q0), CREMA, tx, ty, zT + 3.8, 0, LISCIO);
      metti(tornio([[rL, 0], [2.25, 0.35], [2.25, 0.7], [0.001, 0.7]], 8, q0), '#77736c', tx, ty, zT + 6.4, 0, LISCIO);
      for (let k = 0; k < 8; k++) {
        const q = qv + ((k + 0.5) * Math.PI) / 4, c = Math.cos(q), s = Math.sin(q), mz = aL * Math.tan(Math.PI / 8);
        const l = t.lato([tx + aL * c + mz * s, ty + aL * s - mz * c], [tx + aL * c - mz * s, ty + aL * s + mz * c]);
        sagoma(l, l.len / 2, zT + 4.3, archetto(0.62, 1.55), { col: BUIO, d: 0.03 });
        const qs = qv + (k * Math.PI) / 4;
        blocco(tx + (rL - 0.05) * Math.cos(qs), ty + (rL - 0.05) * Math.sin(qs), zT + 3.8,
          { lu: 0.32, h: 2.6, lv: 0.32, ang: qs + Math.PI / 4, col: CORNICE });
      }
      // cupolino chiaro a otto spicchi (fino a 43,2 m), collo, palla e croce di ferro (fino a 46,9 m)
      metti(tornio([[1.45, 0], [1.42, 0.45], [1.25, 1.05], [0.85, 1.6], [0.38, 1.95], [0.001, 2.1]], 8, q0), '#b8bbbc', tx, ty, zT + 7.1);
      metti(tornio([[0.12, 0], [0.12, 0.5], [0.001, 0.5]], 6), FERRO, tx, ty, zT + 9.15, 0, LISCIO);
      metti(new t.THREE.SphereGeometry(0.36, 8, 6).translate(0, 0.36, 0), '#4a4b4f', tx, ty, zT + 9.6, 0, LISCIO);
      blocco(tx, ty, zT + 10.3, { lu: 0.14, h: 2.7, lv: 0.14, ang: 0, col: FERRO });
      blocco(tx, ty, zT + 12.15, { lu: 1.0, h: 0.14, lv: 0.14, ang: 0, col: FERRO });
    },
  },
  // 12. Stazione di Porta Nuova: dal 14/11/2026 rifatta a mano in web/mon-portanuova.js (arcone, portico, volta dell'atrio)
  PORTA_NUOVA,
  SINAGOGA, MUSEO_EGIZIO, TORRE_LITTORIA, PALAZZO_CIVICO, TEATRO_REGIO, MAURIZIANA, SAN_FILIPPO, FETTA, CAVALLERIZZA, SUBALPINA, CORPUS, PONTE, MURAZZI, SPIRITO, MARTIRI, TERESA,
  CHIABLESE, TEATRO_CARIGNANO, VITTORIO,
  CISTERNA, BAROLO,
  VALENTINO, // quadrato San Salvario-Valentino (campo `quadrato` nel file)
  VILLA_REGINA, VILLA_REGINA_SUD, CONSOLATA, BORGO_MEDIEVALE, SACRO_CUORE_GESU, CIMITERO, SACRO_CUORE_MARIA, // 25/11/2026 sera, quadrati nuovi
  PORTA_PALAZZO, ARSENALE, SAN_GIOACCHINO, // 25/11/2026 sera, secondo giro (Porta Palazzo e Borgo Dora)
  SUPERGA, // 05/12/2026 notte, collina di Superga
  LINGOTTO, LINGOTTO_EST, // 05/12/2026 notte, ex fabbrica FIAT con la pista sul tetto (la testa nord con la curva e lo Scrigno stanno nel quadrato est, 05/12/2026 sera)
  REGIONE, // 06/12/2026 notte, Torre Piemonte (Fuksas)
  INTESA, // 05/12/2026 notte, Grattacielo Intesa Sanpaolo (Renzo Piano)
  AUSILIATRICE, // 05/12/2026 notte, Basilica di Maria Ausiliatrice (Valdocco)
  OLIMPICO, // 05/12/2026 notte, Stadio Olimpico Grande Torino (con la Torre di Maratona)
  ALLIANZ, // 05/12/2026 notte, Allianz Stadium (Juventus)
  LAVORO, // 05/12/2026 notte, Palazzo del Lavoro (Pier Luigi Nervi, Italia '61)
  VELA, // 05/12/2026 notte, Palazzo a Vela (Rigotti, Italia '61; Aulenti 2006)
  ESPOSIZIONI, ESPOSIZIONI_NORD, // 05/12/2026 notte, Torino Esposizioni (salone B di Nervi, salone C, ingresso)
  OGR, OGR_SUD, // 05/12/2026 sera, Officine Grandi Riparazioni (due ali a H con corpo centrale; l'ala sud sta nel quadrato a sud)
  MASTIO, // 05/12/2026 sera, Mastio della Cittadella (corso Galileo Ferraris; quadrato q_394910_4991205)
  FARO, // 05/12/2026 notte, Faro della Vittoria (colle della Maddalena; quadrato q_398910_4986205)
  MAURIZIANO, MAURIZIANO_OVEST, // 05/12/2026 sera, Ospedale Mauriziano Umberto I (padiglioni dell'Ottocento; meta' sta nel quadrato ovest)
  PORTA_SUSA, // 09/12/2026, Stazione di Porta Susa (galleria di vetro e acciaio, 385 m)
  PARCO_DORA, PARCO_DORA_OVEST, // 10/12/2026, Parco Dora: tettoia dello Strippaggio con le colonne rosse
  TORRI_DORA, TORRE_MICHELIN, // 10/12/2026, Parco Dora: le torri (due luoghi a parte, lontani dalla tettoia)
  NUOVO, // 12/12/2026, Palazzo Nuovo
  ALPITOUR, // 12/12/2026, Pala Alpitour
  NUVOLA, // 12/12/2026, Nuvola Lavazza
  POLITECNICO, // 12/12/2026, Politecnico di Torino
  MOLINETTE, // 12/12/2026, Ospedale Molinette
  MAUTO, // 10/12/2026, Museo Nazionale dell'Automobile (ala curva di pietra del 1960, volume di Zucchi del 2011)
];

export const CREDITI_MONUMENTI = 'Monumenti: costruiti a mano con forme semplici; misure da Wikipedia, MuseoTorino e carta tecnica, alcune altezze stimate (elenco in ricerca/monumenti.md e ricerca/misure/)';
