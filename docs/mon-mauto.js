// Museo Nazionale dell'Automobile (MAUTO), corso Unita' d'Italia 40, Torino. Edificio del 1960 di Amedeo Albertini (per Italia '61),
// rifatto nel 2011 da Cino Zucchi (nuovo ingresso, pensilina, volume vetrato). Quadrato q_394910_4987205 (angolo sud-ovest UTM 394910, 4987205);
// coordinate: metri dall'angolo sud-ovest di quel quadrato. Misure ed etichette: ricerca/misure/mauto.md.
//
// COME E' FATTO (letto sulla carta tecnica e sulle foto di Commons)
// - Il pezzo della carta "MUSEO NAZIONALE DELL' AUTOMOBILE" (33 vertici, gronda 22,4 m sopra la base) e' un blocco solo: l'ala curva
//   in pietra (verso sud-est, sul corso) e il volume tondo di ovest. La carta non li separa: li separo io con una linea L (dedotto).
// - ALA CURVA: facciata convessa a fasce di pietra grigio chiaro. Dal basso: piano terra tutto vetro (arretrato), quattro pilastri,
//   la grande trave-solaio (sottopancia marrone) con parapetto di vetro, due fasce di pietra con una fascia di finestre a nastro scura
//   ciascuna, sottile soletta del tetto che sporge. Sta su un terrapieno di prato (e' nel terreno della mappa, non lo disegno).
// - VOLUME DI OVEST (Zucchi): corpo vetrato e metallico, piu' basso dell'ala, con fasce orizzontali.
// - PENSILINA (pezzo 533 della carta, senza nome): tettoia sottile con pilastrini sul lato nord-ovest (dedotto: stesso posto dell'ingresso).
// - PINNA (pezzo 410, senza nome): lama sottile alta contro la testata nord-est dell'ala (dedotto: la carta la da' alta 15 m).
// Verificato: pianta e gronda 244,4 m della carta; terrapieno 226,5-227 m dal DTM dei dati; nome e anni (it.wikipedia).
// Stima: tutte le quote delle fasce, le finestre, i colori, la scala sul prato, l'altezza del volume di ovest (12 m), la linea L.
import { suolo, gronda } from './mon-comuni.js';

const PIETRA = '#cfccc2', PIETRA_B = '#bfbcb2', NASTRO = '#3a444f', VETRO = '#5a7587', VETRO_F = '#4d6a80', SOTTO = '#7a5a48',
  SOLETTA = '#d9d7d1', ZOCCOLO = '#8f8d86', CEMENTO = '#a7a59e', OVEST = '#8ea2b0', FASCIA_O = '#5f7080', TETTO_O = '#7b8187',
  TETTOIA = '#4b535b';

