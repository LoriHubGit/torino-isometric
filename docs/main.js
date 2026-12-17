// Mappa di Torino in pixel art: una vera scena 3D (three.js) disegnata a bassa
// risoluzione, con bordi scuri e pochi toni di colore. Seconda prova (06/11/2026):
// dati della carta tecnica del Comune, tetti calcolati, finestre, alberi censiti.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { aggiungiMonumenti } from './monumenti.js';
import { MONUMENTI } from './monumenti-dati.js';
import { sistemaPonte } from './mon-ponte.js';
import { SPILLI } from './spilli-dati.js';
import { QUARTIERI } from './quartieri-dati.js'; // 17/12/2026: nomi dei quartieri
import { abbassaBanchina, abbassaBanchinaRete } from './mon-murazzi.js';
import { SCHEDE } from './schede-dati.js';
import { ORIGINE_MONDO, scartoArea, daMondo, unPuntoDentro } from './mondo.js';
import { aggiungiStrade } from './strade.js';
import { aggiungiSottopassi } from './sottopassi.js'; // 13/12/2026: imbocchi e muri dei sottopassi
import { aggiungiMezzi } from './mezzi.js';
import { aggiungiPiazze } from './piazze.js';
import { creaPortici, PORTICO } from './portici.js';
import { STILI, creaTavolozza, GLSL_PUNTINI, glslFinestre, glslToni, glslFinale, SUOLO_STILE, MURI_STILE, MURI_RICCHI, coloreTettoStile, coloreTettoRicco } from './stili.js';
import { creaNotte, tavolozzaNotte, CIELO_GIORNO, CIELO_NOTTE, CIELO_NOTTE_PAGINA, GLSL_NOTTE_SEGNA, NOTTE_VERTICE_DICHIARA, NOTTE_VERTICE, NOTTE_FRAMMENTO_FINESTRE } from './notte.js';

const stato = document.getElementById('stato');
const contenitore = document.getElementById('mappa') || document.body;
// Telefono o tablet: si usa con le dita e conviene risparmiare memoria.
const TOCCO = matchMedia('(pointer: coarse)').matches;
// Stile di disegno: quello scelto da Lorenzo il 06/11/2026 (stili.js, n. 5). Le altre prove
// restano raggiungibili con ?stile=1, 2, 3, 4; ?stile=0 è la versione di prima, senza stile.
const parametroStile = new URLSearchParams(location.search).get('stile');
const ST0 = parametroStile === '0' ? null : STILI[parametroStile] || STILI[5];
// Prova per Lorenzo (13/11/2026, difetto A6: da vicino la mappa smette di sembrare pixel art). Dal 16/11/2026 la (a)
// era accesa di base; dal 17/11/2026 di nuovo spenta (Lorenzo: «citazione omessa», note di progetto):
// i pixel restano piccoli a ogni zoom. ?vicino=a la riaccende per confronto.
// ?vicino=a: zoomando oltre circa 2,5 i pixel si ingrandiscono (2, 3, 4 pixel veri), invece di mostrare più dettaglio.
// ?vicino=b: i pixel restano piccoli e da vicino si disegna di più: contorni di 2 pixel, grana dell'intonaco,
// giunti e luce sui coppi, ghiaia più visibile (stili.js, vicinoB). Foto a confronto: foto/2026-11-13_difetti/vicino/.
const VICINO = new URLSearchParams(location.search).get('vicino') || '0';
// Prova per Lorenzo (13/11/2026): i muri chiari in ombra diventano grigio-lilla e quelli gialli al sole salmone, perché
// i toni dello stile 5 spingono l'ombra verso il blu e il tono "mezzo" toglie più verde che rosso. Dal 16/11/2026
// "calde" è accesa di base (scelta di Lorenzo, note di progetto); ?ombre=fredde torna a com'era prima.
// ?ombre=calde: ombre meno blu (cambia solo ciò che è in ombra); ?ombre=calde2: anche il tono dei muri al sole.
const OMBRE = { calde: { buio: [0.64, 0.6, 0.66], profondo: [0.54, 0.5, 0.6] },
  calde2: { mezzo: [0.88, 0.86, 0.83], buio: [0.64, 0.6, 0.64], profondo: [0.54, 0.5, 0.58] } }[new URLSearchParams(location.search).get('ombre') || 'calde'];
const ST1 = ST0 && OMBRE ? { ...ST0, toni: { ...ST0.toni, ...OMBRE } } : ST0;
const ST = ST1 && VICINO === 'b' ? { ...ST1, vicinoB: true } : ST1;
// Quanti pixel dello schermo fa un pixel della mappa. Lo stile nuovo ne usa 1 anche sul PC
// (più dettaglio, scelta di Lorenzo); la versione di prima 2.
let pixel = TOCCO || ST ? 1 : 2;
if (/[?&]pixel=[1-4]/.test(location.search)) pixel = Number(location.search.match(/[?&]pixel=([1-4])/)[1]);
// Due lingue (14/12/2026): inglese di partenza, italiano col tasto IT (torino-pixel.html). Dove il testo sta fermo nella pagina si
// scrivono tutte e due e il CSS ne mostra una; dove si riscrive ogni volta si usa tr().
const IN_ITALIANO = () => document.documentElement.lang === 'it';
const tr = (it, en) => (IN_ITALIANO() ? it : en);
const due = (it, en) => `<span data-en>${en}</span><span data-it>${it}</span>`;
document.getElementById('aiuto').innerHTML = TOCCO
  ? due('Un dito: sposta<br>Due dita: zoom e ruota<br>Tocca un monumento: nome · <b>i</b> gialla: scheda',
    'One finger: move<br>Two fingers: zoom and rotate<br>Tap a landmark: name · yellow <b>i</b>: card')
  : due('Trascina: sposta · Rotella: zoom<br>Tasto destro o Q/E: ruota · G: torna dritto<br>T: vista più alta o più bassa · 1–4: grandezza dei pixel · N: notte<br>Clic su un monumento: nome · <b>i</b> gialla: scheda',
    'Drag: move · Wheel: zoom<br>Right-drag or Q/E: rotate · G: straighten<br>T: higher or lower view · 1–4: pixel size · N: night<br>Click a landmark: name · yellow <b>i</b>: card');

// I dati arrivano compressi (gzip): il browser li scompatta da sé. Se il server li ha
// già scompattati, o se il browser è vecchio, si usa la versione normale.
// 07/12/2026: su claude.ai i file .json dei dati sono "pacchi" { gz: gzip in base64 } (scripts/impacchetta.py): apriPacco li
// riapre e dà lo stesso contenuto; un json normale passa com'è.
async function apriPacco(d) {
  if (!d || typeof d.gz !== 'string') return d;
  const s = atob(d.gz), byte = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) byte[i] = s.charCodeAt(i);
  return new Response(new Blob([byte]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}
// (copia GitHub, 13/12/2026) I dati di GTT stanno in file a parte (data/gtt/): fermate_info si riunisce al suo quadrato qui, mentre si carica.
let tabellaGtt = null;
async function leggiGtt() { return (tabellaGtt ||= caricaJsonBase('data/gtt/fermate_info.json').catch(() => ({}))); }
async function caricaJson(percorso) {
  const d = await caricaJsonBase(percorso);
  const m = /(?:^|\/)(area|q_\d+_\d+)\.json$/.exec(percorso);
  if (m && d && d.strade) {
    try { const t = await leggiGtt(); const k = m[1] === 'area' ? 'centro' : m[1]; if (t && t[k]) d.strade.fermate_info = t[k]; } catch (e) { console.warn('GTT: fermate non unite', e && e.message); }
  }
  return d;
}
async function caricaJsonBase(percorso) {
  try {
    if (!('DecompressionStream' in window)) throw new Error('niente DecompressionStream');
    const r = await fetch(percorso + '.gz');
    if (!r.ok) throw new Error('niente .gz');
    const byte = new Uint8Array(await r.arrayBuffer());
    let testo;
    if (byte[0] === 0x1f && byte[1] === 0x8b) {
      const flusso = new Blob([byte]).stream().pipeThrough(new DecompressionStream('gzip'));
      testo = await new Response(flusso).text();
    } else {
      testo = new TextDecoder().decode(byte);
    }
    return JSON.parse(testo);
  } catch {
    return apriPacco(await (await fetch(percorso)).json());
  }
}
const parametri = new URLSearchParams(location.search);
// 12/12/2026 (fluidità): la costruzione di un quadrato ora dura più fotogrammi. Se in quel tempo arriva il terreno di un altro
// quadrato, entrerebbe nel mondo (registra) a metà costruzione e le quote lette dopo non sarebbero più quelle lette prima:
// i terreni che arrivano aspettano la fine della costruzione. ?attesa=0 (o ?fetta=0) li lascia entrare subito, come prima.
const ATTENDI_REGISTRO = parametri.get('fetta') !== '0' && parametri.get('attesa') !== '0';
let costruzioneInCorso = false;
const attesaCostruzione = [];
async function finoAFineCostruzione() { while (ATTENDI_REGISTRO && costruzioneInCorso) await new Promise((r) => attesaCostruzione.push(r)); }
// stessa idea per il caricamento: dopo la lettura di un file (la parte più lunga, che non si può dividere) si cede il passo prima
// di ogni passo successivo. Attivo solo quando la pagina è pronta a disegnare (cedeAttivo, vedi `respiro`).
let cedeAttivo = false;
const cedeCarico = () => (cedeAttivo ? cede() : null);
// Semi stabili (22/11/2026): colori e numeri casuali non devono dipendere dall'ordine degli oggetti nel file né dal
// ritaglio dell'area, se no aggiungere un quadrato cambia i colori del centro. Ogni oggetto ha un seme: "s" per edifici
// e tettoie, il sesto numero degli alberi (a[5]), le liste parallele strade.lampioni_s e strade.semafori_s. I dati nuovi
// (scripts/semi.py) lo portano già scritto, calcolato dall'id della carta o dalla posizione assoluta. I dati del centro
// di prima non ce l'hanno: qui si "congela" il valore che avevano, cioè il vecchio indice, e il centro resta identico.
function congelaSemi(d) {
  d.edifici.forEach((e, i) => { if (e.s === undefined) e.s = i; });
  const n = [0, 0];
  for (const a of d.alberi) { const k = n[a[3]]++; if (a[5] === undefined) a[5] = k; } // indice nella propria lista (latifoglie o conifere)
  const S = d.strade;
  if (S.lampioni_s === undefined) S.lampioni_s = Array.from({ length: Math.floor(S.lampioni.length / 2) }, (_, k) => k * 2);
  if (S.semafori_s === undefined) S.semafori_s = Array.from({ length: Math.floor(S.semafori.length / 3) }, (_, k) => k * 3);
}

// ------------------------------------------------------------ il mondo a quadrati (23/11/2026)
// La mappa è fatta di quadrati: il centro di prima (data/area.json, 2 km) più quelli dell'elenco (data/quadrati/elenco.json,
// ogni voce: file, origine UTM [E, N], lato). Tutti hanno lo stesso formato; ognuno ha le coordinate in metri dal PROPRIO
// angolo sud-ovest. Il "mondo" è in metri dall'angolo sud-ovest del centro (web/mondo.js, ORIGINE_MONDO); la scena resta
// centrata sul centro di prima: X = est - 1000, Z = 1000 - nord. Ogni quadrato si costruisce con le sue coordinate
// già portate nella scena (scenaX/scenaZ del quadrato), senza spostare niente dopo: così i numeri sono quelli che
// avrebbe una pagina sola. Parametri dell'indirizzo, per le prove: ?elenco=no (solo il centro), ?elenco=percorso/elenco.json,
// ?mon=0 (niente monumenti, Murazzi e ponte a mano), ?reticolo=5 (il centro con la griglia del terreno da 5 m dei
// quadrati nuovi), ?tutti=1 (tutti i quadrati dell'elenco costruiti subito).
const MEZZO_MONDO = 1000;
const SENZA_A_MANO = parametri.get('mon') === '0';
const RETICOLO_5 = parametri.get('reticolo') === '5';
const quadrati = [];
{
  let elenco = null, base = 'data/quadrati/';
  const dove = parametri.get('elenco');
  if (dove !== 'no') {
    const url = dove || 'data/quadrati/elenco.json';
    try {
      const r = await fetch(url);
      if (r.ok) { elenco = await r.json(); base = url.slice(0, url.lastIndexOf('/') + 1); }
    } catch { /* niente elenco: solo il centro */ }
  }
  if (!elenco || elenco.centro !== false) {
    quadrati.push({ id: 'centro', centro: true, file: 'data/area.json', sx: 0, sy: 0, L: 2000, iniziale: true });
  }
  for (const e of (elenco && elenco.quadrati) || []) {
    const o = e.origine || e.file.match(/q_(\d+)_(\d+)/).slice(1).map(Number);
    quadrati.push({ id: `q_${o[0]}_${o[1]}`, centro: false, file: base + e.file, sx: o[0] - ORIGINE_MONDO[0], sy: o[1] - ORIGINE_MONDO[1],
      L: e.lato, iniziale: !!e.iniziale || parametri.get('tutti') === '1' });
  }
}
// estensione del mondo dichiarata (nota subito, senza scaricare nulla) e griglia delle celle del terreno
const XMIN = Math.min(...quadrati.map((q) => q.sx)), XMAX = Math.max(...quadrati.map((q) => q.sx + q.L));
const YMIN = Math.min(...quadrati.map((q) => q.sy)), YMAX = Math.max(...quadrati.map((q) => q.sy + q.L));
const CELLA = 5; // m: tutti i terreni sono a celle da 5 m (controllato quando si scarica un quadrato)
const WC = Math.round((XMAX - XMIN) / CELLA), HC = Math.round((YMAX - YMIN) / CELLA);
let seams = [], seamsDaFare = true; // raccordo alle giunture (vedi più sotto, quotaMondo): dichiarate qui perché scarica() le usa già al primo caricamento
const proprietari = new Array(WC * HC); // cella del mondo -> quadrato scaricato che la possiede
for (const q of quadrati) {
  q.c0 = Math.round((q.sx - XMIN) / CELLA);
  q.r0 = Math.round((YMAX - (q.sy + q.L)) / CELLA);
}
const vicinoDi = (a, b, m = 1) => a !== b && a.sx - m <= b.sx + b.L && b.sx - m <= a.sx + a.L && a.sy - m <= b.sy + b.L && b.sy - m <= a.sy + a.L;
quadrati.forEach((q) => { q.vicini = quadrati.filter((b) => vicinoDi(q, b)); });
// c'è un quadrato dichiarato che tocca il lato (dx = -1 ovest, 1 est; dy = -1 sud, 1 nord) di questo?
function haLato(q, dx, dy) {
  return q.vicini.some((b) => (dx
    ? (dx < 0 ? b.sx + b.L === q.sx : b.sx === q.sx + q.L) && b.sy < q.sy + q.L && b.sy + b.L > q.sy
    : (dy < 0 ? b.sy + b.L === q.sy : b.sy === q.sy + q.L) && b.sx < q.sx + q.L && b.sx + b.L > q.sx));
}
// 05/12/2026: un quadrato "alleggerito" (vedi alleggerisci, più sotto) tiene in memoria solo il terreno (q.dati = { terreno }),
// che serve a quotaMondo/cellaZ e alle giunture dei vicini. Se serve intero (per costruirlo di nuovo) lo si rilegge dal file,
// così viene identico alla prima volta; se serve solo il suo terreno (è vicino di un quadrato da costruire) non si scarica
// niente (serveTutto = false).
// 05/12/2026 (apertura leggera): un quadrato mai scaricato che serve solo per il terreno (vicino) si legge da
// data/terreni/<stesso nome> (scripts/terreni.py: nome, origine, lato, terreno, circa un decimo del file intero) e nasce già
// "leggero". Se quel file non c'è (cartelle vecchie, Kaggle) si ripiega sul file intero, come prima.
const fileTerreno = (q) => (!q.centro && q.file.includes('/quadrati/') ? q.file.replace('/quadrati/', '/terreni/') : null);
// 05/12/2026: un monumento può "spianare" il terreno sotto di sé (campo `spiana`: [{ poligono: [[x, y]...] in metri dall'angolo
// sud-ovest del suo quadrato, quota: m s.l.m. come d.terreno.z }]), dove il rilievo è sbagliato (Allianz Stadium). Le celle da 5 m col
// centro dentro il poligono prendono la quota; le celle senza dato (-99) restano. Si applica ai dati appena letti (file intero e file
// piccolo dei terreni), prima di ogni altro uso, così tutti vedono lo stesso terreno. Il centro non ha campo `quadrato`: niente.
function spianaTerreno(q, d) {
  if (q.centro || SENZA_A_MANO) return;
  const T = d.terreno;
  for (const m of MONUMENTI) {
    if (m.quadrato !== q.id || !m.spiana) continue;
    for (const { poligono: P, quota } of m.spiana) {
      for (let r = 0; r < T.h; r++) {
        const y = q.L - (r + 0.5) * T.cella;
        for (let c = 0; c < T.w; c++) {
          const x = (c + 0.5) * T.cella, i = r * T.w + c;
          if (T.z[i] <= -90) continue;
          let dentro = false;
          for (let a = 0, b = P.length - 1; a < P.length; b = a++) {
            if ((P[a][1] > y) !== (P[b][1] > y) && x < ((P[b][0] - P[a][0]) * (y - P[a][1])) / (P[b][1] - P[a][1]) + P[a][0]) dentro = !dentro;
          }
          if (dentro) T.z[i] = quota;
        }
      }
    }
  }
}
function registra(q, d) { // il terreno entra nel mondo (proprietari delle celle)
  spianaTerreno(q, d);
  q.dati = d;
  for (let r = 0; r < d.terreno.h; r++) for (let c = 0; c < d.terreno.w; c++) proprietari[(q.r0 + r) * WC + q.c0 + c] = q;
  q.scaricato = true;
  seamsDaFare = true;
}
async function leggiIntero(q) {
  const d = await caricaJson(q.file);
  await cedeCarico();
  if (d.terreno.cella !== CELLA) throw new Error('terreno non a celle da 5 m: ' + q.file);
  congelaSemi(d);
  await cedeCarico();
  spianaTerreno(q, d);
  await finoAFineCostruzione(); // niente cambia nel mondo a metà di una costruzione
  if (q.leggero) { // riletto: il terreno e i proprietari delle celle ci sono già, non cambia niente per i vicini
    if (q.centro && CENTRO_A_MANO) abbassaBanchina(d, zMin); // come all'avvio: il terreno del centro con la banchina dei Murazzi
    q.dati = d;
    q.leggero = false;
    return;
  }
  registra(q, d);
}
function scarica(q, serveTutto = true) {
  if (q.leggero && !serveTutto) return Promise.resolve();
  if (!serveTutto && !q.promessa && !q.scaricato && fileTerreno(q)) {
    q.promessaLeggera ||= (async () => {
      let d = null;
      try { d = await caricaJson(fileTerreno(q)); } catch { d = null; }
      if (!d || !d.terreno || d.terreno.cella !== CELLA) { // file piccolo assente o strano: file intero
        if (q.promessa) return leggiIntero(q); // nel frattempo qualcuno aspetta l'intero: lo si legge qui
        q.promessa = leggiIntero(q);
        return q.promessa;
      }
      await finoAFineCostruzione();
      q.leggero = true; // se nel frattempo serve intero, scarica() lo rilegge subito dopo
      registra(q, d);
    })();
    return q.promessaLeggera;
  }
  if (!q.promessa) {
    q.promessa = (async () => {
      if (q.promessaLeggera) await q.promessaLeggera;
      if (q.scaricato && !q.leggero) return; // già letto intero (ripiego del file piccolo)
      return leggiIntero(q);
    })();
  }
  return q.promessa;
}
// 05/12/2026: all'apertura i quadrati iniziali e i loro vicini si scaricano tutti insieme (prima uno alla volta, ognuno aspettava
// il precedente). Gli errori sono trattati come prima: un iniziale che non arriva ferma la pagina, un vicino che non arriva
// viene segnato con `errore`. Cosa si costruisce e in che ordine non cambia: la costruzione parte solo dopo che sono arrivati tutti.
// 24/11/2026: i vicini dichiarati dei quadrati iniziali si scaricano (non si costruiscono) subito, per raccordare il terreno alle giunture
{
  const iniziali = quadrati.filter((q) => q.iniziale).map((q) => scarica(q));
  const vicini = [...new Set(quadrati.filter((q) => q.iniziale).flatMap((q) => q.vicini))]
    .map((v) => scarica(v, false).catch((e) => { v.errore = true; console.error('quadrato', v.id, e); })); // dei vicini serve il terreno
  await Promise.all(iniziali);
  await Promise.all(vicini);
}
if (!quadrati.some((q) => q.iniziale)) throw new Error('nessun quadrato iniziale');
const primo = quadrati.find((q) => q.iniziale);
// Fonti (13/11/2026): chiuse anche sul PC, perché aperte coprivano metà mappa. Resta sempre visibile una riga corta
// con i nomi delle fonti (OpenStreetMap chiede di essere citato dove si vede la mappa); un clic apre l'elenco intero.
document.getElementById('crediti').innerHTML =
  `<details><summary>${due('Dati', 'Data')} © OpenStreetMap contributors, Comune di Torino, Regione Piemonte, GTT · <u>${due('fonti', 'sources')}</u></summary><div><span data-en>The sources in English are under Info. Detailed notes, in Italian:<br></span>${primo.dati.crediti.join('<br>')}</div></details>`;

// ------------------------------------------------------------ coordinate
// Nei dati: x verso est, y verso nord, in metri, dall'angolo sud-ovest; quote vere (m s.l.m.).
// Nella scena: X = est, Y = su (0 = punto più basso del terreno), Z = sud.
// Mondo = metri dall'angolo sud-ovest del centro. Quota più bassa del terreno dei quadrati iniziali (non cambia più).
let zMin = Infinity, zMaxT = -Infinity;
for (const q of quadrati) if (q.iniziale) for (const z of q.dati.terreno.z) if (z > -90 && z < zMin) zMin = z;
// Murazzi (13/11/2026): il DTM fa un pendio dove c'è la banchina bassa lungo il Po; le sue celle scendono alla quota della
// banchina (web/mon-murazzi.js), così quota() è giusta per tutto quello che ci sta sopra. Solo il centro, e solo con i monumenti.
const centroQ = quadrati.find((q) => q.centro);
const CENTRO_A_MANO = !!centroQ && !SENZA_A_MANO;
if (CENTRO_A_MANO) abbassaBanchina(centroQ.dati, zMin);
// quota più alta e più bassa del suolo iniziale, DOPO lo scalino dei Murazzi (come faceva creaNotte): il foglio delle luci
// di notte la scrive a 8 bit, quindi vale uguale per tutti i quadrati
let zMinNotte = Infinity;
for (const q of quadrati) if (q.iniziale) for (const z of q.dati.terreno.z) if (z > -90) { if (z < zMinNotte) zMinNotte = z; if (z > zMaxT) zMaxT = z; }
const QMAX_MONDO = zMaxT - zMinNotte + 1;

// cella (colonna da ovest, riga da nord) del mondo; se il suo quadrato non è ancora scaricato, la più vicina che c'è
function cellaZ(cc, rr) {
  let q = proprietari[rr * WC + cc];
  if (!q) {
    for (let k = 1; k < 400 && !q; k++) {
      for (let a = -k; a <= k && !q; a++) {
        for (const [i, j] of [[cc + a, rr - k], [cc + a, rr + k], [cc - k, rr + a], [cc + k, rr + a]]) {
          if (i >= 0 && j >= 0 && i < WC && j < HC && proprietari[j * WC + i]) { cc = i; rr = j; q = proprietari[j * WC + i]; break; }
        }
      }
    }
    if (!q) return zMin;
  }
  const T = q.dati.terreno;
  return T.z[(rr - q.r0) * T.w + (cc - q.c0)];
}
// Raccordo del terreno alle giunture (24/11/2026). Due quadrati hanno modelli del terreno campionati ognuno per conto suo: tra
// l'ultima colonna di celle di uno e la prima dell'altro c'è un salto (fino a 1,9 m, in media 0,18 m) oltre la pendenza vera.
// Per ogni giuntura, riga per riga, il salto è: differenza tra le due celle a contatto, meno la pendenza che ci si aspetta
// (media delle due pendenze subito prima e subito dopo). Si toglie metà salto per parte, a zero sulla giuntura e a pieno
// sulle due celle a contatto, e poi si spegne piano su una fascia di SEAM_W metri per lato: niente scalino, nessuna crepa.
// Scatta solo tra due quadrati scaricati: il centro da solo (?elenco=no, o senza vicini nell'elenco) non cambia di un bit.
// I vicini dichiarati si scaricano PRIMA di costruire un quadrato iniziale, così ogni quadrato vede la stessa correzione.
const SEAM_W = 20;
const cellaDi = (wx, wy) => cellaZ(Math.floor((wx - XMIN) / CELLA), Math.floor((YMAX - wy) / CELLA));
function creaSeam(ax, pos, t0, t1) {
  const j = [];
  for (let t = t0 + CELLA / 2; t < t1; t += CELLA) {
    const z = (n) => (ax === 0 ? cellaDi(pos + n, t) : cellaDi(t, pos + n));
    const zO0 = z(-2.5), zO1 = z(-7.5), zE0 = z(2.5), zE1 = z(7.5);
    const salto = (zE0 - zO0) - ((zO0 - zO1) + (zE1 - zE0)) / 2;
    j.push(Math.max(-3, Math.min(3, salto)));
  }
  return { ax, pos, t0, t1, j };
}
function ricalcolaSeams() {
  seams = [];
  for (const a of quadrati) {
    if (!a.scaricato) continue;
    for (const b of a.vicini) {
      if (!b.scaricato) continue;
      const ox = Math.max(a.sx, b.sx), ox1 = Math.min(a.sx + a.L, b.sx + b.L), oy = Math.max(a.sy, b.sy), oy1 = Math.min(a.sy + a.L, b.sy + b.L);
      if (a.sx + a.L === b.sx && oy1 > oy) seams.push(creaSeam(0, b.sx, oy, oy1)); // a è a ovest di b
      if (a.sy + a.L === b.sy && ox1 > ox) seams.push(creaSeam(1, b.sy, ox, ox1)); // a è a sud di b
    }
  }
  seamsDaFare = false;
}
function correzioneGiunture(x, y) {
  if (seamsDaFare) ricalcolaSeams();
  let s = 0;
  for (const g of seams) {
    const d = (g.ax === 0 ? x : y) - g.pos, t = g.ax === 0 ? y : x, ad = Math.abs(d);
    if (ad > SEAM_W + 2.5 || t < g.t0 || t > g.t1) continue;
    const u = Math.min(g.j.length - 1, Math.max(0, (t - g.t0 - CELLA / 2) / CELLA)), i0 = Math.floor(u), i1 = Math.min(g.j.length - 1, i0 + 1);
    const salto = g.j[i0] * (1 - (u - i0)) + g.j[i1] * (u - i0);
    const k = ad > 2.5 ? 1 - (ad - 2.5) / SEAM_W : 1;
    s -= (salto / 2) * Math.max(-1, Math.min(1, d / 2.5)) * (k * k * (3 - 2 * k));
  }
  return s;
}
// quota (m sopra il punto più basso) in metri del mondo: come la vecchia quota(), con la griglia di tutti i quadrati
function quotaMondo(x, y) {
  const c = Math.min(WC - 1.001, Math.max(0, (x - XMIN) / CELLA - 0.5));
  const r = Math.min(HC - 1.001, Math.max(0, (YMAX - y) / CELLA - 0.5));
  const c0 = Math.floor(c), r0 = Math.floor(r), fc = c - c0, fr = r - r0;
  const v = (rr, cc) => cellaZ(cc, rr);
  const a = v(r0, c0) * (1 - fc) + v(r0, c0 + 1) * fc;
  const b = v(r0 + 1, c0) * (1 - fc) + v(r0 + 1, c0 + 1) * fc;
  const zz = a * (1 - fr) + b * fr - zMin;
  return seams.length || seamsDaFare ? zz + correzioneGiunture(x, y) : zz;
}
const quota = quotaMondo;
const scenaX = (x) => x - MEZZO_MONDO, scenaZ = (y) => MEZZO_MONDO - y; // metri del mondo -> scena

// ------------------------------------------------------------ luoghi da evidenziare
// Monumenti che si accendono sotto il puntatore. Ognuno ha un numero, il "gruppo" (da 1 in su;
// 0 = niente), che portano tutti i suoi triangoli. Le schede vengono da ricerca/schede.json
// (scripts/schede.py le copia in schede-dati.js).
// Regola di Lorenzo (07/11/2026): si accendono solo i monumenti e i posti costruiti a mano.
// Le schede degli altri restano nel file e tornano utili appena quel posto viene costruito.
const luoghi = [null];
const perMonumento = new Map(), perNomeCarta = new Map();
for (const s of SCHEDE) {
  if (!s.monumento) continue;
  const k = luoghi.push(s) - 1;
  if (s.monumento) perMonumento.set(s.monumento, k);
  for (const n of s.nomi_carta_tecnica || []) perNomeCarta.set(n, k);
}
// gli edifici della carta tecnica si collegano per nome (il nome scritto dal Comune)
const collegaNomi = (d) => { for (const e of d.edifici) if (e.n && perNomeCarta.has(e.n)) e.gid = perNomeCarta.get(e.n); };
// un monumento senza scheda riceve comunque un numero, con il suo nome
function gruppoDi(nomeMonumento) {
  if (!perMonumento.has(nomeMonumento)) {
    perMonumento.set(nomeMonumento, luoghi.push({ nome: nomeMonumento, tipo: 'monumento', scheda: false }) - 1);
  }
  return perMonumento.get(nomeMonumento);
}

// numero pseudo-casuale ripetibile da un intero
const caso = (i) => (((i * 2654435761) >>> 0) % 10000) / 10000;

// ------------------------------------------------------------ scena
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1); // la tela si misura in pixel veri dello schermo: vedi ridimensiona()
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = ST ? THREE.BasicShadowMap : THREE.PCFShadowMap; // ombre nette o sfumate
contenitore.appendChild(renderer.domElement);

