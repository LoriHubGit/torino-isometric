// Palazzo a Vela / PalaVela (Annibale e Giorgio Rigotti, Italia '61; via Ventimiglia, Torino), 05/12/2026 notte.
// Quadrato q_394910_4986205 (controllato: il pezzo "PALAVELA" sta tutto qui, x 175-305, y 140-272, quindi e' il quadrato del suo centro).
// Coordinate: metri dall'angolo sud-ovest di quel quadrato. Misure ed etichette: ricerca/misure/vela.md.
//
// COME E' FATTO
// La carta da UN pezzo "PALAVELA" a 42 punti: un poligono di circa 130 x 130 m con un lato lungo e dritto a sud-ovest e un lato a
// nord-est a dente di sega (verificato, carta); suolo 224,5 m, quota piu' alta 29,8 m sopra il suolo (carta). it.wikipedia
// (letta 05/12/2026, sintesi automatica): spazio interno circolare di 130 m di diametro, cemento armato, volta di 23 m, TRE soli
// punti d'appoggio con tiranti sotterranei; in origine i lati erano chiusi da vetrate a moduli triangolari "a vela", che Gae Aulenti
// (ristrutturazione 2003-2006) ha tolto: la copertura e' una tettoia. Scatola interna di Aulenti: parallelepipedo rosso fatto di due
// corpi affiancati con coperture a quote diverse, uniti da una copertura reticolare; 8.244 posti.
// DEDOTTO: pianta della volta = involucro convesso del poligono della carta (il dente di sega e' un dettaglio che qui si toglie).
// CONFLITTO tra fonti: volta 23 m (wikipedia) contro 29,8 m (carta). Il modello usa la carta (l'altezza e' la stessa di tutti gli
// altri edifici della mappa); la differenza puo' essere il suolo interno piu' basso (non verificato).
// STIME: dove stanno i tre appoggi (tre angoli dell'involucro: sud, ovest, est), la forma della volta (cupola che scende a vela sugli
// appoggi e si alza in arco tra uno e l'altro), spessore del guscio 0,9 m, blocchi d'appoggio 9 x 9 m alti 3,5 m, forma, misure e
// altezze dei due corpi rossi, colori (cemento chiaro, rosso zinco). Le vetrate non ci sono (tolte nel 2006).
// Nessuna foto guardata (tempo contato).
// 07/12/2026, dalla foto aerea del Comune (2023): la volta e' un ESAGONO a sei spicchi, grigio-verde, con le pieghe nette verso i tre
// appoggi (nord, sud-est, sud-ovest, un vertice si' e uno no). Sostituisce l'involucro convesso della carta, gli appoggi stimati e il
// color crema qui sopra. I vertici sono letti sulla foto (errore di qualche metro: i bordi alti sono spostati dalla prospettiva).
import { suolo, gronda } from './mon-comuni.js';

const CEMENTO = '#8f9b94', SOTTO = '#bdb9ae', BLOCCO = '#c4c0b5', PAVIM = '#a9a8a2', ROSSO = '#a8412f', ROSSO_T = '#8f3828', VETRO = '#3b4651';

