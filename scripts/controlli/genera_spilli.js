// Posizioni degli spilli "i" (11/12/2026) -> web/spilli-dati.js. Da rifare quando si aggiunge o si sposta un monumento
// (un monumento che manca ha comunque lo spillo, ma solo quando il suo quadrato è costruito, cioè da vicino).
// Uso: aprire la pagina locale (torino-pixel.html), incollare questo file nella console, copiare il testo che torna in
// window.spilliTesto e salvarlo come web/spilli-dati.js. Va a visitare ogni quadrato con un monumento (circa un minuto) e
// legge il riquadro dei suoi triangoli (window.mappa.ancore). La pagina deve restare in vista.
(async () => {
  const m = window.mappa;
  const { MONUMENTI } = await import(new URL('monumenti-dati.js', location.href).href);
  const { ORIGINE_MONDO } = await import(new URL('mondo.js', location.href).href);
  const MEZZO = -m.scenaX(0), attesa = (ms) => new Promise((r) => setTimeout(r, ms));
  const nomi = new Set(MONUMENTI.map((x) => x.nome)), riquadri = new Map();
  const leggi = () => {
    for (const [k, a] of m.ancore) {
      const nome = m.luoghi[k].monumento || m.luoghi[k].nome;
      if (!nomi.has(nome)) continue;
      const b = riquadri.get(nome);
      if (!b) riquadri.set(nome, { ...a });
      else Object.assign(b, { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), z0: Math.min(a.z0, b.z0), z1: Math.max(a.z1, b.z1), y: Math.max(a.y, b.y) });
    }
  };
  const ids = [...new Set(MONUMENTI.map((x) => x.quadrato || 'centro'))];
  for (const id of ids) {
    const q = m.quadrati.elenco.find((x) => x.id === id);
    if (!q) { console.warn('quadrato non in elenco', id); continue; }
    m.vai({ x: q.sx + q.L / 2, y: q.sy + q.L / 2, zoom: 1 });
    const t0 = Date.now();
    while (!q.costruito && Date.now() - t0 < 60000) await attesa(200);
    await attesa(300);
    if (!q.costruito) console.warn('non costruito', id);
    leggi();
  }
  const righe = MONUMENTI.map((x) => x.nome).filter((n, i, t) => t.indexOf(n) === i && riquadri.has(n)).map((n) => {
    const a = riquadri.get(n);
    return [n, +((a.x0 + a.x1) / 2 + MEZZO + ORIGINE_MONDO[0]).toFixed(1), +(MEZZO - (a.z0 + a.z1) / 2 + ORIGINE_MONDO[1]).toFixed(1), +(a.y + 2 + m.zMin).toFixed(1)];
  });
  const senza = [...nomi].filter((n) => !riquadri.has(n));
  window.spilliTesto = '// Posizioni degli spilli "i". Si rifa con scripts/controlli/genera_spilli.js (vedi la testa di quel file).\n'
    + '// [nome del monumento, E, N (UTM 32N), quota della punta in m s.l.m.]\nexport const SPILLI = [\n'
    + righe.map((r) => '  ' + JSON.stringify(r) + ',\n').join('') + '];\n';
  return { quanti: righe.length, senza };
})();
