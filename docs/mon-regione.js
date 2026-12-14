// Grattacielo della Regione Piemonte (Torre Piemonte), Massimiliano Fuksas, cantiere 2011, inaugurato 14/10/2022 (06/12/2026, notte).
// Quadrato q_393910_4986205 (controllato: il pezzo "palazzo a torre, grattacielo" alto 192,6 m sta qui, a x 745-791, y 333-386).
// Coordinate: metri dall'angolo sud-ovest di quel quadrato. Misure ed etichette: ricerca/misure/regione.md.
//
// COME È FATTO (pianta letta sulla carta tecnica: verificato come dato, dedotto come lettura)
// La carta ha due pezzi appoggiati uno all'altro che insieme fanno un QUADRATO di 45,0 x 45,0 m, ruotato di circa -16,3 gradi:
//   pezzo grande  34,5 x 45,0 m, alto 192,6 m dalla base alla gronda
//   pezzo stretto 10,5 x 45,0 m, a est, alto 162,6 m (un gradino di 30 m)
// Sistema ruotato: u = lungo il lato sud (verso est-sud-est), v = a sinistra di u (verso nord-nord-est). Origine = angolo sud-ovest della torre.
// ALTEZZE: la carta dà 192,6 m (verificato); it.wikipedia dice 205 m al tetto e 209 m alla punta delle "vele" (verificato 06/12/2026).
// Le due cose si mettono d'accordo così (dedotto): il corpo di vetro arriva a 192,6 m come nella carta, sopra c'è l'ultimo
// volume con il "bosco pensile" fino a 205 m e la corona di lame verticali (le vele) fino a 209 m.
// Facciata: vetro chiaro azzurrato a campate verticali e fascia a ogni piano (foto Commons "Grattacielo della Regione Piemonte.jpg" e
// "Torino, grattacielo della Regione Piemonte (03).jpg", guardate il 06/12/2026). Atrio alto in basso, pensilina e gabbia in cima: STIME.
import { suolo, gronda } from './mon-comuni.js';

const VETRO = '#9fbdd0', BANDA = '#7d98ae', MONTANTE = '#8fabc0', ATRIO = '#4f6b82', BOSCO = '#6f9c5c',
  BIANCO = '#e6edf1', GABBIA = '#c5d3dc', ATTICO = '#a8c4d6', TETTO = '#8d97a0';

