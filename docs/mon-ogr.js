// Officine Grandi Riparazioni (OGR, corso Castelfidardo), 05/12/2026 sera. Ex officine ferroviarie in mattoni (1885-1895).
// Quadrato q_393910_4991205 (NON q_393910_4990205: il pezzo col nome, l'ala nord e il corpo centrale stanno qui; l'ala sud sta nel
// quadrato a sud e si costruisce da qui con y - 1000, come mon-esposizioni.js; il secondo oggetto esportato, OGR_SUD, nasconde
// solo i suoi pezzi). Coordinate: metri dall'angolo sud-ovest del quadrato. Misure: ricerca/misure/ogr.md.
//
// VERIFICATO (carta tecnica, letta 05/12/2026):
//  - ala nord = 3 strisce lunghe 183,3 m e larghe 48,3 in tutto (pezzi 601 e 300 esterni, gronda 12,3 m; 516, 554, 850 al centro,
//    gronda 7,5 m, con il pezzo 554 alto 16,6 m, 22,5 x 16,9 m, davanti al corpo centrale);
//  - ala sud (quadrato a sud) = pezzi 701 e 728 esterni (12,2 e 12,6 m), 18 al centro (7,5 m): stessa forma, 183 m, parallela a 40,5 m;
//  - corpo centrale = pezzo "OFFICINE GRANDI RIPARAZIONI" (40 x 40 m, gronda 7,4 m) tra le due ali; pianta ad H come dice la
//    descrizione del compito (le fonti web trovate il 05/12/2026 danno anche: due ali parallele da 183 x 48 m, tre navate, corpo
//    centrale di circa 40 m, 1885-1895; il numero 183 m coincide con la carta).
//  - il pezzo 270 (striscia di 5,7 m, gronda 7,6 m, sul lato cortile dell'ala sud a est del corpo centrale) e' un portico/tettoia: lo
//    ricostruisco come tettoia bassa.
// DEDOTTO: il sistema u (lungo le ali, -27,4 gradi dall'est) e v (verso nord-nord-est) ricavato dagli angoli
//  del pezzo 601; tutti i pezzi sono rettangoli allineati (scarto sotto 0,3 m).
// STIMA (nessuna foto guardata, tempo contato): pendenza dei tetti (rialzo 3,6 m per le navate esterne, 2,8 la centrale), colore mattone,
//  grandi finestre ad arco ogni 6,4 m (3,2 x 6,8 m), vetrata in alto sulle navate esterne (le pareti sopra la navata centrale, bassa,
//  restano vetrate), lucernari sul colmo, binari del cortile, il tetto del pezzo alto 554 (a capanna di traverso).
// DUBBIO: la carta mette la navata centrale PIU' BASSA delle due esterne (7,5 contro 12,3 m); seguo la carta.
import { suolo } from './mon-comuni.js';

const MATTONE = '#a2634e', PIETRA = '#d8cdb6', TETTO = '#c6c9ca', TETTO_C = '#d9dbda', VETRO = '#333b48', FERRO = '#4a474b', GHIAIA = '#8d8780', ROTAIA = '#5b575a';
const MAT = { conci: 0.75, terra: 0 };

// sistema ruotato: origine = angolo sud-ovest dell'ala nord
const O = [513.2, 72.6], U = [0.8876, -0.461], V = [0.461, 0.8876];
const ANG = Math.atan2(U[1], U[0]), ANGV = ANG + Math.PI / 2;
const Pt = (u, v, y0 = 0) => [O[0] + U[0] * u + V[0] * v, O[1] + y0 + U[1] * u + V[1] * v];
const L = 183.3, W3 = 48.3, VS = 16.1;          // lunghezza e larghezza di un'ala, larghezza di una navata
const VB = -40.5 - 48.5;                        // v dell'ala sud (bordo sud)
const rett = (u0, u1, v0, v1) => [Pt(u0, v0), Pt(u1, v0), Pt(u1, v1), Pt(u0, v1)];

