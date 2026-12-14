// Palazzo del Lavoro (Pier Luigi Nervi, Italia '61, via Ventimiglia, Torino), 05/12/2026 notte.
// Quadrato q_394910_4985205 (controllato: il pezzo della carta sta tutto qui, x 25-206, y 640-821, quindi è il quadrato del suo centro).
// Coordinate: metri dall'angolo sud-ovest di quel quadrato. Misure ed etichette: ricerca/misure/lavoro.md.
//
// COME È FATTO
// La carta dà UN pezzo ("PALAZZO DEL LAVORO | UNIVERSITA' FACOLTA' DI ECONOMIA | POLIZIA MUNICIPALE"): un quadrato ruotato di circa -13,7 gradi,
// lati 149,8 x 149,4 m (verificato, carta), gronda 26,15 m sopra il suolo (verificato, carta). it.wikipedia (letta 05/12/2026): 156 m di lato
// (22.500 m2) e moduli da 40 m: la carta dice 150 m, il modello usa la carta; 16 moduli a copertura quadrata, ognuno sostenuto da un pilastro
// centrale di 25 m a sezione che si restringe verso il basso e finisce in travi radiali di cemento; i lucernari sono le fessure tra un
// modulo e l'altro; facciate con frangisole metallici (lamelle) verticali; costruito 1959, inaugurato 1961; oggi in stato di abbandono.
// Il testo non nomina il vetro: il vetro delle facciate viene dal compito (non verificato da me).
// Dedotto: la quota della carta è il punto più alto del tetto; il bordo dei moduli sta 1,2 m più in basso (stima del rialzo al centro).
// Stime: passo dei moduli (150/4 = 37,5 m: dedotto dalla carta), larghezza delle fessure vetrate (1,8 m), rialzo dei moduli, forma e numero
// delle mensole, passo e profondità delle lamelle, quota dei traversi, colori (grigi smorti per l'abbandono), pannelli rotti.
// Nessuna foto guardata (tempo contato).
import { suolo, gronda } from './mon-comuni.js';

const CEMENTO = '#a9aaa4', CEMENTO_B = '#9d9f98', CEMENTO_C = '#b3b3aa', TRAVE = '#8e908a', VETRO_F = '#5f7078', ROTTO = '#8d9996',
  FESSURA = '#6f8289', LAMELLA = '#b2b4ae', RUGGINE = '#9a7f70', ZOCCOLO = '#8a8b85', PAVIM = '#8a8c86', PILASTRO = '#b8b8ae', MENSOLA = '#7f827d';

