// Fetta di Polenta (Casa Scaccabarozzi), Alessandro Antonelli, 1840-1881.
// Una casa a spicchio: sul lato di Via Giulia di Barolo è lunga 16 m, sul Corso San Maurizio 4,35 m, in fondo 54 cm.
//
// MISURE (tutte le fonti in ricerca/misure/fetta.md)
// Verificato: pianta a triangolo, lati 16,6 m e 4,2 m, gronda 22,7 m (carta tecnica); 16 m / 4,35 m / 54 cm, altezza 24 m al tetto,
//   7 piani fuori terra, giallo ocra, retro senza finestre, otto balconi, lesene con rilievi geometrici, cornice al quarto piano
//   (it.wikipedia "Casa Scaccabarozzi", 07/11/2026).
// Dedotto: il pezzo senza nome di forma triangolare è la Fetta (stessi lati, stesso posto, tetto a cuneo nella foto aerea 2023).
//   Il lato stretto di 54 cm non c'è nella carta (lì è una punta): lo ricavo spostando il muro cieco di 54 cm alla punta.
// Stima (dalle foto di Commons, vedi le note): quote di cornici e balconi, finestre, colori, pannelli rossi, mensole, comignoli,
//   forma del tetto (dallo spaccato "Spaccato POLENTA": colmo a un terzo dal Corso, 1,3 m sopra la gronda per arrivare ai 24 m).
import { suolo, gronda } from './mon-comuni.js';

const OCRA = '#d9a23a', OCRA_CH = '#edbd48', OCRA_SC = '#c78d2c', ROSSO = '#c2613c', CORNICE = '#e6cb7c', RETRO = '#c49a4a',
  PIETRA = '#a49a8b', PIETRA_CH = '#bdb4a3', PERSIANA = '#c9c7b2', TELAIO = '#d9cfae', FERRO = '#2b2b2e', LEGNO = '#3a3f38',
  VERDE = '#3f6a6c', TETTO = '#b9704e', GRONDA = '#4a3d36', MATTONE = '#8f5a44', BUIO = '#39312c';

// quote sopra il suolo (stima dalle foto, a parte la gronda)
const Q_BASE = 4.3, Q_CORN = 11.9, Q_TOP = 19.6;
const PIANI = [{ z: 4.75, alta: 2.8 }, { z: 8.6, alta: 2.7 }, { z: 13.3, alta: 2.6 }, { z: 16.7, alta: 2.3 }];

