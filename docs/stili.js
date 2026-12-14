// Stili di disegno in prova (06/11/2026). Si scelgono con ?stile=1, 2 o 3 nell'indirizzo;
// senza, la mappa resta come prima. Chi fa cosa:
// - i materiali (main.js, stilizza) mettono ogni superficie in uno di 3 toni: luce, mezzo, buio;
// - le finestre si disegnano a numeri interi di pixel, quindi non spariscono allontanandosi;
// - il passaggio finale aggiunge bordi e riflessi sugli spigoli, poi (se c'è una tavolozza)
//   sostituisce ogni pixel con il colore più vicino tra quelli permessi.
import * as THREE from 'three';
// notte (21/11/2026): i pezzi di disegno della notte stanno in web/notte.js; qui si attaccano nei punti giusti
import { GLSL_NOTTE_COMUNE, glslToniNotte, NOTTE_FINESTRE, NOTTE_FINALE } from './notte.js';

// Tavolozze: gruppi di colori dal chiaro allo scuro. Andando verso lo scuro il colore
// scivola verso il viola, come fanno i disegnatori di pixel art (ombra mai solo "più nera").
const OCRA = ['#fff1c9', '#f2d896', '#e3bd72', '#c99a56', '#a3763f', '#7a5433', '#553a2c'];
const COTTO = ['#f4c8a8', '#e09a78', '#c9744f', '#a8553c', '#843f33', '#5f2e2d', '#3f2129'];
const PIETRA = ['#f5ecd9', '#ddd0b8', '#bfb09a', '#9c8f80', '#7b7069', '#5c5458', '#403b45'];
const ASFALTO = ['#d6dbe0', '#aeb5bd', '#878e99', '#666b78', '#4b4e5c', '#343644', '#22222e'];
const VERDE = ['#d3e08a', '#a6c95f', '#78ad4a', '#528a3e', '#376b3a', '#265032', '#1a3628'];
const ACQUA = ['#cfeaf2', '#9fd0e3', '#6eaed2', '#4a8bbd', '#356a9c', '#284e7a', '#1f3759'];
const ACCENTI = ['#ffd36b', '#7fc2a8', '#4f9483', '#14121c', '#ffffff'];
const TAVOLOZZA_RICCA = [...OCRA, ...COTTO, ...PIETRA, ...ASFALTO, ...VERDE, ...ACQUA, ...ACCENTI];
const TAVOLOZZA_POVERA = [
  '#fff4d6', '#f0cf8a', '#cf9a55', '#8f5f3a', // ocra
  '#ec9f76', '#d4764f', '#bd5b3e', '#7c3a33', // cotto
  '#e9e0cc', '#b6a993', '#7f7570', '#5f5a6e', '#4e4852', // pietra
  '#b9c0c8', '#7d8492', '#515464', '#2c2d3b', // asfalto
  '#bcd56c', '#6fa646', '#3f7a3c', '#25532f', // verde
  '#a9d8e8', '#5a9dcb', '#2f6596', '#233f66', // acqua
  '#ffd36b', '#1a1622', '#ffffff', // accenti
];

// Tavolozza grande (richiesta di Lorenzo: Sedici bit con più colori). Ogni gruppo va dal chiaro
// allo scuro; i numeri dicono tinta, quanto colore e di quanto la tinta scivola verso lo scuro.
// Si calcola in OKLCH, uno spazio in cui i passi di chiaro-scuro sembrano uguali all'occhio.
function daOklch(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  const x = lin.map((v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * Math.max(0, v) : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055)));
  return '#' + x.map((v) => v.toString(16).padStart(2, '0')).join('');
}
function rampa(h, C, spostamento, n = 10) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1);
    out.push(daOklch(0.95 - t * 0.75, C * Math.sin(Math.PI * (0.12 + 0.88 * t * 0.9)), h + spostamento * (t - 0.35)));
  }
  return out;
}
const TAVOLOZZA_GRANDE = [
  ...rampa(88, 0.11, -30), // ocra
  ...rampa(98, 0.13, -35), // giallo Savoia
  ...rampa(55, 0.08, -25), // rosa e salmone
  ...rampa(45, 0.125, -20), // terracotta
  ...rampa(33, 0.13, -15), // mattone
  ...rampa(62, 0.06, -25), // cotto spento
  ...rampa(80, 0.03, 60), // sabbia e pietra chiara
  ...rampa(70, 0.014, 120), // pietra grigia
  ...rampa(265, 0.012, 15), // grigio neutro
  ...rampa(262, 0.035, 15), // ardesia
  ...rampa(278, 0.025, 10), // asfalto
  ...rampa(175, 0.06, 25), // verde rame
  ...rampa(128, 0.135, 30), // verde prato
  ...rampa(112, 0.1, 35), // verde oliva
  ...rampa(146, 0.09, 25), // verde bosco
  ...rampa(240, 0.1, 25), // acqua
  ...rampa(225, 0.05, 25), // cielo
  '#ffd36b', '#14121c', '#ffffff',
];

