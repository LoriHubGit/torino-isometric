// Grattacielo Intesa Sanpaolo (Renzo Piano, corso Inghilterra 3, Torino; cantiere 2011-2015, inaugurato 10/04/2015) (05/12/2026).
// Quadrato q_393910_4991205 (controllato: il pezzo "GRATTACIELO INTESA SANPAOLO" alto 156,4 m sta qui, a x 802-854, y 320-378).
// Coordinate: metri dall'angolo sud-ovest di quel quadrato. Misure ed etichette: ricerca/misure/intesa.md.
//
// COME È FATTO
// Pianta (verificato come dato, carta tecnica): rettangolo 48,1 x 34,0 m, ruotato; lati lunghi verso est-sud-est e ovest-nord-ovest.
// Un secondo pezzo di 10,6 x 20,0 m, alto 135,3 m, è appoggiato al lato corto nord-nord-est (nucleo dei servizi: dedotto, non verificato).
// Sistema ruotato: u = lungo il lato lungo (verso nord-nord-est), v = a sinistra di u (verso ovest-nord-ovest). Origine = angolo sud.
// ALTEZZE: la carta dà 156,4 m alla gronda (verificato); it.wikipedia 05/12/2026: 166,26 m al tetto (e 167,25 m nel testo). La differenza,
// 9,9 m, è la serra bioclimatica in cima (dedotto: la gronda della carta è sotto la serra).
// Facce: A = est-sud-est (lunga), B = nord-nord-est (corta), C = ovest-nord-ovest (lunga), D = sud-sud-ovest (corta).
// Dalle fonti (it.wikipedia, 38 piani, auditorium, serra all'ultimo piano, lamelle motorizzate, sei megacolonne bianche che si
// restringono salendo): verificato come testo. Tutto il resto (colori, passo delle lamelle, posizione di auditorium, giardino,
// colonne, pendenza della serra, dettagli del nucleo): STIME, senza foto guardate.
import { suolo, gronda } from './mon-comuni.js';

const VETRO = '#9ab6cb', VETRO_SCURO = '#4d6479', LAMELLA = '#e8eef1', PELLE = '#c3d4df', SOLAIO = '#e4e8ea', BIANCO = '#ecefef',
  ATRIO = '#3f5163', AUDIT = '#d8d3c8', SERRA = '#b4d2de', NUCLEO = '#cfd3d3', FESSURA = '#56687a',
  PRATO = '#6c9a5a', TETTO = '#8d969d',
  RAMPA = '#cbc7b6', CORTE = '#5f6468', BUCO = '#23282d';  // PRATO: solo il giardino a terra

