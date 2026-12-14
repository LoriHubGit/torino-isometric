// Mercato di Porta Palazzo (25/11/2026): fatto a mano fuori dal centro, nel quadrato Porta Palazzo-Borgo Dora (angolo sud-ovest UTM 395910, 4992205).
// Coordinate: metri dall'angolo sud-ovest di quel quadrato. Finché costruisci() torna false la mappa tiene la carta.
// Misure ed etichette: ricerca/misure/portapalazzo.md.
//
// COSA C'È QUI (da ovest a est, Piazza della Repubblica)
// 1) CENTRO PALATINO (PalaFuksas, Fuksas 2011): scatola di vetro e acciaio, pianta di 8 punti dalla carta (86 x 73 m, gronda 14,7 m).
//    Fascia bassa di vetro verde, tetto spiovente, volume alto di vetro scuro, grande tettoia sporgente. Le altezze interne sono stime dalla foto.
// 2) ANTICA TETTOIA DELL'OROLOGIO (1916, struttura di ferro e vetro): pianta a "V" larga 25 m dalla carta (pezzi 746 e 235). Fascia di negozi
//    con tende rosse, finestre ad arco, navata alta con lucernario, frontone con l'orologio sul lato corto a sud (stima: la foto di Commons
//    mostra un fronte largo circa 24 m, quanto il lato corto di 26 m della carta).
// 4) PADIGLIONI II E V (1836, ing. Barone), il mercato del pesce e della carne a sud della piazza: corpo a "V", ali basse con arcate.
// 3) Le quattro tettoie dei banchi che toccano questi pezzi (la mappa non le disegna più vicino a un monumento): rifatte qui con le
//    loro piante della carta (verificato: dati del quadrato, chiave tettoie).
import { suolo, gronda } from './mon-comuni.js';

// colori (stima dalle foto di Commons)
const VETRO_V = '#58897c', MONTANTE = '#cfd9d3', VETRO_S = '#3b4c5c', VETRO_C = '#7898b0', TETTO_G = '#7c8690', SOLETTA = '#8b949c', INSEGNA = '#e7e8e3', LOGO = '#c43a32';
const FERRO = '#5f6a74', FERRO_C = '#7b8691', VETRATA = '#36444f', TETTO_Z = '#8d9296', SERRANDA = '#7a7c7f', TENDA = '#bf3d2f', RUGGINE = '#a7624c', CREMA = '#e8dfc6', GIALLO = '#d6cf98';

// tettoie dei banchi toccate dai due monumenti (dati del quadrato q_395910_4992205, 25/11/2026): anello, pilastri, quota suolo e quota tetto (m s.l.m.), colore
const TETTOIE = [
  { r: [591.1, 126.9, 574.6, 174.2, 567.4, 177.7, 567.2, 177.2, 562.2, 167.2, 564.9, 165.6, 578.0, 127.7, 576.8, 124.9, 587.5, 119.6],
    p: [[574.6, 169.8], [577.4, 161.9], [580.1, 154.0], [582.9, 146.1], [585.6, 138.2], [577.8, 126.6], [588.4, 130.3]], b: 231.3, g: 238.53, c: '#e5f0e6' },
  { r: [534.1, 193.8, 526.1, 197.6, 504.5, 152.8, 512.5, 149.0],
    p: [[509.1, 152.2], [513.2, 160.7], [517.3, 169.1], [521.3, 177.5], [525.4, 186.0], [529.5, 194.4]], b: 231.26, g: 238.53, c: '#e5f0e0' },
  { r: [568.2, 129.0, 570.5, 133.8, 562.7, 156.0, 557.9, 158.5, 552.3, 146.7, 556.4, 134.7, 558.3, 133.8, 558.9, 135.1, 566.8, 131.3, 566.1, 130.0],
    p: [[554.1, 146.0], [564.3, 149.0], [556.9, 137.0], [567.0, 140.1]], b: 232.26, g: 239.19, c: '#9fb0a8' },
  { r: [466.2, 143.6, 469.3, 150.8, 463.7, 156.1, 453.1, 152.5, 452.6, 151.0],
    p: [[466.1, 145.2]], b: 233.27, g: 237.4, c: '#aec0b8' },
];