// Moltiplicatori di colore (spazio dello schermo, sRGB). [rosso, verde, blu].
export const STILI = {
  1: {
    nome: 'Nitida', descrizione: 'colori veri, 3 toni, ombre nette',
    toni: { luce: [1.0, 1.0, 0.98], mezzo: [0.88, 0.86, 0.87], buio: [0.6, 0.59, 0.68] },
    bordo: [0.5, 0.47, 0.56], piega: [0.78, 0.76, 0.82], riflesso: 0.1,
    saturazione: 1.15, livelli: 32, tavolozza: null, retino: 0,
  },
  2: {
    nome: 'Sedici bit', descrizione: 'tavolozza fissa di 47 colori, ombre viola, spigoli accesi',
    toni: { luce: [1.05, 1.02, 0.93], mezzo: [0.86, 0.82, 0.86], buio: [0.54, 0.52, 0.74] },
    bordo: [0.4, 0.36, 0.5], piega: [0.72, 0.68, 0.8], riflesso: 0.2,
    saturazione: 1.18, livelli: 0, tavolozza: TAVOLOZZA_RICCA, retino: 0,
  },
  3: {
    nome: 'Retino', descrizione: 'tavolozza di 28 colori, retino di puntini tra i toni, bordi quasi neri',
    toni: { luce: [1.06, 1.03, 0.94], mezzo: [0.84, 0.8, 0.84], buio: [0.5, 0.47, 0.62] },
    bordo: [0.26, 0.23, 0.34], piega: [0.66, 0.62, 0.76], riflesso: 0.24,
    saturazione: 1.25, livelli: 0, tavolozza: TAVOLOZZA_POVERA, retino: 0.04,
  },
  // Sedici bit con più colori: quattro toni, tetti e muri più vari.
  4: {
    nome: 'Sedici bit, più colori', descrizione: 'tavolozza fissa di 173 colori, 4 toni, tetti e muri più vari',
    toni: { luce: [1.05, 1.02, 0.94], mezzo: [0.87, 0.84, 0.87], buio: [0.62, 0.6, 0.76], profondo: [0.52, 0.5, 0.68] },
    bordo: [0.42, 0.38, 0.5], piega: [0.74, 0.7, 0.8], riflesso: 0.18,
    saturazione: 1.15, livelli: 0, tavolozza: TAVOLOZZA_GRANDE, retino: 0, ricca: true,
  },
  // Come il 4, più dettagli piccoli: coppi, comignoli, persiane, balconi, zoccoli, ghiaia.
  5: {
    nome: 'Sedici bit, più colori e dettagli', descrizione: 'come il 4, con coppi, comignoli, persiane, balconi e negozi',
    toni: { luce: [1.05, 1.02, 0.94], mezzo: [0.87, 0.84, 0.87], buio: [0.62, 0.6, 0.76], profondo: [0.52, 0.5, 0.68] },
    bordo: [0.42, 0.38, 0.5], piega: [0.74, 0.7, 0.8], riflesso: 0.18,
    saturazione: 1.15, livelli: 0, tavolozza: TAVOLOZZA_GRANDE, retino: 0, ricca: true, dettagli: true,
  },
};

const v3 = ([a, b, c]) => `vec3(${a.toFixed(3)}, ${b.toFixed(3)}, ${c.toFixed(3)})`;
const lineare = (t) => t.map((x) => Math.pow(x, 2.2));

// OKLab: uno spazio di colore in cui "vicino" somiglia a come lo vede l'occhio.
function oklab(hex) {
  const c = new THREE.Color(hex); // three.js lo tiene già in lineare
  const l = 0.4122 * c.r + 0.5363 * c.g + 0.0514 * c.b;
  const m = 0.2119 * c.r + 0.6807 * c.g + 0.1074 * c.b;
  const s = 0.0883 * c.r + 0.2817 * c.g + 0.63 * c.b;
  const [a, b, d] = [Math.cbrt(l), Math.cbrt(m), Math.cbrt(s)];
  return [0.2105 * a + 0.7936 * b - 0.0041 * d, 1.978 * a - 2.4286 * b + 0.4506 * d, 0.0259 * a + 0.7828 * b - 0.8087 * d];
}

