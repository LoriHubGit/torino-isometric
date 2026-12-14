// Palazzo Barolo (Palazzo Falletti di Barolo), Via delle Orfane 7, all'angolo con Via Corte d'Appello.
//
// COSA SI COSTRUISCE (vedi ricerca/misure/barolo.md): due pezzi della carta tecnica del Comune, nascosti e rifatti.
//  1) il palazzo, con il nome "PALAZZO BAROLO": il blocco d'angolo con un piccolo cortile di luce dentro; la facciata lunga
//     su Via delle Orfane (45 m), quella corta su Via Corte d'Appello (12 m), un lato sul cortile grande a ovest;
//  2) l'annesso basso su Via Corte d'Appello (7,4 m), pezzo monumentale senza nome: nella foto aerea ha il tetto chiaro.
//
// ALTEZZA: la carta dà 11 m (ALT_EDIFIC) e una gronda a 12,0 m sopra il suolo, ma le foto (Gabinio, anni Venti, "Vista
// generale da sud"; sailko 2011) mostrano cinque file di finestre: piano terra, ammezzato, piano nobile con il balcone, due
// piani sopra e un grande cornicione. Con 12 m non ci starebbero, e il palazzo sarebbe più basso dei vicini (19-22 m nella
// carta) mentre in foto è il più alto. Qui si usa un'altezza stimata dalle foto, 20,5 m (ALTEZZA_DALLE_FOTO = false torna
// alla carta, con le file di finestre schiacciate). Il disaccordo è scritto in ricerca/misure/barolo.md.
//
// MISURE
// Verificate: pianta, cortile di luce, falde del tetto (calcolate dalla carta), annesso basso 7,4 m (carta tecnica,
//   web/data/area.json, letta il 14/11/2026); fine Seicento, Baroncelli, poi Alfieri a metà Settecento in stile rococò
//   (it.wikipedia "Palazzo Barolo", in ricerca/monumenti_da_fare.md).
// Dedotte (foto Gabinio "Vista generale da sud", "Prospetto, vista di scorcio da sud", sailko "Palazzo barolo, 10" e "11"):
//   angolo a bugne; balcone d'angolo al piano nobile con la ringhiera di ferro; piano terra con finestre a grata e cappelli
//   ad arco; ammezzato con finestre quadrate; piano nobile con persiane e timpani curvi; due piani sopra; cornicione grande;
//   portale ad arco tra lesene a bugne, con due finestre ovali ai lati e un balcone di pietra sopra; sopra il balcone una
//   finestra ad arco con lo stemma; intonaco chiaro color ocra pallido.
// Stima: altezza (20,5 m), quote delle file, 13 campate su Via delle Orfane con il portale in mezzo, colori, lato sul cortile e
//   cortile di luce (nessuna foto), annesso basso, abbaini e comignoli (dalla foto aerea 2023).
import { suolo, gronda } from './mon-comuni.js';

const ALTEZZA_DALLE_FOTO = true, H_FOTO = 20.5;

const INTONACO = '#d9cba9', INTONACO_SC = '#c9ba97', PIETRA = '#e6dcc4', BUGNATO = '#d2c4a2', ZOCCOLO = '#8f8a80',
  PERSIANA = '#7e7a6c', GRATA = '#3b4045', LEGNO = '#4a382c', FERRO = '#3d4044', COPPI = '#a5634c', TERRAZZA = '#d2cdc2',
  ABBAINO = '#d6cbb2';

