// Stazione di Torino Porta Susa (la nuova, 2009-2012), progetto AREP (Duthilleul, Tricaud, d'Ascia, Magnaghi). Quadrato
// q_394910_4991205 (angolo sud-ovest UTM 394910, 4991205). Coordinate: metri dall'angolo sud-ovest del quadrato.
// Misure ed etichette: ricerca/misure/portasusa.md.
//
// COME È FATTA
// Una galleria di vetro e acciaio, lunga e stretta, a sezione di mezza ellisse: archi d'acciaio a passo regolare, pelle di vetro
// e in alto una fascia di vetro con celle fotovoltaiche. Sta in una trincea (i binari sono sotto terra) e corre da sud-sud-ovest
// (corso Bolzano) a nord-nord-est. Le due testate sono mezze ellissi di vetro con una pensilina bassa sopra gli ingressi.
//   pezzo della carta "STAZIONE FERROVIARIA TORINO PORTA SUSA": un solo pezzo, pianta quasi rettangolare 380 x 33 m,
//   base 239,2 e gronda 262,2 (verificato: carta del 05/12/2026). Lo nascondo e rifaccio tutto.
// Verificato: lunghezza 385 m, altezza da 13 a 19 m, struttura semicilindrica in acciaio e vetro, parte alta delle vetrate con
//   celle fotovoltaiche (it.wikipedia "Stazione di Torino Porta Susa", letta il 09/12/2026).
// Dedotto: la volta sta alla quota della strada (mediana del terreno ai due lati) e sotto c'è la trincea di cemento fino al fondo;
//   altezza al colmo = gronda della carta meno la quota della strada (circa 18 m, dentro 13-19 di it.wikipedia).
// Stima (foto di Commons: Torino_Porta_Susa_2014_03, Torino_PortaSusa_galleria, Porta_Susa_train_station_@_Turin_(2),
//   Torino_Porta_Susa_solar_panel, Torino_Porta_Susa_2016_1, Entree-rue-torino-porta-susa2): altezza alle testate (13 m),
//   passo e spessore degli archi, colori, fascia fotovoltaica, pensiline e vetrata delle testate.
// Notte (10/12): prima si accendeva una campata su otto, a caso (finestre qualsiasi dei monumenti). Ora tutta la pelle di vetro
//   è accesa da dentro, bianco caldo. Stima: nessuna foto vera di notte da fuori trovata su Commons.
// Non fatti: i quattro cavalconi (passerelle) dentro la galleria e i passaggi delle strade, che non si vedono da fuori;
//   i piccoli pezzi "ferroviario" lungo il lato est (scale, sotto il livello della strada): li lascio come sono.
import { gronda } from './mon-comuni.js';

const VETRO = '#9db3bb', FV = '#6d7e8b', ACCIAIO = '#596068', TESTATA = '#6a8190', CORNICE = '#d6dad9',
  CEMENTO = '#aaa79e', PENSILINA = '#d2d5d3', VETRINA = '#2f3b46', PIANO = '#c9c6bc';

