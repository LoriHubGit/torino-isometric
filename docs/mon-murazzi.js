// Murazzi del Po: il muraglione con le arcate lungo la riva ovest del Po, ai due lati del Ponte Vittorio Emanuele I.
// Costruiti il 13/11/2026. Tratto a sud del ponte (oggi via Murazzi del Po Gipo Farassino) e tratto a nord (Fred Buscaglione).
//
// COSA C'È: il muro a bugnato con una fila di arcate a tutto sesto che hanno profondità vera (vani di 1,6 m con il fondo
// scuro), una finestrella sopra ogni arcata, cornice e balaustra in cima, la banchina bassa lungo l'acqua larga come nella
// carta, in cima al muro il marciapiede del Lungo Po (Diaz a sud, Cadorna a nord) con il suo cordolo, e vicino al ponte
// le due rampe che scendono dalla testa del ponte alla banchina, con il loro parapetto.
//
// IL TERRENO SOTTO LA BANCHINA (13/11/2026, scelta del coordinatore): il DTM della Regione (celle da 5 m) non vede il muro
// verticale e fa un pendio largo circa 15 m dalla strada all'acqua, proprio sopra la banchina. Per questo main.js chiama le
// due funzioni qui sotto: abbassaBanchina() abbassa le celle del DTM della banchina alla sua quota (così quota() è giusta
// per binari, cordoli e paline) e abbassaBanchinaRete() abbassa i vertici del terreno disegnato da 3,6 m dentro il muro fino
// all'acqua (con celle da 5 m il gradino tra strada e banchina non può essere verticale: il pezzo in pendio resta dietro
// il muro, sotto il marciapiede). Il marciapiede in cima va avanti fin dove il terreno torna alla quota della strada:
// a volte copre anche un pezzo della carreggiata del Lungo Po, che qui è disegnato del colore dell'asfalto.
//
// MISURE (verificato = fonte controllata il 13/11/2026; dedotto = calcolato da fatti; stima = a occhio dalle foto)
// - Storia: primo tratto 1833-1835 su progetto di Carlo Bernardo Mosca (variante del progetto di La Ramée Pertinchamp del
//   1808-1809), secondo tratto 1872-1877 lungo il Lungo Po Cadorna; facciata a bugnato; i tratti a nord e a sud del ponte
//   intitolati a Fred Buscaglione e Gipo Farassino (verificato: it.wikipedia "Murazzi del Po", 13/11/2026).
// - Dove: riva ovest; nella carta la riga del muro (bordo del marciapiede del Lungo Po verso il fiume) è a 87 m dal centro
//   del ponte a sud e da 86 a 85 m a nord; la banchina (striscia senza classe nella carta) è larga 8,5 m (verificato: carta
//   tecnica). Le passeggiate "Via Murazzi del Po ..." di OpenStreetMap corrono su quella striscia (verificato: file OSM).
//   Il fronte delle arcate sta 1,6 m davanti a quella riga (dedotto: così il fondo dei vani è sulla riga, dove il terreno
//   abbassato è sicuramente sotto la banchina); la banchina davanti resta fino al bordo dell'acqua della carta.
// - Quote: strada in cima dal DTM, 12,0-12,7 m sopra il punto più basso della mappa (dedotto); acqua 1,9 m (DTM); banchina
//   1,8 m sopra l'acqua (stima: foto e DTM, dove la banchina è larga il DTM la vede a 3,0-3,8 m). Muro dalla banchina alla
//   cima circa 8,8 m (stima dalla foto Commons "Torino_Lungo_Po_1.jpg", in proporzione a un furgone): torna con le quote.
// - Arcate larghe 2,6 m, alte 4,2 m, una ogni 4,7 m circa; finestrelle 1 x 1 m sopra le arcate; vani profondi 1,6 m (il vero
//   vano è una rimessa molto più profonda: qui basta che si veda il buio); balaustra alta 95 cm; marciapiede in cima largo
//   3 m (carta) (stima dalle foto "Torino_Lungo_Po_1.jpg" e "Torino_Murazzi_del_Po_(52733054653).jpg").
// - Rampe vicino al ponte: dalla testa del ponte alla banchina in 38 m (dedotto: carta, "strada" lungo il muro fino a circa
//   40 m dal ponte, e OpenStreetMap, "incline down").
// - Estensione: dal ponte a 250 m verso sud e a 160 m verso nord (dedotto: fin dove la carta ha la banchina stretta lungo il
//   muro; più a nord c'è la spiaggia). Le arcate cominciano a 42 m dal ponte, dopo le rampe (stima dalla foto "Lungo Po 1").
// - Non fatti: lo scalone doppio a circa 220 m a sud del ponte (OpenStreetMap: scale), i lampioni, i dehors, le insegne.
// - Colori: pietra grigio-beige, fondo dei vani molto scuro (la facciata guarda a sud-est e sta sempre in ombra).
import { daAzimut } from './mon-comuni.js';