const scena = new THREE.Scene();
scena.background = new THREE.Color('#a9c7d8');

scena.add(new THREE.HemisphereLight('#dfe9ff', '#8a7d62', 1.35));
const sole = new THREE.DirectionalLight('#fff1d6', 2.7);
sole.position.set(-620, 520, 430); // sole più basso: ombre più lunghe, si leggono meglio i volumi
// Stili nuovi: sole da ovest-nordovest, alto 50°. Così i muri a sinistra sono al sole, quelli
// a destra in ombra, e le ombre cadono verso chi guarda: si vedono invece di nascondersi.
if (ST) sole.position.set(-506, 696, -292);
sole.castShadow = true;
sole.shadow.mapSize.setScalar(TOCCO ? 2048 : 4096);
const LATO_OMBRE = ST ? 1450 : 1150; // gli angoli del quadrato di 2 km stanno a 1414 m dal centro
Object.assign(sole.shadow.camera, { left: -LATO_OMBRE, right: LATO_OMBRE, top: LATO_OMBRE, bottom: -LATO_OMBRE, near: 10, far: 3000 });
sole.shadow.bias = -0.0004;
sole.shadow.normalBias = 0.5;
scena.add(sole);

// Stili nuovi: ogni materiale mette la sua superficie in uno dei 3 toni (stili.js).
// scartoPixel: di quanti pixel si è spostata la vista, per tenere i puntini attaccati alla città.
const scartoPixel = { value: new THREE.Vector2() };
const metriPerPixelU = { value: 1 }; // quanti metri vale un pixel della mappa adesso
// Notte (21/11/2026, web/notte.js): si accende con il tasto nella pagina, con il tasto N o con ?notte=1 nell'indirizzo.
// Qui nascono solo i suoi numeri, tutti a zero di giorno; il foglio delle luci e la tavolozza della notte si fanno la
// prima volta che la si accende (impostaNotte, in fondo).
// Uniform comuni a tutti i quadrati: giorno/notte, prova, tavolozza. Ogni quadrato ha poi il suo foglio delle luci (creaNotte).
const NOTTE_COMUNE = { notte: { value: 0 }, notteProva: { value: 0 }, tTavolozzaNotte: { value: null } };
let notteCorrente = null; // la notte del quadrato che si sta costruendo (la usa stilizza)
// vero se il punto (x, y) sta dentro l'anello piatto [x0, y0, x1, y1, ...]
function dentroAnello(a, x, y) {
  let dentro = false;
  for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) {
    const xi = a[i], yi = a[i + 1], xj = a[j], yj = a[j + 1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}
function stilizza(materiale, opzioni = {}) {
  if (!ST) return materiale;
  const nt = notteCorrente; // foglio delle luci del quadrato a cui appartiene questo materiale
  const prima = materiale.onBeforeCompile;
  // foglie e puntini del suolo stanno in celle ferme nel mondo (stili.js, casoMondo): serve la posizione in metri.
  // Dal 21/11/2026 serve a tutti i materiali: di notte ogni pixel legge il foglio delle luci nel suo punto della città.
  const mondo = true;
  materiale.onBeforeCompile = (sh, r) => {
    prima.call(materiale, sh, r);
    sh.uniforms.scartoPixel = scartoPixel;
    sh.uniforms.metriPerPixel = metriPerPixelU;
    Object.assign(sh.uniforms, nt.uniformi);
    if (mondo) {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vMondoP;')
        .replace('#include <project_vertex>', `vec4 mondoPunti = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            mondoPunti = instanceMatrix * mondoPunti;
          #endif
          vMondoP = (modelMatrix * mondoPunti).xyz;
          #include <project_vertex>`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMondoP;');
    }
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_PUNTINI)
      .replace('#include <opaque_fragment>', glslToni(ST, opzioni) + '\n#include <opaque_fragment>' + GLSL_NOTTE_SEGNA)
      // suolo: si legge un livello più fine della texture, se no la vista di sbieco lo impasta
      .replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -1.0 )'));
  };
  // three.js riusa i programmi che sembrano uguali: questa chiave li tiene separati
  materiale.customProgramCacheKey = () => 'stile' + JSON.stringify(opzioni) + (prima === THREE.Material.prototype.onBeforeCompile ? '' : 'f');
  return materiale;
}

// ------------------------------------------------------------ un quadrato (23/11/2026)
// Tutto quello che nasce dai dati di UN quadrato: suolo, terreno, edifici, ponti, alberi, piazze, strade, luci della notte.
// Dentro, x e y sono i metri del quadrato (dall'angolo sud-ovest) come nei dati; scenaX/scenaZ/quota portano nella scena e
// nel mondo. Torna le cose che servono al resto della pagina. Più quadrati si costruiscono uno alla volta (`pausa`).
// 12/12/2026 (fluidità): la costruzione di un quadrato è divisa in fette. `cede()` ferma la costruzione fino al prossimo
// fotogramma se dall'ultima pausa sono passati più di FETTA_MS: così il disegno e il mouse non restano bloccati per
// centinaia di millisecondi. Non cambia niente di quello che si costruisce (stesso ordine, stessi numeri). ?fetta=0 le toglie.
let ultimaCessione = 0;
const FETTA_MS = isFinite(parseFloat(parametri.get('fetta'))) ? parseFloat(parametri.get('fetta')) : 8;
// 14/12/2026: la fetta si adatta a quanto dura un fotogramma (da FETTA_MS a 250 ms). Con 8 ms fissi, dove il disegno è lento
// (telefoni, scheda video debole) si lavorava 8 ms per ogni fotogramma lungo e il quadrato compariva con molto ritardo.
// Così la costruzione non prende mai più tempo del disegno, ma nemmeno resta ferma. ?fetta=N la tiene fissa.
let fettaOra = FETTA_MS;
const FETTA_FISSA = parametri.has('fetta');
const pausa = async () => {
  const t0 = performance.now();
  await respiro();
  ultimaCessione = performance.now();
  if (!FETTA_FISSA) fettaOra = Math.min(250, Math.max(FETTA_MS, ultimaCessione - t0));
};
const cede = () => (FETTA_MS > 0 && performance.now() - ultimaCessione > fettaOra ? pausa() : null);
let coloriPalazzi = null; // coloreMuro e coloreTetto, presi dal primo quadrato costruito (05/12/2026, vista da lontano)
async function costruisciQuadrato(q) {
const dati = q.dati, L = dati.lato, MEZZO = L / 2, T = dati.terreno;
const SCARTO = scartoArea(dati); // scarto di questo quadrato dall'origine del mondo (per le liste a mano in metri del mondo)
const quota = (x, y) => quotaMondo(x + q.sx, y + q.sy);
const dxq = q.sx - MEZZO_MONDO;
const scenaX = (x) => x + dxq, scenaZ = (y) => MEZZO_MONDO - (y + q.sy);
const DXq = scenaX(0), DZq = -scenaZ(0); // x + DXq, y + DZq = coordinate della forma nella scena (come il vecchio "- MEZZO")
const gruppoScena = new THREE.Group();
const scena = gruppoScena; // dentro la funzione `scena` è il gruppo di questo quadrato
// griglia del terreno disegnato: il centro tiene la sua di sempre (PlaneGeometry(L, L, w-1, h-1): vertici ogni 5,0125 m);
// i quadrati nuovi hanno i vertici ogni 5 m esatti, così le giunture cadono su una linea di vertici
const LEGACY = q.centro && !RETICOLO_5;
const ret = { nx: LEGACY ? T.w - 1 : Math.round(L / T.cella), ny: LEGACY ? T.h - 1 : Math.round(L / T.cella) };
const vic = { O: haLato(q, -1, 0), E: haLato(q, 1, 0), S: haLato(q, 0, -1), N: haLato(q, 0, 1) };
const haVicini = vic.O || vic.E || vic.S || vic.N;
// notte: foglio delle luci di questo quadrato, con un margine di 15,625 m (16 punti) se ha vicini; quota in 8 bit uguale ovunque
const notte = ST ? creaNotte({ dati, quota, L, TOCCO, dentroAnello, mpp: metriPerPixelU, scenaX, scenaZ, origine: [MEZZO_MONDO - q.sx, MEZZO_MONDO - q.sy],
  qmax: QMAX_MONDO, margine: haVicini ? 15.625 : 0, condivisi: NOTTE_COMUNE }) : null;
notteCorrente = notte;
ultimaCessione = performance.now();
await cede();
// ------------------------------------------------------------ suolo (texture disegnata)
const K0 = (TOCCO ? 2048 : 4096) / 2000; // punti della texture per metro: uguali in ogni quadrato
const S = Math.round(K0 * L), K = S / L; // pixel della texture per metro
const tela = document.createElement('canvas');
tela.width = tela.height = S;
const g = tela.getContext('2d');

// base: lastricato in città, verde dove sale la collina
// 12/12/2026: il disegno della tela NON si divide in fette (con una pausa in mezzo i bordi dei poligoni uscivano diversi di un pixel
// su alcuni quadrati: provato su Kaggle, ricerca/velocita_12-12.md). Per renderlo veloce lo stesso, il colore di ogni cella
// (sempre lo stesso calcolo) si fa una volta sola per ogni valore di `t`.
const cBaseA = new THREE.Color('#bdb4a2'), cBaseB = new THREE.Color('#86a85c'), cBaseT = new THREE.Color(), coloriBase = new Map();
for (let r = 0; r < T.h; r++) {
  for (let c = 0; c < T.w; c++) {
    const z = T.z[r * T.w + c];
    const t = Math.min(1, Math.max(0, (z - 246) / 8));
    let stile = coloriBase.get(t);
    if (stile === undefined) { stile = '#' + cBaseT.copy(cBaseA).lerp(cBaseB, t).getHexString(); coloriBase.set(t, stile); }
    g.fillStyle = stile;
    g.fillRect(c * T.cella * K, r * T.cella * K, T.cella * K + 1, T.cella * K + 1);
  }
}

const px = (x) => x * K, py = (y) => (L - y) * K;
function tracciaAnelli(anelli, t = g) {
  t.beginPath();
  for (const a of anelli) {
    for (let i = 0; i < a.length; i += 2) {
      if (i === 0) t.moveTo(px(a[i]), py(a[i + 1])); else t.lineTo(px(a[i]), py(a[i + 1]));
    }
    t.closePath();
  }
}
// ordine di disegno: dal basso (prati) all'alto (acqua e muri)
const SUOLO = [
  ['prato', '#8db65f'], ['bosco', '#4e8a3a'], ['orto', '#9a9b55'],
  ['giardino', '#7fae58'], ['giardino_alberato', '#6fa04e'],
  // argini (14/11/2026): scarpata d'erba rada e cespugli, nella foto aerea grigio-oliva e in parte in ombra; prima verdi come un giardino
  ['argine', '#6e7748'], ['giochi', '#cdb47e'],
  ['cortile', '#b3a58f'], ['campo', '#5fa857'], ['campo_terra', '#b0603f'], ['parcheggio', '#7b797c'],
  ['strada', '#6d6c70'], ['strada_pietra', '#6d6c70'], ['incrocio', '#6d6c70'], ['incrocio_pietra', '#6d6c70'],
  ['piazza', '#b5a88f'], ['pedonale', '#d2c4a5'],
  ['marciapiede', '#c7bead'], ['marciapiede_pietra', '#c7bead'], ['marciapiede_raso', '#c7bead'], ['scivolo', '#c7bead'], ['salvagente', '#c7bead'],
  ['spartitraffico', '#a29f93'], ['aiuola', '#a29f93'], ['sentiero', '#cdb98f'],
  ['gradinata', '#bfb39b'], ['ciclabile', '#b8735a'], ['tram', '#55514d'], ['tram_terra', '#7d7263'], ['ferrovia', '#6b625a'],
  ['spiaggia', '#d8c99b'], ['acqua', '#4d8fc2'], ['muro', '#8c8478'],
];
const perTipo = {};
for (const a of dati.suolo) (perTipo[a.t] ||= []).push(a.r);
// Serve un caso "vero": con caso() i punti finirebbero tutti su una stessa diagonale.
const sparso = (n) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
// Stili nuovi: asfalto e pietra non sono un colore piatto ma una piccola piastrella ripetuta,
// con puntini chiari e scuri. [colore, quanti, larghezza e altezza in pixel della texture]
function piastrella(base, puntini, lato = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = lato;
  const t = c.getContext('2d');
  t.fillStyle = base;
  t.fillRect(0, 0, lato, lato);
  let k = lato * 7;
  for (const [colore, quanti, w, h] of puntini) {
    t.fillStyle = colore;
    for (let y = 0; y < lato; y += h) for (let x = 0; x < lato; x += w) if (sparso(k++) < quanti) t.fillRect(x, y, w, h);
  }
  return g.createPattern(c, 'repeat');
}
const PROVA_FESSURE = new URLSearchParams(location.search).get('prova') === 'fessure';
const RIEMPIMENTI = ST ? (() => {
  const asfalto = piastrella(SUOLO_STILE.strada, [['#6c6d79', 0.09, 1, 1], ['#51525d', 0.09, 1, 1]]);
  const pietra = piastrella(SUOLO_STILE.strada_pietra, [['#9b9589', 0.2, 2, 1], ['#77716b', 0.2, 2, 1]]);
  return {
    strada: asfalto, incrocio: asfalto, strada_pietra: pietra, incrocio_pietra: pietra,
    parcheggio: piastrella(SUOLO_STILE.parcheggio, [['#7c7d85', 0.08, 1, 1], ['#62636b', 0.08, 1, 1]]),
    marciapiede: piastrella(SUOLO_STILE.marciapiede, [['#aba8a2', 0.1, 1, 1], ['#8f8c86', 0.1, 1, 1]]),
    marciapiede_pietra: piastrella(SUOLO_STILE.marciapiede_pietra, [['#c6c0b3', 0.09, 2, 1], ['#b0aa9d', 0.09, 2, 1]]),
    // argini (14/11/2026): macchie scure di cespugli e puntini d'erba secca, come nella foto aerea di marzo
    argine: piastrella(SUOLO_STILE.argine, [['#565e3a', 0.22, 2, 2], ['#8b8d64', 0.1, 1, 1]]),
    // piazze e zone pedonali: qui un colore pieno, uguale al pavimento che web/piazze.js disegna sopra il
    // terreno; così, dove il pavimento lascia una fessura, non si vede una scheggia di un altro colore
    // ?prova=fessure (13/11/2026): il terreno sotto le piazze diventa azzurro, così ogni fessura del pavimento si vede
    piazza: PROVA_FESSURE ? '#00e5ff' : '#a0a4ab', pedonale: PROVA_FESSURE ? '#00e5ff' : '#a0a4ab',
  };
})() : {};
for (const [tipo, colore] of SUOLO) {
  g.fillStyle = ST ? RIEMPIMENTI[tipo] || SUOLO_STILE[tipo] : colore;
  for (const r of perTipo[tipo] || []) { tracciaAnelli(r); g.fill('evenodd'); }
}
// Stili nuovi: piccole onde sull'acqua, trattini chiari sparsi a caso (sempre gli stessi)
// Si disegnano su un foglio a parte e poi si tiene solo ciò che cade sull'acqua: ritagliare
// ogni trattino con il contorno del fiume blocca il browser per minuti.
if (ST && perTipo.acqua) {
  const foglio = document.createElement('canvas');
  foglio.width = foglio.height = S;
  const f = foglio.getContext('2d');
  f.fillStyle = '#6faed4';
  // Onde ferme nel mondo (non nel quadrato): le 13000 di prima stanno nei 2 km del centro (in metri del mondo); fuori dal
  // centro, celle da 50 m con 8 onde ciascuna (stessa densità), a numeri presi dalla posizione della cella.
  const dentroOnde = (xm, ym) => xm >= -10 && xm <= L + 10 && ym >= -10 && ym <= L + 10; // metri del quadrato, con il margine
  for (let i = 0; i < 13000; i++) {
    const xm = sparso(i * 3 + 1) * 2000 - q.sx, ym = sparso(i * 3 + 2) * 2000 - q.sy;
    if (!dentroOnde(xm, ym)) continue;
    f.fillRect(px(xm), py(ym), (2 + 5 * sparso(i * 3 + 3)) * K, 0.7 * K);
  }
  if (!q.centro) {
    for (let cx = Math.floor((q.sx - 10) / 50); cx <= Math.floor((q.sx + L + 10) / 50); cx++) {
      for (let cy = Math.floor((q.sy - 10) / 50); cy <= Math.floor((q.sy + L + 10) / 50); cy++) {
        if (cx >= 0 && cx < 40 && cy >= 0 && cy < 40) continue; // il centro ha le sue
        const h = (cx * 7919 + cy * 104729 + 500000) * 13;
        for (let k = 0; k < 8; k++) {
          const xm = (cx + sparso(h + k * 3 + 1)) * 50 - q.sx, ym = (cy + sparso(h + k * 3 + 2)) * 50 - q.sy;
          if (dentroOnde(xm, ym)) f.fillRect(px(xm), py(ym), (2 + 5 * sparso(h + k * 3 + 3)) * K, 0.7 * K);
        }
      }
    }
  }
  f.globalCompositeOperation = 'destination-in';
  f.beginPath();
  for (const r of perTipo.acqua) for (const a of r) {
    for (let i = 0; i < a.length; i += 2) {
      if (i === 0) f.moveTo(px(a[i]), py(a[i + 1])); else f.lineTo(px(a[i]), py(a[i + 1]));
    }
    f.closePath();
  }
  f.fill('evenodd');
  g.drawImage(foglio, 0, 0);
}
// Briglia del Po (16/11/2026): la traversa Michelotti, lo sbarramento basso nel fiume a valle del Ponte Vittorio
// Emanuele I. Prima era acqua piatta (dall'08/11 scripts/prepara_dati.py la legge come acqua). Forma dalla carta tecnica
// del Comune (strato "manufatti", "briglia/pescaia", semplificata a 30 cm): cresta = lato a monte, dove l'acqua cade;
// piede = lato a valle, dove finisce la fascia di schiuma e sassi (circa 10 m). Salto 2,85 m: Regione Piemonte, BU 28
// del 14/07/2011 ("salto della traversa Michelotti, pari a metri 2,85"). Qui la schiuma dipinta sul suolo; il gradino
// in 3D più sotto, dopo il terreno. Resoconto: ricerca/porfido_briglia_16-11.md.
// Coordinate in metri del mondo (web/mondo.js); BRIGLIA le porta nei metri locali dell'area, BRIGLIA_QUI dice se cade dentro.
const BRIGLIA_MONDO = {
  cresta: [[1559.8, 715.9], [1569.9, 707.6], [1579.5, 701.4], [1589.6, 695.9], [1600.1, 691.4], [1611.3, 687.7],
    [1622.5, 685.1], [1633.8, 683.5], [1645.3, 682.9], [1656.7, 683.3], [1668.1, 684.7], [1679.3, 687.1], [1692.2, 691.3],
    [1697.7, 694.7], [1707.0, 704.0], [1717.3, 715.6]],
  piede: [[1559.8, 715.9], [1574.1, 734.2], [1577.1, 732.0], [1572.7, 726.3], [1575.0, 720.1], [1577.4, 715.5],
    [1578.9, 713.6], [1583.7, 709.4], [1591.3, 705.0], [1602.1, 701.2], [1617.0, 698.1], [1635.0, 695.8], [1650.4, 695.1],
    [1665.4, 695.4], [1672.2, 696.0], [1685.5, 698.4], [1688.2, 699.4], [1694.2, 702.6], [1705.9, 711.2], [1714.3, 718.6],
    [1717.3, 715.6]],
  salto: 2.85,
};
const BRIGLIA = { cresta: BRIGLIA_MONDO.cresta.map((p) => daMondo(SCARTO, p)), piede: BRIGLIA_MONDO.piede.map((p) => daMondo(SCARTO, p)), salto: BRIGLIA_MONDO.salto };
const BRIGLIA_QUI = !SENZA_A_MANO && unPuntoDentro(L, BRIGLIA.cresta);
// distanza in metri da un punto alla cresta (o a un'altra linea)
function distanzaCresta(x, y, c = BRIGLIA.cresta) {
  let m = Infinity;
  for (let i = 0; i + 1 < c.length; i++) {
    const [ax, ay] = c[i], [bx, by] = c[i + 1], dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    m = Math.min(m, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return m;
}
if (ST && BRIGLIA_QUI) {
  // schiuma: bianca piena nei primi 2 m sotto la cresta, poi trattini bianchi fitti per circa 6 m e sempre più radi verso
  // il piede, con sassi scuri in basso (foto da terra del 07/08/2023 su Commons e foto aerea 2023: lo scivolo sotto la
  // cresta è tutto bianco, i sassi stanno al piede). Disegno nostro, non misura.
  const { cresta, piede } = BRIGLIA;
  const anello = [...cresta, ...piede.slice(1, -1).reverse()];
  g.save();
  g.beginPath();
  anello.forEach(([x, y], i) => (i ? g.lineTo(px(x), py(y)) : g.moveTo(px(x), py(y))));
  g.closePath();
  g.clip();
  g.strokeStyle = '#f2f7f8';
  g.lineWidth = 4 * K; // 2 m per parte, ma il ritaglio tiene solo il lato a valle
  g.beginPath();
  cresta.forEach(([x, y], i) => (i ? g.lineTo(px(x), py(y)) : g.moveTo(px(x), py(y))));
  g.stroke();
  const xs = anello.map((p) => p[0]), ys = anello.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (let i = 0; i < 12000; i++) {
    const x = x0 + sparso(i * 3 + 70001) * (x1 - x0), y = y0 + sparso(i * 3 + 70002) * (y1 - y0), r = sparso(i * 3 + 70003);
    const d = distanzaCresta(x, y);
    if (r < Math.exp(-(d - 6) / 3)) {
      g.fillStyle = r < 0.45 ? '#f2f7f8' : '#cfe4ec';
      g.fillRect(px(x), py(y), (0.6 + 1.4 * sparso(i * 7 + 3)) * K, 0.5 * K);
    } else if (r > 0.92 && d > 6) {
      g.fillStyle = '#5a574f';
      g.fillRect(px(x), py(y), 0.7 * K, 0.6 * K);
    }
  }
  g.restore();
}
// i binari del tram: due righe scure dentro la sede
if (!ST) { // negli stili nuovi le rotaie sono nastri veri (strade.js)
  g.strokeStyle = '#3a3633'; g.lineWidth = Math.max(1, 0.35 * K);
  for (const r of perTipo.tram || []) { tracciaAnelli(r); g.stroke(); }
}
// portici: lastricato più scuro (sono coperti)
g.fillStyle = 'rgba(70,60,50,0.35)';
for (const r of dati.portici) { tracciaAnelli(r); g.fill('evenodd'); }

const textureSuolo = new THREE.CanvasTexture(tela);
textureSuolo.colorSpace = THREE.SRGBColorSpace;
textureSuolo.anisotropy = 4;
if (ST) { // niente sfumature tra una zona e l'altra del suolo
  textureSuolo.magFilter = THREE.NearestFilter;
  textureSuolo.minFilter = THREE.NearestMipmapNearestFilter;
  textureSuolo.anisotropy = 1;
}

const geoTerreno = new THREE.PlaneGeometry(L, L, ret.nx, ret.ny);
geoTerreno.rotateX(-Math.PI / 2);
const pos = geoTerreno.attributes.position;
for (let i = 0; i < pos.count; i++) {
  if ((i & 4095) === 0) await cede();
  pos.setY(i, quota(pos.getX(i) + MEZZO, MEZZO - pos.getZ(i)));
}
if (q.centro && CENTRO_A_MANO && LEGACY) abbassaBanchinaRete(pos, MEZZO); // Murazzi: la stessa banchina sui vertici, fino a 3,6 m dietro il muro (web/mon-murazzi.js)
geoTerreno.computeVertexNormals();
// Dove c'è un quadrato vicino, le normali dei vertici di bordo si calcolano anche con i triangoli di là (la quota viene dal
// mondo intero): se no la luce cambierebbe di colpo sulla giuntura. Si fa su una griglia più larga e si copiano i vertici interni.
if (haVicini) {
  const m = { O: +vic.O, E: +vic.E, N: +vic.N, S: +vic.S }, dxv = L / ret.nx, dyv = L / ret.ny;
  const ex = ret.nx + m.O + m.E, ey = ret.ny + m.N + m.S;
  const ge = new THREE.PlaneGeometry(dxv * ex, dyv * ey, ex, ey);
  ge.rotateX(-Math.PI / 2);
  const pe = ge.attributes.position;
  for (let iy = 0; iy <= ey; iy++) for (let ix = 0; ix <= ex; ix++) pe.setY(iy * (ex + 1) + ix, quota((ix - m.O) * dxv, L - (iy - m.N) * dyv));
  ge.computeVertexNormals();
  const ne = ge.attributes.normal, nn = geoTerreno.attributes.normal;
  for (let iy = 0; iy <= ret.ny; iy++) for (let ix = 0; ix <= ret.nx; ix++) {
    const ke = (iy + m.N) * (ex + 1) + ix + m.O;
    nn.setXYZ(iy * (ret.nx + 1) + ix, ne.getX(ke), ne.getY(ke), ne.getZ(ke));
  }
  ge.dispose();
}
// il quadrato sta nel mondo: i vertici si portano nella scena (per il centro è zero)
{
  const tx = scenaX(MEZZO), tz = scenaZ(MEZZO);
  if (tx || tz) geoTerreno.translate(tx, 0, tz);
}
const terreno = new THREE.Mesh(geoTerreno, stilizza(new THREE.MeshLambertMaterial({ map: textureSuolo }), { puntiniSuolo: true }));
terreno.receiveShadow = true;
scena.add(terreno);
// Gonna sui lati con un quadrato vicino: una striscia verticale di 6 m sotto il bordo, con lo stesso disegno del suolo. Se le
// due griglie non combaciano al centimetro (il centro ha i vertici ogni 5,0125 m, i quadrati nuovi ogni 5 m) tra una e
// l'altra può restare una fessura, e senza gonna ci si vedrebbe il cielo. Di norma sta sotto il terreno e non si vede.
if (haVicini) {
  const NVx = ret.nx + 1, uv = geoTerreno.attributes.uv, nor = geoTerreno.attributes.normal;
  const P2 = [], U2 = [], N2 = [];
  const bordo = (ks) => {
    for (let i = 0; i + 1 < ks.length; i++) {
      const a = ks[i], b = ks[i + 1];
      const v = (k, giu) => { P2.push(pos.getX(k), pos.getY(k) - giu, pos.getZ(k)); U2.push(uv.getX(k), uv.getY(k)); N2.push(nor.getX(k), nor.getY(k), nor.getZ(k)); };
      v(a, 0); v(b, 0); v(b, 6); v(a, 0); v(b, 6); v(a, 6);
    }
  };
  const colonna = (ix) => Array.from({ length: ret.ny + 1 }, (_, iy) => iy * NVx + ix), riga = (iy) => Array.from({ length: NVx }, (_, ix) => iy * NVx + ix);
  if (vic.O) bordo(colonna(0));
  if (vic.E) bordo(colonna(ret.nx));
  if (vic.N) bordo(riga(0));
  if (vic.S) bordo(riga(ret.ny));
  const geoG = new THREE.BufferGeometry();
  geoG.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3));
  geoG.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2));
  geoG.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3));
  scena.add(new THREE.Mesh(geoG, stilizza(new THREE.MeshLambertMaterial({ map: textureSuolo, side: THREE.DoubleSide }), { puntiniSuolo: true })));
}

