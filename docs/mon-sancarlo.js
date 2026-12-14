// Chiese gemelle di Piazza San Carlo: San Carlo Borromeo (a ovest, chiesa del 1619, facciata del 1834-1836 di Ferdinando
// Caronesi) e Santa Cristina (a est, facciata del 1715-1718 di Filippo Juvarra), ai due lati dell'imbocco di Via Roma.
// Rifatte a mano il 14/11/2026: prima erano solo i pezzi della carta ricolorati, con una cupoletta (voce 9 di monumenti-dati.js).
//
// COSA SI COSTRUISCE: i sette pezzi della carta, nascosti e rifatti.
//  San Carlo: corpo con il nome "S.CARLO BORROMEO", striscia alta a ovest (con il tetto verde nella foto aerea), striscia bassa
//    lungo Via Roma, campanile in fondo all'angolo verso Via Roma. Santa Cristina: corpo "S. CRISTINA", striscia bassa lungo Via Roma,
//    pezzetto basso nell'angolo nord-est.
//  Per ognuna: la facciata di pietra a due ordini (colonne, portale, finestra ovale, frontone, statue; a Santa Cristina anche le
//  quattro statue sui lati e i "candelabri" sul frontone), il corpo intonacato, il tetto a padiglione sulla navata.
//
// MISURE (fonti in ricerca/misure/sancarlo.md)
// Verificate (carta tecnica del Comune, web/data/area.json, letta il 14/11/2026): piante; gronde 18,5 m (San Carlo), 19,4 m
//   (Santa Cristina), 20,2 m (striscia ovest di San Carlo), 12,3 e 12,0 m (strisce su Via Roma), 8,7 m (pezzetto), 28,4 m
//   (campanile); facciate larghe 19,9 m (San Carlo) e 16 m (Santa Cristina), con la parte centrale che sporge di 2,2 m.
//   Il campanile sta in fondo a San Carlo, sull'angolo verso Via Roma: lo dicono la carta, la foto aerea 2023 (la sua ombra
//   lunga sul tetto) e la foto "Torino, chiesa di San Carlo 02" (Commons), dove sale accanto al fianco su Via Roma.
// Dedotte (foto Commons "Torino, chiese di Santa Cristina e San Carlo Borromeo (01)", "Torino Chiesa di Santa Cristina Esterno
//   Facciata 1", "Torino, chiesa di San Carlo 01" e "02"; foto aerea 2023): otto colonne nel primo ordine e quattro nel secondo,
//   finestra ovale al centro, frontone con statue (San Carlo) o con i candelabri (Santa Cristina), colonne grigio-azzurre a Santa
//   Cristina; tetti di coppi a falde sulla navata, terrazza grigia sulla striscia di San Carlo lungo Via Roma, tetto verde sulla
//   striscia ovest.
// Stima (a occhio dalle foto, scala presa sulla larghezza della facciata della carta): tutte le quote delle facciate, posizione di
//   colonne e statue, altezza dei corpi bassi dietro le campate laterali (12,5 m: nelle foto lì dietro c'è il cielo), pendenza dei
//   tetti, tutta la parte del campanile sopra la gronda (piano ottagonale, cupoletta di piombo, lanterna), fianchi e retro.
import { suolo, gronda } from './mon-comuni.js';

const INTONACO = '#cdc4b2', INTONACO_SC = '#bdb4a2', COPPI = '#9c624c', TERRAZZA = '#aaa59b', VERDE_TETTO = '#7aa287',
  TORRE = '#e2dccd', TORRE_CH = '#efe9dc', PIOMBO = '#69737d', LEGNO = '#5a4232', BUIO = '#3a3538', VETRO = '#333b48',
  FERRO = '#2e2f33', OROLOGIO = '#efece4';
// pietre delle due facciate: [muro, chiara (cornici), base, colonne, statue]
const SAN_CARLO = ['#c9c4b9', '#dcd8ce', '#a9a397', '#cfcabf', '#dedad0'];
const SANTA_CRISTINA = ['#d5d1c7', '#e4e0d6', '#aca69a', '#8f969b', '#e2ded4'];