export default {
  nome: 'Palazzo a Vela',
  quadrato: 'q_394910_4986205',
  costruisci(t) {
    const { pezzoVicino, nascosti, poligono, blocco, metti, triangoli, lati, finestre, LISCIO } = t;

    // ---------- pezzo della carta, con controllo
    const p = pezzoVicino(240, 206);
    if (!p || p.d > 60 || !/PALAVELA/i.test(p.e.n || '')) return false;
    const e = p.e, punti = t.anello(e);
    const zb = suolo(t, e), zG = gronda(t, e), H = zG - zb;
    if (H < 15 || H > 40) return false;
    nascosti.add(p.i);

    // ---------- involucro convesso (catena monotona) e centro
    const ord = punti.map((q) => q.slice()).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const metà = (arr) => { const h = []; for (const q of arr) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    const pianta = [...metà(ord), ...metà(ord.slice().reverse())];     // involucro della carta: serve solo per girare la scatola rossa
    const hull = [[229, 279], [173, 235], [185, 160], [260, 137], [312, 186], [306, 263]];   // esagono della foto aerea, antiorario da nord
    const cx = 246, cy = 211.5;                                          // dove si incontrano le pieghe nella foto
    // raggio del bordo nella direzione th (da (cx, cy) fino al lato dell'involucro)
    const R = (th) => {
      const dx = Math.cos(th), dy = Math.sin(th);
      let best = 0;
      for (let i = 0; i < hull.length; i++) {
        const a = hull[i], b = hull[(i + 1) % hull.length];
        const ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-9) continue;
        const s = ((a[0] - cx) * dy - (a[1] - cy) * dx) / den, w = ((a[0] - cx) * ey - (a[1] - cy) * ex) / den;
        if (s >= -1e-6 && s <= 1 + 1e-6 && w > best) best = w;
      }
      return best;
    };
    const ang = ([x, y]) => Math.atan2(y - cy, x - cx);
    const TP = 2 * Math.PI;

    // ---------- i tre appoggi: nord, sud-ovest, sud-est (dove finiscono le pieghe nette nella foto aerea)
    const app = [hull[0], hull[2], hull[4]];
    const th0 = app.map(ang).sort((a, b) => a - b);                       // antiorario
    const corda = th0.map((a, k) => { const b = th0[(k + 1) % 3]; return Math.hypot(Math.cos(a) * R(a) - Math.cos(b) * R(b), Math.sin(a) * R(a) - Math.sin(b) * R(b)); });
    const cmax = Math.max(...corda);
    const ZS = 3.5;                                                        // quota della sella d'appoggio (stima)
    // altezza del bordo (arco) nella direzione th: ZS sugli appoggi, sale tra uno e l'altro
    const bordo = (th) => {
      for (let k = 0; k < 3; k++) {
        const a = th0[k], b = th0[(k + 1) % 3] + (k === 2 ? TP : 0);
        let x = th; while (x < a) x += TP; while (x >= a + TP) x -= TP;
        if (x <= b + 1e-9) {
          const s = (x - a) / (b - a);
          return ZS + H * 0.8 * Math.pow(corda[k] / cmax, 0.7) * Math.pow(Math.sin(Math.PI * s), 1);
        }
      }
      return ZS;
    };

    // ---------- volta: due superfici (sopra e sotto, guscio 0,9 m) e il bordo
    const NR = 14, NS = 20, NA = 6 * NS, SP = 0.9;
    const vert = hull.map(ang).sort((a, b) => a - b);                      // angoli dei sei vertici: gli spicchi finiscono giusti sulle pieghe
    const TH = (j) => { const k = Math.floor(j / NS), a = vert[k % 6] + (k >= 6 ? TP : 0), b = vert[(k + 1) % 6] + (k >= 5 ? TP : 0); return a + ((b - a) * (j % NS)) / NS; };
    const alto = (r, th) => bordo(th) + (H - bordo(th)) * Math.pow(1 - r * r, 1);   // sempre in discesa dal centro al bordo (prima c'era un labbro che si alzava e faceva ombra)   // r = 0 al centro, 1 al bordo
    const Pq = (r, th, dz = 0) => { const d = r * R(th); return [d * Math.cos(th), alto(r, th) + dz, -d * Math.sin(th)]; };   // locale: x, h, z = -y
    const topV = [], botV = [], rimV = [];
    const tri = (v, a, b, c, vogl) => {                                   // ordina i tre punti in modo che la faccia guardi verso "vogl"
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      if (nx * vogl[0] + ny * vogl[1] + nz * vogl[2] >= 0) v.push(...a, ...b, ...c); else v.push(...a, ...c, ...b);
    };
    for (let i = 0; i < NR; i++) {
      for (let j = 0; j < NA; j++) {
        const r0 = i / NR, r1 = (i + 1) / NR, t0 = TH(j), t1 = TH(j + 1);
        const a = Pq(r0, t0), b = Pq(r1, t0), c = Pq(r1, t1), d = Pq(r0, t1);
        tri(topV, a, b, c, [0, 1, 0]); tri(topV, a, c, d, [0, 1, 0]);
        const a2 = Pq(r0, t0, -SP), b2 = Pq(r1, t0, -SP), c2 = Pq(r1, t1, -SP), d2 = Pq(r0, t1, -SP);
        tri(botV, a2, b2, c2, [0, -1, 0]); tri(botV, a2, c2, d2, [0, -1, 0]);
      }
    }
    for (let j = 0; j < NA; j++) {                                        // bordo: striscia verticale tra sopra e sotto, verso fuori
      const t0 = TH(j), t1 = TH(j + 1), m = (t0 + t1) / 2;
      const a = Pq(1, t0), b = Pq(1, t1), a2 = Pq(1, t0, -SP), b2 = Pq(1, t1, -SP), fuori = [Math.cos(m), 0, -Math.sin(m)];
      tri(rimV, a, a2, b2, fuori); tri(rimV, a, b2, b, fuori);
    }
    // 05/12/2026: la volta liscia si faceva ombra da sola (macchie scure frastagliate, "shadow acne"): i suoi tre pezzi non
    // ricevono ombra (fanno ancora ombra a terra e sulla scatola rossa); vedi t.ricevi in web/monumenti.js
    t.ricevi(false);
    // una normale sola per spicchio (la media delle sue facce): un colore pieno per spicchio, niente bordo a puntini
    const volta = triangoli(topV), nor = volta.attributes.normal, pos = volta.attributes.position;
    const spicchio = (i) => Math.floor(Math.floor(i / 6) % NA / NS), somma = Array.from({ length: 6 }, () => [0, 0, 0]);
    for (let i = 0; i < pos.count; i += 3) {
      const v = (k) => [pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k)], a = v(0), b = v(1), c = v(2), s = somma[spicchio(i)];
      const u = b.map((q, k) => q - a[k]), w = c.map((q, k) => q - a[k]);
      s[0] += u[1] * w[2] - u[2] * w[1]; s[1] += u[2] * w[0] - u[0] * w[2]; s[2] += u[0] * w[1] - u[1] * w[0];
    }
    for (let i = 0; i < nor.count; i++) { const s = somma[spicchio(i)], l = Math.hypot(...s); nor.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
    metti(volta, CEMENTO, cx, cy, zb, 0, LISCIO);
    // 05/12/2026 sera: la superficie di sotto (0,9 m piu' in basso) da lontano si mischiava a chiazze con quella di sopra
    // (foto Kaggle nm7, anche senza ombre): non si disegna; da sotto si vede il retro di quella di sopra (materiale a due facce)
    // metti(triangoli(botV), SOTTO, cx, cy, zb, 0, LISCIO);
    metti(triangoli(rimV), CEMENTO, cx, cy, zb, 0, LISCIO);
    t.ricevi(true);

    // ---------- selle d'appoggio sui tre punti (stima: 9 x 9 m, dal suolo alla base della volta)
    for (const q of app) {
      const a = ang(q), d = R(a) * 0.94;
      blocco(cx + Math.cos(a) * d, cy + Math.sin(a) * d, zb - 0.3, { lu: 9, h: ZS + 0.3 - SP * 0.2, lv: 9, ang: a, col: BLOCCO });
    }

    // ---------- pavimento sotto la volta
    poligono(t.allarga(hull, -1.5), zb, 0.15, PAVIM, LISCIO);

    // ---------- scatola interna di Aulenti (2006): due corpi rossi affiancati, quote diverse (stima)
    // asse lungo = lato lungo e dritto a sud-ovest dell'involucro (dedotto: stessa orientazione della pianta)
    const lungo = lati(pianta).reduce((m, l) => (l.len > m.len ? l : m), lati(pianta)[0]);
    const A = lungo.ang, ux = Math.cos(A), uy = Math.sin(A), vx = -Math.sin(A), vy = Math.cos(A);
    const corpo = (du, dv, lu, lv, h, col) => {
      const x = cx + ux * du + vx * dv, y = cy + uy * du + vy * dv;
      blocco(x, y, zb, { lu, h, lv, ang: A, col });
      const l = [[-lu / 2, -lv / 2], [lu / 2, -lv / 2], [lu / 2, lv / 2], [-lu / 2, lv / 2]].map(([a, b]) => [x + ux * a + vx * b, y + uy * a + vy * b]);
      const ll = lati(l);
      for (const q of ll) if (q.len > 20) finestre(q, zb + 3, { n: Math.round(q.len / 4), larga: 2.2, alta: 2.4, telaio: ROSSO_T, margine: 0.3 });
      blocco(x, y, zb + h, { lu: lu + 0.5, h: 0.5, lv: lv + 0.5, ang: A, col: ROSSO_T });
    };
    corpo(0, 8, 44, 26, 15, ROSSO);          // corpo alto
    corpo(0, -13, 44, 16, 10.5, ROSSO);       // corpo basso
    // copertura reticolare di collegamento: piastra bassa tra i due corpi (stima)
    blocco(cx + vx * -2.5, cy + vy * -2.5, zb + 10.5, { lu: 44, h: 0.6, lv: 5, ang: A, col: VETRO });
  },
};
