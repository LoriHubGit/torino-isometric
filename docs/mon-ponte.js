// Ponte Vittorio Emanuele I, da Piazza Vittorio Veneto alla Gran Madre (1810-1813, progetto di La Ramée Pertinchamp).
// Rifatto a mano il 13/11/2026 (Lorenzo: «citazione omessa»).
//
// COSA C'È: cinque arcate ribassate in pietra con il sottarco vero (il vano è un buco nel corpo del ponte, non un disegno),
// la ghiera chiara di ogni arco su tutte e due le facce, quattro pile con i rostri tondi a monte e a valle (cappello a
// cornice e cono), le spalle con mezzo rostro, i timpani pieni a corsi di pietra, la cornice, il parapetto di pietra con la
// ringhiera di ghisa scura, 8 lampioni a pastorale (uno sopra ogni pila, sui due lati), carreggiata, marciapiedi e cordoli.
// I binari del tram NON sono qui: li disegna già web/strade.js (OpenStreetMap), alla quota che gli dà sistemaPonte (sotto).
//
// LA LASTRA DELLA CARTA: main.js disegnava il ponte come una lastra piatta alla quota delle sue punte, che cadono sul pendio
// della riva (7,9 m sopra il punto più basso della mappa): 2,7 m sotto le due piazze, con un gradino a ogni testa.
// sistemaPonte(), chiamata da main.js prima di disegnare i ponti, porta quella lastra alla quota vera e alla pianta di questo
// impalcato (un poco più stretta, così resta nascosta dentro): strade.js mette binari e semafori sopra il ponte vero.
//
// MISURE (verificato = fonte controllata il 13/11/2026; dedotto = calcolato da fatti; stima = a occhio dalle foto)
// - Lungo 150 m, largo 12,90 m, 5 arcate, luce 25 m, pietra di Cumiana, parapetti di ghisa del 1876 (verificato:
//   it.wikipedia "Ponte Vittorio Emanuele I", 13/11/2026). Larghezza usata: 12,90 m.
// - Posizione delle spalle e delle pile (verificato: carta tecnica, i buchi lasciati dalle pile nell'acqua del Comune):
//   facce delle spalle a -74,4 e +72,7 m dal centro; pile centrate a -46,5 / -16,0 / +14,6 / +44,9 m, larghe 6,0-6,4 m
//   (uso 6,3; dedotto anche da (150 - 5 x 25) / 4 = 6,25); luci tra le pile nella carta 24,0-24,8 m; punte dei rostri a
//   9,3-10,5 m dall'asse, cioè rostri tondi di raggio circa 3,15 m.
// - Asse: azimut 133,32 gradi (dedotto: lato a monte della lastra della carta, che è dritto); centro (1548,0, 616,8).
// - Quota della strada: quella della piazza Gran Madre, 10,6 m sopra il punto più basso della mappa (dedotto: DTM della
//   Regione a 95 m dal centro, meno 10 cm), cioè 8,7 m sopra l'acqua. Conferma dalla foto di fronte (Commons
//   "Torino, ponto VittorioE 1a de SU, 4.jpg"): dall'acqua alla cornice circa 8,6 m, misurati in proporzione alla luce.
// - Arcate: imposta 0,2 m sopra l'acqua, chiave 6,4 m sopra l'acqua (stima dalla stessa foto: freccia circa un quarto della
//   luce), ghiera alta 0,85 m (stima). Rostri: corpo fino a 4,1 m sull'acqua, cornice del cappello fino a 4,8, cono fino a
//   5,8 (stima dalla foto "Torino Ponte Vittorio Emanuele I 1.jpg"). Cornice del ponte, parapetto di pietra (55 cm sopra la
//   strada), ringhiera (80 cm), marciapiedi 1,8 m: stima dalle foto. Lampioni a pastorale alti 8 m, uno sopra ogni pila sui
//   due lati, verniciati di verde scuro come la ringhiera (stima dalle foto "Torino Ponte Vittorio Emanuele I 1.jpg" e "5.jpg";
//   alle due teste non ne ho visti con certezza: non messi). Le lampade dei riflettori sui rostri (anni '60) non ci sono.
// - Colori: pietra grigio-beige, ghiera e cornice più chiare, ringhiera e lampioni verde scuro (osservati nelle foto).
import { daAzimut } from './mon-comuni.js';