export default {
  nome: 'Fetta di Polenta',
  costruisci(t) {
    const { pezzoVicino, anello, giro, nascosti, lato, lati, poligono, allarga, fascia, sagoma, archetto, rettangolo, disco,
      blocco, metti, triangoli, LISCIO } = t;
    const p = pezzoVicino(1509.9, 1103.9);
    // deve essere il triangolo sottile di Via Giulia di Barolo: se i dati cambiano, meglio non costruire che sbagliare
    if (!p || p.e.r[0].length !== 6 || p.e.g - p.e.b < 18 || p.e.g - p.e.b > 28) return false;
    nascosti.add(p.i);

    const z0 = suolo(t, p.e), zG = gronda(t, p.e), H = zG - z0;
    // la punta è il vertice opposto al lato più corto
    const v = giro(anello(p.e));
    let k = 0, corto = Infinity;
    for (let i = 0; i < 3; i++) {
      const a = v[(i + 1) % 3], b = v[(i + 2) % 3], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (d < corto) { corto = d; k = i; }
    }
    const A = v[k], B = v[(k + 1) % 3], C = v[(k + 2) % 3];
    // la pianta vera è un trapezio: il lato stretto misura 54 cm, non zero
    const A2 = lato(C, A).p(lato(C, A).len, -0.54);
    const pianta = [C, A, A2, B];
    const [barolo, punta, retro, corso] = lati(pianta);

    // ---------- attrezzi solo per questa casa (è piccola: i particolari si vedono a zoom forte)
    const ringhiera = (a, b, z, h = 0.95) => {
      const l = lato(a, b);
      sagoma(l, l.len / 2, z + h - 0.07, rettangolo(l.len + 0.04, 0.08), { col: FERRO, d: 0 });
      sagoma(l, l.len / 2, z + 0.1, rettangolo(l.len, 0.05), { col: FERRO, d: 0 });
      const n = Math.max(2, Math.round(l.len / 0.32));
      for (let i = 0; i <= n; i++) sagoma(l, (i / n) * l.len, z, rettangolo(0.06, h), { col: FERRO, d: 0 });
    };
    const balcone = (l, s, z, larga, prof = 0.72) => {
      const [x, y] = l.p(s, prof / 2);
      blocco(x, y, z - 0.16, { lu: larga, h: 0.16, lv: prof, ang: l.ang, col: PIETRA_CH });
      for (const u of larga > 1.8 ? [-larga / 2 + 0.25, 0, larga / 2 - 0.25] : [-larga / 2 + 0.2, larga / 2 - 0.2]) {
        const [mx, my] = l.p(s + u, prof / 2 - 0.08);
        blocco(mx, my, z - 0.46, { lu: 0.2, h: 0.3, lv: prof - 0.2, ang: l.ang, col: PIETRA });
      }
      const a = l.p(s - larga / 2, prof), b = l.p(s + larga / 2, prof);
      ringhiera(a, b, z);
      ringhiera(l.p(s - larga / 2, 0.02), a, z);
      ringhiera(b, l.p(s + larga / 2, 0.02), z);
    };
    // finestra alta con le persiane: aperte ai due lati, oppure chiuse
    const finestra = (l, s, z, { larga = 1.1, alta = 2.5, chiusa = false, soglia = true }) => {
      sagoma(l, s, z - 0.12, rettangolo(larga + 0.26, alta + 0.26), { col: TELAIO, d: 0.05 });
      if (chiusa) {
        sagoma(l, s, z, rettangolo(larga, alta), { col: PERSIANA, d: 0.1 });
        sagoma(l, s, z, rettangolo(0.05, alta), { col: BUIO, d: 0.12 });
      } else {
        sagoma(l, s, z, rettangolo(larga, alta), { col: '#39424e', d: 0.09 });
        sagoma(l, s, z + alta * 0.62, rettangolo(0.05, alta * 0.38), { col: TELAIO, d: 0.11 });
        sagoma(l, s, z, rettangolo(0.05, alta * 0.62), { col: TELAIO, d: 0.11 });
        for (const u of [-1, 1]) sagoma(l, s + u * (larga / 2 + 0.3), z, rettangolo(0.5, alta), { col: PERSIANA, d: 0.1 });
      }
      if (soglia) {
        const [x, y] = l.p(s, 0.13);
        blocco(x, y, z - 0.3, { lu: larga + 0.5, h: 0.18, lv: 0.26, ang: l.ang, col: CORNICE });
      }
      sagoma(l, s, z + alta + 0.14, rettangolo(larga + 0.4, 0.14), { col: CORNICE, d: 0.08 });
    };
    // lesena: pilastro piatto con due riquadri incassati e il rosone in mezzo (foto "facciata da Via Barolo")
    const lesena = (l, s, z, alta, larga = 1) => {
      const sp = 0.16;
      const [x, y] = l.p(s, sp / 2);
      blocco(x, y, z, { lu: larga, h: alta, lv: sp, ang: l.ang, col: OCRA_CH });
      const m = alta * 0.5, w = larga - 0.34;
      sagoma(l, s, z + 0.3, rettangolo(w, m - 0.85), { col: OCRA_SC, d: sp + 0.01 });
      sagoma(l, s, z + m + 0.55, rettangolo(w, alta - m - 0.85), { col: OCRA_SC, d: sp + 0.01 });
      disco(l, s, z + m, { r: 0.36, col: OCRA_SC, d: sp + 0.01, tratti: 10 });
      disco(l, s, z + m, { r: 0.2, col: OCRA_CH, d: sp + 0.02, tratti: 8 });
    };
    const pannello = (l, da, a, z, alta) => {
      if (a - da < 0.3) return;
      const m = alta * 0.5;
      sagoma(l, (da + a) / 2, z, rettangolo(a - da, m - 0.05), { col: ROSSO, d: 0.04 });
      sagoma(l, (da + a) / 2, z + m + 0.05, rettangolo(a - da, alta - m - 0.05), { col: ROSSO, d: 0.04 });
    };
    // cornice con i dentelli: una fascia in basso, i dentelli, una fascia che sporge in alto
    const dentellata = (l, z, { da = 0, a = l.len } = {}) => {
      fascia(l, z, { h: 0.3, sp: 0.2, col: CORNICE, da, a });
      const n = Math.round((a - da) / 0.36);
      for (let i = 0; i < n; i++) sagoma(l, da + ((i + 0.5) * (a - da)) / n, z + 0.3, rettangolo(0.2, 0.16), { col: BUIO, d: 0.22 });
      fascia(l, z + 0.3, { h: 0.2, sp: 0.2, col: OCRA_SC, da, a });
      fascia(l, z + 0.5, { h: 0.34, sp: 0.42, col: CORNICE, da: da - 0.12, a: a + 0.12 });
    };

    // ---------- il corpo: l'intonaco ocra, lo zoccolo di pietra a corsi tutto intorno
    poligono(pianta, z0 - 1.5, H + 1.5, RETRO, LISCIO);
    poligono(allarga(pianta, 0.1), z0 - 1.5, Q_BASE + 1.5, PIETRA, { conci: 0.72 });

    // ---------- Via Giulia di Barolo: tre campate, quattro lesene, due ordini
    {
      const l = barolo;
      const pil = [0.55, 5.55, 11.1, l.len - 0.72];
      const fil = [3.05, 8.32, 13.55];
      fascia(l, z0, { h: H, sp: 0.03, col: OCRA, da: 0, a: l.len });
      for (const [zA, alta] of [[Q_BASE + 0.35, Q_CORN - Q_BASE - 0.35], [Q_CORN + 0.95, Q_TOP - Q_CORN - 0.95]]) {
        for (let i = 0; i < 3; i++) {
          pannello(l, pil[i] + 0.55, fil[i] - 1.15, z0 + zA + 0.15, alta - 0.3);
          pannello(l, fil[i] + 1.15, pil[i + 1] - 0.55, z0 + zA + 0.15, alta - 0.3);
        }
        for (const s of pil) lesena(l, s, z0 + zA, alta);
      }
      // finestre: in mezzo i balconi, ai lati le finestre con la soglia
      PIANI.forEach((q, n) => {
        for (const s of [fil[0], fil[2]]) finestra(l, s, z0 + q.z + 0.1, { alta: q.alta - 0.1, chiusa: (n + (s > 8 ? 1 : 0)) % 3 === 1 });
        finestra(l, fil[1], z0 + q.z, { alta: q.alta, soglia: false, chiusa: n === 3 });
        balcone(l, fil[1], z0 + q.z, n % 2 === 0 ? 3.5 - n * 0.3 : 1.75);
      });
      // zoccolo: finestre ad arco e il portone del civico 9 (foto "Fetta di Polenta 1", "Scaccabarozzi 02")
      for (const s of [fil[0], fil[2]]) {
        sagoma(l, s, z0 + 0.9, archetto(1.7, 2.9), { col: PIETRA_CH, d: 0.14 });
        sagoma(l, s, z0 + 1.05, archetto(1.25, 2.55), { col: LEGNO, d: 0.18 });
        sagoma(l, s, z0 + 1.05, rettangolo(0.05, 2.5), { col: PIETRA_CH, d: 0.2 });
      }
      sagoma(l, fil[1], z0, archetto(2.3, 3.75), { col: PIETRA_CH, d: 0.14 });
      sagoma(l, fil[1], z0, archetto(1.75, 3.45), { col: LEGNO, d: 0.18 });
      sagoma(l, fil[1], z0, rettangolo(0.05, 2.6), { col: BUIO, d: 0.2 });
      sagoma(l, fil[1] + 1.55, z0 + 2.1, rettangolo(0.7, 0.5), { col: TELAIO, d: 0.14 }); // la lapide
    }

    // ---------- Corso San Maurizio: stretto, una sola fila di finestre con i balconi (foto "View of via Giulia di Barolo")
    {
      const l = corso, m = l.len / 2;
      fascia(l, z0, { h: H, sp: 0.03, col: OCRA, da: 0, a: l.len });
      for (const [zA, alta] of [[Q_BASE + 0.35, Q_CORN - Q_BASE - 0.35], [Q_CORN + 0.95, Q_TOP - Q_CORN - 0.95]]) {
        // strisce rosse strette ai lati della fila di finestre
        for (const s of [m - 1.4, m + 1.4]) sagoma(l, s, z0 + zA + 0.15, rettangolo(0.28, alta - 0.3), { col: ROSSO, d: 0.05 });
        for (const s of [0.34, l.len - 0.34]) {
          const [x, y] = l.p(s, 0.08);
          blocco(x, y, z0 + zA, { lu: 0.62, h: alta, lv: 0.16, ang: l.ang, col: OCRA_CH });
        }
      }
      PIANI.forEach((q, n) => {
        finestra(l, m, z0 + q.z, { alta: q.alta, soglia: false, chiusa: n === 1 });
        balcone(l, m, z0 + q.z, n % 2 === 0 ? 3.1 : 1.8);
      });
      // la bottega con la vetrina verde
      sagoma(l, m, z0, rettangolo(2.2, 3.5), { col: PIETRA_CH, d: 0.14 });
      sagoma(l, m, z0, rettangolo(1.8, 3.3), { col: VERDE, d: 0.18 });
      for (const q of [1.1, 2.2]) sagoma(l, m, z0 + q, rettangolo(1.8, 0.07), { col: PIETRA_CH, d: 0.2 });
      for (const u of [-0.45, 0.45]) sagoma(l, m + u, z0, rettangolo(0.07, 3.3), { col: PIETRA_CH, d: 0.2 });
    }

    // ---------- le cornici girano su Barolo, Corso e sulla punta
    for (const l of [barolo, corso, punta]) {
      fascia(l, z0 + Q_BASE, { h: 0.32, sp: 0.2, col: CORNICE, da: -0.1, a: l.len + 0.1 });
      dentellata(l, z0 + Q_CORN);
      // cornice alta con le mensole
      fascia(l, z0 + Q_TOP, { h: 0.3, sp: 0.2, col: CORNICE, da: 0, a: l.len });
      const n = Math.max(1, Math.round(l.len / 0.75));
      for (let i = 0; i < n; i++) {
        const [x, y] = l.p(((i + 0.5) * l.len) / n, 0.34);
        blocco(x, y, z0 + Q_TOP + 0.26, { lu: 0.22, h: 0.26, lv: 0.34, ang: l.ang, col: OCRA_SC });
      }
      fascia(l, z0 + Q_TOP + 0.5, { h: 0.2, sp: 0.62, col: CORNICE, da: -0.3, a: l.len + 0.3 });
    }

    // ---------- l'ultimo piano: ballatoio con la ringhiera tutto lungo, finestre piccole
    const zB = z0 + Q_TOP + 0.7;
    ringhiera(barolo.p(-0.02, 0.58), barolo.p(barolo.len + 0.02, 0.58), zB);
    ringhiera(corso.p(-0.02, 0.58), corso.p(corso.len + 0.02, 0.58), zB);
    ringhiera(punta.p(-0.02, 0.58), punta.p(punta.len + 0.02, 0.58), zB);
    for (const s of [3.05, 8.32, 13.55]) finestra(barolo, s, zB + 0.2, { larga: 0.95, alta: 1.05, soglia: false });
    finestra(corso, corso.len / 2, zB + 0.2, { larga: 1.0, alta: 1.05, soglia: false });

    // ---------- il retro senza finestre (it.wikipedia): intonaco, i buchi dei ponteggi (foto "lato stretto"), gronda sporgente
    for (let i = 0; i < 4; i++) {
      for (let k2 = 0; k2 < 3; k2++) {
        const s = 1.6 + (i * retro.len) / 4.3 + k2 * 0.9, z = z0 + 7.5 + k2 * 4.6 + (i % 2) * 2.1;
        sagoma(retro, s, z, rettangolo(0.18, 0.18), { col: BUIO, d: 0.03 });
      }
    }
    fascia(retro, z0 + Q_TOP + 0.3, { h: 0.18, sp: 0.1, col: CORNICE, da: 0, a: retro.len });

    // ---------- gronda e tetto: colmo a un terzo dal Corso (spaccato), coppi rosati come nella foto aerea
    const eave = allarga(pianta, 0.34);
    poligono(eave, zG, 0.22, GRONDA, LISCIO);
    const zT = zG + 0.22;
    const mDavanti = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2], mPunta = [(A[0] + A2[0]) / 2, (A[1] + A2[1]) / 2];
    const colmo = (f) => [mDavanti[0] + (mPunta[0] - mDavanti[0]) * f, mDavanti[1] + (mPunta[1] - mDavanti[1]) * f];
    const Q = colmo(0.33), hT = Math.max(0.8, 24 - (p.e.g - p.e.b) - 0.22);
    const tri = [];
    for (let i = 0; i < 4; i++) {
      const a = eave[i], b = eave[(i + 1) % 4];
      tri.push(a[0] - Q[0], -hT, -(a[1] - Q[1]), b[0] - Q[0], -hT, -(b[1] - Q[1]), 0, 0, 0);
    }
    metti(triangoli(tri), TETTO, Q[0], Q[1], zT + hT);
    // quattro comignoli in fila (spaccato)
    for (const [f, q] of [[0.2, 0.75], [0.33, 1.05], [0.58, 0.72], [0.82, 0.3]]) {
      const [x, y] = colmo(f);
      const a = barolo.ang;
      blocco(x, y, zT + hT * q - 0.2, { lu: 0.65, h: 1.15, lv: 0.5, ang: a, col: MATTONE, fin: { conci: 0.2 } });
      blocco(x, y, zT + hT * q + 0.95, { lu: 0.85, h: 0.14, lv: 0.7, ang: a, col: GRONDA });
    }
  },
};
