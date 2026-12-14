// Le piazze (07/11/2026). Lorenzo: «citazione omessa».
// Chi fa cosa:
// - pavimento: ogni piazza e ogni zona pedonale ha un suo "tappeto" appena sopra il terreno, e il disegno della
//   pietra si calcola punto per punto. Seconda versione (07/11/2026, Lorenzo: «citazione omessa»):
//   via la griglia di guide chiare, che sembrava carta a quadretti; al suo posto tre pavimenti presi dalle foto
//   vere (lastre a file come in Piazza Castello, cubetti ad archi grigi in San Carlo, porfido ad archi in
//   riquadri chiari in Piazza Vittorio) e la stella tra le fontane di Piazza Castello;
// - monumenti, fontane, vasche, chioschi, dehor: la pianta e il nome dalla carta del Comune, il tipo di statua
//   e le altezze da ricerca/statue_piazze.json quando ci sono, altrimenti stima (scritto nei crediti);
// - panchine, cestini, fontanelle ("toret"), rastrelliere: punti di OpenStreetMap (scripts/piazze.py).
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PIAZZE as PIAZZE_MONDO } from './piazze-dati.js';
import { scartoArea, daMondo } from './mondo.js';

// Le liste di piazze-dati.js (cose, panchine, cestini, "toret", rastrelliere, stelle) sono in metri del mondo (web/mondo.js):
// ogni quadrato ne prende solo quelle che cadono dentro di sé, portate nei suoi metri locali. Per il centro (scarto 0,
// lato 2000) restano le liste intere, come prima.
function listeDelQuadrato(P, dati, SCARTO) {
  const L = dati.lato;
  if (SCARTO[0] === 0 && SCARTO[1] === 0 && L >= 2000) return P;
  const dentro = (x, y) => x >= 0 && x < L && y >= 0 && y < L;
  const piatto = (lista, passo) => {
    const out = [];
    for (let i = 0; i + passo <= lista.length; i += passo) {
      const [x, y] = daMondo(SCARTO, [lista[i], lista[i + 1]]);
      if (dentro(x, y)) out.push(x, y, ...lista.slice(i + 2, i + passo));
    }
    return out;
  };
  const cose = [];
  for (const c of P.cose || []) {
    const a = c.r[0];
    let mx = 0, my = 0;
    for (let i = 0; i < a.length; i += 2) { mx += a[i]; my += a[i + 1]; }
    const [cx, cy] = daMondo(SCARTO, [mx / (a.length / 2), my / (a.length / 2)]);
    if (!dentro(cx, cy)) continue;
    cose.push({ ...c, r: c.r.map((anello) => anello.map((v, i) => v - SCARTO[i % 2])) });
  }
  const stelle = [];
  for (const [x, y, ...resto] of P.stelle || []) {
    const [lx, ly] = daMondo(SCARTO, [x, y]);
    if (dentro(lx, ly)) stelle.push([lx, ly, ...resto]);
  }
  return { ...P, cose, panchine: piatto(P.panchine || [], 3), cestini: piatto(P.cestini || [], 2), toret: piatto(P.toret || [], 2),
    bici: piatto(P.bici || [], 3), stelle };
}