// pezzi della carta da nascondere: [centro x, centro y, gronda]
const NORD = [[598.1, 37.4, 260.85], [613.0, 66.8, 260.87], [545.8, 82.7, 256.1], [577.6, 66.4, 265.22], [641.5, 33.5, 256.01], [570.7, 20.3, 256.01]];
const SUD = [[557.3, 958.6, 261.04], [565.5, 973.0, 256.34], [572.6, 987.7, 261.23], [614.9, 978.5, 256.24]];
function trova(t, lista) {
  const out = [];
  for (const [cx, cy, g] of lista) {
    let best = null;
    t.edifici.forEach((e, i) => {
      if (Math.abs(e.g - g) > 0.03) return;
      const a = t.anello(e);
      let x = 0, y = 0;
      for (const [px, py] of a) { x += px; y += py; }
      x /= a.length; y /= a.length;
      const d = Math.hypot(x - cx, y - cy);
      if (d < 3 && (!best || d < best.d)) best = { d, i, e };
    });
    if (!best) return null;
    out.push(best);
  }
  return out;
}

// secondo oggetto: nasconde nel quadrato sud i pezzi dell'ala sud (costruita dal primo). Torna false: niente geometria.
export const OGR_SUD = {
  nome: 'Officine Grandi Riparazioni (ala sud)',
  quadrato: 'q_393910_4990205',
  costruisci(t) {
    const p = trova(t, SUD);
    if (p) for (const q of p) t.nascosti.add(q.i);
    return false;
  },
};

