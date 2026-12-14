// Sottopassi e gallerie stradali (13/12/2026). I dati arrivano da scripts/sottopassi.py: la chiave `sottopassi` del quadrato.
// Ogni voce: t = 'c' (tratto COPERTO: sopra c'e' il terreno, gia' alzato dai dati) oppure 'r' (rampa aperta, in trincea);
// p = linea in metri del quadrato [x0, y0, x1, y1, ...]; l = larghezza della strada; f = quota del fondo prima della correzione (solo 'c').
// Cosa disegna:
//  - muri di sostegno ai due lati delle rampe e delle estremita' dei tratti coperti, dal fondo della strada fino al terreno attorno;
//  - l'imbocco: una parete scura alla fine di ogni tratto coperto, dal fondo alla volta (4,8 m al massimo).
// Lungo il tratto coperto non disegna niente: la strada non si deve vedere.
export async function aggiungiSottopassi({ THREE, scena, quota, scenaX, scenaZ, dati, stilizza, zMin }) {
  const lista = dati.sottopassi;
  if (!lista || !lista.length) return { aggiorna() {}, conta: { sottopassi: 0 } };
  const L = dati.lato;
  const pos = [], col = [];
  const CEMENTO = new THREE.Color('#8a8680'), CEMENTO_ALTO = new THREE.Color('#b3aea6'), BUIO = new THREE.Color('#17171c');
  // un quadrilatero (due triangoli) tra due punti in basso e due in alto, sempre con un lato visibile da entrambe le parti
  function quad(a, b, c, d, colore) {
    for (const v of [a, b, c, a, c, d]) { pos.push(v[0], v[1], v[2]); col.push(colore.r, colore.g, colore.b); }
  }
  const dentro = (x, y) => x > 2.5 && x < L - 2.5 && y > 2.5 && y < L - 2.5;
  let muri = 0, imbocchi = 0;
  for (const s of lista) {
    const P = s.p, n = P.length / 2, mezza = s.l / 2;
    if (n < 2) continue;
    // direzione e lunghezza di ogni segmento
    const seg = [];
    for (let i = 0; i < n - 1; i++) {
      const dx = P[2 * i + 2] - P[2 * i], dy = P[2 * i + 3] - P[2 * i + 1], m = Math.hypot(dx, dy);
      if (m > 0.01) seg.push({ x: P[2 * i], y: P[2 * i + 1], ux: dx / m, uy: dy / m, m });
    }
    // muri di sostegno (13/12): la trincea ha un profilo unico lungo l'asse (s.f = quota del fondo ogni 2,5 m, s.m = mezza larghezza
    // della carreggiata): il muro e' un nastro dritto a s.m dall'asse, alto 1,3 m sopra il fondo; la scarpata sopra e' nel terreno
    if (s.t === 'r' && s.f && s.m) {
      const lung = [0];
      for (const q of seg) lung.push(lung[lung.length - 1] + q.m);
      const punto = (a) => { // posizione e normale sull'asse a distanza a dall'inizio
        let k = 0;
        while (k < seg.length - 1 && a > lung[k + 1]) k++;
        const q = seg[k], t = Math.min(Math.max(a - lung[k], 0), q.m);
        return { x: q.x + q.ux * t, y: q.y + q.uy * t, nx: -q.uy, ny: q.ux };
      };
      const nS = s.f.length;
      for (let i = 0; i < nS - 1; i++) {
        const a0 = i * 2.5, a1 = Math.min((i + 1) * 2.5, lung[lung.length - 1]);
        if (a1 <= a0) continue;
        const p0 = punto(a0), p1 = punto(a1);
        const z0 = s.f[i] - zMin + 0.02, z1 = s.f[i + 1] - zMin + 0.02;
        for (const sg of [-1, 1]) {
          const A = [scenaX(p0.x + p0.nx * sg * s.m), z0, scenaZ(p0.y + p0.ny * sg * s.m)], B = [scenaX(p1.x + p1.nx * sg * s.m), z1, scenaZ(p1.y + p1.ny * sg * s.m)];
          if (!dentro(p0.x + p0.nx * sg * s.m, p0.y + p0.ny * sg * s.m) || !dentro(p1.x + p1.nx * sg * s.m, p1.y + p1.ny * sg * s.m)) continue;
          const A1 = [A[0], z0 + 1.3, A[2]], B1 = [B[0], z1 + 1.3, B[2]];
          quad(A, B, B1, A1, CEMENTO);
          const A2 = [scenaX(p0.x + p0.nx * sg * (s.m + 0.5)), z0 + 1.3, scenaZ(p0.y + p0.ny * sg * (s.m + 0.5))], B2 = [scenaX(p1.x + p1.nx * sg * (s.m + 0.5)), z1 + 1.3, scenaZ(p1.y + p1.ny * sg * (s.m + 0.5))];
          quad(A1, B1, B2, A2, CEMENTO_ALTO);
          muri++;
        }
      }
    }
    // imbocchi: alle estremita' dei tratti coperti, se non stanno sul bordo del quadrato
    if (s.t === 'c' && seg.length) {
      for (const fine of [0, 1]) {
        const q = fine ? seg[seg.length - 1] : seg[0];
        const x = fine ? q.x + q.ux * q.m : q.x, y = fine ? q.y + q.uy * q.m : q.y;
        if (!dentro(x, y)) continue;
        const dir = fine ? 1 : -1; // verso l'esterno del tratto coperto
        const ux = q.ux * dir, uy = q.uy * dir;
        const idx = fine ? s.f.length - 1 : 0;
        const fondo = s.f && s.f[idx] != null ? s.f[idx] : null;
        if (fondo == null) continue;
        const zf = fondo - zMin + 0.05;
        const interna = quota(x - ux * 3, y - uy * 3) ;       // terreno sopra il tratto, subito dentro
        const alto = Math.min(zf + 4.8, interna + 0.2);
        if (alto - zf < 1.2) continue;
        const nx = -uy, ny = ux, mezzo = mezza + 0.3;
        const px = x + ux * 0.15, py = y + uy * 0.15;           // un soffio fuori dal terreno alzato, per non sparire dentro
        const A = [scenaX(px - nx * mezzo), zf, scenaZ(py - ny * mezzo)], B = [scenaX(px + nx * mezzo), zf, scenaZ(py + ny * mezzo)];
        quad(A, B, [B[0], alto, B[2]], [A[0], alto, A[2]], BUIO);
        imbocchi++;
      }
    }
  }
  if (!pos.length) return { aggiorna() {}, conta: { sottopassi: lista.length, muri, imbocchi } };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, stilizza(m, { oggetto: 'pieno' }));
  mesh.receiveShadow = true;
  scena.add(mesh);
  return { aggiorna() {}, conta: { sottopassi: lista.length, muri, imbocchi } };
}