// stesso sistema del ponte (web/mon-ponte.js): U attraverso il fiume (verso la Gran Madre), V lungo la riva (verso valle)
const CENTRO = [1548.0, 616.8];
const ASSE = daAzimut(133.32);
const U = [Math.cos(ASSE), Math.sin(ASSE)], V = [-U[1], U[0]];
const P = (u, v) => [CENTRO[0] + U[0] * u + V[0] * v, CENTRO[1] + U[1] * u + V[1] * v];
const UV = (x, y) => [(x - CENTRO[0]) * U[0] + (y - CENTRO[1]) * U[1], (x - CENTRO[0]) * V[0] + (y - CENTRO[1]) * V[1]];
const FACCIA_S = -6.12, FACCIA_N = 6.78;   // facce del ponte (mon-ponte.js)
const MEZZO_V = (FACCIA_S + FACCIA_N) / 2;
const SUD = -250, NORD = 160;              // fin dove arrivano i due tratti (v)
const LARGA = 8.5;                         // banchina nella carta, dalla riga del muro all'acqua
const PROF = 1.6;                          // profondità dei vani
const MARCIAPIEDE = 3;                     // marciapiede in cima al muro (carta)
const DENTRO = 3.6;                        // fin dove si abbassano i vertici del terreno dietro la riga del muro
const ARCO_L = 2.6, ARCO_IMPOSTA = 2.9, PASSO = 4.7;
const INIZIO_ARCATE = 42, FINE_RAMPA = 38;

// riga del muro nella carta (bordo del marciapiede del Lungo Po verso il fiume)
const rigaMuro = (v) => (v < 0 ? -87 : -86 + 0.01 * (v - 40));
const nelTratto = (v, margine = 0) => (v <= FACCIA_S - margine && v >= SUD) || (v >= FACCIA_N + margine && v <= NORD);
const dalPonte = (v) => (v < 0 ? FACCIA_S - v : v - FACCIA_N);
// acqua, banchina e strada del ponte, dal terreno (q in metri u, v); la strada del ponte come misurePonte() di mon-ponte.js
function quote(q) {
  const acqua = Math.min(q(-62, MEZZO_V), q(-31, MEZZO_V), q(0, MEZZO_V));
  return { acqua, Q: acqua + 1.8, zp: Math.min(q(-95, MEZZO_V), q(95, MEZZO_V)) - 0.1 };
}
// quota della rampa (o della banchina) a d metri dal ponte
const rampa = (d, { Q, zp }) => (d >= FINE_RAMPA ? Q : zp - 0.05 - ((zp - 0.05 - Q) * Math.max(0, d)) / FINE_RAMPA);
// riquadro della zona, in metri dall'angolo sud-ovest
const angoli = [P(-110, SUD - 5), P(-110, NORD + 5), P(-55, SUD - 5), P(-55, NORD + 5)];
const RIQ = [Math.min(...angoli.map((p) => p[0])), Math.max(...angoli.map((p) => p[0])), Math.min(...angoli.map((p) => p[1])), Math.max(...angoli.map((p) => p[1]))];
const fuori = (x, y) => x < RIQ[0] || x > RIQ[1] || y < RIQ[2] || y > RIQ[3];
const stato = { quote: null, inAcqua: null, rete: null };

