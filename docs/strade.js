// Dettagli delle strade: linee a terra e piccoli oggetti (06/11/2026). I dati arrivano da
// scripts/strade.py. Chi fa cosa:
// - i "nastri" sono strisce piatte appena sopra il suolo (cordoli, strisce pedonali, mezzerie,
//   binari). Non sono disegnati nella texture del suolo perché così restano nitidi a ogni zoom;
//   il disegno li allarga da solo fino ad almeno 1 pixel, così non diventano puntini;
// - lampioni, semafori, fermate e auto sono oggetti 3D ripetuti (InstancedMesh: una forma sola
//   disegnata tante volte, molto più leggero che tante forme);
// - allontanandosi, le cose troppo piccole si spengono (aggiorna), per non sporcare la vista.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export async function aggiungiStrade({ THREE, scena, quota, scenaX, scenaZ, dati, zMin, stilizza, mpp, dentroAnello, caso, cede }) { // 12/12/2026: async, `cede` (main.js) divide la costruzione in fette
  const S = dati.strade;
  if (!S) return { aggiorna() {}, conta: {} };

  // Sopra un ponte le cose stanno sul ponte, non nel fiume.
  const ponti = dati.ponti.map((p) => {
    const a = p.r[0];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < a.length; i += 2) {
      x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); y0 = Math.min(y0, a[i + 1]); y1 = Math.max(y1, a[i + 1]);
    }
    return { a, x0, y0, x1, y1, z: p.z - zMin };
  });
  function quotaSu(x, y) {
    const q = quota(x, y);
    for (const p of ponti) {
      if (x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1 && dentroAnello(p.a, x, y)) return Math.max(q, p.z);
    }
    return q;
  }

  // ---------------------------------------------------------------- nastri
  // Binari (13/11/2026, opz.esatto): prima ogni striscia sottile si allargava ad almeno 1,5 pixel; una striscia storta
  // larga 1,5 pixel copre a volte 1 pixel e a volte 2, e da lontano rotaie e traversine si impastavano. Ora gole, rotaie
  // e traversine sono larghe un numero intero di pixel (almeno 1), misurato lungo l'asse dello schermo più vicino alla
  // perpendicolare della striscia: così ogni colonna (o riga) ha esattamente lo stesso numero di pixel e la linea fa
  // scalini puliti. opz.rotaia: le due rotaie stanno a 72 cm dall'asse; quando sullo schermo distano meno di 3 pixel
  // (un pixel vale più di 0,3 m) diventano una linea sola sull'asse. opz.passo: le traversine (una ogni 1,2 m) quando
  // distano meno di 3 pixel si tiene una ogni 2 (poi 4...), sempre le stesse, come le finestre.
  const ROTAIE_UNITE = 0.3; // metri per pixel oltre i quali le due rotaie diventano una linea sola
  function materialeNastro(colore, opz = {}) {
    const m = new THREE.MeshLambertMaterial({ color: colore, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.metriPerPixel = mpp;
      const largo = opz.esatto ? `
            vec3 lungo = vec3(-lato.z, 0.0, lato.x) / mezzoLargo;       // direzione della striscia, nel mondo
            vec2 sv = (mat3(viewMatrix) * lungo).xy;                     // ... sullo schermo
            vec2 lv = (mat3(viewMatrix) * lato).xy / metriPerPixel;      // dal centro al bordo, in pixel
            // mezza larghezza lungo l'asse dello schermo più vicino alla perpendicolare della striscia
            float mezzo = abs(sv.x) >= abs(sv.y) ? abs(lv.y - lv.x * sv.y / sv.x) : abs(lv.x - lv.y * sv.x / sv.y);
            float voluto = max(1.0, floor(2.0 * mezzo + 0.5)) * 0.5;     // pixel interi, almeno 1
            transformed += lato * (voluto / max(mezzo, 0.0001));`
        : 'transformed += lato * max(1.0, 0.75 * metriPerPixel / mezzoLargo);';
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          attribute vec3 lato;
          ${opz.rotaia ? 'attribute vec3 scarto;' : ''}
          ${opz.passo ? 'attribute float indice;' : ''}
          uniform float metriPerPixel;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float mezzoLargo = length(lato);
          if (mezzoLargo > 0.0) { ${largo} }
          ${opz.rotaia ? `if (metriPerPixel <= ${ROTAIE_UNITE.toFixed(2)}) transformed += scarto;` : ''}
          ${opz.passo ? `{
            // distanza tra due traversine sullo schermo, nel caso peggiore (binario che va verso l'orizzonte: 2/3)
            float passoPx = ${opz.passo.toFixed(2)} * 0.667 / metriPerPixel;
            float ogni = exp2(max(0.0, ceil(log2(3.0 / passoPx))));
            if (mod(indice, ogni) > 0.5) transformed = position; // larga zero: non si disegna
          }` : ''}`);
    };
    return stilizza(m, { nastro: true, esatto: !!opz.esatto, rotaia: !!opz.rotaia, passo: opz.passo || 0 });
  }
  // segmenti: lista piatta [x0, y0, x1, y1, ...]; w = metà della larghezza vera, in metri.
  // opz.rotaia = distanza delle rotaie dall'asse: ogni segmento (l'asse del binario) fa due nastri, uno per lato.
  async function nastri(segmenti, colore, w, sopra = 0.12, opz = {}) {
    const P = [], Q = [], R = [], I = [];
    const lati = opz.rotaia ? [1, -1] : [0];
    const vertice = (x, y, z, lx, lz, s, d, k) => {
      P.push(scenaX(x), z, scenaZ(y)); Q.push(lx * s, 0, lz * s);
      R.push((lx / w) * d, 0, (lz / w) * d); I.push(k);
    };
    for (let i = 0; i + 3 < segmenti.length; i += 4) {
      if (cede && (i & 31) === 0) await cede();
      const x0 = segmenti[i], y0 = segmenti[i + 1], x1 = segmenti[i + 2], y1 = segmenti[i + 3];
      const L = Math.hypot(x1 - x0, y1 - y0);
      if (L < 0.05) continue;
      // verso di lato nella scena (X = est, Z = sud): il segmento nella scena va lungo
      // (dx, -dy), quindi di lato è (dy, dx). Così i triangoli guardano in su e il nastro è dritto.
      const lx = ((y1 - y0) / L) * w, lz = ((x1 - x0) / L) * w;
      const n = Math.max(1, Math.ceil(L / 6)); // pezzi corti, così il nastro segue il terreno
      for (const lato of lati) {
        const d = lato * (opz.rotaia || 0);
        for (let k = 0; k < n; k++) {
          const ax = x0 + ((x1 - x0) * k) / n, ay = y0 + ((y1 - y0) * k) / n;
          const bx = x0 + ((x1 - x0) * (k + 1)) / n, by = y0 + ((y1 - y0) * (k + 1)) / n;
          const za = quotaSu(ax, ay) + sopra, zb = quotaSu(bx, by) + sopra;
          const j = opz.indici ? opz.indici[i / 4] : i / 4; // numero d'ordine (nei quadrati: quello originale, strade.traversine_n)
          vertice(ax, ay, za, lx, lz, -1, d, j); vertice(bx, by, zb, lx, lz, 1, d, j); vertice(bx, by, zb, lx, lz, -1, d, j);
          vertice(ax, ay, za, lx, lz, -1, d, j); vertice(ax, ay, za, lx, lz, 1, d, j); vertice(bx, by, zb, lx, lz, 1, d, j);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('lato', new THREE.Float32BufferAttribute(Q, 3));
    if (opz.rotaia) geo.setAttribute('scarto', new THREE.Float32BufferAttribute(R, 3));
    if (opz.passo) geo.setAttribute('indice', new THREE.Float32BufferAttribute(I, 1));
    const nor = new Float32Array(P.length);
    for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    const mesh = new THREE.Mesh(geo, materialeNastro(colore, opz));
    mesh.receiveShadow = true;
    scena.add(mesh);
    return mesh;
  }

  // Strisce pedonali: ogni segmento va da un marciapiede all'altro. Le strisce vere sono larghe
  // 50 cm con 50 cm di vuoto: qui 70 cm ogni 1,4 m, perché da vicino si leggano come strisce.
  const strisce = [];
  for (let i = 0; i + 3 < S.strisce.length; i += 4) {
    const x0 = S.strisce[i], y0 = S.strisce[i + 1], x1 = S.strisce[i + 2], y1 = S.strisce[i + 3];
    const L = Math.hypot(x1 - x0, y1 - y0);
    const ux = (x1 - x0) / L, uy = (y1 - y0) / L; // lungo il percorso del pedone
    const n = Math.max(1, Math.floor(L / 1.4));
    const inizio = (L - (n - 1) * 1.4) / 2;
    for (let k = 0; k < n; k++) {
      const cx = x0 + ux * (inizio + k * 1.4), cy = y0 + uy * (inizio + k * 1.4);
      strisce.push(cx + uy * 1.6, cy - ux * 1.6, cx - uy * 1.6, cy + ux * 1.6);
    }
  }
  // Binari: due rotaie per ogni binario, a 72 cm dalla linea (scartamento di Torino: 1445 mm).
  const rotaie = [];
  for (const b of S.binari) {
    for (let i = 0; i + 3 < b.length; i += 2) {
      const x0 = b[i], y0 = b[i + 1], x1 = b[i + 2], y1 = b[i + 3];
      const L = Math.hypot(x1 - x0, y1 - y0);
      if (L < 0.05) continue;
      const nx = -(y1 - y0) / L * 0.72, ny = (x1 - x0) / L * 0.72;
      rotaie.push(x0 + nx, y0 + ny, x1 + nx, y1 + ny, x0 - nx, y0 - ny, x1 - nx, y1 - ny);
    }
  }
  // 13/11/2026: anche cordoli, mezzerie e strisce a pixel interi (opz.esatto), come i binari: prima
  // si allargavano ad almeno 1,5 pixel e da lontano si impastavano (ricerca/difetti_13-11.md).
  const meshCordoli = await nastri(S.cordoli, '#dcd7ca', 0.1, 0.1, { esatto: true });
  const meshMezzerie = await nastri(S.mezzerie, '#e9e7dd', 0.08, 0.12, { esatto: true });
  const meshStrisce = await nastri(strisce, '#f1efe6', 0.35, 0.12, { esatto: true });
  // Disegno dei binari: una fascia di sede sotto, poi la gola scura e il fungo chiaro della rotaia.
  // Le traversine ci sono solo dove il Comune dice che la sede non è pavimentata.
  const sede = [];
  for (const b of S.binari) for (let i = 0; i + 3 < b.length; i += 2) sede.push(b[i], b[i + 1], b[i + 2], b[i + 3]);
  const meshSede = await nastri(sede, '#6c6863', 1.05, 0.08);
  const meshTraversine = await nastri(S.traversine || [], '#4b4038', 0.13, 0.1, { esatto: true, passo: 1.2, indici: S.traversine_n });
  // gole e rotaie si costruiscono dall'asse del binario (sede): lo spostamento di 72 cm lo fa il disegno (opz.rotaia)
  const meshGole = await nastri(sede, '#2c2c31', 0.09, 0.13, { esatto: true, rotaia: 0.72 });
  const meshBinari = await nastri(sede, '#b9bcc4', 0.035, 0.15, { esatto: true, rotaia: 0.72 });

  // ---------------------------------------------------------------- oggetti
  // scatola colorata; "alto" è il colore della faccia di sopra, se diverso
  function scatola(w, h, d, x, y, z, colore, alto = null) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    g.translate(x, y + h / 2, z);
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, cc = new Float32Array(n * 3);
    const c = new THREE.Color(colore), ca = new THREE.Color(alto || colore);
    for (let i = 0; i < n; i++) (g.attributes.normal.getY(i) > 0.5 ? ca : c).toArray(cc, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    return g;
  }
  // I pali veri sono più sottili di un pixel: si allargano quanto basta per restare visibili.
  function materialeOggetto(palo) {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    if (palo) {
      m.onBeforeCompile = (sh) => {
        sh.uniforms.metriPerPixel = mpp;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float metriPerPixel;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            transformed.xz = sign(transformed.xz) * max(abs(transformed.xz), vec2(0.5 * metriPerPixel));`);
      };
    }
    return stilizza(m, { oggetto: palo ? 'palo' : 'pieno' });
  }
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), pp = new THREE.Vector3();
  function ripeti(geo, passo, dati_, palo, leggi) {
    const n = Math.floor(dati_.length / passo);
    const mesh = new THREE.InstancedMesh(geo, materialeOggetto(palo), n);
    const col = new THREE.Color();
    for (let k = 0; k < n; k++) {
      const { x, y, ang = 0, colore, scala } = leggi(k * passo);
      qq.setFromEuler(new THREE.Euler(0, ang, 0));
      pp.set(scenaX(x), quotaSu(x, y), scenaZ(y));
      if (scala) sc.set(scala[0], scala[1], scala[2]); else sc.set(1, 1, 1);
      mesh.setMatrixAt(k, m4.compose(pp, qq, sc));
      if (colore) mesh.setColorAt(k, col.set(colore));
    }
    mesh.receiveShadow = true;
    scena.add(mesh);
    return mesh;
  }

  // Lampione: palo, braccio, testa.
  const geoLampione = mergeGeometries([
    scatola(0.16, 9, 0.16, 0, 0, 0, '#4d4f58'),
    scatola(1.3, 0.3, 0.16, 0.6, 8.8, 0, '#4d4f58'),
    scatola(0.7, 0.35, 0.4, 1.2, 8.75, 0, '#3d3f48', '#d8d6c8'),
  ]);
  const meshLampioni = ripeti(geoLampione, 2, S.lampioni, true, (i) => ({ x: S.lampioni[i], y: S.lampioni[i + 1], ang: caso(S.lampioni_s[i / 2]) * 6.28 }));
  // Lanterna a muro (24/11/2026): i lampioni di Mapillary che stanno a meno di 1,5 m da un muro (o dentro un portico) sono
  // lampade appese alla facciata. strade.lampioni_muro = terne x, y, ang; x, y sono sul muro e ang è la direzione verso fuori
  // (come l'angolo dei lampioni: la forma sporge lungo +x). Una piastra sul muro, un braccio corto, una lanterna sotto il braccio.
  const geoLanterna = mergeGeometries([
    scatola(0.12, 0.75, 0.3, -0.06, 3.45, 0, '#4d4f58'),
    scatola(0.8, 0.1, 0.1, 0.4, 4.1, 0, '#4d4f58'),
    scatola(0.4, 0.55, 0.4, 0.75, 3.5, 0, '#3d3f48', '#d8d6c8'),
  ]);
  const meshLanterne = ripeti(geoLanterna, 3, S.lampioni_muro || [], true, (i) => ({ x: S.lampioni_muro[i], y: S.lampioni_muro[i + 1], ang: S.lampioni_muro[i + 2] }));

  // Semaforo: palo corto e testa scura con una luce (rossa o verde a caso).
  const geoSemaforo = mergeGeometries([
    scatola(0.14, 3.4, 0.14, 0, 0, 0, '#3f414a'),
    scatola(0.5, 1.1, 0.4, 0.3, 2.6, 0, '#1d1d24'),
    scatola(0.52, 0.35, 0.42, 0.3, 3.2, 0, '#ffffff'),
  ]);
  const meshSemafori = ripeti(geoSemaforo, 3, S.semafori, true, (i) => ({
    x: S.semafori[i], y: S.semafori[i + 1], ang: S.semafori[i + 2], colore: caso(S.semafori_s[i / 3]) < 0.5 ? '#e0402f' : '#3fbf5f',
  }));

  // Fermata: un palo con il cartello, nel posto vero (scripts/strade.py). La pensilina ha la forma del Comune.
  // 17/11/2026 (Lorenzo: «citazione omessa»): palo e cartello più
  // grossi, più la cassetta degli orari a metà palo, che si vede da ogni lato (il cartello di taglio quasi sparisce).
  const geoPalina = mergeGeometries([
    scatola(0.16, 3.2, 0.16, 0, 0, 0, '#5a5c66'),
    scatola(0.9, 0.7, 0.14, 0.25, 2.55, 0, '#2f6fb0', '#f0e8c8'),
    scatola(0.34, 0.75, 0.34, 0, 1.15, 0, '#3d3f48', '#d8d6c8'),
  ]);
  const meshPaline = ripeti(geoPalina, 4, S.fermate, true, (i) => ({ x: S.fermate[i], y: S.fermate[i + 1], ang: S.fermate[i + 2] }));
  // 17/11/2026: "presa" invisibile attorno a ogni palina (1,7 x 3,5 x 1,4 m), poco più grande della palina vera e uguale
  // da ogni lato (prima era 1,4 x 3,3 x 1,0 e di taglio si prendeva male; Lorenzo: «citazione omessa»): si disegna solo nell'immagine dei numeri di main.js, che così sa quale fermata c'è sotto il puntatore.
  // Ogni copia riceve da main.js il suo numero ("gruppo"). Le case davanti la coprono, come coprono la palina.
  const geoPresa = new THREE.BoxGeometry(1.7, 3.5, 1.4);
  geoPresa.translate(0.2, 1.75, 0);
  const meshPresa = new THREE.InstancedMesh(geoPresa, new THREE.MeshBasicMaterial(), meshPaline.count);
  meshPresa.instanceMatrix.copy(meshPaline.instanceMatrix);
  meshPresa.visible = false;
  scena.add(meshPresa);
  // Una forma da 1 m per 1 m: ogni copia si allarga alla lunghezza e alla larghezza della sua pensilina.
  // Parete di vetro e pali stanno sul lato opposto alla strada (z negativa, vedi scripts/strade.py).
  const P_ = S.pensiline || [];
  const geoPensilina = mergeGeometries([
    scatola(1, 0.22, 1, 0, 2.6, 0, '#4e5562', '#7c8a9a'),
    scatola(0.96, 2.35, 0.06, 0, 0.25, -0.44, '#a9cfe0'),
    scatola(0.05, 2.6, 0.1, -0.46, 0, -0.44, '#4e5562'),
    scatola(0.05, 2.6, 0.1, 0.46, 0, -0.44, '#4e5562'),
  ]);
  const meshPensiline = ripeti(geoPensilina, 6, P_, false, (i) => ({ x: P_[i], y: P_[i + 1], ang: P_[i + 4], scala: [P_[i + 2], 1, P_[i + 3]] }));

  // Auto: generate da noi. Scocca del colore dell'auto, finestrini scuri, tetto come la scocca.
  const COLORI_AUTO = ['#e9e8e4', '#e9e8e4', '#c9ccd0', '#c9ccd0', '#8a8d92', '#8a8d92', '#3a3c42', '#2a2b30', '#2a2b30',
    '#2f5a94', '#a8322b', '#d9c9a8', '#4f6f55'];
  const geoAuto = mergeGeometries([
    scatola(4.1, 0.32, 1.7, 0, 0, 0, '#1b1b20'),
    scatola(4.3, 0.62, 1.82, 0, 0.3, 0, '#ffffff'),
    scatola(2.2, 0.56, 1.58, -0.2, 0.92, 0, '#24262e', '#ffffff'),
  ]);
  const meshAuto = ripeti(geoAuto, 4, S.auto, false, (i) => ({
    x: S.auto[i], y: S.auto[i + 1], ang: S.auto[i + 2], colore: COLORI_AUTO[S.auto[i + 3] % COLORI_AUTO.length],
  }));

  return {
    pezzi: { cordoli: meshCordoli, mezzerie: meshMezzerie, strisce: meshStrisce, binari: meshBinari, sede: meshSede, auto: meshAuto, paline: meshPaline },
    presaFermate: meshPresa, // vedi sopra: la usa main.js per nome e linee delle fermate
    // chiamata prima di ogni disegno: quante cose accendere a questa distanza
    aggiorna(metri) {
      meshCordoli.visible = meshMezzerie.visible = metri <= 1.01;
      meshStrisce.visible = meshGole.visible = metri <= 1.42;
      meshSede.visible = metri <= 2.01;
      // il fungo chiaro e le traversine solo da vicino: da lontano si fonderebbero in una riga sola
      meshBinari.visible = meshTraversine.visible = metri <= 0.51;
      meshLampioni.visible = meshLanterne.visible = meshSemafori.visible = meshPaline.visible = metri <= 1.01;
      meshPensiline.visible = meshAuto.visible = metri <= 2.01;
    },
    conta: {
      cordoli: S.cordoli.length / 4, strisce: strisce.length / 4, mezzerie: S.mezzerie.length / 4,
      rotaie: rotaie.length / 4, lampioni: S.lampioni.length / 2, lanterne: (S.lampioni_muro || []).length / 3, semafori: S.semafori.length / 3,
      fermate: S.fermate.length / 4, pensiline: P_.length / 6, traversine: (S.traversine || []).length / 4, auto: S.auto.length / 4,
    },
  };
}
