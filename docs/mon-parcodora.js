// Parco Dora (Strippaggio): la grande tettoia d'acciaio delle ex Ferriere FIAT (acciaieria Vitali) e i pilastri rossi
// del capannone grande smantellato, costruiti a mano il 09/12/2026. Quadrato q_394910_4993205 (angolo sud-ovest UTM 394910, 4993205).
// Coordinate: metri dall'angolo sud-ovest del quadrato. La tettoia va da x = -90 a x = 229: esce di circa 90 m dal bordo ovest
// del quadrato (anche il pezzo della carta che la copre sta in questo quadrato, con x negativi). Misure: ricerca/misure/parcodora.md.
//
// SISTEMA RUOTATO: u = lungo la tettoia (verso est-sud-est, -11,8 gradi), v = di traverso (verso nord-nord-est), origine O = angolo
// sud-ovest del pezzo "capannone" della carta (-84,1; 847,8).
//
// VERIFICATO: pianta della tettoia = pezzo "capannone" della carta del Comune (312,7 x 33 m, ruotato di -11,8 gradi) e poligono di OpenStreetMap
//  "Ex capannone di strippaggio Teksid Acciai" (way 218062235, 316 x 36 m, 09/12/2026): i due coincidono a 5 m. Posizione delle colonne: piccoli
//  pezzi senza nome della carta (1-3 m di lato, 3,5 m "di gronda" standard), in file parallele alla tettoia: v = 34,5 / 59,4 / 84,4 / 104 e
//  passo in u alternato 28 e 21 m. Luce netta tra le colonne 30,9 m, altezza circa 20,3 m, punto piu' basso del traliccio 16,4 m, lunghezza
//  circa 308 m (Allegato A di un evento al parco, fpct.it, letto 09/12/2026: poco chiaro se l'altezza e' alla gronda).
// DEDOTTO: i piccoli pezzi della carta sono le colonne (stanno in file regolari lungo la tettoia, e sulle foto le colonne sono li');
//  la fila v = 34,5 e' la fila nord delle colonne della tettoia, quella sud sta a 30,9 + 2,9 = 33,8 m di distanza (v = 0,7).
// STIMA: tutte le altezze (colonne piene 8,8 m, mensola a 10 m, colmo 26,9 m, colonne libere 21-24 m con asta fino a +8 m), la sezione
//  delle colonne (1,2 x 2,9 m), il colmo con lucernario, i tralicci laterali, i colori (foto), il pavimento grigio-azzurro, le colonne
//  nelle campate di testa (u = 4,2 e 298,2: ripetute dal passo 21/28 della carta, non viste).
// NON FATTO: passerella sopraelevata, torri di cemento (restano i pezzi della carta), giardini, campi da gioco. Torri di evaporazione e torre Michelin: web/mon-torridora.js.
import { } from './mon-comuni.js';

const ROSSO = '#a8452b', ROSSO_S = '#8f3a24', ARANCIO = '#bf5530', ASTA = '#7c3b27', CEMENTO = '#8e8a83', TETTO = '#9aa1a3', TETTO_B = '#8b9396',
  TRALICCIO = '#6f7478', VETRO_T = '#4a5560', PAVIM = '#7f8d96', VANO = '#5a2a1f';