export default {
  nome: 'Grattacielo della Regione Piemonte',
  quadrato: 'q_393910_4986205',
  costruisci(t) {
    const { pezzoVicino, nascosti, lato, lesene, fascia, poligono, cornice, LISCIO } = t;

    // ---------- i due pezzi della carta (centri letti il 06/12/2026), con controllo
    const grande = pezzoVicino(768.2, 359.2), stretto = pezzoVicino(789.8, 352.8);
    if (!grande || grande.d > 3 || !/torre|grattacielo/.test(grande.e.d || '')) return false;
    if (!stretto || stretto.d > 3 || !/torre|grattacielo/.test(stretto.e.d || '')) return false;
    const hG = grande.e.g - grande.e.b, hS = stretto.e.g - stretto.e.b;
    if (hG < 150 || hG > 230 || hS < 120 || hS > hG) return false;
    nascosti.add(grande.i); nascosti.add(stretto.i);

    // ---------- sistema ruotato
    const O = [745.3, 342.4], U = [0.9594, -0.2812], V = [0.2812, 0.9594];
    const Pt = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
    const rett = (u0, u1, v0, v1) => [Pt(u0, v0), Pt(u1, v0), Pt(u1, v1), Pt(u0, v1)];
    const LU = 45.0, LV = 45.0, UG = 34.5;             // quadrato; il pezzo grande va da u 0 a 34,5
    const zb = suolo(t, grande.e);                       // base
    const zG = gronda(t, grande.e);                      // gronda del corpo grande (192,6 m sopra il suolo della carta)
    const zS = gronda(t, stretto.e);                     // gronda del gradino (162,6 m)
    const hAtt = 205 - 192.6;                            // ultimo volume: 12,4 m fino al tetto di 205 m (it.wikipedia)
    const zTetto = zG + hAtt, zVele = zTetto + 4.0;      // vele a 209 m

    // facce del quadrato, tutte lunghe 45 (S: s = u; E: s = v; N: s = 45 - u; W: s = 45 - v)
    const F = {
      S: lato(Pt(0, 0), Pt(LU, 0)), E: lato(Pt(LU, 0), Pt(LU, LV)),
      N: lato(Pt(LU, LV), Pt(0, LV)), W: lato(Pt(0, LV), Pt(0, 0)),
    };
    const Eg = lato(Pt(UG, 0), Pt(UG, LV));              // faccia est del corpo grande, visibile sopra il gradino

    // ---------- corpo di vetro: pezzo grande e gradino
    poligono(rett(0, UG, 0, LV), zb - 1.5, zG - zb + 1.5, VETRO, LISCIO);
    poligono(rett(UG, LU, 0, LV), zb - 1.5, zS - zb + 1.5, VETRO, LISCIO);

    // ---------- campate verticali (montanti ogni 3 m) e una fascia a ogni piano (41 piani civili: it.wikipedia)
    const nPiani = 41, passo = (zG - zb) / nPiani;
    const hBase = 9.0;                                   // atrio alto (stima)
    for (const f of Object.values(F)) {
      lesene(f, zb, { n: 16, larga: 0.5, alta: zS - zb, sp: 0.18, col: MONTANTE });
    }
    // sopra il gradino: i montanti del solo corpo grande (S: s 0..33; N: s 12..45; faccia Eg: tutta)
    lesene(F.S, zS, { da: 0, a: 33, n: 12, larga: 0.5, alta: zG - zS, sp: 0.18, col: MONTANTE });
    lesene(F.N, zS, { da: 12, a: 45, n: 12, larga: 0.5, alta: zG - zS, sp: 0.18, col: MONTANTE });
    lesene(F.W, zS, { n: 16, larga: 0.5, alta: zG - zS, sp: 0.18, col: MONTANTE });
    lesene(Eg, zS, { n: 16, larga: 0.5, alta: zG - zS, sp: 0.18, col: MONTANTE });
    for (let k = 1; k <= nPiani; k++) {
      const z = zb + k * passo - 0.2;
      if (z < hBase + zb) continue;
      const sotto = z < zS;
      fascia(F.W, z, { h: 0.4, sp: 0.25, col: BANDA });
      if (sotto) { fascia(F.E, z, { h: 0.4, sp: 0.25, col: BANDA }); fascia(F.S, z, { h: 0.4, sp: 0.25, col: BANDA }); fascia(F.N, z, { h: 0.4, sp: 0.25, col: BANDA }); }
      else { fascia(Eg, z, { h: 0.4, sp: 0.25, col: BANDA }); fascia(F.S, z, { da: 0, a: UG, h: 0.4, sp: 0.25, col: BANDA }); fascia(F.N, z, { da: LU - UG, a: LU, h: 0.4, sp: 0.25, col: BANDA }); }
    }

    // ---------- atrio in basso (vetro scuro, stima) e pensilina
    for (const f of Object.values(F)) fascia(f, zb - 0.5, { h: hBase + 0.5, sp: 0.3, col: ATRIO });
    cornice(rett(0, LU, 0, LV), zb + hBase, 0.7, 3.5, BIANCO);

    // 10/12: tolte le quattro fasce verdi e la striscia scura centrale. Erano stime; nelle due foto vere del giudice (Commons,
    // torre quasi finita) la facciata e' tutta di vetro uguale.

    // ---------- gradino: parapetto sul tetto del pezzo stretto
    cornice(rett(UG, LU, 0, LV), zS - 0.2, 1.4, 0.2, BANDA);
    poligono(t.allarga(rett(UG + 0.6, LU - 0.6, 0.6, LV - 0.6), 0), zS, 0.15, TETTO, LISCIO);

    // ---------- corona (10/12, foto vere guardate): dentro, l'ultimo volume rientrato col bosco pensile; fuori, a filo delle
    // facciate, una gabbia aperta fino a 209 m (aste verticali e tre correnti). Passo e spessori: stime.
    const att = rett(4.5, UG - 4.5, 4.5, LV - 4.5);
    poligono(att, zG, hAtt, ATTICO, LISCIO);
    cornice(att, zG + hAtt - 0.8, 0.8, 0.25, BIANCO);
    // tetto visto dall'alto (foto aerea del Comune): niente prato uniforme, una striscia chiara al centro e poche piante ai lati
    poligono(rett(5.0, UG - 5.0, 5.0, LV - 5.0), zTetto, 0.2, TETTO, LISCIO);
    poligono(rett(13.0, UG - 13.0, 7.0, LV - 7.0), zTetto, 1.6, BIANCO, LISCIO);
    for (const u of [8.5, UG - 8.5]) for (let v = 9; v <= LV - 9; v += 6.5) poligono(rett(u - 1.3, u + 1.3, v - 1.3, v + 1.3), zTetto, 1.3, BOSCO, LISCIO);
    cornice(rett(0, UG, 0, LV), zG - 0.4, 0.8, 0.3, BANDA);
    const cima = rett(0, UG, 0, LV);
    for (let i = 0; i < 4; i++) {
      const l = lato(cima[i], cima[(i + 1) % 4]);
      lesene(l, zG, { n: Math.round(l.len / 3.0) + 1, larga: 0.45, alta: zVele - zG, sp: 0.25, col: GABBIA });
      for (const z of [zG + 5.5, zG + 11.0, zVele - 0.45]) fascia(l, z, { h: 0.45, sp: 0.3, col: GABBIA });
    }
  },
};