// Una "scatola" 32×32×32: per ogni colore possibile, il colore permesso più vicino.
// Si calcola una volta sola all'apertura; dopo, ogni pixel fa una sola lettura.
export function creaTavolozza(colori, N = 32) {
  const pal = colori.map((h) => ({ lab: oklab(h), byte: new THREE.Color(h).convertLinearToSRGB() }));
  const dati = new Uint8Array(N * N * N * 4);
  const aHex = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
  let i = 0;
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
    const [x, y, z] = oklab(`#${aHex((r + 0.5) / N)}${aHex((g + 0.5) / N)}${aHex((b + 0.5) / N)}`);
    let meglio = null, dist = Infinity;
    for (const p of pal) {
      const d = (p.lab[0] - x) ** 2 + (p.lab[1] - y) ** 2 + (p.lab[2] - z) ** 2;
      if (d < dist) { dist = d; meglio = p; }
    }
    dati[i++] = Math.round(meglio.byte.r * 255);
    dati[i++] = Math.round(meglio.byte.g * 255);
    dati[i++] = Math.round(meglio.byte.b * 255);
    dati[i++] = 255;
  }
  const t = new THREE.Data3DTexture(dati, N, N, N);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

// ------------------------------------------------------------ pezzi di shader
// Puntini: il disegno resta attaccato alla città quando si sposta la vista (scartoPixel).
// Dal 13/11/2026 ghiaia, foglie e puntini del suolo stanno in celle ferme nel mondo, in metri (casoMondo):
// prima si calcolavano dalla posizione sullo schermo e "nuotavano" girando e zoomando. Resta legato allo schermo
// solo il retino (bayer4), che lo stile 5 non usa (retino: 0).
export const GLSL_PUNTINI = /* glsl */`
  uniform vec2 scartoPixel;
  uniform float metriPerPixel;
  // numero a caso ripetibile da una cella (senza seno: uguale su ogni scheda video anche con numeri grandi)
  float casoCella2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float casoCella3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  // Lato di una cella ferma nel mondo: la più piccola potenza di 2 in metri (1/16, 1/8, ... ) larga almeno k pixel.
  // Quando le celle raddoppiano, ognuna prende il numero della sua sottocella d'angolo (indice in sedicesimi di metro):
  // i puntini che restano sono sempre gli stessi, come le finestre di cellaFerma.
  float latoCella(float k) { return exp2(max(-4.0, ceil(log2(k * metriPerPixel)))); }
  float casoMondo2(vec2 p, float k) { float c = latoCella(k); return casoCella2(floor(p / c) * (c * 16.0)); }
  float casoMondo3(vec3 p, float k) { float c = latoCella(k); return casoCella3(floor(p / c) * (c * 16.0)); }
  float bayer4(vec2 p) {
    vec2 q = mod(floor(p), 4.0);
    const float m[16] = float[16](0.,8.,2.,10., 12.,4.,14.,6., 3.,11.,1.,9., 15.,7.,13.,5.);
    return (m[int(q.x) + 4 * int(q.y)] + 0.5) / 16.0;
  }
  float casoPixel(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
  // Celle ferme (09/11/2026): finestre, negozi, conci e file di coppi stanno in punti fissi della città.
  // u = metri lungo il muro (o quota), passo = metri di una cella, d = metri in un pixel.
  // Prima il passo era un numero intero di pixel: girando la vista cambiava di poco, e le finestre
  // lontane dall'angolo scivolavano lungo il muro. Se una cella è più stretta di 3 pixel se ne tiene
  // una ogni 2 (poi 4, 8...): quelle rimaste sono sempre le stesse.
  // Ritorna: x = numero della cella, y = colonna di pixel dentro la cella, z = passo usato (metri).
  vec3 cellaFerma(float u, float passo, float d) {
    float p = passo * exp2(max(0.0, ceil(log2(3.0 * d / passo))));
    float i = floor(u / p);
    return vec3(i, floor((u - i * p) / d), p);
  }
  ${GLSL_NOTTE_COMUNE}
`;

