// Pianta vera dei monumenti fatti a mano (21/11/2026), per tenere gli arredi di Mapillary lontani dal lavoro a mano.
// Costruisce i monumenti con il codice vero della mappa (come scripts/controlli/banco_monumenti.mjs: niente browser,
// un paio di secondi) e segna su una griglia da 0,5 m le celle coperte dai loro triangoli e dai pezzi della carta che
// il monumento nasconde o colora. Scrive dati/mapillary/_impronta_monumenti.pgm (immagine in grigi: 0 = niente,
// altrimenti il numero del monumento) e dati/mapillary/_impronta_monumenti.json (nomi e conti). Sola lettura di web/.
// Uso: node scripts/mapillary/impronta_monumenti.mjs
// three.js sta fuori dal progetto: %LOCALAPPDATA%\mappa-torino-banco (vedi note di progetto).
import { readFileSync, writeFileSync } from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const CARTELLA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BANCO = path.join(process.env.LOCALAPPDATA || '', 'mappa-torino-banco', 'node_modules', 'three');
const fileThree = pathToFileURL(path.join(BANCO, 'build', 'three.module.js')).href;
const addons = pathToFileURL(path.join(BANCO, 'examples', 'jsm') + path.sep).href;
const gancio = `export async function resolve(s, c, n) {
  if (s === 'three') return { url: ${JSON.stringify(fileThree)}, shortCircuit: true };
  if (s.startsWith('three/addons/')) return { url: ${JSON.stringify(addons)} + s.slice(13), shortCircuit: true };
  return n(s, c);
}`;
register('data:text/javascript,' + encodeURIComponent(gancio));

const THREE = await import('three');
const { aggiungiMonumenti } = await import(pathToFileURL(path.join(CARTELLA, 'docs', 'monumenti.js')).href);
const dati = JSON.parse(readFileSync(path.join(CARTELLA, 'docs', 'data', 'area.json'), 'utf8'));
const L = dati.lato, MEZZO = L / 2, T = dati.terreno;
let zMin = Infinity;
for (const z of T.z) if (z > -90 && z < zMin) zMin = z;
function quota(x, y) {
  const c = Math.min(T.w - 1.001, Math.max(0, x / T.cella - 0.5)), r = Math.min(T.h - 1.001, Math.max(0, (L - y) / T.cella - 0.5));
  const c0 = Math.floor(c), r0 = Math.floor(r), fc = c - c0, fr = r - r0, v = (a, b) => T.z[a * T.w + b];
  return (v(r0, c0) * (1 - fc) + v(r0, c0 + 1) * fc) * (1 - fr) + (v(r0 + 1, c0) * (1 - fc) + v(r0 + 1, c0 + 1) * fc) * fr - zMin;
}
const scenaX = (x) => x - MEZZO, scenaZ = (y) => MEZZO - y;
const numeri = new Map();
const gruppoDi = (n) => { if (!numeri.has(n)) numeri.set(n, numeri.size + 1); return numeri.get(n); };
const nascosti = new Set();
const avvisi = [];
const warn = console.warn;
console.warn = (...a) => { avvisi.push(a.map(String).join(' ')); };
const m = await aggiungiMonumenti({ THREE, scena: { add() {} }, quota, scenaX, scenaZ, zMin, edifici: dati.edifici, nascosti, conFinestre: (x) => x, gruppoDi });
console.warn = warn;
for (const a of avvisi) console.log('ERRORE NEL MONUMENTO:', a);

const CEL = 0.5, N = Math.round(L / CEL);
const g = new Uint8Array(N * N); // riga 0 = nord, come la griglia del suolo di scripts/strade.py
const celle = new Map();
function segna(k, id) { if (!g[k]) { g[k] = id; celle.set(id, (celle.get(id) || 0) + 1); } }
// triangolo visto dall'alto, in metri della mappa (x verso est, y verso nord)
function triangolo(ax, ay, bx, by, cx, cy, id) {
  const c0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) / CEL)), c1 = Math.min(N - 1, Math.floor(Math.max(ax, bx, cx) / CEL));
  const r0 = Math.max(0, Math.floor((L - Math.max(ay, by, cy)) / CEL)), r1 = Math.min(N - 1, Math.floor((L - Math.min(ay, by, cy)) / CEL));
  const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const px = (c + 0.5) * CEL, py = L - (r + 0.5) * CEL;
    if (Math.abs(den) < 1e-9) { // triangolo di taglio (un muro): si segnano le celle dei vertici
      continue;
    }
    const a = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den, b = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den;
    if (a >= -0.02 && b >= -0.02 && 1 - a - b >= -0.02) segna(r * N + c, id);
  }
  for (const [x, y] of [[ax, ay], [bx, by], [cx, cy]]) { // i vertici sempre (muri verticali)
    const c = Math.floor(x / CEL), r = Math.floor((L - y) / CEL);
    if (c >= 0 && c < N && r >= 0 && r < N) segna(r * N + c, id);
  }
}
const P = m.geometria.attributes.position, G = m.geometria.attributes.gruppo;
let tri = 0;
for (let i = 0; i + 2 < P.count; i += 3) {
  const id = G.getX(i);
  if (!id) continue;
  tri++;
  // scena -> mappa: x = X + MEZZO, y = MEZZO - Z
  triangolo(P.getX(i) + MEZZO, MEZZO - P.getZ(i), P.getX(i + 1) + MEZZO, MEZZO - P.getZ(i + 1), P.getX(i + 2) + MEZZO, MEZZO - P.getZ(i + 2), id);
}
// pezzi della carta nascosti (rifatti a mano) o colorati dal monumento
let pezzi = 0;
dati.edifici.forEach((e, i) => {
  const id = e.gid || (nascosti.has(i) ? 255 : 0);
  if (!id) return;
  pezzi++;
  const a = e.r[0], v = [];
  for (let k = 0; k < a.length; k += 2) v.push(new THREE.Vector2(a[k], a[k + 1]));
  for (const [p, q, s] of THREE.ShapeUtils.triangulateShape(v, [])) triangolo(v[p].x, v[p].y, v[q].x, v[q].y, v[s].x, v[s].y, id);
});
const testa = Buffer.from(`P5\n${N} ${N}\n255\n`, 'ascii');
writeFileSync(path.join(CARTELLA, 'dati', 'mapillary', '_impronta_monumenti.pgm'), Buffer.concat([testa, Buffer.from(g.buffer)]));
const nomi = {};
for (const [n, id] of numeri) nomi[id] = { nome: n, costruito: m.nomi.includes(n), celle: celle.get(id) || 0, m2: Math.round((celle.get(id) || 0) * CEL * CEL) };
nomi[255] = { nome: '(pezzi della carta nascosti da un monumento)', celle: celle.get(255) || 0 };
writeFileSync(path.join(CARTELLA, 'dati', 'mapillary', '_impronta_monumenti.json'),
  JSON.stringify({ creato: new Date().toISOString(), cella_m: CEL, lato_celle: N, triangoli: tri, pezzi_carta: pezzi, errori: avvisi, monumenti: nomi }, null, 1));
console.log('monumenti costruiti:', m.nomi.length, '| triangoli:', tri, '| pezzi della carta:', pezzi, '| errori:', avvisi.length);
for (const id of Object.keys(nomi)) console.log(id, nomi[id].nome, nomi[id].m2 ?? '', 'm2');