// Chiamata da main.js subito dopo aver letto il terreno: abbassa le celle del DTM nella striscia tra il muro e l'acqua alla
// quota della banchina (vicino al ponte a quella della rampa) e, più in fuori, dove la carta dice acqua, al pelo dell'acqua.
// Le celle a meno di 5 m dalle facce del ponte non si toccano, così le misure del ponte (mon-ponte.js) non cambiano.
export function abbassaBanchina(dati, zMin) {
  const T = dati.terreno, L = dati.lato, C = T.cella;
  const quotaT = (x, y) => {
    const c = Math.min(T.w - 1.001, Math.max(0, x / C - 0.5)), r = Math.min(T.h - 1.001, Math.max(0, (L - y) / C - 0.5));
    const c0 = Math.floor(c), r0 = Math.floor(r), fc = c - c0, fr = r - r0, z = (a, b) => T.z[a * T.w + b];
    return (z(r0, c0) * (1 - fc) + z(r0, c0 + 1) * fc) * (1 - fr) + (z(r0 + 1, c0) * (1 - fc) + z(r0 + 1, c0 + 1) * fc) * fr - zMin;
  };
  const qt = quote((u, v) => quotaT(...P(u, v)));
  if (!(qt.zp > qt.acqua + 5)) return;
  const dentro = (a, x, y) => {
    let s = false;
    for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) {
      if ((a[i + 1] > y) !== (a[j + 1] > y) && x < a[i] + ((a[j] - a[i]) * (y - a[i + 1])) / (a[j + 1] - a[i + 1])) s = !s;
    }
    return s;
  };
  const acque = dati.suolo.filter((s) => s.t === 'acqua' && s.r[0].some((n, i) => (i % 2 ? n > RIQ[2] && n < RIQ[3] : n > RIQ[0] && n < RIQ[1])));
  stato.quote = qt;
  stato.inAcqua = (x, y) => acque.some((s) => dentro(s.r[0], x, y) && !s.r.slice(1).some((b) => dentro(b, x, y)));
  for (let r = 0; r < T.h; r++) {
    const y = L - (r + 0.5) * C;
    if (y < RIQ[2] || y > RIQ[3]) continue;
    for (let c = 0; c < T.w; c++) {
      const x = (c + 0.5) * C;
      if (x < RIQ[0] || x > RIQ[1]) continue;
      const [u, v] = UV(x, y);
      if (!nelTratto(v, 5)) continue;
      const m = rigaMuro(v);
      let z = null;
      if (u >= m + 0.5 && u <= m + LARGA) z = rampa(dalPonte(v), qt) - 0.1;
      else if (u > m + LARGA && u <= m + 20) z = stato.inAcqua(x, y) ? qt.acqua + 0.2 : qt.Q;
      const k = r * T.w + c;
      if (z !== null && T.z[k] > zMin + z) T.z[k] = zMin + z;
    }
  }
}

// Chiamata da main.js dopo aver dato le quote ai vertici del terreno: la stessa striscia, sui vertici (posizioni della scena:
// X = est - MEZZO, Z = MEZZO - nord). Dentro il muro si abbassa fino a 3,6 m dietro la riga: un triangolo del terreno è largo
// 3,5 m di traverso, così nessun triangolo in pendio arriva davanti al fondo dei vani.
export function abbassaBanchinaRete(pos, MEZZO) {
  if (!stato.quote) return;
  const qt = stato.quote, abbassati = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + MEZZO, y = MEZZO - pos.getZ(i);
    if (fuori(x, y)) continue;
    const [u, v] = UV(x, y);
    if (!nelTratto(v)) continue;
    const m = rigaMuro(v);
    let z = null;
    if (u >= m - DENTRO && u <= m + LARGA) z = rampa(dalPonte(v), qt) - 0.1;
    else if (u > m + LARGA && u <= m + 20) z = stato.inAcqua(x, y) ? qt.acqua + 0.2 : qt.Q;
    if (z !== null && pos.getY(i) > z) { pos.setY(i, z); abbassati[i] = 1; }
  }
  stato.rete = { pos, abbassati, L: 2 * MEZZO, n: Math.round(Math.sqrt(pos.count)) };
}