export default {
  nome: 'Officine Grandi Riparazioni',
  quadrato: 'q_393910_4991205',
  costruisci(t) {
    const { nascosti, lato, poligono, cornice, finestre, lesene, sagoma, archetto, blocco, metti, capanna, padiglione, triangoli, LISCIO } = t;

    const pn = trova(t, NORD);
    if (!pn) return false;
    const p601 = pn[0];
    if (!/OFFICINE GRANDI/i.test(pn[5].e.n || '')) return false;
    for (const q of pn) nascosti.add(q.i);

    const zb = suolo(t, p601.e);
    const Ho = 12.3, Hm = 7.52, Hc = 7.4, Hx = 16.64;
    const RO = 3.6, RM = 2.8;                                   // rialzo dei tetti (stima)
    const F = {
      S: (u0, u1, v) => lato(Pt(u0, v), Pt(u1, v)),
      N: (u0, u1, v) => lato(Pt(u1, v), Pt(u0, v)),
      E: (v0, v1, u) => lato(Pt(u, v0), Pt(u, v1)),
      W: (v0, v1, u) => lato(Pt(u, v1), Pt(u, v0)),
    };
    const fuori = (l, d) => lato(l.p(0, d), l.p(l.len, d));
    const prisma = (u0, u1, v0, v1, z0, z1, col, fin = MAT) => poligono(rett(u0, u1, v0, v1), z0, z1 - z0, col, fin);
    const fasciaGiro = (u0, u1, v0, v1, z, h, sp) => cornice(rett(u0, u1, v0, v1), z, h, sp, PIETRA);
    const arcoGrande = (l, s, z, larga, alta) => {
      sagoma(l, s, z, archetto(larga + 0.8, alta + 0.4), { col: PIETRA, d: 0.06 });
      sagoma(l, s, z, archetto(larga, alta), { col: VETRO, d: 0.12 });
    };

    // =====================================================================================================
    // UN'ALA: tre navate (esterne alte, centrale bassa). vb = v del bordo sud; nord = ala con la facciata lunga verso +v
    // lc = lato cortile (l'altro lato lungo e' quello esterno); incrocio = pezzo alto al centro (solo l'ala nord)
    // =====================================================================================================
    function ala(vb, cortileNord, Hs) {
      const v = [vb, vb + VS, vb + 2 * VS, vb + W3];
      const [Ho1, Ho2] = Hs;
      const zs = [zb + Ho1, zb + Hm, zb + Ho2];
      for (let k = 0; k < 3; k++) {
        prisma(0, L, v[k], v[k + 1], zb - 1.2, zs[k], MATTONE);
        if (k !== 1) fasciaGiro(0, L, v[k], v[k + 1], zs[k] - 0.8, 0.8, 0.35);
        const mid = (v[k] + v[k + 1]) / 2, [cx, cy] = Pt(L / 2, mid);
        const rise = k === 1 ? RM : RO;
        capanna(cx, cy, zs[k], { lu: L + 0.8, lv: VS + 0.8, h: rise, col: k === 1 ? TETTO_C : TETTO, colTimpano: MATTONE, ang: ANG });
        // lucernario sul colmo
        blocco(cx, cy, zs[k] + rise - 0.25, { lu: L - 10, h: 0.9, lv: 1.5, ang: ANG, col: VETRO });
        blocco(cx, cy, zs[k] + rise + 0.55, { lu: L - 9, h: 0.25, lv: 2.1, ang: ANG, col: FERRO });
      }
      const nSud = vb, nNord = vb + W3;
      // ala nord (cortile a sud): esterno = faccia +v, cortile = faccia -v. Ala sud (cortile a nord): il contrario.
      const lOut = cortileNord ? F.S(0, L, nSud) : F.N(0, L, nNord);
      const lCor = cortileNord ? F.N(0, L, nNord) : F.S(0, L, nSud);
      const Hext = Ho1;
      // finestroni ad arco ad ogni campata (6,4 m), lesene in mezzo
      const nb = Math.round(L / 6.4);
      const zw = zb + 1.7;
      finestre(fuori(lOut, 0.12), zw, { n: nb, larga: 3.2, alta: 6.8, arco: true, telaio: PIETRA, margine: 0.3 });
      lesene(lOut, zb + 0.2, { n: nb + 1, larga: 0.8, alta: Hext - 1.8, sp: 0.3, col: PIETRA });
      // lato cortile: due tratti (il corpo centrale sta tra u 55 e 95)
      for (const [da, a] of [[0, 55], [95, L]]) {
        finestre(fuori(lCor, 0.12), zw, { da, a, n: Math.round((a - da) / 6.4), larga: 3.2, alta: 6.8, arco: true, telaio: PIETRA, margine: 0.3 });
        lesene(lCor, zb + 0.2, { da, a, n: Math.round((a - da) / 6.4) + 1, larga: 0.8, alta: Ho1 - 1.8, sp: 0.3, col: PIETRA });
      }
      // vetrate alte sulle pareti delle navate esterne sopra la navata centrale (7,5 -> 12,3 m)
      const lA = F.N(0, L, v[1]), lB = F.S(0, L, v[2]);                   // pareti rivolte verso la navata centrale
      for (const l of [lA, lB]) {
        finestre(fuori(l, 0.1), zb + Hm + 0.7, { n: nb, larga: 3.0, alta: 3.2, telaio: PIETRA, margine: 0.2 });
      }
      // testate (u = 0 e u = L): arco grande su ogni navata
      for (const [lw, u] of [[F.W, 0], [F.E, L]]) {
        for (let k = 0; k < 3; k++) {
          const l = lw(v[k], v[k + 1], u), alta = (k === 1 ? Hm : (k === 0 ? Ho1 : Ho2)) - 2.4;
          arcoGrande(fuori(l, 0.12), VS / 2, zb + 0.4, 9.6, alta);
          if (k !== 1) {
            sagoma(fuori(l, 0.1), VS / 2, zs[k] + 0.1, [[-1.0, 0], [1.0, 0], [1.0, 1.4], [0, 2.4], [-1.0, 1.4]], { col: VETRO, d: 0.1 });
          }
        }
      }
    }
    ala(0, false, [Ho, Ho]);
    ala(VB, true, [12.4, 12.4]);

    // pezzo alto al centro dell'ala nord (davanti al corpo centrale): 22,5 x 16,9 m, 16,6 m
    {
      const u0 = 48.9, u1 = 71.4, v0 = VS, v1 = 2 * VS;
      prisma(u0, u1, v0, v1, zb + Hm - 0.5, zb + Hx, MATTONE);
      fasciaGiro(u0, u1, v0, v1, zb + Hx - 0.9, 0.9, 0.4);
      const [cx, cy] = Pt((u0 + u1) / 2, (v0 + v1) / 2);
      capanna(cx, cy, zb + Hx, { lu: v1 - v0 + 0.8, lv: u1 - u0 + 0.8, h: 4.0, col: TETTO, colTimpano: MATTONE, ang: ANGV });
      for (const l of [F.W(v0, v1, u0), F.E(v0, v1, u1)]) {
        finestre(fuori(l, 0.12), zb + Hm + 0.6, { n: 2, larga: 3.0, alta: 6.0, arco: true, telaio: PIETRA, margine: 0.25 });
      }
    }

    // =====================================================================================================
    // CORPO CENTRALE (pezzo col nome): 40 x 40 m tra le due ali, tetto a capanna di traverso
    // =====================================================================================================
    {
      const u0 = 55, u1 = 95, v0 = VB + W3 + 0.0, v1 = 0.0;
      prisma(u0, u1, v0, v1, zb - 1.2, zb + Hc, MATTONE);
      fasciaGiro(u0, u1, v0, v1, zb + Hc - 0.8, 0.8, 0.35);
      const [cx, cy] = Pt((u0 + u1) / 2, (v0 + v1) / 2);
      capanna(cx, cy, zb + Hc, { lu: v1 - v0 + 0.8, lv: u1 - u0 + 0.8, h: 4.4, col: TETTO, colTimpano: MATTONE, ang: ANGV });
      blocco(cx, cy, zb + Hc + 4.4 - 0.25, { lu: v1 - v0 - 8, h: 0.8, lv: 1.4, ang: ANGV, col: VETRO });
      for (const l of [F.W(v0, v1, u0), F.E(v0, v1, u1)]) {
        finestre(fuori(l, 0.12), zb + 1.5, { n: 6, larga: 3.0, alta: 4.6, arco: true, telaio: PIETRA, margine: 0.25 });
        lesene(l, zb + 0.2, { n: 7, larga: 0.8, alta: Hc - 1.4, sp: 0.3, col: PIETRA });
      }
    }

    // tettoia bassa sul lato cortile dell'ala sud (pezzo 270): u 95,7 .. 171,7, v -39,9 .. -34,2, gronda 7,6 m
    {
      const u0 = 95.7, u1 = 171.7, v0 = VB + W3 + 0.6, v1 = -34.2;
      const z1 = zb + 5.2;
      for (let k = 0; k <= 6; k++) {
        const [x, y] = Pt(u0 + 1 + (k * (u1 - u0 - 2)) / 6, v1 - 0.4);
        blocco(x, y, zb, { lu: 0.4, h: 5.2, lv: 0.4, ang: ANG, col: FERRO });
      }
      const [cx, cy] = Pt((u0 + u1) / 2, (v0 + v1) / 2);
      blocco(cx, cy, z1, { lu: u1 - u0, h: 0.35, lv: v1 - v0, ang: ANG, col: TETTO });
    }

    // binari nei due cortili (stima): tre rotaie lunghe per cortile
    for (const [u0, u1] of [[0, 55], [95, L]]) {
      for (const vv of [-33, -20, -7]) {
        const [cx, cy] = Pt((u0 + u1) / 2, vv);
        blocco(cx, cy, zb + 0.02, { lu: u1 - u0 - 2, h: 0.12, lv: 0.18, ang: ANG, col: ROTAIA });
      }
    }
    void padiglione; void metti; void LISCIO; void GHIAIA;

    // =====================================================================================================
    // SPILLO "i" (come mon-valentino.js): il riquadro di tutti i vertici si porta in pari attorno al corpo centrale con quattro
    // triangoli senza area (non si vedono, non fanno ombra, non prendono il puntatore).
    // =====================================================================================================
    {
      const [bx, by] = Pt(75, -20.2);
      const punti = [Pt(-2, VB - 2), Pt(L + 2, VB - 2), Pt(-2, W3 + 2), Pt(L + 2, W3 + 2)];
      const R = Math.max(...punti.map(([x, y]) => Math.max(Math.abs(x - bx), Math.abs(y - by)))) + 2;
      for (const [dx, dy] of [[R, R], [-R, -R], [R, -R], [-R, R]]) metti(triangoli([0, 0, 0, 0, 0, 0, 0, 0, 0]), MATTONE, bx + dx, by + dy, zb + Ho);
    }
  },
};