export default {
  nome: 'Parco Dora (Strippaggio)',
  quadrato: 'q_394910_4993205',
  costruisci(t) {
    const { pezzoVicino, nascosti, lato, sagoma, archetto, blocco, metti, triangoli, quota, LISCIO } = t;

    // ---------- sistema ruotato
    const O = [-84.1, 847.8];
    const a = Math.atan2(783.7 - 847.8, 222.0 + 84.1);
    const U = [Math.cos(a), Math.sin(a)], V = [-U[1], U[0]];
    const Pm = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];

    // ---------- la carta: il tetto "capannone" e i piccoli pezzi delle colonne
    const tetto = pezzoVicino(113.1, 830.1);
    if (!tetto || tetto.d > 4 || tetto.e.d !== 'capannone' || tetto.e.r[0].length < 10) return false;
    nascosti.add(tetto.i);
    // colonne libere del capannone grande (file v = 59,4 / 84,4 / 104): le tre a v = 59,4 dentro le torri di cemento non si disegnano
    const PASSO = [74.2, 102.3, 123.2, 151.2, 172.2, 200.2, 221.2, 249.2, 270.2];
    const libere = [];
    for (const v of [59.4, 84.4, 104.0]) for (const u of PASSO) {
      if (v === 59.4 && (u === 74.2 || u === 123.2 || u === 172.2)) continue;
      libere.push([u, v]);
    }
    // colonne della tettoia: due file, v = 0,7 (sud) e 34,5 (nord, letta sulla carta); campate dal passo 21 / 28 m
    const CAMPATE = [4.2, 25.2, 53.2, 74.2, 102.3, 123.2, 151.2, 172.2, 200.2, 221.2, 249.2, 270.2, 298.2];
    const V_SUD = 0.7, V_NORD = 34.5;
    const colonne = [];
    for (const v of [V_SUD, V_NORD]) for (const u of CAMPATE) colonne.push([u, v]);
    let nascostiPiccoli = 0;
    for (const [u, v] of [...libere, ...colonne, ...PASSO.map((u) => [u, 59.4])]) {
      const [x, y] = Pm(u, v);
      const p = pezzoVicino(x, y);
      if (p && p.d < 1.6 && !p.e.n && !p.e.d && p.e.g - p.e.b < 4.5 && !nascosti.has(p.i)) { nascosti.add(p.i); nascostiPiccoli++; }
    }

    // ---------- quote
    const [cx0, cy0] = Pm(155, 17.6);
    const zr = quota(cx0, cy0);                       // suolo al centro della tettoia (scena)
    if (!isFinite(zr)) return false;
    const ZE = 20.3, ZC = 24.6, ZL = 26.0, ZP = 26.9;  // gronda, base del lucernario, cima del lucernario, colmo (stima)

    // ---------- attrezzi nostri
    const dentroFuori = (p, q, r, ref) => {
      const ab = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], ac = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
      const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
      const m = [(p[0] + q[0] + r[0]) / 3 - ref[0], (p[1] + q[1] + r[1]) / 3 - ref[1], (p[2] + q[2] + r[2]) / 3 - ref[2]];
      return n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0 ? [...p, ...q, ...r] : [...p, ...r, ...q];
    };
    // punto (u, v, z sopra zr) -> coordinate locali del pezzo messo in O: x = u, y = z, z = -v
    const L = (u, v, z) => [u, z, -v];
    const quad = (v, p, q, r, s, ref) => v.push(...dentroFuori(p, q, r, ref), ...dentroFuori(p, r, s, ref));
    const mettiL = (v, col) => metti(triangoli(v), col, O[0], O[1], zr, a, LISCIO);

    // barra tra due punti (u, v, z), nel piano u-z: spessore sp nel piano, larga w in v; senza testate
    const barre = [];
    const barra = (p0, p1, sp, w) => {
      const du = p1[0] - p0[0], dz = p1[2] - p0[2], len = Math.hypot(du, dz);
      const nu = (-dz / len) * sp / 2, nz = (du / len) * sp / 2;
      const E = (p, s, r) => L(p[0] + nu * s, p[1] + (w / 2) * r, p[2] + nz * s);
      const ref = L((p0[0] + p1[0]) / 2, p0[1], (p0[2] + p1[2]) / 2);
      quad(barre, E(p0, 1, 1), E(p1, 1, 1), E(p1, 1, -1), E(p0, 1, -1), ref);
      quad(barre, E(p0, -1, 1), E(p1, -1, 1), E(p1, -1, -1), E(p0, -1, -1), ref);
      quad(barre, E(p0, 1, 1), E(p1, 1, 1), E(p1, -1, 1), E(p0, -1, 1), ref);
      quad(barre, E(p0, 1, -1), E(p1, 1, -1), E(p1, -1, -1), E(p0, -1, -1), ref);
    };

    // ---------- pavimento sotto la tettoia (grigio-azzurro, dalle foto)
    {
      const [x, y] = Pm(152.75, 17.6);
      blocco(x, y, zr - 0.45, { lu: 316.5, h: 0.6, lv: 36.4, ang: a, col: PAVIM });
    }

    // ---------- una colonna: zoccolo, fusto a cassone rosso, finestre ad arco, (mensola e asta se e' della tettoia)
    const arco = (x, y, z, h, lar) => {
      for (const s of [1, -1]) {
        const l = s > 0 ? lato([x + U[0] * 0.62 - V[0] * 1.45, y + U[1] * 0.62 - V[1] * 1.45], [x + U[0] * 0.62 + V[0] * 1.45, y + U[1] * 0.62 + V[1] * 1.45])
          : lato([x - U[0] * 0.62 + V[0] * 1.45, y - U[1] * 0.62 + V[1] * 1.45], [x - U[0] * 0.62 - V[0] * 1.45, y - U[1] * 0.62 - V[1] * 1.45]);
        sagoma(l, 1.45, z, archetto(lar, h, 4), { col: VANO, sp: 0.05, d: -0.02 });
      }
    };
    const colonnaPiena = (u, v) => {
      const [x, y] = Pm(u, v);
      const zg = quota(x, y);
      const z0 = isFinite(zg) ? zg : zr;
      blocco(x, y, z0 - 0.8, { lu: 1.7, h: 1.8, lv: 3.3, ang: a, col: CEMENTO });                         // zoccolo
      blocco(x, y, z0 + 1.0, { lu: 1.2, h: 7.8, lv: 2.9, ang: a, col: ROSSO });                           // fusto a cassone
      arco(x, y, z0 + 3.2, 3.2, 1.1);
      blocco(x, y, z0 + 8.8, { lu: 2.3, h: 1.2, lv: 3.4, ang: a, col: ROSSO_S });                         // mensola
      blocco(x, y, z0 + 10.0, { lu: 0.8, h: ZE + zr - (z0 + 10.0), lv: 0.9, ang: a, col: ASTA });          // asta fino alla gronda
    };
    const colonnaLibera = (u, v) => {
      const [x, y] = Pm(u, v);
      const zg = quota(x, y);
      const z0 = isFinite(zg) ? zg : zr;
      const k = Math.abs(Math.sin(u * 12.9898 + v * 78.233) * 43758.5453) % 1;
      const H = 21 + 3 * k;
      blocco(x, y, z0 - 0.8, { lu: 1.7, h: 1.8, lv: 3.3, ang: a, col: CEMENTO });
      blocco(x, y, z0 + 1.0, { lu: 1.3, h: H - 1.0, lv: 2.9, ang: a, col: ARANCIO });
      arco(x, y, z0 + H - 6.5, 2.8, 1.0);
      blocco(x, y, z0 + H, { lu: 1.9, h: 0.7, lv: 3.3, ang: a, col: ROSSO_S });
      blocco(x, y, z0 + H + 0.7, { lu: 0.4, h: 7.3 + 2 * k, lv: 0.4, ang: a, col: ASTA });
    };
    for (const [u, v] of colonne) colonnaPiena(u, v);
    for (const [u, v] of libere) colonnaLibera(u, v);

    // ---------- tralicci laterali sopra le due file di colonne (da z = 16,4 a 20,3 sulla gronda)
    const ZB = 16.4, PANN = 6.0, U0 = -5.5, U1 = 311.0;
    for (const v of [-0.9, 36.1]) {                                   // sul bordo della copertura, sopra le colonne: si vede da fuori
      barra([U0, v, ZE - 0.25], [U1, v, ZE - 0.25], 0.5, 0.6);                  // corrente alto
      barra([U0, v, ZB + 0.25], [U1, v, ZB + 0.25], 0.5, 0.6);                  // corrente basso
      const n = Math.round((U1 - U0) / PANN), pw = (U1 - U0) / n;
      for (let k = 0; k < n; k++) {
        const u0 = U0 + k * pw, u1 = u0 + pw;
        const su = k % 2 === 0;
        barra([u0, v, su ? ZB + 0.25 : ZE - 0.25], [u1, v, su ? ZE - 0.25 : ZB + 0.25], 0.3, 0.4);
        if (k % 2 === 0) barra([u0, v, ZB + 0.25], [u0, v, ZE - 0.25], 0.3, 0.4);
      }
    }
    mettiL(barre, TRALICCIO);

    // ---------- copertura: due falde a pannelli per campata, lucernario di colmo, cappello
    {
      const VS = -0.9, VN = 36.1, VC = (VS + VN) / 2, w = 3.0, wc = 3.8;
      const bordi = [U0, ...CAMPATE.slice(1, -1).map((u) => u + 0.0), U1];
      const falde = [[], []];
      const ref = L(152, VC, ZE - 6);
      for (let k = 0; k + 1 < bordi.length; k++) {
        const u0 = bordi[k], u1 = bordi[k + 1], col = k % 2 === 0 ? 0 : 1;
        quad(falde[col], L(u0, VS, ZE), L(u1, VS, ZE), L(u1, VC - w, ZC), L(u0, VC - w, ZC), ref);
        quad(falde[col], L(u0, VN, ZE), L(u1, VN, ZE), L(u1, VC + w, ZC), L(u0, VC + w, ZC), ref);
        // cappello del lucernario
        quad(falde[col], L(u0, VC - wc, ZL), L(u1, VC - wc, ZL), L(u1, VC, ZP), L(u0, VC, ZP), ref);
        quad(falde[col], L(u0, VC + wc, ZL), L(u1, VC + wc, ZL), L(u1, VC, ZP), L(u0, VC, ZP), ref);
      }
      mettiL(falde[0], TETTO);
      mettiL(falde[1], TETTO_B);
      // vetri del lucernario (fascia scura) e gronda
      const vetri = [];
      quad(vetri, L(U0, VC - w, ZC), L(U1, VC - w, ZC), L(U1, VC - w, ZL), L(U0, VC - w, ZL), L(152, VC, ZC));
      quad(vetri, L(U0, VC + w, ZC), L(U1, VC + w, ZC), L(U1, VC + w, ZL), L(U0, VC + w, ZL), L(152, VC, ZC));
      mettiL(vetri, VETRO_T);
      const gronde = [];
      for (const v of [VS, VN]) quad(gronde, L(U0, v, ZE - 0.9), L(U1, v, ZE - 0.9), L(U1, v, ZE + 0.2), L(U0, v, ZE + 0.2), L(152, VC, ZE - 6));
      mettiL(gronde, TRALICCIO);
    }

    // ---------- spillo "i": quattro triangoli di area zero a quota del colmo, a meta' della tettoia (come mon-faro.js)
    for (const [dx, dy] of [[8, 8], [-8, -8], [8, -8], [-8, 8]]) {
      metti(triangoli([0, 0, 0, 0, 0, 0, 0, 0, 0]), CEMENTO, cx0 + dx, cy0 + dy, zr + ZP, 0, LISCIO);
    }
  },
};

// 10/12/2026: la tettoia sporge di circa 90 m nel quadrato a ovest (q_393910_4993205, x 910-1000). Lì la carta ha 7 pezzetti alti
// 3,5 m (basi delle colonne, senza nome) che spuntavano sotto la tettoia. Questo secondo oggetto li nasconde e basta: risponde false,
// quindi niente nome nell'elenco e niente spillo (come MAURIZIANO_OVEST in mon-mauriziano.js).
export const PARCO_DORA_OVEST = {
  nome: 'Parco Dora (Strippaggio)',
  quadrato: 'q_393910_4993205',
  costruisci(t) {
    t.edifici.forEach((e, i) => {
      const r = e.r && e.r[0]; // anello piatto: x, y, x, y...
      if (!r || !r.length || e.n || e.g - e.b >= 4.5) return;
      let x = 0, y = 0;
      for (let k = 0; k < r.length; k += 2) { x += r[k]; y += r[k + 1]; }
      x /= r.length / 2; y /= r.length / 2;
      if (x > 920 && x < 1000 && y > 860 && y < 912) t.nascosti.add(i);
    });
    return false;
  },
};