// Le 3 tinte: "L" è quanta luce arriva qui. Sole pieno su un tetto piano circa 2,9;
// muro verso il sole circa 2,2; muro in ombra circa 0,7; suolo in ombra circa 1,1.
// foglie: true -> la luce varia pixel per pixel e la chioma sembra fatta di foglie.
export function glslToni(st, opzioni = {}) {
  const { foglie = false, puntiniSuolo = false } = opzioni;
  return /* glsl */`
  {
    const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
    float L = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, LUMA) * PI
      / max(dot(diffuseColor.rgb, LUMA), 0.001);
    vec2 cellaPx = gl_FragCoord.xy + scartoPixel;
    // foglie: macchie in celle ferme sulla chioma (vMondoP, metri), larghe almeno 1,5 pixel
    ${foglie ? 'L += (casoMondo3(vMondoP, 1.5) - 0.5) * 1.5;' : ''}
    ${puntiniSuolo && st.retino > 0 ? 'L += (bayer4(cellaPx) - 0.5) * 0.7;' : ''}
    vec3 tinta = L < 1.65 ? ${v3(lineare(st.toni.buio))} : (L < 2.55 ? ${v3(lineare(st.toni.mezzo))} : ${v3(lineare(st.toni.luce))});
    ${st.toni.profondo ? `if (L < 0.9) tinta = ${v3(lineare(st.toni.profondo))};` : ''}
    ${st.dettagli && puntiniSuolo ? 'tinta *= 1.0 + (casoMondo2(vMondoP.xz, 1.5) - 0.5) * 0.05;' : ''}
    outgoingLight = diffuseColor.rgb * tinta;
    ${glslToniNotte(st, opzioni)}
  }`;
}