export default {
  nome: 'Chiese gemelle di Piazza San Carlo',
  costruisci(t) {
    const { pezzoVicino, anello, giro, nascosti, lato, poligono, cornice, sagoma, archetto, rettangolo, disco, finestra,
      blocco, metti, tornio, colonna, padiglione, LISCIO } = t;

    // un pezzo della carta, preso per posizione e controllato (tipo e altezza), mai per numero
    const prendi = (x, y, prova) => { const p = pezzoVicino(x, y); return p && p.d < 2 && prova(p.e) ? p : null; };
    const alto = (e, h) => Math.abs(e.g - e.b - h) < 2.5;
    const vicino = (punti, x, y) => punti.reduce((m, p) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(m[0] - x, m[1] - y) ? p : m));
    const lontano = (p, x, y) => Math.hypot(p[0] - x, p[1] - y) > 1.5;
    // anello senza punti doppi (dopo il taglio della facciata due punti possono cadere nello stesso posto)
    const pulito = (pts) => pts.filter((p, k) => Math.hypot(p[0] - pts[(k + 1) % pts.length][0], p[1] - pts[(k + 1) % pts.length][1]) > 0.05);
    // i lati con il muro esterno secondo la carta (w = '1'), nel verso giusto (il fuori a destra)
    const muriEsterni = (e) => {
      const p = anello(e);
      let area = 0;
      p.forEach((q, k) => { const r = p[(k + 1) % p.length]; area += q[0] * r[1] - r[0] * q[1]; });
      const out = [];
      p.forEach((q, k) => { const r = p[(k + 1) % p.length]; if (e.w[0][k] === '1') out.push(area > 0 ? lato(q, r) : lato(r, q)); });
      return out;
    };
    const finestrone = (l, s, z, larga, alta, telaio) => {
      sagoma(l, s, z - 0.25, archetto(larga + 0.5, alta + 0.5), { col: telaio, d: 0.05, sp: 0.06 });
      sagoma(l, s, z, archetto(larga, alta), { col: VETRO, d: 0.12 });
    };

    // =====================================================================================================
    // LA FACCIATA DI PIETRA A DUE ORDINI (comune alle due chiese, con le misure di ognuna in K)
    // F = la retta della facciata, dall'angolo est verso ovest; s lungo la facciata, d in fuori (verso la piazza).
    function facciata(F, z0, K) {
      const { L, cc, hc, hm, D0, D1, D2, Q1, Q2, QT, sup, ped, col1, col2, r1, r2, ovale, pietre } = K;
      const [PI, PIC, PIS, COL, STAT] = pietre;
      const lastra = (s0, s1, z, h, d0, d1, col, fin = LISCIO) => {
        const [x, y] = F.p((s0 + s1) / 2, (d0 + d1) / 2);
        blocco(x, y, z, { lu: s1 - s0, h, lv: d1 - d0, ang: F.ang, col, fin });
      };
      const prof = (s) => (Math.abs(s - cc) < hc ? D2 : Math.abs(s - cc) < hm ? D1 : D0);
      // la pianta della carta: angoli quasi a filo (D0), campate di mezzo che sporgono (D1), parte centrale che sporge di più (D2)
      const zone = [[0, cc - hm, D0], [cc - hm, cc - hc, D1], [cc - hc, cc + hc, D2], [cc + hc, cc + hm, D1], [cc + hm, L, D0]];

      // ---------- primo ordine: muro, zoccolo, trabeazione
      for (const [s0, s1, D] of zone) {
        lastra(s0, s1, z0 - 1.5, Q1 + 1.5, -0.4, D, PI, { conci: 0.9 });
        lastra(s0 - 0.05, s1 + 0.05, z0 - 1.5, 2.4, -0.4, D + 0.25, PIS);
        lastra(s0 - 0.1, s1 + 0.1, z0 + Q1 - 1.6, 0.7, -0.4, D + 0.3, PIC);
        lastra(s0 - 0.1, s1 + 0.1, z0 + Q1 - 0.9, 0.5, -0.4, D + 0.2, PI);
        lastra(s0 - 0.3, s1 + 0.3, z0 + Q1 - 0.4, 0.4, -0.4, D + 0.65, PIC);
      }
      // colonne su piedistalli, con il capitello largo
      const zC = z0 + 1.8, hC = Q1 - 1.6 - 1.8;
      for (const o of col1) {
        const s = cc + o, D = prof(s);
        lastra(s - 0.62, s + 0.62, z0 + 0.9, 0.9, D, D + 1.15, PIS);
        const [x, y] = F.p(s, D + 0.55);
        colonna(x, y, zC, { r: r1, h: hC - 0.6, col: COL, lati: 8 });
        metti(tornio([[r1, 0], [r1 * 1.45, 0.4], [r1 * 1.75, 0.6], [0.001, 0.6]], 8), PIC, x, y, zC + hC - 0.6, 0, LISCIO);
      }
      // portale: cornice, porta di legno, frontoncino
      sagoma(F, cc, z0 + 0.9, rettangolo(3.4, 6.3), { col: PIC, d: D2, sp: 0.15 });
      sagoma(F, cc, z0 + 0.9, rettangolo(2.5, 5.5), { col: LEGNO, d: D2 + 0.2 });
      sagoma(F, cc, z0 + 0.9, rettangolo(0.06, 5.5), { col: '#3e2a1f', d: D2 + 0.21 });
      sagoma(F, cc, z0 + 7.3, [[-2.1, 0], [2.1, 0], [0, 0.95]], { col: PIC, d: D2, sp: 0.4 });
      // nicchie nelle campate di mezzo, con un riquadro sopra
      for (const k of [-1, 1]) {
        const s = cc + k * (hc + hm) / 2;
        sagoma(F, s, z0 + 3.0, archetto(1.35, 3.2), { col: PIS, d: D1 + 0.02 });
        sagoma(F, s, z0 + 6.9, rettangolo(1.35, 1.3), { col: PIC, d: D1 + 0.02, sp: 0.08 });
      }

      // ---------- secondo ordine (più stretto): plinto, muro, colonne, finestra ovale, trabeazione
      const QS = Q1 + 1.1;
      const zoneSu = zone.map(([a, b, D]) => [Math.max(a, cc - sup), Math.min(b, cc + sup), D]).filter(([a, b]) => b - a > 0.05);
      for (const [s0, s1, D] of zoneSu) {
        lastra(s0, s1, z0 + Q1, Q2 - Q1, -0.4, D - 0.2, PI, { conci: 0.9 });
        lastra(s0, s1, z0 + Q1, 1.1, -0.4, D, PIS);
        lastra(s0 - 0.1, s1 + 0.1, z0 + Q2 - 1.3, 0.6, -0.4, D + 0.1, PIC);
        lastra(s0 - 0.35, s1 + 0.35, z0 + Q2 - 0.5, 0.5, -0.4, D + 0.5, PIC);
      }
      for (const o of col2) {
        const s = cc + o, D = prof(s) - 0.2;
        const [x, y] = F.p(s, D + 0.45);
        colonna(x, y, z0 + QS, { r: r2, h: Q2 - 1.3 - QS - 0.5, col: COL, lati: 8 });
        metti(tornio([[r2, 0], [r2 * 1.45, 0.35], [r2 * 1.75, 0.5], [0.001, 0.5]], 8), PIC, x, y, z0 + Q2 - 1.8, 0, LISCIO);
      }
      {
        const [wo, ho] = ovale, zo = z0 + (QS + Q2 - 1.3) / 2, dO = D2 - 0.2;
        const ellisse = (a, b) => { const p = []; for (let k = 0; k < 16; k++) { const q = (k / 16) * 2 * Math.PI; p.push([a * Math.cos(q), b * Math.sin(q)]); } return p; };
        sagoma(F, cc, zo, ellisse(wo / 2 + 0.4, ho / 2 + 0.4), { col: PIC, d: dO, sp: 0.2 });
        sagoma(F, cc, zo, ellisse(wo / 2, ho / 2), { col: VETRO, d: dO + 0.22 });
        sagoma(F, cc, zo - ho / 2, rettangolo(0.07, ho), { col: '#7b838c', d: dO + 0.23 });
        sagoma(F, cc, zo, rettangolo(wo, 0.07), { col: '#7b838c', d: dO + 0.23 });
        sagoma(F, cc, zo + ho / 2 + 0.5, rettangolo(1.6, 0.9), { col: PIC, d: dO, sp: 0.3 });   // cartiglio sopra la finestra
      }
      // volute ai lati del secondo ordine: raccordano il secondo ordine con le campate più basse
      for (const k of [-1, 1]) {
        const w = 2.2, hv = 2.5, pts = [[0, 0]];
        for (let j = 0; j <= 6; j++) { const q = (j / 6) * (Math.PI / 2); pts.push([k * w * Math.cos(q), hv * Math.sin(q)]); }
        sagoma(F, cc + k * sup, z0 + Q1, pts, { col: PIC, d: -0.4, sp: D1 + 0.3 });
      }

      // ---------- frontone: timpano, cornice, rilievo
      const Ht = QT - Q2, dF = D2 - 0.2;
      sagoma(F, cc, z0 + Q2, [[-ped + 0.4, 0], [ped - 0.4, 0], [0, Ht - 0.4]], { col: PI, d: -0.4, sp: dF + 0.4 });
      sagoma(F, cc, z0 + Q2 - 0.05, [[-ped, 0], [0, Ht], [ped, 0], [ped - 0.8, 0], [0, Ht - 0.6], [-ped + 0.8, 0]], { col: PIC, d: -0.3, sp: dF + 0.8 });
      sagoma(F, cc, z0 + Q2 + 0.35, [[-1.3, 0], [1.3, 0], [0.9, 0.7], [-0.9, 0.7]], { col: PIC, d: dF + 0.1, sp: 0.15 });

      // statue (forma semplice: corpo, testa)
      const statua = (s, d, z, k = 1) => {
        const [x, y] = F.p(s, d);
        metti(tornio([[0.45 * k, 0], [0.4 * k, 0.6 * k], [0.32 * k, 1.4 * k], [0.4 * k, 2.1 * k], [0.18 * k, 2.35 * k], [0.001, 2.35 * k]], 6), STAT, x, y, z, 0, LISCIO);
        metti(tornio([[0.12 * k, 0], [0.22 * k, 0.14 * k], [0.2 * k, 0.38 * k], [0.001, 0.5 * k]], 6), STAT, x, y, z + 2.35 * k, 0, LISCIO);
      };
      const croce = (s, d, z) => {
        const [x, y] = F.p(s, d);
        blocco(x, y, z, { lu: 0.16, h: 2.0, lv: 0.16, ang: F.ang, col: FERRO });
        blocco(x, y, z + 1.3, { lu: 1.0, h: 0.14, lv: 0.16, ang: F.ang, col: FERRO });
      };
      return { lastra, prof, statua, croce, dF, Ht };
    }

    // =====================================================================================================
    // IL CORPO DIETRO LA FACCIATA. Taglio: tutto quello che nella carta sta davanti alla retta della facciata lo fa la facciata.
    function corpo(e, E, A, z0, zBasso) {
      const pts = pulito(giro(anello(e)).map((p) => {
        const d = (p[0] - E[0]) * A[0] + (p[1] - E[1]) * A[1];
        return d > -0.2 ? [p[0] - A[0] * (d + 0.2), p[1] - A[1] * (d + 0.2)] : p;
      }));
      poligono(pts, z0 - 1.5, zBasso - (z0 - 1.5), INTONACO, LISCIO);
      cornice(pts, z0 - 1.5, 2.2, 0.08, INTONACO_SC);
      cornice(pts, zBasso - 0.5, 0.5, 0.25, INTONACO_SC);
      poligono(pts, zBasso, 0.04, TERRAZZA, LISCIO);
      return pts;
    }
    // la navata: rettangolo tra s0 e s1 (lungo la facciata) e da d = dietro a d = -0,2, alto fino alla gronda della carta,
    // con il tetto a padiglione di coppi (falde basse: nelle foto il tetto non si vede sopra il frontone)
    function navata(P, A, s0, s1, dietro, z0, zG, hTetto) {
      const rett = giro([P(s0, -0.2), P(s1, -0.2), P(s1, dietro), P(s0, dietro)]);
      poligono(rett, z0 + 10, zG - z0 - 10, INTONACO, LISCIO);
      cornice(rett, zG - 0.7, 0.35, 0.2, INTONACO_SC);
      cornice(rett, zG - 0.35, 0.35, 0.45, INTONACO_SC);
      const [cx, cy] = P((s0 + s1) / 2, (dietro - 0.2) / 2);
      padiglione(cx, cy, zG, { lu: -0.2 - dietro + 0.8, lv: s1 - s0 + 0.8, h: hTetto, col: COPPI, ang: Math.atan2(A[1], A[0]) });
      return rett;
    }
    // una striscia bassa della carta (cappelle, sagrestie): intonaco, cornice, terrazza o tetto verde
    function striscia(e, E, A, z0, colTetto) {
      const zg = gronda(t, e);
      const pts = pulito(giro(anello(e)).map((p) => {
        const d = (p[0] - E[0]) * A[0] + (p[1] - E[1]) * A[1];
        return d > -0.2 ? [p[0] - A[0] * (d + 0.2), p[1] - A[1] * (d + 0.2)] : p;
      }));
      poligono(pts, z0 - 1.5, zg - (z0 - 1.5), INTONACO, LISCIO);
      cornice(pts, z0 - 1.5, 2.2, 0.08, INTONACO_SC);
      cornice(pts, zg - 0.5, 0.5, 0.3, INTONACO_SC);
      poligono(pts, zg, 0.05, colTetto, LISCIO);
      return zg;
    }
    // finestre ad arco sui muri esterni dei fianchi (non sulla facciata): una ogni "passo" metri, alla quota z
    function finestreFianchi(e, E, A, z, passo, larga, alta) {
      for (const l of muriEsterni(e)) {
        const [mx, my] = l.p(l.len / 2);
        if ((mx - E[0]) * A[0] + (my - E[1]) * A[1] > -2 || l.len < 3.5) continue;
        if (Math.abs(l.nx * A[0] + l.ny * A[1]) > 0.7) continue;                  // solo i fianchi lunghi
        const n = Math.max(1, Math.floor(l.len / passo));
        for (let k = 0; k < n; k++) finestrone(l, (l.len * (k + 0.5)) / n, z, larga, alta, INTONACO_SC);
      }
    }

    let fatto = false;

    // =====================================================================================================
    // SAN CARLO (a ovest di Via Roma)
    const sc = prendi(321.5, 1041.0, (e) => /CARLO/i.test(e.n || '') && alto(e, 18.5));
    const scO = prendi(306.6, 1029.1, (e) => e.d === 'chiesa' && alto(e, 20.2));
    const scE = prendi(324.5, 1027.6, (e) => e.d === 'chiesa' && alto(e, 12.3));
    const camp = prendi(315.6, 1014.3, (e) => e.d === 'campanile' && alto(e, 28.4));
    const pSC = sc ? anello(sc.e) : null;
    const E1 = pSC && vicino(pSC, 333.8, 1042.6), a1 = pSC && vicino(pSC, 303.3, 1018.3), b1 = pSC && vicino(pSC, 313.6, 1037.9);
    if (sc && scO && scE && camp && !lontano(E1, 333.8, 1042.6) && !lontano(a1, 303.3, 1018.3) && !lontano(b1, 313.6, 1037.9)) {
      fatto = true;
      for (const p of [sc, scO, scE, camp]) nascosti.add(p.i);
      const la = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]);
      const A = [(b1[0] - a1[0]) / la, (b1[1] - a1[1]) / la];                      // asse della chiesa, verso la piazza
      const U = [-A[1], A[0]];                                                      // lungo la facciata, da est a ovest
      const P = (s, d) => [E1[0] + U[0] * s + A[0] * d, E1[1] + U[1] * s + A[1] * d];
      const L = 19.94;
      const F = lato(E1, P(L, 0));
      const z0 = suolo(t, sc.e), zG = gronda(t, sc.e);
      const H = zG - z0;                                                            // 18,0 m sopra il suolo della mappa
      // corpo basso (cappelle) e navata alta; la navata va dal muro su Via Roma (s = 2,3) a quello verso la striscia ovest (15,7)
      corpo(sc.e, E1, A, z0, z0 + 12.5);
      navata(P, A, 2.3, 15.7, -35.6, z0, zG, 1.9);
      striscia(scO.e, E1, A, z0, VERDE_TETTO);
      striscia(scE.e, E1, A, z0, TERRAZZA);
      finestreFianchi(scE.e, E1, A, z0 + 4.2, 5.5, 1.5, 3.6);
      finestreFianchi(scO.e, E1, A, z0 + 13.5, 6, 1.4, 3.0);
      // finestroni della navata sopra la striscia su Via Roma
      {
        const l = lato(P(2.3, -33), P(2.3, -6));
        const ll = l.nx * U[0] + l.ny * U[1] < 0 ? l : lato(P(2.3, -6), P(2.3, -33));
        for (const f of [0.15, 0.4, 0.65, 0.9]) finestrone(ll, ll.len * f, z0 + 13.6, 1.6, 3.0, INTONACO_SC);
      }
      // facciata (Caronesi, 1834-1836): pietra grigio chiaro, statue sul frontone, croce
      const K = facciata(F, z0, {
        L, cc: 9.85, hc: 3.45, hm: 5.6, D0: 0.1, D1: 1.1, D2: 2.2, Q1: 10.5, Q2: H - 0.4, QT: H + 1.9, sup: 6.15, ped: 6.6,
        col1: [-8.85, -6.75, -5.05, -2.95, 2.95, 5.05, 6.75, 8.65], col2: [-5.5, -4.3, 4.3, 5.5], r1: 0.42, r2: 0.34,
        ovale: [2.3, 3.2], pietre: SAN_CARLO,
      });
      for (const k of [-1, 1]) K.statua(9.85 + k * 6.1, K.dF + 0.2, z0 + H - 0.4, 0.8);
      K.croce(9.85, K.dF + 0.2, z0 + H + 1.9 - 0.2);
      for (const s of [1.0, 18.9]) {                                                 // vasi sulle campate d'angolo
        const [x, y] = F.p(s, 0.4);
        metti(tornio([[0.25, 0], [0.5, 0.35], [0.48, 0.8], [0.22, 1.0], [0.3, 1.15], [0.001, 1.6]], 6), SAN_CARLO[1], x, y, z0 + 10.5, 0, LISCIO);
      }

      // ---------- campanile: fusto intonacato chiaro, lesene, orologio, cella con l'arco, piano ottagonale, cupoletta di piombo,
      // lanterna e croce (foto "Torino, chiesa di San Carlo 02"; misure sopra la gronda: stima)
      const pk = giro(anello(camp.e));
      let kx = 0, ky = 0;
      for (const [x, y] of pk) { kx += x; ky += y; }
      kx /= pk.length; ky /= pk.length;
      const zK = gronda(t, camp.e);
      poligono(pk, z0 - 1.5, zK - 0.8 - (z0 - 1.5), TORRE, LISCIO);
      cornice(pk, z0 + 12.6, 0.4, 0.15, TORRE_CH);
      cornice(pk, zK - 5.9, 0.45, 0.2, TORRE_CH);                                    // davanzale della cella
      cornice(pk, zK - 1.1, 0.4, 0.18, TORRE_CH);
      cornice(pk, zK - 0.8, 0.7, 0.45, TORRE_CH);
      const angT = lato(pk[0], pk[1]).ang;
      for (let k = 0; k < pk.length; k++) {
        const l = lato(pk[k], pk[(k + 1) % pk.length]);
        for (const s of [0.35, l.len - 0.35]) { const [x, y] = l.p(s, 0.06); blocco(x, y, z0 + 12.6, { lu: 0.7, h: zK - z0 - 13.4, lv: 0.14, ang: l.ang, col: TORRE_CH }); }
        sagoma(l, l.len / 2, zK - 5.3, archetto(2.1, 3.9), { col: TORRE_CH, d: 0.05, sp: 0.06 });
        sagoma(l, l.len / 2, zK - 5.1, archetto(1.5, 3.4), { col: BUIO, d: 0.12 });
        disco(l, l.len / 2, zK - 7.4, { r: 0.95, col: '#3d3f42', d: 0.07, tratti: 14 });
        disco(l, l.len / 2, zK - 7.4, { r: 0.8, col: OROLOGIO, d: 0.12, tratti: 14 });
        finestra(l, l.len / 2, z0 + 14.5, { larga: 0.8, alta: 1.5, telaio: TORRE_CH, margine: 0.12 });
      }
      // piano ottagonale con gli oblò, cupoletta a otto spicchi, lanterna
      const zO = zK - 0.1;
      metti(tornio([[2.45, 0], [2.45, 2.3], [2.75, 2.3], [2.75, 2.65], [0.001, 2.65]], 8, Math.PI / 8), TORRE, kx, ky, zO, angT, LISCIO);
      for (let k = 0; k < 4; k++) {
        const q = angT + (k * Math.PI) / 2;
        const l = lato([kx + Math.cos(q) * 2.27 + Math.sin(q) * 0.5, ky + Math.sin(q) * 2.27 - Math.cos(q) * 0.5], [kx + Math.cos(q) * 2.27 - Math.sin(q) * 0.5, ky + Math.sin(q) * 2.27 + Math.cos(q) * 0.5]);
        disco(l, l.len / 2, zO + 1.2, { r: 0.42, col: BUIO, d: 0.06, tratti: 8 });
      }
      const zD = zO + 2.65;
      metti(tornio([[2.4, 0], [2.35, 0.6], [2.1, 1.4], [1.6, 2.2], [0.95, 2.8], [0.7, 3.0]], 8, Math.PI / 8), PIOMBO, kx, ky, zD, angT);
      metti(tornio([[0.8, 0], [0.8, 1.7], [1.0, 1.7], [1.0, 1.95], [0.001, 1.95]], 8, Math.PI / 8), TORRE, kx, ky, zD + 2.95, angT, LISCIO);
      metti(tornio([[0.95, 0], [0.7, 0.45], [0.35, 0.8], [0.12, 0.95]], 8, Math.PI / 8), PIOMBO, kx, ky, zD + 4.9, angT, LISCIO);
      metti(tornio([[0.12, 0], [0.24, 0.12], [0.24, 0.32], [0.001, 0.45]], 6), TORRE_CH, kx, ky, zD + 5.8, 0, LISCIO);
      blocco(kx, ky, zD + 6.2, { lu: 0.12, h: 1.6, lv: 0.12, ang: angT, col: FERRO });
      blocco(kx, ky, zD + 7.1, { lu: 0.8, h: 0.1, lv: 0.12, ang: angT, col: FERRO });
    }

    // =====================================================================================================
    // SANTA CRISTINA (a est di Via Roma)
    const cr = prendi(348.4, 1029.6, (e) => /CRISTINA/i.test(e.n || '') && alto(e, 19.4));
    const crV = prendi(334.3, 1018.2, (e) => e.d === 'chiesa' && alto(e, 12.0));
    const crA = prendi(357.9, 1026.1, (e) => e.d === 'chiesa' && alto(e, 8.7));
    const pCR = cr ? anello(cr.e) : null;
    const E2 = pCR && vicino(pCR, 357.4, 1029.8), a2 = pCR && vicino(pCR, 331.3, 1010.0), b2 = pCR && vicino(pCR, 343.9, 1033.1);
    if (cr && crV && crA && !lontano(E2, 357.4, 1029.8) && !lontano(a2, 331.3, 1010.0) && !lontano(b2, 343.9, 1033.1)) {
      fatto = true;
      for (const p of [cr, crV, crA]) nascosti.add(p.i);
      const la = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]);
      const A = [(b2[0] - a2[0]) / la, (b2[1] - a2[1]) / la];
      const U = [-A[1], A[0]];
      const P = (s, d) => [E2[0] + U[0] * s + A[0] * d, E2[1] + U[1] * s + A[1] * d];
      const L = 16.05;
      const F = lato(E2, P(L, 0));
      const z0 = suolo(t, cr.e), zG = gronda(t, cr.e);
      const H = zG - z0;                                                            // 18,9 m
      corpo(cr.e, E2, A, z0, z0 + 12.5);
      // navata: dal muro verso la striscia su Via Roma (s = 13,4, carta) a s = 2,7 (simmetrica sulla facciata: stima)
      navata(P, A, 2.7, 13.4, -29.6, z0, zG, 1.8);
      striscia(crV.e, E2, A, z0, TERRAZZA);
      striscia(crA.e, E2, A, z0, TERRAZZA);
      finestreFianchi(crV.e, E2, A, z0 + 4.2, 5.5, 1.5, 3.6);
      finestreFianchi(cr.e, E2, A, z0 + 7.5, 6, 1.5, 3.4);
      {
        const l = lato(P(13.4, -6), P(13.4, -27));
        const ll = l.nx * U[0] + l.ny * U[1] > 0 ? l : lato(P(13.4, -27), P(13.4, -6));
        for (const f of [0.15, 0.4, 0.65, 0.9]) finestrone(ll, ll.len * f, z0 + 14.0, 1.6, 3.0, INTONACO_SC);
      }
      // facciata (Juvarra, 1715-1718): pietra chiara, colonne grigio-azzurre, quattro statue sui lati, candelabri sul frontone
      const cc = 8.05, ped = 6.5;
      const K = facciata(F, z0, {
        L, cc, hc: 2.97, hm: 6.15, D0: 0.05, D1: 1.1, D2: 2.15, Q1: 9.1, Q2: H - 0.6, QT: H + 1.9, sup: 6.05, ped,
        col1: [-7.4, -6.2, -2.95, 2.95, 6.2, 7.4], col2: [-4.5, -2.8, 2.8, 4.5], r1: 0.42, r2: 0.34,
        ovale: [3.0, 4.2], pietre: SANTA_CRISTINA,
      });
      // statue sui lati del secondo ordine, su piedistalli alti (foto: due per parte)
      for (const o of [-7.3, -6.0, 6.0, 7.3]) {
        const s = cc + o, D = K.prof(s);
        K.lastra(s - 0.55, s + 0.55, z0 + 9.1, 1.6, D - 0.2, D + 0.8, SANTA_CRISTINA[2]);
        K.statua(s, D + 0.3, z0 + 10.7, 1.1);
      }
      // candelabri: agli angoli del frontone e lungo i lati, più quello centrale con la croce
      const candelabro = (s, z, k = 1) => {
        const [x, y] = F.p(s, K.dF + 0.3);
        metti(tornio([[0.42, 0], [0.42, 0.45], [0.24, 0.65], [0.34, 1.15], [0.17, 1.55], [0.27, 1.95], [0.11, 2.55], [0.19, 2.85], [0.05, 3.5], [0.001, 3.7]].map(([r, h]) => [r * k, h * k]), 6),
          SANTA_CRISTINA[1], x, y, z, 0, LISCIO);
      };
      for (const o of [-ped + 0.3, -4.4, -2.8, 2.8, 4.4, ped - 0.3]) candelabro(cc + o, z0 + H - 0.6 + K.Ht * Math.max(0, 1 - Math.abs(o) / ped) - 0.25);
      candelabro(cc, z0 + H - 0.6 + K.Ht - 0.3, 1.15);
      K.croce(cc, K.dF + 0.3, z0 + H - 0.6 + K.Ht + 3.8);
    }

    return fatto ? undefined : false;
  },
};