// Briglia del Po in 3D (16/11/2026, forma e salto in BRIGLIA, sopra). Com'è fatta (foto da terra del 07/08/2023 su
// Commons, foto aerea 2023): una cresta bassa con una fila di dentelli, da cui l'acqua salta un poco, poi uno scivolo
// inclinato largo circa 10 m tutto bianco di schiuma, con i sassi al piede. Nella mappa il fiume è piatto (quello del
// modello del terreno), quindi il salto si fa alzando l'acqua a monte: una rampa con lo stesso disegno del suolo sale per
// 10 m fino alla cresta, 2,85 m sopra l'acqua; dalla cresta un gradino di 0,8 m a strisce (i dentelli), poi lo scivolo
// scende fino al piede con la schiuma dipinta sopra; ai due capi una spalla di pietra chiude i lati. Rampa, gradino e
// spalle sono un disegno nostro (stime): nel fiume vero l'acqua a monte è piana e alta per un lungo tratto.
if (ST && BRIGLIA_QUI) {
  const { cresta, piede, salto: H } = BRIGLIA;
  const LR = 10; // metri della rampa a monte (con 15 m i fianchi lunghi si notavano troppo)
  const media = (a) => a.reduce((s, p) => [s[0] + p[0] / a.length, s[1] + p[1] / a.length], [0, 0]);
  const cc = media(cresta), cp = media(piede);
  // verso monte in ogni punto della cresta: perpendicolare alla cresta, dalla parte opposta al piede
  const monte = cresta.map((p, i) => {
    const a = cresta[Math.max(0, i - 1)], b = cresta[Math.min(cresta.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    return n[0] * (cc[0] - cp[0]) + n[1] * (cc[1] - cp[1]) < 0 ? [-n[0], -n[1]] : n;
  });
  const zw = Math.max(...cresta.map(([x, y], i) => quota(x + 3 * monte[i][0], y + 3 * monte[i][1]))); // acqua a monte
  const v3 = (x, y, z) => new THREE.Vector3(scenaX(x), z, scenaZ(y));
  // triangolo con i vertici nell'ordine che lo fa guardare dalla parte di "verso" (vettore della scena)
  function tri(arr, a, b, c, verso, extra) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    for (const [v, k] of n.dot(verso) >= 0 ? [[a, 0], [b, 1], [c, 2]] : [[a, 0], [c, 2], [b, 1]]) {
      arr.p.push(v.x, v.y, v.z);
      if (extra) extra(arr, v, k);
    }
  }
  // rampa: disegno del suolo (stessa texture del terreno, coordinate dalla posizione)
  const R = { p: [], uv: [] };
  const conUV = (arr, v) => arr.uv.push((v.x - DXq) / L, (-v.z - DZq) / L);
  for (let i = 0; i + 1 < cresta.length; i++) {
    const [ax, ay] = cresta[i], [bx, by] = cresta[i + 1], na = monte[i], nb = monte[i + 1];
    const A = v3(ax, ay, zw + H), B = v3(bx, by, zw + H);
    const A2 = v3(ax + LR * na[0], ay + LR * na[1], zw + 0.03), B2 = v3(bx + LR * nb[0], by + LR * nb[1], zw + 0.03);
    tri(R, A, A2, B, new THREE.Vector3(0, 1, 0), conUV);
    tri(R, B, A2, B2, new THREE.Vector3(0, 1, 0), conUV);
  }
  // i due fianchi della rampa: un muro d'ala di pietra a triangolo che scende nell'acqua (aperti si vedeva il loro bordo
  // come una corda scura; con lo stesso disegno dell'acqua, come un cuneo scuro)
  const ALA = { p: [] };
  for (const [i, j] of [[0, 1], [cresta.length - 1, cresta.length - 2]]) {
    const [x, y] = cresta[i], n = monte[i], fuori = new THREE.Vector3(x - cresta[j][0], 0, cresta[j][1] - y);
    tri(ALA, v3(x, y, zw + H), v3(x + LR * n[0], y + LR * n[1], zw - 0.1), v3(x, y, zw - 0.3), fuori);
  }
  const geoRampa = new THREE.BufferGeometry();
  geoRampa.setAttribute('position', new THREE.Float32BufferAttribute(R.p, 3));
  geoRampa.setAttribute('uv', new THREE.Float32BufferAttribute(R.uv, 2));
  // luce come l'acqua piana intorno (normali in su): inclinata, dove guarda via dal sole usciva una fascia più scura
  // che sembrava un'ombra
  geoRampa.setAttribute('normal', new THREE.Float32BufferAttribute(R.p.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  const rampa = new THREE.Mesh(geoRampa, terreno.material);
  rampa.receiveShadow = true;
  scena.add(rampa);
  // scivolo: dal piede del gradino (2,05 m sopra l'acqua) al piede della carta, con lo stesso disegno del suolo (la
  // schiuma dipinta sopra). Larghezza in ogni punto = distanza dal piede, almeno 6 m ai due capi (dove la carta la chiude).
  const GR = 0.8; // metri del gradino sotto la cresta (stima dalla foto da terra)
  const largo = cresta.map(([x, y]) => Math.max(6, distanzaCresta(x, y, piede)));
  const S = { p: [], uv: [] };
  for (let i = 0; i + 1 < cresta.length; i++) {
    const [ax, ay] = cresta[i], [bx, by] = cresta[i + 1], na = monte[i], nb = monte[i + 1];
    const A = v3(ax, ay, zw + H - GR), B = v3(bx, by, zw + H - GR);
    const A2 = v3(ax - largo[i] * na[0], ay - largo[i] * na[1], zw + 0.03);
    const B2 = v3(bx - largo[i + 1] * nb[0], by - largo[i + 1] * nb[1], zw + 0.03);
    tri(S, A, A2, B, new THREE.Vector3(0, 1, 0), conUV);
    tri(S, B, A2, B2, new THREE.Vector3(0, 1, 0), conUV);
  }
  const geoScivolo = new THREE.BufferGeometry();
  geoScivolo.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3));
  geoScivolo.setAttribute('uv', new THREE.Float32BufferAttribute(S.uv, 2));
  geoScivolo.computeVertexNormals();
  const scivolo = new THREE.Mesh(geoScivolo, terreno.material);
  scivolo.receiveShadow = true;
  scena.add(scivolo);
  // gradino sotto la cresta, a pezzi di 1 m: uno bianco (l'acqua che salta tra i dentelli), uno grigio (il dentello)
  const F = { p: [], c: [] };
  const bianco = new THREE.Color('#eef5f7'), dentello = new THREE.Color('#8f8a80');
  let nPezzo = 0;
  for (let i = 0; i + 1 < cresta.length; i++) {
    const [ax, ay] = cresta[i], [bx, by] = cresta[i + 1];
    const k = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay)));
    // verso valle nella scena (la y della carta va verso -z): il gradino guarda da lì
    const valle = new THREE.Vector3(-(monte[i][0] + monte[i + 1][0]), 0, monte[i][1] + monte[i + 1][1]);
    for (let j = 0; j < k; j++) {
      const t0 = j / k, t1 = (j + 1) / k, c = (nPezzo++ % 2 ? dentello : bianco);
      const x0 = ax + t0 * (bx - ax), y0 = ay + t0 * (by - ay), x1 = ax + t1 * (bx - ax), y1 = ay + t1 * (by - ay);
      const P0 = v3(x0, y0, zw + H), P1 = v3(x1, y1, zw + H), Q0 = v3(x0, y0, zw + H - GR - 0.2), Q1 = v3(x1, y1, zw + H - GR - 0.2);
      const colore = (arr) => arr.c.push(c.r, c.g, c.b);
      tri(F, P0, Q0, P1, valle, colore);
      tri(F, P1, Q0, Q1, valle, colore);
    }
  }
  const geoGradino = new THREE.BufferGeometry();
  geoGradino.setAttribute('position', new THREE.Float32BufferAttribute(F.p, 3));
  geoGradino.setAttribute('color', new THREE.Float32BufferAttribute(F.c, 3));
  geoGradino.computeVertexNormals();
  const gradino = new THREE.Mesh(geoGradino, stilizza(new THREE.MeshLambertMaterial({ vertexColors: true })));
  gradino.castShadow = gradino.receiveShadow = true;
  scena.add(gradino);
  // pile di cemento ai due capi, come quella del lato ovest nella foto da terra: larghe 2 m verso la riva, da 4 m a
  // monte a 8 m a valle della cresta, 0,4 m sopra la cresta (misure stimate). Prima prova (16/11): spalle lunghe fino
  // alla fine della rampa, sembravano tronchi che galleggiano.
  const matSpalla = stilizza(new THREE.MeshLambertMaterial({ color: '#a39d92' }));
  for (const [i, j] of [[0, 1], [cresta.length - 1, cresta.length - 2]]) {
    const p = cresta[i], q = cresta[j], n = monte[i];
    const l = Math.hypot(p[0] - q[0], p[1] - q[1]), fuori = [(p[0] - q[0]) / l, (p[1] - q[1]) / l];
    const hS = H + 0.9;
    const geo = new THREE.BoxGeometry(2, hS, 12);
    geo.rotateY(Math.atan2(n[0], -n[1]));
    const cx = p[0] + 1 * fuori[0] - 2 * n[0], cy = p[1] + 1 * fuori[1] - 2 * n[1];
    geo.translate(scenaX(cx), zw - 0.5 + hS / 2, scenaZ(cy));
    const spalla = new THREE.Mesh(geo, matSpalla);
    spalla.castShadow = spalla.receiveShadow = true;
    scena.add(spalla);
  }
  const geoAla = new THREE.BufferGeometry();
  geoAla.setAttribute('position', new THREE.Float32BufferAttribute(ALA.p, 3));
  geoAla.computeVertexNormals();
  const ali = new THREE.Mesh(geoAla, matSpalla);
  ali.receiveShadow = true;
  scena.add(ali);
}