// Finestre nitide a pixel interi, ferme sul muro. u = metri lungo il muro, rel = metri sopra il piano terra.
// du = quanti metri di muro stanno in una colonna di pixel, dq = quanti in una riga.
// Ogni finestra ha il suo posto fisso sul muro (cellaFerma); dentro la cella si conta in pixel interi,
// così le finestre sono tutte larghe uguali e lo spazio tra due finestre varia al massimo di 1 pixel.
// Da lontano si tiene una finestra ogni 2 (o 4): il disegno si dirada, ma non sparisce e non scivola.
// Da vicino compaiono davanzali, cornici e persiane.
export const glslFinestre = (st) => /* glsl */`
  if (vFacciata.w > 2.5) {
    // Monumenti fatti a mano: z = altezza di un corso in metri. w = 3: conci sfalsati, ognuno con il suo
    // tono (pietra, mattoni); w = 4: righe orizzontali alterne (intonaco a fasce). Da lontano spariscono.
    float rel = vQuota - vFacciata.y;
    float du = max(abs(dFdx(vFacciata.x)), 0.001), dq = max(abs(dFdy(vQuota)), 0.001);
    if (vFacciata.z / dq >= 2.0) {
      float riga = floor(rel / vFacciata.z);
      float cq = floor((rel - riga * vFacciata.z) / dq);
      if (vFacciata.w < 3.5) {
        float lc = vFacciata.z * 2.2;  // lunghezza di un concio
        float sfalsa = mod(riga, 2.0) * 0.5 * cellaFerma(0.0, lc, du).z;
        vec3 cc = cellaFerma(vFacciata.x + sfalsa, lc, du);
        float cu = cc.y;
        float tono = fract(sin(dot(vec2(cc.x, riga), vec2(12.9898, 78.233))) * 43758.5453);
        diffuseColor.rgb *= 0.9 + tono * 0.2;
        if (cq < 1.0 || cu < 1.0) diffuseColor.rgb *= 0.78;
      } else if (mod(riga, 2.0) > 0.5) {
        diffuseColor.rgb *= vec3(0.9, 0.84, 0.72);
      }
    }
  } else if (vFacciata.w > 0.5 && vFacciata.z > 1.5) {
    float u = vFacciata.x;
    float rel = vQuota - vFacciata.y;
    float du = max(abs(dFdx(u)), 0.001), dq = max(abs(dFdy(vQuota)), 0.001);
    float hb = fract(vFacciata.y * 7.31); // un numero diverso per ogni palazzo
    ${NOTTE_FINESTRE.inizio}
    float passo = ${st.dettagli ? '3.0 + hb * 0.9' : '3.4'};
    // colonne: Pn = pixel di una finestra con il suo pezzo di muro (non intero), Pu = arrotondato
    vec3 cc = cellaFerma(u, passo, du);
    float colonna = cc.x, cu = cc.y;
    float Pn = passo / du, Pu = max(1.0, floor(Pn + 0.5));
    // piani all'altezza vera; solo da molto lontano (piano sotto 2,5 pixel) righe di 3 pixel come prima.
    // Girando la vista dq non cambia (camera ortografica, muri verticali): i piani non scivolano mai.
    float Pq0 = vFacciata.z / dq, Pq = max(3.0, floor(Pq0 + 0.5));
    float piano, cq;
    if (Pq0 >= 2.5) { piano = floor(rel / vFacciata.z); cq = floor((rel - piano * vFacciata.z) / dq); }
    else { piano = floor(rel / (Pq * dq)); cq = floor(fract(rel / (Pq * dq)) * Pq); }
    ${st.vicinoB ? `if (metriPerPixel < 0.17) { // prova ?vicino=b: grana dell'intonaco, in celle ferme sul muro
      float gi = casoMondo2(vec2(u, vQuota), 1.5);
      if (gi > 0.93) diffuseColor.rgb *= 0.86; else if (gi < 0.05) diffuseColor.rgb *= 1.1;
    }` : ''}
    float largo = max(1.0, floor(min(Pn, Pu) * 0.45)), alto = max(1.0, floor(Pq * 0.5));
    float x0 = floor((Pu - largo) * 0.5), y0 = max(1.0, floor((Pq - alto) * 0.5));
    float dentroU = step(x0, cu) * step(cu, x0 + largo - 0.5);
    float dentroQ = step(y0, cq) * step(cq, y0 + alto - 0.5);
    vec3 base = diffuseColor.rgb;
    if (rel >= 0.0) {
      ${st.dettagli ? `if (rel < 0.9 && Pq >= 4.0) diffuseColor.rgb = base * 0.62; // zoccolo di pietra scura` : ''}
      if (piano >= 1.0) {
        if (Pq >= 6.0 && cq < 1.0) diffuseColor.rgb = base * 1.25;                 // cornice tra i piani
        if (Pu >= 5.0 && cq == y0 - 1.0 && dentroU > 0.5) diffuseColor.rgb = base * 1.45; // davanzale
        ${st.dettagli ? `// alcuni palazzi hanno balconi: una riga scura più larga della finestra, un piano sì e uno no
        if (Pq >= 5.0 && hb > 0.6 && mod(piano, 2.0) < 1.0 && cq == y0 - 1.0 && cu >= x0 - 1.0 && cu <= x0 + largo) diffuseColor.rgb = base * 0.4;` : ''}
        if (Pu >= ${st.dettagli ? '5.0' : '6.0'} && vFacciata.w < 1.1 && dentroQ > 0.5 && (cu == x0 - 1.0 || cu == x0 + largo)) {   // persiane
          diffuseColor.rgb = hb < 0.45 ? vec3(0.06, 0.13, 0.08) : (hb < 0.75 ? vec3(0.15, 0.08, 0.05) : base * 0.62);
        }
        if (dentroU * dentroQ > 0.5) {
          float riflette = fract(sin(dot(vec2(colonna, piano), vec2(12.9898, 78.233))) * 43758.5453);
          diffuseColor.rgb = riflette > 0.82 ? vec3(0.26, 0.36, 0.5) : base * 0.2 + vec3(0.012, 0.018, 0.04);
          ${NOTTE_FINESTRE.vetro}
        }
      } else if (piano >= 0.0) {
        if (vFacciata.w > 1.5) {            // portico: archi scuri
          float ca = cellaFerma(u, 4.2, du).y;
          if (ca >= 1.0 && cq < Pq - 1.0) diffuseColor.rgb = base * 0.1 + vec3(0.005, 0.005, 0.015);
        } else {                             // negozi e portoni
          vec3 negozio = cellaFerma(u, 4.6, du);
          float cn = negozio.y;
          if (cn >= 1.0 && cq < Pq - 1.0 && cq >= min(1.0, Pq - 2.0)) {
            diffuseColor.rgb = base * 0.22 + vec3(0.01, 0.015, 0.03);
            ${NOTTE_FINESTRE.vetrina}
          }
          ${st.dettagli ? `// da vicino le insegne: una riga colorata sopra la vetrina, diversa per ogni negozio
          if (Pq >= 6.0 && cn >= 1.0 && cq == Pq - 2.0) {
            float ni = fract(sin(negozio.x * 12.9898 + hb * 78.233) * 43758.5453);
            diffuseColor.rgb = ni < 0.3 ? vec3(0.45, 0.06, 0.04) : (ni < 0.55 ? vec3(0.05, 0.22, 0.1) : (ni < 0.75 ? vec3(0.6, 0.5, 0.25) : base * 0.5));
            ${NOTTE_FINESTRE.insegna}
          }` : ''}
        }
      }
    }
  }
  ${st.dettagli ? `else if (vFacciata.w < 0.5) {
    vec3 base = diffuseColor.rgb;
    // Falda o tetto piano (13/11/2026): si decide dalla pendenza vera della superficie, cioè dalla sua normale, che si
    // ricava dalla forma stessa (dFdx, dFdy della posizione nel mondo) e non dipende da dove guarda la camera.
    // Prima si guardava solo quanto cambia la quota da una riga di pixel alla successiva: una falda che scende verso
    // destra o sinistra dello schermo sembrava piatta, prendeva la ghiaia e girando cambiava di colpo.
    vec3 pM = vec3(vMondo.x, vQuota, vMondo.y);
    vec3 nM = normalize(cross(dFdx(pM), dFdy(pM)));
    // metri di quota in un pixel, lungo l'asse dello schermo dove cambia di più: così la riga di coppi è larga
    // esattamente 1 pixel in ogni colonna (o riga), a qualsiasi giro della vista
    float dr = max(abs(dFdx(vQuota)), abs(dFdy(vQuota)));
    if (abs(nM.y) < 0.985) {  // più ripida di circa 10 gradi (le falde calcolate ne hanno 23)
      // falda: file di coppi che seguono la gronda, ferme sul tetto: una fila ogni 20 cm di quota
      // (stima di stile), da lontano una ogni 2, 4... Prima una ogni 3 pixel: girando scivolavano.
      vec3 cf = cellaFerma(vQuota, 0.2, dr);
      bool fila = dr < 0.75 && cf.y < 1.0;
      ${st.vicinoB ? `// prova ?vicino=b: sotto ogni fila una riga di luce, e i giunti tra i coppi (uno ogni 30 cm, sfalsati)
      vec2 giu = normalize(nM.xz + vec2(0.00001, 0.0));
      float wg = dot(vMondo, vec2(-giu.y, giu.x)) + mod(floor(vQuota / cf.z), 2.0) * 0.15;
      float dw = max(max(abs(dFdx(wg)), abs(dFdy(wg))), 0.0001);
      if (!fila && metriPerPixel < 0.17) {
        if (cf.y < 2.0) diffuseColor.rgb = base * 1.12;
        else if (0.3 / dw >= 3.0 && cellaFerma(wg, 0.3, dw).y < 1.0) diffuseColor.rgb = base * 0.84;
      }` : ''}
      if (fila) diffuseColor.rgb = base * 0.72;
    } else {
      // tetto piano: ghiaia a puntini in celle ferme sul tetto (almeno 1,5 pixel) e piccoli impianti (inventati, non misurati)
      float ghiaia = casoMondo2(vMondo, 1.5);
      if (ghiaia > 0.88) diffuseColor.rgb = base * 0.92;
      ${st.vicinoB ? 'if (metriPerPixel < 0.17 && ghiaia > 0.8) diffuseColor.rgb = base * (ghiaia > 0.95 ? 1.1 : 0.84); // prova ?vicino=b' : ''}
      vec2 q = fract(vMondo / 7.0);
      float h = fract(sin(dot(floor(vMondo / 7.0), vec2(127.1, 311.7))) * 43758.5453);
      if (h > 0.8 && abs(q.x - 0.5) < 0.11 && abs(q.y - 0.5) < 0.11) diffuseColor.rgb = base * 0.55;
    }
  }` : ''}
  ${NOTTE_FINESTRE.aMano}