export default {
  nome: 'Palazzo Barolo',
  costruisci(t) {
    const { cerca, pezzoVicino, anello, nascosti, lato, poligono, allarga, cornice, fascia, sagoma, archetto, rettangolo,
      finestra, blocco, capanna, disco, metti, triangoli, falde, zMin, LISCIO } = t;

    // ---------- i pezzi della carta
    const lista = cerca('PALAZZO BAROLO');
    if (!lista.length) return false;
    const [eB, iB] = lista[0];
    if (eB.r.length < 2 || Math.abs(eB.g - eB.b - 12) > 3) return false;
    const basso = pezzoVicino(64.7, 1892.4);
    const conBasso = basso && basso.d < 3 && basso.e.m && !basso.e.n && Math.abs(basso.e.g - basso.e.b - 7.4) < 2;
    nascosti.add(iB);
    if (conBasso) nascosti.add(basso.i);

    // ---------- aiuti (giroW e quotaTetto vengono da web/mon-chiablese.js, come in web/mon-cisterna.js)
    function giroW(e) {
      const p = anello(e), w = e.w[0].split(''), n = p.length;
      let A = 0;
      for (let k = 0; k < n; k++) { const [x0, y0] = p[k], [x1, y1] = p[(k + 1) % n]; A += x0 * y1 - x1 * y0; }
      if (A >= 0) return { p, w };
      return { p: p.slice().reverse(), w: p.map((_, j) => w[(((n - 2 - j) % n) + n) % n]) };
    }
    function quotaTetto(e, x, y, zG) {
      for (const anelli of e.f || []) {
        const a = anelli[0];
        let dentro = false;
        for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
          if ((a[i][1] > y) !== (a[j][1] > y) && x < ((a[j][0] - a[i][0]) * (y - a[i][1])) / (a[j][1] - a[i][1]) + a[i][0]) dentro = !dentro;
        }
        if (!dentro) continue;
        for (let k = 1; k + 1 < a.length; k++) {
          const [x0, y0, h0] = a[0], [x1, y1, h1] = a[k], [x2, y2, h2] = a[k + 1];
          const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
          if (Math.abs(det) < 0.5) continue;
          const pa = ((h1 - h0) * (y2 - y0) - (h2 - h0) * (y1 - y0)) / det, pb = ((x1 - x0) * (h2 - h0) - (x2 - x0) * (h1 - h0)) / det;
          return zG + h0 + pa * (x - x0) + pb * (y - y0);
        }
      }
      return null;
    }
    // punto dentro un anello [[x, y], ...] (bastano i primi due numeri di ogni punto)
    function dentroAnello(a, x, y) {
      let d = false;
      for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
        if ((a[i][1] > y) !== (a[j][1] > y) && x < ((a[j][0] - a[i][0]) * (y - a[i][1])) / (a[j][1] - a[i][1]) + a[i][0]) d = !d;
      }
      return d;
    }
    // le falde della carta senza i "tappi" piatti che stanno sopra un'altra falda. Il 14/11/2026 sul palazzo c'era un
    // triangolo piatto a +6 m sopra la falda vera (+3,5 m): sul banco galleggiava sul tetto. I dati non si toccano qui.
    function senzaTappi(e) {
      const piatta = (a) => Math.max(...a.map((p) => p[2])) - Math.min(...a.map((p) => p[2])) < 0.05;
      const f = (e.f || []).filter((an) => {
        const a = an[0];
        if (!piatta(a)) return true;
        const cx = a.reduce((s, p) => s + p[0], 0) / a.length, cy = a.reduce((s, p) => s + p[1], 0) / a.length;
        return !(e.f || []).some((altra) => altra !== an && !piatta(altra[0]) && dentroAnello(altra[0], cx, cy));
      });
      return { ...e, f };
    }
    // muri sotto i bordi delle falde che stanno sopra la gronda: timpani sui lati e bordi aperti tra due falde.
    // Sotto un colmo o un compluvio il muro resta coperto dal tetto e non si vede. Ogni muro sta 4 cm dentro la sua falda,
    // perché non tremoli con il muro del vicino sullo stesso filo.
    function muriSottoFalde(e, zG, col) {
      const v = [];
      let X0 = null, Y0 = null;
      for (const an of e.f || []) {
        const a = an[0];
        if (X0 === null) { X0 = a[0][0]; Y0 = a[0][1]; }
        let A = 0;
        for (let k = 0; k < a.length; k++) { const p0 = a[k], p1 = a[(k + 1) % a.length]; A += p0[0] * p1[1] - p1[0] * p0[1]; }
        const verso = A >= 0 ? 0.04 : -0.04;                                // l'interno della falda sta a sinistra se gira in senso antiorario
        for (let k = 0; k < a.length; k++) {
          const [xa, ya, ha] = a[k], [xb, yb, hb] = a[(k + 1) % a.length];
          const L = Math.hypot(xb - xa, yb - ya);
          if ((ha < 0.03 && hb < 0.03) || L < 0.05) continue;
          const nx = (-(yb - ya) / L) * verso, ny = ((xb - xa) / L) * verso;
          const xa1 = xa + nx - X0, za1 = Y0 - (ya + ny), xb1 = xb + nx - X0, zb1 = Y0 - (yb + ny);
          v.push(xa1, zG - 0.05, za1, xb1, zG - 0.05, zb1, xb1, zG + Math.max(0, hb), zb1,
            xa1, zG - 0.05, za1, xb1, zG + Math.max(0, hb), zb1, xa1, zG + Math.max(0, ha), za1);
        }
      }
      if (v.length) metti(triangoli(v), col, X0, Y0, 0, 0, LISCIO);
    }
    function conPersiane(l, s, z, larga, alta) {
      finestra(l, s, z, { larga, alta, telaio: PIETRA, margine: 0.13 });
      for (const k of [-1, 1]) sagoma(l, s + k * (larga / 2 + 0.13 + larga / 4), z, rettangolo(larga / 2, alta), { col: PERSIANA, d: 0.14 });
    }
    // timpano curvo (rococò) con la conchiglia in mezzo
    function timpanoCurvo(l, s, z, larga) {
      const pts = [];
      for (let k = 0; k <= 8; k++) { const q = Math.PI * (k / 8); pts.push([(larga / 2) * Math.cos(q), 0.6 * Math.sin(q)]); }
      sagoma(l, s, z + 0.18, pts, { col: PIETRA, sp: 0.15, d: 0.12 });
      const [x, y] = l.p(s, 0.2);
      blocco(x, y, z, { lu: larga + 0.1, h: 0.18, lv: 0.32, ang: l.ang, col: PIETRA });
      disco(l, s, z + 0.5, { r: 0.28, col: PIETRA, d: 0.3, sp: 0.08, tratti: 6 });
    }
    // cappello ad arco sopra le finestre del piano terra
    function cappello(l, s, z, larga) {
      const pts = [];
      for (let k = 0; k <= 6; k++) { const q = Math.PI * (k / 6); pts.push([(larga / 2) * Math.cos(q), 0.42 * Math.sin(q)]); }
      sagoma(l, s, z, pts, { col: PIETRA, sp: 0.12, d: 0.1 });
    }
    // finestra ovale (con la grata o il vetro) dentro una cornice ovale chiara
    function ovale(l, s, zc, rx, ry, col) {
      const el = (a, b) => { const p = []; for (let k = 0; k < 12; k++) { const q = (k / 12) * 2 * Math.PI; p.push([a * Math.cos(q), b * Math.sin(q)]); } return p; };
      sagoma(l, s, zc, el(rx + 0.22, ry + 0.22), { col: PIETRA, d: 0.1 });
      sagoma(l, s, zc, el(rx, ry), { col, d: 0.16 });
    }
    // bugne d'angolo: striscia verticale a fasce alterne, larga "lu", al punto s del lato
    function bugne(l, s, z, h, lu = 1.3) {
      const [x, y] = l.p(s, 0.1);
      blocco(x, y, z, { lu, h, lv: 0.2, ang: l.ang, col: BUGNATO, fin: { righe: 0.6 } });
    }
    function abbaino(e, l, s, zG, { dentro = 1.4, larga = 1.2, alta = 1.5, prof = 1.9 } = {}) {
      const [x, y] = l.p(s, -dentro);
      const zr = quotaTetto(e, x, y, zG);
      if (zr === null || zr < zG + 0.3) return;
      const [cx, cy] = l.p(s, -dentro - prof / 2);
      blocco(cx, cy, zr - 0.4, { lu: larga, h: alta + 0.4, lv: prof, ang: l.ang, col: ABBAINO });
      capanna(cx, cy, zr + alta, { lu: prof + 0.2, lv: larga + 0.3, h: 0.65, col: COPPI, colTimpano: ABBAINO, ang: l.ang + Math.PI / 2 });
      const lf = lato(l.p(0, -dentro), l.p(l.len, -dentro));
      finestra(lf, s, zr + 0.12, { larga: larga - 0.5, alta: alta - 0.45, telaio: PIETRA, margine: 0.08 });
    }

    // =====================================================================================================
    // 1) IL PALAZZO
    const z0 = suolo(t, eB);
    const zG = ALTEZZA_DALLE_FOTO ? eB.b - zMin + H_FOTO : gronda(t, eB);
    const H = zG - z0;
    const q = (m) => (m * H) / (H_FOTO - 0.5);                              // quote delle file, misurate sui 20 m della stima
    const { p: giro, w: segni } = giroW(eB);
    const buco = [];
    for (let i = 0; i < eB.r[1].length; i += 2) buco.push([eB.r[1][i], eB.r[1][i + 1]]);
    const tutti = giro.map((p, k) => ({ l: lato(p, giro[(k + 1) % giro.length]), w: segni[k] }));
    // la facciata su Via delle Orfane è il lato più lungo; quello prima (in senso antiorario) è su Via Corte d'Appello
    let iF = 0;
    tutti.forEach((x, k) => { if (x.l.len > tutti[iF].l.len) iF = k; });
    const fac = tutti[iF].l, sud = tutti[(iF + tutti.length - 1) % tutti.length].l;
    const conSud = tutti[(iF + tutti.length - 1) % tutti.length].w === '1' && Math.abs(sud.len - 12) < 3;
    const strada2 = [], cortile = [];
    tutti.forEach(({ l, w }, k) => {
      if (k === iF || (conSud && l === sud) || w !== '1' || l.len < 1) return;
      if (conSud && l.nx * sud.nx + l.ny * sud.ny > 0.9) strada2.push(l); else cortile.push(l);
    });

    poligono(giro, z0 - 1.5, H + 1.5, INTONACO, LISCIO, [buco]);
    cornice(giro, z0 - 1.5, 2.3, 0.12, ZOCCOLO, [buco]);
    cornice(giro, z0 + q(6.7), 0.4, 0.3, PIETRA, [buco]);                   // marcapiano sotto il piano nobile
    cornice(giro, zG - 1.5, 0.5, 0.35, PIETRA, [buco]);                     // cornicione in due gradini
    cornice(giro, zG - 1.0, 1.0, 0.85, PIETRA, [buco]);
    const eT = senzaTappi(eB);                                              // da qui in poi il tetto si legge da eT
    falde(eT, COPPI, zG);
    muriSottoFalde(eT, zG, INTONACO);

    // una campata qualsiasi su strada: cantina, piano terra con il cappello, ammezzato, piano nobile, due piani sopra
    function campataStrada(l, s, { terra = true } = {}) {
      const lz = lato(l.p(0, 0.25), l.p(l.len, 0.25));
      if (terra) {
        finestra(lz, s, z0 + 0.05, { larga: 0.8, alta: 0.5, col: GRATA });
        finestra(l, s, z0 + q(1.2), { larga: 1.3, alta: q(2.6), col: GRATA, telaio: PIETRA, margine: 0.14 });
        cappello(l, s, z0 + q(1.2) + q(2.6) + 0.25, 1.9);
        finestra(l, s, z0 + q(4.9), { larga: 1.0, alta: q(1.2), telaio: PIETRA, margine: 0.12 });
      }
      conPersiane(l, s, z0 + q(7.6), 1.35, q(3.6));
      timpanoCurvo(l, s, z0 + q(7.6) + q(3.6) + 0.25, 2.1);
      finestra(l, s, z0 + q(13.0), { larga: 1.15, alta: q(1.7), telaio: PIETRA, margine: 0.13 });
      finestra(l, s, z0 + q(16.2), { larga: 1.1, alta: q(1.7), telaio: PIETRA, margine: 0.13 });
    }
    // il lato su strada: zoccolo, fascia tra i piani alti, file di campate; "salta" = campate fatte a parte
    function facciataStrada(l, n, salta = () => false) {
      fascia(l, z0 - 1.5, { h: 2.3, sp: 0.25, col: ZOCCOLO });
      fascia(l, z0 + q(15.6), { h: 0.25, sp: 0.12, col: PIETRA });
      const P = l.len / n;
      for (let k = 0; k < n; k++) if (!salta(k)) campataStrada(l, (k + 0.5) * P);
      return P;
    }

    // ---------- Via delle Orfane: 13 campate, il portale nella settima, tra lesene a bugne
    const N = 13, M = 6;
    const P = facciataStrada(fac, N, (k) => k >= M - 1 && k <= M + 1);
    bugne(fac, 0.45, z0 - 1, H - 0.5);                                      // l'angolo con Via Corte d'Appello
    for (const s of [(M - 1) * P, (M + 2) * P]) bugne(fac, s, z0 - 1, H - 0.5, 1.0);
    {
      const s = (M + 0.5) * P, lz = lato(fac.p(0, 0.25), fac.p(fac.len, 0.25));
      // portale: arco di pietra, lunetta con la grata, portone di legno
      sagoma(lz, s, z0 - 0.4, archetto(3.5, q(6.0)), { col: PIETRA, d: 0.04 });
      sagoma(lz, s, z0 - 0.4, archetto(2.8, q(5.6)), { col: GRATA, d: 0.08 });
      sagoma(lz, s, z0 - 0.4, rettangolo(2.8, q(5.6) - 1.4), { col: LEGNO, d: 0.11 });
      // ai lati, le due finestre ovali con la grata (foto Gabinio "Prospetto")
      for (const k of [-1, 1]) {
        ovale(fac, s + k * P, z0 + q(2.6), 0.6, q(1.0), GRATA);
        conPersiane(fac, s + k * P, z0 + q(7.6), 1.35, q(3.6));
        sagoma(fac, s + k * P, z0 + q(6.85), rettangolo(1.9, 0.6), { col: PIETRA, d: 0.18, sp: 0.1 });   // davanzale a balaustra
        ovale(fac, s + k * P, z0 + q(13.9), 0.5, q(0.75), '#333b48');                                     // oculo
        finestra(fac, s + k * P, z0 + q(16.2), { larga: 1.1, alta: q(1.7), telaio: PIETRA, margine: 0.13 });
      }
      // balcone di pietra sopra il portale, su due mensole
      const [bx, by] = fac.p(s, 0.65);
      blocco(bx, by, z0 + q(6.4), { lu: P + 1.4, h: 0.45, lv: 1.3, ang: fac.ang, col: PIETRA });
      sagoma(fac, s, z0 + q(6.4) + 0.45, rettangolo(P + 1.3, 0.95), { col: PIETRA, d: 1.18, sp: 0.12 });
      for (const k of [-1, 1]) {
        const [x, y] = fac.p(s + k * (P / 2 + 0.62), 0.65);
        blocco(x, y, z0 + q(6.4) + 0.45, { lu: 0.14, h: 0.95, lv: 1.25, ang: fac.ang, col: PIETRA });
        const [mx, my] = fac.p(s + k * (P / 2 + 0.2), 0.45);
        blocco(mx, my, z0 + q(6.4) - 1.1, { lu: 0.45, h: 1.1, lv: 0.9, ang: fac.ang, col: PIETRA });
      }
      // finestra ad arco sopra il balcone, con lo stemma; sopra, l'oculo e la finestra dell'ultimo piano
      finestra(fac, s, z0 + q(7.4), { larga: 1.7, alta: q(4.0), arco: true, telaio: PIETRA, margine: 0.18 });
      disco(fac, s, z0 + q(12.6), { r: 0.75, col: PIETRA, d: 0.15, sp: 0.15, tratti: 10 });
      ovale(fac, s, z0 + q(14.3), 0.5, q(0.7), '#333b48');
      finestra(fac, s, z0 + q(16.2), { larga: 1.1, alta: q(1.7), telaio: PIETRA, margine: 0.13 });
    }

    // ---------- Via Corte d'Appello: tre campate tra due colonne di bugne, il balcone d'angolo al piano nobile
    if (conSud) {
      facciataStrada(sud, 3);
      bugne(sud, 0.45, z0 - 1, H - 0.5);
      bugne(sud, sud.len - 0.45, z0 - 1, H - 0.5);
      // balcone d'angolo: due lastre e la ringhiera di ferro, attorno allo spigolo
      const zb = z0 + q(6.4), lb = 3.4, pr = 1.1;
      const [ax, ay] = fac.p((lb - pr) / 2, pr / 2);
      blocco(ax, ay, zb, { lu: lb + pr, h: 0.4, lv: pr, ang: fac.ang, col: PIETRA });
      const [cx, cy] = sud.p(sud.len - lb / 2, pr / 2);
      blocco(cx, cy, zb, { lu: lb, h: 0.4, lv: pr, ang: sud.ang, col: PIETRA });
      sagoma(fac, (lb - pr) / 2, zb + 0.4, rettangolo(lb + pr, 1.0), { col: FERRO, d: pr - 0.05 });
      sagoma(sud, sud.len - lb / 2 + pr / 2, zb + 0.4, rettangolo(lb + pr, 1.0), { col: FERRO, d: pr - 0.05 });
      const lr1 = lato(fac.p(lb, 0), fac.p(lb, pr)), lr2 = lato(sud.p(sud.len - lb, pr), sud.p(sud.len - lb, 0));
      for (const lr of [lr1, lr2]) sagoma(lr, pr / 2, zb + 0.4, rettangolo(pr, 1.0), { col: FERRO, d: 0 });
      for (const [l, s] of [[fac, 1.2], [fac, lb - 0.4], [sud, sud.len - lb + 0.4]]) {   // mensole
        const [x, y] = l.p(s, 0.45);
        blocco(x, y, zb - 0.9, { lu: 0.4, h: 0.9, lv: 0.8, ang: l.ang, col: PIETRA });
      }
    }
    // ---------- il tratto più a ovest su Via Corte d'Appello, oltre l'annesso basso: come la facciata (stima)
    for (const l of strada2) {
      const n = Math.max(1, Math.round(l.len / 3.6));
      facciataStrada(l, n);
      bugne(l, l.len - 0.45, z0 - 1, H - 0.5);
    }
    // ---------- lato sul cortile grande e cortile di luce: finestre semplici sulle stesse file (stima)
    function fileSemplici(l, passo, terra = true) {
      if (l.len < 2.5) return;
      const n = Math.max(1, Math.round(l.len / passo)), Pc = l.len / n;
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) * Pc;
        if (terra) finestra(l, s, z0 + q(1.2), { larga: 1.2, alta: q(2.4), telaio: PIETRA, margine: 0.12 });
        if (terra) finestra(l, s, z0 + q(4.9), { larga: 1.0, alta: q(1.1), telaio: PIETRA, margine: 0.1 });
        finestra(l, s, z0 + q(7.6), { larga: 1.25, alta: q(3.2), telaio: PIETRA, margine: 0.12 });
        finestra(l, s, z0 + q(13.0), { larga: 1.1, alta: q(1.6), telaio: PIETRA, margine: 0.12 });
        finestra(l, s, z0 + q(16.2), { larga: 1.1, alta: q(1.6), telaio: PIETRA, margine: 0.12 });
      }
    }
    for (const l of cortile) fileSemplici(l, 3.6);
    // il cortile di luce: l'anello girato in senso orario, così "fuori" guarda dentro il cortile
    {
      const b = buco.slice();
      let A = 0;
      for (let k = 0; k < b.length; k++) { const [x0, y0] = b[k], [x1, y1] = b[(k + 1) % b.length]; A += x0 * y1 - x1 * y0; }
      if (A > 0) b.reverse();
      b.forEach((p, k) => fileSemplici(lato(p, b[(k + 1) % b.length]), 3.2, false));
    }

    // ---------- sul tetto: abbaini verso Via delle Orfane e Via Corte d'Appello, comignoli (foto aerea: macchie scure)
    for (let k = 0; k < 9; k++) if (Math.abs(k - 4) > 0) abbaino(eT, fac, 3.5 + (k * (fac.len - 7)) / 8, zG);
    if (conSud) for (const s of [3.5, 8.5]) abbaino(eT, sud, s, zG);
    for (const [l, s, d] of [[fac, 6, -5.5], [fac, 16, -6], [fac, 30, -5.5], [fac, 39, -6], [sud, 6, -6]]) {
      if (l === sud && !conSud) continue;
      const [x, y] = l.p(s, d), zr = quotaTetto(eT, x, y, zG);
      if (zr !== null) blocco(x, y, zr - 0.4, { lu: 0.8, h: 1.8, lv: 0.6, ang: l.ang, col: INTONACO_SC });
    }

    // =====================================================================================================
    // 2) L'ANNESSO BASSO SU VIA CORTE D'APPELLO: tetto piano chiaro a terrazza (foto aerea), finestre a grata (stima)
    if (conBasso) {
      const e = basso.e, a0 = suolo(t, e), aG = gronda(t, e), { p: g, w } = giroW(e);
      // i muri del palazzo che danno sulla terrazza dell'annesso: sopra il parapetto hanno le finestre (stima)
      for (const { l, w: segno } of tutti) {
        if (segno !== '0' || l.len < 3) continue;
        const [mx, my] = l.p(l.len / 2, 0.5);
        if (!dentroAnello(g, mx, my)) continue;
        const n = Math.max(1, Math.round(l.len / 3.6)), Pa = l.len / n;
        for (let j = 0; j < n; j++) {
          const s = (j + 0.5) * Pa;
          finestra(l, s, Math.max(z0 + q(7.6), aG + 1.3), { larga: 1.25, alta: q(3.0), telaio: PIETRA, margine: 0.12 });
          finestra(l, s, z0 + q(13.0), { larga: 1.1, alta: q(1.6), telaio: PIETRA, margine: 0.12 });
          finestra(l, s, z0 + q(16.2), { larga: 1.1, alta: q(1.6), telaio: PIETRA, margine: 0.12 });
        }
      }
      poligono(g, a0 - 1.5, aG - a0 + 1.5, INTONACO);
      cornice(g, a0 - 1.5, 2.3, 0.12, ZOCCOLO);
      cornice(g, aG - 0.45, 0.45, 0.35, PIETRA);
      poligono(allarga(g, -0.1), aG, 0.08, TERRAZZA);
      poligono(allarga(g, 0.08), aG, 0.9, INTONACO, LISCIO, [allarga(g, -0.15)]);   // parapetto della terrazza
      g.forEach((p, k) => {
        const l = lato(p, g[(k + 1) % g.length]);
        if (w[k] !== '1' || l.len < 4) return;
        const lz = lato(l.p(0, 0.12), l.p(l.len, 0.12));
        for (let j = 0; j < 3; j++) {
          const s = ((j + 0.5) * l.len) / 3;
          if (j === 1) sagoma(lz, s, a0 - 0.4, archetto(2.0, 3.6), { col: LEGNO, d: 0.04 });   // porta
          else finestra(l, s, a0 + 1.2, { larga: 1.2, alta: 2.2, col: GRATA, telaio: PIETRA, margine: 0.13 });
          finestra(l, s, a0 + 4.3, { larga: 1.1, alta: 1.6, telaio: PIETRA, margine: 0.12 });
        }
      });
    }
  },
};
