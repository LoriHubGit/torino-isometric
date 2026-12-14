// Teatro Regio. Facciata su Piazza Castello del Settecento (Benedetto Alfieri, 1740); il resto è di Carlo Mollino con Marcello
// Zavelani Rossi, 1967-1973. Dentro, l'aula "a ostrica"; fuori, un corpo di mattoni a forma di bottiglia, una conchiglia
// chiara e la torre scenica.
//
// COSA FA PARTE DEL TEATRO (vedi ricerca/misure/regio.md)
// Verificato (nomi sulla carta): sala "TEATRO REGIO", "TEATRO PICCOLO REGIO". L'Archivio di Stato ha il suo nome e non si tocca.
// Dedotto: i pezzi senza nome. Hanno lo stesso tipo "servizio pubblico", si toccano e la foto aerea li mostra come un unico edificio.
//
// MISURE
// Verificate (carta tecnica): tutte le piante; gronde: ala su piazza 21,2 m, sala 19,9 m, corpo intorno 16,3 m, torre scenica 31,6 m,
//   Piccolo Regio e corpo nord 14 m. Cancellata di Mastroianni alta 3,65 m e larga 24 m (Commons, categoria "Cancellata Odissea Musicale",
//   07/11/2026). Mattone, calcestruzzo bugnato, pietra di Luserna sulla torre scenica, due grandi vetrate sui fianchi: divisare.com, 07/11/2026.
// Dedotte: passo delle finestre 3,8 m: abbaini ogni 7,6 m nella foto aerea (2 campate) e 79,9 m di facciata (carta) = 21 campate;
//   un arco ogni 3 campate (foto); quote dei piani dalla foto Royal_Theather (13,8 px/m, scala presa dal passo).
// Stima (a occhio, dalle foto): conchiglia alta 6,6 m sopra la sala, fascia scura della torre, disegno delle stelle di mattoni,
//   vetrata e fianco sud (la foto c'è solo del lato nord: copiato), strisce sul tetto della torre (forma dalla foto aerea), ogni dettaglio.
import { suolo, gronda } from './mon-comuni.js';

const MATTONE = '#a0604a', MATTONE_SCURO = '#86503f', MATTONE_CHIARO = '#c28064', CREMA = '#e9dcc2', CHIARO = '#f1e8d6', PERSIANA = '#d8d2c1', PIETRA = '#cfc8b8',
  BUGNATO = '#8f8074', ROSA = '#c98c78', ROSA2 = '#bf7f6b', COPPI = '#9c5a45', VETRO1 = '#47606f', VETRO2 = '#5a7486', MONTANTE = '#2c2f33', BUIO = '#332f33',
  FONDO = '#756c60', FERRO = '#3e4044', BRONZO = '#7a6647', CONCHIGLIA = ['#bfc5c6', '#c9cecf', '#d1d6d6', '#d7dbdb'], GIUNTO = '#a3a9ab', ORLO = '#b5b1a7', GHIAIA = '#c6bca6', LUSERNA = '#a3a097', SCURO = '#4d5254',
  TORRE_TETTO = '#d9dddc', STRISCIA = '#6a7178', STRISCE_VETRO = '#7d99ab', LUCERNARIO = '#8f979a', SOLAIO = '#e8e6de';

// un punto della stella di mattoni: rombo chiaro; uno su otto è un buco a stella, scuro
const ROMBO = [[-0.62, 0], [0, -0.62], [0.62, 0], [0, 0.62]];
const STELLA = [[0.55, 0], [0.18, 0.18], [0, 0.55], [-0.18, 0.18], [-0.55, 0], [-0.18, -0.18], [0, -0.55], [0.18, -0.18]];

