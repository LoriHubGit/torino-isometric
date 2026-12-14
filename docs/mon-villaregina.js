// Villa della Regina (25/11/2026): monumento fatto a mano fuori dal centro, nel quadrato est (Borgo Po e collina) (angolo sud-ovest UTM 397910, 4990205).
// Coordinate: metri dall'angolo sud-ovest di quel quadrato, come nei suoi dati. Misure ed etichette: ricerca/misure/villaregina.md.
// Villa della Regina: palazzo seicentesco (Ascanio Vitozzi, poi ritocchi del Settecento), con corpo centrale più alto e sporgente,
// due ali, due padiglioni d'estremità e giardino a terrazze sul retro (it.wikipedia 25/11/2026).
//
// ATTENZIONE: la villa sta a cavallo di due quadrati. Qui nel quadrato est si costruisce TUTTA la villa: il corpo, le ali e i
// padiglioni cadono in parte con y negativo (sono il quadrato a sud, dove le y sono +1000). I pezzi della carta che stanno nel
// quadrato sud li nasconde `mon-villaregina-sud.js` (non costruisce niente). Le quote usano valori ASSOLUTI della carta
// (b e g in metri sul mare, meno t.zMin), perché t.quota() per y < 0 in questo quadrato non è affidabile.
//
// COME È FATTO (sistema ruotato)
// u = lungo la facciata, da sud-ovest a nord-est (angolo 49,9 gradi), v = verso nord-ovest (lato città). Origine (399,5; 3,7) = angolo
// sud-est del pezzo "621" della carta. Il lato v = 0 è il retro (verso la collina e il giardino), v grande è il fronte (verso la città).
// Misure della pianta = anelli della carta tecnica (verificato, tutti allineati a questo sistema entro 0,6 m):
//   corpo centrale      u -10,6..0,3    v 0..18,2    gronda 309,93 m s.l.m. (pezzo "VILLA DELLA REGINA", 632)
//   ala ovest           u -27,2..-10,6  v 0..14,6    gronda 308,30 (pezzo 224, nel quadrato sud)
//   ala est             u 0,3..16,5     v 0..14,5    gronda 308,62 (pezzo 621)
//   padiglione ovest    u -32,3..-26,9  v 0..17,0    gronda 311,95 (pezzo 418, quadrato sud) + corpo basso u -36..-32,3 v 0..5,8
//   padiglione est      u 16,5..21,5    v 0..16,7    gronda 312,68 (pezzo 400) + corpo basso u 21,5..25,3 v 0..5,6
//   lungo corpo basso   u 25,3..65,4    v 0,9..4,1   gronda 298,65 (pezzo 1570: edificio stretto e lungo, alto 6,3 m)
//   Solinghi            pezzi 228 (gronda 316,85) e 241 (gronda 323,28) nel quadrato sud, in coordinate vere
// 06/12/2026: aggiunto il giardino a terrazze (esedra a U rifatta, Giardino dei Fiori, tiere a siepi, Grotta del Re Selvaggio, Cascatella della
// Naiade, Fontana del Mascherone, Belvedere Superiore). Posizioni da OpenStreetMap (ODbL) e dalla carta; misure ed etichette:
// ricerca/misure/villaregina.md. Il terreno del giardino sta nel quadrato sud: tabella DTM qui sotto, terrazze con `spiana`.
// Altezze dei colmi sopra la gronda: dalle falde della carta (verificato): centrale 3,8; ali 3,0 e 3,1; padiglioni 2,2 e 2,1.
import { suolo } from './mon-comuni.js';

const OCRA = '#d9be86', CREMA = '#eee3c2', ZOCCOLO = '#c9b88c', TEGOLA = '#a9573f', BUIO = '#3c3a3e', PIETRA = '#d9d0b6',
  BALUSTRA = '#e6decb', MURO_V = '#98a08e', PAVIM = '#cfc6ae', GRIGIO = '#b9b4a6', ARDESIA = '#5e636c', FERRO = '#44423f';

// ---------- giardino: sistema (u, v) come sotto, qui fuori dal costruisci() perche' serve anche ai campi `spiana`
const AL0 = (49.9 * Math.PI) / 180, O0 = [399.5, 3.7];
const UC = -5.2, RE = 10.5, VC = -9.5;          // asse del giardino, raggio e centro dell'esedra (u, v)
const aXY = (u, v, dy = 0) => [O0[0] + Math.cos(AL0) * u - Math.sin(AL0) * v, O0[1] + Math.sin(AL0) * u + Math.cos(AL0) * v + dy];
// esedra a U (due tratti dritti lunghi 9,5 m e semicerchio di raggio r), come anello di punti (u, v)
function uEsedra(r, vTesta = 1.0, passi = 12, dritti = 1) {
  const p = [];
  for (let k = 0; k <= dritti; k++) p.push([UC + r, vTesta + ((VC - vTesta) * k) / dritti]);
  for (let k = 1; k <= passi; k++) { const th = (k / passi) * Math.PI; p.push([UC + r * Math.cos(th), VC - r * Math.sin(th)]); }
  for (let k = 1; k <= dritti; k++) p.push([UC - r, VC + ((vTesta - VC) * k) / dritti]);
  return p;
}
// DTM assoluto (m s.l.m.) del giardino, ogni 10 m: colonne u = -70..70, righe v = 0, -10 ... -100 (calcolato dai due quadrati, 06/12/2026)
const DTM = [
  [295.8, 293.9, 293.4, 293.4, 293.8, 294.3, 294.4, 294.5, 294.2, 294.4, 294.5, 293.9, 294.3, 294.6, 295.8], // v 0
  [299.1, 298.4, 297.9, 298.4, 297.0, 295.6, 295.6, 295.7, 295.6, 296.7, 298.1, 298.4, 298.9, 299.5, 300.4], // v -10
  [300.8, 300.2, 299.8, 299.7, 298.6, 296.4, 295.7, 295.8, 296.3, 298.8, 300.0, 300.1, 300.6, 301.4, 302.3], // v -20
  [301.7, 301.1, 300.2, 299.9, 299.7, 298.8, 297.5, 297.2, 299.0, 299.9, 300.2, 300.6, 301.6, 302.6, 303.6], // v -30
  [303.1, 302.5, 301.6, 300.5, 300.0, 300.0, 299.5, 299.4, 300.1, 300.3, 300.7, 301.9, 303.3, 304.2, 305.5], // v -40
  [305.0, 304.2, 303.6, 302.7, 301.5, 300.7, 300.3, 300.3, 300.7, 301.4, 302.9, 304.3, 305.3, 306.4, 307.9], // v -50
  [307.3, 306.3, 305.7, 305.3, 304.9, 304.1, 303.9, 303.8, 304.1, 305.0, 305.9, 306.7, 307.8, 309.1, 310.7], // v -60
  [310.1, 308.8, 308.1, 307.6, 307.4, 307.5, 307.5, 307.6, 307.6, 307.9, 308.4, 309.4, 310.6, 312.0, 314.2], // v -70
  [313.3, 312.0, 310.9, 310.4, 310.2, 310.3, 310.2, 310.2, 310.8, 311.3, 311.9, 312.7, 314.0, 315.9, 318.3], // v -80
  [315.2, 315.3, 314.9, 314.1, 313.8, 314.0, 313.6, 313.8, 314.9, 315.5, 315.9, 316.9, 318.5, 320.3, 322.6], // v -90
  [317.6, 318.1, 318.2, 318.4, 318.7, 318.9, 318.4, 318.5, 319.8, 320.3, 320.9, 321.4, 323.0, 325.1, 326.4], // v -100
];
const zA = (u, v) => {
  const fu = Math.min(13.999, Math.max(0, (u + 70) / 10)), fv = Math.min(9.999, Math.max(0, -v / 10));
  const j = Math.floor(fu), i = Math.floor(fv), a = fu - j, b = fv - i, r0 = DTM[i], r1 = DTM[i + 1];
  return (r0[j] * (1 - a) + r0[j + 1] * a) * (1 - b) + (r1[j] * (1 - a) + r1[j + 1] * a) * b;
};
// terrazze piane (m s.l.m.) per `spiana`: fossa dell'esedra e piazzali di Grotta, Mascherone, Belvedere (quelle nel quadrato sud: mon-villaregina-sud.js)
const Q_ESEDRA = 292.5;
// 06/12/2026 pomeriggio: fronte verso la citta'. Gran Rondeau (it.wikipedia: piazza ellittica con doppia scala e fontana di 20 m col Nettuno
// e 12 divinita' fluviali) = la conca piana del rilievo a 281 m (v 58..92), con la vasca della carta di 18,4 m al centro (u -5,6; v 74,1).
// Sopra, il piazzale rettangolare (rilievo 291..290 m, v 24..50) che finisce, verso la villa, con lo scalone a tenaglia e la Vasca della Sirena.
const Q_RONDEAU = 281.1, Q_PIAZZALE = 290.8;
const RC = [-5.6, 74.1], RAU = 21, RAV = 17;     // centro e semiassi dell'ellisse del Rondeau (u, v): stima dal rilievo
const ellUV = (au, av, n = 32) => Array.from({ length: n }, (_, k) => { const th = (k / n) * 2 * Math.PI; return [RC[0] + au * Math.cos(th), RC[1] + av * Math.sin(th)]; });