`;

// Il passaggio finale per gli stili nuovi: stessa idea del vecchio, con le pieghe in più.
export function glslFinale(st) {
  return /* glsl */`
    uniform sampler2D tColore, tProfondita, tNumeri;
    ${st.tavolozza ? 'uniform highp sampler3D tTavolozza;' : ''}
    uniform vec2 risoluzione, scartoPixel;
    uniform float vicino, lontano, soglia, accesoA, accesoB, metriPerPixel;
    ${NOTTE_FINALE.dichiara}
    varying vec2 vUv;
    float prof(vec2 uv) { return vicino + texture2D(tProfondita, uv).r * (lontano - vicino); }
    float acceso(vec2 uv) {
      vec4 n = texture2D(tNumeri, uv);
      float g = floor(n.r * 255.0 + 0.5) + 256.0 * floor(n.g * 255.0 + 0.5);
      return (g > 0.5 && (abs(g - accesoA) < 0.5 || abs(g - accesoB) < 0.5)) ? 1.0 : 0.0;
    }
    float bayer4(vec2 p) {
      vec2 q = mod(floor(p), 4.0);
      const float m[16] = float[16](0.,8.,2.,10., 12.,4.,14.,6., 3.,11.,1.,9., 15.,7.,13.,5.);
      return (m[int(q.x) + 4 * int(q.y)] + 0.5) / 16.0;
    }
    vec3 aTavolozza(vec3 s) {
      ${st.tavolozza ? 'return texture(tTavolozza, clamp(s, 0.0, 1.0)).rgb;' : `return floor(s * ${st.livelli.toFixed(1)} + 0.5) / ${st.livelli.toFixed(1)};`}
    }
    void main() {
      vec2 p = 1.0 / risoluzione;
      // Il centro esatto del pixel di mappa: se lo schermo non è un multiplo esatto della
      // mappa, senza questo i "vicini" di una riga sbagliano e compare una riga grigia.
      vec2 uv = (floor(vUv * risoluzione) + 0.5) * p;
      vec4 c4 = texture2D(tColore, uv); // di notte il quarto numero dice se il pixel è una luce (notte.js)
      vec3 c = c4.rgb;
      float d = prof(uv);
      float x1 = prof(uv + vec2(p.x, 0.0)), x0 = prof(uv - vec2(p.x, 0.0));
      float y1 = prof(uv + vec2(0.0, p.y)), y0 = prof(uv - vec2(0.0, p.y));
      float salto = max(max(x1, x0), max(y1, y0)) - d;
      ${st.vicinoB ? `if (metriPerPixel < 0.17) { // prova ?vicino=b: da vicino i contorni sono larghi 2 pixel
        float x2 = prof(uv + vec2(2.0 * p.x, 0.0)), x3 = prof(uv - vec2(2.0 * p.x, 0.0));
        float y2 = prof(uv + vec2(0.0, 2.0 * p.y)), y3 = prof(uv - vec2(0.0, 2.0 * p.y));
        salto = max(salto, max(max(x2, x3), max(y2, y3)) - d);
      }` : ''}
      vec3 s = pow(max(c, 0.0), vec3(1.0 / 2.2));
      s = mix(vec3(dot(s, vec3(0.299, 0.587, 0.114))), s, ${st.saturazione.toFixed(3)});
      // Spigoli: con la camera ortografica la profondità cambia a passo costante su una
      // faccia piana. Se il passo cambia c'è uno spigolo: in fuori (lo accendo) o in dentro (lo scurisco).
      if (notte > 0.5 && c4.a < 0.75) {
        // notte: finestre accese e lampioni restano come sono, senza bordo scuro né spigoli
      } else if (salto > soglia) {
        s *= notte > 0.5 ? ${v3(NOTTE_FINALE.bordo)} : ${v3(st.bordo)};
      } else {
        float limite = metriPerPixel * 0.55;
        bool vx = abs(x1 - d) < soglia && abs(x0 - d) < soglia;
        bool vy = abs(y1 - d) < soglia && abs(y0 - d) < soglia;
        float px = vx ? x1 + x0 - 2.0 * d : 0.0, py = vy ? y1 + y0 - 2.0 * d : 0.0;
        if (min(px, py) < -limite * 2.2) s *= notte > 0.5 ? ${v3(NOTTE_FINALE.piega)} : ${v3(st.piega)};
        else if (max(px, py) > limite) s = notte > 0.5 ? mix(s, ${v3(NOTTE_FINALE.riflesso)}, ${(st.riflesso * 0.5).toFixed(3)}) : mix(s, vec3(1.0, 0.97, 0.86), ${st.riflesso.toFixed(3)});
      }
      ${st.retino > 0 ? `s += (bayer4(gl_FragCoord.xy + scartoPixel) - 0.5) * ${st.retino.toFixed(3)};` : ''}
      ${NOTTE_FINALE.alone}
      // di notte la tavolozza della notte; i monumenti sotto i fari (quarto numero 0,875) tengono i colori del giorno
      if (notte > 0.5 && !(c4.a > 0.8 && c4.a < 0.95)) s = texture(tTavolozzaNotte, clamp(s, 0.0, 1.0)).rgb; else s = aTavolozza(s);
      if (accesoA > 0.0 || accesoB > 0.0) {
        if (acceso(uv) > 0.5) {
          s = mix(s, vec3(1.0, 0.9, 0.62), 0.18);
        } else {
          float bordo = 0.0;
          for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++)
            bordo = max(bordo, acceso(uv + vec2(float(i) * p.x, float(j) * p.y)));
          if (bordo > 0.5) s = vec3(1.0, 0.8, 0.27);
        }
      }
      gl_FragColor = vec4(clamp(s, 0.0, 1.0), 1.0);
    }`;
}

// Colori del suolo negli stili nuovi: meno gialli di prima, perché la saturazione finale li
// spingerebbe verso l'arancione; asfalto più freddo, così le strade si staccano dai marciapiedi.
export const SUOLO_STILE = {
  prato: '#86ad5c', bosco: '#4e8a3a', orto: '#8f9a58', giardino: '#7aa856', giardino_alberato: '#6a9a4c',
  argine: '#6b7446', // 14/11/2026: argini dei fiumi, erba rada e cespugli (grigio-oliva nella foto aerea), non più verde giardino
  giochi: '#b9a988', cortile: '#a39a8c', campo: '#5fa857', campo_terra: '#a8583a', parcheggio: '#6f7078',
  strada: '#5e5f6b', strada_pietra: '#8a847c', incrocio: '#5e5f6b', incrocio_pietra: '#8a847c',
  piazza: '#aca698', pedonale: '#c2baa8', marciapiede: '#9d9a94', marciapiede_pietra: '#bbb5a8', marciapiede_raso: '#a8a498',
  scivolo: '#cfc8b8', salvagente: '#c4bfb2', spartitraffico: '#94958c', aiuola: '#6f9a50',
  sentiero: '#b9ab90', gradinata: '#aca594', ciclabile: '#a8705e', tram: '#4c4a4c', tram_terra: '#7d7263', ferrovia: '#5f5a58',
  spiaggia: '#cdc09a', acqua: '#3f83b8', muro: '#7f7b74',
};

// Muri negli stili nuovi: gli stessi intonaci di Torino, un po' più pieni, perché tre toni e
// una tavolozza fissa li spegnerebbero (l'ocra diventerebbe grigio).
export const MURI_STILE = {
  storici: ['#e8c47e', '#efd592', '#e8ae8a', '#eddcc0', '#ddd0b4', '#dc9a6c', '#ebcb92', '#e0bc88'],
  novecento: ['#e0c594', '#d4c4a8', '#e6d0a4', '#d9ba88'],
  dopoguerra: ['#d2ccc0', '#bdb7ad', '#dccfb8', '#ccb898', '#c4beb2'],
  recenti: ['#e8e4da', '#c7c9cb', '#d6d0c2', '#b9bcbf'],
  mattone: '#b87050', pietra: '#dcd2bb', castello: '#cc9e74', capannone: '#b8b6b0',
};

// Stessi gruppi, ma più numerosi, per gli stili con la tavolozza grande.
export const MURI_RICCHI = {
  storici: ['#e8c47e', '#efd07a', '#f0dfb4', '#e6b39a', '#e2a184', '#ddd0b4', '#efe6d0', '#d69a6a', '#d48f5e', '#ead9a0', '#cfc6b2', '#ecc8b4'],
  novecento: ['#e0c594', '#d4c4a8', '#e6d0a4', '#d9ba88', '#c9b28e', '#e3d6bd'],
  dopoguerra: ['#d2ccc0', '#bdb7ad', '#dccfb8', '#ccb898', '#c4beb2', '#b3ada6', '#c9c0a8'],
  recenti: ['#e8e4da', '#c7c9cb', '#d6d0c2', '#b9bcbf', '#a8acb0', '#dcdde0'],
  mattone: '#b87050', pietra: '#dcd2bb', castello: '#cc9e74', capannone: '#b8b6b0',
};
// Dal più scuro al più chiaro: qui la foto aerea torna a contare, perché sceglie il chiaro-scuro.
const COTTI_RICCHI = ['#8a5240', '#9a5e48', '#a86a50', '#b47558', '#bf8264', '#c99073'];
const ARDESIE_RICCHE = ['#6b6e76', '#7a7c82', '#8a8a8c', '#96918c'];
const PIANI_RICCHI = ['#a09a90', '#aca69a', '#b8b1a4', '#c4bdb0', '#9a9c9e'];
export function coloreTettoRicco(hsl, aFalde, caso, segni = {}) {
  const scala = (lista, t) => lista[Math.max(0, Math.min(lista.length - 1, Math.floor(t * lista.length)))];
  const t = (hsl.l - 0.22) / 0.38 + (caso - 0.5) * 0.3; // quanto è chiaro nella foto, più un po' di varietà
  // segni (da main.js): verde = tetto giardino vero; caldo = grigio caldo, quasi sempre coppi sbiaditi
  if (!aFalde) return segni.verde && hsl.l < 0.5 ? '#6f9a50' : scala(PIANI_RICCHI, t);
  return ((hsl.h < 0.11 || hsl.h > 0.95) && hsl.s > 0.12) || segni.caldo ? scala(COTTI_RICCHI, t) : scala(ARDESIE_RICCHE, t);
}

// Tetti negli stili nuovi: pochi colori scelti a mano invece dei mille della foto aerea.
// La foto serve ancora a decidere quale: rossiccio o no, chiaro o scuro.
// Coppi (falde rossicce): 4 cotti. Lamiera, ardesia, altro: 3 grigi. Tetti piani: 3 grigi caldi.
const COTTI = ['#ad6a4e', '#9e6048', '#925844', '#b87c5e'];
const ARDESIE = ['#83858c', '#6f7178', '#94908c'];
const PIANI = ['#b5aea2', '#a29c92', '#c2bbaf'];
export function coloreTettoStile(hsl, aFalde, caso, segni = {}) {
  const k = (lista) => lista[Math.floor(caso * lista.length)];
  if (!aFalde) return segni.verde && hsl.l < 0.5 ? '#6f9a50' : k(PIANI);
  return ((hsl.h < 0.11 || hsl.h > 0.95) && hsl.s > 0.12) || segni.caldo ? k(COTTI) : k(ARDESIE);
}