export default {
  nome: 'Stazione di Porta Susa',
  quadrato: 'q_394910_4991205',
  costruisci(t) {
    const { pezzoVicino, nascosti, pianta, anello, quota, metti, triangoli, scatola, poligono, LISCIO } = t;
    const p = pezzoVicino(76.5, 581.4);
    if (!p || p.d > 4 || !/PORTA SUSA/i.test(p.e.n || '') || p.e.d !== 'ferroviario') return false;
    const alt = gronda(t, p.e);
    nascosti.add(p.i);

    // ---------- asse della galleria (dalla pianta della carta)
    const P0 = pianta([[p.e, p.i]]);
    if (P0.lu < 300 || P0.lv > 45) return false;
    const L = P0.lu, W = P0.lv, c = Math.cos(P0.ang), s = Math.sin(P0.ang);
    const mondo = (u, v) => [P0.cx + c * u - s * v, P0.cy + s * u + c * v];
    // quota della strada: mediana del terreno ai due lati; fondo della trincea: il punto più basso lungo l'asse
    const lati = [];
    for (let k = 0; k <= 10; k++) for (const v of [-W / 2 - 14, W / 2 + 14]) { const [x, y] = mondo((k / 10 - 0.5) * L * 0.9, v); lati.push(quota(x, y)); }
    lati.sort((a, b) => a - b);
    const zS = lati[lati.length >> 1];
    let zF = zS;
    for (let k = 0; k <= 20; k++) { const [x, y] = mondo((k / 20 - 0.5) * L * 0.95, 0); zF = Math.min(zF, quota(x, y)); }
    zF -= 0.4;
    const hMid = alt - zS, hEnd = Math.min(13, hMid - 2);
    const a = W / 2 - 0.45;                                          // mezza larghezza della volta
    const hAt = (u) => { const q = Math.min(1, Math.max(0, u / L + 0.5)); return hEnd + (hMid - hEnd) * Math.pow(Math.sin(Math.PI * q), 0.8); };

    // ---------- trincea di cemento: riempie il vano fino alla strada
    const ring = anello(p.e);
    poligono(ring, zF, zS - zF, CEMENTO, LISCIO);

    // ---------- volta: archi e pelle
    const NS = 40, NJ = 16, T = (j) => (j / NJ) * Math.PI;
    const arco = (u, off = 0) => {
      const h = hAt(u) + off, r = a + off, out = [];
      for (let j = 0; j <= NJ; j++) out.push([u, zS + h * Math.sin(T(j)), r * Math.cos(T(j))]);
      return out;
    };
    const quad = (v, A, B, C, D) => v.push(...A, ...B, ...C, ...A, ...C, ...D);
    const uOf = (i) => -L / 2 + (L * i) / NS;
    // di notte la galleria è illuminata da dentro: tutta accesa, piena in basso, più debole in alto dove ci sono le celle
    const acceso = (forza) => ({ liscio: true, vetro: 1, dentro: forza });
    for (let i = 0; i < NS; i++) {
      const A = arco(uOf(i)), B = arco(uOf(i + 1)), basso = [], vet = [], fv = [];
      for (let j = 0; j < NJ; j++) {
        const alta = j >= 4 && j < NJ - 4;                            // fascia alta: celle fotovoltaiche
        quad(alta ? fv : (j < 2 || j >= NJ - 2 ? basso : vet), A[j], A[j + 1], B[j + 1], B[j]);
      }
      metti(triangoli(basso), VETRO, P0.cx, P0.cy, 0, P0.ang, acceso(1));
      metti(triangoli(vet), VETRO, P0.cx, P0.cy, 0, P0.ang, acceso(0.62));
      metti(triangoli(fv), FV, P0.cx, P0.cy, 0, P0.ang, acceso(0.36));
    }
    const archi = [];
    const mezzo = 0.25;
    for (let i = 0; i <= NS; i++) {
      const u = uOf(i), fine = i === 0 || i === NS, w = fine ? 0.5 : mezzo, off = fine ? 0.9 : 0.55;
      const I = arco(u), O = arco(u, off), I0 = arco(u - w), I1 = arco(u + w), O0 = arco(u - w, off), O1 = arco(u + w, off);
      const v = [];
      for (let j = 0; j < NJ; j++) {
        quad(v, O0[j], O0[j + 1], O1[j + 1], O1[j]);                  // faccia esterna
        quad(v, I0[j], I0[j + 1], O0[j + 1], O0[j]);                  // fianco verso sud-sud-ovest
        quad(v, I1[j], O1[j], O1[j + 1], I1[j + 1]);                  // fianco verso nord-nord-est
      }
      if (fine) metti(triangoli(v), CORNICE, P0.cx, P0.cy, 0, P0.ang, LISCIO); else archi.push(...v);
      void I; void O;
    }
    metti(triangoli(archi), ACCIAIO, P0.cx, P0.cy, 0, P0.ang, LISCIO);

    // ---------- le due testate: mezza ellisse di vetro con montanti e traversi, pensilina, vetrina, pedana
    for (const sg of [-1, 1]) {
      const u = sg * L / 2, h = hAt(u), cen = [u, zS, 0], fan = [], mon = [];
      const E = arco(u);
      for (let j = 0; j < NJ; j++) fan.push(...cen, ...E[j], ...E[j + 1]);
      metti(triangoli(fan), TESTATA, P0.cx, P0.cy, 0, P0.ang, acceso(0.62));
      const fuori = sg * 0.3;
      for (let k = -3; k <= 3; k++) {                                  // montanti
        const z = k * a / 4, y = zS + h * Math.sqrt(1 - (z / a) ** 2), w = 0.14;
        quad(mon, [u + fuori, zS, z - w], [u + fuori, zS, z + w], [u + fuori, y, z + w], [u + fuori, y, z - w]);
      }
      for (const q of [4.2, 8.2]) {                                    // traversi
        if (q >= h) continue;
        const z = a * Math.sqrt(1 - (q / h) ** 2);
        quad(mon, [u + fuori, zS + q - 0.12, -z], [u + fuori, zS + q - 0.12, z], [u + fuori, zS + q + 0.12, z], [u + fuori, zS + q + 0.12, -z]);
      }
      metti(triangoli(mon), ACCIAIO, P0.cx, P0.cy, 0, P0.ang, LISCIO);
      // pensilina bassa sopra gli ingressi (stima dalla foto 2016_1 e 2014_03: larga circa 20 m, sporge circa 4 m)
      const [px, py] = mondo(u + sg * 2.0, 0);
      metti(scatola(4.2, 0.7, 20), PENSILINA, px, py, zS + 4.2, P0.ang, LISCIO);
      const [vx, vy] = mondo(u + sg * 0.15, 0);
      metti(scatola(0.4, 4.2, 20), VETRINA, vx, vy, zS, P0.ang, acceso(1));
      for (const z of [-10, 10]) {
        const [qx, qy] = mondo(u + sg * 3.8, z);
        metti(scatola(0.4, 4.2, 0.4), ACCIAIO, qx, qy, zS, P0.ang, LISCIO);
      }
      const [dx, dy] = mondo(u + sg * 2.6, 0);
      metti(scatola(5.2, 0.7, W - 1), PIANO, dx, dy, zS - 0.5, P0.ang, LISCIO);
    }
  },
};