export default {
  nome: 'Villa della Regina',
  quadrato: 'q_397910_4990205',
  spiana: [
    { quota: Q_ESEDRA, poligono: uEsedra(RE + 0.6).map(([u, v]) => aXY(u, v)) },
    { quota: Q_PIAZZALE, poligono: [[-25, 24], [20, 24], [20, 54], [-25, 54]].map(([u, v]) => aXY(u, v)) },   // piazzale della Sirena
    { quota: Q_RONDEAU, poligono: ellUV(RAU + 4, RAV + 4).map(([u, v]) => aXY(u, v)) },                     // conca del Gran Rondeau (con le rampe)
  ],
  costruisci(t) {
    const { pezzoVicino, cerca, nascosti, lato, lati, poligono, cornice, fascia, sagoma, archetto, rettangolo, disco, finestre,
      blocco, trave, metti, tornio, capanna, padiglione, lesene, LISCIO } = t;

    // ---------- i pezzi della carta nel quadrato est (per posizione, con controllo)
    const trovato = cerca('VILLA DELLA REGINA');
    if (!trovato.length) return false;
    const cen = trovato[0];
    const Z = { cen: { e: cen[0], i: cen[1] } };
    const attesi = { ala: [399.4, 17.9, 308.62], pav: [405.4, 24.6, 312.68], lungo: [418.3, 33.4, 298.65] };
    for (const [nome, [x, y, g]] of Object.entries(attesi)) {
      const p = pezzoVicino(x, y);
      if (!p || p.d > 3 || Math.abs(p.e.g - g) > 0.3) return false;
      Z[nome] = p;
    }
    if (Math.abs(Z.cen.e.g - 309.93) > 0.3) return false;
    for (const z of Object.values(Z)) nascosti.add(z.i);

    // ---------- quote (metri della scena). zB = pavimento del piano terra (valore della carta + 0,5 come per gli altri monumenti)
    const zB = suolo(t, Z.cen.e);
    const G = (g) => g - t.zMin;                                          // gronda assoluta della carta
    const gC = G(309.93), gWW = G(308.30), gEW = G(308.62), gPW = G(311.95), gPE = G(312.68), gL = G(298.65);

    // ---------- sistema ruotato
    const AL = (49.9 * Math.PI) / 180, A = [Math.cos(AL), Math.sin(AL)], Nn = [-Math.sin(AL), Math.cos(AL)];
    const O = [399.5, 3.7];
    const Pt = (u, v) => [O[0] + A[0] * u + Nn[0] * v, O[1] + A[1] * u + Nn[1] * v];
    const ANG = AL, ANGV = AL + Math.PI / 2;
    const rett = (u0, u1, v0, v1) => [Pt(u0, v0), Pt(u1, v0), Pt(u1, v1), Pt(u0, v1)];
    // facce: R = retro (guarda -v), F = fronte (guarda +v), E (guarda +u), W (guarda -u). s si conta dal primo punto.
    const F = {
      R: (u0, u1, v) => lato(Pt(u0, v), Pt(u1, v)),   // s = u - u0
      F: (u0, u1, v) => lato(Pt(u1, v), Pt(u0, v)),   // s = u1 - u
      E: (v0, v1, u) => lato(Pt(u, v0), Pt(u, v1)),   // s = v - v0
      W: (v0, v1, u) => lato(Pt(u, v1), Pt(u, v0)),   // s = v1 - v
    };
    const prisma = (u0, u1, v0, v1, z0, z1, col) => poligono(rett(u0, u1, v0, v1), z0, z1 - z0, col, LISCIO);
    const giro = (u0, u1, v0, v1, z, h, sp, col) => cornice(rett(u0, u1, v0, v1), z, h, sp, col);
    const falda = (d, b, h) => Math.max(0, h * (1 - d / b));

    // finestre: file [quota sopra il pavimento, altezza]
    const RIGHE_A = [[1.4, 2.7], [6.6, 3.1], [12.2, 2.4]];
    const RIGHE_P = [[1.4, 2.7], [6.6, 3.1], [12.2, 2.6], [16.6, 1.9]];
    const filaFinestre = (l, righe, o) => righe.forEach(([dz, alta], k) =>
      finestre(l, zB + dz, { ...o, larga: 1.3, alta, telaio: CREMA, margine: 0.2, cimasa: k === 1 && o.cimasa ? CREMA : null }));

    // abbaino (finestrella nel tetto) con tettuccio a due falde; n = angolo della normale in fuori
    function abbaino(cx, cy, n, z, h = 1.8, larga = 1.1) {
      const ux = -Math.sin(n), uy = Math.cos(n), nx = Math.cos(n), ny = Math.sin(n), prof = 1.4;
      blocco(cx, cy, z, { lu: larga, h, lv: prof, ang: n + Math.PI / 2, col: OCRA });
      const fc = [cx + nx * (prof / 2 + 0.02), cy + ny * (prof / 2 + 0.02)];
      const l = lato([fc[0] - ux * larga / 2, fc[1] - uy * larga / 2], [fc[0] + ux * larga / 2, fc[1] + uy * larga / 2]);
      sagoma(l, larga / 2, z + 0.25, rettangolo(0.6, h - 0.55), { col: '#333b48', d: 0.04 });
      capanna(cx + nx * 0.1, cy + ny * 0.1, z + h, { lu: prof + 0.3, lv: larga + 0.35, h: 0.8, col: TEGOLA, colTimpano: CREMA, ang: n });
    }
    const camino = (u, v, z) => { const [x, y] = Pt(u, v); blocco(x, y, z, { lu: 0.8, h: 1.8, lv: 0.8, ang: ANG, col: ZOCCOLO }); blocco(x, y, z + 1.8, { lu: 1.05, h: 0.2, lv: 1.05, ang: ANG, col: PIETRA }); };

    // =====================================================================================================
    // CORPI: muri ocra, zoccolo, cornicione, marcapiano
    // =====================================================================================================
    function corpo(u0, u1, v0, v1, gAss, righeMarca = []) {
      prisma(u0, u1, v0, v1, zB - 3.5, gAss, OCRA);
      giro(u0, u1, v0, v1, zB - 0.6, 1.4, 0.18, ZOCCOLO);
      giro(u0, u1, v0, v1, gAss - 0.95, 0.95, 0.42, CREMA);
      for (const dz of righeMarca) giro(u0, u1, v0, v1, zB + dz, 0.3, 0.2, CREMA);
    }
    corpo(-10.6, 0.3, 0.05, 18.2, gC, [13.3]);
    corpo(-26.9, -10.6, 0.2, 14.6, gWW, [5.4, 11.1]);
    corpo(0.3, 16.5, 0.05, 14.5, gEW, [5.4, 11.1]);
    corpo(-32.3, -26.9, 0.2, 17.0, gPW, [5.4, 11.1, 16.0]);
    corpo(16.5, 21.6, 0.05, 16.7, gPE, [5.4, 11.1, 16.0]);
    corpo(-36.0, -32.3, 0.3, 5.8, gPW - 3.5, [5.4]);                 // corpo basso dietro il padiglione ovest (altezza: stima)
    corpo(21.6, 25.3, 0.05, 5.6, gPE - 3.5, [5.4]);                  // corpo basso dietro il padiglione est (altezza: stima)

    // ---------- cantonali (angoli in rilievo) dei padiglioni
    for (const [u0, u1, v0, v1, g] of [[-32.3, -26.9, 0.2, 17.0, gPW], [16.5, 21.6, 0.05, 16.7, gPE]]) {
      for (const [u, v] of [[u0, v0], [u1, v0], [u0, v1], [u1, v1]]) {
        const [x, y] = Pt(u + (u === u0 ? 0.25 : -0.25), v + (v === v0 ? 0.25 : -0.25));
        blocco(x, y, zB - 0.2, { lu: 0.7, h: g - zB - 1.2, lv: 0.7, ang: ANG, col: CREMA });
      }
    }

    // =====================================================================================================
    // FINESTRE E PORTALI
    // =====================================================================================================
    // ali: fronte (v = 14,6 / 14,5) e retro (v = 0)
    {
      const lFW = F.F(-26.9, -10.6, 14.6), lFE = F.F(0.3, 16.5, 14.5), lRW = F.R(-26.9, -10.6, 0.2), lRE = F.R(0.3, 16.5, 0.05);
      for (const l of [lFW, lFE, lRW, lRE]) filaFinestre(l, RIGHE_A, { n: 5, cimasa: true });
      // portale al piano terra al centro di ogni ala sul fronte? non c'è nelle foto: solo finestre (verificato foto Commons "Esterno Ovest 1")
      // facce corte delle ali verso i padiglioni: nascoste dai padiglioni
    }
    // padiglioni: fronte, retro, lato esterno
    {
      for (const [u0, u1, v1, esterno] of [[-32.3, -26.9, 17.0, F.W(0.2, 17.0, -32.3)], [16.5, 21.6, 16.7, F.E(0.05, 16.7, 21.6)]]) {
        filaFinestre(F.F(u0, u1, v1), RIGHE_P, { n: 2 });
        filaFinestre(F.R(u0, u1, v1 === 17.0 ? 0.2 : 0.05), RIGHE_P, { n: 2 });
        filaFinestre(esterno, RIGHE_P, { n: 3 });
      }
      // corpi bassi: una fila di finestre sul lato esterno
      filaFinestre(F.W(0.3, 5.8, -36.0), [[1.4, 2.7], [6.6, 2.6]], { n: 2 });
      filaFinestre(F.E(0.05, 5.6, 25.3), [[1.4, 2.7], [6.6, 2.6]], { n: 2 });
    }
    // corpo centrale: facciata ad arcate al piano terra, oculi, tre finestre ad arco con balcone, abbaini quadrati; ripetuta fronte e retro
    function facciataCentrale(l, spBalcone) {
      const cx = l.len / 2;
      const S = [cx - 3.27, cx, cx + 3.27];
      lesene(l, zB + 0.2, { da: 0.55, a: l.len - 0.55, n: 4, larga: 0.9, alta: 13.0, sp: 0.28, col: CREMA });
      for (const s of S) {
        sagoma(l, s, zB, archetto(2.3, 4.5), { col: CREMA, d: 0.1 });
        sagoma(l, s, zB, archetto(1.85, 4.1), { col: BUIO, d: 0.16 });
        disco(l, s, zB + 6.1, { r: 0.95, col: CREMA, sp: 0.06, d: 0.1 });
        disco(l, s, zB + 6.1, { r: 0.65, col: '#333b48', d: 0.2 });
        sagoma(l, s, zB + 7.6, archetto(2.1, 4.7), { col: CREMA, d: 0.1 });
        sagoma(l, s, zB + 7.7, archetto(1.7, 4.3), { col: '#4a5d78', d: 0.16 });
        sagoma(l, s, zB + 14.1, rettangolo(1.0, 1.6), { col: '#333b48', d: 0.12 });
        sagoma(l, s, zB + 14.0 - 0.2, rettangolo(1.4, 2.0), { col: CREMA, d: 0.06 });
      }
      // balcone del piano nobile: lastra e parapetto
      const [bx, by] = l.p(cx, spBalcone / 2);
      blocco(bx, by, zB + 7.2, { lu: l.len - 1.2, h: 0.32, lv: spBalcone, ang: l.ang, col: BALUSTRA });
      const [px, py] = l.p(cx, spBalcone - 0.12);
      blocco(px, py, zB + 7.5, { lu: l.len - 1.2, h: 0.9, lv: 0.2, ang: l.ang, col: BALUSTRA });
    }
    facciataCentrale(F.F(-10.6, 0.3, 18.2), 0.8);
    facciataCentrale(F.R(-10.6, 0.3, 0.05), 0.55);
    // lati del corpo centrale che sporgono davanti alle ali (v 14,6..18,2): una finestra per fila
    for (const l of [F.W(14.6, 18.2, -10.6), F.E(14.5, 18.2, 0.3)]) {
      for (const [dz, alta] of [[1.4, 2.7], [7.0, 3.3], [14.0, 1.6]]) finestre(lFix(l), zB + dz, { n: 1, larga: 1.3, alta, telaio: CREMA, margine: 0.2 });
    }
    function lFix(l) { return l; }
    // balaustra sul tetto del corpo centrale (tre lati) con sei statue (it.wikipedia: balaustra a U con sei grandi statue)
    {
      const zb = gC + 0.05;
      const pc = [Pt(-10.6, 0.05), Pt(-10.6, 18.2), Pt(0.3, 18.2), Pt(0.3, 0.05)];
      for (let k = 0; k < 3; k++) {
        const a = pc[k], b = pc[k + 1];
        trave(a, b, zb, { h: 1.0, sp: 0.35, col: BALUSTRA });
      }
      for (const [a, b] of [[pc[0], pc[1]], [pc[1], pc[2]], [pc[2], pc[3]]]) trave(a, b, zb + 1.0, { h: 0.15, sp: 0.5, col: CREMA });
      const statue = [Pt(-10.2, 17.8), Pt(-5.15, 17.8), Pt(-0.1, 17.8), Pt(-10.2, 9.0), Pt(-0.1, 9.0), Pt(-10.2, 1.0)];
      for (const [x, y] of statue) {
        metti(tornio([[0.4, 0], [0.4, 0.45], [0.2, 0.6], [0.24, 1.6], [0.34, 1.95], [0.12, 2.2], [0.001, 2.35]], 6), CREMA, x, y, zb + 1.15, 0, LISCIO);
      }
    }

    // =====================================================================================================
    // TETTI (coppi rossi): colmi sopra la gronda dalla carta
    // =====================================================================================================
    {
      // centrale: padiglione quasi a piramide (colmo di soli 1,7 m nella carta)
      const [cx, cy] = Pt(-5.15, 9.1);
      padiglione(cx, cy, gC - 0.1, { lu: 17.2, lv: 9.6, h: 3.9, col: TEGOLA, ang: ANGV, taglio: 7.5 });
      // ali: capanna con colmo lungo la facciata
      for (const [u0, u1, v1, g, h] of [[-26.9, -10.6, 14.6, gWW, 3.0], [0.3, 16.5, 14.5, gEW, 3.1]]) {
        const [x, y] = Pt((u0 + u1) / 2, v1 / 2);
        capanna(x, y, g - 0.1, { lu: u1 - u0 + 0.2, lv: v1 + 0.9, h, col: TEGOLA, colTimpano: OCRA, ang: ANG });
        const n = 4, b = v1 / 2 + 0.45;
        for (let k = 0; k < n; k++) {
          const u = u0 + ((k + 0.5) * (u1 - u0)) / n;
          for (const s of [1, -1]) {
            const [ax, ay] = Pt(u, v1 / 2 + s * 3.7);
            abbaino(ax, ay, s > 0 ? ANGV : ANGV + Math.PI, g + falda(3.7 + 0.7, b, h) - 0.45, 1.8);
          }
        }
        for (const du of [0.2, 0.8]) camino(u0 + du * (u1 - u0), v1 / 2 + 1.2, g + 2.2);
      }
      // padiglioni: tetto a quattro falde (colmo lungo il lato lungo)
      for (const [u0, u1, v1, g, h] of [[-32.3, -26.9, 17.0, gPW, 2.2], [16.5, 21.6, 16.7, gPE, 2.1]]) {
        const [x, y] = Pt((u0 + u1) / 2, v1 / 2);
        padiglione(x, y, g - 0.1, { lu: v1 + 0.9, lv: u1 - u0 + 0.9, h, col: TEGOLA, ang: ANGV });
        camino((u0 + u1) / 2, v1 * 0.3, g + 1.3);
      }
      // corpi bassi dietro i padiglioni: piccolo tetto a capanna
      for (const [u0, u1, v1, g] of [[-36.0, -32.3, 5.8, gPW - 3.5], [21.6, 25.3, 5.6, gPE - 3.5]]) {
        const [x, y] = Pt((u0 + u1) / 2, v1 / 2);
        capanna(x, y, g - 0.1, { lu: v1 + 0.6, lv: u1 - u0 + 0.8, h: 1.6, col: TEGOLA, colTimpano: OCRA, ang: ANGV });
      }
    }

    // =====================================================================================================
    // LUNGO CORPO BASSO verso nord-est (pezzo 1570): edificio stretto, un piano, tetto a falde (finestre: stima)
    // =====================================================================================================
    {
      const z0 = G(292.31) - 2.5, z1 = gL;
      const pc = [Pt(25.3, 0.9), Pt(65.4, 0.9), Pt(65.4, 4.1), Pt(25.3, 4.1)];
      poligono(pc, z0, z1 - z0, OCRA, LISCIO);
      cornice(pc, z1 - 0.7, 0.7, 0.25, CREMA);
      const [x, y] = Pt(45.35, 2.5);
      capanna(x, y, z1 - 0.1, { lu: 40.6, lv: 4.2, h: 1.5, col: TEGOLA, colTimpano: OCRA, ang: ANG });
      finestre(F.F(25.3, 65.4, 4.1), G(292.31) + 1.7, { n: 9, larga: 1.2, alta: 2.0, telaio: CREMA, margine: 0.18 });
    }

    // =====================================================================================================
    // TERRAZZA SUL FRONTE (verso la città): piattaforma con muro di sostegno, balaustra e scalinata al centro
    // =====================================================================================================
    {
      const U0 = -42, U1 = 29, V0 = 12, V1 = 23.5, zT = zB - 0.35;
      const pc = rett(U0, U1, V0, V1);
      poligono(pc, zB - 7, zT - (zB - 7), MURO_V, { conci: 0.7, terra: 0 });
      poligono(t.allarga(pc, -0.0), zT - 0.02, 0.02, PAVIM, LISCIO);
      // balaustra sul bordo (06/12: due varchi, uno per rampa dello scalone a tenaglia, ai lati della Vasca della Sirena)
      const uc = -5.3, varco = 1.4, RAMPA = 5.6;
      const segmenti = [];
      for (let u = U0; u < U1 - 0.01; u += 2.5) {
        const a = u, b = Math.min(u + 2.5, U1);
        if ([uc - RAMPA, uc + RAMPA].some((r) => b > r - varco && a < r + varco)) continue;
        segmenti.push([a, b]);
      }
      for (const [a, b] of segmenti) {
        trave(Pt(a, V1 - 0.2), Pt(b, V1 - 0.2), zT, { h: 0.95, sp: 0.35, col: BALUSTRA });
        trave(Pt(a, V1 - 0.2), Pt(b, V1 - 0.2), zT + 0.95, { h: 0.14, sp: 0.5, col: CREMA });
        const [px, py] = Pt(a, V1 - 0.2);
        blocco(px, py, zT, { lu: 0.55, h: 1.5, lv: 0.55, ang: ANG, col: CREMA });
      }
      for (const u of [uc - RAMPA - varco, uc - RAMPA + varco, uc + RAMPA - varco, uc + RAMPA + varco]) {
        const [px, py] = Pt(u, V1 - 0.2);
        blocco(px, py, zT, { lu: 0.7, h: 1.9, lv: 0.7, ang: ANG, col: CREMA });
      }
      for (const u of [U0, U1]) trave(Pt(u, V0 + 3), Pt(u, V1 - 0.2), zT, { h: 0.95, sp: 0.35, col: BALUSTRA });
      // scalone a tenaglia (06/12, forma stimata): due rampe dalla terrazza al piazzale (Q_PIAZZALE), ai lati della Vasca della Sirena
      const zP = G(Q_PIAZZALE), N = 4, alz = (zT - zP) / N;
      for (const r of [uc - RAMPA, uc + RAMPA]) for (let k = 0; k < N; k++) {
        const [x, y] = Pt(r, V1 + 0.3 + k * 0.5);
        blocco(x, y, zP - 1, { lu: varco * 2 - 0.2, h: zT - zP + 1 - alz * (k + 1), lv: 0.5, ang: ANG, col: PAVIM });
      }
    }

    // =====================================================================================================
    // ESEDRA SUL RETRO (06/12/2026, rifatta): pianta a U larga 21 m (due tratti dritti e semicerchio, come il sentiero "Esedra" di OSM e la
    // vasca quadrilobata della carta, centro v = -9,5), in una fossa nella collina: muro ocra con nicchie e statue, balaustra in cima,
    // due obelischi e scalone al centro (apice, v = -20) che sale al giardino. Prima era una mezza ellisse di 44 x 27 m (stima).
    // =====================================================================================================
    const statua = (x, y, z, k = 1, col = '#f0ebdd') => metti(tornio([[0.4, 0], [0.4, 0.45], [0.2, 0.6], [0.24, 1.6], [0.34, 1.95], [0.12, 2.2], [0.001, 2.35]]
      .map(([r, h]) => [r * k, h * k]), 6), col, x, y, z, 0, LISCIO);
    const ACQUA = '#6f98ad', SIEPE = '#55703f', MURO_O = '#d3c08f', NICCHIA = '#7e6a4c', BIANCO = '#e4dfd0', BIANCO2 = '#d8d2bf', POLI = '#b49a72';
    const ell = (cu, cv, rx, rz, n = 20, rot = 0) => Array.from({ length: n }, (_, k) => {
      const th = (k / n) * 2 * Math.PI; return Pt(cu + rx * Math.cos(th + rot), cv + rz * Math.sin(th + rot));
    });
    {
      const zC = zB + 0.8, E = 1.3;
      const U = uEsedra(RE, 0.0, 12, 4);                             // 21 punti = 20 tratti: 4 + 12 + 4
      const piano = U.map(([u, v]) => Pt(u, v));
      poligono(piano, zB - 5, zC - (zB - 5), PIETRA, LISCIO);
      poligono(piano, zC - 0.02, 0.02, PAVIM, LISCIO);
      const scalone = (i) => i === 9 || i === 10;                    // i due tratti all'apice: il varco dello scalone
      for (let i = 0; i < 20; i++) {
        if (scalone(i)) continue;
        const p0 = U[i], p1 = U[i + 1];
        const th = i < 4 ? null : i < 16 ? ((i - 4 + 0.5) / 12) * Math.PI : null;
        const n = i < 4 ? [1, 0] : i >= 16 ? [-1, 0] : [Math.cos(th), -Math.sin(th)];
        const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
        const A0 = Pt(...p0), A1 = Pt(...p1);
        let l = lato(A0, A1);
        const cen = Pt(mid[0] - n[0] * E / 2, mid[1] - n[1] * E / 2), cx = Pt(mid[0] + n[0] * E / 2, mid[1] + n[1] * E / 2);
        const top = Math.max(zC + 1.9, G(zA(mid[0] + n[0] * E, mid[1] + n[1] * E)) + 0.35);
        blocco(cx[0], cx[1], zC - 0.1, { lu: l.len + 0.25, h: top - zC + 0.1, lv: E, ang: l.ang, col: MURO_O });
        const inv = [A[0] * -n[0] + Nn[0] * -n[1], A[1] * -n[0] + Nn[1] * -n[1]];
        if (l.nx * inv[0] + l.ny * inv[1] < 0) l = lato(A1, A0);       // la faccia deve guardare dentro
        sagoma(l, l.len / 2, zC + 0.35, archetto(1.9, 2.9), { col: CREMA, d: 0.05 });
        sagoma(l, l.len / 2, zC + 0.5, archetto(1.5, 2.6), { col: NICCHIA, d: 0.11 });
        const [sx, sy] = l.p(l.len / 2, 0.3);
        statua(sx, sy, zC + 0.5, 0.85);
        const q0 = Pt(p0[0] + n[0] * E * 0.55, p0[1] + n[1] * E * 0.55), q1 = Pt(p1[0] + n[0] * E * 0.55, p1[1] + n[1] * E * 0.55);
        trave(q0, q1, top, { h: 0.9, sp: 0.35, col: BALUSTRA });
        trave(q0, q1, top + 0.9, { h: 0.14, sp: 0.5, col: CREMA });
        if (i % 2 === 0) blocco(q0[0], q0[1], top, { lu: 0.5, h: 1.3, lv: 0.5, ang: ANG, col: CREMA });
        void cen;
      }
      // obelischi ai lati dello scalone (punti dell'arco a 75 e 105 gradi)
      for (const k of [9, 11]) {
        const [p0u, p0v] = U[k], n = [Math.cos(((k - 4) / 12) * Math.PI), -Math.sin(((k - 4) / 12) * Math.PI)];
        const [x, y] = Pt(p0u + n[0] * E * 0.55, p0v + n[1] * E * 0.55);
        const top = Math.max(zC + 1.9, G(zA(p0u + n[0] * E, p0v + n[1] * E)) + 0.35);
        metti(tornio([[0.55, 0], [0.55, 0.8], [0.32, 0.9], [0.3, 3.0], [0.001, 3.9]], 4), BALUSTRA, x, y, top, ANG, LISCIO);
      }
      // scalone dall'apice: 14 gradini dal pavimento dell'esedra (v = -19) al giardino (v = -27)
      {
        const zTop = G(zA(UC, -27.0)), nS = 14;
        for (let k = 0; k < nS; k++) {
          const [x, y] = Pt(UC, -19.0 - 0.57 * (k + 0.5));
          const zk = zC + ((k + 1) * (zTop - zC)) / nS;
          blocco(x, y, zC - 0.3, { lu: 4.4, h: zk - zC + 0.3, lv: 0.6, ang: ANG, col: PAVIM });
        }
      }
      // vasca quadrilobata al centro (la carta ha qui un poligono d'acqua di 3 m), bordo di pietra
      const lobo = (r0, k4) => Array.from({ length: 32 }, (_, k) => { const th = (k / 32) * 2 * Math.PI, r = r0 + k4 * Math.cos(4 * th); return Pt(UC + r * Math.cos(th), VC + r * Math.sin(th)); });
      poligono(lobo(2.2, 0.45), zC - 0.02, 0.42, PIETRA, LISCIO, [lobo(1.85, 0.4)]);
      poligono(lobo(1.85, 0.4), zC - 0.02, 0.25, ACQUA, LISCIO);
    }

    // =====================================================================================================
    // PADIGLIONE DEI SOLINGHI (pezzi 228 e 241 del quadrato sud, in coordinate del quadrato est: y - 1000)
    // Dal basso: muro di sostegno bianco con balaustra (228), torretta a fasce chiare e grigie (241) con tetto a tegole.
    // Altezze: gronde della carta (verificato); fasce, finestre, tetto: stima dalle foto di Commons.
    // =====================================================================================================
    {
      const R228 = [[321.2, -85.7], [322.5, -87.0], [323.6, -90.1], [326.8, -91.2], [327.7, -90.9], [329.1, -92.2], [331.2, -90.0],
        [330.0, -89.0], [329.8, -86.4], [326.1, -83.9], [324.1, -84.2], [323.0, -83.2]];
      const R241 = [[326.0, -95.5], [329.1, -92.2], [327.7, -90.9], [324.3, -90.7], [322.5, -87.8], [322.5, -87.0], [321.2, -85.7],
        [318.2, -89.9]];
      const base = G(306.2), top228 = G(316.85), top241 = G(323.28);
      poligono(R228, base, top228 - base, '#e3dccb', { righe: 0.9 });
      cornice(R228, top228 - 0.6, 0.6, 0.25, BALUSTRA);
      for (const l of lati(R228)) if (l.len > 1.2) trave(l.p(0, 0.05), l.p(l.len, 0.05), top228 + 0.6, { h: 0.9, sp: 0.3, col: BALUSTRA });
      poligono(R241, base, top241 - base, '#d6cfbd', { righe: 0.9 });
      cornice(R241, top241 - 0.9, 0.9, 0.3, BALUSTRA);
      // finestre ad arco sui lati rivolti a est e a sud (dove il terreno scende)
      for (const l of [...lati(R241), ...lati(R228)]) {
        if (l.len < 2.6 || l.nx + -l.ny < 0.3) continue;
        const n = Math.max(1, Math.floor(l.len / 3.2));
        finestre(l, G(312.0), { n, larga: 1.1, alta: 2.4, arco: true, telaio: CREMA, margine: 0.18 });
        if (l.len > 3.5) finestre(l, G(317.5), { n, larga: 1.1, alta: 2.4, arco: true, telaio: CREMA, margine: 0.18 });
      }
      const [tx, ty] = [323.9, -90.0];
      padiglione(tx, ty, top241 - 0.1, { lu: 10.8, lv: 6.2, h: 2.8, col: TEGOLA, ang: (-35.7 * Math.PI) / 180 });
    }
    // =====================================================================================================
    // GIARDINO A TERRAZZE (06/12/2026): posizioni (u, v) da OpenStreetMap (ODbL, lette 06/12/2026) e dalla carta; forme dalle foto di Commons.
    // Quote: tabella DTM (zA) per le siepi; piani fissi (in m s.l.m.) per i piazzali, spianati con `spiana` (nel quadrato sud per quelli y < 0).
    // =====================================================================================================
    // ---------- siepi di bosso: Giardino dei Fiori (due aiuole, OSM) e tiere del giardino "in forma di teatro" (fra bordo interno ed esterno, OSM)
    const siepeSegmento = (a, b) => {
      const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      for (let i = 0; i < k; i++) {
        const p = [a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k], q = [a[0] + ((b[0] - a[0]) * (i + 1)) / k, a[1] + ((b[1] - a[1]) * (i + 1)) / k];
        const z = G(zA((p[0] + q[0]) / 2, (p[1] + q[1]) / 2));
        trave(Pt(...p), Pt(...q), z - 0.9, { h: 1.7, sp: 0.9, col: SIEPE });
      }
    };
    {
      const aiuolaO = [[-35.4, -9.3], [-31.4, -19.6], [-23, -27.9], [-13, -32], [-13.8, -50.5], [-22.2, -49], [-36, -43.3], [-45, -34.4], [-50.3, -27.3], [-56.6, -10]];
      const aiuolaE = [[22.6, -8.2], [45.1, -8.5], [40.8, -22.1], [32.4, -34.5], [23.9, -41.8], [10.9, -49.3], [0.7, -51], [0.4, -28.5], [9.4, -26], [16.6, -20.5]];
      for (const ring of [aiuolaO, aiuolaE]) ring.forEach((p, i) => siepeSegmento(p, ring[(i + 1) % ring.length]));
      // tiere: raggi dal centro (-5, -5): bordo interno e bordo esterno del "giardino in forma di teatro", due siepi a un terzo e due terzi
      const interno = [[52, -9], [46, -27], [36, -41.5], [27, -49], [19, -53.5], [2, -58], [-13, -58], [-30, -53], [-41, -47], [-47, -41], [-54, -32], [-59, -23], [-63, -9]];
      const esterno = [[92, -22], [85.5, -39], [80, -48.5], [68, -63], [55, -74], [42, -83.5], [27, -92], [12.5, -97], [6.8, -98], [-21, -97], [-36, -93], [-54.5, -85.5], [-71, -75.5], [-85, -62], [-92, -51], [-98, -28], [-97.5, -10.6]];
      const C = [-5, -5];
      const polare = (pts) => pts.map(([u, v]) => [Math.atan2(C[1] - v, u - C[0]), Math.hypot(u - C[0], v - C[1])]).sort((a, b) => a[0] - b[0]);
      const raggio = (pol, th) => {
        for (let i = 0; i + 1 < pol.length; i++) if (th >= pol[i][0] && th <= pol[i + 1][0]) return pol[i][1] + ((pol[i + 1][1] - pol[i][1]) * (th - pol[i][0])) / (pol[i + 1][0] - pol[i][0]);
        return null;
      };
      const pi_ = polare(interno), pe_ = polare(esterno);
      for (const f of [1 / 3, 2 / 3]) {
        let prec = null;
        for (let g = 6; g <= 174; g += 4) {
          const th = (g * Math.PI) / 180, ri = raggio(pi_, th), re = raggio(pe_, th);
          if (ri === null || re === null) { prec = null; continue; }
          const r = ri + f * (re - ri), p = [C[0] + r * Math.cos(th), C[1] - r * Math.sin(th)];
          if (prec && !(Math.abs(p[0] - UC) < 11 || Math.abs(prec[0] - UC) < 11)) siepeSegmento(prec, p);
          prec = p;
        }
      }
    }

    // ---------- GROTTA DEL RE SELVAGGIO (OSM: punto a (u -5,5; v -54,3)): blocco di marmo in tre parti incassato nella collina, vasca davanti
    // (piazzale piano a 300,2 m: `spiana` in mon-villaregina-sud.js)
    {
      const zg = G(300.2), zt = G(304.4), uc = -5.5;
      prisma(-14.5, 3.5, -59.5, -52.5, zg - 3, zt, BIANCO);                       // corpo
      prisma(-8.5, -2.5, -52.5, -51.9, zg - 0.4, zt - 0.5, BIANCO);               // parte centrale, sporge di 0,6 m
      giro(-14.5, 3.5, -59.5, -52.5, zg - 0.3, 1.0, 0.18, BIANCO2);
      giro(-14.5, 3.5, -59.5, -52.5, zt - 0.7, 0.7, 0.3, CREMA);
      const lc = F.F(-8.5, -2.5, -51.9);                                          // facciata centrale: arco della galleria con il Re Selvaggio
      sagoma(lc, 3.0, zg + 0.1, archetto(4.0, 3.6), { col: CREMA, d: 0.06 });
      sagoma(lc, 3.0, zg + 0.1, archetto(3.3, 3.3), { col: '#2f2d2b', d: 0.14 });
      { const [sx, sy] = lc.p(3.0, 0.5); statua(sx, sy, zg + 0.1, 0.95, '#e9e4d3'); }
      for (const [u0, u1] of [[-14.5, -8.5], [-2.5, 3.5]]) {                      // ali: specchiature in pietre policrome e lesene
        const l = F.F(u0, u1, -52.5);
        lesene(l, zg + 0.3, { da: 0.35, a: l.len - 0.35, n: 3, larga: 0.5, alta: zt - zg - 1.5, sp: 0.2, col: CREMA });
        for (const s of [1.7, 4.3]) {
          sagoma(l, s, zg + 0.7, rettangolo(1.5, 2.3), { col: POLI, d: 0.1 });
          sagoma(l, s, zg + 1.0, rettangolo(1.0, 1.7), { col: '#c7b48a', d: 0.15 });
        }
      }
      // terrazza in cima con balaustra sul fronte e sui lati
      const zb = zt + 0.02, pc = [Pt(-14.5, -52.5), Pt(3.5, -52.5)];
      trave(pc[0], pc[1], zb, { h: 0.9, sp: 0.35, col: BALUSTRA });
      trave(pc[0], pc[1], zb + 0.9, { h: 0.14, sp: 0.5, col: CREMA });
      for (const u of [-14.5, 3.5]) { trave(Pt(u, -52.5), Pt(u, -58.0), zb, { h: 0.9, sp: 0.35, col: BALUSTRA }); trave(Pt(u, -52.5), Pt(u, -58.0), zb + 0.9, { h: 0.14, sp: 0.5, col: CREMA }); }
      for (const u of [-14.5, -8.5, -2.5, 3.5]) { const [x, y] = Pt(u, -52.5); blocco(x, y, zb, { lu: 0.55, h: 1.5, lv: 0.55, ang: ANG, col: CREMA }); }
      // rampe di scale ai due lati (dal piano della vasca alla terrazza)
      for (const u of [-16.0, 5.0]) for (let k = 0; k < 12; k++) {
        const [x, y] = Pt(u, -50.8 - 0.72 * (k + 0.5)), zk = zg + ((k + 1) * (zt - zg)) / 12;
        blocco(x, y, zg - 1.0, { lu: 2.6, h: zk - zg + 1.0, lv: 0.72, ang: ANG, col: PAVIM });
      }
      // vasca ovale davanti (OSM/foto Gabinio: grande vasca con statuette sul bordo)
      const vasca = (r) => ell(uc, -45.5, 5.2 + r, 3.6 + r, 28);
      poligono(vasca(0.55), zg - 0.8, 1.15, BIANCO, LISCIO, [vasca(0)]);
      poligono(vasca(0), zg - 0.8, 0.95, ACQUA, LISCIO);
      for (let k = 0; k < 8; k++) { const th = (k / 8) * 2 * Math.PI + 0.2, [x, y] = Pt(uc + 5.5 * Math.cos(th), -45.5 + 3.9 * Math.sin(th)); statua(x, y, zg + 0.3, 0.45, '#ddd8c8'); }
    }

    // ---------- CASCATELLA DELLA NAIADE (OSM: da v -60,6 a -71,1): gradini di pietra con l'acqua, sopra la Grotta, e due scalette ai lati
    {
      const z0 = G(304.4), z1 = G(307.8), n = 10, uc = -5.5;
      for (let k = 0; k < n; k++) {
        const [x, y] = Pt(uc, -60.4 - 1.08 * (k + 0.5)), zk = z0 + ((k + 1) * (z1 - z0)) / n;
        blocco(x, y, z0 - 1.2, { lu: 4.2, h: zk - z0 + 1.2, lv: 1.08, ang: ANG, col: PIETRA });
        blocco(x, y, zk - 0.02, { lu: 2.6, h: 0.1, lv: 0.9, ang: ANG, col: '#9cc0cf' });
        for (const s of [-1, 1]) {
          const [sx, sy] = Pt(uc + s * 3.4, -60.4 - 1.08 * (k + 0.5));
          blocco(sx, sy, z0 - 1.2, { lu: 1.8, h: zk - z0 + 1.2, lv: 1.08, ang: ANG, col: PAVIM });
        }
      }
    }

    // ---------- FONTANA DEL MASCHERONE (OSM: cerchio di circa 10 m a (u -6; v -82)) con il muro a nicchia alla base del Belvedere
    {
      const zm = G(310.7), zp = G(313.6), uc = -5.5, vm = -82.2;
      const bacino = (r) => ell(uc, vm, r, r, 22);
      poligono(bacino(4.9), zm - 0.8, 1.5, BIANCO, LISCIO, [bacino(4.2)]);
      poligono(bacino(4.2), zm - 0.8, 1.25, ACQUA, LISCIO);
      metti(tornio([[0.5, 0], [0.5, 0.5], [0.15, 0.7], [0.15, 2.0], [0.4, 2.3], [0.001, 2.5]], 8), '#d8d2c0', ...Pt(uc, vm), zm + 0.4, 0, LISCIO);
      // muro di sostegno del piazzale del Belvedere (v -88): nicchia con il mascherone
      prisma(-12.5, 1.5, -88.9, -87.5, zm - 1.2, zp, BIANCO);
      giro(-12.5, 1.5, -88.9, -87.5, zp - 0.5, 0.5, 0.25, CREMA);
      const l = F.F(-12.5, 1.5, -87.5);
      sagoma(l, 7.0, zm + 0.2, archetto(2.8, 2.3), { col: CREMA, d: 0.06 });
      sagoma(l, 7.0, zm + 0.3, archetto(2.3, 2.1), { col: '#4c5a5c', d: 0.12 });
      disco(l, 7.0, zm + 1.35, { r: 0.45, col: '#cfc7b0', sp: 0.1, d: 0.14 });
      // balaustra in cima e scale ai due lati verso il Belvedere (v -80 -> -88)
      trave(Pt(-12.5, -87.7), Pt(1.5, -87.7), zp, { h: 0.9, sp: 0.35, col: BALUSTRA });
      trave(Pt(-12.5, -87.7), Pt(1.5, -87.7), zp + 0.9, { h: 0.14, sp: 0.5, col: CREMA });
      for (const u of [-16.2, 5.5]) for (let k = 0; k < 10; k++) {
        const [x, y] = Pt(u, -79.5 - 0.85 * (k + 0.5)), zk = zm + ((k + 1) * (zp - zm)) / 10;
        blocco(x, y, zm - 1.5, { lu: 3.0, h: zk - zm + 1.5, lv: 0.85, ang: ANG, col: PAVIM });
      }
    }

    // ---------- BELVEDERE SUPERIORE (OSM: edificio u -18,8..5,1; v -98,7..-89,5): padiglione di pietra bianca in tre corpi, nicchie con statue,
    // balaustre e urne in cima (foto Commons, autori nel file misure). Altezze: stima.
    {
      const z0 = G(313.6), hS = 7.0, hC = 9.5;
      const COL_B = BIANCO;
      prisma(-17.5, -10.5, -98.5, -91.5, z0 - 3, z0 + hS, COL_B);
      prisma(-0.5, 6.5, -98.5, -91.5, z0 - 3, z0 + hS, COL_B);
      prisma(-10.5, -0.5, -98.5, -90.0, z0 - 3, z0 + hC, COL_B);
      prisma(-9.5, -1.5, -98.5, -93.0, z0 + hC, z0 + hC + 1.5, COL_B);          // attico con lo stemma
      giro(-18.5, 7.5, -98.5, -89.0, z0 - 1.2, 1.5, 0.12, BIANCO2);              // zoccolo
      for (const [u0, u1, v0, v1, h] of [[-17.5, -10.5, -98.5, -91.5, hS], [-0.5, 6.5, -98.5, -91.5, hS], [-10.5, -0.5, -98.5, -90.0, hC]]) {
        for (const dz of [1.3, 3.7, ...(h > 8 ? [6.2, 8.0] : [])]) giro(u0, u1, v0, v1, z0 + dz, 0.4, 0.14, POLI);   // fasce di pietre policrome
        giro(u0, u1, v0, v1, z0 + h - 0.8, 0.8, 0.35, CREMA);                   // cornicione
      }
      const fC = F.F(-10.5, -0.5, -90.0), fW = F.F(-17.5, -10.5, -91.5), fE = F.F(-0.5, 6.5, -91.5);
      // corpo centrale: grande arco in basso con statua, balcone, nicchia alta, stemma
      sagoma(fC, 5.0, z0 + 0.3, archetto(4.3, 5.4), { col: CREMA, d: 0.06 });
      sagoma(fC, 5.0, z0 + 0.3, archetto(3.7, 5.0), { col: '#2f2d2b', d: 0.14 });
      { const [x, y] = fC.p(5.0, 0.6); statua(x, y, z0 + 0.3, 1.15, '#e9e4d3'); }
      { const [bx, by] = Pt(-5.5, -90.4); blocco(bx, by, z0 + 6.0, { lu: 8.4, h: 0.3, lv: 0.9, ang: ANG, col: BALUSTRA }); }
      trave(Pt(-9.7, -90.8), Pt(-1.3, -90.8), z0 + 6.3, { h: 0.9, sp: 0.3, col: BALUSTRA });
      sagoma(fC, 5.0, z0 + 6.9, archetto(3.2, 2.5), { col: CREMA, d: 0.06 });
      sagoma(fC, 5.0, z0 + 6.9, archetto(2.7, 2.3), { col: '#2f2d2b', d: 0.14 });
      lesene(fC, z0 + 0.3, { da: 0.4, a: 9.6, n: 2, larga: 0.7, alta: hC - 1.3, sp: 0.2, col: CREMA });
      { const l = F.F(-9.5, -1.5, -93.0); disco(l, 4.0, z0 + hC + 0.3, { r: 0.85, col: CREMA, sp: 0.1, d: 0.1 }); disco(l, 4.0, z0 + hC + 0.3, { r: 0.55, col: '#b8b2a0', d: 0.2 }); }
      // corpi laterali: nicchia con statua e medaglione ovale
      for (const l of [fW, fE]) {
        sagoma(l, 3.5, z0 + 0.5, archetto(2.5, 3.9), { col: CREMA, d: 0.06 });
        sagoma(l, 3.5, z0 + 0.5, archetto(2.1, 3.6), { col: '#2f2d2b', d: 0.14 });
        { const [x, y] = l.p(3.5, 0.5); statua(x, y, z0 + 0.5, 0.85, '#e9e4d3'); }
        disco(l, 3.5, z0 + 5.2, { r: 0.8, col: CREMA, sp: 0.08, d: 0.1 });
        disco(l, 3.5, z0 + 5.2, { r: 0.55, col: '#a9a391', d: 0.18 });
        lesene(l, z0 + 0.5, { da: 0.4, a: l.len - 0.4, n: 2, larga: 0.6, alta: hS - 1.5, sp: 0.2, col: CREMA });
      }
      // balaustre sui tetti piani dei corpi laterali (fronte e lati) e davanti all'attico; urne agli angoli
      for (const [u0, u1, v1] of [[-17.5, -10.5, -91.5], [-0.5, 6.5, -91.5]]) {
        const zb = z0 + hS;
        const pc = [Pt(u0, -98.3), Pt(u0, v1), Pt(u1, v1), Pt(u1, -98.3)];
        for (let k = 0; k < 3; k++) { trave(pc[k], pc[k + 1], zb, { h: 0.9, sp: 0.35, col: BALUSTRA }); trave(pc[k], pc[k + 1], zb + 0.9, { h: 0.14, sp: 0.5, col: CREMA }); }
        for (const [u, v] of [[u0, v1], [u1, v1], [(u0 + u1) / 2, v1]]) { const [x, y] = Pt(u, v); metti(tornio([[0.35, 0], [0.35, 0.3], [0.2, 0.45], [0.42, 0.8], [0.28, 1.25], [0.001, 1.55]], 6), BALUSTRA, x, y, zb + 0.15, 0, LISCIO); }
      }
      { const zb = z0 + hC, pc = [Pt(-10.3, -92.0), Pt(-0.7, -92.0)]; trave(pc[0], pc[1], zb, { h: 0.9, sp: 0.35, col: BALUSTRA }); trave(pc[0], pc[1], zb + 0.9, { h: 0.14, sp: 0.5, col: CREMA });
        for (const u of [-10.3, -0.7]) { const [x, y] = Pt(u, -92.0); metti(tornio([[0.35, 0], [0.35, 0.3], [0.2, 0.45], [0.42, 0.8], [0.28, 1.25], [0.001, 1.55]], 6), BALUSTRA, x, y, zb + 0.15, 0, LISCIO); } }
    }


    // =====================================================================================================
    // FRONTE VERSO LA CITTA' (06/12/2026 pomeriggio): Vasca della Sirena e Gran Rondeau. Fatti: it.wikipedia (letta 06/12), vasca della carta
    // (18,4 m a (u -5,6; v 74,1): la fontana di 20 m), quote del rilievo. Stime: forma delle rampe, ellisse 42 x 34 m, statue.
    // La vasca del Rondeau (bordo e acqua) la disegna web/piazze.js dalla carta: qui solo il Nettuno e le divinita' fluviali sul bordo.
    // =====================================================================================================
    {
      // ---------- VASCA DELLA SIRENA: al centro, ai piedi della terrazza, fra le due rampe dello scalone a tenaglia
      const zP = G(Q_PIAZZALE), us = -5.3, vs = 27.0;
      const vasca = (r) => ell(us, vs, 3.2 + r, 2.4 + r, 24);
      poligono(vasca(0.45), zP - 0.5, 1.15, BIANCO, LISCIO, [vasca(0)]);
      poligono(vasca(0), zP - 0.5, 0.9, ACQUA, LISCIO);
      metti(tornio([[0.7, 0], [0.6, 0.4], [0.35, 0.6], [0.3, 1.0], [0.001, 1.05]], 7), '#c9c1aa', ...Pt(us, vs), zP + 0.3, 0, LISCIO);   // scoglio
      statua(...Pt(us, vs), zP + 1.3, 0.8, '#ece7d8');                                                                          // la Sirena

      // ---------- GRAN RONDEAU: conca ellittica piana; balaustra bassa sul lato verso la citta' (varco del viale al centro)
      const zR = G(Q_RONDEAU), zA2 = G(Q_PIAZZALE);
      const P2 = (th, dr = 0) => Pt(RC[0] + (RAU + dr) * Math.cos(th), RC[1] + (RAV + dr) * Math.sin(th));
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI, b = ((k + 1) / 24) * Math.PI;        // meta' verso la citta' (v > centro)
        if (Math.abs((a + b) / 2 - Math.PI / 2) < 0.2) continue;
        trave(P2(a), P2(b), zR, { h: 0.9, sp: 0.35, col: BALUSTRA });
        trave(P2(a), P2(b), zR + 0.9, { h: 0.14, sp: 0.5, col: CREMA });
      }
      // doppia scala: due rampe curve fuori dall'ellisse, dai fianchi (th = 0 e pi) al centro del lato verso la villa (th = -pi/2),
      // dal piano del Rondeau al piazzale; blocchi pieni fino al piano, cosi' fanno anche da muro di sostegno
      const NS = 30, LR = 3.6;
      for (const lato of [1, -1]) for (let k = 0; k < NS; k++) {
        const t0 = (k / NS) * (Math.PI / 2), t1 = ((k + 1) / NS) * (Math.PI / 2);
        const th0 = lato > 0 ? -t0 : Math.PI + t0, th1 = lato > 0 ? -t1 : Math.PI + t1, thm = (th0 + th1) / 2;
        const zk = zR + ((k + 1) * (zA2 - zR)) / NS;
        const [a, b] = [P2(th0, LR / 2), P2(th1, LR / 2)], [x, y] = P2(thm, LR / 2);
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        blocco(x, y, zR - 0.5, { lu: Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.15, h: zk - zR + 0.5, lv: LR, ang, col: PAVIM });
        trave(P2(th0, -0.1), P2(th1, -0.1), zk, { h: 0.9, sp: 0.3, col: BALUSTRA });        // balaustra sul lato della conca
      }
      // pianerottolo in cima dove le rampe si incontrano, e pilastri con urne all'inizio delle rampe
      { const [x, y] = Pt(RC[0], RC[1] - RAV - LR / 2 - 1.5); blocco(x, y, zR - 0.5, { lu: 9, h: zA2 - zR + 0.5, lv: LR + 3, ang: ANG, col: PAVIM }); }
      for (const th of [0, Math.PI]) {
        const [x, y] = P2(th, -0.1);
        blocco(x, y, zR, { lu: 0.7, h: 1.4, lv: 0.7, ang: ANG, col: CREMA });
        metti(tornio([[0.35, 0], [0.35, 0.3], [0.2, 0.45], [0.42, 0.8], [0.28, 1.25], [0.001, 1.55]], 6), BALUSTRA, x, y, zR + 1.4, 0, LISCIO);
      }
      // il Nettuno seduto su uno scoglio al centro della fontana (vasca della carta: bordo alto circa 0,6 m sul piano)
      metti(tornio([[2.0, 0], [1.7, 0.7], [1.1, 1.3], [0.8, 1.9], [0.001, 2.1]], 8), '#bfb8a3', ...Pt(RC[0], RC[1]), zR - 0.2, 0, LISCIO);
      statua(...Pt(RC[0], RC[1]), zR + 1.9, 1.15, '#f0ebdd');
      // 12 divinita' fluviali sdraiate sul bordo (r 9,2 = bordo della vasca della carta)
      for (let k = 0; k < 12; k++) {
        const th = (k / 12) * 2 * Math.PI + Math.PI / 12, [x, y] = Pt(RC[0] + 9.2 * Math.cos(th), RC[1] + 9.2 * Math.sin(th));
        const ang = ANG + th + Math.PI / 2;
        blocco(x, y, zR + 0.6, { lu: 1.7, h: 0.5, lv: 0.6, ang, col: '#e9e4d3' });
        const [hx, hy] = [x + Math.cos(ang) * 0.75, y + Math.sin(ang) * 0.75];
        metti(tornio([[0.2, 0], [0.2, 0.35], [0.16, 0.5], [0.001, 0.6]], 6), '#e9e4d3', hx, hy, zR + 0.9, 0, LISCIO);
      }
    }

    return true;
  },
};
