// Monumenti costruiti a mano con forme semplici. Le misure (altezze, diametri) vengono
// dalle fonti in ricerca/monumenti.md; la posizione, l'orientamento e la pianta vengono
// dalla carta tecnica del Comune (l'edificio con lo stesso nome), che il monumento sostituisce.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MONUMENTI, CREDITI_MONUMENTI } from './monumenti-dati.js';

export async function aggiungiMonumenti(ctx) { // 12/12/2026: async, `ctx.cede` (main.js) divide la costruzione in fette
  const { THREE, scena, quota, scenaX, scenaZ, edifici, nascosti, conFinestre, zMin } = ctx;
  const pezzi = [];
  // 05/12/2026: pezzi che non ricevono ombra (volte lisce che si fanno ombra da sole: "shadow acne", macchie scure frastagliate).
  // Un monumento puo' dire `ombraRicevuta: false` (tutti i suoi pezzi) oppure chiamare t.ricevi(false) / t.ricevi(true) nel
  // costruisci per un tratto solo. Fanno ancora ombra agli altri. Senza queste chiamate tutto resta com'era (un solo pezzo unito).
  const senzaOmbra = new Set();
  let ricevi = true;
  const nomi = [];
  // notte (21/11/2026, web/notte.js): le lanterne messe a mano che di notte fanno luce (punto e quota nella scena)
  const lanterne = [];
  // un pezzo di questo colore è il vetro di una lanterna accesa (oggi: VETRO_LUCE del Ponte Vittorio Emanuele I)
  const COLORI_LANTERNA = new Set(['#e9dfb4']);
  const numeroFisso = (x, y, z, quanti) => Math.floor((Math.abs(Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453) % 1) * quanti);
  // numero del luogo da evidenziare (vedi main.js, "luoghi"): lo porta ogni pezzo del
  // monumento che si sta costruendo, e ogni edificio della carta tecnica che il monumento colora
  const gruppoDi = ctx.gruppoDi || (() => 0);
  let gruppo = 0;

  // ---------------------------------------------------------------- aiuti
  const anello = (e) => {
    const a = e.r[0], v = [];
    for (let i = 0; i < a.length; i += 2) v.push([a[i], a[i + 1]]);
    return v;
  };
  function cerca(nome) {
    const n = nome.toUpperCase();
    return edifici.map((e, i) => [e, i]).filter(([e]) => (e.n || '').toUpperCase().includes(n));
  }
  // centro, orientamento (angolo del lato più lungo) e misure della pianta
  function pianta(lista) {
    const pts = lista.flatMap(([e]) => anello(e));
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x; cy += y; }
    cx /= pts.length; cy /= pts.length;
    const [e0] = lista[0];
    const a = anello(e0);
    let best = 0, ang = 0;
    for (let i = 0; i < a.length; i++) {
      const [x0, y0] = a[i], [x1, y1] = a[(i + 1) % a.length];
      const l = Math.hypot(x1 - x0, y1 - y0);
      if (l > best) { best = l; ang = Math.atan2(y1 - y0, x1 - x0); }
    }
    // misure nel sistema ruotato
    const c = Math.cos(-ang), s = Math.sin(-ang);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, y] of pts) {
      const u = (x - cx) * c - (y - cy) * s, v = (x - cx) * s + (y - cy) * c;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    return { cx: cx + ((u0 + u1) / 2) * Math.cos(ang) - ((v0 + v1) / 2) * Math.sin(ang),
             cy: cy + ((u0 + u1) / 2) * Math.sin(ang) + ((v0 + v1) / 2) * Math.cos(ang),
             ang, lu: u1 - u0, lv: v1 - v0 };
  }
  // nasconde gli edifici della carta tecnica che cadono dentro il raggio (centro dentro)
  function nascondiVicini(cx, cy, raggio, filtro = () => true) {
    edifici.forEach((e, i) => {
      const a = anello(e);
      let x = 0, y = 0;
      for (const [px, py] of a) { x += px; y += py; }
      x /= a.length; y /= a.length;
      if (Math.hypot(x - cx, y - cy) < raggio && filtro(e)) nascosti.add(i);
    });
  }

  // Una forma: geometria three.js costruita attorno all'origine (Y in alto), colorata,
  // ruotata di "ang" (radianti, antiorario visto da sopra) e messa nel punto (x, y, quota).
  // fin = { piano: altezza di un piano, curvo: true per cilindri } -> finestre sui lati verticali.
  function metti(geo, colore, x, y, z, ang = 0, fin = null) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    const fa = new Float32Array(n * 4);
    // notte: una lanterna (dal colore) o un vetro (fin.vetro, lo mette sagoma) portano il loro numero al posto del muro
    // liscio: [numero, 1 se è una lanterna sempre accesa, 0.5, 1.25]. Di giorno si disegnano come il muro liscio.
    // 10/12: fin.dentro (forza 1, 0.62 o 0.36, le tre di notte.js) = vetrata illuminata da dentro, sempre accesa: al posto di 1 va 2 + forza.
    if (fin && fin.liscio && typeof colore === 'string' && COLORI_LANTERNA.has(colore.toLowerCase())) {
      fin = { liscio: true, vetro: 1, lanterna: true };
      lanterne.push({ x, y, z: z - 0.4 }); // il puntino sta appena sotto la lanterna, se no la lanterna lo copre
    }
    const liscio = fin && fin.vetro ? [fin.vetro, fin.lanterna ? 1 : (fin.dentro ? 2 + fin.dentro : 0), 0.5, 1.25] : [0, 0, 1, 1.25];
    if (fin) {
      const pos = g.attributes.position, nor = g.attributes.normal;
      // modi del muro: liscio (colore pieno), conci (corsi di pietra o mattoni), righe (fasce orizzontali),
      // piano (finestre disegnate in automatico, come per i palazzi qualsiasi)
      const conMateriale = fin.conci || fin.righe;
      for (let i = 0; i < n; i++) {
        const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
        if (Math.abs(ny) > 0.6) { if (fin.liscio || conMateriale) fa.set(liscio, i * 4); continue; }
        if (fin.liscio) { fa.set(liscio, i * 4); continue; }
        const px = pos.getX(i), pz = pos.getZ(i);
        const u = fin.curvo ? Math.atan2(px, pz) * Math.hypot(px, pz) : (Math.abs(nx) > Math.abs(nz) ? pz : px);
        if (conMateriale) fa.set([u + 50, z + (fin.terra || 0), fin.conci || fin.righe, fin.conci ? 3 : 4], i * 4);
        else fa.set([u + 50, z + (fin.terra || 0), fin.piano, fin.tipo || 1.25], i * 4); // 1,25 = monumento: niente persiane
      }
    }
    // 11/12: un tetto di vetro illuminato da dentro (fin.dentro senza liscio) di giorno resta un tetto come prima (quarto numero 0)
    if (fin && fin.dentro && !fin.liscio) for (let i = 0; i < n; i++) fa.set([0, 2 + fin.dentro, 0.5, 0], i * 4);
    g.setAttribute('facciata', new THREE.BufferAttribute(fa, 4));
    g.rotateY(ang);
    g.translate(scenaX(x), z, scenaZ(y));
    const col = new THREE.Color(colore);
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.toArray(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setAttribute('gruppo', new THREE.BufferAttribute(new Uint16Array(n).fill(gruppo), 1));
    // notte: tipo 7 (monumento fatto a mano) * 4096 + un numero fisso per ogni pezzo (come "luci" degli edifici in main.js)
    g.setAttribute('luci', new THREE.BufferAttribute(new Uint16Array(n).fill(7 * 4096 + numeroFisso(x, y, z, 4096)), 1));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'facciata', 'gruppo', 'luci'].includes(k)) g.deleteAttribute(k);
    pezzi.push(g);
    if (!ricevi) senzaOmbra.add(g);
  }
  // profilo di rivoluzione: punti [raggio, quota] dal basso verso l'alto
  const tornio = (prof, lati = 24, inizio = 0) =>
    new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(Math.max(0.001, r), h)), lati, inizio);
  const scatola = (lu, h, lv) => new THREE.BoxGeometry(lu, h, lv).translate(0, h / 2, 0);

  // l'edificio della carta tecnica con il centro più vicino a (x, y): [edificio, indice, centro]
  function pezzoVicino(x, y) {
    let best = null;
    edifici.forEach((e, i) => {
      const a = anello(e);
      let cx = 0, cy = 0;
      for (const [px, py] of a) { cx += px; cy += py; }
      cx /= a.length; cy /= a.length;
      const d = Math.hypot(cx - x, cy - y);
      if (!best || d < best.d) best = { d, e, i, cx, cy };
    });
    return best;
  }
  const MEZZO = -scenaX(0);
  // colori scelti a mano per edifici della carta tecnica (muri, tetto)
  // Un edificio che ha già un suo nome tra i luoghi (per esempio l'Armeria Reale) lo tiene.
  function colora(indici, muro, tetto) {
    for (const i of indici) {
      if (muro) edifici[i].cm = muro;
      if (tetto) edifici[i].ct = tetto;
      if (gruppo && !edifici[i].gid) edifici[i].gid = gruppo;
    }
  }
  // indici degli edifici della carta tecnica con il centro entro "raggio" da (x, y)
  function vicini(x, y, raggio, filtro = () => true) {
    const out = [];
    edifici.forEach((e, i) => {
      const a = anello(e);
      let cx = 0, cy = 0;
      for (const [px, py] of a) { cx += px; cy += py; }
      cx /= a.length; cy /= a.length;
      if (Math.hypot(cx - x, cy - y) < raggio && filtro(e, i)) out.push(i);
    });
    return out;
  }
  // prisma con la pianta vera di un edificio della carta tecnica, da z0 a z0 + h
  function prisma(e, z0, h, colore, fin = null) {
    const forma = new THREE.Shape(anello(e).map(([x, y]) => new THREE.Vector2(x - MEZZO, y - MEZZO)));
    for (const b of e.r.slice(1)) {
      const v = [];
      for (let i = 0; i < b.length; i += 2) v.push(new THREE.Vector2(b[i] - MEZZO, b[i + 1] - MEZZO));
      forma.holes.push(new THREE.Path(v));
    }
    const geo = new THREE.ExtrudeGeometry(forma, { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    metti(geo, colore, MEZZO, MEZZO, z0, 0, fin);
  }
  // centro e raggio medio della pianta di un edificio
  function centro(e) {
    const a = anello(e);
    let cx = 0, cy = 0;
    for (const [x, y] of a) { cx += x; cy += y; }
    cx /= a.length; cy /= a.length;
    let r = 0;
    for (const [x, y] of a) r += Math.hypot(x - cx, y - cy);
    return { cx, cy, r: r / a.length, n: a.length };
  }
  // tetto piano per un edificio della carta tecnica (serve quando sopra ci va una cupola)
  // I muri sopra i vicini più bassi ("timpani") restano, tagliati alla gronda: se si
  // cancellassero, da lato l'edificio sembrerebbe vuoto (era successo alla Gran Madre).
  const appiattisci = (i) => {
    const e = edifici[i];
    delete e.f;
    if (e.t) e.t = e.t.map((tt) => tt.map(([x, y, g, s]) => [x, y, Math.min(g, e.g), Math.min(s, e.g)]));
  };
  // tamburo cilindrico + cupola + lanterna, centrati in (x, y), a partire dalla quota z
  function cupola(x, y, z, { r, tamburo = 0, h, lanterna = 0, rl = r * 0.18, colTamburo = '#d9d1bf',
    colCupola = '#8d949a', colLanterna = '#d9d1bf', lati = 24, ang = 0, punta = 0 }) {
    if (tamburo > 0) metti(tornio([[r, 0], [r, tamburo], [r * 1.04, tamburo], [r * 1.04, tamburo + 0.8]], lati), colTamburo, x, y, z, ang);
    const z1 = z + tamburo + (tamburo > 0 ? 0.8 : 0);
    const prof = [];
    for (let k = 0; k <= 8; k++) {
      const t = (k / 8) * (Math.PI / 2);
      prof.push([Math.max(rl, r * Math.cos(t)), h * Math.sin(t)]);
    }
    metti(tornio(prof, lati), colCupola, x, y, z1, ang);
    if (lanterna > 0) {
      metti(tornio([[rl, 0], [rl, lanterna * 0.75], [rl * 0.5, lanterna * 0.9], [0.2, lanterna]], 8), colLanterna, x, y, z1 + h, ang);
    }
    if (punta > 0) metti(tornio([[0.4, 0], [0.05, punta]], 6), colLanterna, x, y, z1 + h + lanterna, ang);
    return z1 + h + lanterna + punta;
  }
  // torre a pianta quadrata con tetto a piramide (o guglia)
  function torre(x, y, z, { lato, h, tetto = 0, col = '#b0664a', colTetto = '#8d949a', ang = 0 }) {
    metti(scatola(lato, h, lato), col, x, y, z, ang);
    if (tetto > 0) metti(tornio([[(lato / 2) * Math.SQRT2 * 1.02, 0], [0.05, tetto]], 4, Math.PI / 4), colTetto, x, y, z + h, ang);
  }
  // pronao: fila di colonne con il frontone triangolare sopra. (x, y) = centro della fila di
  // colonne; ang = direzione della fila; il tetto del pronao va verso l'edificio (lato "dietro"
  // = a sinistra della direzione ang) per "profondo" metri.
  function pronao(x, y, z, { largo, profondo, h, colonne = 6, col = '#e8e2d2', ang = 0 }) {
    const rc = Math.min(0.9, largo / colonne / 4);
    const nx = -Math.sin(ang), ny = Math.cos(ang);
    for (let k = 0; k < colonne; k++) {
      const u = -largo / 2 + rc + (k * (largo - 2 * rc)) / (colonne - 1);
      metti(new THREE.CylinderGeometry(rc, rc, h, 8).translate(0, h / 2, 0), col,
        x + u * Math.cos(ang), y + u * Math.sin(ang), z, ang);
    }
    const cx = x + nx * profondo / 2, cy = y + ny * profondo / 2;
    metti(scatola(largo, 1.4, profondo), col, cx, cy, z + h, ang);
    // frontone: prisma triangolare
    const fr = new THREE.BufferGeometry();
    const hf = largo * 0.18, a = largo / 2, b = profondo / 2;
    const v = [-a, 0, -b, a, 0, -b, 0, hf, -b, -a, 0, b, 0, hf, b, a, 0, b,
      -a, 0, -b, 0, hf, -b, 0, hf, b, -a, 0, -b, 0, hf, b, -a, 0, b,
      a, 0, -b, a, 0, b, 0, hf, b, a, 0, -b, 0, hf, b, 0, hf, -b];
    fr.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    fr.translate(0, 1.4, 0);
    metti(fr, col, cx, cy, z + h, ang);
  }

  // ---------------------------------------------------------------- kit per costruire a mano
  // Guida con esempi: in testa a web/mon-sinagoga.js. Regole: misure in metri, s lungo il muro, d in fuori.
  const LISCIO = { liscio: true };
  // anello in senso antiorario visto da sopra: l'interno sta a sinistra di chi percorre i lati
  const giro = (punti) => {
    let area = 0;
    for (let i = 0; i < punti.length; i++) {
      const [x0, y0] = punti[i], [x1, y1] = punti[(i + 1) % punti.length];
      area += x0 * y1 - x1 * y0;
    }
    return area >= 0 ? punti.slice() : punti.slice().reverse();
  };
  // un lato di muro da a a b. l.p(s, d) = il punto a s metri da a, d metri in fuori (a destra di chi va da a a b)
  function lato(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    const nx = uy, ny = -ux;
    return { a, b, len, ang: Math.atan2(dy, dx), ux, uy, nx, ny, p: (s, d = 0) => [a[0] + ux * s + nx * d, a[1] + uy * s + ny * d] };
  }
  // tutti i lati di un anello (antiorario), con il lato "fuori" giusto
  const lati = (punti) => { const p = giro(punti); return p.map((q, i) => lato(q, p[(i + 1) % p.length])); };
  // solido a pianta qualsiasi, da z0 a z0 + h
  function poligono(punti, z0, h, colore, fin = LISCIO, buchi = []) {
    const forma = new THREE.Shape(punti.map(([x, y]) => new THREE.Vector2(x - MEZZO, y - MEZZO)));
    for (const b of buchi) forma.holes.push(new THREE.Path(b.map(([x, y]) => new THREE.Vector2(x - MEZZO, y - MEZZO))));
    const geo = new THREE.ExtrudeGeometry(forma, { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    metti(geo, colore, MEZZO, MEZZO, z0, 0, fin);
  }
  // la stessa pianta allargata di d metri (d negativo: stretta)
  function allarga(punti, d) {
    const p = giro(punti), n = p.length, out = [];
    for (let i = 0; i < n; i++) {
      const l1 = lato(p[(i + n - 1) % n], p[i]), l2 = lato(p[i], p[(i + 1) % n]);
      let mx = l1.nx + l2.nx, my = l1.ny + l2.ny;
      const m = Math.hypot(mx, my) || 1;
      mx /= m; my /= m;
      const k = d / Math.max(0.4, mx * l1.nx + my * l1.ny);
      out.push([p[i][0] + mx * k, p[i][1] + my * k]);
    }
    return out;
  }
  // cornice o zoccolo: la pianta allargata di "sp", alta h. Con buchi (cortili) li stringe della stessa misura.
  const cornice = (punti, z, h, sp, col, buchi = []) => poligono(allarga(punti, sp), z, h, col, LISCIO, buchi.map((b) => allarga(b, -sp)));
  // scatola già messa al suo posto
  const blocco = (x, y, z, { lu, h, lv, ang = 0, col, fin = LISCIO }) => metti(scatola(lu, h, lv), col, x, y, z, ang, fin);
  // trave o muretto da un punto a un altro, spesso sp
  function trave(a, b, z, { h, sp, col, fin = LISCIO }) {
    const l = lato(a, b);
    metti(scatola(l.len, h, sp), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, l.ang, fin);
  }
  // fascia orizzontale su un lato (cornice marcapiano): da s = da a s = a, sporge di sp
  function fascia(l, z, { h, sp = 0.3, col, da = 0, a = l.len, fin = LISCIO }) {
    const [x, y] = l.p((da + a) / 2, sp / 2);
    metti(scatola(a - da, h, sp), col, x, y, z, l.ang, fin);
  }
  // figura verticale appoggiata a un muro: punti [u, h] rispetto al punto s del lato, alla quota z.
  // sp = 0: foglio senza spessore (vetri, riquadri); sp > 0: rilievo. d = quanto sta davanti al muro.
  function sagoma(l, s, z, punti, { col, sp = 0, d = 0.08, fin = LISCIO }) {
    const forma = new THREE.Shape(punti.map(([u, h]) => new THREE.Vector2(u, h)));
    const geo = sp > 0 ? new THREE.ExtrudeGeometry(forma, { depth: sp, bevelEnabled: false }) : new THREE.ShapeGeometry(forma);
    const [x, y] = l.p(s, d);
    // notte: un foglio piatto e scuro, grande come una finestra o un portone, è un vetro che può accendersi
    const vetro = sp === 0 && fin === LISCIO && sembraVetro(col, punti);
    metti(geo, col, x, y, z, l.ang, vetro ? { liscio: true, vetro: 1 + numeroFisso(x, y, z, 4000) } : fin);
  }
  // scuro (vano buio) o azzurro scuro (vetro), largo da 0,4 a 4,5 m e alto da 0,5 a 7 m
  const coloreProva = new THREE.Color();
  function sembraVetro(col, punti) {
    if (typeof col !== 'string') return false;
    coloreProva.set(col).convertLinearToSRGB();
    const { r, g, b } = coloreProva, chiaro = 0.299 * r + 0.587 * g + 0.114 * b;
    if (!(chiaro < 0.3 || (b - r > 0.12 && chiaro < 0.55))) return false;
    let u0 = Infinity, u1 = -Infinity, h0 = Infinity, h1 = -Infinity;
    for (const [u, h] of punti) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); h0 = Math.min(h0, h); h1 = Math.max(h1, h); }
    return u1 - u0 >= 0.4 && u1 - u0 <= 4.5 && h1 - h0 >= 0.5 && h1 - h0 <= 7 && (u1 - u0) * (h1 - h0) >= 0.4;
  }
  // contorno ad arco: largo "larga", alto "alta" in tutto, con il semicerchio in cima
  function archetto(larga, alta, tratti = 8) {
    const r = larga / 2, pts = [[-r, 0], [r, 0]];
    for (let k = 0; k <= tratti; k++) { const t = (k / tratti) * Math.PI; pts.push([r * Math.cos(t), alta - r + r * Math.sin(t)]); }
    return pts;
  }
  const rettangolo = (larga, alta) => [[-larga / 2, 0], [larga / 2, 0], [larga / 2, alta], [-larga / 2, alta]];
  // cerchio su un muro (rosone, orologio), centro a quota z
  function disco(l, s, z, { r, col, sp = 0, d = 0.1, tratti = 16 }) {
    const pts = [];
    for (let k = 0; k < tratti; k++) { const t = (k / tratti) * 2 * Math.PI; pts.push([r * Math.cos(t), r * Math.sin(t)]); }
    sagoma(l, s, z, pts, { col, sp, d });
  }
  // una finestra: vetro scuro, a volte con il riflesso del cielo; telaio, arco, davanzale, cimasa facoltativi
  const VETRO = '#333b48', RIFLESSO = '#56718f';
  function finestra(l, s, z, { larga = 1.3, alta = 2.4, col = null, arco = false, telaio = null, margine = 0.22, davanzale = null, cimasa = null }) {
    const forma = arco ? archetto : rettangolo;
    if (telaio) sagoma(l, s, z - margine, forma(larga + 2 * margine, alta + 2 * margine), { col: telaio, d: 0.1 });
    const riflette = Math.abs(Math.sin(s * 12.9898 + z * 78.233) * 43758.5453) % 1 > 0.82;
    sagoma(l, s, z, forma(larga, alta), { col: col || (riflette ? RIFLESSO : VETRO), d: 0.16 });
    if (davanzale) { const [x, y] = l.p(s, 0.15); metti(scatola(larga + 2 * margine + 0.2, 0.18, 0.3), davanzale, x, y, z - margine - 0.18, l.ang, LISCIO); }
    if (cimasa) { const [x, y] = l.p(s, 0.2); metti(scatola(larga + 2 * margine + 0.4, 0.25, 0.4), cimasa, x, y, z + alta + margine, l.ang, LISCIO); }
  }
  // una fila di n finestre uguali tra s = da e s = a (mezza campata ai due capi)
  function finestre(l, z, { da = 0, a = l.len, n, passo = 4, ...o }) {
    const k = n || Math.max(1, Math.floor((a - da) / passo));
    for (let i = 0; i < k; i++) finestra(l, da + ((i + 0.5) * (a - da)) / k, z, o);
  }
  // lesene (pilastri piatti): n tra s = da e s = a, gli estremi compresi
  function lesene(l, z, { da = 0, a = l.len, n, larga = 0.8, alta, sp = 0.25, col, capitello = null }) {
    for (let i = 0; i < n; i++) {
      const s = n > 1 ? da + (i * (a - da)) / (n - 1) : (da + a) / 2;
      const [x, y] = l.p(s, sp / 2);
      metti(scatola(larga, alta, sp), col, x, y, z, l.ang, LISCIO);
      if (capitello) { const [cx, cy] = l.p(s, sp / 2 + 0.08); metti(scatola(larga + 0.3, 0.35, sp + 0.16), capitello, cx, cy, z + alta - 0.35, l.ang, LISCIO); }
    }
  }
  // colonna tonda con base e capitello
  function colonna(x, y, z, { r, h, col, lati: nl = 8 }) {
    metti(tornio([[r * 1.35, 0], [r * 1.35, 0.35], [r, 0.45], [r * 0.88, h - 0.5], [r * 1.3, h - 0.2], [r * 1.3, h], [0.001, h]], nl), col, x, y, z, 0, LISCIO);
  }
  // triangoli a mano: lista piatta di coordinate locali (u, altezza, v) -> geometria
  function triangoli(v) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    return g;
  }
  // tetto a capanna: colmo lungo lu, due falde (con le file di coppi del disegno) e due timpani
  function capanna(x, y, z, { lu, lv, h, col, colTimpano = col, ang = 0 }) {
    const a = lu / 2, b = lv / 2;
    metti(triangoli([-a, 0, b, a, 0, b, a, h, 0, -a, 0, b, a, h, 0, -a, h, 0, -a, 0, -b, -a, h, 0, a, h, 0, -a, 0, -b, a, h, 0, a, 0, -b]), col, x, y, z, ang);
    metti(triangoli([-a, 0, b, -a, h, 0, -a, 0, -b, a, 0, b, a, 0, -b, a, h, 0]), colTimpano, x, y, z, ang, LISCIO);
  }
  // tetto a padiglione: quattro falde, colmo lungo lu accorciato di "lv / 2" per parte (o di taglio)
  function padiglione(x, y, z, { lu, lv, h, col, ang = 0, taglio = null }) {
    const a = lu / 2, b = lv / 2, c = Math.max(0, a - (taglio === null ? b : taglio));
    metti(triangoli([-a, 0, b, a, 0, b, c, h, 0, -a, 0, b, c, h, 0, -c, h, 0, a, 0, -b, -a, 0, -b, -c, h, 0, a, 0, -b, -c, h, 0, c, h, 0,
      a, 0, b, a, 0, -b, c, h, 0, -a, 0, -b, -a, 0, b, -c, h, 0]), col, x, y, z, ang);
  }
  // profilo qualsiasi (punti [v, h]) tirato lungo lu: volta a botte, tetto con cornice, gradoni...
  function estrudi(profilo, lu, x, y, z, { col, ang = 0, fin = null }) {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(profilo.map(([v, h]) => new THREE.Vector2(v, h))), { depth: lu, bevelEnabled: false });
    geo.translate(0, 0, -lu / 2);
    geo.rotateY(Math.PI / 2);
    metti(geo, col, x, y, z, ang, fin);
  }
  // le falde calcolate dalla carta per un edificio, da mettere su un pezzo ricostruito
  function falde(e, col, zGronda = e.g - zMin) {
    const v = [];
    for (const anelli of e.f || []) {
      const v2 = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
      const tr = THREE.ShapeUtils.triangulateShape(v2(anelli[0]), anelli.slice(1).map(v2));
      const tutti = anelli.flat();
      for (const t of tr) for (const k of t) v.push(tutti[k][0] - MEZZO, zGronda + tutti[k][2], MEZZO - tutti[k][1]);
    }
    if (v.length) metti(triangoli(v), col, MEZZO, MEZZO, 0, 0);
  }

  const strumenti = { THREE, cerca, pianta, nascondiVicini, metti, tornio, scatola, quota, anello, edifici, nascosti, pezzoVicino,
    colora, vicini, prisma, centro, zMin,
    appiattisci, cupola, torre, pronao,
    LISCIO, giro, lato, lati, poligono, allarga, cornice, blocco, trave, fascia, sagoma, archetto, rettangolo, disco,
    finestra, finestre, lesene, colonna, triangoli, capanna, padiglione, estrudi, falde,
    ricevi: (v) => { ricevi = !!v; },
    dalMondo: (x, y) => [x - (ctx.sx || 0), y - (ctx.sy || 0)] };

  // ---------------------------------------------------------------- costruzione
  // dal 25/11/2026 un monumento può stare in un quadrato nuovo: il campo `quadrato` del suo file ('q_E_N', angolo sud-ovest
  // UTM) dice in quale; senza campo è del centro. Ogni pezzo costruisce solo i suoi, con le coordinate del pezzo (metri dal suo
  // angolo sud-ovest, come nei dati); t.dalMondo(x, y) porta un punto in metri del mondo nelle coordinate del pezzo.
  const QUADRATO = ctx.quadrato || 'centro';
  for (const m of MONUMENTI) {
    if ((m.quadrato || 'centro') !== QUADRATO) continue;
    if (ctx.cede) await ctx.cede();
    gruppo = gruppoDi(m.nome);
    ricevi = m.ombraRicevuta !== false;
    try {
      if (m.costruisci(strumenti) !== false) nomi.push(m.nome);
    } catch (err) {
      console.warn(`monumento non costruito: ${m.nome}`, err);
    }
  }
  gruppo = 0;
  ricevi = true;
  let geometria = null;
  if (pezzi.length) {
    // 07/12/2026: i pezzi senza ombra ricevuta usano le normali scritte nei dati (per quasi tutti sono quelle delle facce, quindi
    // niente cambia); la Vela ci mette una normale sola per spicchio, così ogni spicchio ha un colore solo
    const nuovoMesh = (geo, riceveOmbra) => {
      const mesh = new THREE.Mesh(geo, conFinestre(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: riceveOmbra, side: THREE.DoubleSide })));
      mesh.castShadow = true;
      mesh.receiveShadow = riceveOmbra;
      scena.add(mesh);
    };
    if (!senzaOmbra.size) {
      geometria = mergeGeometries(pezzi, false);
      nuovoMesh(geometria, true);
    } else {
      // due pezzi uniti: uno che riceve l'ombra e uno no. `geometria` (letta da evidenziazione, spilli, misure: main.js) resta
      // una geometria sola con tutti i triangoli, non messa in scena; le due della scena hanno gli stessi attributi.
      const con = pezzi.filter((g) => !senzaOmbra.has(g)), senza = pezzi.filter((g) => senzaOmbra.has(g));
      const gSenza = mergeGeometries(senza, false);
      if (con.length) {
        const gCon = mergeGeometries(con, false);
        nuovoMesh(gCon, true);
        geometria = mergeGeometries([gCon, gSenza], false);
      } else geometria = gSenza;
      nuovoMesh(gSenza, false);
    }
  }
  // punto di partenza della vista: tra Piazza Castello e la Mole
  return { nomi, partenza: QUADRATO === 'centro' ? { x: 1010, y: 1310 } : null, crediti: CREDITI_MONUMENTI, geometria, lanterne };
}
