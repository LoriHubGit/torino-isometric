// Tram e pullman che girano per la città (12/12/2026). Lorenzo: «citazione omessa». Si parte dagli
// ORARI di GTT (il GTFS, il file pubblico degli orari): la posizione di ogni mezzo è calcolata dall'ora, non è quella vera
// (le posizioni vere in diretta verranno dopo). Dati: scripts/mezzi.py -> data/mezzi/corse.json (le corse) e
// data/mezzi/g_<est>_<nord>.json (i percorsi, un file per blocco da 4 km come data/lontano, scaricato quando serve un suo quadrato). Nota: ricerca/mezzi_12-12.md.
//
// Come funziona:
// - una "corsa" è un mezzo che parte a una certa ora (secondi dalla mezzanotte) e segue un profilo: metri percorsi lungo il
//   percorso -> secondi dalla partenza, con un tratto piatto a ogni fermata (si ferma). Le corse con lo stesso percorso e lo
//   stesso profilo sono un "pattern" con l'elenco delle partenze (ordinato: si cerca con la bisezione);
// - il percorso è tagliato a pezzi di un quadrato da 1 km. Per ogni pezzo e pattern si sa tra quali istanti il mezzo ci passa:
//   così a ogni istante si guardano solo le partenze che cadono in quella finestra, senza passare in rassegna tutte le corse;
// - si disegna solo ciò che sta vicino a dove si guarda (disco attorno al punto guardato) e solo se si è abbastanza vicini
//   (da vicino tutti, da un po' più lontano un terzo, da lontano nessuno). I mezzi sono "istanze" (InstancedMesh: la stessa
//   forma disegnata molte volte in una sola chiamata): bus da 12 m, snodati da 18 m e due tram (2800 e Cityway), fatti di
//   più pezzi (testa, mezzo, coda) che seguono la stessa linea, così in curva si piegano;
// - di notte i finestrini (luce fredda come le fermate) e i fanali dietro (rossi) si accendono da soli: stesse regole di
//   web/notte.js per le superfici blu forte e rosso forte, nessuna luce vera in più;
// - passando col mouse sopra un mezzo si legge la linea e il capolinea.
// Parametri dell'indirizzo: ?mezzi=0 spegne tutto (la mappa torna identica a prima); ?ora=08:30 ferma l'orologio a quell'ora
// (per le prove); ?ora=08:30&scorre=1 parte da quell'ora e va avanti. Di base si usa l'ora di Torino adesso.
// L'orario è quello di un mercoledì qualunque: il sabato e la domenica i mezzi veri sono di meno.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ORIGINE = [395910, 4990205];  // come ORIGINE_MONDO di mondo.js
const MPP_TUTTI = 1.0, MPP_QUALCUNO = 2.0; // metri per pixel: fino a 1 tutti, fino a 2 un terzo, oltre nessuno

