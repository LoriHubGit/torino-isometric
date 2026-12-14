// Villa della Regina (parte sud) (25/11/2026): nel quadrato angolo sud-est (angolo sud-ovest UTM 397910, 4989205).
// Non costruisce niente: la villa intera (anche questa parte) è costruita da `mon-villaregina.js` nel quadrato est, dove le y di
// questo quadrato diventano y - 1000. Qui si nascondono solo i pezzi della carta che appartengono alla villa:
//   224 ala ovest, 418 padiglione ovest (con il corpo basso), 228 e 241 padiglione dei Solinghi.
// Dopo aver nascosto torna false: niente geometria, quindi niente secondo spillo. Il pezzo 787 (5 m, vicino) non è della villa: resta.
//
// 06/12/2026: qui stanno anche le terrazze piane del giardino che cadono nel quadrato sud (campo `spiana`, vedi main.js spianaTerreno):
// il rilievo a celle da 5 m e' un pendio liscio, ma Grotta, Fontana del Mascherone e Belvedere (costruiti da mon-villaregina.js)
// stanno su piazzali piani. Le quote (m s.l.m.) sono quelle dei piani costruiti; poligoni in (u, v) come in mon-villaregina.js
// (u lungo la facciata a 49,9 gradi, origine (399,5; 3,7) del quadrato est) e portati qui con y + 1000.
const AL = (49.9 * Math.PI) / 180, UC = -5.2, RE = 10.5, VC = -9.5;
const aXY = (u, v) => [399.5 + Math.cos(AL) * u - Math.sin(AL) * v, 3.7 + Math.sin(AL) * u + Math.cos(AL) * v + 1000];
const rett = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => aXY(u, v));
function uEsedra(r, vTesta = 1.0, passi = 12) {                  // stessa fossa dell'esedra di mon-villaregina.js (qui la parte con y < 0)
  const p = [[UC + r, vTesta], [UC + r, VC]];
  for (let k = 1; k <= passi; k++) { const th = (k / passi) * Math.PI; p.push([UC + r * Math.cos(th), VC - r * Math.sin(th)]); }
  p.push([UC - r, vTesta]);
  return p.map(([u, v]) => aXY(u, v));
}
export default {
  nome: 'Villa della Regina',
  quadrato: 'q_397910_4989205',
  spiana: [
    { quota: 292.5, poligono: uEsedra(RE + 0.6) },                // fossa dell'esedra (la sua parte a sud)
    { quota: 300.2, poligono: rett(-22, 11, -40, -56) },          // piazzale della vasca e della Grotta del Re Selvaggio
    { quota: 310.7, poligono: rett(-13, 2, -76.5, -87.2) },       // piazzale della Fontana del Mascherone
    { quota: 313.6, poligono: rett(-21, 10, -88.2, -100) },       // piazzale del Belvedere Superiore
  ],
  costruisci(t) {
    const attesi = [[378.5, 993.3, 308.30], [372.9, 986.1, 311.95], [326.3, 912.2, 316.85], [323.9, 910.0, 323.28]];
    for (const [x, y, g] of attesi) {
      const p = t.pezzoVicino(x, y);
      if (p && p.d < 3 && Math.abs(p.e.g - g) < 0.3) t.nascosti.add(p.i);
    }
    return false;
  },
};