export default {
  nome: 'Grattacielo Intesa Sanpaolo',
  quadrato: 'q_393910_4991205',
  costruisci(t) {
    const { pezzoVicino, nascosti, lato, lesene, fascia, poligono, cornice, blocco, falde, LISCIO } = t;

    // ---------- i due pezzi della carta (centri letti il 05/12/2026), con controllo
    const torre = pezzoVicino(828.0, 349.2), nucleo = pezzoVicino(841.5, 375.3);
    if (!torre || torre.d > 3 || !/INTESA/i.test(torre.e.n || '')) return false;
    const hT = torre.e.g - torre.e.b;
    if (hT < 120 || hT > 200) return false;
    nascosti.add(torre.i);
    const haNucleo = nucleo && nucleo.d < 3 && /torre|grattacielo/.test(nucleo.e.d || '') && nucleo.e.g - nucleo.e.b > 100;
    if (haNucleo) nascosti.add(nucleo.i);

    // ---------- sistema ruotato
    const O = [832.0, 320.0], U = [0.4627, 0.8865], V = [-0.8865, 0.4627];
    const ANG = Math.atan2(U[1], U[0]);
    const Pt = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
    const rett = (u0, u1, v0, v1) => [Pt(u0, v0), Pt(u1, v0), Pt(u1, v1), Pt(u0, v1)];
    const LU = 48.1, LV = 34.0;
    const zb = suolo(t, torre.e);                        // base
    const zG = gronda(t, torre.e);                       // gronda (156,4 m sopra il suolo della carta)
    const hSerra = 9.9;                                  // 166,26 - 156,4 (dedotto)
    const zLob = zb + 12.0;                              // il corpo di vetro comincia sopra l'atrio alto (stima)
    const A = lato(Pt(0, 0), Pt(LU, 0)), B = lato(Pt(LU, 0), Pt(LU, LV)), C = lato(Pt(LU, LV), Pt(0, LV)), D = lato(Pt(0, LV), Pt(0, 0));

    // ---------- atrio basso (vetro scuro, rientrato di 2,5 m sui lati lunghi) con i pilastri di appoggio
    poligono(rett(2.5, LU - 2.5, 2.5, LV - 2.5), zb - 1.5, zLob - zb + 1.5, ATRIO, LISCIO);
    cornice(rett(2.5, LU - 2.5, 2.5, LV - 2.5), zb + 2.8, 0.35, 0.15, VETRO_SCURO);   // marcapiano dell'atrio

    // ---------- corpo di vetro: dal piano di sopra alla gronda
    poligono(rett(0, LU, 0, LV), zLob, zG - zLob, VETRO, LISCIO);

    // ---------- doppia pelle sui lati lunghi: lastre chiare verticali ogni ~3 m davanti al vetro scuro (stima) e lamelle a ogni piano
    const nPiani = 34, passo = (zG - zLob) / nPiani;
    for (const f of [A, C]) {
      lesene(f, zLob, { da: 1.4, a: f.len - 1.4, n: 16, larga: 2.1, alta: zG - zLob, sp: 0.6, col: PELLE });
      for (let k = 0; k < nPiani; k++) fascia(f, zLob + k * passo + passo * 0.5, { h: 0.28, sp: 1.0, col: LAMELLA });
    }
    // ---------- lati corti: solai a vista a ogni piano, travi più grosse ogni quattro piani
    for (const f of [B, D]) {
      for (let k = 0; k < nPiani; k++) fascia(f, zLob + k * passo + passo * 0.5, { h: 0.45, sp: 0.35, col: SOLAIO });
      for (let k = 2; k < nPiani; k += 4) fascia(f, zLob + k * passo, { h: 1.1, sp: 0.8, col: BIANCO });
    }
    // ---------- le sei megacolonne bianche (sei in tutto, 3 sul lato sud-sud-ovest e 2 + il nucleo sul lato opposto) che si restringono salendo
    function megacolonna(f, s) {
      const N = 9, h0 = zb - 1.0, seg = (zG - h0) / N;
      for (let k = 0; k < N; k++) {
        const q = k / (N - 1), larga = 2.8 - 1.5 * q, sp = 2.0 - 0.8 * q;
        lesene(f, h0 + k * seg, { da: s, a: s, n: 1, larga, alta: seg + 0.05, sp, col: BIANCO });
      }
    }
    for (const s of [2.5, 17, 31.5]) megacolonna(D, s);
    for (const s of [2.5, 31.5]) megacolonna(B, s);
    // ---------- sull'attacco in alto: soletta di bordo bianca
    cornice(rett(0, LU, 0, LV), zG - 0.9, 0.9, 0.5, BIANCO);

    // ---------- auditorium sospeso (volume chiaro che sporge dal lato ovest-nord-ovest, staccato dal suolo) e giardino davanti: stime
    {
      const [ax, ay] = Pt(18, LV + 1.0);
      blocco(ax, ay, zb + 2.6, { lu: 24, h: 8.5, lv: 8.5, ang: ANG, col: AUDIT });
      blocco(ax, ay, zb + 11.0, { lu: 24.6, h: 0.5, lv: 9.1, ang: ANG, col: BIANCO });
      const [px, py] = Pt(18, LV - 1.2);
      blocco(px, py, zb + 2.0, { lu: 2.4, h: 9.8, lv: 1.6, ang: ANG, col: BIANCO });
      poligono(rett(4, 44, -14, -2), zb + 0.0, 0.18, PRATO, LISCIO);          // giardino sul lato est-sud-est (stima)
    }

    // ---------- cima (10/12, foto vera su Commons guardata): serra rientrata col tetto piano, e tutto intorno una gabbia bianca
    // aperta (aste verticali e due correnti) alta fino a 166 m, da cui spuntano le punte delle megacolonne. Prima c'era un
    // tetto di vetro inclinato dello stesso colore del cielo. Misure della gabbia e delle punte: stime dalla foto.
    {
      const hLo = 3.6;
      poligono(rett(1.5, LU - 1.5, 1.5, LV - 1.5), zG, hLo, SERRA, LISCIO);
      poligono(rett(2.0, LU - 2.0, 2.0, LV - 2.0), zG + hLo, 0.2, TETTO, LISCIO);
      // il tetto della serra visto dall'alto (foto aerea del Comune): doghe bianche parallele ai lati corti
      for (let u = 3.4; u < LU - 3; u += 3.2) {
        const [x, y] = Pt(u, LV / 2);
        blocco(x, y, zG + hLo + 0.2, { lu: 1.5, h: 0.3, lv: LV - 5, ang: ANG, col: BIANCO });
      }
      for (const f of [A, B, C, D]) {
        lesene(f, zG, { n: Math.round(f.len / 3.6) + 1, larga: 0.9, alta: hSerra, sp: 0.35, col: BIANCO });
        for (const z of [zG + hSerra * 0.55, zG + hSerra - 0.35]) fascia(f, z, { h: 0.7, sp: 0.4, col: BIANCO });
      }
      for (const [f, ss] of [[D, [2.5, 17, 31.5]], [B, [2.5, 31.5]]]) {
        for (const s of ss) lesene(f, zG - 0.1, { da: s, a: s, n: 1, larga: 0.9, alta: hSerra + 6.0, sp: 0.9, col: BIANCO });
      }
    }

    // ---------- nucleo dei servizi sul lato corto nord-nord-est (pezzo della carta, 135,3 m, ricostruito): cemento chiaro con fessure scure
    if (haNucleo) {
      const zN = gronda(t, nucleo.e), u0 = LU, u1 = LU + 10.6, v0 = 7.1, v1 = 27.1;
      poligono(rett(u0, u1, v0, v1), zb - 1.5, zN - zb + 1.5, NUCLEO, LISCIO);
      const fN = [lato(Pt(u1, v0), Pt(u1, v1)), lato(Pt(u1, v1), Pt(u0, v1)), lato(Pt(u0, v0), Pt(u1, v0))];
      const nf = 30, pN = (zN - zb - 6) / nf;
      for (const f of fN) for (let k = 0; k < nf; k++) fascia(f, zb + 4 + k * pN, { h: 0.9, sp: 0.1, col: FESSURA });
      for (const f of fN) lesene(f, zb, { n: 3, larga: 0.9, alta: zN - zb, sp: 0.25, col: BIANCO });
      cornice(rett(u0, u1, v0, v1), zN - 0.5, 0.5, 0.3, BIANCO);
      falde(nucleo.e, TETTO, zN);
    }

    // ---------- 11/12: la rampa tonda nella corte ribassata a nord (foto aerea del Comune 2023 e 2018): prima era dipinta piatta.
    // Centro, raggi e angoli della corte: poligoni 'cortile' della carta. Che sia la rampa dei sotterranei è dedotto dalla forma.
    // Il terreno non si scava: la corte è un selciato scuro, la rampa un anello chiaro appena rialzato, il vuoto un disco scuro.
    const RX = 853.3, RY = 397.85;
    const tondo = (r) => Array.from({ length: 40 }, (_, k) => [RX + r * Math.cos((k / 40) * 2 * Math.PI), RY + r * Math.sin((k / 40) * 2 * Math.PI)]);
    const zr = Math.max(...tondo(13).map(([x, y]) => t.quota(x, y))) + 0.1;
    poligono([[858.7, 377.0], [872.4, 403.6], [847.0, 416.8], [833.1, 390.3]], zr - 1.5, 1.52, CORTE, LISCIO);
    poligono(tondo(12.8), zr - 1.5, 1.9, RAMPA, LISCIO, [tondo(6.4)]);
    poligono(tondo(6.4), zr - 1.5, 1.56, BUCO, LISCIO);
    poligono(tondo(6.6), zr + 0.4, 0.7, BIANCO, LISCIO, [tondo(6.1)]);          // parapetto attorno al vuoto
    poligono(tondo(13.0), zr + 0.4, 0.6, BIANCO, LISCIO, [tondo(12.7)]);       // bordo esterno
    for (const g of [30, 110, 200, 330]) {                                    // i giunti che si vedono dall'alto
      const a = (g * Math.PI) / 180;
      blocco(RX + 9.6 * Math.cos(a), RY + 9.6 * Math.sin(a), zr + 0.4, { lu: 6.2, h: 0.08, lv: 0.35, ang: a, col: CORTE });
    }
  },
};