export default {
  nome: "Museo Nazionale dell'Automobile",
  quadrato: 'q_394910_4987205',
  costruisci(t) {
    const { pezzoVicino, nascosti, lato, lati, poligono, allarga, cornice, finestre, lesene, colonna, blocco, LISCIO } = t;

    // ---------- i pezzi della carta, per posizione, con controllo del nome / dell'altezza
    const P = pezzoVicino(605.6, 142.9);
    if (!P || P.d > 3 || !/AUTOMOBILE/i.test(P.e.n || '')) return false;
    const gP = gronda(t, P.e);
    if (gP - (P.e.b - t.zMin) < 18 || gP - (P.e.b - t.zMin) > 28) return false;
    const F = pezzoVicino(645.5, 170.6), C = pezzoVicino(562.2, 171.8);
    if (!F || F.d > 3 || F.e.n || !C || C.d > 3 || C.e.n) return false;
    nascosti.add(P.i); nascosti.add(F.i); nascosti.add(C.i);

    // ---------- quote
    const zB = suolo(t, P.e) - 1.2;               // sotto il terreno
    const z0 = suolo(t, P.e);                     // suolo basso (corso)
    const zF = 226.8 - t.zMin;                    // piano terra dell'ala: cresta del terrapieno (dal terreno dei dati)
    const zT = gP;                                // tetto dell'ala: gronda della carta (244,4 m)
    const hAla = zT - zF;                         // circa 17,6 m
    const k = hAla / 17.6;                        // se i dati cambiano, le fasce si adattano

    // ---------- linea L che separa l'ala dal volume di ovest (continua il muro della testata sud, parallelo)
    const Q0 = [602.7, 104.7], P0 = [634.6, 159.1];
    const dl = Math.hypot(P0[0] - Q0[0], P0[1] - Q0[1]), dx = (P0[0] - Q0[0]) / dl, dy = (P0[1] - Q0[1]) / dl;
    const cross = (p) => dx * (p[1] - P0[1]) - dy * (p[0] - P0[0]);
    // punto in cui L taglia il muro della punta sud ((590.1,86.9) -> (600.5,76.6))
    const A = [590.1, 86.9], B = [600.5, 76.6], cA = cross(A), cB = cross(B), tt = cA / (cA - cB);
    const W0 = [A[0] + (B[0] - A[0]) * tt, A[1] + (B[1] - A[1]) * tt];

    // ---------- ALA CURVA (antiorario): 11 punti della carta + la linea L
    const W = [W0, [600.5, 76.6], [604.2, 74.8], [620.5, 92.8], [632.4, 108.8], [645.6, 130.4], [654.4, 148.4], [660.2, 162.7],
      [662.8, 170.8], [659.1, 172.0], [645.0, 176.2], P0, Q0];
    const interno = (i) => i === 11;               // lato P0 -> Q0: sta dentro, non e' una facciata
    const inset = (d) => allarga(W, -d);
    const wing = (d, z, h, col, fin = LISCIO) => poligono(inset(d), z, h, col, fin);
    const facce = (d) => lati(inset(d)).map((l, i) => [l, i]).filter(([l, i]) => !interno(i) && l.len > 1.5);

    // zoccolo (dal terreno al piano terra), sotto il vetro
    wing(3.5, zB, zF - zB, ZOCCOLO);
    // piano terra: vetro arretrato 3,5 m, con grandi vetrate (che di notte si accendono)
    wing(3.5, zF - 0.01, 4.0 * k, VETRO);
    for (const [l] of facce(3.5)) {
      const n = Math.max(1, Math.round(l.len / 3.2));
      finestre(l, zF + 0.3, { n, larga: Math.min(2.6, l.len / n - 0.5), alta: 3.4 * k, col: VETRO_F, margine: 0 });
    }
    // trave-solaio (sottopancia marrone) con parapetto di vetro
    wing(1.2, zF + 4.0 * k, 0.7 * k, SOTTO);
    poligono(inset(1.3), zF + 4.7 * k, 1.0 * k, '#7f9aa6', LISCIO, [inset(1.5)]);
    // quattro pilastri sotto la trave, lungo la facciata convessa (stima: posizioni a un quinto)
    {
      const L = lati(inset(3.5)).filter((l, i) => !interno(i) && l.len > 8);
      const tot = L.reduce((s, l) => s + l.len, 0);
      for (let n = 1; n <= 4; n++) {
        let s = tot * n / 5;
        for (const l of L) { if (s <= l.len) { const [x, y] = l.p(s, 0.5); blocco(x, y, zF, { lu: 1.2, h: 4.0 * k, lv: 1.3, ang: l.ang, col: CEMENTO }); break; } s -= l.len; }
      }
    }
    // fascia di pietra bassa
    wing(0.5, zF + 5.6 * k, 4.2 * k, PIETRA, { conci: 1.0 });
    // finestra a nastro 1 (arretrata) e fascia alta
    wing(0.9, zF + 9.8 * k, 1.2 * k, NASTRO);
    wing(0.5, zF + 11.0 * k, 4.2 * k, PIETRA, { conci: 1.0 });
    // nastro sotto il tetto e soletta che sporge
    wing(0.9, zF + 15.2 * k, 1.2 * k, NASTRO);
    wing(0.0, zF + 16.4 * k, zT - (zF + 16.4 * k), SOLETTA);
    // montanti sottili delle due finestre a nastro
    for (const [l] of facce(0.9)) {
      const n = Math.max(2, Math.round(l.len / 3.6));
      for (const z of [zF + 9.8 * k, zF + 15.2 * k]) lesene(l, z, { n, larga: 0.35, alta: 1.2 * k, sp: 0.3, col: PIETRA_B });
    }

    // ---------- SCALA sul terrapieno (stima: a meta' dell'arco), con le due guance di cemento
    {
      const ls = lati(inset(0)), l = ls[4];                       // lato (632,109)-(646,130)
      const s0 = l.len / 2;
      for (let i = 0; i < 14; i++) {
        const d = -1 + 1.7 * (i + 0.5), zs = zF - 0.28 * i;
        const [x, y] = l.p(s0, d), zb = 8.0;
        blocco(x, y, zb, { lu: 4.4, h: Math.max(0.3, zs - zb), lv: 1.7, ang: l.ang, col: CEMENTO });
        for (const sg of [-1, 1]) {
          const [x2, y2] = l.p(s0 + sg * 2.45, d);
          blocco(x2, y2, zb, { lu: 0.5, h: Math.max(0.3, zs + 0.9 - zb), lv: 1.7, ang: l.ang, col: PIETRA_B });
        }
      }
    }

    // ---------- PINNA contro la testata nord-est (pezzo 410, tolta e rifatta intera)
    {
      const a = F.e.r[0], ring = [];
      for (let i = 0; i < a.length; i += 2) ring.push([a[i], a[i + 1]]);
      const zb = suolo(t, F.e) - 1.0;
      poligono(ring, zb, gronda(t, F.e) - zb, '#c3c1b8', LISCIO);
    }

    // ---------- VOLUME DI OVEST (Zucchi): vetro e metallo, stima 12 m
    {
      const sh = [0.863 * 4.2, -0.506 * 4.2];                      // la striscia lungo L entra di 4,2 m nell'ala (copre la fessura)
      const Qs = [Q0[0] + sh[0], Q0[1] + sh[1]], Ps = [P0[0] + sh[0], P0[1] + sh[1]];
      const LOW = [Q0, Qs, Ps, P0, [612.8, 172.4], [617.4, 179.8], [615.6, 180.9], [620.5, 199.1], [607.9, 203.1], [591.8, 176.8],
        [587.3, 180.8], [584.5, 176.3], [579.1, 178.7], [572.7, 177.2], [554.6, 162.3], [548.0, 147.1], [549.1, 135.8], [550.0, 134.0],
        [567.0, 111.2], [568.3, 110.2]];
      const H = 12.0, zTo = z0 + H;
      poligono(LOW, zB, zTo - zB, OVEST, LISCIO);
      for (const dz of [3.0, 6.0, 9.0]) cornice(LOW, z0 + dz, 0.4, 0.1, FASCIA_O);
      cornice(LOW, zTo - 0.55, 0.6, 0.3, TETTO_O);
      // 10/12/2026 (coordinatore): tetto piano grigio chiaro sopra il volume; prima si vedeva il tetto azzurro a righe, come tutto vetro
      poligono(LOW, zTo + 0.02, 0.15, '#c9cbc8', LISCIO);
      // finestre a nastro (tre file) sui lati esterni
      lati(LOW).forEach((l, i) => {
        if (i <= 2 || l.len < 2.5) return;
        const n = Math.max(1, Math.round(l.len / 2.6));
        for (const dz of [0.8, 3.8, 6.8]) finestre(l, z0 + dz, { n, larga: Math.min(2.0, l.len / n - 0.5), alta: 1.7, col: '#46617a', margine: 0 });
      });
    }

    // ---------- PENSILINA (pezzo 533, tolta e rifatta): soletta sottile e pilastrini
    {
      const a = C.e.r[0], ring = [];
      for (let i = 0; i < a.length; i += 2) ring.push([a[i], a[i + 1]]);
      const zs = suolo(t, C.e), zc = gronda(t, C.e);
      poligono(ring, zc - 0.7, 0.7, TETTOIA, LISCIO);
      for (const l of lati(ring)) {
        if (l.len < 3) continue;
        const n = Math.max(1, Math.floor(l.len / 5));
        for (let q = 0; q < n; q++) { const [x, y] = l.p((q + 0.5) * l.len / n, -0.5); colonna(x, y, zs, { r: 0.22, h: zc - 0.7 - zs, col: CEMENTO, lati: 6 }); }
      }
    }
  },
};