// ret = { nx, ny }: quanti tratti ha la griglia del terreno disegnato (main.js), per lato
export async function aggiungiPiazze({ THREE, scena, quota, scenaX, scenaZ, dati, stilizza, dentroAnello, ret, cede }) { // 12/12/2026: `cede` (main.js) divide la costruzione in fette, vedi velocita_12-12.md
  // posizione della scena dell'angolo sud-ovest di questo quadrato (X = est, Z = sud): le coordinate dei pezzi si portano
  // nella scena con `x + DX` e `y + DZ` (nel centro DX = DZ = -1000, come il vecchio `- MEZZO`)
  const DX = scenaX(0), DZ = -scenaZ(0);
  const SCARTO = scartoArea(dati);
  // Quadrato nuovo (24/11/2026): le sue cose stanno dentro il suo file (chiave `piazze`, metri locali, scripts/piazze.py --area=...).
  // Il centro (e ogni quadrato senza la chiave) prende le liste in metri del mondo di piazze-dati.js, come prima.
  const PIAZZE = dati.piazze
    ? { stelle: [], ...dati.piazze, statue: { ...(PIAZZE_MONDO.statue || {}), ...(dati.piazze.statue || {}) } }
    : listeDelQuadrato(PIAZZE_MONDO, dati, SCARTO);
  const NX = ret.nx, NY = ret.ny;
  const anello = (a) => { const v = []; for (let i = 0; i < a.length; i += 2) v.push([a[i], a[i + 1]]); return v; };
  const areaFirmata = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length]; s += x0 * y1 - x1 * y0; } return s / 2; };
  const ponti = dati.ponti.map((p) => p.r[0]);
  const suPonte = (x, y) => ponti.some((a) => dentroAnello(a, x, y));

  // ---------------------------------------------------------------- pavimento
  // Riferimenti guardati il 07/11/2026: foto di Wikimedia Commons (Piazza Castello 2009, 2021 e 2024, Piazza San Carlo
  // 2022, Piazza Vittorio 2021 e 2024) e foto aerea del Comune 2023. Tre pavimenti torinesi:
  // - lastre di pietra chiara posate a file, ogni lastra di un tono un po' diverso (Piazza Castello). Lo stesso per le
  //   piazze e le vie pedonali senza un disegno loro: non le ho guardate una per una, è una scelta;
  // - cubetti grigi posati ad archi ("coda di pavone"), con fasce di lastre chiare per il lungo (Piazza San Carlo);
  // - cubetti di porfido ad archi, grigi misti a rosso-bruni, dentro grandi riquadri con una cornice di pietra chiara
  //   (Piazza Vittorio; colore e cornici rifatti il 16/11/2026 sulla foto aerea, vedi COLORI e lo shader).
  // Misure di lastre, archi e fasce e posizione delle fasce: stime dalle foto, non misure.
  // tipo 0 = lastre (piazza), 1 = lastre (zona pedonale), 2 = cordonata del bordo, 3 = come San Carlo, 4 = come Vittorio.
  // Colori e toni scelti sulla tavolozza vera dello stile 5: alla fine ogni pixel diventa il colore più vicino della
  // tavolozza, quindi un tono cambia qualcosa solo se salta a un altro colore. Con questi colori di partenza:
  // lastre x0,68 grigio scuro (#89847c), x0,95 grigio medio (#a49d96), x1,25 grigio chiaro (#beb7b2); porfido x0,58 /
  // x0,9 / x1,3 = #6d4d38 / #87644b / #a07d61 (fino al 12/11; dal 13/11 vedi COLORI); cubetti grigi = #6f6d64 / #89847c / #a49d96; fasce #a49d96 / #c2b6a8 /
  // #dcd1c7 (al sole; calcolato il 07/11/2026 rifacendo luce, saturazione e tavolozza come stili.js). Prima i toni erano
  // troppo vicini: la tavolozza li mangiava, e da media distanza la piazza restava piatta.
  // Porfido (13/11/2026): con '#866a62' veniva marrone (cotto spento, #6d4d38 / #87644b / #a07d61). Aggiungere alla
  // tavolozza un rosso-bruno spento avrebbe cambiato anche coppi, muri e comignoli (provato con la catena di stili.js
  // rifatta in Python: un colore nuovo vince su più di 70 combinazioni di colori e toni del resto della mappa). Allora si
  // cambia solo il colore di partenza, che ora cade sui rossi mattone già presenti: al sole #682622 / #8a372e / #aa4b3e.
  // Porfido (16/11/2026, Lorenzo: «citazione omessa»): misurato nella foto aerea del Comune 2023 e guardato in
  // foto vere da terra (ricerca/porfido_briglia_16-11.md). Non è rosso: è un grigio caldo, cubetti grigi misti a cubetti
  // rosso-bruni, con le cornici di pietra chiara un po' più chiare. Ora ogni cubetto (celle ferme di 12 cm, che da lontano
  // raddoppiano) è grigio (#8c8990: al sole #6f6d64 / #89847c / #a49d96, pietra grigia) o, uno su tre, rosso-bruno
  // (#846764: #6d4d38 / #87644b / #a07d61, cotto spento): visto da lontano la media è circa #88796b, vicina al colore della
  // foto aerea riportato alla scala della mappa (#8c7e6f). Nessun colore nuovo nella tavolozza.
  // 5 = grata dei parcheggi sotterranei (cavedi, vedi sotto). 6 = carreggiata di Piazza Vittorio (la classe "piazza" della
  // carta: la via centrale e le traverse tra i riquadri): cubetti grigi ad archi come San Carlo, senza le fasce. Nella foto
  // aerea è grigia, non porfido.
  const COLORI = { 0: '#a0a4ab', 1: '#a0a4ab', 2: '#c6c8cb', 3: '#8a8c90', 4: '#8c8990', 5: '#55585e', 6: '#8a8c90' };
  for (const k in COLORI) COLORI[k] = new THREE.Color(COLORI[k]);
  const lin = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
  // pezzi di pavimento che hanno il disegno della loro piazza: quelli con il centro entro il raggio (metri della mappa)
  // x, y in metri del mondo (web/mondo.js: dall'angolo sud-ovest del centro di prima); .map li porta nei metri locali dell'area
  // (per il centro lo scarto è 0 e i numeri restano uguali)
  const ZONE = [
    { nome: 'Piazza San Carlo', x: 362, y: 1100, raggio: 60, tipo: 3 },
    { nome: 'Piazza Vittorio Veneto', x: 1359, y: 787, raggio: 165, tipo: 4, carreggiata: 6 },
  ].map((z) => { const [x, y] = daMondo(SCARTO, [z.x, z.y]); return { ...z, x, y }; });
  const P = [], C = [], A = [], RQ = [];
  // st = [verso del disegno, tipo, centro del disegno x, y (metri dal centro della mappa)]; per Piazza Vittorio anche
  // [u0, u1, v0, v1]: il rettangolo del pezzo (un riquadro tra le traverse) lungo e di traverso rispetto alla piazza
  function vertice(x, y, z, st) {
    P.push(scenaX(x), z, scenaZ(y));
    COLORI[st[1]].toArray(C, C.length);
    A.push(st[0], st[1], st[2], st[3]);
    RQ.push(st[4] || 0, st[5] || 0, st[6] || 0, st[7] || 0);
  }
  // Pavimento steso sul terreno (13/11/2026). Prima ogni triangolo del pavimento era piatto tra i suoi 3 vertici e si
  // divideva a metà solo dove il terreno piegava più di 7 cm. Due difetti: (1) dove il terreno (una griglia di triangoli
  // suoi, 5 m) restava sopra il pavimento si vedeva una chiazza grigia senza lastre; (2) dove un triangolo si divideva e
  // il vicino no, sul lato comune restava uno scalino di qualche centimetro, e il passaggio finale, che cerca gli spigoli
  // nella profondità, lo disegnava come una riga chiara o scura lunga e dritta: i "graffi". Provato su Kaggle il 13/11
  // (foto/2026-11-13_difetti/prova_fessure: senza divisioni le righe spariscono e il terreno, colorato, esce a chiazze).
  // Ora ogni triangolo si taglia sulle stesse celle e diagonali del terreno: dentro ogni pezzo il terreno è piano, quindi
  // il pavimento gli sta esattamente "sopra" metri più su dappertutto, e due triangoli vicini hanno gli stessi vertici sul
  // lato comune (niente scalini).
  const LATO = dati.lato;
  const SX = LATO / NX, SY = LATO / NY; // passo dei vertici del terreno (main.js: PlaneGeometry)
  const ZV = new Float32Array((NX + 1) * (NY + 1)); // quote dei vertici del terreno, come le mette main.js
  for (let j = 0; j <= NY; j++) {
    if (cede && (j & 15) === 0) await cede();
    for (let i = 0; i <= NX; i++) ZV[j * (NX + 1) + i] = quota(i * SX, LATO - j * SY);
  }
  const zv = (i, j) => ZV[j * (NX + 1) + i];
  // quota della superficie disegnata del terreno (non quella interpolata dei dati): ogni cella è divisa in due triangoli
  // dalla diagonale da sud-ovest a nord-est, come fa PlaneGeometry
  function quotaMaglia(x, y) {
    const fu = x / SX, fv = (LATO - y) / SY;
    const i = Math.min(NX - 1, Math.max(0, Math.floor(fu))), j = Math.min(NY - 1, Math.max(0, Math.floor(fv)));
    const u = fu - i, v = fv - j;
    const za = zv(i, j), zb = zv(i, j + 1), zc = zv(i + 1, j + 1), zd = zv(i + 1, j);
    return u + v <= 1 ? za + u * (zd - za) + v * (zb - za) : zc + (1 - u) * (zb - zc) + (1 - v) * (zd - zc);
  }
  // taglia un poligono convesso (lista di [x, y]) tenendo la parte dove f >= 0 (f lineare)
  function taglia(poli, f) {
    const out = [];
    for (let k = 0; k < poli.length; k++) {
      const a = poli[k], b = poli[(k + 1) % poli.length], fa = f(a), fb = f(b);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
    }
    return out;
  }
  function mettiTri(a, b, c, st, sopra) {
    const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3;
    if (suPonte(cx, cy)) return;
    // si guarda in su: i vertici vanno in senso antiorario visto da sopra (nella scena Z va verso sud)
    const giro = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(giro) < 1e-7) return; // pezzo senza area
    const [p, q, r] = giro >= 0 ? [a, b, c] : [a, c, b];
    for (const v of [p, q, r]) vertice(v[0], v[1], quotaMaglia(v[0], v[1]) + sopra, st);
  }
  function triangolo(a, b, c, st, sopra) {
    const xs = [a[0], b[0], c[0]], ys = [a[1], b[1], c[1]];
    const i0 = Math.max(0, Math.floor(Math.min(...xs) / SX)), i1 = Math.min(NX - 1, Math.floor(Math.max(...xs) / SX));
    const j0 = Math.max(0, Math.floor((LATO - Math.max(...ys)) / SY)), j1 = Math.min(NY - 1, Math.floor((LATO - Math.min(...ys)) / SY));
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const x0 = i * SX, x1 = (i + 1) * SX, yN = LATO - j * SY, yS = LATO - (j + 1) * SY;
        let p = [a, b, c];
        // sul bordo della griglia non si taglia verso fuori: lì vale il piano della cella di bordo
        if (i > 0) p = taglia(p, (q) => q[0] - x0);
        if (i < NX - 1 && p.length) p = taglia(p, (q) => x1 - q[0]);
        if (j > 0 && p.length) p = taglia(p, (q) => yN - q[1]);
        if (j < NY - 1 && p.length) p = taglia(p, (q) => q[1] - yS);
        if (p.length < 3) continue;
        const g = (q) => 1 - (q[0] - x0) / SX - (yN - q[1]) / SY; // >= 0: il triangolo nord-ovest della cella
        for (const parte of [taglia(p, g), taglia(p, (q) => -g(q))]) {
          for (let k = 1; k + 1 < parte.length; k++) mettiTri(parte[0], parte[k], parte[k + 1], st, sopra);
        }
      }
    }
  }
  // verso principale di una pianta: media dei lati pesata sulla lunghezza, con gli angoli presi a 90° l'uno dall'altro
  function verso(p) {
    let sx = 0, sy = 0;
    for (let i = 0; i < p.length; i++) {
      const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length];
      const l = Math.hypot(x1 - x0, y1 - y0), t = Math.atan2(y1 - y0, x1 - x0) * 4;
      sx += l * Math.cos(t); sy += l * Math.sin(t);
    }
    return Math.atan2(sy, sx) / 4;
  }
  const centroide = (p) => {
    let a = 0, x = 0, y = 0;
    for (let i = 0; i < p.length; i++) {
      const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length], k = x0 * y1 - x1 * y0;
      a += k; x += (x0 + x1) * k; y += (y0 + y1) * k;
    }
    return Math.abs(a) < 1e-6 ? p[0] : [x / (3 * a), y / (3 * a)];
  };
  // Sutherland-Hodgman: ritaglia un anello al quadrato [0, 2*MEZZO] (un passaggio per lato). Senza, i pedonali
  // che escono dal bordo della mappa finivano nel vuoto come moli.
  const ritaglia = (p) => {
    const L = dati.lato;
    const lati = [[0, (q) => q[0] >= 0, (a, b) => { const t = (0 - a[0]) / (b[0] - a[0]); return [0, a[1] + t * (b[1] - a[1])]; }],
      [1, (q) => q[0] <= L, (a, b) => { const t = (L - a[0]) / (b[0] - a[0]); return [L, a[1] + t * (b[1] - a[1])]; }],
      [2, (q) => q[1] >= 0, (a, b) => { const t = (0 - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), 0]; }],
      [3, (q) => q[1] <= L, (a, b) => { const t = (L - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), L]; }]];
    for (const [, dentro, inters] of lati) {
      const out = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length];
        if (dentro(b)) { if (!dentro(a)) out.push(inters(a, b)); out.push(b); } else if (dentro(a)) out.push(inters(a, b));
      }
      p = out;
      if (p.length < 3) return [];
    }
    return p;
  };
  const pavimenti = [];
  for (const s of dati.suolo) {
    if (cede) await cede();
    const base = s.t === 'piazza' ? 0 : s.t === 'pedonale' ? 1 : -1;
    if (base < 0) continue;
    const anelli0 = s.r.map(anello).map((p) => p.filter((q, i) => i === 0 || q[0] !== p[i - 1][0] || q[1] !== p[i - 1][1]));
    // ritaglio al quadrato; se il contorno sparisce il pezzo è tutto fuori, i buchi che spariscono si scartano
    if (anelli0[0].length < 3) continue;
    const anelli = anelli0.map(ritaglia).filter((p) => p.length >= 3);
    if (!anelli.length || ritaglia(anelli0[0]).length < 3) continue;
    // `o` = ancora scritta nei dati per un pezzo tagliato sul bordo del quadrato (scripts/dividi_quadrati.py): centro e verso
    // del pezzo intero, così il disegno del pavimento non cambia sul taglio
    const c = s.o ? [s.o[0], s.o[1]] : centroide(anelli[0]);
    const zona = ZONE.find((z) => Math.hypot(c[0] - z.x, c[1] - z.y) < z.raggio);
    const tipo = !zona ? base : s.t === 'piazza' && zona.carreggiata ? zona.carreggiata : zona.tipo;
    pavimenti.push({ s, anelli, c, area: Math.abs(areaFirmata(anelli[0])), ang: s.o ? s.o[2] : verso(anelli[0]), zona, tipo });
  }
  // Grate dei parcheggi sotterranei (13/11/2026). Nella carta le piazze hanno dei buchi dove c'è un manufatto che questa
  // mappa non legge. Quelli piccoli e "vuoti" (dentro non c'è un altro pezzo di suolo, un palazzo, un monumento, una
  // fontana o un chiosco) sono quasi tutti cavedi, le grate d'aria dei parcheggi sotto le piazze: controllato sulla carta
  // il 13/11 (strato "manufatti"): 101 cavedi, 4 scale di sicurezza, 4 scale e 1 rampa su 116 buchi così; sono le file
  // lungo i portici di San Carlo e di Piazza Vittorio. Prima restavano vuoti, con la cordonata chiara tutt'intorno, e
  // sembravano anelli bianchi. Ora sono una grata scura a filo del pavimento, senza cordonata.
  const conBox = (r) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); } return { r, x0, y0, x1, y1 }; };
  const coperture = [...dati.suolo.map((s) => ({ s, ...conBox(s.r[0]) })), ...dati.edifici.map((e) => conBox(e.r[0])), ...(PIAZZE.cose || []).map((c) => conBox(c.r[0]))];
  let contaGrate = 0;
  for (const pv of pavimenti) {
    if (cede) await cede();
    pv.grate = new Set();
    pv.anelli.forEach((h, k) => {
      if (k === 0 || Math.abs(areaFirmata(h)) >= 130) return;
      let x = 0, y = 0;
      for (const [hx, hy] of h) { x += hx; y += hy; }
      x /= h.length; y /= h.length;
      const pieno = coperture.some((o) => o.s !== pv.s && x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1 && dentroAnello(o.r, x, y));
      if (!pieno) { pv.grate.add(k); contaGrate++; }
    });
  }
  // una zona prende verso e centro dal suo pezzo più grande, così il disegno continua da un pezzo all'altro;
  // il verso si gira perché "x" vada lungo il lato lungo della piazza (le fasce di San Carlo vanno per il lungo)
  for (const z of ZONE) {
    const parti = pavimenti.filter((p) => p.zona === z);
    z.pezzi = parti.length;
    if (!parti.length) continue;
    const g = parti.reduce((m, p) => (p.area > m.area ? p : m));
    let ang = g.ang;
    const ext = (u) => { const v = g.anelli[0].map(([x, y]) => x * u[0] + y * u[1]); return Math.max(...v) - Math.min(...v); };
    if (ext([-Math.sin(ang), Math.cos(ang)]) > ext([Math.cos(ang), Math.sin(ang)])) ang += Math.PI / 2;
    for (const p of parti) { p.ang = ang; p.c = g.c; }
  }
  let contaPiazze = 0;
  for (const pv of pavimenti) {
    if (cede) await cede();
    const { anelli } = pv;
    const st = [pv.ang, pv.tipo, pv.c[0] + DX, pv.c[1] + DZ];
    if (pv.tipo === 4) { // Piazza Vittorio: il rettangolo del riquadro, per la cornice interna (vedi lo shader)
      const cu = Math.cos(pv.ang), su = Math.sin(pv.ang);
      const u = anelli[0].map(([x, y]) => (x - pv.c[0]) * cu + (y - pv.c[1]) * su);
      const v = anelli[0].map(([x, y]) => -(x - pv.c[0]) * su + (y - pv.c[1]) * cu);
      st.push(Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v));
    }
    const v2 = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
    const tutti = anelli.flat();
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v2(anelli[0]), anelli.slice(1).map(v2))) {
      triangolo(tutti[i], tutti[j], tutti[k], st, 0.1);
      if (cede) await cede();
    }
    // cordonata chiara lungo i bordi, dentro la piazza: contorno antiorario, buchi orari (l'interno sta a sinistra).
    // Dove il contorno fa una punta (va avanti e torna quasi indietro) la cordonata uscirebbe di traverso come una
    // scheggia chiara: lì si salta.
    const dir = (p, i) => { const [x0, y0] = p[i % p.length], [x1, y1] = p[(i + 1) % p.length], l = Math.hypot(x1 - x0, y1 - y0) || 1; return [(x1 - x0) / l, (y1 - y0) / l]; };
    // le grate (vedi sopra): il buco si riempie di metallo scuro, senza cordonata intorno
    for (const n of pv.grate) {
      const h = anelli[n];
      const cg = centroide(h);
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v2(h), [])) triangolo(h[i], h[j], h[k], [verso(h), 5, cg[0] + DX, cg[1] + DZ], 0.1);
    }
    for (const [n, p] of anelli.entries()) {
      if (cede) await cede();
      if (pv.grate.has(n)) continue;
      const giusto = n === 0 ? areaFirmata(p) > 0 : areaFirmata(p) < 0;
      const q = giusto ? p : p.slice().reverse();
      for (let i = 0; i < q.length; i++) {
        const [x0, y0] = q[i], [x1, y1] = q[(i + 1) % q.length];
        const l = Math.hypot(x1 - x0, y1 - y0);
        if (l < 0.4) continue;
        const d0 = dir(q, i), dp = dir(q, i + q.length - 1), dn = dir(q, i + 1);
        if (d0[0] * dp[0] + d0[1] * dp[1] < -0.8 || d0[0] * dn[0] + d0[1] * dn[1] < -0.8) continue;
        const nx = -(y1 - y0) / l * 0.7, ny = (x1 - x0) / l * 0.7, a = Math.atan2(y1 - y0, x1 - x0);
        const sc = [a, 2, x0 + DX, y0 + DZ];
        triangolo([x0, y0], [x1, y1], [x1 + nx, y1 + ny], sc, 0.13);
        triangolo([x0, y0], [x1 + nx, y1 + ny], [x0 + nx, y0 + ny], sc, 0.13);
        if (cede && (i & 63) === 63) await cede();
      }
    }
    contaPiazze++;
  }
  const geoPav = new THREE.BufferGeometry();
  geoPav.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geoPav.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geoPav.setAttribute('piastra', new THREE.Float32BufferAttribute(A, 4));
  geoPav.setAttribute('riquadro', new THREE.Float32BufferAttribute(RQ, 4));
  const nor = new Float32Array(P.length);
  for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
  geoPav.setAttribute('normal', new THREE.BufferAttribute(nor, 3));

  // stella di pietra a 8 punte tra le 4 fontane di Piazza Castello (si vede nella foto aerea 2023): ogni punta ha una
  // metà chiara e una scura, come nelle rose dei venti. Centro, verso e grandezza da scripts/piazze.py.
  const stella = (PIAZZE.stelle || [])[0];
  const glslStella = !stella ? '' : `
        {
          const float RS = ${stella[3].toFixed(2)};
          vec2 sr = vPianta - vec2(${(stella[0] + DX).toFixed(2)}, ${(stella[1] + DZ).toFixed(2)});
          float sd = length(sr);
          if (sd < RS) {
            const float SETT = 0.7853982;
            float a = atan(sr.y, sr.x) - ${stella[2].toFixed(4)};
            float k = floor(a / SETT), t = a / SETT - k;
            bool lunga = mod(k, 2.0) < 0.5;
            vec2 pp = sd * vec2(cos(a - k * SETT), sin(a - k * SETT)); // il punto, con la punta k sull'asse x
            vec2 pa = vec2(lunga ? RS : RS * 0.6, 0.0);
            vec2 pv = RS * 0.2 * vec2(cos(SETT * 0.5), sin(SETT * 0.5));
            vec2 pb = (lunga ? RS * 0.6 : RS) * vec2(cos(SETT), sin(SETT));
            vec2 e0 = t < 0.5 ? pa : pv, e1 = t < 0.5 ? pv : pb;
            vec2 l = e1 - e0, w = pp - e0;
            if (l.x * w.y - l.y * w.x > 0.0) { diffuseColor.rgb = t < 0.5 ? ${lin('#d4d6da')} : ${lin('#6a6d72')}; f = 1.0; }
          }
        }`;
  const matPav = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 });
  matPav.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 piastra;\nattribute vec4 riquadro;\nvarying vec4 vPiastra;\nvarying vec4 vRiquadro;\nvarying vec2 vPianta;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPiastra = piastra;\nvRiquadro = riquadro;\nvec4 mondoP = modelMatrix * vec4(position, 1.0);\nvPianta = vec2(mondoP.x, -mondoP.z);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vPiastra;
        varying vec4 vRiquadro;
        varying vec2 vPianta;
        float casoP(vec2 c) { return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        // q = metri lungo e di traverso rispetto ai lati della piazza, contati dal centro del disegno;
        // px = quanti metri vale un pixel della mappa
        float tipo = floor(vPiastra.y + 0.5);
        vec2 d = vec2(cos(vPiastra.x), sin(vPiastra.x));
        vec2 rel = vPianta - vPiastra.zw;
        vec2 q = vec2(dot(rel, d), dot(rel, vec2(-d.y, d.x)));
        float px = max(length(vec2(dFdx(q.x), dFdy(q.x))), length(vec2(dFdx(q.y), dFdy(q.y))));
        float f = 1.0;
        if (tipo > 4.5 && tipo < 5.5) {
          // grata di un parcheggio sotterraneo: metallo scuro; da vicino le sbarre, una ogni 50 cm
          if (px < 0.12 && fract(q.x / 0.5) * 0.5 < px) f = 1.35;
        } else if (tipo > 1.5 && tipo < 2.5) {
          // cordonata: blocchi da 90 cm lungo il bordo
          if (px < 0.25 && fract(q.x / 0.9) * 0.9 < px) f = 0.7;
        } else {
          // fasce di lastre chiare, larghe 1,6 m ma mai meno di un pixel: San Carlo due per il lungo, a 14 m dal
          // centro; Vittorio riquadri di 20 x 14 m (circa come nella foto aerea)
          float mezza = max(0.8, 0.55 * px);
          bool fascia = false;
          if (tipo > 3.5 && tipo < 4.5) {
            // Piazza Vittorio (16/11/2026, dalla foto aerea 2023): ogni riquadro tra le traverse ha, oltre alla cordonata
            // del bordo, una cornice di pietra chiara larga circa 1 m, 6 m dentro il bordo (misure stimate dalla foto).
            // Prima: una griglia fitta di fasce ogni 20 x 14 m, che nella foto non c'è.
            vec4 R = vRiquadro;
            float mc = max(0.5, 0.55 * px), I = 6.0;
            bool dentroU = q.x > R.x + I - mc && q.x < R.y - I + mc, dentroV = q.y > R.z + I - mc && q.y < R.w - I + mc;
            fascia = (dentroV && (abs(q.x - R.x - I) < mc || abs(q.x - R.y + I) < mc))
              || (dentroU && (abs(q.y - R.z - I) < mc || abs(q.y - R.w + I) < mc));
          }
          else if (tipo > 2.5 && tipo < 3.5) fascia = abs(abs(q.y) - 14.0) < mezza;
          if (tipo < 1.5 || fascia) {
            // lastre a correre: file larghe 80 cm (60 nelle vie pedonali e nelle fasce), lunghe tra 1,5 e 2,4 volte la
            // larghezza, giunti sfalsati a caso; tre toni (scuro, medio, chiaro). Da lontano le lastre raddoppiano, così
            // una fila vale sempre almeno 2-3 pixel: più piccole diventerebbero puntini (la prima versione sembrava
            // sabbia). Ancora più lontano le lastre scure e chiare si fanno rare, poi resta il grigio medio.
            float lv0 = (tipo < 0.5 && !fascia) ? 0.8 : 0.6;
            float s = exp2(max(0.0, ceil(log2(px / (lv0 * 0.4)))));
            float lv = lv0 * s;
            float riga = floor(q.y / lv);
            float lu = lv * (1.5 + 0.9 * casoP(vec2(riga, 7.31)));
            float u = q.x / lu + casoP(vec2(riga, 3.17));
            float r = casoP(vec2(floor(u), riga * 1.37 + 0.5));
            // poche lastre diverse, come nelle foto di Piazza Castello (con una su tre diversa sembrava una mimetica)
            float pScuro = s < 2.5 ? 0.07 : s < 4.5 ? 0.03 : 0.0;
            float pChiaro = s < 2.5 ? 0.13 : s < 4.5 ? 0.06 : 0.0;
            f = r < pScuro ? 0.68 : (r > 1.0 - pChiaro ? 1.25 : 0.95);
            if (s < 1.5 && px < 0.2 && (fract(u) * lu < px || fract(q.y / lv) * lv < px)) f = 0.6; // giunti, solo da vicino
            if (fascia) diffuseColor.rgb = ${lin('#bcbfc3')};
          } else {
            // cubetti ad archi ("coda di pavone"): ventagli larghi 1,6 m in file sfalsate, ognuno copre la base di quelli
            // della fila sopra; si vede l'arco di ogni ventaglio e, da vicinissimo, due archi dentro. Un ventaglio su
            // quattro è più chiaro. Da lontano raddoppiano una volta, poi resta il colore.
            float s = px < 0.25 ? 1.0 : 2.0;
            float W = 1.6 * s, H = 0.8 * s, R = 0.98 * s;
            vec2 cB = vec2(0.0);
            float dB = 0.0;
            float j0 = floor(q.y / H);
            for (int k = -1; k <= 2; k++) {
              float j = j0 + float(k);
              float off = mod(j, 2.0) * 0.5;
              vec2 c = vec2((floor(q.x / W - off + 0.5) + off) * W, j * H);
              float dd = length(q - c);
              if (dd < R) { cB = c; dB = dd; break; }
            }
            f = 0.9;
            bool porfido = tipo > 3.5 && tipo < 4.5;
            if (px < 0.5) {
              if (!porfido && casoP(cB * 0.731) < 0.25) f = 1.3;
              if (dB > R - px) f = 0.58;
              if (s < 1.5 && px < 0.12 && (abs(dB - R / 3.0) < px * 0.5 || abs(dB - R * 0.667) < px * 0.5)) f = 0.58;
            }
            if (porfido) {
              // Piazza Vittorio (16/11/2026): cubetti misti come nelle foto da terra, in celle ferme di 12 cm che da lontano
              // raddoppiano (mai meno di un pixel): uno su tre rosso-bruno, gli altri grigi, uno su dieci grigio chiaro.
              // Da lontano i due colori si mescolano a puntini e insieme danno il grigio caldo della foto aerea.
              float lc = 0.12 * exp2(max(0.0, ceil(log2(px / 0.12))));
              float rc = casoP(floor(q / lc) + vec2(0.37, 0.71));
              if (rc < 0.34) diffuseColor.rgb = ${lin('#846764')};
              else if (rc > 0.9 && f > 0.6) f = 1.3;
            }
          }
        }
        ${glslStella}
        diffuseColor.rgb *= f;
      }`);
  };
  const pavimento = new THREE.Mesh(geoPav, stilizza(matPav, { piazza: true }));
  pavimento.receiveShadow = true;
  scena.add(pavimento);

  // ---------------------------------------------------------------- monumenti, fontane, chioschi
  const pezzi = [];
  function metti(geo, colore, x, y, z, ang = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    g.computeVertexNormals();
    g.rotateY(ang);
    g.translate(scenaX(x), z, scenaZ(y));
    const col = new THREE.Color(colore), n = g.attributes.position.count, cc = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.toArray(cc, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    pezzi.push(g);
  }
  const scatola = (lu, h, lv, dx = 0, dy = 0, dz = 0) => new THREE.BoxGeometry(lu, h, lv).translate(dx, dy + h / 2, dz);
  const tornio = (prof, n = 8) => new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(Math.max(0.001, r), h)), n);
  // solido con la pianta della carta (anelli in metri), da z0 a z0 + h
  function prisma(anelli, z0, h, colore) {
    const forma = new THREE.Shape(anelli[0].map(([x, y]) => new THREE.Vector2(x + DX, y + DZ)));
    for (const b of anelli.slice(1)) forma.holes.push(new THREE.Path(b.map(([x, y]) => new THREE.Vector2(x + DX, y + DZ))));
    const geo = new THREE.ExtrudeGeometry(forma, { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    metti(geo, colore, -DX, -DZ, z0); // la forma è già nella scena: lo spostamento di metti() deve dare zero
  }
  function allarga(p0, d) {
    const p = areaFirmata(p0) >= 0 ? p0 : p0.slice().reverse(), n = p.length, out = [];
    for (let i = 0; i < n; i++) {
      const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n];
      const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
      const n1 = [(b[1] - a[1]) / l1, -(b[0] - a[0]) / l1], n2 = [(c[1] - b[1]) / l2, -(c[0] - b[0]) / l2];
      let mx = n1[0] + n2[0], my = n1[1] + n2[1];
      const m = Math.hypot(mx, my) || 1;
      mx /= m; my /= m;
      const k = d / Math.max(0.4, mx * n1[0] + my * n1[1]);
      out.push([b[0] + mx * k, b[1] + my * k]);
    }
    return out;
  }
  // centro, verso e misure di una pianta (il rettangolo più stretto lungo il lato più lungo)
  function misure(p) {
    let cx = 0, cy = 0;
    for (const [x, y] of p) { cx += x; cy += y; }
    cx /= p.length; cy /= p.length;
    let best = 0, ang = 0;
    for (let i = 0; i < p.length; i++) {
      const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length];
      const l = Math.hypot(x1 - x0, y1 - y0);
      if (l > best) { best = l; ang = Math.atan2(y1 - y0, x1 - x0); }
    }
    const c = Math.cos(ang), s = Math.sin(ang);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, y] of p) {
      const u = (x - cx) * c + (y - cy) * s, v = -(x - cx) * s + (y - cy) * c;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    const um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
    return { cx: cx + um * c - vm * s, cy: cy + um * s + vm * c, ang, lu: u1 - u0, lv: v1 - v0 };
  }

  // Figure di statua, alte 1 (si scalano), rivolte verso +X. Forme da giocattolo: si legge la sagoma, non il viso.
  function persona(s, dx = 0, dz = 0) {
    return [
      scatola(0.2 * s, 0.46 * s, 0.28 * s, dx, 0, dz),                    // gambe e veste
      scatola(0.24 * s, 0.34 * s, 0.34 * s, dx, 0.46 * s, dz),            // busto
      scatola(0.12 * s, 0.3 * s, 0.09 * s, dx + 0.02 * s, 0.48 * s, dz + 0.21 * s),
      scatola(0.12 * s, 0.3 * s, 0.09 * s, dx + 0.02 * s, 0.48 * s, dz - 0.21 * s),
      new THREE.SphereGeometry(0.085 * s, 6, 4).translate(dx, 0.89 * s, dz),
    ];
  }
  function cavallo(s, dx = 0, dz = 0) {
    const collo = scatola(0.12 * s, 0.3 * s, 0.13 * s).rotateZ(-0.55).translate(dx + 0.27 * s, 0.38 * s, dz);
    const coda = scatola(0.05 * s, 0.26 * s, 0.05 * s).rotateZ(0.5).translate(dx - 0.32 * s, 0.24 * s, dz);
    const g = [scatola(0.6 * s, 0.22 * s, 0.2 * s, dx, 0.3 * s, dz), collo, coda,
      scatola(0.2 * s, 0.09 * s, 0.09 * s, dx + 0.44 * s, 0.62 * s, dz)];
    for (const [lx, lz] of [[0.24, 0.06], [0.24, -0.06], [-0.22, 0.06], [-0.22, -0.06]]) g.push(scatola(0.06 * s, 0.31 * s, 0.06 * s, dx + lx * s, 0, dz + lz * s));
    // cavaliere
    g.push(scatola(0.1 * s, 0.17 * s, 0.26 * s, dx, 0.44 * s, dz), scatola(0.15 * s, 0.24 * s, 0.19 * s, dx - 0.02 * s, 0.52 * s, dz),
      new THREE.SphereGeometry(0.06 * s, 6, 4).translate(dx - 0.01 * s, 0.82 * s, dz));
    return g;
  }
  const BRONZO = '#56604f', MARMO = '#e3ded1', PIETRA = '#b8b2a5', GRANITO = '#a39e93', CORNICE = '#c9c3b5', ACQUA = '#4d8fc2';
  const STATUE = PIAZZE.statue || {};
  // tipo di statua dal nome, quando la ricerca non c'è: solo i casi noti, il resto "in piedi" (stima)
  function tipoDa(nome, lato) {
    const s = STATUE[nome];
    if (s && s.tipo) return s.tipo;
    if (/DIOSCURI|EMANUELE FILIBERTO$|CARLO ALBERTO|DELLA MARMORA|CAVALIERI/.test(nome)) return 'equestre';
    if (/ARCO/.test(nome)) return 'arco';
    if (/FONTANA/.test(nome)) return 'fontana_con_statue';
    return lato < 1.4 ? 'busto' : 'in_piedi';
  }
  const FATTI_A_MANO = new Set(['FARO DELLA VITTORIA']);
  let contaMonumenti = 0, contaFontane = 0, contaChioschi = 0;
  for (const c of PIAZZE.cose || []) {
    if (cede) await cede();
    // la carta ripete il primo punto alla fine: il punto doppio storceva il bordo interno delle vasche
    const anelli = c.r.map(anello).map((a) => a.filter((q, i) => {
      const r = a[(i + a.length - 1) % a.length];
      return a.length < 2 || Math.hypot(q[0] - r[0], q[1] - r[1]) > 0.01;
    }));
    const p = anelli[0];
    if (p.length < 3) continue;
    const m = misure(p);
    const z0 = quota(m.cx, m.cy) - 0.3;
    const lato = Math.sqrt(Math.max(0.2, Math.abs(areaFirmata(p))));
    if (c.t === 'fontana' || c.t === 'vasca') {
      // vasca: bordo di pietra alto 60 cm, acqua 15 cm più in basso
      const dentro = allarga(p, -Math.min(0.4, lato * 0.12));
      prisma([areaFirmata(p) >= 0 ? p : p.slice().reverse(), dentro.slice().reverse()], z0, 0.9, CORNICE);
      prisma([dentro], z0, 0.72, ACQUA);
      contaFontane++;
      continue;
    }
    if (c.t === 'chiosco' || c.t === 'dehor') {
      const h = c.h > 1.5 && c.h < 8 ? c.h : 2.8; // altezza dalla carta; se manca, stima
      if (c.t === 'chiosco') {
        // edicola o chiosco: metallo verde scuro, insegna chiara, tetto che sporge
        prisma(anelli, z0, h - 0.5 + 0.3, '#3f5a49');
        prisma([allarga(p, 0.04)], z0 + h - 0.75 + 0.3, 0.35, '#d9d2bf');
        prisma([allarga(p, 0.3)], z0 + h + 0.3 - 0.4, 0.22, '#5e7b66');
      } else {
        // dehor stabile: zoccolo, vetrate, tetto scuro
        prisma(anelli, z0, 0.75, '#6d6157');
        prisma(anelli, z0 + 0.75, h - 0.75 + 0.3 - 0.35, '#a7c0cc');
        prisma([allarga(p, 0.15)], z0 + h + 0.3 - 0.35, 0.35, '#4c4a4f');
      }
      contaChioschi++;
      continue;
    }
    // monumenti fatti a mano in un file web/mon-*.js (06/12/2026): la statua generica qui sotto si salta, se no spunta dal monumento vero
    if (FATTI_A_MANO.has(c.n)) continue;
    // monumento: gradino e basamento dalla pianta della carta, poi il piedistallo e la figura
    const s = STATUE[c.n] || {};
    const tipo = tipoDa(c.n, lato);
    if (tipo === 'fontana' || tipo === 'fontana_con_statue') {
      // il gruppo in mezzo a una fontana (la vasca è un pezzo a parte della carta)
      const H = s.altezza_totale || Math.min(5, 1.2 + lato * 0.5);
      prisma(anelli, z0, H * 0.45, GRANITO);
      const g = persona(H * 0.55, 0, 0);
      metti(mergeGeometries(g), s.figura === 'bronzo' ? BRONZO : MARMO, m.cx, m.cy, z0 + H * 0.45, m.ang);
      contaMonumenti++;
      continue;
    }
    const grande = lato > 15; // basamento enorme (Duca d'Aosta): una terrazza bassa con il gruppo in mezzo
    const hGradino = grande ? 0.9 : Math.min(0.5, 0.1 + lato * 0.04);
    prisma(anelli, z0, hGradino + 0.3, GRANITO);
    const totale = s.altezza_totale || (tipo === 'busto' ? 2.6 : tipo === 'equestre' ? Math.min(13, 4 + lato * 0.75) : Math.min(11, 2.8 + lato * 0.75));
    const base = s.basamento || totale * (tipo === 'busto' ? 0.62 : tipo === 'equestre' ? 0.55 : 0.58);
    const zb = z0 + hGradino + 0.3;
    const hb = Math.max(0.6, base - hGradino);
    const lu = Math.max(0.6, Math.min(m.lu * (grande ? 0.3 : 0.62), 7)), lv = Math.max(0.6, Math.min(m.lv * (grande ? 0.3 : 0.62), 7));
    const H = Math.max(0.8, totale - base);
    const col = s.colore || (s.figura === 'marmo' || s.figura === 'pietra' ? MARMO : BRONZO);
    if (tipo === 'busto') {
      metti(tornio([[0.32, 0], [0.32, 0.15], [0.22, 0.25], [0.2, hb - 0.2], [0.3, hb - 0.1], [0.3, hb]], 6), PIETRA, m.cx, m.cy, zb);
      metti(mergeGeometries([scatola(0.26, 0.32, 0.5), new THREE.SphereGeometry(0.17, 6, 4).translate(0, 0.5, 0)]), col, m.cx, m.cy, zb + hb, m.ang);
    } else if (tipo === 'obelisco' || tipo === 'colonna') {
      const r = Math.min(lu, lv) * 0.35;
      metti(scatola(lu, hb * 0.25, lv), PIETRA, m.cx, m.cy, zb, m.ang);
      metti(tornio(tipo === 'obelisco' ? [[r * Math.SQRT2, 0], [r * 0.6 * Math.SQRT2, H + hb * 0.75 - 1], [0.001, H + hb * 0.75]] : [[r, 0], [r * 0.85, H + hb * 0.7], [r * 1.3, H + hb * 0.75], [0.001, H + hb * 0.75]], tipo === 'obelisco' ? 4 : 8), PIETRA, m.cx, m.cy, zb + hb * 0.25, m.ang + Math.PI / 4);
    } else if (tipo === 'arco') {
      const pil = Math.max(1.2, m.lv * 0.6);
      for (const k of [-1, 1]) metti(scatola(pil, totale * 0.8, pil, 0, 0, 0), PIETRA, m.cx + Math.cos(m.ang) * k * (m.lu / 2 - pil / 2), m.cy + Math.sin(m.ang) * k * (m.lu / 2 - pil / 2), zb, m.ang);
      metti(scatola(m.lu, totale * 0.2, pil * 1.05), PIETRA, m.cx, m.cy, zb + totale * 0.8, m.ang);
    } else {
      // piedistallo: zoccolo, dado, cornice
      metti(scatola(lu + 0.3, 0.35, lv + 0.3), CORNICE, m.cx, m.cy, zb, m.ang);
      metti(scatola(lu, hb - 0.7, lv), PIETRA, m.cx, m.cy, zb + 0.35, m.ang);
      metti(scatola(lu + 0.35, 0.35, lv + 0.35), CORNICE, m.cx, m.cy, zb + hb - 0.35, m.ang);
      const zf = zb + hb;
      let g;
      if (tipo === 'equestre') g = cavallo(H);
      else if (tipo === 'seduto') g = [scatola(0.4 * H, 0.36 * H, 0.42 * H), ...persona(0.75 * H, 0.04 * H, 0).map((x) => x.translate(0, 0.25 * H, 0))];
      else if (tipo === 'gruppo') {
        g = persona(H);
        const r = Math.min(lu, lv) * 0.42;
        for (const [a, b] of [[r, r], [-r, r], [r, -r], [-r, -r]]) g.push(...persona(H * 0.6, a, b).map((x) => x.translate(0, -0.15 * H, 0)));
      } else g = persona(H);
      metti(mergeGeometries(g), col, m.cx, m.cy, zf, m.ang);
    }
    contaMonumenti++;
  }
  let geoCose = null;
  if (pezzi.length) {
    geoCose = mergeGeometries(pezzi, false);
    const mesh = new THREE.Mesh(geoCose, stilizza(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { oggetto: 'pieno' }));
    mesh.castShadow = mesh.receiveShadow = true;
    scena.add(mesh);
  }

  // ---------------------------------------------------------------- panchine, cestini, fontanelle, rastrelliere
  function scatolaC(w, h, d, x, y, z, colore, alto = null) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    g.translate(x, y + h / 2, z);
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, cc = new Float32Array(n * 3);
    const c = new THREE.Color(colore), ca = new THREE.Color(alto || colore);
    for (let i = 0; i < n; i++) (g.attributes.normal.getY(i) > 0.5 ? ca : c).toArray(cc, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    return g;
  }
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), uno = new THREE.Vector3(1, 1, 1), pp = new THREE.Vector3();
  function ripeti(geo, passo, lista) {
    const n = Math.floor(lista.length / passo);
    const mesh = new THREE.InstancedMesh(geo, stilizza(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { oggetto: 'pieno' }), Math.max(1, n));
    mesh.count = n;
    for (let k = 0; k < n; k++) {
      const x = lista[k * passo], y = lista[k * passo + 1], ang = passo > 2 ? lista[k * passo + 2] : 0;
      qq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang);
      pp.set(scenaX(x), quota(x, y), scenaZ(y));
      mesh.setMatrixAt(k, m4.compose(pp, qq, uno));
    }
    mesh.castShadow = mesh.receiveShadow = true;
    scena.add(mesh);
    return mesh;
  }
  // panchina torinese: piedi di ghisa scura, seduta e schienale di legno
  const geoPanchina = mergeGeometries([
    scatolaC(0.1, 0.42, 0.5, -0.78, 0, 0, '#2f3a34'), scatolaC(0.1, 0.42, 0.5, 0.78, 0, 0, '#2f3a34'),
    scatolaC(1.8, 0.08, 0.46, 0, 0.42, 0.02, '#8a6542', '#9b7550'),
    scatolaC(1.8, 0.38, 0.07, 0, 0.55, -0.22, '#8a6542'),
  ]);
  const geoCestino = mergeGeometries([scatolaC(0.42, 0.78, 0.42, 0, 0, 0, '#3e4d40', '#272b2a'), scatolaC(0.06, 0.95, 0.06, 0, 0, -0.24, '#3e4d40')]);
  // toret: la fontanella verde di ghisa con la testa di toro
  const geoToret = mergeGeometries([scatolaC(0.34, 0.12, 0.34, 0, 0, 0, '#2c5a37'), scatolaC(0.24, 1.15, 0.24, 0, 0.12, 0, '#2f6b3d', '#3b7d49'),
    scatolaC(0.3, 0.09, 0.1, 0.18, 0.8, 0, '#2f6b3d')]);
  const geoBici = mergeGeometries([scatolaC(1.8, 0.06, 0.06, 0, 0.68, 0, '#8d9096'), scatolaC(0.06, 0.7, 0.06, -0.86, 0, 0, '#8d9096'),
    scatolaC(0.06, 0.7, 0.06, 0.86, 0, 0, '#8d9096'), scatolaC(0.06, 0.7, 0.06, 0, 0, 0, '#8d9096')]);
  const meshPanchine = ripeti(geoPanchina, 3, PIAZZE.panchine || []);
  const meshCestini = ripeti(geoCestino, 2, PIAZZE.cestini || []);
  const meshToret = ripeti(geoToret, 2, PIAZZE.toret || []);
  const meshBici = ripeti(geoBici, 3, PIAZZE.bici || []);

  return {
    geometria: geoCose,
    aggiorna(metri) {
      // da lontano gli oggetti piccoli diventerebbero puntini sporchi: si spengono
      meshPanchine.visible = meshCestini.visible = meshToret.visible = meshBici.visible = metri <= 0.51;
    },
    conta: { piazze: contaPiazze, triangoliPavimento: P.length / 9, grate: contaGrate, zone: ZONE.map((z) => `${z.nome}: ${z.pezzi}`).join(', '), stella: !!stella, monumenti: contaMonumenti, fontane: contaFontane, chioschi: contaChioschi,
      panchine: (PIAZZE.panchine || []).length / 3, cestini: (PIAZZE.cestini || []).length / 2, toret: (PIAZZE.toret || []).length / 2, bici: (PIAZZE.bici || []).length / 3 },
    crediti: 'Piazze: pavimento disegnato da noi guardando le foto (lastre come in Piazza Castello, archi di cubetti in San Carlo e Piazza Vittorio; misure stimate, non la posa vera); monumenti, fontane, chioschi e dehor dalla carta tecnica del Comune, forma delle statue semplificata e altezze in parte stimate; panchine, cestini, fontanelle e rastrelliere da OpenStreetMap',
  };
}