// ------------------------------------------------------------ bordo della mappa (13/11/2026)
// Vista da lontano la mappa era una lastra sospesa nel vuoto. Ora intorno al quadrato c'è uno zoccolo, come un plastico
// tagliato: in alto una fascia di terra scura, sotto strati di terra più chiara. È un disegno nostro, non una misura.
if (ST && !(vic.O && vic.E && vic.N && vic.S)) {
  const FONDO = -30; // metri: lo zoccolo scende fin qui (0 = punto più basso del terreno)
  const PZ = [], NZ = [], SZ = []; // posizione, verso fuori, metri sotto il terreno
  const vt = (ix, iy) => { const k = iy * (ret.nx + 1) + ix; return [pos.getX(k), pos.getY(k), pos.getZ(k)]; };
  const triZ = (p, q, r, n) => {
    const ux = q[0][0] - p[0][0], uy = q[0][1] - p[0][1], uz = q[0][2] - p[0][2];
    const vx = r[0][0] - p[0][0], vy = r[0][1] - p[0][1], vz = r[0][2] - p[0][2];
    const giusto = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0;
    for (const [v, s] of giusto ? [p, q, r] : [p, r, q]) { PZ.push(...v); NZ.push(...n); SZ.push(s); }
  };
  const fianco = (punti, n) => {
    for (let i = 0; i + 1 < punti.length; i++) {
      const a = punti[i], b = punti[i + 1];
      const A = [a, 0], B = [b, 0], A2 = [[a[0], FONDO, a[2]], a[1] - FONDO], B2 = [[b[0], FONDO, b[2]], b[1] - FONDO];
      triZ(A, B, B2, n);
      triZ(A, B2, A2, n);
    }
  };
  const fila = (f) => Array.from({ length: f.n }, (_, i) => f.v(i));
  // solo sui lati senza un quadrato vicino
  if (!vic.N) fianco(fila({ n: ret.nx + 1, v: (i) => vt(i, 0) }), [0, 0, -1]);          // nord
  if (!vic.S) fianco(fila({ n: ret.nx + 1, v: (i) => vt(i, ret.ny) }), [0, 0, 1]);      // sud
  if (!vic.O) fianco(fila({ n: ret.ny + 1, v: (i) => vt(0, i) }), [-1, 0, 0]);          // ovest
  if (!vic.E) fianco(fila({ n: ret.ny + 1, v: (i) => vt(ret.nx, i) }), [1, 0, 0]);      // est
  const geoZoccolo = new THREE.BufferGeometry();
  geoZoccolo.setAttribute('position', new THREE.Float32BufferAttribute(PZ, 3));
  geoZoccolo.setAttribute('normal', new THREE.Float32BufferAttribute(NZ, 3));
  geoZoccolo.setAttribute('sotto', new THREE.Float32BufferAttribute(SZ, 1));
  const linZ = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
  const matZoccolo = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  matZoccolo.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float sotto;\nvarying float vSotto;\nvarying float vQuotaZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSotto = sotto;\nvQuotaZ = position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vSotto;\nvarying float vQuotaZ;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        // terra scura per 1,6 m sotto il terreno, poi strati di 5 m in due toni
        diffuseColor.rgb = vSotto < 1.6 ? ${linZ('#6e4a33')} : (mod(floor(vQuotaZ / 5.0), 2.0) < 1.0 ? ${linZ('#a3815d')} : ${linZ('#8f6f50')});`);
  };
  const zoccolo = new THREE.Mesh(geoZoccolo, stilizza(matZoccolo, { zoccolo: true }));
  zoccolo.receiveShadow = true;
  scena.add(zoccolo);
}

// ------------------------------------------------------------ edifici
// Colori dei muri per epoca: il centro storico di Torino ha intonaci ocra, gialli,
// rosati e beige; il dopoguerra è più grigio.
const MURI_ST = ST && ST.ricca ? MURI_RICCHI : MURI_STILE;
const MURI_STORICI = ST ? MURI_ST.storici : ['#e3c58f', '#ead6a4', '#e2b9a0', '#e9dfcc', '#d8d0bf', '#d6a07a', '#e6cfa6', '#dcc3a0'];
const MURI_1900 = ST ? MURI_ST.novecento : ['#dcc8a8', '#cfc3b0', '#e2d2b6', '#d5bf9c'];
const MURI_DOPOGUERRA = ST ? MURI_ST.dopoguerra : ['#cfcac0', '#bdb7ad', '#d8cfc0', '#c9b9a0', '#c2bdb3'];
const MURI_RECENTI = ST ? MURI_ST.recenti : ['#e6e2da', '#c7c9cb', '#d4cfc5', '#b9bcbf'];
const MATTONE = ST ? MURI_STILE.mattone : '#b9785a', PIETRA = ST ? MURI_STILE.pietra : '#d9d0bd';

function coloreMuro(e, i) {
  i = e.s ?? i; // seme stabile (congelaSemi), non l'indice nel file
  if (e.cm) return new THREE.Color(e.cm); // colore scelto a mano per un monumento
  if (e.d === 'chiesa' || e.d === 'campanile') return new THREE.Color(caso(i) < 0.5 ? MATTONE : PIETRA);
  if (e.d === 'castello') return new THREE.Color(ST ? MURI_STILE.castello : '#c8a07c');
  if (e.d === 'capannone') return new THREE.Color(ST ? MURI_STILE.capannone : '#b8b6b0');
  const anno = e.e || 0;
  const lista = anno === 0 || anno <= 1918 ? MURI_STORICI : anno <= 1945 ? MURI_1900 : anno <= 1980 ? MURI_DOPOGUERRA : MURI_RECENTI;
  return new THREE.Color(lista[Math.floor(caso(i + 17) * lista.length)]);
}

const hsl = {}, hslS = {};
function coloreTetto(e, aFalde, i) {
  i = e.s ?? i; // seme stabile (congelaSemi); per le tettoie arriva già nel terzo argomento
  if (e.ct) return new THREE.Color(e.ct); // colore scelto a mano per un monumento
  const c = new THREE.Color();
  if (e.c) c.setRGB(e.c[0] / 255, e.c[1] / 255, e.c[2] / 255, THREE.SRGBColorSpace);
  else c.set(aFalde ? '#a3654a' : '#9a9690');
  c.getHSL(hsl); // spazio lineare: la scala dei colori è tarata qui, non toccare
  // Due segnali presi dal colore della foto (valori 0-255 di e.c):
  // - verde: tinta verde con saturazione sRGB vera (un grigio-verdastro lineare non è un tetto giardino);
  // - caldo: grigio con r >= g e r - b >= 8 (coppi in ombra o sbiaditi, non lamiera né ardesia).
  c.getHSL(hslS, THREE.SRGBColorSpace);
  const segni = {
    verde: hslS.h > 0.18 && hslS.h < 0.45 && hslS.s > 0.18,
    caldo: !!e.c && e.c[0] >= e.c[1] && e.c[0] - e.c[2] >= 8,
  };
  if (ST) return new THREE.Color((ST.ricca ? coloreTettoRicco : coloreTettoStile)(hsl, aFalde, caso(i + 41), segni));
  if (aFalde) {
    const rossiccio = hsl.h < 0.11 || hsl.h > 0.95 || segni.caldo;
    hsl.l = Math.min(0.6, Math.max(rossiccio ? 0.38 : 0.3, hsl.l));
    hsl.s = Math.min(0.62, hsl.s * (rossiccio ? 1.25 : 0.8));
  } else {
    // tetti piani: grigi caldi (nella foto di marzo l'ombra li fa sembrare azzurri)
    hsl.l = Math.min(0.78, Math.max(0.5, hsl.l * 1.08));
    const verde = segni.verde && hsl.l < 0.5; // tetto giardino
    if (!verde) { hsl.h = 0.09; hsl.s = Math.min(0.12, hsl.s * 0.5); }
  }
  c.setHSL(hsl.h, hsl.s, hsl.l);
  return c;
}
// 05/12/2026: la vista da lontano (costruisciLontano, fuori da questa funzione) usa gli stessi colori dei palazzi veri
coloriPalazzi = { coloreMuro, coloreTetto };

// Portici: dove sono e quanto sono profondi (web/portici.js). Negli stili nuovi si svuota il piano terra;
// nella versione di prima (?stile=0) restano gli archi dipinti sul muro.
const porticiCarta = creaPortici({ dati, dentroAnello });
const suPortico = porticiCarta.suPortico;

// Si costruisce una sola geometria per tutti gli edifici, triangolo per triangolo.
// Ogni vertice porta anche "facciata" = (posizione lungo il muro, quota del piano terra,
// altezza di un piano, tipo: 0 tetto, 1 muro, 2 muro con portico) per disegnare le finestre,
// e "gruppo" = il numero del luogo a cui appartiene (0 per gli edifici qualsiasi).
// Dal 21/11/2026 anche "luci", per la notte (web/notte.js) = tipo di edificio * 4096 + numero del muro (da 0 a 4095):
// decide quante finestre si accendono su quel muro, e quali.
const P = [], C = [], F = [], G = [], LU = [];
let gruppo = 0, luci = 0;
function tri(a, b, c, col, fa, fb, fc) {
  P.push(...a, ...b, ...c);
  for (let k = 0; k < 3; k++) C.push(col.r, col.g, col.b);
  F.push(...fa, ...fb, ...fc);
  G.push(gruppo, gruppo, gruppo);
  LU.push(luci, luci, luci);
}
// Che tipo di edificio è, per la notte: 0 casa, 1 uffici, 2 chiesa, 3 palazzo storico, 4 albergo, 5 negozi, 6 capannone
// (7 = monumento fatto a mano, lo mette monumenti.js). Viene dalla "destinazione d'uso" della carta del Comune (campo d,
// presente per 1.262 edifici su 6.987) e dal segno "monumentale" (campo m); tutti gli altri contano come case.
function tipoPerLaNotte(e) {
  const d = e.d || '';
  if (d === 'chiesa' || d === 'campanile' || d === 'sinagoga' || d === 'luogo di culto') return 2;
  if (d === 'strutture ricettive') return 4;
  if (d === 'commerciale') return 5;
  if (d === 'amministrativo' || d === 'servizio pubblico' || d === 'servizi' || d === 'militare') return 1;
  if (d === 'capannone' || d === 'industriale' || d === 'ferroviario' || d === 'sede di attività sportive' || d.startsWith('servizi trasporto')) return 6;
  if (d === 'castello' || d === 'ricreativo' || e.m) return 3;
  return 0;
}
const NIENTE = [0, 0, 0, 0];
// triangolo di tetto: si sceglie l'ordine dei vertici che lo fa guardare verso l'alto
function triSu(pa, pb, pc, col) {
  const ny = (pb[2] - pa[2]) * (pc[0] - pa[0]) - (pb[0] - pa[0]) * (pc[2] - pa[2]);
  if (ny >= 0) tri(pa, pb, pc, col, NIENTE, NIENTE, NIENTE);
  else tri(pa, pc, pb, col, NIENTE, NIENTE, NIENTE);
}

// pannello verticale da (ax, ay) a (bx, by), tra le quote z0 e z1: guarda a destra del verso a -> b
function pannello(ax, ay, bx, by, z0, z1, col, fa, fb) {
  const A = [scenaX(ax), z0, scenaZ(ay)], B = [scenaX(bx), z0, scenaZ(by)];
  const A2 = [scenaX(ax), z1, scenaZ(ay)], B2 = [scenaX(bx), z1, scenaZ(by)];
  tri(A, B, A2, col, fa, fb, fa);
  tri(B, B2, A2, col, fb, fb, fa);
}

function muro(x0, y0, x1, y1, giu0, giu1, su0, su1, col, terra, hp, tipo) {
  const lung = Math.hypot(x1 - x0, y1 - y0);
  const A = [scenaX(x0), giu0, scenaZ(y0)], B = [scenaX(x1), giu1, scenaZ(y1)];
  const A2 = [scenaX(x0), su0, scenaZ(y0)], B2 = [scenaX(x1), su1, scenaZ(y1)];
  const fA = [0, terra, hp, tipo], fB = [lung, terra, hp, tipo];
  // l'interno dell'edificio è a sinistra del lato: la faccia guarda a destra (fuori)
  tri(A, B, A2, col, fA, fB, fA);
  tri(B, B2, A2, col, fB, fB, fA);
}

function poligonoOrizzontale(anelli, z, col) {
  const contorno = [], buchi = [];
  anelli.forEach((a, k) => {
    const v = [];
    for (let i = 0; i < a.length; i += 2) v.push(new THREE.Vector2(a[i], a[i + 1]));
    if (k === 0) contorno.push(...v); else buchi.push(v);
  });
  const triangoli = THREE.ShapeUtils.triangulateShape(contorno, buchi);
  const tutti = contorno.concat(...buchi);
  for (const [i, j, k] of triangoli) triSu(
    [scenaX(tutti[i].x), z, scenaZ(tutti[i].y)], [scenaX(tutti[j].x), z, scenaZ(tutti[j].y)],
    [scenaX(tutti[k].x), z, scenaZ(tutti[k].y)], col);
}

// Finestre: si disegnano nel colore del muro, piano per piano. Quando un pixel della
// mappa è più grande di una finestra, il disegno sfuma nel colore medio (niente tremolio).
function conFinestre(materiale) {
  if (ST) {
    materiale.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 facciata;\nvarying vec4 vFacciata;\nvarying float vQuota;\nvarying vec2 vMondo;' + NOTTE_VERTICE_DICHIARA)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFacciata = facciata;\nvec4 mondoSt = modelMatrix * vec4(position, 1.0);\nvQuota = mondoSt.y;\nvMondo = mondoSt.xz;' + NOTTE_VERTICE);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec4 vFacciata;\nvarying float vQuota;\nvarying vec2 vMondo;' + NOTTE_FRAMMENTO_FINESTRE)
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + glslFinestre(ST));
    };
    // notte: "finestre" dice ai toni che qui ci sono anche il numero del luogo (per i fari) e le finestre accese
    return stilizza(materiale, { finestre: true });
  }
  materiale.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 facciata;\nvarying vec4 vFacciata;\nvarying float vQuota;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFacciata = facciata;\nvQuota = (modelMatrix * vec4(position, 1.0)).y;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec4 vFacciata;\nvarying float vQuota;')
    .replace('#include <color_fragment>', `#include <color_fragment>
      if (vFacciata.w > 0.5 && vFacciata.z > 1.5) {
        float u = vFacciata.x;
        float rel = (vQuota - vFacciata.y) / vFacciata.z;  // piani dal piano terra
        float piano = floor(rel), f = fract(rel);
        float passo = 3.4;
        float fx = fract(u / passo);
        float finestra = 0.0;
        if (piano >= 1.0) {
          finestra = step(0.3, fx) * step(fx, 0.66) * step(0.28, f) * step(f, 0.74);
        } else if (piano >= 0.0) {
          if (vFacciata.w > 1.5) {        // portico: archi scuri alti
            float fa = fract(u / 4.2);
            finestra = step(0.12, fa) * step(fa, 0.88) * step(f, 0.82);
          } else {                         // negozi e portoni
            float fn = fract(u / 4.6);
            finestra = step(0.18, fn) * step(fn, 0.78) * step(0.08, f) * step(f, 0.72) * 0.85;
          }
        }
        // quanto è piccola una finestra rispetto a un pixel: se troppo, si sfuma
        float nitido = 1.0 - smoothstep(0.35, 0.7, fwidth(u) / passo);
        float scuro = vFacciata.w > 1.5 && piano < 1.0 ? 0.28 : 0.45;
        vec3 vetro = diffuseColor.rgb * scuro + vec3(0.01, 0.015, 0.03);
        diffuseColor.rgb = mix(diffuseColor.rgb, vetro, finestra * nitido + 0.12 * (1.0 - nitido) * step(1.0, piano));
      }`);
};
  return materiale;
}

const nascosti = new Set(); // edifici sostituiti da un monumento costruito a mano
collegaNomi(dati);
// monumenti a mano: nel centro e, dal 25/11/2026, nei quadrati nuovi (ogni monumento dice il suo `quadrato`); non con ?mon=0
const monumenti = (q.centro ? CENTRO_A_MANO : !SENZA_A_MANO)
  ? await aggiungiMonumenti({ THREE, scena, quota, scenaX, scenaZ, zMin, edifici: dati.edifici, nascosti, conFinestre, gruppoDi, cede,
    quadrato: q.id, sx: q.sx, sy: q.sy })
  : { nomi: [], crediti: '', lanterne: [], partenza: null, geometria: null };
await pausa();
if (monumenti.nomi.length) {
  const box = document.querySelector('#crediti details div');
  if (box && !box.innerHTML.includes(monumenti.crediti)) box.innerHTML += '<br>' + monumenti.crediti; // una volta sola, anche con più quadrati
}
// 05/12/2026: le righe dei crediti si aggiungono solo la prima volta che il quadrato si costruisce, non quando lo si ricostruisce
// dopo che era stato rilasciato (se no si ripeterebbero a ogni ritorno)
const rifatto = !!q.costruitoPrima;
if (SCHEDE.length && !rifatto) {
  const box = document.querySelector('#crediti details div');
  if (box) box.innerHTML += '<br>Schede dei luoghi: testi nostri; i fatti vengono da it.wikipedia e MuseoTorino (fonti in ogni scheda)';
}

// Un palazzo può essere fatto di più pezzi, ma il Comune scrive il nome su uno solo.
// Allora un luogo prende anche i pezzi "monumentali" senza nome che hanno un lato in
// comune con lui, fino a due pezzi di distanza, se non sono già di un altro luogo.
// (Due pezzi hanno un lato in comune se hanno almeno due vertici nello stesso punto.)
let pezziAggiunti = 0;
{
  const chiave = (x, y) => Math.round(x * 10) + ',' + Math.round(y * 10);
  const perVertice = new Map();
  dati.edifici.forEach((e, i) => {
    for (const a of e.r) for (let k = 0; k < a.length; k += 2) {
      const c = chiave(a[k], a[k + 1]);
      if (!perVertice.has(c)) perVertice.set(c, []);
      perVertice.get(c).push(i);
    }
  });
  function confinanti(i) {
    const conta = new Map();
    for (const a of dati.edifici[i].r) for (let k = 0; k < a.length; k += 2) {
      for (const j of perVertice.get(chiave(a[k], a[k + 1]))) if (j !== i) conta.set(j, (conta.get(j) || 0) + 1);
    }
    return [...conta].filter(([, c]) => c >= 2).map(([j]) => j);
  }
  let fronte = [];
  dati.edifici.forEach((e, i) => { if (e.gid && !nascosti.has(i)) fronte.push(i); });
  for (let passo = 0; passo < 2; passo++) {
    const prossimo = [];
    for (const i of fronte) {
      for (const j of confinanti(i)) {
        const v = dati.edifici[j];
        if (v.gid || v.n || !v.m || nascosti.has(j)) continue;
        v.gid = dati.edifici[i].gid;
        prossimo.push(j);
        pezziAggiunti++;
      }
    }
    fronte = prossimo;
  }
}

let contaFalde = 0, contaPortici = 0, contaArchi = 0, contaComignoli = 0;
const PIATTO = [0, 0, 1, 1]; // muro senza disegno (pilastri, archi, chiusure)
// dove si incrociano i muri di fondo di due portici che girano l'angolo C (fine del lato A = inizio del lato B):
// [di quanto allungare (o accorciare) il fondo di A oltre C, dove comincia il fondo di B], oppure null
function incrocio(A, dA, B, dB) {
  const tA = [(A.x1 - A.x0) / A.L, (A.y1 - A.y0) / A.L], tB = [(B.x1 - B.x0) / B.L, (B.y1 - B.y0) / B.L];
  const nA = [-tA[1], tA[0]], nB = [-tB[1], tB[0]];
  const det = -tA[0] * tB[1] + tB[0] * tA[1];
  if (Math.abs(det) < 0.2) return null;
  const rx = nB[0] * dB - nA[0] * dA, ry = nB[1] * dB - nA[1] * dA;
  const sigma = (-rx * tB[1] + tB[0] * ry) / det, tau = (tA[0] * ry - tA[1] * rx) / det;
  return Math.abs(sigma) > 12 || Math.abs(tau) > 12 ? null : [sigma, tau];
}
for (let i = 0; i < dati.edifici.length; i++) {
  const e = dati.edifici[i];
  if ((i & 15) === 0) await cede();
  if (nascosti.has(i)) continue;
  const sm = e.s ?? i; // seme stabile: colori e casi non dipendono dall'ordine nel file
  gruppo = e.gid || 0;
  const tipoLuci = tipoPerLaNotte(e) * 4096;
  luci = tipoLuci;
  const base = e.b - zMin, gronda = e.g - zMin;
  const terra = base + 0.5;
  const piani = e.p > 0 ? e.p : Math.max(1, Math.round((gronda - terra) / 3.2));
  const hp = (gronda - terra) / piani;
  const colMuro = coloreMuro(e, i);
  // muri esterni (i muri di confine con un altro edificio non si vedono). Dove la carta dice portico il piano terra
  // si svuota: davanti pilastri e archi, dietro il muro dei negozi, ai capi un muro di chiusura (web/portici.js).
  const hEd = gronda - base;
  const hPort = Math.min(PORTICO.massimo, Math.max(PORTICO.minimo, PORTICO.quota * hEd), hEd - 3);
  const conPortici = !!ST && hEd >= 8 && piani >= 2;
  const colFondo = colMuro.clone().multiplyScalar(0.9);
  e.r.forEach((a, k) => {
    const pesi = e.w[k];
    const n = a.length / 2;
    const lati = [];
    for (let s = 0; s < n; s++) {
      const x0 = a[2 * s], y0 = a[2 * s + 1], x1 = a[(2 * s + 2) % a.length], y1 = a[(2 * s + 3) % a.length];
      const L = Math.hypot(x1 - x0, y1 - y0);
      const visto = pesi[s] !== '0';
      lati.push({ x0, y0, x1, y1, L, visto, tr: visto && conPortici && L > 0 ? porticiCarta.tratti(x0, y0, x1, y1) : [] });
    }
    lati.forEach((l, s) => {
      if (!l.visto) return;
      luci = tipoLuci + Math.floor(caso(sm * 131 + k * 17 + s) * 4096); // notte: ogni muro ha il suo numero
      const { x0, y0, x1, y1, L } = l;
      if (!l.tr.length) {
        let tipo = 1;
        // versione di prima: archi dipinti sul muro
        if (!ST && L > 2 && hp > 2.4 && piani >= 2) {
          const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
          if (suPortico(mx + nx * 1.2, my + ny * 1.2) || suPortico(mx - nx * 1.2, my - ny * 1.2)) { tipo = 2; contaPortici++; }
        }
        muro(x0, y0, x1, y1, base, base, gronda, gronda, colMuro, terra, hp, tipo);
        return;
      }
      const tx = (x1 - x0) / L, ty = (y1 - y0) / L, nx = -ty, ny = tx;
      const px = (u, d = 0) => x0 + tx * u + nx * d, py = (u, d = 0) => y0 + ty * u + ny * d;
      const pezzo = (ua, ub, z0, z1, col, ter, h, tipo) =>
        pannello(px(ua), py(ua), px(ub), py(ub), z0, z1, col, [ua, ter, h, tipo], [ub, ter, h, tipo]);
      // muro pieno fuori dai portici
      let fatto = 0;
      for (const t of l.tr) {
        if (t.s0 - fatto > 0.05) pezzo(fatto, t.s0, base, gronda, colMuro, terra, hp, 1);
        fatto = t.s1;
      }
      if (L - fatto > 0.05) pezzo(fatto, L, base, gronda, colMuro, terra, hp, 1);
      const prima = lati[(s + n - 1) % n], dopo = lati[(s + 1) % n];
      const sopra = base + hPort;
      for (const t of l.tr) {
        contaPortici++;
        // facciata sopra il portico: i piani ripartono dal portico in su
        const pianiSu = Math.max(1, Math.round((gronda - sopra) / hp)), hp2 = (gronda - sopra) / pianiSu;
        pezzo(t.s0, t.s1, sopra, gronda, colMuro, sopra - hp2, hp2, 1);
        // pilastri e archi: un arco ogni 4,5 m circa, tutti uguali nel tratto
        const Lr = t.s1 - t.s0, nb = Math.max(1, Math.round(Lr / PORTICO.passo));
        const w = Math.min(PORTICO.pilastro, (Lr / nb) * 0.3), pd = Math.min(PORTICO.spessore, t.d * 0.4);
        const c = (q) => t.s0 + w / 2 + (q * (Lr - w)) / nb;
        const r = ((Lr - w) / nb - w) / 2, rv = Math.max(0.3, Math.min(r, hPort - 0.4 - 2.4)), vs = hPort - 0.4 - rv;
        for (let q = 0; q <= nb; q++) {
          const u0 = c(q) - w / 2, u1 = c(q) + w / 2;
          pezzo(u0, u1, base, base + vs, colMuro, 0, 1, 1);
          pannello(px(u0, pd), py(u0, pd), px(u0), py(u0), base, base + vs, colMuro, PIATTO, PIATTO);
          pannello(px(u1), py(u1), px(u1, pd), py(u1, pd), base, base + vs, colMuro, PIATTO, PIATTO);
        }
        for (let q = 0; q < nb; q++) {
          const ua = q === 0 ? t.s0 : c(q), ub = q === nb - 1 ? t.s1 : c(q + 1);
          const uc = (c(q) + c(q + 1)) / 2;
          const forma = [new THREE.Vector2(ua, hPort), new THREE.Vector2(ua, vs)];
          for (let i = 0; i <= 8; i++) {
            const th = Math.PI * (1 - i / 8);
            forma.push(new THREE.Vector2(uc + r * Math.cos(th), vs + rv * Math.sin(th)));
          }
          forma.push(new THREE.Vector2(ub, vs), new THREE.Vector2(ub, hPort));
          const P3 = (v) => [scenaX(px(v.x)), base + v.y, scenaZ(py(v.x))];
          for (const [i, j, m] of THREE.ShapeUtils.triangulateShape(forma, [])) {
            const A = forma[i], B = forma[j], C = forma[m];
            const giro = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
            if (giro >= 0) tri(P3(A), P3(B), P3(C), colMuro, PIATTO, PIATTO, PIATTO);
            else tri(P3(A), P3(C), P3(B), colMuro, PIATTO, PIATTO, PIATTO);
          }
          contaArchi++;
        }
        if (t.apertura) continue; // arco sul fianco all'angolo: il vuoto continua nel portico dell'altro lato
        // muro dei negozi in fondo al portico, e chiusure ai capi dove il portico finisce
        let b0 = t.s0, b1 = t.s1, capoA = true, capoB = true;
        const tp = prima.tr.length ? prima.tr[prima.tr.length - 1] : null;
        if (t.s0 === 0 && prima.visto && tp && tp.s1 === prima.L) {
          capoA = false;
          const k2 = tp.apertura ? null : incrocio(prima, tp.d, l, t.d);
          if (k2) b0 = k2[1];
        }
        const tn = dopo.tr.length ? dopo.tr[0] : null;
        if (t.s1 === L && dopo.visto && tn && tn.s0 === 0) {
          capoB = false;
          const k2 = tn.apertura ? null : incrocio(l, t.d, dopo, tn.d);
          if (k2) b1 = L + k2[0];
        }
        if (b1 - b0 > 0.2) {
          pannello(px(b0, t.d), py(b0, t.d), px(b1, t.d), py(b1, t.d), base, sopra, colFondo,
            [b0, base + 0.5, hPort - 0.5, 1], [b1, base + 0.5, hPort - 0.5, 1]);
        }
        const meta = Math.min(t.d, 3) / 2;
        if (capoA && !suPortico(px(t.s0 - 0.4, meta), py(t.s0 - 0.4, meta))) {
          pannello(px(t.s0), py(t.s0), px(t.s0, t.d), py(t.s0, t.d), base, sopra, colFondo, PIATTO, PIATTO);
        }
        if (capoB && !suPortico(px(t.s1 + 0.4, meta), py(t.s1 + 0.4, meta))) {
          pannello(px(t.s1, t.d), py(t.s1, t.d), px(t.s1), py(t.s1), base, sopra, colFondo, PIATTO, PIATTO);
        }
      }
    });
  });
  // timpani: muri sopra i palazzi vicini più bassi
  for (const t of e.t || []) {
    for (let j = 0; j + 1 < t.length; j++) {
      const [xa, ya, ga, sa] = t[j], [xb, yb, gb, sb] = t[j + 1];
      muro(xa, ya, xb, yb, ga - zMin, gb - zMin, sa - zMin, sb - zMin, colMuro, terra, hp, 1);
    }
  }
  // tetto
  const aFalde = !!e.f;
  const colTetto = coloreTetto(e, aFalde, i);
  if (aFalde) {
    // ogni falda: [contorno, buchi...], punti [x, y, altezza sopra la gronda]
    for (const anelli of e.f) {
      const v2 = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
      const triangoli = THREE.ShapeUtils.triangulateShape(v2(anelli[0]), anelli.slice(1).map(v2));
      const tutti = anelli.flat();
      const p = (n) => [scenaX(tutti[n][0]), gronda + tutti[n][2], scenaZ(tutti[n][1])];
      for (const [a, b, c] of triangoli) triSu(p(a), p(b), p(c), colTetto);
      contaFalde++;
    }
    // sotto le falde, un fondo piano all'altezza della gronda copre eventuali fessure
    poligonoOrizzontale(e.r, gronda - 0.05, colTetto);
    // comignoli: inventati, non misurati. Uno su circa metà delle falde, al centro della falda.
    if (ST && ST.dettagli) {
      e.f.forEach((anelli, j) => {
        const a = anelli[0];
        if (a.length < 3 || caso(sm * 31 + j) > 0.5) return;
        let cx = 0, cy = 0, ch = 0;
        for (const [x, y, h] of a) { cx += x; cy += y; ch += h; }
        cx /= a.length; cy /= a.length; ch /= a.length;
        if (!dentroAnello(a.flatMap(([x, y]) => [x, y]), cx, cy)) return;
        const ang = Math.atan2(a[1][1] - a[0][1], a[1][0] - a[0][0]);
        const ux = Math.cos(ang) * 0.5, uy = Math.sin(ang) * 0.5;
        const giri = [[cx - ux + uy, cy - uy - ux], [cx + ux + uy, cy + uy - ux], [cx + ux - uy, cy + uy + ux], [cx - ux - uy, cy - uy + ux]];
        const sotto = gronda + ch - 0.8, sopra = gronda + ch + 1.3;
        const colC = new THREE.Color(caso(sm + j) < 0.6 ? '#a8664c' : '#c9bda8');
        for (let k = 0; k < 4; k++) {
          const [x0, y0] = giri[k], [x1, y1] = giri[(k + 1) % 4];
          muro(x0, y0, x1, y1, sotto, sotto, sopra, sopra, colC, terra, hp, 0);
        }
        poligonoOrizzontale([giri.flat()], sopra, new THREE.Color('#4a4048'));
        contaComignoli++;
      });
    }
  } else {
    poligonoOrizzontale(e.r, gronda, colTetto);
  }
}
gruppo = 0;
luci = 0;
await cede();

// ------------------------------------------------------------ tettoie, tende, gasometri (14/11/2026)
// Correzioni delle zone segnate dal giudice il 14/11 (ricerca/correzioni_zone_14-11.md). Forme dalla carta del Comune
// (scripts/prepara_dati.py, coperture()); altezze e pilastri sono stime, non misure. Vanno nella stessa geometria degli
// edifici (così fanno ombra), dopo di loro, senza finestre né coppi (PIATTO). Non sono nell'elenco degli edifici: i numeri
// d'ordine, e quindi i colori dei muri, restano quelli di prima.
let contaTettoie = 0, contaTettoieVecchie = 0, contaPilastri = 0, contaTende = 0, contaGasometri = 0, tettoieSaltate = 0;
{
  const S3 = (x, y, z) => [scenaX(x), z, scenaZ(y)];
  // triangolo che guarda verso d (direzione nella scena)
  const triVerso = (a, b, c, d, col) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] >= 0) tri(a, b, c, col, PIATTO, PIATTO, PIATTO);
    else tri(a, c, b, col, PIATTO, PIATTO, PIATTO);
  };
  const SU3 = [0, 1, 0];
  // piano orizzontale verso l'alto (come poligonoOrizzontale, ma senza la ghiaia dei tetti piani)
  const pianoSu = (anelli, z, col) => {
    const contorno = [], buchi = [];
    anelli.forEach((a, k) => {
      const v = [];
      for (let i = 0; i < a.length; i += 2) v.push(new THREE.Vector2(a[i], a[i + 1]));
      if (k === 0) contorno.push(...v); else buchi.push(v);
    });
    const tutti = contorno.concat(...buchi);
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(contorno, buchi)) {
      triVerso(S3(tutti[i].x, tutti[i].y, z), S3(tutti[j].x, tutti[j].y, z), S3(tutti[k].x, tutti[k].y, z), SU3, col);
    }
  };
  // pilastro quadrato di lato 2l
  const pilastro = (x, y, l, z0, z1, col) => {
    const q = [[x - l, y - l], [x + l, y - l], [x + l, y + l], [x - l, y + l]];
    for (let k = 0; k < 4; k++) pannello(q[k][0], q[k][1], q[(k + 1) % 4][0], q[(k + 1) % 4][1], z0, z1, col, PIATTO, PIATTO);
  };
  // dove un monumento fatto a mano ha preso il posto degli edifici della carta, le tettoie vicine non si disegnano:
  // il monumento ha già le sue (es. ai piedi della Torre Littoria)
  const scatole = [...nascosti].map((i) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const a of dati.edifici[i].r) for (let k = 0; k < a.length; k += 2) {
      x0 = Math.min(x0, a[k]); x1 = Math.max(x1, a[k]); y0 = Math.min(y0, a[k + 1]); y1 = Math.max(y1, a[k + 1]);
    }
    return [x0 - 3, y0 - 3, x1 + 3, y1 + 3];
  });
  const suMonumento = (a) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let k = 0; k < a.length; k += 2) { x0 = Math.min(x0, a[k]); x1 = Math.max(x1, a[k]); y0 = Math.min(y0, a[k + 1]); y1 = Math.max(y1, a[k + 1]); }
    return scatole.some((s) => x0 < s[2] && x1 > s[0] && y0 < s[3] && y1 > s[1]);
  };

  // Tettoie: tetto piano sottile su pilastri (anelli antiorari: le fasce del bordo guardano fuori)
  const colPilastro = new THREE.Color('#8a857c');
  for (const t of dati.tettoie || []) {
    if (suMonumento(t.r[0])) { tettoieSaltate++; continue; }
    const base = t.b - zMin, sopra = t.g - zMin, spessore = 0.45;
    const col = coloreTetto({ c: t.c }, false, t.s ?? 90000 + contaTettoieVecchie); // vecchi: contatore come prima; nuovi: seme loro
    const colBordo = col.clone().multiplyScalar(0.78);
    pianoSu(t.r, sopra, col);
    t.r.forEach((a, k) => {
      const n = a.length / 2;
      for (let s = 0; s < n; s++) {
        let i0 = s, i1 = (s + 1) % n;
        if (k > 0) [i0, i1] = [i1, i0]; // buchi: la fascia guarda dentro il buco
        pannello(a[2 * i0], a[2 * i0 + 1], a[2 * i1], a[2 * i1 + 1], sopra - spessore, sopra, colBordo, PIATTO, PIATTO);
      }
    });
    const l = sopra - base > 5 ? 0.35 : 0.22;
    for (const [x, y] of t.p) { pilastro(x, y, l, base, sopra - spessore, colPilastro); contaPilastri++; }
    contaTettoie++;
    if (t.s === undefined) contaTettoieVecchie++;
  }

  // Tende sui campi da tennis: muri bassi e una volta a botte che scavalca il lato corto (rettangolo: primo lato lungo)
  const colTenda = new THREE.Color('#e7e9e4'), colTendaMuro = new THREE.Color('#d6d9d3');
  for (const t of dati.tende || []) {
    const r = t.r, P = [0, 1, 2, 3].map((k) => [r[2 * k], r[2 * k + 1]]);
    const base = t.b - zMin, muro = t.g - zMin, colmo = t.h - zMin;
    for (let k = 0; k < 4; k++) pannello(P[k][0], P[k][1], P[(k + 1) % 4][0], P[(k + 1) % 4][1], base, muro, colTendaMuro, PIATTO, PIATTO);
    const N = 10;
    const lungo = (A, B, v) => [A[0] + (B[0] - A[0]) * v, A[1] + (B[1] - A[1]) * v];
    const quotaV = (v) => muro + (colmo - muro) * Math.sin(Math.PI * v);
    const cx = (P[0][0] + P[2][0]) / 2, cy = (P[0][1] + P[2][1]) / 2;
    for (let j = 0; j < N; j++) {
      const v0 = j / N, v1 = (j + 1) / N, z0 = quotaV(v0), z1 = quotaV(v1);
      const a0 = lungo(P[0], P[3], v0), a1 = lungo(P[0], P[3], v1), b0 = lungo(P[1], P[2], v0), b1 = lungo(P[1], P[2], v1);
      triVerso(S3(...a0, z0), S3(...b0, z0), S3(...b1, z1), SU3, colTenda);
      triVerso(S3(...a0, z0), S3(...b1, z1), S3(...a1, z1), SU3, colTenda);
      // le due teste (lati corti P1-P2 e P3-P0): l'arco sopra il muro, a ventaglio dal suo punto di mezzo
      for (const [A, B, m] of [[P[1], P[2], lungo(P[1], P[2], 0.5)], [P[0], P[3], lungo(P[0], P[3], 0.5)]]) {
        const p0 = lungo(A, B, v0), p1 = lungo(A, B, v1);
        const fuori = [scenaX(m[0]) - scenaX(cx), 0, scenaZ(m[1]) - scenaZ(cy)];
        triVerso(S3(...m, muro), S3(...p0, z0), S3(...p1, z1), fuori, colTendaMuro);
      }
    }
    contaTende++;
  }

  // Gasometri: vasca tonda aperta in alto (muro di 0,8 m) e traliccio d'acciaio: colonne e tre anelli
  const colVasca = new THREE.Color('#b8ae9f'), colVascaDentro = new THREE.Color('#8f877b'), colTraliccio = new THREE.Color('#5d6267');
  for (const gz of dati.gasometri || []) {
    const [cx, cy] = gz.c, R = gz.r, base = gz.b - zMin, vasca = gz.v - zMin, cima = gz.t - zMin;
    const N = 48, sp = 0.8, Rt = R + 0.6;
    const giro = (raggio, k) => [cx + raggio * Math.cos((2 * Math.PI * k) / N), cy + raggio * Math.sin((2 * Math.PI * k) / N)];
    for (let k = 0; k < N; k++) {
      const o0 = giro(R, k), o1 = giro(R, k + 1), i0 = giro(R - sp, k), i1 = giro(R - sp, k + 1);
      pannello(o0[0], o0[1], o1[0], o1[1], base, vasca, colVasca, PIATTO, PIATTO);           // fuori
      pannello(i1[0], i1[1], i0[0], i0[1], base, vasca, colVascaDentro, PIATTO, PIATTO);     // dentro
      triVerso(S3(...o0, vasca), S3(...o1, vasca), S3(...i1, vasca), SU3, colVasca);         // bordo in cima
      triVerso(S3(...o0, vasca), S3(...i1, vasca), S3(...i0, vasca), SU3, colVasca);
    }
    const colonne = Math.max(12, Math.round((2 * Math.PI * R) / 6));
    for (let k = 0; k < colonne; k++) {
      const a = (2 * Math.PI * k) / colonne;
      pilastro(cx + Rt * Math.cos(a), cy + Rt * Math.sin(a), 0.3, base, cima, colTraliccio);
    }
    for (const f of [0.34, 0.67, 1]) {
      const z = vasca + (cima - vasca) * f;
      for (let k = 0; k < N; k++) {
        const p0 = giro(Rt, k), p1 = giro(Rt, k + 1);
        pannello(p0[0], p0[1], p1[0], p1[1], z - 0.6, z, colTraliccio, PIATTO, PIATTO);
        pannello(p1[0], p1[1], p0[0], p0[1], z - 0.6, z, colTraliccio, PIATTO, PIATTO);
      }
    }
    contaGasometri++;
  }
}
console.log(`coperture (14/11): tettoie ${contaTettoie} (saltate vicino ai monumenti: ${tettoieSaltate}), pilastri ${contaPilastri}, ` +
  `tende ${contaTende}, gasometri ${contaGasometri}`);

await cede();
const geoEdifici = new THREE.BufferGeometry();
geoEdifici.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
geoEdifici.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
geoEdifici.setAttribute('facciata', new THREE.Float32BufferAttribute(F, 4));
geoEdifici.setAttribute('gruppo', new THREE.Uint16BufferAttribute(G, 1));
geoEdifici.setAttribute('luci', new THREE.Uint16BufferAttribute(LU, 1));
geoEdifici.computeVertexNormals();

const materialeEdifici = conFinestre(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
const edifici = new THREE.Mesh(geoEdifici, materialeEdifici);
edifici.castShadow = edifici.receiveShadow = true;
scena.add(edifici);

await pausa();
// ------------------------------------------------------------ ponti
// Ponte Vittorio Emanuele I (13/11/2026): lo costruisce web/mon-ponte.js; qui la sua lastra prende la quota della strada
// vera (la carta la metteva sul pendio della riva, 2,7 m più in basso) e resta nascosta dentro il ponte fatto a mano.
if (q.centro && CENTRO_A_MANO) sistemaPonte(dati.ponti, quota, zMin);
const geoPonti = [];
for (const p of dati.ponti) {
  const forma = new THREE.Shape();
  const a = p.r[0];
  const v = [];
  for (let i = 0; i < a.length; i += 2) v.push(new THREE.Vector2(a[i] + DXq, a[i + 1] + DZq));
  forma.setFromPoints(v);
  const geo = new THREE.ExtrudeGeometry(forma, { depth: 1.6, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, p.z - zMin - 1.6, 0);
  geoPonti.push(geo);
}
// Stili nuovi: sopra il ponte si vede la strada vera. Si ridipinge per ogni ponte solo il pezzo di
// suolo che gli sta sotto, senza fiume: una tela piccola, con gli stessi riempimenti del suolo.
function pianoDelPonte(p) {
  const a = p.r[0];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < a.length; i += 2) {
    x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); y0 = Math.min(y0, a[i + 1]); y1 = Math.max(y1, a[i + 1]);
  }
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.ceil((x1 - x0) * K));
  c.height = Math.max(2, Math.ceil((y1 - y0) * K));
  const t = c.getContext('2d');
  t.fillStyle = RIEMPIMENTI.strada;
  t.fillRect(0, 0, c.width, c.height);
  t.setTransform(1, 0, 0, 1, -px(x0), -py(y1));
  const SOPRA = ['strada', 'strada_pietra', 'incrocio', 'incrocio_pietra', 'piazza', 'pedonale', 'marciapiede', 'marciapiede_pietra',
    'marciapiede_raso', 'scivolo', 'salvagente', 'spartitraffico', 'sentiero', 'ciclabile', 'tram', 'tram_terra'];
  for (const tipo of SOPRA) {
    t.fillStyle = RIEMPIMENTI[tipo] || SUOLO_STILE[tipo];
    for (const r of perTipo[tipo] || []) {
      const b = r[0];
      let dentro = false;
      for (let i = 0; i < b.length && !dentro; i += 2) dentro = b[i] >= x0 - 60 && b[i] <= x1 + 60 && b[i + 1] >= y0 - 60 && b[i + 1] <= y1 + 60;
      if (dentro) { tracciaAnelli(r, t); t.fill('evenodd'); }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapNearestFilter;
  // le coordinate del coperchio del ponte sono metri dal centro dell'area: da lì al pezzo di tela
  tex.repeat.set(1 / (x1 - x0), 1 / (y1 - y0));
  tex.offset.set(-(x0 + DXq) / (x1 - x0), -(y0 + DZq) / (y1 - y0));
  return tex;
}
if (geoPonti.length) {
  geoPonti.forEach((geo, i) => {
    const fianco = stilizza(new THREE.MeshLambertMaterial({ color: '#b9ab94', flatShading: true }));
    const materiali = ST ? [stilizza(new THREE.MeshLambertMaterial({ map: pianoDelPonte(dati.ponti[i]) }), { ponte: true }), fianco] : fianco;
    const ponte = new THREE.Mesh(geo, materiali);
    ponte.castShadow = ponte.receiveShadow = true;
    scena.add(ponte);
  });
}

await cede();
// ------------------------------------------------------------ alberi
// [x, y, altezza, tipo (0 latifoglia, 1 conifera), generato (0/1)]
const latifoglie = dati.alberi.filter((a) => a[3] === 0);
const conifere = dati.alberi.filter((a) => a[3] === 1);
const VERDI = ST && ST.ricca
  ? ['#5d9440', '#4f8a3a', '#6aa34a', '#47803a', '#5a8f3c', '#7a9c3e', '#8aa642', '#3f7a42', '#6f9a36', '#558c50']
  : ['#5d9440', '#4f8a3a', '#6aa34a', '#47803a', '#5a8f3c'];
const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = new THREE.Vector3(), pp = new THREE.Vector3();
const colAlbero = new THREE.Color();

const chiome = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, TOCCO ? 0 : 1),
  stilizza(new THREE.MeshLambertMaterial({ flatShading: true }), { foglie: true }), latifoglie.length);
const tronchi = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.3, 1, 5),
  stilizza(new THREE.MeshLambertMaterial({ color: '#6b5440' })), latifoglie.length);
latifoglie.forEach(([x, y, h, , , a5], i) => {
  const r = Math.min(7, Math.max(1.8, h * 0.27));
  const zt = quota(x, y);
  qq.setFromEuler(new THREE.Euler(0, a5, 0));
  sc.set(r, r * 0.92, r);
  pp.set(scenaX(x), zt + h - r * 0.9, scenaZ(y));
  chiome.setMatrixAt(i, m4.compose(pp, qq, sc));
  colAlbero.set(VERDI[Math.floor(caso(a5) * VERDI.length)]);
  chiome.setColorAt(i, colAlbero);
  const ht = Math.max(1, h - r * 1.6);
  sc.set(1, ht, 1);
  pp.set(scenaX(x), zt + ht / 2, scenaZ(y));
  tronchi.setMatrixAt(i, m4.compose(pp, qq, sc));
});
const coni = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 6),
  stilizza(new THREE.MeshLambertMaterial({ flatShading: true }), { foglie: true }), conifere.length);
conifere.forEach(([x, y, h, , , a5], i) => {
  const r = Math.max(1.4, h * 0.2);
  qq.setFromEuler(new THREE.Euler(0, a5, 0));
  sc.set(r, h * 0.85, r);
  pp.set(scenaX(x), quota(x, y) + h * 0.15 + h * 0.425, scenaZ(y));
  coni.setMatrixAt(i, m4.compose(pp, qq, sc));
  colAlbero.set(caso(a5 + 3) < 0.5 ? '#3d6e3a' : '#365f35');
  coni.setColorAt(i, colAlbero);
});
for (const m of [chiome, tronchi, coni]) { m.castShadow = m.receiveShadow = true; scena.add(m); }

await pausa();
// ------------------------------------------------------------ piazze: pavimento, monumenti, fontane, arredi
const piazze = ST ? await aggiungiPiazze({ THREE, scena, quota, scenaX, scenaZ, dati, stilizza, dentroAnello, ret, cede }) : { aggiorna() {}, conta: {} };
if (ST && !rifatto) {
  const box = document.querySelector('#crediti details div');
  if (box) box.innerHTML += '<br>' + piazze.crediti;
}

await cede();
// ------------------------------------------------------------ strade: linee a terra e oggetti
const strade = ST
  ? await aggiungiStrade({ THREE, scena, quota, scenaX, scenaZ, dati, zMin, stilizza, mpp: metriPerPixelU, dentroAnello, caso, cede })
  : { aggiorna() {}, conta: {} };
if (ST) await aggiungiSottopassi({ THREE, scena, quota, scenaX, scenaZ, dati, stilizza, zMin }); // 13/12/2026 (web/sottopassi.js)
if (ST && ST.dettagli && !rifatto) {
  const box = document.querySelector('#crediti details div');
  if (box) box.innerHTML += '<br>Decorazione, non misure: comignoli, persiane, balconi, insegne, impianti sui tetti';
}

await cede();
// ------------------------------------------------------------ notte: lampioni, facciate illuminate, fari (web/notte.js)
// Qui si dice solo DOVE stanno le luci; il foglio delle luci si calcola quando si accende la notte.
// Per aggiungere altri lampioni (per esempio quelli di Mapillary): mappa.notte.aggiungiLampioni([[x, y], ...], { tipo: 'strada' })
// con x, y in metri dall'angolo sud-ovest; i tipi sono in TIPI_LAMPIONE (notte.js).
if (ST) {
  const luci = elencoLuci(dati);
  notte.aggiungiLampioni(luci.diStrada, { tipo: 'strada' });
  notte.aggiungiLampioni(luci.diPiazza, { tipo: 'piazza' });
  notte.aggiungiLampioni(luci.pensiline, { tipo: 'pensilina' });
  // lanterne messe a mano nei monumenti (oggi quelle del Ponte Vittorio Emanuele I): le trova monumenti.js
  notte.aggiungiLampioni(monumenti.lanterne || [], { tipo: 'lanterna' });
  // Piazza San Carlo: le facciate attorno alla piazza sono illuminate per tutta l'altezza (foto sancarlo_notturna in
  // foto/2026-11-21_notte/riferimenti). I pezzi di pavimento della piazza sono gli stessi che sceglie piazze.js.
  // (posto in metri del mondo, portato nei metri di questo quadrato)
  const [scx, scy] = daMondo(SCARTO, [362, 1100]);
  for (const a of luci.pedonali) {
    const r = a.r[0];
    let cx = 0, cy = 0;
    for (let i = 0; i < r.length; i += 2) { cx += r[i]; cy += r[i + 1]; }
    if (Math.hypot(cx / (r.length / 2) - scx, cy / (r.length / 2) - scy) < 60) notte.aggiungiFacciate(a.r, { largo: 6, forza: 0.7 });
  }
  notte.preparaFari(luoghi);
  scena.add(notte.punti);
}
misuraAncore(geoEdifici);
misuraAncore(monumenti.geometria);
await cede();
// ------------------------------------------------------------ fermate: nome e linee sotto il puntatore
// Lorenzo (17/11/2026): «citazione omessa». È un'eccezione voluta alla
// regola "si accendono solo i luoghi fatti a mano": ogni palina diventa un luogo in più (tipo "fermata", senza scheda e
// senza spillo), con lo stesso meccanismo dei monumenti: numero nell'immagine dei numeri (la "presa" di strade.js),
// riga d'oro quando è accesa, cartellino col nome. I numeri delle fermate vengono dopo quelli dei monumenti, che
// restano gli stessi di prima. Dati: strade.fermate_info (scripts/strade.py), nello stesso ordine di strade.fermate.
if (strade.presaFermate) {
  const F = dati.strade.fermate, info = dati.strade.fermate_info || [];
  const n = F.length / 4, gruppi = new Float32Array(n), m = new THREE.Matrix4(), p = new THREE.Vector3();
  // 05/12/2026: se il quadrato viene ricostruito dopo un rilascio, le sue fermate riprendono gli stessi numeri di prima
  // (q.fermateK) invece di aggiungerne di nuovi a `luoghi`: l'elenco non cresce a ogni ritorno
  q.fermateK ||= [];
  for (let i = 0; i < n; i++) {
    const f = info[i] || {};
    let k = q.fermateK[i];
    if (k === undefined) {
      k = luoghi.push({ nome: f.n || 'Fermata', tipo: 'fermata', scheda: false, codice: f.c || '', bus: f.b || [], tram: f.t || [] }) - 1;
      q.fermateK[i] = k;
      nFermate++;
    }
    gruppi[i] = k;
    strade.pezzi.paline.getMatrixAt(i, m);
    p.setFromMatrixPosition(m);
    ancoreFermate.set(k, { x: p.x, y: p.y + 3.4, z: p.z, i });
  }
  strade.presaFermate.geometry.setAttribute('gruppo', new THREE.InstancedBufferAttribute(gruppi, 1));
}
await pausa();
return { q, gruppo: gruppoScena, geoEdifici, strade, piazze, notte, monumenti, dati, contatori: { falde: contaFalde, portici: contaPortici, archi: contaArchi, comignoli: contaComignoli, triangoli: P.length / 9, nascosti: nascosti.size, pezziAggiunti } };
}

// ------------------------------------------------------------ camera e comandi
const ALTEZZA_VISTA = 420; // metri visibili in verticale con zoom 1
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 7000);
const controlli = new OrbitControls(camera, renderer.domElement);
// Vista dei giochi pixel art: una linea della griglia avanza 2 pixel e sale di 1. Il valore
// esatto è 30° sopra l'orizzonte (seno di 30° = 1/2); il vecchio valore dava circa 2,2 a 1.
// ?alto=42 cambia l'altezza della vista in gradi sopra l'orizzonte (prova del 06/11/2026).
const VISTE_ALTE = [Math.asin(2 / 3) * 180 / Math.PI, 30]; // 41,8°: 3 pixel avanti e 2 su. 30°: 2 avanti e 1 su.
let ALTO = Number(new URLSearchParams(location.search).get('alto')) || VISTE_ALTE[0];
let POLARE = ST ? Math.PI / 2 - (ALTO * Math.PI) / 180 : Math.PI / 2 - Math.atan(0.5);
controlli.zoomSpeed = ST ? 2.5 : 1;
controlli.minPolarAngle = controlli.maxPolarAngle = POLARE;
controlli.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
controlli.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
controlli.screenSpacePanning = false;
controlli.enableDamping = true;
controlli.minZoom = 0.15; controlli.maxZoom = 10;
// partenza: Piazza Castello e la Mole, guardando da sud-ovest
// L'indirizzo della pagina può dire da dove partire: ?x=1220&y=1242&h=70&zoom=2.5&giro=45
// (x, y in metri dall'angolo sud-ovest; h = altezza del punto guardato; giro in gradi)
const num = (k, d) => (parametri.has(k) && isFinite(parseFloat(parametri.get(k))) ? parseFloat(parametri.get(k)) : d);
// metri del mondo; con i monumenti a mano (centro) la partenza è tra Piazza Castello e la Mole (monumenti.js), se no Piazza Castello
const PARTENZA = CENTRO_A_MANO ? { x: 1010, y: 1310 } : { x: 1100, y: 1150 };
controlli.target.set(scenaX(num('x', PARTENZA.x)), num('h', 35), scenaZ(num('y', PARTENZA.y)));
const proporzione = contenitore.clientWidth / Math.max(1, contenitore.clientHeight);
camera.zoom = num('zoom', Math.min(1.1, Math.max(0.55, 1.1 * proporzione / 1.33)));
const giro = (num('giro', 0) * Math.PI) / 180;
const DIREZIONE_INIZIALE = new THREE.Vector3(-Math.sin(Math.PI / 4), 0, Math.cos(Math.PI / 4));
// Stili nuovi: la griglia del centro di Torino (muri a 61,5° misurati sulla carta tecnica)
// è messa a 45° rispetto a chi guarda, così le sue linee fanno gradini regolari di pixel.
if (ST) DIREZIONE_INIZIALE.applyAxisAngle(new THREE.Vector3(0, 1, 0), (-28.5 * Math.PI) / 180);
const DIREZIONE_PARTENZA = DIREZIONE_INIZIALE.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), giro);
function mettiCamera(dir) {
  const d = 3000;
  camera.position.copy(controlli.target)
    .addScaledVector(dir, d * Math.sin(POLARE)).add(new THREE.Vector3(0, d * Math.cos(POLARE), 0));
  controlli.update();
}
mettiCamera(DIREZIONE_PARTENZA);

function ruota(angolo) {
  const off = camera.position.clone().sub(controlli.target);
  off.applyAxisAngle(new THREE.Vector3(0, 1, 0), angolo);
  camera.position.copy(controlli.target).add(off);
  controlli.update();
}
const tasti = new Set();
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if ('1234'.includes(k) && k.length === 1) { pixel = Number(k); ridimensiona(); daRidisegnare = 2; }
  if (k === 'g') mettiCamera(DIREZIONE_INIZIALE);
  if (k === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey) impostaNotte(!notteAccesa()); // giorno o notte (in fondo al file)
  if (k === 't' && ST) { // vista più alta (si vedono le vie) o più bassa (si vedono le facciate)
    ALTO = ALTO > 35 ? VISTE_ALTE[1] : VISTE_ALTE[0];
    POLARE = Math.PI / 2 - (ALTO * Math.PI) / 180;
    controlli.minPolarAngle = controlli.maxPolarAngle = POLARE;
    mettiCamera(camera.position.clone().sub(controlli.target).setY(0).normalize());
    daRidisegnare = 3;
  }
  if (k === '+' || k === '=') { camera.zoom = Math.min(10, camera.zoom * 1.2); camera.updateProjectionMatrix(); }
  if (k === '-') { camera.zoom = Math.max(0.15, camera.zoom / 1.2); camera.updateProjectionMatrix(); }
  tasti.add(k);
});
addEventListener('keyup', (e) => tasti.delete(e.key.toLowerCase()));
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

function muoviConTasti(dt) {
  if (tasti.has('q')) ruota(-1.2 * dt);
  if (tasti.has('e')) ruota(1.2 * dt);
  const avanti = new THREE.Vector3().subVectors(controlli.target, camera.position).setY(0).normalize();
  const destra = new THREE.Vector3().crossVectors(avanti, new THREE.Vector3(0, 1, 0));
  const v = new THREE.Vector3();
  if (tasti.has('w') || tasti.has('arrowup')) v.add(avanti);
  if (tasti.has('s') || tasti.has('arrowdown')) v.sub(avanti);
  if (tasti.has('d') || tasti.has('arrowright')) v.add(destra);
  if (tasti.has('a') || tasti.has('arrowleft')) v.sub(destra);
  if (v.lengthSq()) {
    v.normalize().multiplyScalar(300 * dt / camera.zoom);
    camera.position.add(v); controlli.target.add(v);
  }
}

// ------------------------------------------------------------ effetto pixel art
// 1) la scena si disegna in un'immagine piccola; 2) un secondo passaggio la
// ingrandisce senza sfumare, aggiunge bordi scuri dove la profondità salta
// e riduce i toni di colore.
const bersaglioPixel = new THREE.WebGLRenderTarget(1, 1, {
  minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
  depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType),
});
// Immagine "dei numeri": stessa grandezza dell'immagine piccola, ma ogni pixel dice a
// quale luogo appartiene (rosso + 256 × verde = numero del gruppo; nero = niente).
// Serve a sapere cosa c'è sotto il puntatore e a disegnare il contorno dorato.
const bersaglioNumeri = new THREE.WebGLRenderTarget(1, 1, {
  minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
});
let numeriAggiornati = false; // l'immagine dei numeri corrisponde alla vista di adesso?
const materialeNumeri = new THREE.ShaderMaterial({
  vertexShader: /* glsl */`
    #include <common>
    attribute float gruppo;
    varying float vGruppo;
    void main() {
      vGruppo = gruppo;
      #include <begin_vertex>
      #include <project_vertex>
    }`,
  fragmentShader: /* glsl */`
    varying float vGruppo;
    void main() {
      float g = floor(vGruppo + 0.5);
      gl_FragColor = vec4(mod(g, 256.0) / 255.0, floor(g / 256.0) / 255.0, 0.0, 1.0);
    }`,
  side: THREE.DoubleSide,
});
// terreno, ponti e alberi non hanno "gruppo": per loro vale 0 (niente)
materialeNumeri.defaultAttributeValues = { gruppo: [0] };

const passaggio = new THREE.ShaderMaterial({
  uniforms: {
    tColore: { value: bersaglioPixel.texture },
    tProfondita: { value: bersaglioPixel.depthTexture },
    tNumeri: { value: bersaglioNumeri.texture },
    risoluzione: { value: new THREE.Vector2() },
    vicino: { value: camera.near }, lontano: { value: camera.far },
    soglia: { value: 2.0 },
    accesoA: { value: -1 }, accesoB: { value: -1 }, // i due luoghi accesi (sotto il puntatore, scelto)
    scartoPixel, metriPerPixel: metriPerPixelU,
    tTavolozza: { value: ST && ST.tavolozza ? creaTavolozza(ST.tavolozza) : null },
    notte: NOTTE_COMUNE.notte, tTavolozzaNotte: NOTTE_COMUNE.tTavolozzaNotte, // notte.js: 0 di giorno
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: ST ? glslFinale(ST) : /* glsl */`
    uniform sampler2D tColore, tProfondita, tNumeri;
    uniform vec2 risoluzione;
    uniform float vicino, lontano, soglia, accesoA, accesoB;
    varying vec2 vUv;
    float prof(vec2 uv) { return vicino + texture2D(tProfondita, uv).r * (lontano - vicino); }
    float acceso(vec2 uv) {
      vec4 n = texture2D(tNumeri, uv);
      float g = floor(n.r * 255.0 + 0.5) + 256.0 * floor(n.g * 255.0 + 0.5);
      return (g > 0.5 && (abs(g - accesoA) < 0.5 || abs(g - accesoB) < 0.5)) ? 1.0 : 0.0;
    }
    void main() {
      vec2 p = 1.0 / risoluzione;
      vec3 c = texture2D(tColore, vUv).rgb;
      float d = prof(vUv);
      // bordo: un vicino è molto più lontano di me -> sono il contorno di un oggetto
      float salto = 0.0;
      salto = max(salto, prof(vUv + vec2(p.x, 0.0)) - d);
      salto = max(salto, prof(vUv - vec2(p.x, 0.0)) - d);
      salto = max(salto, prof(vUv + vec2(0.0, p.y)) - d);
      salto = max(salto, prof(vUv - vec2(0.0, p.y)) - d);
      vec3 s = pow(max(c, 0.0), vec3(1.0 / 2.2));        // da lineare a schermo
      s = mix(vec3(dot(s, vec3(0.299, 0.587, 0.114))), s, 1.12); // un po' più di colore
      s = floor(s * 16.0 + 0.5) / 16.0;                  // pochi toni
      if (salto > soglia) s *= 0.42;                     // contorno scuro
      // luogo acceso: un po' più chiaro dentro, una riga d'oro tutto intorno
      if (accesoA > 0.0 || accesoB > 0.0) {
        if (acceso(vUv) > 0.5) {
          s = mix(s, vec3(1.0, 0.9, 0.62), 0.18);
        } else {
          float bordo = 0.0;
          for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++)
            bordo = max(bordo, acceso(vUv + vec2(float(i) * p.x, float(j) * p.y)));
          if (bordo > 0.5) s = vec3(1.0, 0.8, 0.27);
        }
      }
      gl_FragColor = vec4(clamp(s, 0.0, 1.0), 1.0);
    }`,
  depthTest: false, depthWrite: false,
});
const quadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), passaggio);
const scenaFinale = new THREE.Scene();
scenaFinale.background = scena.background.clone(); // l'eventuale striscia fuori dalla mappa (ridimensiona)
scenaFinale.add(quadro);
const cameraFinale = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// Pixel interi anche sul telefono (13/11/2026). Prima un pixel della mappa valeva un pixel della pagina, che sul
// telefono è fatto di 2,5-3 pixel veri dello schermo: il browser lo ingrandiva a 2, 3, 3, 2... pixel veri e i pixel
// della mappa venivano di grandezza irregolare. Ora la tela ha la grandezza esatta in pixel veri, un pixel della mappa
// vale un numero intero di pixel veri ("lato": 3 su uno schermo da 2,75), e il disegno finale riempie solo il
// riquadro che è un multiplo esatto: a destra e in basso può restare una striscia di 1-2 pixel veri, color cielo.
// Sul PC con Windows al 100% non cambia niente (1 pixel della pagina = 1 pixel vero).
// telaVera: grandezza esatta della tela in pixel veri, se il browser la dà; fattoreVicino: solo con ?vicino=a
let lato = 1, telaVera = null, fattoreVicino = 1;
const copre = [1, 1]; // quanta parte della tela (larga, alta) copre la mappa, a partire dall'angolo in alto a sinistra
const misuraMappa = () => [renderer.domElement.clientWidth * copre[0], renderer.domElement.clientHeight * copre[1]];
function ridimensiona() {
  const w = contenitore.clientWidth || innerWidth, h = contenitore.clientHeight || innerHeight;
  const dpr = window.devicePixelRatio || 1;
  // la misura esatta vale solo se torna con pagina × devicePixelRatio (Chrome che finge un telefono, come nelle prove
  // su Kaggle, la dà in pixel della pagina: senza questo controllo i pixel della mappa venivano 2,75 volte più grandi)
  const vera = telaVera && Math.abs(telaVera[0] - w * dpr) <= 2 && Math.abs(telaVera[1] - h * dpr) <= 2;
  const W = vera ? telaVera[0] : Math.round(w * dpr), H = vera ? telaVera[1] : Math.round(h * dpr);
  lato = Math.max(1, Math.round(dpr * pixel)) * fattoreVicino;
  renderer.setSize(W, H, false); // la grandezza sullo schermo la dà il foglio di stile (100%)
  const pw = Math.max(1, Math.floor(W / lato)), ph = Math.max(1, Math.floor(H / lato));
  copre[0] = (pw * lato) / W; copre[1] = (ph * lato) / H;
  renderer.setViewport(0, H - ph * lato, pw * lato, ph * lato);
  bersaglioPixel.setSize(pw, ph);
  bersaglioNumeri.setSize(pw, ph);
  numeriAggiornati = false;
  passaggio.uniforms.risoluzione.value.set(pw, ph);
  const a = pw / ph;
  Object.assign(camera, { left: -ALTEZZA_VISTA * a / 2, right: ALTEZZA_VISTA * a / 2, top: ALTEZZA_VISTA / 2, bottom: -ALTEZZA_VISTA / 2 });
  camera.updateProjectionMatrix();
}
addEventListener('resize', ridimensiona);
ridimensiona();

// Ombre (07/11/2026): la mappa delle ombre ha 4096 punti per lato. Prima copriva tutti i 2,9 km, cioè 70 cm per
// punto, e i bordi delle ombre sulle piazze venivano a dentoni. Ora copre solo quello che si guarda, più 180 m
// per le ombre lunghe dei palazzi alti: da vicino un punto vale pochi centimetri. Il centro si sposta a passi
// interi di un punto, così mentre si trascina la mappa i bordi delle ombre non tremano.
const dirSole = sole.position.clone().normalize();
scena.add(sole.target);
const SU = new THREE.Vector3(0, 1, 0);
// 11/12/2026: la mappa delle ombre si ricalcolava a ogni disegno. Il sole è fermo e i suoi punti sono fissi nella città (il centro
// va a passi interi di un punto), quindi quella già fatta vale ancora finché la vista si sposta di poco: si ricalcola solo se lo
// spostamento supera OMBRE_MARGINE (dei 180 m di margine attorno a ciò che si vede ne restano almeno 120), se cambia lo zoom (R),
// o se cambiano le cose che fanno ombra (quadrati costruiti o tolti, vista da lontano). ?ombresempre=1 torna a prima (per misure).
const OMBRE_SEMPRE = new URLSearchParams(location.search).get('ombresempre') === '1';
const OMBRE_MARGINE = 60;
let ombreFatte = null; // { chiave, centro } dell'ultima mappa delle ombre calcolata
let nOmbre = 0;        // quante volte è stata calcolata (per le misure)
renderer.shadowMap.autoUpdate = OMBRE_SEMPRE;
function adattaOmbre(metriPerPixel) {
  if (!ST) return;
  const w = bersaglioPixel.width * metriPerPixel, h = bersaglioPixel.height * metriPerPixel;
  const R = Math.min(LATO_OMBRE, Math.hypot(w / 2, h / 2 / Math.sin((ALTO * Math.PI) / 180)) + 180);
  const passo = (2 * R) / sole.shadow.mapSize.x;
  const avanti = dirSole.clone().negate();
  const destra = new THREE.Vector3().crossVectors(avanti, SU).normalize(), su = new THREE.Vector3().crossVectors(destra, avanti);
  const c = controlli.target;
  const centro = c.clone()
    .addScaledVector(destra, Math.round(c.dot(destra) / passo) * passo - c.dot(destra))
    .addScaledVector(su, Math.round(c.dot(su) / passo) * passo - c.dot(su));
  if (!OMBRE_SEMPRE) {
    const lont = vistaLontana();
    // da lontano niente fa ombra (i quadrati veri sono nascosti): basta una mappa vuota, finché non cambia qualcosa
    const chiave = [R, metriPerPixel, costruiti.length, nRilasciati, lont, costruiti.filter((c) => c.gruppo.visible).length].join('|');
    if (ombreFatte && ombreFatte.chiave === chiave) {
      if (lont) return;
      const d = centro.clone().sub(ombreFatte.centro), margine = Math.min(OMBRE_MARGINE, R * 0.12);
      if (Math.abs(d.dot(destra)) <= margine && Math.abs(d.dot(su)) <= margine) return;
    }
    ombreFatte = { chiave, centro: centro.clone() };
    renderer.shadowMap.needsUpdate = true;
    nOmbre++;
  }
  sole.target.position.copy(centro);
  sole.target.updateMatrixWorld();
  sole.position.copy(centro).addScaledVector(dirSole, 1500);
  Object.assign(sole.shadow.camera, { left: -R, right: R, top: R, bottom: -R });
  sole.shadow.camera.updateProjectionMatrix();
}

// La camera si sposta solo a passi di un pixel della mappa: così i bordi non "tremano".
const destraCam = new THREE.Vector3(), suCam = new THREE.Vector3();
function scattaAPixel() {
  const metriPerPixel = ALTEZZA_VISTA / camera.zoom / bersaglioPixel.height;
  camera.updateMatrixWorld();
  destraCam.setFromMatrixColumn(camera.matrixWorld, 0);
  suCam.setFromMatrixColumn(camera.matrixWorld, 1);
  const dx = camera.position.dot(destraCam), dy = camera.position.dot(suCam);
  const correzione = new THREE.Vector3()
    .addScaledVector(destraCam, Math.round(dx / metriPerPixel) * metriPerPixel - dx)
    .addScaledVector(suCam, Math.round(dy / metriPerPixel) * metriPerPixel - dy);
  passaggio.uniforms.soglia.value = Math.max(1.5, metriPerPixel * 3.5);
  metriPerPixelU.value = metriPerPixel;
  for (const c of costruiti) { c.strade.aggiorna(metriPerPixel); c.piazze.aggiorna(metriPerPixel); }
  adattaOmbre(metriPerPixel);
  scartoPixel.value.set(Math.round(dx / metriPerPixel), Math.round(dy / metriPerPixel));
  return correzione;
}

// esegue "fai" con la camera spostata sul passo di pixel più vicino, poi la rimette
function conCameraAPixel(fai) {
  // Stili nuovi: lo zoom disegnato va a scatti fissi (ogni scatto ingrandisce di 1,41 volte),
  // così un metro vale sempre gli stessi pixel e il disegno delle finestre non "balla".
  const zoomVero = camera.zoom;
  if (ST) {
    const metri = ALTEZZA_VISTA / zoomVero / bersaglioPixel.height;
    camera.zoom = ALTEZZA_VISTA / (2 ** (Math.round(Math.log2(metri) * 2) / 2)) / bersaglioPixel.height;
    camera.updateProjectionMatrix();
  }
  const corr = scattaAPixel();
  camera.position.add(corr);
  camera.updateMatrixWorld();
  fai();
  camera.position.sub(corr);
  camera.updateMatrixWorld();
  if (ST) {
    camera.zoom = zoomVero;
    camera.updateProjectionMatrix();
  }
}

// ------------------------------------------------------------ luoghi: puntatore, nome, scheda
// Chi fa cosa:
// 1) quando il mouse si muove (o un dito tocca), la mappa ridisegna di nascosto la scena
//    nell'"immagine dei numeri" e legge il pixel sotto il puntatore: quello è il luogo;
// 2) il luogo sotto il mouse ("sopra") e quello cliccato ("scelto") si accendono: il
//    secondo passaggio disegna la riga d'oro dove l'immagine dei numeri cambia;
// 3) il cartellino col nome si appende sopra il luogo; la "i" apre la scheda.
const ancore = new Map(); // luogo -> riquadro dei suoi vertici, per appendere il cartellino
function misuraAncore(geo) {
  if (!geo || !geo.attributes.gruppo) return;
  const p = geo.attributes.position, gr = geo.attributes.gruppo;
  for (let i = 0; i < p.count; i++) {
    const k = gr.getX(i);
    if (!k) continue;
    let a = ancore.get(k);
    if (!a) ancore.set(k, (a = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, y: -Infinity }));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (x < a.x0) a.x0 = x;
    if (x > a.x1) a.x1 = x;
    if (z < a.z0) a.z0 = z;
    if (z > a.z1) a.z1 = z;
    if (y > a.y) a.y = y;
  }
}
function disegnaNumeri() {
  const sfondo = scena.background, ombre = renderer.shadowMap.autoUpdate, daRifare = renderer.shadowMap.needsUpdate;
  scena.background = null;               // sfondo nero = niente
  scena.overrideMaterial = materialeNumeri;
  const lontanoVisto = gruppoLontano.visible;
  gruppoLontano.visible = false;         // i quadrati lontani non sono luoghi
  renderer.shadowMap.autoUpdate = false; // qui le ombre non servono: non si ricalcolano
  renderer.shadowMap.needsUpdate = false;
  // la presa delle fermate c'è solo qui, e solo quando le paline si vedono (17/11/2026, strade.js)
  // i puntini dei lampioni non sono luoghi: qui non si disegnano
  const puntiniNotte = costruiti.map((c) => (c.notte ? c.notte.punti.visible : false));
  costruiti.forEach((c) => {
    if (c.strade.presaFermate) c.strade.presaFermate.visible = c.strade.pezzi.paline.visible;
    if (c.notte) c.notte.punti.visible = false;
  });
  renderer.setRenderTarget(bersaglioNumeri);
  renderer.render(scena, camera);
  renderer.setRenderTarget(null);
  costruiti.forEach((c, i) => {
    if (c.notte) c.notte.punti.visible = puntiniNotte[i];
    if (c.strade.presaFermate) c.strade.presaFermate.visible = false;
  });
  scena.overrideMaterial = null;
  gruppoLontano.visible = lontanoVisto;
  scena.background = sfondo;
  renderer.shadowMap.autoUpdate = ombre;
  renderer.shadowMap.needsUpdate = daRifare;
  numeriAggiornati = true;
}
const letto = new Uint8Array(4);
function luogoSotto(cx, cy) {
  const r = renderer.domElement.getBoundingClientRect();
  const u = (cx - r.left) / (r.width * copre[0]), v = (cy - r.top) / (r.height * copre[1]);
  if (!(u >= 0 && u < 1 && v >= 0 && v < 1)) return 0;
  if (!numeriAggiornati) conCameraAPixel(disegnaNumeri);
  const x = Math.min(bersaglioNumeri.width - 1, Math.floor(u * bersaglioNumeri.width));
  const y = Math.min(bersaglioNumeri.height - 1, Math.floor((1 - v) * bersaglioNumeri.height));
  renderer.readRenderTargetPixels(bersaglioNumeri, x, y, 1, 1, letto);
  const k = letto[0] + 256 * letto[1];
  return k < luoghi.length ? k : 0;
}
// Fermate (17/11/2026): la palina è piccola, quindi se sotto il puntatore non c'è niente si guarda anche un po' attorno
// (circa 7 pixel della pagina) nell'immagine dei numeri: se lì c'è una fermata visibile, vale quella. I monumenti
// restano come prima: se il puntatore è su un monumento vince il monumento.
const lettoAttorno = new Uint8Array(4 * 31 * 31);
function fermataVicina(cx, cy) {
  if (!palineVisibili()) return 0;
  const r = renderer.domElement.getBoundingClientRect();
  const u = (cx - r.left) / (r.width * copre[0]), v = (cy - r.top) / (r.height * copre[1]);
  if (!(u >= 0 && u < 1 && v >= 0 && v < 1)) return 0;
  if (!numeriAggiornati) conCameraAPixel(disegnaNumeri);
  const W = bersaglioNumeri.width, H = bersaglioNumeri.height;
  const R = Math.min(15, Math.max(1, Math.round(7 / ((r.width * copre[0]) / W))));
  const x = Math.min(W - 1, Math.floor(u * W)), y = Math.min(H - 1, Math.floor((1 - v) * H));
  const x0 = Math.max(0, x - R), y0 = Math.max(0, y - R), w = Math.min(W, x + R + 1) - x0, h = Math.min(H, y + R + 1) - y0;
  renderer.readRenderTargetPixels(bersaglioNumeri, x0, y0, w, h, lettoAttorno);
  let meglio = 0, dMin = Infinity;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const o = 4 * (j * w + i), k = lettoAttorno[o] + 256 * lettoAttorno[o + 1];
      if (!k || k >= luoghi.length || luoghi[k].tipo !== 'fermata') continue;
      const d = (x0 + i - x) ** 2 + (y0 + j - y) ** 2;
      if (d < dMin) { dMin = d; meglio = k; }
    }
  }
  return meglio;
}
const cosaSotto = (cx, cy) => luogoSotto(cx, cy) || fermataVicina(cx, cy);

const etichetta = document.getElementById('etichetta');
const nomeEtichetta = etichetta.querySelector('.nome');
const bottoneInfo = etichetta.querySelector('.info');
const suggerimento = document.getElementById('suggerimento');
const scheda = document.getElementById('scheda');
let sopra = 0, scelto = 0, schedaAperta = 0;
let puntatore = null, puntatoreMosso = false;

// Il cartellino va al luogo scelto (cliccato); se non ce n'è, a quello sotto il mouse.
// Se uno è scelto e il mouse è su un altro, il nome dell'altro compare accanto al mouse.
function aggiornaAccesi() {
  passaggio.uniforms.accesoA.value = sopra || -1;
  passaggio.uniforms.accesoB.value = scelto || -1;
  renderer.domElement.style.cursor = sopra ? 'pointer' : '';
  const k = scelto || sopra;
  etichetta.hidden = !k;
  if (k) {
    etichetta.dataset.luogo = k;
    const l = luoghi[k];
    etichetta.classList.toggle('fermata', l.tipo === 'fermata');
    if (l.tipo === 'fermata') {
      // nome della fermata e linee, divise in bus e tram (testi messi qui, mai HTML preso dai dati)
      const righe = [];
      for (const [mezzo, linee] of [['Tram', l.tram], ['Bus', l.bus]]) {
        if (!linee.length) continue;
        const d = document.createElement('div');
        d.className = 'linee';
        const b = document.createElement('b');
        b.textContent = mezzo + ' ';
        d.append(b, linee.join(' · '));
        righe.push(d);
      }
      nomeEtichetta.replaceChildren(l.nome, ...righe);
    } else {
      nomeEtichetta.textContent = l.nome;
    }
    bottoneInfo.hidden = !l.scheda;
  }
  const altro = scelto && sopra && sopra !== scelto;
  suggerimento.hidden = !altro;
  if (altro) suggerimento.textContent = luoghi[sopra].nome;
  daRidisegnare = Math.max(daRidisegnare, 1);
}
const punto = new THREE.Vector3();
function posizionaCartellini() {
  const kf = Number(etichetta.dataset.luogo);
  if (!etichetta.hidden && ancoreFermate.has(kf)) {
    posizionaCartellinoFermata(kf);
  } else if (!etichetta.hidden) {
    etichetta.style.transform = ''; // quello del foglio di stile: sopra il punto
    const a = ancoraDi(Number(etichetta.dataset.luogo));
    let visibile = false;
    if (a) {
      punto.set((a.x0 + a.x1) / 2, a.y + 2, (a.z0 + a.z1) / 2).project(camera);
      const [w, h] = misuraMappa();
      let x = ((punto.x + 1) / 2) * w, y = ((1 - punto.y) / 2) * h;
      visibile = x > 0 && x < w && y < h;
      // il cartellino resta dentro lo schermo (una cima molto alta può uscire in alto)
      const lw = etichetta.offsetWidth, lh = etichetta.offsetHeight;
      x = Math.min(w - lw / 2 - 4, Math.max(lw / 2 + 4, x));
      // ...e non copre il riquadro del titolo in alto a sinistra
      const titolo = document.getElementById('titolo')?.getBoundingClientRect();
      const sottoTitolo = titolo && x - lw / 2 < titolo.right ? titolo.bottom : 0;
      // se sul luogo c'è la "i" gialla, il cartellino si mette sopra di lei
      const segno = segni.get(Number(etichetta.dataset.luogo));
      if (segno && !segno.hidden) y -= PUNTA_SEGNO[1] + 2;
      y = Math.max(sottoTitolo + lh + 10, y);
      etichetta.style.left = Math.round(x) + 'px';
      etichetta.style.top = Math.round(y) + 'px';
    }
    etichetta.style.visibility = visibile ? 'visible' : 'hidden';
  }
  if (!suggerimento.hidden && puntatore) {
    suggerimento.style.left = puntatore[0] + 14 + 'px';
    suggerimento.style.top = puntatore[1] + 14 + 'px';
  }
}

// Cartellino di una fermata (17/11/2026): sopra la palina se c'è posto; se lì coprirebbe uno spillo "i" giallo, sotto,
// a destra o a sinistra; altrimenti dove ne copre meno. Si nasconde quando le paline non si vedono (da lontano).
function posizionaCartellinoFermata(k) {
  const a = ancoreFermate.get(k);
  const [w, h] = misuraMappa();
  punto.set(a.x, a.y, a.z).project(camera);
  const x = ((punto.x + 1) / 2) * w, y = ((1 - punto.y) / 2) * h;
  const visibile = palineVisibili() && x > 0 && x < w && y > 0 && y < h;
  etichetta.style.visibility = visibile ? 'visible' : 'hidden';
  if (!visibile) return;
  etichetta.style.transform = 'none';
  const lw = etichetta.offsetWidth, lh = etichetta.offsetHeight;
  const titolo = document.getElementById('titolo')?.getBoundingClientRect();
  const spilli = [...segni.values()].filter((b) => !b.hidden).map((b) => b.getBoundingClientRect());
  const posti = [[x - lw / 2, y - lh - 8], [x - lw / 2, y + 10], [x + 12, y - lh / 2], [x - lw - 12, y - lh / 2]];
  let meglio = null;
  for (const [px, py] of posti) {
    const L = Math.min(w - lw - 4, Math.max(4, px)), T = Math.min(h - lh - 4, Math.max(4, py));
    const sotto = (r) => Math.max(0, Math.min(L + lw, r.right) - Math.max(L, r.left)) * Math.max(0, Math.min(T + lh, r.bottom) - Math.max(T, r.top));
    const coperto = spilli.reduce((s, r) => s + sotto(r), 0) + (titolo ? sotto(titolo) : 0);
    if (!meglio || coperto < meglio[2]) meglio = [L, T, coperto];
    if (!coperto) break;
  }
  etichetta.style.left = Math.round(meglio[0]) + 'px';
  etichetta.style.top = Math.round(meglio[1]) + 'px';
}

function scegli(k) {
  if (k && k === scelto) { apriScheda(k); return; } // secondo clic sullo stesso: scheda
  scelto = k;
  if (schedaAperta) { if (k && luoghi[k].scheda) apriScheda(k); else chiudiScheda(); }
  aggiornaAccesi();
}
function apriScheda(k) {
  const s = luoghi[k];
  if (!s || !s.scheda) return;
  const el = (tag, classe, testo) => {
    const x = document.createElement(tag);
    if (classe) x.className = classe;
    if (testo) x.textContent = testo;
    return x;
  };
  const chiudi = el('button', 'chiudi', '×');
  chiudi.setAttribute('aria-label', tr('Chiudi la scheda', 'Close the card'));
  chiudi.addEventListener('click', chiudiScheda);
  scheda.replaceChildren(chiudi, el('h2', '', s.nome));
  const sotto = [s.tipo, s.anni, s.autori].filter(Boolean).join(' · ');
  if (sotto) scheda.append(el('div', 'sotto', sotto));
  if (!IN_ITALIANO()) scheda.append(el('div', 'sotto', 'This card is in Italian for now.'));
  if (s.testo) scheda.append(el('p', '', s.testo));
  if (s.curiosita) {
    const p = el('p', 'curiosita');
    p.append(el('b', '', tr('Lo sapevi? ', 'Did you know? ')), document.createTextNode(s.curiosita));
    scheda.append(p);
  }
  const fonti = (s.fonti || []).filter((f) => /^https?:\/\//.test(f.url || ''));
  if (fonti.length) {
    const f = el('div', 'fonti', tr('Fonti: ', 'Sources: '));
    fonti.forEach((x, i) => {
      if (i) f.append(' · ');
      const a = el('a', '', x.titolo || x.url);
      a.href = x.url; a.target = '_blank'; a.rel = 'noopener';
      f.append(a);
    });
    scheda.append(f);
  }
  scheda.hidden = false;
  scheda.scrollTop = 0;
  schedaAperta = k;
}
addEventListener('lingua', () => { if (schedaAperta) apriScheda(schedaAperta); });
function chiudiScheda() { scheda.hidden = true; schedaAperta = 0; }
bottoneInfo.addEventListener('click', () => apriScheda(Number(etichetta.dataset.luogo)));
addEventListener('keydown', (e) => { if (e.key === 'Escape') { chiudiScheda(); scegli(0); } });

// ------------------------------------------------------------ "i" gialle sopra i monumenti
// Lorenzo (11/11/2026): «citazione omessa». Uno spillo giallo con la "i", disegnato a pixel, sopra ogni luogo fatto a mano; resta della
// stessa grandezza a ogni zoom. Passandoci sopra il luogo si accende, con un clic si apre la scheda.
// Se due spilli si accavallano resta quello del monumento più alto (zoomando ricompare l'altro).
// ?segni=0 li toglie (serve alle foto del giudice, che le confronta con la foto aerea).
const DISEGNO_SEGNO = [ // k bordo, y giallo, h luce, d ombra; 12 x 14 pixel, la punta in basso
  '....kkkk....',
  '..kkhhyykk..',
  '.khhykkyyyk.',
  '.khyykkyyyk.',
  'khyyyyyyyydk',
  'khyykkkyyydk',
  'kyyyykkyyydk',
  'kyyyykkyyydk',
  '.kyyykkyydk.',
  '.kyykkkkydk.',
  '..kyyyyydk..',
  '...kyyddk...',
  '....kddk....',
  '.....kk.....',
];
const COLORI_SEGNO = { k: '#1c1e26', y: '#ffd27a', h: '#fff0c2', d: '#d9a441' };
const SCALA_SEGNO = 2;
const PUNTA_SEGNO = [6 * SCALA_SEGNO, 14 * SCALA_SEGNO]; // dove sta la punta, dall'angolo in alto a sinistra
const segni = new Map(); // luogo -> bottone
const immagineSegno = (() => {
  const c = document.createElement('canvas');
  c.width = 13; c.height = 15; // un pixel in più per l'ombra
  const g = c.getContext('2d');
  const dipingi = (spostamento, colore) => DISEGNO_SEGNO.forEach((riga, y) => [...riga].forEach((ch, x) => {
    if (ch === '.') return;
    g.fillStyle = colore || COLORI_SEGNO[ch];
    g.fillRect(x + spostamento, y + spostamento, 1, 1);
  }));
  dipingi(1, 'rgba(0, 0, 0, .35)'); // ombra in basso a destra, come i riquadri della pagina
  dipingi(0);
  return c.toDataURL();
})();
// 11/12/2026 (Lorenzo: «citazione omessa»): la posizione di ogni spillo è scritta in
// web/spilli-dati.js, così c'è anche se il suo quadrato non è costruito. Vale quella scritta; un monumento nuovo che non c'è
// ancora ha lo spillo quando il suo quadrato si costruisce, come prima.
const ancoreFisse = new Map(); // luogo -> riquadro di un punto solo, come quelli di `ancore`
const ancoraDi = (k) => ancoreFisse.get(k) || ancore.get(k);
if (!SENZA_A_MANO) for (const [nome, E, N, alt] of SPILLI) {
  const x = scenaX(E - ORIGINE_MONDO[0]), z = scenaZ(N - ORIGINE_MONDO[1]);
  ancoreFisse.set(gruppoDi(nome), { x0: x, x1: x, z0: z, z1: z, y: alt - zMin - 2 });
}
// gli spilli stanno in uno strato loro, sopra la mappa e sotto i riquadri della pagina (titolo, scheda, fonti)
const stratoSegni = document.createElement('div');
stratoSegni.id = 'spilli';
renderer.domElement.parentElement.after(stratoSegni);
// uno spillo per ogni luogo che non l'ha ancora (si richiama a ogni quadrato costruito)
function creaSegni() {
  if (parametri.get('segni') === '0') return;
  for (const k of [...ancoreFisse.keys(), ...ancore.keys()]) {
    if (segni.has(k)) continue;
    const l = luoghi[k];
    if (!l) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'segno';
    b.hidden = true;
    b.style.backgroundImage = `url(${immagineSegno})`;
    b.setAttribute('aria-label', l.scheda ? `${l.nome}: ${tr('scheda', 'card')}` : l.nome);
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && sopra !== k) { sopra = k; aggiornaAccesi(); } });
    b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && sopra === k) { sopra = 0; aggiornaAccesi(); } });
    b.addEventListener('click', () => {
      scelto = k;
      if (l.scheda) apriScheda(k); else chiudiScheda();
      aggiornaAccesi();
    });
    // la rotella sopra uno spillo zooma lo stesso la mappa
    b.addEventListener('wheel', (e) => { e.preventDefault(); renderer.domElement.dispatchEvent(new WheelEvent('wheel', e)); }, { passive: false });
    stratoSegni.append(b);
    segni.set(k, b);
  }
}
// ------------------------------------------------------------ nomi dei quartieri (17/12/2026)
// Lorenzo: «citazione omessa». I 34 quartieri del Comune (web/quartieri-dati.js, da scripts/quartieri.py):
// un cartello a pixel appeso a un filo, ALTO_QUARTIERE metri sopra il punto più interno del quartiere, sempre dritto
// verso lo schermo. Compaiono allontanando lo zoom (da Q_INIZIO, pieni da Q_PIENO in giù). Se due si coprono resta il
// quartiere più grande. Non prendono clic: sotto la mappa si trascina come prima. ?quartieri=0 (o ?segni=0) li toglie.
const ALTO_QUARTIERE = 320; // metri sopra il terreno
const Q_INIZIO = 0.8, Q_PIENO = 0.55; // zoom: sotto Q_INIZIO cominciano a comparire, sotto Q_PIENO si vedono del tutto
const stratoQuartieri = document.createElement('div');
stratoQuartieri.id = 'quartieri';
stratoQuartieri.setAttribute('aria-hidden', 'true');
stratoSegni.after(stratoQuartieri); // sopra gli spilli (non prendono clic: il clic arriva allo spillo sotto), sotto i riquadri
const quartieri = (parametri.get('quartieri') === '0' || parametri.get('segni') === '0') ? [] : QUARTIERI
  .map(([nome, E, N, quota, area, numero], i) => {
    const el = document.createElement('div');
    el.className = 'quartiere';
    el.innerHTML = '<div class="galleggia"><div class="cartello"><span class="numero"></span><span class="nome"></span></div></div>'
      + '<div class="filo"></div><div class="piede"></div>';
    el.querySelector('.numero').textContent = String(numero).padStart(2, '0');
    el.querySelector('.nome').textContent = nome;
    el.style.setProperty('--ritardo', `${-((i * 0.37) % 3.4).toFixed(2)}s`); // non ondeggiano tutti insieme
    el.hidden = true;
    stratoQuartieri.append(el);
    const x = scenaX(E - ORIGINE_MONDO[0]), z = scenaZ(N - ORIGINE_MONDO[1]);
    return { el, filo: el.querySelector('.filo'), cartello: el.querySelector('.cartello'), x, z, y: quota - zMin, area, l: 0, a: 0, a0: { x0: x, x1: x, z0: z, z1: z } };
  })
  .sort((a, b) => b.area - a.area);
// la larghezza dei cartelli si misura di nuovo quando arriva il carattere a pixel (prima la pagina usa un altro carattere)
if (document.fonts) document.fonts.ready.then(() => { for (const q of quartieri) q.l = 0; daRidisegnare = Math.max(daRidisegnare, 1); });
function posizionaQuartieri() {
  if (!quartieri.length) return;
  const zoom = camera.zoom;
  const forza = Math.max(0, Math.min(1, (Q_INIZIO - zoom) / (Q_INIZIO - Q_PIENO)));
  stratoQuartieri.style.opacity = forza;
  if (forza <= 0) { for (const q of quartieri) q.el.hidden = true; return; }
  const [w, h] = misuraMappa();
  const messi = []; // riquadri dei cartelli già messi: [sinistra, alto, destra, basso]
  for (const q of quartieri) {
    punto.set(q.x, q.y, q.z).project(camera);
    const xs = ((punto.x + 1) / 2) * w, ys = ((1 - punto.y) / 2) * h;
    punto.set(q.x, q.y + ALTO_QUARTIERE, q.z).project(camera);
    const ya = ((1 - punto.y) / 2) * h;
    const filo = Math.max(44, Math.min(120, ys - ya)); // pixel tra il cartello e il terreno
    let vedo = xs > -60 && xs < w + 60 && ys > 0 && ys < h + 20 && conSuolo(q.a0);
    if (vedo && !q.l) { q.el.hidden = false; q.l = q.cartello.offsetWidth; q.a = q.cartello.offsetHeight; }
    const sx = xs - q.l / 2, sy = ys - filo - 6 - q.a;
    if (vedo) vedo = sx > 4 && sx + q.l < w - 4 && sy > 4; // il cartello intero dentro lo schermo
    if (vedo) vedo = !messi.some(([a, b, c, d]) => sx < c + 6 && sx + q.l > a - 6 && sy < d + 4 && sy + q.a > b - 4);
    q.el.hidden = !vedo;
    if (!vedo) continue;
    messi.push([sx, sy, sx + q.l, sy + q.a]);
    q.el.style.transform = `translate(${Math.round(xs)}px, ${Math.round(ys)}px)`;
    q.filo.style.height = `${Math.round(filo)}px`;
    q.el.style.setProperty('--sopra', `${Math.round(filo) + 6}px`);
  }
}

// (le fermate si collegano ai luoghi dentro costruisciQuadrato)
const ancoreFermate = new Map(); // luogo -> punto in cima alla palina (coordinate della scena)
let nFermate = 0;

// ------------------------------------------------------------ i quadrati costruiti e il caricamento quando serve (23/11/2026)
// Il centro (e i quadrati "iniziali") si costruiscono prima del primo disegno. Gli altri si scaricano quando la vista si
// avvicina (margine 600 m oltre quello che si vede) e si costruiscono quando è a 150 m: uno alla volta, a pezzi
// (costruisciQuadrato lascia respirare la pagina tra una parte e l'altra). Un quadrato si costruisce solo dopo che sono
// scaricati anche i suoi vicini: l'altezza del terreno e la luce sul bordo vengono dal mondo intero, così sulla giuntura
// non c'è salto. Quando ne arriva uno, i lampioni e i portici di quelli accanto gli prestano la luce (notte).
const costruiti = [];
let notteAccesaOra = false;
const notteAccesa = () => notteAccesaOra;
const palineVisibili = () => costruiti.some((c) => c.strade.pezzi && c.strade.pezzi.paline && c.strade.pezzi.paline.visible);
const creaLutNotte = () => creaTavolozza(tavolozzaNotte(ST.tavolozza || [], ST.saturazione));

// dove stanno le luci di un quadrato (metri suoi): lampioni di strada (la luce in fondo al braccio), candelabri nelle piazze e
// zone pedonali (dedotto: nelle foto di Piazza San Carlo, Piazza Vittorio e Piazza Castello sono così; la mappa non sa il tipo
// di ogni lampione), pensiline delle fermate
function elencoLuci(d) {
  const SN = d.strade;
  const pedonali = d.suolo.filter((a) => a.t === 'piazza' || a.t === 'pedonale');
  // 12/12/2026: un punto fuori dal riquadro di un contorno non può stare dentro: si salta il controllo lungo (stesso risultato)
  const riquadri = pedonali.map((a) => { const o = a.r[0]; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i < o.length; i += 2) { if (o[i] < x0) x0 = o[i]; if (o[i] > x1) x1 = o[i]; if (o[i + 1] < y0) y0 = o[i + 1]; if (o[i + 1] > y1) y1 = o[i + 1]; } return [x0, y0, x1, y1]; });
  const diStrada = [], diPiazza = [];
  for (let i = 0; i + 1 < SN.lampioni.length; i += 2) {
    const x = SN.lampioni[i], y = SN.lampioni[i + 1], ang = caso(SN.lampioni_s[i / 2]) * 6.28;
    if (pedonali.some((a, k) => x >= riquadri[k][0] && x <= riquadri[k][2] && y >= riquadri[k][1] && y <= riquadri[k][3] && dentroAnello(a.r[0], x, y))) diPiazza.push([x, y]);
    else diStrada.push([x + 1.2 * Math.cos(ang), y + 1.2 * Math.sin(ang)]);
  }
  // lanterne a muro (24/11/2026, strade.lampioni_muro = terne x, y, ang): la luce sta in fondo al braccio, 0,8 m fuori dal muro
  const muro = SN.lampioni_muro || [];
  for (let i = 0; i + 2 < muro.length; i += 3) diStrada.push([muro[i] + 0.8 * Math.cos(muro[i + 2]), muro[i + 1] + 0.8 * Math.sin(muro[i + 2])]);
  // pensiline delle fermate: una luce bianca debole, così la fermata si trova anche al buio
  const pensiline = [];
  for (let i = 0; i + 5 < (SN.pensiline || []).length; i += 6) pensiline.push([SN.pensiline[i], SN.pensiline[i + 1]]);
  return { diStrada, diPiazza, pensiline, pedonali };
}
// i lampioni e i portici di due quadrati vicini si illuminano a vicenda sul bordo
async function collegaVicini(r) { // 12/12/2026: async, una fetta per coppia di vicini
  if (!ST) return;
  for (const n of [...costruiti]) {
    if (n === r || !vicinoDi(r.q, n.q, 20)) continue;
    for (const [da, a] of [[n, r], [r, n]]) {
      await cede();
      // 05/12/2026: ogni quadrato ricorda da chi ha già preso le luci in prestito. Un quadrato rilasciato e poi ricostruito
      // non le riprende due volte ai vicini che le hanno ancora (il vicino tiene i suoi prestiti anche quando l'altro è rilasciato:
      // sul bordo la luce resta com'era); il quadrato ricostruito parte da zero e le prende di nuovo.
      a.prestiti ||= new Set();
      if (a.prestiti.has(da.q.id)) continue;
      a.prestiti.add(da.q.id);
      const dx = da.q.sx - a.q.sx, dy = da.q.sy - a.q.sy, luci = (da.luciElenco ||= elencoLuci(da.dati)); // 12/12/2026: l'elenco di un quadrato si fa una volta sola
      const sposta = (lista) => lista.map(([x, y]) => [x + dx, y + dy]);
      a.notte.aggiungiLampioni(sposta(luci.diStrada), { tipo: 'strada', soloAlone: true });
      a.notte.aggiungiLampioni(sposta(luci.diPiazza), { tipo: 'piazza', soloAlone: true });
      a.notte.aggiungiLampioni(sposta(luci.pensiline), { tipo: 'pensilina', soloAlone: true });
      const L = a.dati.lato, m = 16;
      a.notte.aggiungiPorticiVicini(da.dati.portici.map((p) => p.map((anello) => anello.map((v, i) => v + (i % 2 ? dy : dx))))
        .filter((p) => { const o = p[0]; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i < o.length; i += 2) { x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); y0 = Math.min(y0, o[i + 1]); y1 = Math.max(y1, o[i + 1]); } return x1 > -m && x0 < L + m && y1 > -m && y0 < L + m; }));
    }
  }
}
// quante volte ridisegnare ancora la scena; dichiarata qui perché aggiungiQuadrato (subito sotto) la usa già al primo caricamento
let daRidisegnare = 3;
const respiro = () => Promise.race([new Promise((r) => requestAnimationFrame(r)), new Promise((r) => setTimeout(r, 60))]);
cedeAttivo = true;
// 12/12/2026 (fluidita): le texture del quadrato (la tela del suolo da 4096 x 4096, i fogli delle luci) salgono alla scheda video
// una alla volta, una fetta per volta, prima che il quadrato entri in scena: da sole, al primo disegno, fermavano tutto per
// un attimo. Stessa texture, stesso caricamento (`initTexture` fa quello che farebbe il primo disegno).
async function preparaTexture(r) {
  const viste = new Set();
  const nota = (t) => { if (t && t.isTexture && t !== NOTTE_COMUNE.tTavolozzaNotte.value) viste.add(t); };
  r.gruppo.traverse((o) => {
    for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
      for (const v of Object.values(m)) nota(v);
      if (m.uniforms) for (const u of Object.values(m.uniforms)) nota(u && u.value);
    }
  });
  if (r.notte && r.notte.uniformi) for (const u of Object.values(r.notte.uniformi)) nota(u && u.value);
  for (const t of viste) {
    renderer.initTexture(t);
    await cede();
  }
}
async function aggiungiQuadrato(q) {
  await scarica(q);
  costruzioneInCorso = true;
  try { await aggiungiQuadratoDopoScarico(q); } finally {
    costruzioneInCorso = false;
    for (const ok of attesaCostruzione.splice(0)) ok();
  }
}
async function aggiungiQuadratoDopoScarico(q) {
  const r = await costruisciQuadrato(q);
  if (FETTA_MS > 0) { if (parametri.get('senzatex') !== '1') await preparaTexture(r); await collegaVicini(r); }
  scena.add(r.gruppo);
  costruiti.push(r);
  q.costruito = true;
  q.costruitoPrima = true; // vedi `rifatto` in costruisciQuadrato
  luoghiDi(r); // quali luoghi (monumenti) porta: serve al rilascio
  creaSegni();
  if (FETTA_MS <= 0) await collegaVicini(r);
  if (notteAccesaOra && r.notte) r.notte.imposta(true, creaLutNotte);
  daRidisegnare = 3;
  numeriAggiornati = false;
}
for (const q of quadrati) if (q.iniziale) await aggiungiQuadrato(q);

let ultimoControllo = 0, costruendo = false;
let daCostruire = 0; // 14/12/2026: quadrati vicini alla vista non ancora costruiti (mappa.misura().daCostruire, per le prove)
let ultimoCambioZoom = 0; // 12/12/2026: quando lo zoom è cambiato l'ultima volta (disegnaFotogramma): durante lo zoom non si comincia un quadrato nuovo
async function aggiornaQuadrati() {
  if (costruendo) return;
  const ora = performance.now();
  if (ora - ultimoControllo < 250) return;
  ultimoControllo = ora;
  const tx = controlli.target.x + MEZZO_MONDO, ty = MEZZO_MONDO - controlli.target.z;
  // raggio di quello che si vede (come adattaOmbre): metà diagonale del riquadro, sul suolo
  // 05/12/2026 (vista lontana): con lo zoom sotto Z_VICINO R si calcola come se lo zoom fosse Z_VICINO, e non si costruisce niente di nuovo
  const lont = vistaLontana();
  const mpp = ALTEZZA_VISTA / (lont ? Z_VICINO : camera.zoom) / bersaglioPixel.height;
  const R = Math.hypot((bersaglioPixel.width * mpp) / 2, (bersaglioPixel.height * mpp) / 2 / Math.sin((ALTO * Math.PI) / 180));
  const dist = (q) => Math.hypot(Math.max(q.sx - tx, 0, tx - (q.sx + q.L)), Math.max(q.sy - ty, 0, ty - (q.sy + q.L)));
  // 05/12/2026: rilascio dei quadrati lontani. Un quadrato costruito che sta oltre R + 1200 m dalla vista si toglie dalla scena
  // e dalla memoria (si ricostruisce da solo, identico, se la vista torna a meno di R + 150). Il margine tra costruire (150) e
  // rilasciare (1200) evita che un quadrato sul confine si costruisca e si tolga di continuo. Non si tocca mai il quadrato più
  // vicino; un solo rilascio per controllo (il più lontano), così la pagina non si ferma.
  if (costruiti.length > 1) {
    const vicino = costruiti.reduce((m, c) => (dist(c.q) < dist(m.q) ? c : m));
    const lontani = costruiti.filter((c) => c !== vicino && dist(c.q) > R + 1200).sort((a, b) => dist(b.q) - dist(a.q));
    for (const c of lontani) if (rilascia(c)) break;
  }
  // 05/12/2026: un quadrato scaricato e non costruito, oltre R + 2500 m, tiene solo il terreno (vedi alleggerisci)
  for (const q of quadrati) if (!q.costruito && q.dati && dist(q) > R + 2500) alleggerisci(q);
  if (lont) daCostruire = 0;
  if (lont) return; // da lontano si vede il lontano: niente scarico né costruzione di quadrati veri
  const todo = quadrati.filter((q) => !q.costruito && !q.errore);
  if (!todo.length) { daCostruire = 0; return; }
  for (const q of todo) if (dist(q) < R + 600) scarica(q).catch((e) => { q.errore = true; console.error('quadrato', q.id, e); });
  const pronti = todo.filter((q) => dist(q) < R + 150).sort((a, b) => dist(a) - dist(b));
  daCostruire = pronti.length;
  // dei vicini serve solo il terreno: uno alleggerito non si riscarica intero
  for (const q of pronti) for (const v of q.vicini) scarica(v, false).catch((e) => { v.errore = true; console.error('quadrato', v.id, e); });
  const subito = pronti.find((q) => q.scaricato && !q.leggero && q.vicini.every((v) => v.scaricato || v.errore));
  if (!subito) return;
  // 12/12/2026 (fluidità): con una rotella o un pizzico in corso i quadrati che si stanno avvicinando potrebbero non servire più
  // tra mezzo secondo: si aspetta che lo zoom si fermi per 150 ms (poi si costruisce tutto come prima). ?fetta=0 toglie l'attesa.
  if (FETTA_MS > 0 && performance.now() - ultimoCambioZoom < 150) return;
  costruendo = true;
  try { await aggiungiQuadrato(subito); } catch (e) { subito.errore = true; console.error('costruzione', subito.id, e); } finally { costruendo = false; }
}

// ------------------------------------------------------------ rilascio dei quadrati lontani (05/12/2026)
// Misura del 05/12 (ricerca/velocita_05-12.md): la memoria cresceva a ogni quadrato costruito e non scendeva mai (3,1 GB dopo
// 6 km). Qui un quadrato lontano si toglie del tutto; se la vista torna, il percorso normale lo ricostruisce.
let nRilasciati = 0;
// i luoghi (numeri di `luoghi`) i cui triangoli sono in questo quadrato: edifici con nome e monumenti a mano (gli stessi che
// misuraAncore registra in `ancore`). Si calcola una volta, quando il quadrato è costruito.
function luoghiDi(r) {
  if (r.ks) return r.ks;
  const s = new Set();
  for (const geo of [r.geoEdifici, r.monumenti && r.monumenti.geometria]) {
    const gr = geo && geo.attributes.gruppo;
    if (gr) for (let i = 0; i < gr.count; i++) { const k = gr.getX(i); if (k) s.add(k); }
  }
  return (r.ks = s);
}
// libera la memoria della scheda video e della pagina di una scena di quadrato: geometrie, materiali, texture (comprese quelle
// dei fogli delle luci). Resta intatto quello che è di tutti i quadrati: la tavolozza della notte (NOTTE_COMUNE), la tavolozza
// del passaggio finale, i numeri uniform condivisi; i materiali e le texture di un quadrato non sono mai usati da un altro
// (ognuno li crea dentro costruisciQuadrato, nessun modulo ne tiene uno in comune: controllato il 05/12).
function liberaGruppo(gruppo, notte) {
  const condivisa = (t) => t === NOTTE_COMUNE.tTavolozzaNotte.value;
  const libera = (t) => {
    if (!t || !t.isTexture || condivisa(t)) return;
    t.dispose();
    // le tele del suolo sono grandi (fino a 64 MB): si svuotano subito invece di aspettare che il browser le butti
    if (t.isCanvasTexture && t.image) t.image.width = t.image.height = 0;
  };
  const visti = new Set();
  gruppo.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
    for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
      if (visti.has(m)) continue;
      visti.add(m);
      for (const v of Object.values(m)) libera(v);
      if (m.uniforms) for (const u of Object.values(m.uniforms)) libera(u && u.value);
      m.dispose();
    }
  });
  if (notte) for (const nome of ['tLuciNotte', 'tFari']) libera(notte.uniformi[nome] && notte.uniformi[nome].value);
}
// Il quadrato tiene solo il terreno (q.dati = { terreno }): serve ancora a quotaMondo/cellaZ, alle giunture dei vicini e al foglio
// delle luci di notte dei vicini. Il resto (edifici, strade, alberi...) si butta e, se il quadrato deve tornare, si rilegge dal
// file: così la ricostruzione parte da dati freschi, come la prima volta (la costruzione modifica un po' i dati: gid, tetti).
// Il centro riprende la banchina dei Murazzi nel terreno quando si rilegge (vedi scarica). Non si tocca un quadrato in costruzione.
function alleggerisci(q) {
  if (!q.scaricato || q.leggero || q.costruito || !q.dati) return;
  q.dati = { terreno: q.dati.terreno };
  q.leggero = true;
  q.promessa = null; // la prossima scarica(q) rilegge il file
}
// Toglie un quadrato costruito. Torna false se non si può (un suo luogo è scelto o ha la scheda aperta).
function rilascia(r) {
  const q = r.q, ks = luoghiDi(r), fermate = new Set(q.fermateK || []);
  const suo = (k) => k && (ks.has(k) || fermate.has(k));
  if (suo(scelto) || suo(schedaAperta)) return false;
  scena.remove(r.gruppo);
  costruiti.splice(costruiti.indexOf(r), 1);
  q.costruito = false;
  // spilli e ancore dei monumenti: restano solo quelli di luoghi che un altro quadrato costruito porta ancora (stesso nome sul bordo)
  for (const k of ks) {
    if (costruiti.some((c) => luoghiDi(c).has(k))) continue;
    ancore.delete(k);
    const b = segni.get(k);
    if (b && !ancoreFisse.has(k)) { b.remove(); segni.delete(k); }
  }
  for (const k of fermate) ancoreFermate.delete(k); // i numeri di `luoghi` restano: la ricostruzione li riprende (q.fermateK)
  const acceso = suo(sopra);
  if (acceso) sopra = 0;
  liberaGruppo(r.gruppo, r.notte);
  alleggerisci(q);
  nRilasciati++;
  if (acceso) aggiornaAccesi();
  numeriAggiornati = false;
  daRidisegnare = 3;
  return true;
}

// ------------------------------------------------------------ la vista da lontano (05/12/2026)
// Ricerca: ricerca/livelli_dettaglio_05-12.md (formato dei file in "Formato dei file lontani"). Dopo il primo disegno la pagina
// scarica web/data/lontano/elenco.json e poi i blocchi da 4 x 4 km, il più vicino alla vista per primo, uno alla volta. Per ogni
// quadrato di un blocco nasce un gruppo leggero: terreno a 20 m con la texture del blocco (4 m per pixel) e palazzi a blocco
// (muri dalla base alla gronda, tetto piatto) in UNA geometria, con gli stessi colori dei quadrati veri (coloreMuro, coloreTetto).
// Regola di scelta: con lo zoom sotto Z_VICINO (?vicino=0.3 lo cambia) non si costruisce più nessun quadrato vero, quelli costruiti
// si nascondono e si vede il lontano; con lo zoom da Z_VICINO in su il lontano di un quadrato si vede solo se quel quadrato non è
// costruito. Se i file lontani mancano non cambia niente (?lontano=0 li spegne per confronto). I gruppi lontani non fanno ombra, non
// hanno spilli né luci, non entrano nell'immagine dei numeri (disegnaNumeri); di notte hanno i toni scuri della notte, senza luci.
const Z_VICINO = isFinite(parseFloat(parametri.get('vicino'))) ? parseFloat(parametri.get('vicino')) : 0.45;
let lontanoAttivo = false; // l'elenco dei file lontani è arrivato
const gruppoLontano = new THREE.Group();
gruppoLontano.name = 'lontano';
scena.add(gruppoLontano);
const lontani = new Map(); // id quadrato -> { gruppo, q (il quadrato vero, se c'è) }
const registroLont = new Map(); // tessera di 1 km (nel mondo) -> quadrato lontano: per raccordare il terreno tra quadrati vicini
const vistaLontana = () => lontanoAttivo && camera.zoom < Z_VICINO;
let notteLont = null;
// stilizza legge notteCorrente subito: la si cambia e si rimette senza pause in mezzo, se no un quadrato in costruzione prenderebbe questa
function conNotteLontana(fai) {
  if (!notteLont) {
    const buio = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat);
    buio.needsUpdate = true;
    // foglio delle luci tutto spento: di notte i toni sono quelli della notte, senza lampioni né finestre
    notteLont = { uniformi: { notte: NOTTE_COMUNE.notte, notteProva: NOTTE_COMUNE.notteProva, tTavolozzaNotte: NOTTE_COMUNE.tTavolozzaNotte,
      tLuciNotte: { value: buio }, notteArea: { value: new THREE.Vector3(1000, 1000, 1) }, notteOrigine: { value: new THREE.Vector2(0, 0) } } };
  }
  const prima = notteCorrente;
  notteCorrente = notteLont;
  try { return fai(); } finally { notteCorrente = prima; }
}
let matEdificiLont = null, matAlberiLont = null, geoAlberoLont = null;
// albero da lontano (11/12/2026): una piramide a quattro facce (4 triangoli), alta 1 e larga 2; la base non si vede mai dall'alto
function alberoLontano() {
  const g = new THREE.BufferGeometry(), V = [[1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1]], P = [];
  for (let i = 0; i < 4; i++) P.push(...V[i], ...V[(i + 1) % 4], 0, 1, 0);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}
const materialiLontano = (tex) => conNotteLontana(() => ({
  edifici: matEdificiLont ||= stilizza(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), {}),
  suolo: stilizza(new THREE.MeshLambertMaterial(tex ? { map: tex } : { color: '#bdb4a2' }), { puntiniSuolo: true }),
  alberi: matAlberiLont ||= stilizza(new THREE.MeshLambertMaterial({ flatShading: true }), { foglie: true }),
}));
const tesseraLont = (E, N) => Math.floor((E - ORIGINE_MONDO[0]) / 1000) + ',' + Math.floor((N - ORIGINE_MONDO[1]) / 1000);
// quote del terreno lontano (celle da 20 m, righe da nord): dove manca (-99) si copia dalle celle accanto
function preparaTerrenoLontano(lq) {
  const T = lq.terreno, n = T.w * T.h, zf = new Float32Array(n);
  let mancano = 0;
  for (let i = 0; i < n; i++) { const z = T.z[i]; if (z > -90) zf[i] = z; else { zf[i] = NaN; mancano++; } }
  if (mancano === n) zf.fill(zMin);
  for (let giro = 0; mancano && giro < T.w + T.h; giro++) {
    const copia = zf.slice();
    for (let r = 0; r < T.h; r++) for (let c = 0; c < T.w; c++) {
      if (!Number.isNaN(copia[r * T.w + c])) continue;
      let s = 0, k = 0;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const cc = c + dc, rr = r + dr;
        if (cc < 0 || rr < 0 || cc >= T.w || rr >= T.h) continue;
        const v = copia[rr * T.w + cc];
        if (!Number.isNaN(v)) { s += v; k++; }
      }
      if (k) { zf[r * T.w + c] = s / k; mancano--; }
    }
  }
  lq.zf = zf;
  for (let i = 0; i < Math.round(lq.lato / 1000); i++) for (let j = 0; j < Math.round(lq.lato / 1000); j++) {
    registroLont.set(tesseraLont(lq.origine[0] + i * 1000 + 1, lq.origine[1] + j * 1000 + 1), lq);
  }
}
// quota di una cella (colonna c da ovest, riga r da nord, anche fuori dal quadrato: allora il vicino se c'è, se no la cella di bordo)
function zCellaLont(lq, c, r) {
  const w = lq.terreno.w, h = lq.terreno.h;
  if (c >= 0 && c < w && r >= 0 && r < h) return lq.zf[r * w + c];
  const ce = lq.terreno.cella, E = lq.origine[0] + (c + 0.5) * ce, N = lq.origine[1] + lq.lato - (r + 0.5) * ce;
  const n = registroLont.get(tesseraLont(E, N));
  if (n && n !== lq) {
    const c2 = Math.floor((E - n.origine[0]) / n.terreno.cella), r2 = Math.floor((n.origine[1] + n.lato - N) / n.terreno.cella);
    if (c2 >= 0 && c2 < n.terreno.w && r2 >= 0 && r2 < n.terreno.h) return n.zf[r2 * n.terreno.w + c2];
  }
  return lq.zf[Math.min(h - 1, Math.max(0, r)) * w + Math.min(w - 1, Math.max(0, c))];
}
// Un quadrato lontano: terreno + edifici. bl = voce dell'elenco del blocco (origine UTM, lato), tex/mat dal blocco.
async function costruisciLontano(lq, bl, mat) {
  preparaTerrenoLontano(lq);
  const T = lq.terreno, L = lq.lato, nx = T.w, ny = T.h, NV = nx + 1;
  const sx = lq.origine[0] - ORIGINE_MONDO[0], sy = lq.origine[1] - ORIGINE_MONDO[1];
  const sX = (x) => x + sx - MEZZO_MONDO, sZ = (y) => MEZZO_MONDO - (y + sy); // come scenaX/scenaZ di un quadrato vero
  // --- terreno: vertici ogni 20 m, 0,3 m più in basso di quello vero (dove tocca un quadrato vicino vince il vero)
  const pos = new Float32Array(NV * (ny + 1) * 3), uv = new Float32Array(NV * (ny + 1) * 2);
  for (let iy = 0; iy <= ny; iy++) {
    for (let ix = 0; ix <= nx; ix++) {
      const gx = ix - 0.5, gr = iy - 0.5, c0 = Math.floor(gx), r0 = Math.floor(gr), fc = gx - c0, fr = gr - r0;
      const a = zCellaLont(lq, c0, r0) * (1 - fc) + zCellaLont(lq, c0 + 1, r0) * fc;
      const b = zCellaLont(lq, c0, r0 + 1) * (1 - fc) + zCellaLont(lq, c0 + 1, r0 + 1) * fc;
      const x = ix * T.cella, y = L - iy * T.cella, k = iy * NV + ix;
      pos.set([sX(x), a * (1 - fr) + b * fr - zMin - 0.3, sZ(y)], k * 3);
      uv.set([(lq.origine[0] - bl.origine[0] + x) / bl.lato, (lq.origine[1] - bl.origine[1] + y) / bl.lato], k * 2);
    }
  }
  const ind = [];
  for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) {
    const a = iy * NV + ix, b = a + 1, c = a + NV, d = c + 1;
    ind.push(a, c, b, b, c, d); // guarda in su (X = est, Z = sud)
  }
  const geoT = new THREE.BufferGeometry();
  geoT.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geoT.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geoT.setIndex(ind);
  geoT.computeVertexNormals();
  // gonna di 8 m sui quattro lati (due facce, normali del terreno): se due griglie non combaciano non si vede il cielo tra una e l'altra
  {
    const nor = geoT.attributes.normal, P = Array.from(pos), U = Array.from(uv), N = Array.from(nor.array), I = ind.slice();
    const bordo = (ks) => {
      const nuovo = ks.map((k) => {
        const j = P.length / 3;
        P.push(pos[k * 3], pos[k * 3 + 1] - 8, pos[k * 3 + 2]);
        U.push(uv[k * 2], uv[k * 2 + 1]);
        N.push(nor.getX(k), nor.getY(k), nor.getZ(k));
        return j;
      });
      for (let i = 0; i + 1 < ks.length; i++) I.push(ks[i], ks[i + 1], nuovo[i + 1], ks[i], nuovo[i + 1], nuovo[i], ks[i], nuovo[i + 1], ks[i + 1], ks[i], nuovo[i], nuovo[i + 1]);
    };
    bordo(Array.from({ length: ny + 1 }, (_, iy) => iy * NV));
    bordo(Array.from({ length: ny + 1 }, (_, iy) => iy * NV + nx));
    bordo(Array.from({ length: NV }, (_, ix) => ix));
    bordo(Array.from({ length: NV }, (_, ix) => ny * NV + ix));
    geoT.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geoT.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    geoT.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geoT.setIndex(I);
  }
  const terreno = new THREE.Mesh(geoT, mat.suolo);
  terreno.castShadow = false; terreno.receiveShadow = true;
  // --- edifici a blocco, tutti in una geometria
  const P = [], C = [];
  const tri = (a, b, c, col) => { P.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) C.push(col.r, col.g, col.b); };
  let t0 = performance.now();
  for (let i = 0; i < lq.edifici.length; i++) {
    const e = lq.edifici[i];
    if (!e.r || !e.r.length) continue;
    const gronda = e.g - zMin, giu = e.b - zMin - 1.5; // il muro scende 1,5 m sotto la base: sul terreno a 20 m non resta sospeso
    const colMuro = coloriPalazzi.coloreMuro(e, i), colTetto = coloriPalazzi.coloreTetto(e, !!e.hf, i);
    for (const a of e.r) {
      const n = a.length / 2;
      for (let s = 0; s < n; s++) {
        const x0 = a[2 * s], y0 = a[2 * s + 1], x1 = a[(2 * s + 2) % a.length], y1 = a[(2 * s + 3) % a.length];
        if (x0 === x1 && y0 === y1) continue;
        const A = [sX(x0), giu, sZ(y0)], B = [sX(x1), giu, sZ(y1)], A2 = [sX(x0), gronda, sZ(y0)], B2 = [sX(x1), gronda, sZ(y1)];
        tri(A, B, A2, colMuro); // come muro(): l'interno è a sinistra del lato, la faccia guarda fuori
        tri(B, B2, A2, colMuro);
      }
    }
    const contorno = [], buchi = [];
    e.r.forEach((a, k) => {
      const v = [];
      for (let j = 0; j < a.length; j += 2) v.push(new THREE.Vector2(a[j], a[j + 1]));
      if (k === 0) contorno.push(...v); else buchi.push(v);
    });
    const tutti = contorno.concat(...buchi);
    for (const [ia, ib, ic] of THREE.ShapeUtils.triangulateShape(contorno, buchi)) {
      const pa = [sX(tutti[ia].x), gronda, sZ(tutti[ia].y)], pb = [sX(tutti[ib].x), gronda, sZ(tutti[ib].y)], pc = [sX(tutti[ic].x), gronda, sZ(tutti[ic].y)];
      const ny2 = (pb[2] - pa[2]) * (pc[0] - pa[0]) - (pb[0] - pa[0]) * (pc[2] - pa[2]); // guarda in su (come triSu)
      if (ny2 >= 0) tri(pa, pb, pc, colTetto); else tri(pa, pc, pb, colTetto);
    }
    if ((i & 127) === 127 && performance.now() - t0 > 10) { await respiro(); t0 = performance.now(); }
  }
  // --- ponti (11/12/2026): la lastra del ponte come da vicino (spessa 1,6 m), nella stessa geometria dei palazzi
  if (lq.ponti && lq.ponti.length) {
    if (lq.id === 'centro' && CENTRO_A_MANO) sistemaPonte(lq.ponti, quota, zMin);
    const piano = new THREE.Color('#5e5f6b'), fianco = new THREE.Color('#b9ab94');
    for (const p of lq.ponti) {
      const a = p.r[0], n = a.length / 2, su = p.z - zMin + 0.1, giu = su - 1.7, v = [];
      for (let j = 0; j < a.length; j += 2) v.push(new THREE.Vector2(a[j], a[j + 1]));
      let area = 0;
      for (let j = 0; j < n; j++) area += v[j].x * v[(j + 1) % n].y - v[(j + 1) % n].x * v[j].y;
      for (let j = 0; j < n; j++) {
        const u = area > 0 ? v[j] : v[(j + 1) % n], t = area > 0 ? v[(j + 1) % n] : v[j]; // giro antiorario: la faccia guarda fuori
        tri([sX(u.x), giu, sZ(u.y)], [sX(t.x), giu, sZ(t.y)], [sX(u.x), su, sZ(u.y)], fianco);
        tri([sX(t.x), giu, sZ(t.y)], [sX(t.x), su, sZ(t.y)], [sX(u.x), su, sZ(u.y)], fianco);
      }
      for (const [ia, ib, ic] of THREE.ShapeUtils.triangulateShape(v, [])) {
        const pa = [sX(v[ia].x), su, sZ(v[ia].y)], pb = [sX(v[ib].x), su, sZ(v[ib].y)], pc = [sX(v[ic].x), su, sZ(v[ic].y)];
        const ny2 = (pb[2] - pa[2]) * (pc[0] - pa[0]) - (pb[0] - pa[0]) * (pc[2] - pa[2]);
        if (ny2 >= 0) tri(pa, pb, pc, piano); else tri(pa, pc, pb, piano);
      }
    }
  }
  const geoE = new THREE.BufferGeometry();
  geoE.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geoE.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geoE.computeVertexNormals();
  const edifici = new THREE.Mesh(geoE, mat.edifici);
  edifici.castShadow = false; edifici.receiveShadow = true;
  const gruppo = new THREE.Group();
  gruppo.name = 'lontano ' + lq.id;
  gruppo.add(terreno, edifici);
  // --- alberi (11/12/2026): lista piatta [x, y, altezza, tipo]; stessi raggi e verdi di quelli veri, senza tronco
  const A = lq.alberi || [], na = A.length / 4;
  if (na) {
    const alberi = new THREE.InstancedMesh(geoAlberoLont ||= alberoLontano(), mat.alberi, na);
    const m = new THREE.Matrix4(), col = new THREE.Color(), VERDI = ['#5d9440', '#4f8a3a', '#6aa34a', '#47803a', '#5a8f3c'];
    for (let i = 0; i < na; i++) {
      const x = A[4 * i], y = A[4 * i + 1], h = A[4 * i + 2], conifera = A[4 * i + 3] === 1;
      const r = conifera ? Math.max(1.4, h * 0.2) * 1.15 : Math.min(7, Math.max(1.8, h * 0.27)) * 1.15;
      const base = conifera ? h * 0.15 : Math.max(0.5, h - r * 1.7);
      const c = Math.min(nx - 1, Math.max(0, Math.floor(x / T.cella))), riga = Math.min(ny - 1, Math.max(0, Math.floor((L - y) / T.cella)));
      m.makeScale(r, Math.max(1.5, h - base), r);
      m.setPosition(sX(x), zCellaLont(lq, c, riga) - zMin - 0.3 + base, sZ(y));
      alberi.setMatrixAt(i, m);
      alberi.setColorAt(i, col.set(conifera ? '#3d6e3a' : VERDI[(x * 7 + y * 13) % VERDI.length]));
    }
    alberi.castShadow = false; alberi.receiveShadow = true;
    gruppo.add(alberi);
  }
  return gruppo;
}
// scarica un blocco (json + immagine del suolo) e costruisce i suoi quadrati, dal più vicino alla vista, uno alla volta
async function caricaBloccoLontano(bl) {
  const base = 'data/lontano/';
  const [dati, tex] = await Promise.all([
    fetch(base + bl.json).then((r) => { if (!r.ok) throw new Error(bl.json); return r.json(); }).then(apriPacco),
    (async () => {
      try {
        const img = new Image();
        img.src = base + bl.png;
        await img.decode();
        const t = new THREE.Texture(img);
        t.colorSpace = THREE.SRGBColorSpace;
        t.magFilter = THREE.NearestFilter;
        t.minFilter = THREE.NearestMipmapNearestFilter;
        t.anisotropy = 1;
        t.needsUpdate = true;
        return t;
      } catch { console.warn('lontano: immagine mancante', bl.png); return null; }
    })(),
  ]);
  await respiro();
  const mat = materialiLontano(tex);
  const tx = controlli.target.x + MEZZO_MONDO, ty = MEZZO_MONDO - controlli.target.z;
  const dist = (lq) => Math.hypot(Math.max(lq.origine[0] - ORIGINE_MONDO[0] - tx, 0, tx - (lq.origine[0] - ORIGINE_MONDO[0] + lq.lato)),
    Math.max(lq.origine[1] - ORIGINE_MONDO[1] - ty, 0, ty - (lq.origine[1] - ORIGINE_MONDO[1] + lq.lato)));
  for (const lq of dati.quadrati.slice().sort((a, b) => dist(a) - dist(b))) {
    if (lontani.has(lq.id)) continue;
    while (costruendo) await respiro(); // un quadrato vero in costruzione ha la precedenza
    const gruppo = await costruisciLontano(lq, bl, mat);
    gruppoLontano.add(gruppo);
    lontani.set(lq.id, { gruppo, q: quadrati.find((q) => q.id === lq.id) });
    daRidisegnare = 3;
    await respiro();
  }
}
async function avviaLontano() {
  if (parametri.get('lontano') === '0') return;
  let el;
  try {
    const r = await fetch('data/lontano/elenco.json');
    if (!r.ok) return; // niente file lontani: niente vista lontana, la pagina resta com'era
    el = await r.json();
  } catch { return; }
  if (!el || !Array.isArray(el.blocchi) || !el.blocchi.length) return;
  lontanoAttivo = true;
  const resto = el.blocchi.slice();
  while (resto.length) {
    const tx = controlli.target.x + MEZZO_MONDO, ty = MEZZO_MONDO - controlli.target.z;
    const d = (b) => { const x0 = b.origine[0] - ORIGINE_MONDO[0], y0 = b.origine[1] - ORIGINE_MONDO[1];
      return Math.hypot(Math.max(x0 - tx, 0, tx - (x0 + b.lato)), Math.max(y0 - ty, 0, ty - (y0 + b.lato))); };
    let k = 0;
    for (let i = 1; i < resto.length; i++) if (d(resto[i]) < d(resto[k])) k = i;
    const bl = resto.splice(k, 1)[0];
    try { await caricaBloccoLontano(bl); } catch (e) { console.warn('lontano: blocco non caricato', bl.id, e); }
  }
}
// quale versione si vede: si ricalcola solo quando cambia qualcosa (modo, quadrati lontani, quadrati veri costruiti o rilasciati)
let statoLontano = '';
function aggiornaLontano() {
  const lont = vistaLontana();
  const chiave = lont + '|' + lontani.size + '|' + costruiti.length + '|' + nRilasciati;
  if (chiave === statoLontano) return;
  statoLontano = chiave;
  // da lontano i quadrati veri si nascondono (solo dove il lontano c'è già: se no resterebbe un buco), da vicino tornano
  for (const c of costruiti) c.gruppo.visible = !(lont && lontani.has(c.q.id));
  for (const l of lontani.values()) l.gruppo.visible = lont || !(l.q && l.q.costruito);
  numeriAggiornati = false;
  daRidisegnare = Math.max(daRidisegnare, 2);
}

// Tutti gli spilli in vista si vedono, a ogni zoom (11/12/2026). Da vicino sono grandi; uno che finirebbe sopra un altro, e tutti
// quelli della vista da lontano, sono piccoli (metà), per non coprire la città. Se due piccoli cadono nello stesso posto, il
// secondo si scosta di pochi pixel. Sopra sta quello acceso, poi il monumento più alto.
// Uno spillo si vede solo se sotto c'è già il terreno: appena aperta la pagina i quadrati lontani stanno ancora arrivando, e
// allontanando subito lo zoom le "i" restavano sul cielo per qualche secondo (11/12/2026).
function conSuolo(a) {
  const x = (a.x0 + a.x1) / 2 + MEZZO_MONDO, y = MEZZO_MONDO - (a.z0 + a.z1) / 2; // metri nel mondo, da sud-ovest
  const lq = registroLont.get(Math.floor(x / 1000) + ',' + Math.floor(y / 1000));
  return (!!lq && lontani.has(lq.id)) || costruiti.some(({ q }) => x >= q.sx && x < q.sx + q.L && y >= q.sy && y < q.sy + q.L);
}
const SCOSTAMENTI = [[0, 0], [11, 0], [-11, 0], [0, -13], [11, -13], [-11, -13], [22, 0], [-22, 0], [0, -26], [0, 13], [11, 13], [-11, 13]];
function posizionaSegni() {
  if (!segni.size) return;
  const [w, h] = misuraMappa();
  const acceso = scelto || sopra;
  const lont = camera.zoom < Z_VICINO;
  const ordine = [...segni.keys()].sort((a, b) => (b === acceso) - (a === acceso) || ancoraDi(b).y - ancoraDi(a).y);
  const messi = []; // [x della punta, y della punta, larghezza, altezza]
  // due spilli si toccano se i loro riquadri (larghi l, alti a, con la punta in basso al centro) si sovrappongono
  const tocca = (x, y, l, a) => messi.some(([mx, my, ml, ma]) => Math.abs(mx - x) < (l + ml) / 2 - 1 && y - a < my - 1 && my - ma < y - 1);
  let strato = ordine.length;
  for (const k of ordine) {
    const a = ancoraDi(k), b = segni.get(k);
    punto.set((a.x0 + a.x1) / 2, a.y + 2, (a.z0 + a.z1) / 2).project(camera);
    let x = Math.round(((punto.x + 1) / 2) * w), y = Math.round(((1 - punto.y) / 2) * h);
    const dentro = x >= 0 && x <= w && y >= 0 && y <= h && conSuolo(a);
    b.hidden = !dentro;
    if (!dentro) continue;
    const piccolo = lont || (k !== acceso && tocca(x, y, 13 * SCALA_SEGNO, 15 * SCALA_SEGNO));
    const scala = piccolo ? 1 : SCALA_SEGNO;
    if (piccolo) {
      const posto = SCOSTAMENTI.find(([dx, dy]) => !tocca(x + dx, y + dy, 11, 13));
      if (posto) { x += posto[0]; y += posto[1]; }
    }
    b.classList.toggle('piccolo', piccolo);
    b.style.zIndex = strato--;
    b.style.transform = `translate(${x - 6 * scala}px, ${y - 14 * scala}px)`;
    messi.push([x, y, 13 * scala, 15 * scala]);
  }
}

// Mouse: passandoci sopra si accende. Clic (o tocco) senza trascinare: si sceglie.
const tela3d = renderer.domElement;
const dita = new Set();
let pressione = null;
tela3d.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || e.buttons !== 0) return;
  puntatore = [e.clientX, e.clientY];
  puntatoreMosso = true;
});
tela3d.addEventListener('pointerleave', () => {
  puntatore = null;
  if (sopra) { sopra = 0; aggiornaAccesi(); }
});
tela3d.addEventListener('pointerdown', (e) => {
  dita.add(e.pointerId);
  // e.timeStamp = quando è successo davvero (non quando la pagina, magari occupata a
  // disegnare, ha potuto guardarlo): così un clic non sembra "lungo" su un telefono lento
  pressione = dita.size === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
});
function lascia(e) {
  const quante = dita.size;
  dita.delete(e.pointerId);
  const p = pressione;
  if (quante === 1) pressione = null;
  if (e.type !== 'pointerup' || quante !== 1 || !p) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  const breve = e.timeStamp - p.t < 600;
  const fermo = Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8;
  if (breve && fermo) scegli(cosaSotto(e.clientX, e.clientY));
}
tela3d.addEventListener('pointerup', lascia);
tela3d.addEventListener('pointercancel', lascia);

// Si ridisegna solo quando qualcosa cambia (camera mossa, finestra ridimensionata):
// sul telefono si risparmiano batteria e calore.
addEventListener('resize', () => { daRidisegnare = 3; });
// grandezza esatta della tela in pixel veri (Chrome, Firefox); dove il browser non la dà vale pagina × devicePixelRatio
try {
  new ResizeObserver((voci) => {
    const s = voci[0].devicePixelContentBoxSize && voci[0].devicePixelContentBoxSize[0];
    if (!s || (telaVera && telaVera[0] === s.inlineSize && telaVera[1] === s.blockSize)) return;
    telaVera = [s.inlineSize, s.blockSize];
    ridimensiona();
    daRidisegnare = 3;
  }).observe(renderer.domElement, { box: 'device-pixel-content-box' });
} catch { /* niente misura esatta: resta quella stimata */ }
controlli.addEventListener('change', () => { daRidisegnare = 2; });
const orologio = new THREE.Clock();
const ultimaCamera = new THREE.Matrix4();
let ultimoZoom = 0;
let ultimoDisegno = {}; // per la misura della velocità: quanto ha disegnato l'ultima volta la scena vera
let mezzi = null; // tram e bus dagli orari GTT (web/mezzi.js, 12/12/2026); null con ?mezzi=0
function disegnaFotogramma() {
  aggiornaQuadrati();
  aggiornaLontano();
  const dt = Math.min(0.05, orologio.getDelta());
  muoviConTasti(dt);
  controlli.update();
  if (VICINO === 'a' && ST) { // prova A6: oltre lo zoom 2,5 i pixel crescono con lo zoom
    const fv = Math.max(1, Math.round(camera.zoom / 2.5));
    if (fv !== fattoreVicino) { fattoreVicino = fv; ridimensiona(); daRidisegnare = Math.max(daRidisegnare, 2); }
  }
  camera.updateMatrixWorld();
  if (!ultimaCamera.equals(camera.matrixWorld) || camera.zoom !== ultimoZoom) {
    daRidisegnare = Math.max(daRidisegnare, 1);
    numeriAggiornati = false;
    ultimaCamera.copy(camera.matrixWorld);
    if (camera.zoom !== ultimoZoom) ultimoCambioZoom = performance.now();
    ultimoZoom = camera.zoom;
  }
  // il mouse si è mosso (senza tasti premuti): cosa c'è sotto?
  if (puntatore && puntatoreMosso && dita.size === 0) {
    puntatoreMosso = false;
    const k = cosaSotto(puntatore[0], puntatore[1]);
    if (k !== sopra) { sopra = k; aggiornaAccesi(); }
    if (mezzi) conCameraAPixel(mezzi.sotto);
    if (!suggerimento.hidden) conCameraAPixel(posizionaCartellini);
  }
  if (mezzi && mezzi.aggiorna(performance.now())) daRidisegnare = Math.max(daRidisegnare, 1); // i mezzi si muovono: ridisegna
  if (daRidisegnare > 0) {
    daRidisegnare--;
    conCameraAPixel(() => {
      renderer.setRenderTarget(bersaglioPixel);
      renderer.render(scena, camera);
      ultimoDisegno = { chiamate: renderer.info.render.calls, triangoli: renderer.info.render.triangles };
      // con un luogo acceso serve anche l'immagine dei numeri, per la riga d'oro
      if (sopra || scelto) disegnaNumeri();
      posizionaSegni();
      posizionaQuartieri();
      posizionaCartellini();
      if (mezzi) mezzi.sotto(); // quale tram o bus sta sotto il mouse
    });
    renderer.setRenderTarget(null);
    renderer.render(scenaFinale, cameraFinale);
  }
  requestAnimationFrame(disegnaFotogramma);
}
const ridisegna = () => { daRidisegnare = 2; };
// ------------------------------------------------------------ tram e bus dagli orari GTT (12/12/2026, web/mezzi.js)
// I mezzi usano i toni e la notte dello stile come ogni altra cosa, ma non hanno un quadrato loro: il "foglio delle luci" di
// un quadrato non vale per un mezzo che passa altrove, quindi gli si dà un foglio vuoto (niente luce dei lampioni sulle fiancate).
function materialeMezzi(m) {
  if (!ST || !costruiti.length) return m;
  const prima = notteCorrente;
  const vuoto = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  vuoto.needsUpdate = true;
  notteCorrente = { uniformi: { ...costruiti[0].notte.uniformi, tLuciNotte: { value: vuoto }, notteArea: { value: new THREE.Vector3(1, 1e6, 1) }, notteOrigine: { value: new THREE.Vector2(0, 0) } } };
  try { return stilizza(m, { oggetto: 'palo' }); } finally { notteCorrente = prima; } // 'palo': blu forte e rosso forte si accendono di notte
}
mezzi = aggiungiMezzi({ THREE, scena, camera, tela: tela3d, controlli, quota: quotaMondo, creaMateriale: materialeMezzi, mpp: metriPerPixelU, misuraMappa,
  caricaJson, costruiti, zMin, dentroAnello, TOCCO, parametri });
requestAnimationFrame(() => requestAnimationFrame(() => { document.title += ' ·'; window.mappaPronta = true; window.tempoPronta = performance.now(); setTimeout(avviaLontano, 0); }));
stato.remove();
window.mappa = { camera, controlli, ruota, mettiCamera, scenaX, scenaZ, quota, zMin, ridisegna, // per controlli dalla console
  luoghi, ancore, segni, luogoSotto, scegli, apriScheda, accesi: () => ({ sopra, scelto, schedaAperta }),
  // fermate (17/11/2026): dove sta sullo schermo la palina di una fermata (per numero GTT), per le prove
  fermate: {
    ancore: ancoreFermate, cosaSotto, fermataVicina,
    schermo(codice) {
      for (const [k, a] of ancoreFermate) {
        if (luoghi[k].codice !== String(codice)) continue;
        const [w, h] = misuraMappa();
        punto.set(a.x, a.y - 0.8, a.z).project(camera);
        return { k, x: ((punto.x + 1) / 2) * w, y: ((1 - punto.y) / 2) * h, xm: a.x + MEZZO_MONDO, ym: MEZZO_MONDO - a.z };
      }
      return null;
    },
  },
  // porta la vista in un punto, con gli stessi numeri dell'indirizzo della pagina
  vai({ x, y, h = 35, zoom, giro: g = 0 }) {
    controlli.target.set(scenaX(x), h, scenaZ(y));
    if (zoom) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
    mettiCamera(DIREZIONE_INIZIALE.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), (g * Math.PI) / 180));
    daRidisegnare = 3;
  },
  // 05/12/2026: `strade` era fisso sul primo quadrato; con il rilascio il primo può essere tolto, quindi si legge ogni volta
  // (così window.mappa non tiene vivo un quadrato rilasciato)
  // 11/12/2026: quanto costa un disegno, per le misure. Sposta la vista di `passo` metri a ogni disegno (0 = ferma), disegna `n`
  // volte di fila e aspetta ogni volta la scheda video (legge un pixel). Torna i millisecondi per disegno (media).
  cronometro(n = 60, passo = 2) {
    const uno = new Uint8Array(4), da = controlli.target.clone(), cam = camera.position.clone();
    const t0 = performance.now();
    for (let i = 0; i < n; i++) {
      controlli.target.x += passo; camera.position.x += passo;
      camera.updateMatrixWorld();
      conCameraAPixel(() => { renderer.setRenderTarget(bersaglioPixel); renderer.render(scena, camera); renderer.readRenderTargetPixels(bersaglioPixel, 0, 0, 1, 1, uno); });
    }
    const ms = (performance.now() - t0) / n;
    controlli.target.copy(da); camera.position.copy(cam); renderer.setRenderTarget(null); daRidisegnare = 3;
    return +ms.toFixed(2);
  },
  stile: ST ? ST.nome : 'attuale', get strade() { return costruiti[0] && costruiti[0].strade; }, metri: () => metriPerPixelU.value,
  // misura della velocità (05/12/2026, scripts/controlli/misura_velocita.js): triangoli e oggetti dell'ultimo disegno, memoria della scheda video, quadrati
  misura: () => ({ ...ultimoDisegno, ...renderer.info.memory, ombre: nOmbre, costruiti: costruiti.length, scaricati: quadrati.filter((q) => q.scaricato).length,
    daCostruire, costruendo, rilasciati: nRilasciati, alleggeriti: quadrati.filter((q) => q.leggero).length,
    lontaniCaricati: lontani.size, lontaniVisibili: [...lontani.values()].filter((l) => l.gruppo.visible).length * (gruppoLontano.visible ? 1 : 0) }),
  mezzi: mezzi ? { stato: mezzi.stato, visti: mezzi.visti } : null,
  quadrati: { elenco: quadrati, costruiti, stato: () => quadrati.map((q) => [q.id, q.costruito ? 'costruito' : q.scaricato ? 'scaricato' : q.promessa ? 'in arrivo' : 'no']) } };
// ------------------------------------------------------------ notte: tasto, tasto N, ?notte=1 (web/notte.js)
// Cambia quattro cose: il numero "notte" letto da tutti i disegni (0 o 1), i puntini dei lampioni, il colore del cielo
// (nella scena, attorno alla mappa e nella pagina) e la scritta del tasto. Tornando al giorno tutto torna com'era.
function impostaNotte(si) {
  if (!ST) return; // la versione di prima (?stile=0) non ha la notte
  notteAccesaOra = !!si;
  for (const c of costruiti) c.notte.imposta(si, () => creaTavolozza(tavolozzaNotte(ST.tavolozza || [], ST.saturazione)));
  NOTTE_COMUNE.notte.value = si ? 1 : 0; // (già fatto da ogni quadrato; qui vale anche se non ce n'è nessuno costruito)
  if (si && !NOTTE_COMUNE.tTavolozzaNotte.value) NOTTE_COMUNE.tTavolozzaNotte.value = creaLutNotte();
  scena.background.set(si ? CIELO_NOTTE : CIELO_GIORNO);
  // attorno alla mappa e nella pagina va il colore che il cielo ha dopo il passaggio finale, se no si vede lo stacco
  scenaFinale.background.set(si ? CIELO_NOTTE_PAGINA : CIELO_GIORNO);
  document.documentElement.style.setProperty('--cielo', si ? CIELO_NOTTE_PAGINA : CIELO_GIORNO);
  document.documentElement.classList.toggle('notte', !!si); // i nomi dei quartieri si illuminano
  const b = document.getElementById('tasto-notte');
  if (b) { b.textContent = si ? tr('Giorno', 'Day') : tr('Notte', 'Night'); b.setAttribute('aria-pressed', si ? 'true' : 'false'); }
  daRidisegnare = 3;
}
{
  const b = document.getElementById('tasto-notte');
  if (b && !ST) b.hidden = true;
  // 24/11/2026: prima era !notte.accesa, ma "notte" vive dentro costruisciQuadrato (dal 23/11): il tasto dava errore e non
  // faceva niente (sul telefono e sul tablet, dove non c'è il tasto N). Ora come il tasto N.
  if (b) b.addEventListener('click', () => impostaNotte(!notteAccesa()));
  // per i controlli dalla console e per chi collega altri lampioni: mappa.notte.imposta(true), .aggiungiLampioni(...)
  // (con più quadrati: aggiungiLampioni e aggiungiFacciate vanno al primo quadrato costruito, in suoi metri)
  window.mappa.notte = { imposta: impostaNotte, accesa: () => notteAccesa(), aggiungiLampioni: (...a) => costruiti[0].notte.aggiungiLampioni(...a),
    aggiungiFacciate: (...a) => costruiti[0].notte.aggiungiFacciate(...a), conta: () => costruiti.map((c) => c.notte.conta()),
    prova(modo) { for (const c of costruiti) c.notte.prova(modo); daRidisegnare = 3; } };
  if (parametri.get('notte') === '1') impostaNotte(true);
  const provaNotte = parametri.get('provanotte'); // solo per i collaudi: tutte | senzalampioni
  if (provaNotte) for (const c of costruiti) c.notte.prova(provaNotte);
}
console.log(`quadrati: ${costruiti.map((c) => c.q.id).join(', ')}; ` + costruiti.map((c) => `${c.q.id}: edifici ${c.dati.edifici.length - c.contatori.nascosti} (+ ${c.monumenti.nomi.length} monumenti a mano), falde ${c.contatori.falde}, ` +
  `triangoli edifici ${c.contatori.triangoli}, alberi ${c.dati.alberi.length}, strade ${JSON.stringify(c.strade.conta)}, piazze ${JSON.stringify(c.piazze.conta)}`).join(' | ') +
  `; luoghi: ${luoghi.length - 1 - nFermate} (nella mappa: ${ancore.size}) + ${nFermate} fermate, schede: ${luoghi.filter((l) => l && l.scheda).length}`);
disegnaFotogramma();
