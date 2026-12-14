// I portici in 3D (07/11/2026). Lorenzo: «citazione omessa».
// Prima erano solo dipinti: archi scuri sul muro e pavimento più scuro. Ora sotto il portico il palazzo è vuoto.
// Chi fa cosa:
// - dove: le "aree a porticato" della carta tecnica del Comune (dati.portici, CC BY 4.0). Stanno dentro la pianta
//   del palazzo (194 su 206 coperte per più del 95%, misurato il 07/11/2026): la carta disegna il palazzo con la
//   pianta dei piani alti, portico compreso. Quindi sotto quella striscia il piano terra si svuota;
// - come (questo file): per ogni lato del palazzo trova i tratti che danno su un portico e quanto è profondo;
//   web/main.js poi disegna davanti pilastri e archi, dietro il muro dei negozi, ai capi un muro di chiusura;
// - misure, stime dichiarate: altezza del portico il 29% dell'altezza del palazzo, tra 4,5 e 8 m (foto di Piazza
//   Vittorio: gli archi arrivano al 28-32% della facciata; Via Roma circa 7,5 m in un documento del 1911); un arco
//   ogni 4,5 m circa su pilastri da 90 cm (foto di Via Po). La profondità invece è quella della carta.
export const PORTICO = { passo: 4.5, pilastro: 0.9, spessore: 0.8, quota: 0.29, minimo: 4.5, massimo: 8 };

export function creaPortici({ dati, dentroAnello }) {
  const CELLA = 25;
  const griglia = new Map();
  const chiave = (i, j) => i * 100003 + j;
  // dati.portici_edifici (se c'è, file di un quadrato): i portici INTERI che toccano il quadrato, anche quelli tagliati sul
  // bordo; i muri degli edifici vicini alla giuntura li vedono per intero (scripts/dividi_quadrati.py)
  const portici = (dati.portici_edifici || dati.portici).map((r) => {
    const a = r[0];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < a.length; i += 2) {
      x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); y0 = Math.min(y0, a[i + 1]); y1 = Math.max(y1, a[i + 1]);
    }
    return { r, x0, y0, x1, y1 };
  });
  portici.forEach((p, n) => {
    for (let i = Math.floor(p.x0 / CELLA); i <= Math.floor(p.x1 / CELLA); i++) {
      for (let j = Math.floor(p.y0 / CELLA); j <= Math.floor(p.y1 / CELLA); j++) {
        const k = chiave(i, j);
        if (!griglia.has(k)) griglia.set(k, []);
        griglia.get(k).push(n);
      }
    }
  });
  function suPortico(x, y) {
    const lista = griglia.get(chiave(Math.floor(x / CELLA), Math.floor(y / CELLA)));
    if (!lista) return false;
    for (const n of lista) {
      const p = portici[n];
      if (x < p.x0 || x > p.x1 || y < p.y0 || y > p.y1) continue;
      if (dentroAnello(p.r[0], x, y) && !p.r.slice(1).some((h) => dentroAnello(h, x, y))) return true;
    }
    return false;
  }
  // c'è almeno un portico vicino a questo lato? (per non provare punto per punto tutti i muri della città)
  function vicino(x0, y0, x1, y1) {
    for (let i = Math.floor((Math.min(x0, x1) - 2) / CELLA); i <= Math.floor((Math.max(x0, x1) + 2) / CELLA); i++) {
      for (let j = Math.floor((Math.min(y0, y1) - 2) / CELLA); j <= Math.floor((Math.max(y0, y1) + 2) / CELLA); j++) {
        if (griglia.has(chiave(i, j))) return true;
      }
    }
    return false;
  }
  // Un lato del palazzo (contorno antiorario: l'interno è a sinistra): i tratti [s0, s1] in metri dall'inizio del
  // lato che danno su un portico, con la profondità d. "apertura" = tratto corto che entra nel portico di un altro
  // lato (l'arco sul fianco, all'angolo dell'isolato): lì il vuoto continua, niente muro di fondo.
  function tratti(x0, y0, x1, y1) {
    const L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 2 || !vicino(x0, y0, x1, y1)) return [];
    const tx = (x1 - x0) / L, ty = (y1 - y0) / L, nx = -ty, ny = tx;
    const n = Math.max(1, Math.round(L / 0.5)), ds = L / n;
    const dentro = [];
    for (let k = 0; k < n; k++) {
      const s = (k + 0.5) * ds;
      dentro.push(suPortico(x0 + tx * s + nx * 0.8, y0 + ty * s + ny * 0.8));
    }
    let tr = [];
    for (let k = 0; k < n;) {
      if (!dentro[k]) { k++; continue; }
      let j = k;
      while (j + 1 < n && dentro[j + 1]) j++;
      tr.push([k * ds, (j + 1) * ds]);
      k = j + 1;
    }
    // buchi piccoli (un pilastro della carta, un errore di disegno) si chiudono; i pezzetti si tolgono
    const uniti = [];
    for (const t of tr) {
      if (uniti.length && t[0] - uniti[uniti.length - 1][1] <= 1.0) uniti[uniti.length - 1][1] = t[1];
      else uniti.push(t.slice());
    }
    tr = uniti.filter(([a, b]) => b - a >= 2);
    return tr.map(([s0, s1]) => {
      if (s0 < 0.6) s0 = 0;
      if (L - s1 < 0.6) s1 = L;
      const prof = [];
      const m = Math.max(1, Math.round((s1 - s0) / 3));
      for (let i = 0; i < m; i++) {
        const s = s0 + ((i + 0.5) * (s1 - s0)) / m;
        let d = 0.8;
        while (d < 10 && suPortico(x0 + tx * s + nx * d, y0 + ty * s + ny * d)) d += 0.25;
        prof.push(d - 0.125);
      }
      prof.sort((a, b) => a - b);
      const d = Math.max(1.5, prof[Math.floor(prof.length / 2)]);
      return { s0, s1, d, apertura: d > 9.5 && s1 - s0 < 12 };
    });
  }
  return { suPortico, tratti, conta: portici.length };
}