const CENTRO = [1548.0, 616.8];
const ASSE = daAzimut(133.32);
const U = [Math.cos(ASSE), Math.sin(ASSE)], V = [-U[1], U[0]]; // U verso la Gran Madre (sud-est); V verso valle (nord-est)
const P = (u, v) => [CENTRO[0] + U[0] * u + V[0] * v, CENTRO[1] + U[1] * u + V[1] * v];
const FACCIA_S = -6.12, FACCIA_N = 6.78;     // facce a monte e a valle: 12,90 m, centrati sulla lastra della carta
const MEZZO_V = (FACCIA_S + FACCIA_N) / 2;
const SPALLA_O = -74.4, SPALLA_E = 72.7;     // facce delle spalle verso l'acqua (carta)
const PILE = [-46.5, -16.0, 14.6, 44.9];     // centri delle pile (carta)
const PILA = 6.3, R_ROSTRO = PILA / 2;
const MARCIAPIEDE = 1.8, BASE_PARAPETTO = 0.5;

// quota della strada e lunghezza dell'impalcato con le teste, dal terreno: la usano il monumento e main.js (sistemaPonte)
export function misurePonte(quota) {
  const z = (u, v) => quota(...P(u, v));
  const zp = Math.min(z(-95, MEZZO_V), z(95, MEZZO_V)) - 0.1;
  // le teste vanno avanti finché il terreno (che il DTM a 5 m fa scendere a pendio verso il fiume) arriva alla strada
  const testa = (u0, verso) => {
    for (let u = u0; Math.abs(u) < 125; u += verso * 0.5) {
      if ([FACCIA_S, MEZZO_V, FACCIA_N].every((v) => z(u, v) >= zp + 0.05)) return u + verso * 0.6;
    }
    return u0 + verso * 15;
  };
  const acqua = Math.min(z(-62, MEZZO_V), z(-31, MEZZO_V), z(0, MEZZO_V), z(30, MEZZO_V), z(60, MEZZO_V));
  // dove il terreno sull'asse arriva a 10 cm sotto la strada: lì finisce la lastra per strade.js (binari e semafori) e
  // ricomincia il pavimento di piazze.js, che sulla lastra non si disegna (più in là il pavimento copre la testa del ponte)
  const lastra = (u0, verso) => { let u = u0; while (Math.abs(u) < 120 && z(u, MEZZO_V) < zp - 0.1) u += verso * 0.25; return u; };
  return { zp, uO: testa(SPALLA_O - 2, -1), uE: testa(SPALLA_E + 2, 1), pO: lastra(SPALLA_O, -1), pE: lastra(SPALLA_E, 1), acqua };
}

// Chiamata da main.js prima di disegnare i ponti: la lastra della carta di questo ponte prende la quota della strada vera e
// la pianta dell'impalcato fatto qui (12 cm più stretta per lato e un poco più corta, così resta dentro e non si vede).
export function sistemaPonte(ponti, quota, zMin) {
  for (const p of ponti) {
    const a = p.r[0];
    let x = 0, y = 0;
    for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; }
    x /= a.length / 2; y /= a.length / 2;
    if (Math.hypot(x - CENTRO[0], y - CENTRO[1]) > 15) continue;
    const m = misurePonte(quota), k = 0.12;
    p.r = [[P(m.pO, FACCIA_S + k), P(m.pE, FACCIA_S + k), P(m.pE, FACCIA_N - k), P(m.pO, FACCIA_N - k)].flat()];
    p.z = zMin + m.zp;
  }
}

const PIETRA = '#bfb299', GHIERA = '#d4cab3', CORNICE = '#d2c8b2', PIETRA_BASSA = '#a89c86', PARAPETTO = '#c3baa6',
  GHISA = '#34443c', SELCIATO = '#7f7a73', MARCIAPIEDI = '#b7b1a5', CORDOLO = '#d4cfc3', VETRO_LUCE = '#e9dfb4';