export default {
  nome: 'Palazzo del Lavoro',
  quadrato: 'q_394910_4985205',
  costruisci(t) {
    const { pezzoVicino, nascosti, lati, poligono, allarga, fascia, metti, tornio, lesene, THREE, LISCIO } = t;

    // ---------- pezzo della carta, con controllo
    const p = pezzoVicino(116, 730);
    if (!p || p.d > 20 || !/PALAZZO DEL\s+LAVORO/i.test(p.e.n || '') || !p.e.r || p.e.r[0].length !== 8) return false;
    const e = p.e, r = e.r[0];
    const A = [r[0], r[1]], B = [r[2], r[3]], C = [r[4], r[5]], D = [r[6], r[7]];
    const zb = suolo(t, e), zG = gronda(t, e), H = zG - zb;
    if (H < 15 || H > 35) return false;
    nascosti.add(p.i);

    // ---------- pianta in due direzioni (u: da A a B, v: da A a D)
    const Lu = Math.hypot(B[0] - A[0], B[1] - A[1]), Lv = Math.hypot(D[0] - A[0], D[1] - A[1]);
    const Pt = (u, v) => [A[0] + ((B[0] - A[0]) * u) / Lu + ((D[0] - A[0]) * v) / Lv, A[1] + ((B[1] - A[1]) * u) / Lu + ((D[1] - A[1]) * v) / Lv];
    const ANG = Math.atan2(B[1] - A[1], B[0] - A[0]);
    const FP = [A, B, C, D];

    // ---------- quote
    const zE = zG - 1.2;                 // bordo dei moduli (stima: rialzo al centro 1,2 m)
    const zBeam = zE - 1.1;              // sotto la trave di bordo
    const NM = 4, pu = Lu / NM, pv = Lv / NM, FES = 1.8;
    const su = pu - FES, sv = pv - FES;  // lato di un modulo (stima: fessura 1,8 m)

    // ---------- piastra a terra e zoccolo
    poligono(allarga(FP, 0.6), zb - 1.5, 1.8, PAVIM, LISCIO);
    // ---------- pareti: fascia bassa piena (vetro scuro e zoccolo), il resto è aperto tra le lamelle (si vede dentro)
    const ZB = 1.2;                                                          // zoccolo pieno
    poligono(FP, zb - 0.3, ZB + 0.3, ZOCCOLO, LISCIO);
    const Wlow = 3.0;
    poligono(FP, zb + ZB, Wlow - ZB, VETRO_F, LISCIO);                      // vetro scuro basso
    // pannelli rotti: macchie chiare sul vetro basso (stima, posizione a caso ma fissa)
    const LA = lati(FP);
    let seme = 7;
    const cas = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; };
    for (const l of LA) {
      for (let k = 0; k < 9; k++) {
        const s = 3 + cas() * (l.len - 9);
        fascia(l, zb + ZB + 0.2, { h: 1.2, sp: 0.12, col: ROTTO, da: s, a: s + 2.2 });
      }
    }
    // vetro alto: fascia sotto la trave di bordo
    poligono(FP, zBeam - 3.2, 3.2, VETRO_F, LISCIO);
    for (const l of LA) {
      for (let k = 0; k < 6; k++) {
        const s = 3 + cas() * (l.len - 9);
        fascia(l, zBeam - 3.0, { h: 1.6, sp: 0.12, col: ROTTO, da: s, a: s + 2.6 });
      }
      // traversi orizzontali (stima della quota)
      fascia(l, zb + Wlow, { h: 0.35, sp: 0.3, col: TRAVE });
      fascia(l, zBeam - 3.4, { h: 0.35, sp: 0.3, col: TRAVE });
      // lamelle verticali (frangisole): una ogni 3 m circa, sull'intera altezza (stima del passo)
      const n = Math.max(3, Math.round(l.len / 3.0));
      lesene(l, zb - 0.2, { da: 0.8, a: l.len - 0.8, n, larga: 0.32, alta: zE - zb + 0.2, sp: 0.75, col: LAMELLA });
      // ogni 5ª lamella è arrugginita: segno dell'abbandono (stima)
      for (let k = 2; k < n; k += 5) {
        const s = 0.8 + (k * (l.len - 1.6)) / (n - 1);
        fascia(l, zb + ZB, { h: Wlow, sp: 0.8, col: RUGGINE, da: s - 0.16, a: s + 0.16 });
      }
    }

    // ---------- trave di bordo (cornicione di cemento), fessure vetrate e moduli
    const anelloB = allarga(FP, 0.35);
    poligono(anelloB, zBeam, zE - zBeam + 0.0, TRAVE, LISCIO, [allarga(FP, -0.2)]);
    poligono(FP, zE - 0.9, 0.7, FESSURA, LISCIO);                           // fessura vetrata: lucernario tra i moduli
    const tonCell = [CEMENTO, CEMENTO_B, CEMENTO_C, CEMENTO_B];
    for (let i = 0; i < NM; i++) for (let j = 0; j < NM; j++) {
      const cu = (i + 0.5) * pu, cv = (j + 0.5) * pv;
      const q = [Pt(cu - su / 2, cv - sv / 2), Pt(cu + su / 2, cv - sv / 2), Pt(cu + su / 2, cv + sv / 2), Pt(cu - su / 2, cv + sv / 2)];
      const col = tonCell[(i * 3 + j * 5) % 4];
      poligono(q, zE - 0.6, 0.6, col, LISCIO);
      // tetto del modulo: piramide bassa (rialzo 1,2 m al centro); base quadrata allineata alla pianta
      const [mx, my] = Pt(cu, cv);
      const R = Math.hypot(su, sv) / 2;
      const cono = new THREE.CylinderGeometry(0.001, R, 1.2, 4, 1).rotateY(Math.PI / 4).translate(0, 0.6, 0);
      metti(cono, col, mx, my, zE, ANG, LISCIO);

      // pilastro centrale: sezione che si restringe verso il basso e si allarga sotto le travi radiali (stime di raggi)
      const Hc = zE - 0.6 - zb;
      metti(tornio([[1.0, 0], [0.8, Hc * 0.25], [0.7, Hc - 5], [1.5, Hc - 2.6], [2.4, Hc - 0.7], [2.4, Hc]], 8), PILASTRO, mx, my, zb, 0, LISCIO);
      // mensole a raggiera: 8 lame di cemento (4 assi, 4 diagonali) dalla testa del pilastro al bordo del modulo
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 + ANG;
        const rEnd = (su / 2 - 0.3) / Math.max(Math.abs(Math.cos(k * Math.PI / 4)), Math.abs(Math.sin(k * Math.PI / 4)));
        const zT = zE - 0.6;
        const sh = new THREE.Shape([new THREE.Vector2(2.0, zT - 0.05), new THREE.Vector2(rEnd, zT - 0.05), new THREE.Vector2(rEnd, zT - 0.7),
          new THREE.Vector2(2.0, zT - 2.2)]);
        const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: false }).translate(0, -zT, -0.225);
        metti(geo, MENSOLA, mx, my, zE - 0.6 + 0 , a, LISCIO);
      }
    }
  },
};