export default {
  nome: 'Mercato di Porta Palazzo',
  quadrato: 'q_395910_4992205',
  costruisci(t) {
    const { pezzoVicino, nascosti, giro, lato, lati, poligono, allarga, cornice, fascia, sagoma, archetto, rettangolo, disco, finestre,
      lesene, blocco, trave, metti, capanna, triangoli, LISCIO } = t;

    // ---------- i pezzi della carta (per posizione, con controllo)
    const pal = pezzoVicino(456, 180);
    if (!pal || pal.d > 6 || pal.e.n !== 'CENTRO PALATINO') return false;
    const tet = pezzoVicino(551, 136), sliv = pezzoVicino(555, 165);
    if (!tet || tet.d > 8 || tet.e.d !== 'commerciale' || tet.e.g - tet.e.b < 6 || tet.e.g - tet.e.b > 14) return false;
    nascosti.add(pal.i);
    nascosti.add(tet.i);
    if (sliv && sliv.d < 5 && sliv.e.d === 'commerciale' && sliv.e.g - sliv.e.b < 8) nascosti.add(sliv.i);

    // ---------- attrezzi miei
    // anello (lista [x, y]) da lista piatta
    const anelloDa = (r) => { const o = []; for (let k = 0; k < r.length; k += 2) o.push([r[k], r[k + 1]]); return o; };
    // toglie i punti che formano lati più corti di "min" (contorni della carta con tacche)
    const semplifica = (p, min = 2.2) => {
      let q = p.slice(), cambiato = true;
      while (cambiato && q.length > 4) {
        cambiato = false;
        for (let i = 0; i < q.length; i++) {
          const a = q[i], b = q[(i + 1) % q.length];
          if (Math.hypot(b[0] - a[0], b[1] - a[1]) < min) { q.splice((i + 1) % q.length, 1); cambiato = true; break; }
        }
      }
      return q;
    };
    // falda inclinata tra due anelli con lo stesso numero di punti (antiorari): da quota z0 (esterno) a z1 (interno). Il colore è liscio.
    // Il verso dei punti guarda in su e in fuori (la mappa gira come una scena normale: est, su, sud).
    function falda(es, z0, is, z1, col) {
      const v = [];
      const n = es.length;
      const S = (p, z) => [p[0], z, -p[1]];   // origine della scena in (0, 0): metti() sposta di scenaX(0), scenaZ(0)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const a0 = S(es[i], z0), a1 = S(es[j], z0), b0 = S(is[i], z1), b1 = S(is[j], z1);
        v.push(...a0, ...b1, ...a1, ...a0, ...b0, ...b1);
      }
      metti(triangoli(v), col, 0, 0, 0, 0, LISCIO);
    }
    // montanti (lesene sottili) su tutti i lati di un anello
    function montanti(poly, z, h, passo, col, larga = 0.2, sp = 0.14) {
      for (const l of lati(poly)) lesene(l, z, { n: Math.max(2, Math.round(l.len / passo) + 1), larga, alta: h, sp, col });
    }
    // fila di vetri rettangolari su tutti i lati
    function vetri(poly, z, alta, passo, larga, col) {
      for (const l of lati(poly)) finestre(l, z, { n: Math.max(1, Math.round(l.len / passo)), larga, alta, col, margine: 0 });
    }

    // =====================================================================================================
    // 1) CENTRO PALATINO
    // =====================================================================================================
    {
      const e = pal.e;
      const P0 = giro(semplifica(anelloDa(e.r[0]), 1.0));
      const z0 = suolo(t, e), zG = gronda(t, e);                         // gronda: carta (14,7 m sopra il suolo)
      const zA = z0 + 7.2, zB = z0 + 9.6, zC = zG - 0.75;
      const P1 = allarga(P0, -6.5);
      poligono(P0, z0 - 0.3, zA - z0 + 0.3, VETRO_V, LISCIO);                // fascia bassa di vetro verde
      montanti(P0, z0, zA - z0, 3.0, MONTANTE, 0.22, 0.16);
      for (const l of lati(P0)) fascia(l, z0, { h: 0.5, sp: 0.2, col: '#586067' });   // zoccolo
      fasciaTutte(P0, zA - 0.35, 0.35, 0.3, '#6b747c');
      falda(allarga(P0, 0.5), zA, P1, zB, TETTO_G);                            // tetto spiovente verso l'interno
      poligono(P1, zB - 0.2, zC - zB + 0.2, VETRO_S, LISCIO);                  // volume alto di vetro scuro
      montanti(P1, zB, zC - zB, 3.0, '#aab6bf', 0.25, 0.16);
      for (const l of lati(P1)) finestre(l, zB + 0.35, { n: Math.max(1, Math.round(l.len / 3.0)), larga: 2.5, alta: zC - zB - 0.7, col: '#4a6a85', margine: 0 });
      // grande tettoia sporgente: soletta sottile e scura
      poligono(allarga(P1, 1.6), zC, 0.75, SOLETTA, LISCIO);
      // fascia dell'insegna sui due lati più lunghi del volume alto
      const lunghi = lati(P1).slice().sort((a, b) => b.len - a.len).slice(0, 2);
      for (const l of lunghi) {
        fascia(l, zB + 0.9, { h: 0.85, sp: 0.35, col: INSEGNA, da: l.len * 0.18, a: l.len * 0.82 });
        const [x, y] = l.p(l.len * 0.2, 0.55);
        void x; void y;
        disco(l, l.len * 0.2, zB + 1.32, { r: 0.55, col: LOGO, d: 0.55 });
      }
      // vetrata centrale chiara e alta sul lato più lungo della fascia bassa
      const lp = lati(P0).slice().sort((a, b) => b.len - a.len)[0];
      const s0 = lp.len / 2, w = Math.min(24, lp.len * 0.5);
      sagoma(lp, s0, z0 + 0.4, rettangolo(w, zA - z0 + 0.1), { col: VETRO_C, d: 0.22 });
      for (let k = 0; k <= 6; k++) {
        const [x, y] = lp.p(s0 - w / 2 + (k * w) / 6, 0.3);
        blocco(x, y, z0, { lu: 0.3, h: zA - z0 + 0.3, lv: 0.3, ang: lp.ang, col: '#f0f1ee' });
      }
    }

    // =====================================================================================================
    // 2) ANTICA TETTOIA DELL'OROLOGIO
    // =====================================================================================================
    {
      const e = tet.e;
      const P0 = giro(semplifica(anelloDa(e.r[0]), 2.5));
      const z0 = suolo(t, e), zD = gronda(t, e) + 0.1;
      const zA = z0 + 5.0, zB = z0 + 7.0, zC = z0 + 8.5;
      const P1 = allarga(P0, -6), P2 = allarga(P0, -11.4);
      poligono(P0, z0 - 0.3, zA - z0 + 0.3, FERRO, LISCIO);                    // parete esterna di ferro e vetro
      // fila di negozi: serrande e tende rosse (1 m di sporgenza)
      for (const l of lati(P0)) {
        fascia(l, z0, { h: 3.0, sp: 0.18, col: SERRANDA });
        const n = Math.max(1, Math.round(l.len / 3.6));
        for (let k = 1; k < n; k++) { const [x, y] = l.p((k * l.len) / n, 0.15); blocco(x, y, z0, { lu: 0.22, h: 3.1, lv: 0.25, ang: l.ang, col: FERRO_C }); }
        fascia(l, z0 + 2.7, { h: 0.18, sp: 1.1, col: TENDA });
        fascia(l, z0 + 2.85, { h: 0.55, sp: 0.75, col: TENDA });
      }
      // finestre ad arco della parete (vetri scuri, ritmo di 2,3 m)
      for (const l of lati(P0)) {
        const n = Math.max(1, Math.round(l.len / 2.3));
        for (let k = 0; k < n; k++) sagoma(l, ((k + 0.5) * l.len) / n, z0 + 3.5, archetto(1.45, 1.45), { col: VETRATA, d: 0.17 });
      }
      montanti(P0, z0 + 3.2, zA - z0 - 3.2, 3.2, FERRO_C, 0.2, 0.16);
      fasciaTutte(P0, zA - 0.3, 0.3, 0.45, FERRO_C);
      // tetto delle navate laterali: sale verso l'interno
      falda(allarga(P0, 0.55), zA, P1, zB, TETTO_Z);
      // lucernario: parete di vetro tra i due tetti
      poligono(P1, zB - 0.2, zC - zB + 0.2, VETRATA, LISCIO);
      montanti(P1, zB, zC - zB, 3.4, FERRO, 0.22, 0.16);
      fasciaTutte(P1, zC - 0.25, 0.25, 0.35, FERRO);
      // tetto della navata: sale fino al colmo piatto
      falda(allarga(P1, 0.35), zC, P2, zD, TETTO_Z);
      poligono(P2, zD - 0.05, 0.12, TETTO_Z, LISCIO);

      // ---- frontone con l'orologio, sullo smusso del gomito (lato ovest-sud-ovest, verso la piazza)
      const corti = lati(P0).filter((l) => l.len > 20 && l.len < 34).sort((a, b) => (a.a[0] + a.b[0]) - (b.a[0] + b.b[0]));
      const lf = corti[0];
      if (lf) {
        const Wf = 10.6, s0 = lf.len / 2, dF = 0.85, zT = zA - 1.2, zApice = z0 + 11.2, hTet = 2.9, zS = zApice - hTet;
        // corpo alto del frontone (di ferro), che sporge dal tetto delle navate laterali
        const A = lf.p(s0 - Wf / 2, dF), B = lf.p(s0 + Wf / 2, dF), C = lf.p(s0 + Wf / 2, -8), D = lf.p(s0 - Wf / 2, -8);
        poligono([A, B, C, D], zT, zS - zT, FERRO, LISCIO);
        const [cx, cy] = lf.p(s0, (dF - 8) / 2);
        capanna(cx, cy, zS, { lu: 8 + dF + 0.4, lv: Wf + 0.7, h: hTet, col: TETTO_Z, colTimpano: FERRO, ang: lf.ang + Math.PI / 2 });
        // vetrata ad arco del frontone: cinque arcate alte e il timpano
        const zv = zT + 0.3, hv = zS - zv - 0.35;
        sagoma(lf, s0, zv, rettangolo(Wf - 0.9, hv), { col: VETRATA, d: dF + 0.04 });
        for (let k = 0; k < 5; k++) {
          const s = s0 + (k - 2) * 2.05;
          sagoma(lf, s, zv + 0.2, archetto(1.55, hv - 0.5), { col: '#2c3841', d: dF + 0.1 });
          const [bx, by] = lf.p(s + 1.02, dF + 0.05);
          blocco(bx, by, zv, { lu: 0.16, h: hv, lv: 0.18, ang: lf.ang, col: FERRO_C });
        }
        sagoma(lf, s0, zS - 0.02, [[-(Wf / 2 - 0.3), 0], [Wf / 2 - 0.3, 0], [0, hTet - 0.35]], { col: VETRATA, d: dF + 0.1 });
        // borchie rosse lungo i due bordi del frontone
        for (const lad of [-1, 1]) for (let k = 0; k < 7; k++) {
          const [bx, by] = lf.p(s0 + lad * (Wf / 2 - 0.12), dF + 0.12);
          blocco(bx, by, zv + 0.3 + k * ((hv - 0.8) / 6), { lu: 0.3, h: 0.3, lv: 0.25, ang: lf.ang, col: RUGGINE });
        }
        // insegna scura sotto il frontone, e l'orologio al centro
        fascia(lf, z0 + 3.05, { h: 0.7, sp: 0.55, col: '#6a5640', da: s0 - 6.2, a: s0 + 6.2 });
        const zO = zv + hv * 0.52;
        disco(lf, s0, zO, { r: 1.45, col: RUGGINE, sp: 0.1, d: dF + 0.2 });
        disco(lf, s0, zO, { r: 1.05, col: CREMA, sp: 0.1, d: dF + 0.34 });
        disco(lf, s0, zO, { r: 0.12, col: '#3a3030', d: dF + 0.5 });
        const [mx, my] = lf.p(s0, dF + 0.5);
        blocco(mx, my, zO, { lu: 0.1, h: 0.78, lv: 0.06, ang: lf.ang, col: '#3a3030' });
      }
      // il filo sottile ex pezzo 235 (1,7 m x 33 m, 5 m), lungo il lato est del braccio sud
      if (sliv && sliv.d < 5 && sliv.e.g - sliv.e.b < 8) {
        const r = sliv.e.r[0];
        const a = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], b = [(r[6] + r[4]) / 2, (r[7] + r[5]) / 2];
        trave(a, b, suolo(t, sliv.e), { h: 4.4, sp: 1.7, col: SERRANDA });
      }
    }

    // =====================================================================================================
    // 4) PADIGLIONI II E V (1836, ing. Barone): il mercato del pesce e della carne, a sud della piazza
    // =====================================================================================================
    {
      const cerca = (x, y, min, max) => { const q = pezzoVicino(x, y); return q && q.d < 5 && q.e.g - q.e.b >= min && q.e.g - q.e.b <= max ? q : null; };
      const pm = cerca(505.3, 28.2, 9, 12), pa1 = cerca(488, 13.3, 5, 7.5), pa2 = cerca(527.9, 26.9, 5, 7.5), pc = cerca(500, 39.5, 5, 7.5);
      if (pm && pa1 && pa2) {
        for (const q of [pm, pa1, pa2, pc]) if (q) nascosti.add(q.i);
        const dentro = (poly, [x, y]) => {
          let c = false;
          for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const [xi, yi] = poly[i], [xj, yj] = poly[j];
            if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
          }
          return c;
        };
        const Pm = giro(semplifica(anelloDa(pm.e.r[0]), 2.5));
        const zm = suolo(t, pm.e), zg = gronda(t, pm.e);
        const MURO = '#e3dac0', MURO_B = '#d3c9ac', ARCO = '#4b4540', ZINCO = '#808c86', CORNICE = '#f0e9d4';
        // corpo principale: muro chiaro, zoccolo, cornicione, finestre ad arco al piano terra e piccole finestre sopra
        poligono(Pm, zm - 0.3, zg - zm + 0.3, MURO, LISCIO);
        fasciaTutte(Pm, zm - 0.3, 1.2, 0.18, MURO_B);
        fasciaTutte(Pm, zg - 0.9, 0.9, 0.45, CORNICE);
        fasciaTutte(Pm, zm + 5.6, 0.3, 0.22, CORNICE);
        for (const l of lati(Pm)) {
          if (l.len < 5) continue;
          const n = Math.max(1, Math.round(l.len / 4.4));
          for (let k = 0; k < n; k++) {
            const s = ((k + 0.5) * l.len) / n;
            sagoma(l, s, zm + 0.5, archetto(2.2, 4.4), { col: ARCO, d: 0.1 });
            sagoma(l, s, zm + 6.3, rettangolo(1.1, 2.0), { col: '#3a4452', d: 0.1 });
          }
        }
        // tetto a padiglione di zinco
        falda(allarga(Pm, 0.5), zg - 0.1, allarga(Pm, -8), zg + 3.2, ZINCO);
        poligono(allarga(Pm, -8), zg + 3.1, 0.12, ZINCO, LISCIO);
        // ali basse (portico lungo il lato sud), con arcate
        for (const q of [pa1, pa2]) {
          const Pa = giro(semplifica(anelloDa(q.e.r[0]), 2.5));
          const za = suolo(t, q.e), zt = gronda(t, q.e);
          poligono(Pa, za - 0.3, zt - za + 0.3, MURO, LISCIO);
          fasciaTutte(Pa, zt - 0.7, 0.7, 0.35, CORNICE);
          for (const l of lati(Pa)) {
            if (l.len < 6) continue;
            const mp = l.p(l.len / 2, 0.9);
            if (dentro(Pm, mp)) continue;
            const n = Math.max(1, Math.round(l.len / 4.6));
            for (let k = 0; k < n; k++) sagoma(l, ((k + 0.5) * l.len) / n, za + 0.3, archetto(2.6, 3.9), { col: ARCO, d: 0.1 });
          }
        }
        if (pc) {
          const Pc = giro(semplifica(anelloDa(pc.e.r[0]), 1.5));
          const zc = suolo(t, pc.e), zt = gronda(t, pc.e);
          poligono(Pc, zc - 0.3, zt - zc + 0.3, MURO, LISCIO);
          falda(allarga(Pc, 0.4), zt - 0.1, allarga(Pc, -1.8), zt + 1.6, ZINCO);
          poligono(allarga(Pc, -1.8), zt + 1.5, 0.12, ZINCO, LISCIO);
        }
      }
    }

    // =====================================================================================================
    // 3) TETTOIE DEI BANCHI (rifatte qui perché la mappa non disegna quelle vicine a un monumento)
    // =====================================================================================================
    for (const tt of TETTOIE) {
      const ring = giro(anelloDa(tt.r));
      const base = tt.b - t.zMin + 0.5, alto = tt.g - t.zMin;
      poligono(ring, alto - 0.4, 0.4, tt.c, LISCIO);
      for (const [x, y] of tt.p) blocco(x, y, base, { lu: 0.32, h: alto - 0.4 - base, lv: 0.32, col: '#8a857c' });
    }

    function fasciaTutte(poly, z, h, sp, col) {
      poligono(allarga(poly, sp), z, h, col, LISCIO);
    }
    void cornice;
  },
};