// il triangolo del terreno disegnato che contiene (x, y), come lo fa three.js (PlaneGeometry: triangoli a-b-d e b-c-d)
function triangolo(x, y) {
  const { L, n } = stato.rete, D = L / (n - 1);
  const fx = x / D, fy = (L - y) / D;
  const ix = Math.min(n - 2, Math.max(0, Math.floor(fx))), iy = Math.min(n - 2, Math.max(0, Math.floor(fy)));
  const ax = fx - ix, ay = fy - iy, i = (p, r) => p + r * n;
  return ax + ay <= 1 ? { k: [i(ix, iy), i(ix + 1, iy), i(ix, iy + 1)], w: [1 - ax - ay, ax, ay] }
    : { k: [i(ix + 1, iy + 1), i(ix, iy + 1), i(ix + 1, iy)], w: [ax + ay - 1, 1 - ax, 1 - ay] };
}
// quota del terreno disegnato, dopo l'abbassamento
function quotaRete(x, y) {
  const { k, w } = triangolo(x, y), pos = stato.rete.pos;
  return pos.getY(k[0]) * w[0] + pos.getY(k[1]) * w[1] + pos.getY(k[2]) * w[2];
}
// vero se il triangolo che contiene (x, y) ha un vertice abbassato (cioè lì il terreno scende verso la banchina)
const toccato = (x, y) => triangolo(x, y).k.some((k) => stato.rete.abbassati[k]);

const MURO = '#b9b1a2', CORNICE = '#ccc5b6', BALAUSTRA = '#d2cbbc', BANCHINA_C = '#a9a498', MARCIAPIEDE_C = '#b8b2a6',
  ASFALTO = '#5e5f6b', CORDOLO = '#d4cfc3', BUIO = '#2e2a27', VETRO = '#3b3e45';