export default {
  nome: 'Teatro Regio',
  costruisci(t) {
    const { pezzoVicino, nascosti, lato, lati, poligono, anello, fascia, sagoma, archetto, rettangolo, finestra, blocco, trave, metti, tornio, triangoli, falde, capanna, cornice, LISCIO } = t;

    const pezzi = [[806.8, 1418.4], [809.5, 1420.0], [832.5, 1406.0], [766.4, 1418.3], [771.2, 1454.8], [780.1, 1460.7], [785.0, 1453.6], [757.5, 1419.8], [791.3, 1484.0]]
      .map(([x, y]) => pezzoVicino(x, y));
    const [sala, corpo, torre, piccolo, ala] = pezzi;
    if (!(sala.e.n || '').includes('TEATRO REGIO') || !(piccolo.e.n || '').includes('PICCOLO REGIO') || corpo.e.d !== 'servizio pubblico' || torre.e.g - torre.e.b < 28) return false;
    for (const p of pezzi) nascosti.add(p.i);

    const zA = suolo(t, ala.e), zGA = gronda(t, ala.e);        // ala su Piazza Castello: gronda 21,2 m
    const z0 = suolo(t, sala.e), zS = gronda(t, sala.e);       // sala: 19,9 m
    const zC = gronda(t, corpo.e);                             // corpo intorno: 16,3 m
    const zTo = gronda(t, torre.e);                            // torre scenica: 31,6 m
    const zP = gronda(t, piccolo.e);                           // Piccolo Regio e corpo nord: 14 m

    // triangoli scritti a mano con le coordinate della carta: [x, y, quota]
    const A0 = [810, 1420];
    function faccia(punti, col, fin = LISCIO) {
      const v = [];
      for (const [x, y, z] of punti) v.push(x - A0[0], z, A0[1] - y);
      metti(triangoli(v), col, A0[0], A0[1], 0, 0, fin);
    }

    // =============================================================== l'ala del Settecento su Piazza Castello
    const PIANTA_ALA = [[743.6, 1414.9], [755.1, 1409.1], [795.7, 1485.8], [790.4, 1488.6], [783.4, 1492.4], [780.1, 1486.0], [780.8, 1485.6]];
    poligono(PIANTA_ALA, zA - 2, zGA - zA + 2, MATTONE, { conci: 0.42 });
    const fronte = lato([780.8, 1485.6], [743.6, 1414.9]);
    const CAMPATE = 21, B = fronte.len / CAMPATE;
    const sudA = lato([743.6, 1414.9], [755.1, 1409.1]);
    const est = lato([755.1, 1409.1], [795.7, 1485.8]);
    const nordA = lato([795.7, 1485.8], [790.4, 1488.6]);
    const curvo = (w, h) => { const p = [[-w / 2, 0], [w / 2, 0]]; for (let k = 1; k <= 3; k++) { const q = (k / 4) * Math.PI; p.push([(w / 2) * Math.cos(q), h * Math.sin(q)]); } return p; };
    const punta = (w, h) => [[-w / 2, 0], [w / 2, 0], [0, h]];
    // quote sopra il suolo (dedotte dalla foto Royal_Theather)
    const Q = { f1: 7.95, a1: 2.75, ped1: 11.25, f2: 14.6, a2: 1.9, ped2: 16.85, f3: 18.6, a3: 1.8 };
    function finestraPersiane(l, s, z, larga, alta, frontone) {
      finestra(l, s, z, { larga, alta, telaio: CHIARO, margine: 0.13 });
      for (const k of [-1, 1]) sagoma(l, s + k * (larga / 2 + 0.47), z, rettangolo(0.72, alta), { col: PERSIANA, d: 0.13 });
      if (frontone) sagoma(l, s, z + alta + 0.3, frontone(2.3, 0.72), { col: CHIARO, sp: 0.14, d: 0.04 });
    }
    function balconcino(l, s) {
      const [x, y] = l.p(s, 0.42);
      blocco(x, y, zA + Q.f1 - 0.32, { lu: 3, h: 0.2, lv: 0.85, ang: l.ang, col: PIETRA });
      for (const k of [-0.65, 0.65]) { // le mensole sotto il balcone
        const [xm, ym] = l.p(s + k, 0.2);
        blocco(xm, ym, zA + Q.f1 - 0.85, { lu: 0.3, h: 0.53, lv: 0.4, ang: l.ang, col: PIETRA });
      }
      sagoma(l, s, zA + Q.f1 + 0.72, rettangolo(3, 0.07), { col: FERRO, d: 0.82 });
      for (let k = 0; k < 5; k++) sagoma(l, s - 1.4 + k * 0.7, zA + Q.f1 - 0.12, rettangolo(0.07, 0.85), { col: FERRO, d: 0.82 });
    }
    // Lo zoccolo chiaro e la cornice appena sotto il primo piano
    fascia(fronte, zA - 1.5, { h: 2, sp: 0.1, col: PIETRA });
    fascia(fronte, zA + 7.2, { h: 0.3, sp: 0.18, col: MATTONE_SCURO });
    // Cornicione: mattone a sbalzo su file di mensole (foto)
    for (const l of [fronte, sudA, est, nordA]) {
      fascia(l, zGA - 0.75, { h: 0.3, sp: 0.2, col: MATTONE_SCURO });
      fascia(l, zGA - 0.45, { h: 0.5, sp: 0.5, col: MATTONE_CHIARO });
    }
    for (let i = 0; i < CAMPATE; i++) {
      const s = (i + 0.5) * B;
      const arcata = (i - 1) % 3 === 0, grande = i === 10;
      if (arcata) {
        const w = grande ? 4.2 : 3.3, h = grande ? 6.7 : 6.3;
        sagoma(fronte, s, zA, archetto(w + 0.95, h + 0.48), { col: MATTONE_SCURO, d: 0.05 });
        sagoma(fronte, s, zA, archetto(w, h), { col: CREMA, d: 0.09 });
        sagoma(fronte, s, zA, archetto(w - 0.7, h - 1.05), { col: FONDO, d: 0.12 });
        sagoma(fronte, s, zA, archetto(w - 1.3, h - 2.1), { col: BUIO, d: 0.15 });
        if (grande) { // la cancellata di bronzo di Mastroianni, dentro il portico: qui si vede solo un pezzo, sotto l'arco centrale
          sagoma(fronte, s, zA, rettangolo(w - 0.7, 3.65), { col: BRONZO, d: 0.16 });
          for (let k = 0; k < 6; k++) sagoma(fronte, s - (w - 0.7) / 2 + 0.3 + k * 0.53, zA + 0.1, rettangolo(0.18, 3.3), { col: BUIO, d: 0.18 });
        }
      } else {
        sagoma(fronte, s, zA + 0.3, rettangolo(2.2, 3.1), { col: CREMA, d: 0.09 });
        sagoma(fronte, s, zA + 0.3, rettangolo(1.5, 2.75), { col: BUIO, d: 0.12 });
        finestra(fronte, s, zA + 4.25, { larga: 1.25, alta: 1.75, telaio: CREMA, margine: 0.2 });
      }
      finestraPersiane(fronte, s, zA + Q.f1, 1.4, Q.a1, i % 2 ? curvo : punta);
      balconcino(fronte, s);
      finestraPersiane(fronte, s, zA + Q.f2, 1.3, Q.a2, i % 2 ? punta : curvo);
      finestraPersiane(fronte, s, zA + Q.f3, 1.25, Q.a3, null);
    }
    // i tubi di gronda (foto)
    for (const s of [B * 3, B * 9, B * 15, B * 18]) sagoma(fronte, s, zA + 7.5, rettangolo(0.16, zGA - zA - 8.2), { col: MATTONE_SCURO, d: 0.12 });
    // testa sud, su Via Verdi: stesso mattone, tre campate, un portone
    fascia(sudA, zA - 1.5, { h: 2, sp: 0.1, col: PIETRA });
    fascia(sudA, zA + 7.2, { h: 0.3, sp: 0.18, col: MATTONE_SCURO });
    for (let i = 0; i < 3; i++) {
      const s = ((i + 0.5) * sudA.len) / 3;
      if (i === 1) { sagoma(sudA, s, zA, archetto(3.3, 6.3), { col: CREMA, d: 0.08 }); sagoma(sudA, s, zA, archetto(2.3, 4.9), { col: BUIO, d: 0.12 }); }
      else { sagoma(sudA, s, zA + 0.3, rettangolo(2.1, 3.1), { col: CREMA, d: 0.09 }); sagoma(sudA, s, zA + 0.3, rettangolo(1.5, 2.75), { col: BUIO, d: 0.12 }); finestra(sudA, s, zA + 4.25, { larga: 1.25, alta: 1.75, telaio: CREMA, margine: 0.2 }); }
      finestraPersiane(sudA, s, zA + Q.f1, 1.4, Q.a1, i % 2 ? curvo : punta);
      finestraPersiane(sudA, s, zA + Q.f2, 1.3, Q.a2, i % 2 ? punta : curvo);
      finestraPersiane(sudA, s, zA + Q.f3, 1.25, Q.a3, null);
    }
    // il lato est dell'ala: si vede sopra i corpi bassi. Mattone, finestre semplici (stima)
    const passoEst = est.len / 23;
    for (let i = 0; i < 23; i++) {
      const s = (i + 0.5) * passoEst;
      finestra(est, s, zA + 15, { larga: 1.25, alta: 2.1, telaio: CHIARO, margine: 0.1 });
      finestra(est, s, zA + 18.4, { larga: 1.2, alta: 1.8, telaio: CHIARO, margine: 0.1 });
      if (s > 62) { finestra(est, s, zA + 7.9, { larga: 1.3, alta: 2.6, telaio: CHIARO, margine: 0.1 }); finestra(est, s, zA + 3, { larga: 1.2, alta: 2.2, telaio: CHIARO, margine: 0.1 }); }
    }
    // il tetto dell'ala: due falde e testa a padiglione verso sud; a nord finisce contro il palazzo vicino. Pendenza: stima
    {
      const sp = 0.45, h = 3.9;
      const fuori = fronte.p(-0.2, sp), giu = fronte.p(fronte.len + sp, sp);
      const dx = [-fronte.nx * (12.1 + 2 * sp), -fronte.ny * (12.1 + 2 * sp)];
      const a = fuori, b = giu, c = [giu[0] + dx[0], giu[1] + dx[1]], d = [fuori[0] + dx[0], fuori[1] + dx[1]];
      const R0 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2, h];
      const R1b = [(b[0] + c[0]) / 2 - fronte.ux * 6.2, (b[1] + c[1]) / 2 - fronte.uy * 6.2, h];
      const f = (...pp) => [pp.map((p) => [p[0], p[1], p.length > 2 ? p[2] : 0])];
      falde({ f: [f(a, b, R1b, R0), f(c, d, R0, R1b), f(b, c, R1b)] }, COPPI, zGA);
      faccia([[a[0], a[1], zGA], [R0[0], R0[1], zGA + h], [d[0], d[1], zGA]], MATTONE_SCURO, { conci: 0.42 });
      // gli abbaini, solo sul lato est (foto aerea e foto dalla piazza: sul lato della piazza non ci sono): uno ogni 7,6 m
      for (let s = 7; s < est.len - 8; s += 7.6) {
        const [x, y] = est.p(s, -2.4);
        const zb = zGA + (2.4 + sp) * (h / (6.05 + sp)) - 0.25;
        blocco(x, y, zb, { lu: 1.5, h: 1.45, lv: 1.7, ang: est.ang, col: MATTONE });
        capanna(x, y, zb + 1.45, { lu: 2.4, lv: 1.9, h: 0.7, col: COPPI, ang: est.ang + Math.PI / 2 });
        sagoma(est, s, zb + 0.3, rettangolo(0.85, 0.95), { col: VETRO1, d: -2.4 + 0.86 });
      }
    }

    // =============================================================== i corpi bassi tra ala e sala
    const NORD_B = [[784.0, 1464.5], [775.5, 1448.4], [786.0, 1442.9], [794.4, 1458.6]];
    const FOYER = [[764.9, 1428.0], [775.3, 1422.6], [786.0, 1442.9], [775.5, 1448.4]];
    const SUD_B = anello(piccolo.e);
    poligono(NORD_B, zA - 2, zP - zA + 2, MATTONE, { conci: 0.42 });
    poligono(NORD_B, zP, 0.12, ROSA, null);
    poligono(SUD_B, zA - 2, zP - zA + 2, MATTONE, { conci: 0.42 });
    poligono(SUD_B, zP, 0.12, ROSA, null);
    poligono(FOYER, zA - 2, zP - zA + 2.1, SOLAIO);
    // i lucernari tondi del foyer (foto aerea: 5 file sfalsate, bianche con il centro scuro; dentro si vedono dal foyer)
    {
      const u = lato(FOYER[0], FOYER[3]), v = lato(FOYER[0], FOYER[1]);
      for (let i = 0; i < 5; i++) for (let j = 0; j < (i % 2 ? 3 : 4); j++) {
        const su = ((i + 0.5) * u.len) / 5, sv = ((j + (i % 2 ? 1 : 0.5)) * v.len) / 4;
        metti(tornio([[1, 0], [0.75, 0.32], [0.001, 0.6]], 6), LUCERNARIO, FOYER[0][0] + u.ux * su + v.ux * sv, FOYER[0][1] + u.uy * su + v.uy * sv, zP + 0.08, 0, LISCIO);
      }
    }
    // la grande vetrata verso l'ingresso laterale (foto: dal corpo nord si entra da Piazzetta Mollino)
    const vetrata = (l, da, a, zb, zt, passo = 1.8) => {
      const n = Math.max(1, Math.round((a - da) / passo)), p = (a - da) / n;
      for (let k = 0; k < n; k++) sagoma(l, da + (k + 0.5) * p, zb, rettangolo(p, zt - zb), { col: k % 3 === 1 ? VETRO2 : VETRO1, d: 0.1, fin: { liscio: true, vetro: 1, dentro: 0.62 } });  // di notte il foyer acceso
      for (let k = 0; k <= n; k++) sagoma(l, da + k * p, zb, rettangolo(0.22, zt - zb), { col: MONTANTE, d: 0.16 });
      for (let z = zb + 3.2; z < zt - 0.8; z += 3.2) sagoma(l, (da + a) / 2, z, rettangolo(a - da, 0.14), { col: MONTANTE, d: 0.15 });
    };
    const ingresso = lato([794.4, 1458.6], [784.0, 1464.5]);
    fascia(ingresso, zA - 1.5, { h: 2.5, sp: 0.06, col: BUIO });
    vetrata(ingresso, 0, ingresso.len, zA + 3.6, zP - 0.3);
    sagoma(ingresso, ingresso.len / 2, zA, rettangolo(ingresso.len, 3.6), { col: '#3e3b3b', d: 0.08 });
    for (let k = 0; k < 4; k++) {
      const [x, y] = ingresso.p(ingresso.len / 2, 0.5 + k * 0.5);
      blocco(x, y, zA - 1, { lu: ingresso.len, h: 1.6 - k * 0.35, lv: 0.5, ang: ingresso.ang, col: PIETRA });
    }
    const [xe, ye] = ingresso.p(ingresso.len / 2, 0.8);
    blocco(xe, ye, zP - 0.3, { lu: ingresso.len + 0.8, h: 0.4, lv: 1.9, ang: ingresso.ang, col: PIETRA });
    // il muro a sud del Piccolo Regio
    const sudP = lato([757.4, 1414.1], [767.9, 1408.4]);
    const raccordo = lato([755.1, 1409.1], [757.4, 1414.1]);
    for (const l of [sudP, raccordo]) { fascia(l, zA - 1.5, { h: 5.5, sp: 0.08, col: BUGNATO, fin: { conci: 1.4 } }); fascia(l, zP - 0.5, { h: 0.6, sp: 0.2, col: PIETRA }); }
    for (let k = 0; k < 3; k++) finestra(sudP, ((k + 0.5) * sudP.len) / 3, zA + 8.5, { larga: 1.3, alta: 2.6, telaio: PIETRA, margine: 0.15 });
    sagoma(sudP, sudP.len / 2, zA, rettangolo(2.4, 3.3), { col: BUIO, d: 0.1 });

    // =============================================================== il corpo di Mollino a forma di bottiglia
    poligono(anello(corpo.e), z0 - 1.5, zC - z0 + 1.5, MATTONE, { conci: 0.42 });
    poligono(anello(corpo.e), zC, 0.12, ROSA, null);
    // pezzi di tratti dal contorno esterno della carta, in senso antiorario
    const TR = {
      nEst: [[866.0, 1415.2], [869.7, 1422.4]],
      nStelle: [[869.7, 1422.4], [857.7, 1431.0], [845.6, 1437.9]],
      nVetro: [[845.6, 1437.9], [832.4, 1443.2], [813.4, 1447.6]],
      nCollo: [[813.4, 1447.6], [811.0, 1449.4], [803.1, 1459.7], [796.5, 1461.8], [795.2, 1460.9], [794.4, 1458.6]],
      sOvest: [[767.9, 1408.4], [764.8, 1402.5]],
      sCollo: [[764.8, 1402.5], [770.6, 1399.1], [786.3, 1397.7]],
      sVetro: [[786.3, 1397.7], [790.4, 1395.1], [800.1, 1385.1], [805.8, 1380.9]],
      sStelle: [[805.8, 1380.9], [822.9, 1371.2], [839.6, 1364.3]],
      sEst: [[839.6, 1364.3], [844.2, 1373.2]],
    };
    const tratti = (pp) => pp.slice(0, -1).map((p, k) => lato(p, pp[k + 1]));
    const zB = 5.2; // alto il basamento di calcestruzzo bugnato (stima, foto)
    function basamento(l, col = BUGNATO) {
      fascia(l, z0 - 1.5, { h: zB + 1.5, sp: 0.1, col, fin: { conci: 1.45 } });
      fascia(l, z0 + zB, { h: 0.35, sp: 0.2, col: PIETRA });
    }
    function parapetto(l) { trave(l.p(0, -0.05), l.p(l.len, -0.05), zC, { h: 0.85, sp: 0.35, col: MATTONE_SCURO }); }
    function stelle(l) {
      let riga = 0;
      const ds = 1.9, dz = 1.6;
      for (let z = z0 + zB + 1.1; z < zC - 0.8; z += dz, riga++) {
        for (let s = 0.7 + (riga % 2) * (ds / 2); s < l.len - 0.5; s += ds) {
          const buco = Math.abs(Math.sin(s * 7.13 + z * 3.71) * 43758.5453) % 1 < 0.13;
          sagoma(l, s, z, buco ? STELLA : ROMBO, { col: buco ? BUIO : MATTONE_CHIARO, d: 0.07 });
        }
      }
    }
    for (const nome of Object.keys(TR)) for (const l of tratti(TR[nome])) { basamento(l); parapetto(l); }
    for (const l of [...tratti(TR.nStelle), ...tratti(TR.sStelle)]) stelle(l);
    for (const l of [...tratti(TR.nVetro), ...tratti(TR.sVetro)]) {
      vetrata(l, 0.3, l.len - 0.3, z0 + zB + 0.5, zC - 0.45);
      fascia(l, zC - 0.5, { h: 0.55, sp: 0.25, col: FERRO, da: 0, a: l.len });
    }
    // la pensilina tonda sopra la porta laterale (foto divisare), sul lato nord
    {
      const l = tratti(TR.nVetro)[1], s = l.len * 0.72;
      sagoma(l, s, z0 + zB - 1, rettangolo(5.2, 3.1), { col: BUIO, d: 0.13 });
      const [x, y] = l.p(s, 0.9);
      blocco(x, y, z0 + zB - 1, { lu: 6.4, h: 0.45, lv: 1.9, ang: l.ang, col: FERRO });
    }
    // il pianerottolo dietro le colonne del collo: i due tagli scuri della terrazza (foto aerea)
    for (const p of [[[798.5, 1450.5], [801, 1449.2], [804.6, 1450.6], [805.2, 1453.2], [803, 1451.8], [800.6, 1452]], [[774.4, 1406.6], [776.4, 1405.2], [779.8, 1405.6], [780.6, 1408.6], [778.4, 1407.2], [776, 1407.4]]]) poligono(p, zC + 0.1, 0.06, '#57423c');

    // sulla terrazza, in giro alla conchiglia, i piccoli lucernari tondi che la foto aerea mostra come puntini chiari
    for (const [x, y] of [[793, 1449], [790, 1444], [785, 1438.5], [781, 1432], [778.5, 1425], [778.5, 1417], [781, 1409.5], [791, 1398.5], [799, 1391.5], [810, 1383], [818, 1378], [822, 1445], [815, 1444.5], [808, 1445.5]]) {
      metti(tornio([[0.55, 0], [0.42, 0.3], [0.001, 0.42]], 6), SOLAIO, x, y, zC + 0.1, 0, LISCIO);
    }

    // =============================================================== sala, conchiglia e torre scenica
    poligono(anello(sala.e), z0 - 1.5, zS - z0 + 1.5, GHIAIA, null);
    // il lato est, verso Via Montebello: basamento bugnato e tre fasce scure con le finestre a nastro (foto); in fondo le lame verticali
    const lEst = lato([844.2, 1373.2], [866.0, 1415.2]);
    fascia(lEst, z0 - 1.5, { h: zB + 1.5, sp: 0.1, col: BUGNATO, fin: { conci: 1.45 } });
    fascia(lEst, z0 + zB, { h: zS - z0 - zB, sp: 0.08, col: SCURO });
    fascia(lEst, z0 + zB, { h: 0.3, sp: 0.2, col: PIETRA });
    fascia(lEst, zS - 0.3, { h: 0.45, sp: 0.25, col: ORLO });
    const taglio = lEst.len * 0.68;
    for (const z of [6.7, 10.9, 15.1]) {
      sagoma(lEst, taglio / 2, z0 + z, rettangolo(taglio, 1.05), { col: STRISCE_VETRO, d: 0.12 });
      for (let s = 0.7; s < taglio; s += 1.5) sagoma(lEst, s, z0 + z, rettangolo(0.16, 1.05), { col: MONTANTE, d: 0.14 });
      fascia(lEst, z0 + z + 1.05, { h: 0.2, sp: 0.2, col: ORLO, da: 0, a: taglio });
    }
    for (let s = taglio + 0.4; s < lEst.len - 0.2; s += 0.7) sagoma(lEst, s, z0 + zB + 0.3, rettangolo(0.28, zS - z0 - zB - 0.7), { col: '#3b3f42', d: 0.12 });
    // due porte di servizio
    for (const s of [lEst.len * 0.2, lEst.len * 0.55]) sagoma(lEst, s, z0, rettangolo(2.2, 3.2), { col: BUIO, d: 0.13 });

    // La conchiglia: si parte dal bordo curvo della sala e si sale verso una linea davanti alla torre.
    const BORDO = [[828.2, 1434.0], [813.4, 1438.6], [805.8, 1439.7], [800.8, 1439.2], [797.0, 1437.7], [789.1, 1432.2], [786.9, 1429.1], [785.3, 1420.9], [785.6, 1416.3], [788.4, 1410.5], [792.5, 1404.9], [803.0, 1396.1], [816.1, 1388.0]];
    // il bordo si arrotonda con il metodo di Chaikin: due passi
    let liscio = BORDO;
    for (let g = 0; g < 2; g++) {
      const n = [liscio[0]];
      for (let k = 0; k + 1 < liscio.length; k++) {
        const [a, b] = [liscio[k], liscio[k + 1]];
        n.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
      }
      n.push(liscio[liscio.length - 1]);
      liscio = n;
    }
    const C0 = [829.4, 1427.2], C1 = [814.5, 1396.5];  // la linea in cima, poco dentro la faccia ovest della torre
    const cc = lato(C0, C1);
    const verso = (p) => { // il punto della linea più vicino a p
      const s = Math.max(0, Math.min(cc.len, (p[0] - C0[0]) * cc.ux + (p[1] - C0[1]) * cc.uy));
      return [C0[0] + cc.ux * s, C0[1] + cc.uy * s];
    };
    const ALTA = 6.6, FASCE = [0, 0.3, 0.58, 0.8, 1];
    const zCo = (q) => zS + 0.3 + ALTA * Math.sin((q * Math.PI) / 2);
    const P = (p, q) => { const c = verso(p); return [p[0] + (c[0] - p[0]) * q, p[1] + (c[1] - p[1]) * q, zCo(q)]; };
    for (let f = 0; f + 1 < FASCE.length; f++) {
      const tri = [];
      for (let k = 0; k + 1 < liscio.length; k++) {
        const a = P(liscio[k], FASCE[f]), b = P(liscio[k + 1], FASCE[f]), c = P(liscio[k + 1], FASCE[f + 1]), d = P(liscio[k], FASCE[f + 1]);
        tri.push(a, b, c, a, c, d);
      }
      faccia(tri, CONCHIGLIA[f]);
    }
    // i giunti della copertura: righe sottili dall'orlo verso la torre, così la forma si legge anche con il bianco pieno (disegno, non misura)
    const giunti = [];
    for (let k = 3; k < liscio.length - 2; k += 6) {
      const p = liscio[k], q = liscio[k + 1], lq = Math.hypot(q[0] - p[0], q[1] - p[1]), w = 0.14 / lq;
      const p0 = [p[0] + (q[0] - p[0]) * -w, p[1] + (q[1] - p[1]) * -w], p1 = [p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w];
      for (let f = 0; f + 1 < FASCE.length; f++) {
        const su = (r) => [r[0], r[1], r[2] + 0.1];
        const a = su(P(p0, FASCE[f])), b = su(P(p1, FASCE[f])), c = su(P(p1, FASCE[f + 1])), d = su(P(p0, FASCE[f + 1]));
        giunti.push(a, b, c, a, c, d);
      }
    }
    faccia(giunti, GIUNTO);
    // il muretto chiaro sotto l'orlo della conchiglia, sopra la terrazza
    const orlo = [];
    for (let k = 0; k + 1 < liscio.length; k++) {
      const a = liscio[k], b = liscio[k + 1];
      orlo.push([a[0], a[1], zC], [b[0], b[1], zC], [b[0], b[1], zS + 0.32], [a[0], a[1], zC], [b[0], b[1], zS + 0.32], [a[0], a[1], zS + 0.32]);
    }
    faccia(orlo, ORLO);

    // la torre scenica: pianta della carta, pietra di Luserna in basso (divisare), fascia scura in alto (foto dalla piazza), orlo chiaro
    const T = anello(torre.e);
    const zFa = zTo - 5.4;
    poligono(T, z0 - 1, zTo - z0 + 1, LUSERNA, { conci: 1.4 });
    cornice(T, zFa, 4.75, 0.05, SCURO);
    for (const l of lati(T)) { // lame verticali della fascia scura
      if (l.len < 6) continue;
      for (let s = 0.8; s < l.len - 0.4; s += 1.6) sagoma(l, s, zFa + 0.25, rettangolo(0.3, 4.3), { col: '#3b4042', d: 0.1 });
    }
    cornice(T, zTo - 0.7, 0.75, 0.4, TORRE_TETTO);
    poligono(T, zTo + 0.05, 0.05, TORRE_TETTO);
    // sul tetto della torre le strisce scure a raggiera, tutte intorno (foto aerea)
    const Cx = T.reduce((q, p) => q + p[0], 0) / T.length, Cy = T.reduce((q, p) => q + p[1], 0) / T.length;
    for (const l of lati(T)) {
      if (l.len < 6) continue;
      const n = Math.round(l.len / 4.2);
      for (let k = 0; k < n; k++) {
        const a = l.p(((k + 0.5) * l.len) / n, -0.5);
        const b = [a[0] + (Cx - a[0]) * 0.33, a[1] + (Cy - a[1]) * 0.33];
        trave(a, b, zTo + 0.08, { h: 0.28, sp: 0.55, col: STRISCIA });
      }
    }
    // impianti sui tetti piani della sala, dove la foto aerea ne mostra (a nord e a sud della conchiglia)
    for (const [x, y, lu, lv, h] of [[825, 1437, 5, 3, 1.6], [838, 1430, 4, 5, 1.9], [852, 1421, 3.5, 4, 1.4], [823, 1383, 6, 3, 1.5], [833, 1378, 4, 3, 1.3]]) {
      blocco(x, y, zS, { lu, h, lv, ang: lEst.ang, col: ORLO });
      blocco(x, y, zS + h, { lu: lu + 0.3, h: 0.15, lv: lv + 0.3, ang: lEst.ang, col: FERRO });
    }
  },
};