export function aggiungiMezzi({ THREE, scena, camera, tela, controlli, quota, creaMateriale, mpp, misuraMappa, caricaJson,
  costruiti, zMin, dentroAnello, TOCCO, parametri }) {
  if (parametri.get('mezzi') === '0') return null;
  const MEZZO_MONDO = 1000;
  const IN_CARICA = new Set();

  // ---------------------------------------------------------------- ora
  const oraFissa = (() => {
    const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(parametri.get('ora') || '');
    return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] || 0) : null;
  })();
  const scorre = oraFissa === null || parametri.get('scorre') === '1';
  const t0Pagina = performance.now();
  const fmtTorino = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  function secondiOra(tms) {
    if (oraFissa !== null) return oraFissa + (scorre ? (tms - t0Pagina) / 1000 : 0);
    const p = Object.fromEntries(fmtTorino.formatToParts(new Date()).map((x) => [x.type, x.value]));
    return Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second) + (Date.now() % 1000) / 1000;
  }

  // ---------------------------------------------------------------- forme (livree GTT viste in foto vere, 12/12: ricerca/mezzi_veri_12-12.md)
  // Bus di oggi: blu sul muso, sulla fascia bassa e sul tetto, giallo sulla fiancata alta, vetri scuri; bus più vecchi (Citelis):
  // bianco con fascia blu in basso. Tram 2800: arancio con fascia bassa e tetto grigi, 2 casse, circa 20 m. Tram Cityway 6000:
  // blu con fascia gialla in basso, circa 34 m. Bus da 12 m o snodati da 18 m (due pezzi, come i tram, per piegarsi in curva).
  // Attenzione ai colori: web/notte.js accende da sé le superfici molto blu (b > 0,25 e b > 5 r, in lineare: luce delle fermate),
  // molto rosse (fanali) e molto verdi (semafori). I blu del corpo (#1f4784) restano sotto la soglia; il vetro (#22408f) la supera
  // di poco apposta (di notte i finestrini si accendono); l'arancio ha il verde troppo alto per contare come rosso.
  // Se si cambiano i colori, riguardare la notte.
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
  const VETRO = '#22408f', FARO = '#3a7ad8', FANALE = '#ff3020', SCURO = '#1b1b20', BLU = '#1f4784', GIALLO = '#e8c21c';
  // un pezzo di mezzo lungo L (x = lunghezza, z = larghezza), con il suo sbalzo di colori
  function pezzo(L, w, c, testa, coda) {
    const v = [
      scatola(L - 0.5, 0.5, w - 0.3, 0, 0, 0, SCURO),                                      // telaio e ruote
      scatola(L, c.hg, w, 0, 0.45, 0, c.gonna),                                          // fascia bassa
      scatola(L, c.hc, w, 0, 0.45 + c.hg, 0, c.corpo),                                   // fiancata alta
      scatola(L - c.fin0 - c.fin1, c.hv, w + 0.02, (c.fin0 - c.fin1) / 2, c.yv, 0, VETRO), // finestrini
      scatola(L, c.ht, w, 0, 0.45 + c.hg + c.hc, 0, c.tetto, c.tettoAlto || c.tetto),    // tetto
    ];
    if (c.soffietto) v.push(scatola(c.soffietto, c.hc + c.hg, w - 0.5, L / 2 - c.soffietto / 2, 0.5, 0, SCURO));
    if (testa) v.push(scatola(0.1, c.hv, w * 0.85, L / 2 + 0.02, c.yv, 0, VETRO),     // parabrezza
      scatola(0.1, 0.3, 0.55, L / 2 + 0.04, 0.75, w / 2 - 0.45, FARO), scatola(0.1, 0.3, 0.55, L / 2 + 0.04, 0.75, -w / 2 + 0.45, FARO));
    if (coda) v.push(scatola(0.1, 0.35, w * 0.8, -L / 2 - 0.02, 0.8, 0, FANALE));
    return mergeGeometries(v);
  }
  const C_BUS_NUOVO = { gonna: BLU, corpo: GIALLO, tetto: BLU, hg: 0.6, hc: 1.55, ht: 0.4, hv: 1.2, yv: 1.2, fin0: 1.2, fin1: 1.3 };
  const C_BUS_VECCHIO = { gonna: BLU, corpo: '#dfe2e6', tetto: '#e4e6e8', tettoAlto: '#f2f3f4', hg: 0.6, hc: 1.55, ht: 0.4, hv: 1.2, yv: 1.2, fin0: 1.2, fin1: 1.3 };
  const C_2800 = { gonna: '#9a9fa4', corpo: '#ea8c1c', tetto: '#8d9399', tettoAlto: '#a4a9ae', hg: 0.5, hc: 1.9, ht: 0.35, hv: 0.8, yv: 1.85, fin0: 0.5, fin1: 0.5 };
  const C_CITYWAY = { gonna: GIALLO, corpo: BLU, tetto: BLU, hg: 0.5, hc: 1.95, ht: 0.35, hv: 1.15, yv: 1.5, fin0: 0.4, fin1: 0.4 };
  const materiale = () => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    return creaMateriale ? creaMateriale(m) : m;
  };
  function istanze(geo, max) {
    const m = new THREE.InstancedMesh(geo, materiale(), max);
    m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false; m.visible = false;
    scena.add(m);
    return m;
  }
  // modelli: ogni mezzo è una fila di pezzi (la testa è davanti); i pezzi uguali dello stesso modello condividono la mesh
  const meshDi = (L, w, c, testa, coda, max) => istanze(pezzo(L, w, c, testa, coda), max);
  const mezzoCityway = meshDi(8.5, 2.44, C_CITYWAY, false, false, 240);
  const MODELLI = [
    { tipo: 1, max: 450, pezzi: [{ L: 12, m: meshDi(12, 2.55, C_BUS_NUOVO, true, true, 450) }] },                       // 0 bus 12 m, livrea di oggi
    { tipo: 1, max: 150, pezzi: [{ L: 12, m: meshDi(12, 2.55, C_BUS_VECCHIO, true, true, 150) }] },                     // 1 bus 12 m, livrea bianca
    { tipo: 1, max: 100, pezzi: [{ L: 10.5, m: meshDi(10.5, 2.55, C_BUS_NUOVO, true, false, 100) },
      { L: 7.5, m: meshDi(7.5, 2.55, { ...C_BUS_NUOVO, soffietto: 0.9 }, false, true, 100) }] },                      // 2 snodato 18 m
    { tipo: 0, max: 120, pezzi: [{ L: 10.1, m: meshDi(10.1, 2.2, C_2800, true, false, 120) }, { L: 10.1, m: meshDi(10.1, 2.2, C_2800, false, true, 120) }] }, // 3 tram 2800, 20,2 m
    { tipo: 0, max: 120, pezzi: [{ L: 8.5, m: meshDi(8.5, 2.44, C_CITYWAY, true, false, 120) }, { L: 8.5, m: mezzoCityway }, { L: 8.5, m: mezzoCityway },
      { L: 8.5, m: meshDi(8.5, 2.44, C_CITYWAY, false, true, 120) }] },                                                // 4 Cityway 6000, 34 m
  ];
  mezzoCityway.count = 0;
  const tutteLeMesh = [...new Set(MODELLI.flatMap((M) => M.pezzi.map((p) => p.m)))];
  for (const M of MODELLI) M.lungo = M.pezzi.reduce((a, p) => a + p.L, 0);
  // quale modello: i tram 4 e 10 sono Cityway (linea 10 vista in foto; la 4 è dedotta), gli altri 2800 (linea 15 vista in foto); nei bus
  // il 20% circa delle linee ha lo snodato e un quarto delle corse la livrea bianca: scelte mie, il GTFS non dice il modello
  const hashLinea = (l) => { let h = 0; for (let i = 0; i < l.length; i++) h = (h * 31 + l.charCodeAt(i)) >>> 0; return h; };
  function modello(tipo, linea, partenza) {
    if (tipo === 0) return linea === '4' || linea === '10' ? 4 : 3;
    return hashLinea(linea) % 5 === 0 ? 2 : (partenza % 4 === 0 ? 1 : 0);
  }

  // ---------------------------------------------------------------- dati
  let corse = null, avviato = false, fallito = false;
  const tessere = new Map(); // "est_nord" -> { pezzi: [...] } quando pronta
  let celleConDati = new Set();
  const perForma = new Map(); // forma -> pattern

  async function avvia() {
    avviato = true;
    try {
      const d = await caricaJson('data/gtt/mezzi/corse.json');
      corse = d;
      celleConDati = new Set(d.blocchi || []);
      d.pattern.forEach((p) => {
        const n = p.p.length / 2;
        p.S = new Float64Array(n); p.T = new Float64Array(n);
        for (let i = 0; i < n; i++) { p.S[i] = p.p[2 * i]; p.T[i] = p.p[2 * i + 1]; }
        p.p = null;
        if (!perForma.has(p.f)) perForma.set(p.f, []);
        perForma.get(p.f).push(p);
      });
      const box = document.querySelector('#crediti details div');
      if (box && d.crediti && !box.innerHTML.includes('posizioni simulate')) box.innerHTML += '<br>' + d.crediti;
      cambiato = true;
    } catch (e) {
      fallito = true; // niente mezzi, la mappa resta com'è
      console.warn('mezzi: dati non caricati', e && e.message);
    }
  }
  // quando il mezzo arriva a s la prima volta, e quando se ne va l'ultima (secondi dalla partenza)
  function tempoRaggiunge(P, s) {
    const S = P.S, T = P.T, n = S.length;
    let i = 0; while (i < n && S[i] < s) i++;
    if (i === 0) return T[0];
    if (i >= n) return T[n - 1];
    return T[i - 1] + ((s - S[i - 1]) / (S[i] - S[i - 1])) * (T[i] - T[i - 1]);
  }
  function tempoLascia(P, s) {
    const S = P.S, T = P.T, n = S.length;
    let i = n - 1; while (i > 0 && S[i] > s) i--;
    if (i >= n - 1) return T[n - 1];
    return T[i] + ((s - S[i]) / (S[i + 1] - S[i])) * (T[i + 1] - T[i]);
  }
  function metriA(P, u) { // metri percorsi dopo u secondi dalla partenza
    const S = P.S, T = P.T, n = T.length;
    if (u <= T[0]) return S[0];
    if (u >= T[n - 1]) return S[n - 1];
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= u) lo = m; else hi = m; }
    return S[lo] + ((u - T[lo]) / (T[hi] - T[lo])) * (S[hi] - S[lo]);
  }
  function primoNonMinore(a, v) { // bisezione: primo indice con a[i] >= v
    let lo = 0, hi = a.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] < v) lo = m + 1; else hi = m; }
    return lo;
  }

  async function caricaTessera(chiave) {
    tessere.set(chiave, { pezzi: null });
    IN_CARICA.add(chiave);
    try {
      const [db, dt] = await Promise.all([caricaJson(`data/gtt/mezzi/g_bus_${chiave}.json`), caricaJson(`data/mezzi-tram/g_tram_${chiave}.json`)]);
      const d = { blocco: db.blocco, g: db.g.slice() }; // (copia GitHub) bus (GTT) e tram (binari di OpenStreetMap) in file separati
      dt.i.forEach((k, j) => { d.g[k] = dt.g[j]; });
      const pezzi = [];
      for (const [forma, a, flat, na, nb, E, N] of d.g) { // E, N: angolo della cella da 1 km di questo pezzo
        const cx = E - ORIGINE[0], cy = N - ORIGINE[1];
        const n = flat.length / 2;
        const xs = new Float64Array(n), ys = new Float64Array(n), cum = new Float64Array(n);
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (let i = 0; i < n; i++) {
          xs[i] = cx + flat[2 * i]; ys[i] = cy + flat[2 * i + 1];
          if (i) cum[i] = cum[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
          x0 = Math.min(x0, xs[i]); x1 = Math.max(x1, xs[i]); y0 = Math.min(y0, ys[i]); y1 = Math.max(y1, ys[i]);
        }
        const sa = a + na, sb = a + nb, legami = [];
        for (const P of perForma.get(forma) || []) {
          const S0 = P.S[0], S1 = P.S[P.S.length - 1];
          if (sb <= S0 || sa > S1) continue;
          legami.push({ P, u0: tempoRaggiunge(P, Math.max(sa, S0)) - 1, u1: tempoLascia(P, Math.min(sb, S1)) + 1 });
        }
        if (legami.length) pezzi.push({ forma, a, n, xs, ys, cum, sa, sb, legami, x0, x1, y0, y1 });
      }
      tessere.get(chiave).pezzi = pezzi;
      cambiato = true;
    } catch (e) {
      tessere.get(chiave).pezzi = [];
      console.warn('mezzi: cella non caricata', chiave, e && e.message);
    } finally {
      IN_CARICA.delete(chiave);
    }
  }

  // ---------------------------------------------------------------- quota: i mezzi sui ponti stanno sul ponte (come strade.js)
  let pontiDi = -1, ponti = [];
  function quotaSu(x, y) {
    if (pontiDi !== costruiti.length) {
      pontiDi = costruiti.length;
      ponti = [];
      for (const r of costruiti) {
        for (const p of r.dati.ponti || []) {
          const a = p.r[0];
          let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          for (let i = 0; i < a.length; i += 2) { x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); y0 = Math.min(y0, a[i + 1]); y1 = Math.max(y1, a[i + 1]); }
          ponti.push({ a, sx: r.q.sx, sy: r.q.sy, x0, y0, x1, y1, z: p.z - zMin });
        }
      }
    }
    const q = quota(x, y);
    for (const p of ponti) {
      const lx = x - p.sx, ly = y - p.sy;
      if (lx >= p.x0 && lx <= p.x1 && ly >= p.y0 && ly <= p.y1 && dentroAnello(p.a, lx, ly)) return Math.max(q, p.z);
    }
    return q;
  }
  const dentroCostruito = (x, y) => costruiti.some(({ q }) => x >= q.sx && x < q.sx + q.L && y >= q.sy && y < q.sy + q.L);

  // ---------------------------------------------------------------- posizione lungo un pezzo
  const P_ = { x: 0, y: 0, dx: 1, dy: 0 };
  function punto(pz, s) { // allunga oltre le estremità lungo l'ultimo segmento
    const d = s - pz.a, cum = pz.cum, n = pz.n;
    let k;
    if (d <= 0) k = 0;
    else if (d >= cum[n - 1]) k = n - 2;
    else { let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; } k = lo; }
    const L = cum[k + 1] - cum[k] || 1e-6;
    const t = (d - cum[k]) / L;
    P_.x = pz.xs[k] + (pz.xs[k + 1] - pz.xs[k]) * t; P_.y = pz.ys[k] + (pz.ys[k + 1] - pz.ys[k]) * t;
    P_.dx = (pz.xs[k + 1] - pz.xs[k]) / L; P_.dy = (pz.ys[k + 1] - pz.ys[k]) / L;
  }

  // ---------------------------------------------------------------- aggiornamento
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), asseY = new THREE.Vector3(0, 1, 0), pp = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  let msTot = 0, nTick = 0; // quanto costa il calcolo dei mezzi (per le misure)
  let cambiato = true, ultimoTick = -1e9, ultimaChiave = '', nBus = 0, nTram = 0;
  let visti = []; // per scegliere il mezzo sotto il mouse: { x, y (scena), z, tipo, linea, cap, lungo }
  let puntatore = null;
  const passo = TOCCO ? 100 : 45; // ms tra due aggiornamenti (ogni aggiornamento con mezzi in vista ridisegna la scena: sul telefono 10 al secondo)
  const hover = document.createElement('div');
  hover.className = 'riquadro';
  hover.hidden = true;
  hover.style.zIndex = '6';
  hover.innerHTML = '<b class="m-linea"></b><br><span class="m-cap"></span><br><small class="m-nota"></small>';
  document.body.appendChild(hover);
  const hLinea = hover.querySelector('.m-linea'), hCap = hover.querySelector('.m-cap'), hNota = hover.querySelector('.m-nota');
  tela.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') puntatore = e.buttons === 0 ? [e.clientX, e.clientY] : null; });
  tela.addEventListener('pointerleave', () => { puntatore = null; hover.hidden = true; });
  const v3 = new THREE.Vector3();

  // Quale mezzo sta sotto il mouse. Va chiamata con la camera "a pixel" (conCameraAPixel di main.js), cioè con lo zoom e la
  // posizione con cui è stata disegnata l'immagine, se no il mezzo che si vede e quello che si trova non coincidono.
  function sotto() {
    if (!puntatore || !visti.length) { hover.hidden = true; return; }
    const r = tela.getBoundingClientRect();
    let meglio = null, dm = 1e9;
    for (const v of visti) {
      v3.set(v.x, v.z + 1.5, v.y).project(camera);
      const sx = r.left + ((v3.x + 1) / 2) * r.width, sy = r.top + ((1 - v3.y) / 2) * r.height;
      const d = Math.hypot(sx - puntatore[0], sy - puntatore[1]);
      const lim = Math.max(10, (v.lungo / mpp.value) * 0.5);
      if (d < lim && d < dm) { dm = d; meglio = v; }
    }
    if (!meglio) { hover.hidden = true; return; }
    hLinea.textContent = (meglio.tipo === 0 ? 'Tram ' : 'Bus ') + meglio.linea;
    hCap.textContent = (document.documentElement.lang === 'it' ? 'verso ' : 'to ') + meglio.cap;
    hNota.textContent = document.documentElement.lang === 'it' ? 'posizione simulata dagli orari GTT' : 'position simulated from the GTT timetable';
    hover.hidden = false;
    hover.style.left = '0'; hover.style.top = '0';
    hover.style.transform = `translate(${Math.min(innerWidth - 230, puntatore[0] + 14)}px, ${puntatore[1] + 16}px)`;
  }

  function nascondi() {
    let c = false;
    for (const m of tutteLeMesh) { if (m.visible || m.count) c = true; m.visible = false; m.count = 0; }
    nBus = nTram = 0; visti = []; hover.hidden = true;
    return c;
  }

  // Chiamata a ogni fotogramma da main.js, prima di disegnare. Torna vero se la scena va ridisegnata.
  function aggiorna(tms) {
    const metri = mpp.value;
    if (metri > MPP_QUALCUNO) { const c = nascondi(); ultimaChiave = ''; return c; }
    if (!avviato) avvia();
    if (!corse || fallito) return false;
    const adesso = secondiOra(tms);
    const [w, h] = misuraMappa();
    const cx = controlli.target.x + MEZZO_MONDO, cy = MEZZO_MONDO - controlli.target.z;
    const R = 0.5 * Math.hypot(w, h) * metri * 1.25 + 40; // metri attorno a dove si guarda
    const chiave = scorre ? '' : [Math.round(adesso), Math.round(cx / 4), Math.round(cy / 4), Math.round(R), metri.toFixed(2), costruiti.length].join(',');
    if (scorre ? tms - ultimoTick < passo : (chiave === ultimaChiave && !cambiato)) { return false; }
    ultimoTick = tms; ultimaChiave = chiave; cambiato = false;
    const inizio = performance.now();

    // quali quadrati servono: quelli che toccano il disco
    for (let i = Math.floor((cx - R) / 1000); i <= Math.floor((cx + R) / 1000); i++) {
      for (let j = Math.floor((cy - R) / 1000); j <= Math.floor((cy + R) / 1000); j++) {
        const k = `${387910 + Math.floor((ORIGINE[0] + i * 1000 - 387910) / 4000) * 4000}_${4984205 + Math.floor((ORIGINE[1] + j * 1000 - 4984205) / 4000) * 4000}`; // blocco da 4 km, come data/lontano
        if (celleConDati.has(k) && !tessere.has(k) && IN_CARICA.size < 4) caricaTessera(k);
      }
    }
    const tutti = metri <= MPP_TUTTI;
    let nb = 0, nt = 0;
    for (const M of MODELLI) M.n = 0;
    for (const m of tutteLeMesh) m._n = 0;
    const nuovi = [];
    const R2 = R * R;
    for (const t of tessere.values()) {
      if (!t.pezzi) continue;
      for (const pz of t.pezzi) {
        if (pz.x1 < cx - R || pz.x0 > cx + R || pz.y1 < cy - R || pz.y0 > cy + R) continue;
        for (const lg of pz.legami) {
          const o = lg.P.o;
          for (const dopo of [0, 86400]) { // le corse dopo mezzanotte appartengono al servizio del giorno prima
            const ora_ = adesso + dopo;
            for (let i = primoNonMinore(o, ora_ - lg.u1); i < o.length && o[i] <= ora_ - lg.u0; i++) {
              if (!tutti && o[i] % 3 !== 0) continue;
              const s = metriA(lg.P, ora_ - o[i]);
              if (s < pz.sa || s >= pz.sb) continue;
              punto(pz, s);
              const dx = P_.x - cx, dy = P_.y - cy;
              if (dx * dx + dy * dy > R2 || !dentroCostruito(P_.x, P_.y)) continue;
              const tipo = corse.forme[lg.P.f], linea = corse.linee[lg.P.l][0], cap = corse.capolinea[lg.P.c];
              const M = MODELLI[modello(tipo, linea, o[i])];
              if (M.n >= M.max) continue;
              M.n++;
              if (tipo === 1) nb++; else nt++;
              let dietro = 0; // metri tra la testa del mezzo e il davanti del pezzo
              M.pezzi.forEach((pc, k) => {
                const sk = s - dietro - pc.L / 2;
                dietro += pc.L;
                // direzione su 6 m, per non scattare agli spigoli del percorso
                punto(pz, sk + 3); const ax = P_.x, ay = P_.y; punto(pz, sk - 3);
                const ang = Math.atan2(ay - P_.y, ax - P_.x);
                punto(pz, sk);
                qq.setFromAxisAngle(asseY, ang);
                const z = quotaSu(P_.x, P_.y);
                pp.set(P_.x - MEZZO_MONDO, z, MEZZO_MONDO - P_.y);
                pc.m.setMatrixAt(pc.m._n++, m4.compose(pp, qq, sc));
                if (k === M.pezzi.length >> 1) nuovi.push({ x: pp.x, y: pp.z, z, tipo, linea, cap, lungo: M.lungo });
              });
            }
          }
        }
      }
    }
    const cambia = nb !== nBus || nt !== nTram || nb || nt;
    nBus = nb; nTram = nt;
    for (const m of tutteLeMesh) { m.count = m._n; m.visible = m._n > 0; m.instanceMatrix.needsUpdate = true; }
    visti = nuovi;
    if (!puntatore) hover.hidden = true;
    msTot += performance.now() - inizio; nTick++;
    return !!cambia;
  }

  return {
    aggiorna, sotto,
    // per le prove: quanti mezzi si disegnano adesso, a che ora, quali quadrati sono arrivati
    stato: () => ({ msMedio: nTick ? +(msTot / nTick).toFixed(3) : 0, calcoli: nTick, bus: nBus, tram: nTram, pronto: !!corse, fallito, ora: oraFissa === null ? 'adesso' : oraFissa, scorre,
      tessere: [...tessere.values()].filter((t) => t.pezzi).length, inCarica: IN_CARICA.size, corse: corse ? corse.pattern.reduce((n, p) => n + p.o.length, 0) : 0 }),
    visti: () => visti.map((v) => ({ ...v })),
  };
}