export default {
  nome: 'Murazzi del Po',
  costruisci(t) {
    const { THREE, metti, quota, triangoli, LISCIO } = t;
    const q = (u, v) => quota(...P(u, v));
    const qt = quote(q);
    if (!(qt.zp > qt.acqua + 5)) return false;
    const { acqua, Q, zp } = qt;
    const SOTTO = acqua - 0.6;
    // terreno disegnato: quello vero se main.js l'ha abbassato, se no (banco di prova) quota()
    const terreno = (u, v) => (stato.rete ? quotaRete(...P(u, v)) : q(u, v));
    // fin dove arriva il marciapiede in cima: oltre il punto più in dentro in cui il terreno disegnato è ancora abbassato
    const bordo = (v) => {
      const m = rigaMuro(v);
      if (!stato.rete) return m - 7.6;
      let b = m - MARCIAPIEDE;
      for (let w = v - 10; w <= v + 10; w += 1) {
        if (!nelTratto(w)) continue;
        for (let u = rigaMuro(w) - 11; u < rigaMuro(w); u += 0.25) {
          if (toccato(...P(u, w))) { b = Math.min(b, u - 0.4 - (rigaMuro(w) - m)); break; }
        }
      }
      return b;
    };
    // quota della cima: la strada al bordo del marciapiede; vicino al ponte scende piano fino alla strada del ponte
    const cima = (v, b) => {
      const k = Math.min(1, dalPonte(v) / 25), s = k * k * (3 - 2 * k);
      return zp + (terreno(b, v) - zp) * s;
    };
    const v2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));
    // forma (x lungo il tratto, y = quota) tirata da z0 a z1 verso l'interno (z positivo = verso la strada)
    const tira = (pts, z0, z1, buchi = []) => {
      const s = new THREE.Shape(v2(pts));
      for (const b of buchi) s.holes.push(new THREE.Path(v2(b)));
      return new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0);
    };
    const arcata = (xc) => {
      const r = ARCO_L / 2, pts = [[xc - r, Q], [xc + r, Q], [xc + r, Q + ARCO_IMPOSTA]];
      for (let k = 1; k < 8; k++) { const a = (k / 8) * Math.PI; pts.push([xc + r * Math.cos(a), Q + ARCO_IMPOSTA + r * Math.sin(a)]); }
      pts.push([xc - r, Q + ARCO_IMPOSTA]);
      return pts;
    };
    const fronte = (v) => rigaMuro(v) + PROF;                       // faccia delle arcate
    const BAN = LARGA - PROF;                                       // banchina davanti alle arcate

    // due tratti, percorsi sempre allontanandosi verso sud (verso -V): così il fiume sta a sinistra e la strada a destra
    for (const [vPonte, vFine] of [[FACCIA_S, SUD], [FACCIA_N, NORD]]) {
      const sud = vFine < 0;
      // stazioni lungo la riva: il ponte, la fine della parte senza arcate, poi tratti di 4 arcate
      const lungo = Math.abs(vFine - vPonte) - INIZIO_ARCATE;
      const nTratti = Math.max(1, Math.round(lungo / (4 * PASSO)));
      const dd = [0, INIZIO_ARCATE];
      for (let k = 1; k <= nTratti; k++) dd.push(INIZIO_ARCATE + (k * lungo) / nTratti);
      const vDi = (d) => vPonte + (sud ? -d : d);
      const stazioni = dd.map((d) => {
        const v = vDi(d), b = bordo(v);
        return { d, v, u: fronte(v), b, z: cima(v, b) };
      });
      if (!sud) stazioni.reverse();                                 // il tratto nord si percorre dalla fine al ponte
      for (let k = 0; k + 1 < stazioni.length; k++) {
        const A = stazioni[k], B = stazioni[k + 1];
        const a = P(A.u, A.v), b = P(B.u, B.v);
        const Ls = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const qui = (geo, col, fin = LISCIO) => metti(geo, col, a[0], a[1], 0, ang, fin);
        const dA = A.d, dB = B.d;                                   // distanze dal ponte ai due capi
        const xD = (d) => ((d - dA) / (dB - dA)) * Ls;              // punto x del tratto a una distanza dal ponte
        const conArcate = Math.min(dA, dB) >= INIZIO_ARCATE - 0.01;
        const zA = A.z, zB = B.z;
        const zz = (x) => zA + ((zB - zA) * x) / Ls;
        const e0 = -0.08, e1 = Ls + 0.08;                           // i tratti si sovrappongono un poco: niente fessure
        // facciata con i vani delle arcate
        const buchi = [], centri = [];
        if (conArcate) {
          const n = Math.max(1, Math.round(Ls / PASSO));
          for (let i = 0; i < n; i++) { const xc = ((i + 0.5) * Ls) / n; centri.push(xc); buchi.push(arcata(xc)); }
        }
        qui(tira([[e0, SOTTO], [e1, SOTTO], [e1, zz(e1) - 0.35], [e0, zz(e0) - 0.35]], 0, PROF, buchi), MURO, { conci: 0.6 });
        // fondo scuro dei vani
        if (conArcate) qui(tira([[0.05, Q - 0.05], [Ls - 0.05, Q - 0.05], [Ls - 0.05, Q + 4.3], [0.05, Q + 4.3]], PROF - 0.01, PROF + 0.04), BUIO);
        // in cima: marciapiede (3 m, come nella carta), poi, se il terreno lo chiede, un pezzo di carreggiata color asfalto.
        // I bordi sono gli stessi punti per i tratti vicini: niente fessure.
        {
          const nx = Math.sin(ang), ny = -Math.cos(ang);           // verso la strada (a destra del tratto)
          const F0 = [a[0] + nx * (PROF + 0.04), a[1] + ny * (PROF + 0.04)], F1 = [b[0] + nx * (PROF + 0.04), b[1] + ny * (PROF + 0.04)];
          const K0 = P(rigaMuro(A.v) - MARCIAPIEDE, A.v), K1 = P(rigaMuro(B.v) - MARCIAPIEDE, B.v);
          const S0 = P(Math.min(A.b, rigaMuro(A.v) - MARCIAPIEDE), A.v), S1 = P(Math.min(B.b, rigaMuro(B.v) - MARCIAPIEDE), B.v);
          const V3 = (p, h) => [p[0] - a[0], h, a[1] - p[1]];       // nel sistema di metti con angolo 0: x = est, z = sud
          const quad = (lista, p, r, s, w) => lista.push(...p, ...r, ...s, ...p, ...s, ...w);
          const piano = [], strada = [];
          quad(piano, V3(F0, zA), V3(K0, zA), V3(K1, zB), V3(F1, zB));                 // marciapiede
          quad(piano, V3(F0, SOTTO), V3(F1, SOTTO), V3(F1, zB), V3(F0, zA));           // davanti (dietro la facciata)
          quad(strada, V3(K0, zA), V3(S0, zA), V3(S1, zB), V3(K1, zB));                // carreggiata coperta
          // fianchi: si vedono solo ai capi dei due tratti
          quad(piano, V3(S0, SOTTO), V3(F0, SOTTO), V3(F0, zA), V3(S0, zA));
          quad(piano, V3(F1, SOTTO), V3(S1, SOTTO), V3(S1, zB), V3(F1, zB));
          metti(triangoli(piano), MARCIAPIEDE_C, a[0], a[1], 0, 0, { conci: 0.6 });
          metti(triangoli(strada), ASFALTO, a[0], a[1], 0, 0);
          // cordolo chiaro tra marciapiede e carreggiata
          qui(tira([[e0, zz(e0)], [e1, zz(e1)], [e1, zz(e1) + 0.06], [e0, zz(e0) + 0.06]], PROF + MARCIAPIEDE - 0.12, PROF + MARCIAPIEDE + 0.08), CORDOLO);
        }
        // cornice in cima e balaustra; vicino al ponte la balaustra comincia a 14 m, dove la rampa scende sotto la cima
        qui(tira([[e0, zz(e0) - 0.4], [e1, zz(e1) - 0.4], [e1, zz(e1) + 0.02], [e0, zz(e0) + 0.02]], -0.3, PROF + 0.4), CORNICE);
        let b0 = 0, b1 = Ls;
        if (!conArcate) { if (dA < dB) b0 = xD(14); else b1 = xD(14); }
        b0 = Math.max(0, b0); b1 = Math.min(Ls, b1);
        if (b1 - b0 > 0.5) qui(tira([[b0, zz(b0)], [b1, zz(b1)], [b1, zz(b1) + 0.95], [b0, zz(b0) + 0.95]], 0, 0.45), BALAUSTRA);
        if (conArcate) {
          // finestrelle sopra le arcate: vetro scuro con la cornice chiara, appena davanti al muro
          const vetri = [], telai = [];
          const quadro = (lista, x0, x1, y0, y1, z) => lista.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z);
          for (const xc of centri) {
            quadro(telai, xc - 0.7, xc + 0.7, Q + 5.1, Q + 6.5, -0.03);
            quadro(vetri, xc - 0.5, xc + 0.5, Q + 5.3, Q + 6.3, -0.06);
          }
          qui(triangoli(telai), CORNICE);
          qui(triangoli(vetri), VETRO);
          // banchina lungo l'acqua, fino al bordo dell'acqua della carta
          qui(tira([[e0, SOTTO], [e1, SOTTO], [e1, Q], [e0, Q]], -BAN, 0), BANCHINA_C, { conci: 0.5 });
        } else {
          // rampa: dalla testa del ponte giù fino alla banchina, poi piana fino all'inizio delle arcate
          const xc = xD(0), xf = xD(FINE_RAMPA), xe = dA < dB ? e1 : e0;
          const zc = rampa(0, qt);
          const prof = dA < dB
            ? [[xc, SOTTO], [xe, SOTTO], [xe, Q], [xf, Q], [xc, zc]]
            : [[xe, SOTTO], [xc, SOTTO], [xc, zc], [xf, Q], [xe, Q]];
          qui(tira(prof, -BAN, 0), BANCHINA_C, { conci: 0.5 });
          // parapetto della rampa, verso il fiume
          const par = prof.filter(([, y]) => y > SOTTO);
          qui(tira([...par, ...par.map(([x, y]) => [x, y + 0.9]).reverse()], -BAN, -BAN + 0.35), BALAUSTRA);
        }
      }
    }
  },
};