export default {
  nome: 'Ponte Vittorio Emanuele I',
  costruisci(t) {
    const { THREE, metti, tornio, triangoli, LISCIO } = t;
    const { zp, uO, uE, acqua } = misurePonte(t.quota);
    if (!(zp > acqua + 5 && zp < acqua + 12)) return false; // dati diversi da quelli misurati: meglio non costruire
    const SOTTO = acqua - 1.5;            // fondo del corpo del ponte, sotto l'acqua
    const IMPOSTA = acqua + 0.2, CHIAVE = acqua + 6.4;
    const W = FACCIA_N - FACCIA_S;
    // pezzo nel sistema del ponte: x lungo l'asse (u), y in alto (quota vera), z = -v
    const nelPonte = (geo, col, fin = LISCIO) => metti(geo, col, CENTRO[0], CENTRO[1], 0, ASSE, fin);
    // scatola dal punto (u0..u1, v0..v1, z0..z1)
    const cassa = (u0, u1, v0, v1, z0, z1, col, fin = LISCIO) =>
      nelPonte(new THREE.BoxGeometry(Math.abs(u1 - u0), Math.abs(z1 - z0), Math.abs(v1 - v0)).translate((u0 + u1) / 2, (z0 + z1) / 2, -(v0 + v1) / 2), col, fin);

    // ---------- arcate: archi di cerchio dall'imposta alla chiave
    const luci = [[SPALLA_O, PILE[0] - R_ROSTRO]];
    for (let k = 0; k < 3; k++) luci.push([PILE[k] + R_ROSTRO, PILE[k + 1] - R_ROSTRO]);
    luci.push([PILE[3] + R_ROSTRO, SPALLA_E]);
    const f = CHIAVE - IMPOSTA;
    // punti dell'arco (u, quota) da sinistra a destra, a distanza "in" più fuori dell'intradosso
    const arco = ([a, b], fuori = 0, n = 12) => {
      const c = (b - a) / 2, R = (c * c + f * f) / (2 * f), xc = (a + b) / 2, yc = CHIAVE - R;
      const fi = Math.acos(c / R), pts = [];
      for (let k = 0; k <= n; k++) {
        const q = Math.PI - fi - (k / n) * (Math.PI - 2 * fi);
        pts.push([xc + (R + fuori) * Math.cos(q), yc + (R + fuori) * Math.sin(q)]);
      }
      return pts;
    };

    // ---------- corpo: il fianco del ponte (teste comprese) tirato per tutta la larghezza, con i vani delle arcate
    const v2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));
    const fianco = new THREE.Shape(v2([[uO, SOTTO], [uE, SOTTO], [uE, zp - 0.02], [uO, zp - 0.02]]));
    for (const l of luci) {
      const fondo = SOTTO + 0.3;
      fianco.holes.push(new THREE.Path(v2([[l[0], fondo], [l[1], fondo], ...arco(l).reverse()])));
    }
    const corpo = new THREE.ExtrudeGeometry(fianco, { depth: W, bevelEnabled: false }).translate(0, 0, -FACCIA_N);
    nelPonte(corpo, PIETRA, { conci: 0.55 });

    // ---------- ghiere: la fascia di conci chiari attorno a ogni arco, che sporge 12 cm, sulle due facce
    for (const l of luci) {
      const g = new THREE.Shape(v2([...arco(l, 0.85), ...arco(l, 0).reverse()]));
      for (const [zz, segno] of [[-FACCIA_S, 1], [-FACCIA_N, -1]]) {
        const geo = new THREE.ExtrudeGeometry(g, { depth: 0.12, bevelEnabled: false });
        geo.translate(0, 0, segno > 0 ? zz : zz - 0.12);
        nelPonte(geo, GHIERA);
      }
    }

    // ---------- rostri: mezzi cilindri a monte e a valle di ogni pila, con la cornice e il cappello a cono
    const zR = acqua + 4.1;
    const profiloRostro = (r) => [[r, SOTTO], [r, zR], [r + 0.3, zR], [r + 0.3, zR + 0.3], [r + 0.15, zR + 0.3], [r + 0.15, zR + 0.7],
      [r - 0.05, zR + 0.7], [0.001, zR + 1.7]];
    // inizio = da che parte guarda il mezzo giro (lato a monte: verso -v, cioè +z nel sistema del ponte)
    const rostro = (u, v, inizio, giro = Math.PI, r = R_ROSTRO) => {
      const geo = new THREE.LatheGeometry(profiloRostro(r).map(([a, b]) => new THREE.Vector2(a, b)), 7, inizio, giro);
      geo.translate(u, 0, -v);
      nelPonte(geo, PIETRA_BASSA, { conci: 0.55, curvo: true });
    };
    for (const u of PILE) {
      rostro(u, FACCIA_S, -Math.PI / 2);       // a monte
      rostro(u, FACCIA_N, Math.PI / 2);        // a valle
    }
    // spalle: un quarto di rostro per angolo, la faccia dritta a filo della spalla (la carta curva così fino alla riva)
    rostro(SPALLA_O - R_ROSTRO, FACCIA_S, 0, Math.PI / 2);
    rostro(SPALLA_O - R_ROSTRO, FACCIA_N, Math.PI / 2, Math.PI / 2);
    rostro(SPALLA_E + R_ROSTRO, FACCIA_S, -Math.PI / 2, Math.PI / 2);
    rostro(SPALLA_E + R_ROSTRO, FACCIA_N, Math.PI, Math.PI / 2);
    // sotto le arcate delle teste il terreno del DTM sale a pendio fino alla spalla: lo copre una scarpa di pietra
    for (const [s, verso] of [[SPALLA_O, 1], [SPALLA_E, -1]]) {
      let lungo = 0.5;
      while (lungo < 9 && t.quota(...P(s + verso * lungo, MEZZO_V)) > acqua + 0.12) lungo += 0.5;
      const hS = Math.max(...[FACCIA_S, MEZZO_V, FACCIA_N].map((v) => t.quota(...P(s, v)))) - acqua + 0.15;
      if (hS < 0.3) continue;
      const a = s, b = s + verso * lungo, h0 = acqua - 0.3, h1 = acqua + hS;
      // prisma a triangolo: alto contro la spalla, a filo dell'acqua dove il terreno finisce
      const pr = new THREE.Shape(v2([[a, h0], [b, h0], [a, h1]]));
      nelPonte(new THREE.ExtrudeGeometry(pr, { depth: W - 0.1, bevelEnabled: false }).translate(0, 0, -FACCIA_N + 0.05), PIETRA_BASSA, { conci: 0.5 });
    }

    // ---------- cornice sotto la strada, su tutte e due le facce, per tutta la lunghezza
    for (const [v, s] of [[FACCIA_S, -1], [FACCIA_N, 1]]) {
      cassa(uO, uE, v - s * 0.3, v + s * 0.15, zp - 1.05, zp - 0.7, CORNICE);                  // modanatura
      cassa(uO, uE, v - s * 0.3, v + s * 0.35, zp - 0.7, zp - 0.05, CORNICE);                  // cornicione
    }

    // ---------- strada: carreggiata di cubetti, marciapiedi rialzati, cordoli
    const cS = FACCIA_S + BASE_PARAPETTO + MARCIAPIEDE, cN = FACCIA_N - BASE_PARAPETTO - MARCIAPIEDE;
    cassa(uO, uE, cS, cN, zp - 0.12, zp + 0.03, SELCIATO);
    cassa(uO, uE, FACCIA_S + BASE_PARAPETTO - 0.02, cS - 0.2, zp - 0.12, zp + 0.18, MARCIAPIEDI);
    cassa(uO, uE, cN + 0.2, FACCIA_N - BASE_PARAPETTO + 0.02, zp - 0.12, zp + 0.18, MARCIAPIEDI);
    cassa(uO, uE, cS - 0.2, cS, zp - 0.12, zp + 0.2, CORDOLO);
    cassa(uO, uE, cN, cN + 0.2, zp - 0.12, zp + 0.2, CORDOLO);

    // ---------- parapetto: zoccolo di pietra per tutto l'impalcato; ringhiera di ghisa (sbarre, montanti, corrimano) solo
    // sopra il fiume, tra due pilastrini di pietra a filo delle rive (sulle teste il ponte finisce nelle piazze)
    const zB = zp + 0.55, zC = zp + 1.35;
    const rA = SPALLA_O - R_ROSTRO - 1, rB = SPALLA_E + R_ROSTRO + 1, LR = rB - rA;
    const sbarre = [];
    const quad = (u0, u1, v, z0, z1) => sbarre.push(u0, z0, -v, u1, z0, -v, u1, z1, -v, u0, z0, -v, u1, z1, -v, u0, z1, -v);
    for (const [v, s] of [[FACCIA_S, 1], [FACCIA_N, -1]]) {
      cassa(uO, uE, s > 0 ? v - 0.05 : v - BASE_PARAPETTO, s > 0 ? v + BASE_PARAPETTO : v + 0.05, zp - 0.05, zB, PARAPETTO);
      const vr = v + s * BASE_PARAPETTO / 2;
      cassa(rA, rB, vr - 0.05, vr + 0.05, zC - 0.1, zC, GHISA);          // corrimano
      cassa(rA, rB, vr - 0.035, vr + 0.035, zB, zB + 0.08, GHISA);       // traverso basso
      const n = Math.round(LR / 0.6);
      for (let k = 1; k < n; k++) { const u = rA + (k * LR) / n; quad(u - 0.06, u + 0.06, vr, zB, zC); }
      const m = Math.round(LR / 6.1);
      for (let k = 1; k < m; k++) {
        const u = rA + (k * LR) / m;
        cassa(u - 0.1, u + 0.1, vr - 0.1, vr + 0.1, zB, zC + 0.12, GHISA);
      }
      for (const u of [rA, rB]) cassa(u - 0.3, u + 0.3, vr - 0.3, vr + 0.3, zp - 0.05, zC + 0.3, PARAPETTO); // pilastrini
    }
    nelPonte(triangoli(sbarre), GHISA);

    // ---------- lampioni a pastorale: uno sopra ogni pila, sui due lati; il braccio va verso la strada
    for (const u of PILE) {
      for (const [v, s] of [[FACCIA_S, 1], [FACCIA_N, -1]]) {
        const vr = v + s * BASE_PARAPETTO / 2;
        const [x, y] = P(u, vr);
        metti(tornio([[0.3, 0], [0.3, 0.5], [0.2, 0.75], [0.13, 1.4], [0.11, 8], [0.001, 8.05]], 6), GHISA, x, y, zB, 0, LISCIO);
        // braccio: sale, piega verso la strada e scende un poco (tre pezzi)
        const z8 = zB + 8;
        cassa(u - 0.07, u + 0.07, vr + s * 0.0 - 0.07, vr + s * 0.0 + 0.07, z8 - 0.1, z8 + 0.45, GHISA);
        cassa(u - 0.07, u + 0.07, Math.min(vr, vr + s * 1.15), Math.max(vr, vr + s * 1.15), z8 + 0.35, z8 + 0.5, GHISA);
        cassa(u - 0.06, u + 0.06, vr + s * 1.15 - 0.06, vr + s * 1.15 + 0.06, z8 - 0.05, z8 + 0.45, GHISA);
        // lanterna appesa: corpo chiaro, tetto scuro
        const [lx, ly] = P(u, vr + s * 1.15);
        metti(tornio([[0.12, 0], [0.24, 0.15], [0.24, 0.55], [0.3, 0.6], [0.001, 0.85]], 6), VETRO_LUCE, lx, ly, z8 - 0.9, 0, LISCIO);
        metti(tornio([[0.31, 0], [0.001, 0.3]], 6), GHISA, lx, ly, z8 - 0.32, 0, LISCIO);
      }
    }
  },
};
