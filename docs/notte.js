// La notte (21/11/2026). Lorenzo: «citazione omessa».
// Resoconto, foto e scelte: ricerca/blocco_21-11/notte.md. Foto vere guardate: foto/2026-11-21_notte/riferimenti/.
//
// Chi fa cosa (di giorno niente di tutto questo si accende: ogni pezzo sta dietro "se notte"):
// 1) TONI. Sole e ombre restano gli stessi del giorno (fa da luna): ogni superficie cade ancora in uno dei 4 toni,
//    ma i toni diventano blu scuri. Così i palazzi si leggono come di giorno, solo al buio.
// 2) FOGLIO DELLE LUCI. Un'immagine grande come la mappa (un punto ogni 1-2 metri), fatta una volta sola quando si
//    accende la notte: per ogni punto dice quanta luce di lampione arriva a terra, se lì le facciate sono illuminate,
//    e a che quota sta il suolo. Ogni pixel disegnato la legge e si schiarisce: piena a terra, sempre meno salendo
//    sui muri. Non c'è una luce vera per ogni lampione: mille lampioni costano come uno.
// 3) FINESTRE. Lo stesso disegno delle finestre del giorno (stili.js) chiede qui, finestra per finestra, se è accesa
//    e con che luce. La risposta viene da un numero fisso (muro, colonna, piano): non cambia girando né ricaricando.
// 4) FARI. I monumenti che nelle foto vere sono illuminati prendono una luce sulle facciate (tabella FARI).
// 5) PUNTINI. La lanterna di ogni lampione è un puntino luminoso; il passaggio finale gli mette attorno un piccolo alone.
// 6) TAVOLOZZA. Di notte il passaggio finale usa una seconda tavolozza fissa: blu e viola scuri per la città, più
//    i colori chiari del giorno per ciò che è illuminato. Resta pixel art: pochi colori, scelti a mano.
import * as THREE from 'three';

export const CIELO_GIORNO = '#a9c7d8';
export const CIELO_NOTTE = '#151a33'; // il colore dato alla scena; sullo schermo esce un po' diverso: CIELO_NOTTE_PAGINA, più sotto

// ------------------------------------------------------------ colori
// I 4 toni di notte: moltiplicatori [rosso, verde, blu] nello spazio dello schermo, come i toni del giorno in stili.js.
export const TONI_NOTTE = { luce: [0.42, 0.48, 0.74], mezzo: [0.33, 0.38, 0.63], buio: [0.24, 0.28, 0.51], profondo: [0.18, 0.21, 0.42] };
// Luci (colori dello schermo). Finestre: calda = lampadina, ambra = paralume o tenda, neutra = luce bianca calda,
// tv = televisore, scala = scala condominiale, ufficio = neon. Il resto: vetrine, lampioni, semafori, fermate.
export const LUCI = {
  calda: '#ffd27a', ambra: '#f5a850', neutra: '#fff0cc', tv: '#9cc0f5', scala: '#dcebc6', ufficio: '#e8f1ff',
  vetrina: '#fff4d6', lampione: '#ffc470', globo: '#fff0c8', rosso: '#ff5040', verde: '#58e880', palina: '#7fc4f2',
};
// tre forze per ogni luce (nello spazio lineare: sullo schermo circa 100%, 80%, 63%)
const LIVELLI = [1, 0.62, 0.36];
// luce che arriva sulle cose (moltiplica il colore vero della superficie)
const SU_COSE = { lampione: [1.0, 0.74, 0.42], bianca: [0.92, 0.9, 0.8], facciata: [1.0, 0.86, 0.6] };
// quanta tinta resta alle superfici al buio (1 = tutta, 0 = solo grigio-blu): di notte i colori quasi spariscono
const TINTA_NOTTE = 0.4;

const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const v3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join(', ')})`;
const pot = (t) => t.map((x) => Math.pow(x, 2.2));

// quanto è chiaro un colore (0 nero, 1 bianco), nella scala OKLab (quella usata da stili.js per la tavolozza)
function chiarezza(hex) {
  const [r, g, b] = lin(hex);
  return 0.2105 * Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b) + 0.7936 * Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b)
    - 0.0041 * Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
}
// il colore che esce dal passaggio finale (stili.js, glslFinale) per un colore lineare: così in tavolozza c'è proprio lui
function comeEsce(l, saturazione) {
  const s = l.map((x) => Math.pow(Math.max(0, Math.min(1, x)), 1 / 2.2));
  const g = 0.299 * s[0] + 0.587 * s[1] + 0.114 * s[2];
  return '#' + s.map((x) => Math.round(255 * Math.max(0, Math.min(1, g + (x - g) * saturazione))).toString(16).padStart(2, '0')).join('');
}
// Il colore (lineare) di una superficie di notte, calcolato come fa glslToniNotte: a = colore vero, tono = uno dei 4,
// lampione = gradino di luce (0, 0.25 ... 1) con il suo colore.
function gradoNotte(a, tono, gradino = 0, luce = SU_COSE.lampione) {
  const lum = 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2], t = pot(TONI_NOTTE[tono]), w = pot(luce);
  return a.map((x, i) => (lum + (x - lum) * TINTA_NOTTE) * t[i] + x * w[i] * gradino);
}
export const CIELO_NOTTE_PAGINA = comeEsce(lin(CIELO_NOTTE), 1.15); // come esce sullo schermo con lo stile 5
// Superfici tipiche della mappa (colori presi da stili.js e main.js): servono a costruire la tavolozza della notte.
const GRIGI = Array.from({ length: 16 }, (_, k) => { const v = (56 + k * 12).toString(16).padStart(2, '0'); return '#' + v + v + v; });
const SUPERFICI = [
  '#e8c47e', '#efd07a', '#e6b39a', '#d48f5e', '#d2ccc0', '#c7c9cb',            // muri
  '#8a5240', '#a86a50', '#c99073', '#6b6e76', '#96918c', '#a09a90', '#c4bdb0', // tetti: coppi, ardesia, piani
  '#5e5f6b', '#8a847c', '#9d9a94', '#bbb5a8', '#a0a4ab', '#c2baa8', '#6f7078', // strade, marciapiedi, piazze
  '#86ad5c', '#4e8a3a', '#7aa856', '#6b7446', '#5d9440', '#47803a', '#3d6e3a', // prati e alberi
  '#3f83b8', '#6faed4',                                                        // fiume
  '#d9d1bf', '#b0664a', '#8d949a', '#e9e8e4', '#2a2b30', '#a8322b', '#2f5a94', // pietra dei monumenti, auto
];
// senza i verdi e senza l'acqua: nei primi due giri di foto (21/11) i verdi mettevano anelli verdi negli aloni dei
// lampioni sulle piazze grigie, e l'acqua illuminata dava trattini verde-azzurri sulle lastre scure delle piazze
const ILLUMINATE = ['#5e5f6b', '#8a847c', '#9d9a94', '#bbb5a8', '#a0a4ab', '#c2baa8', '#8a8c90', '#e8c47e', '#e6b39a', '#d2ccc0'];
// Tavolozza della notte (fissa: si calcola una volta, sempre uguale). Non è scelta a occhio: è fatta dei colori che
// il calcolo della notte produce davvero per le superfici tipiche, nei 4 toni e sotto i lampioni, tenendone uno solo
// quando due si somigliano troppo. Così un muro al buio cade sempre nello stesso gruppo di blu, senza coriandoli.
// In più: le luci (finestre, lampioni, semafori), esatte, e i colori chiari del giorno per ciò che è illuminato.
export function tavolozzaNotte(giorno, saturazione = 1.15) {
  const lab = (hex) => {
    const [r, g, b] = lin(hex);
    const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
    return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
  };
  const scelti = []; // [colore, il suo posto nello spazio OKLab]
  // entra solo se è lontano almeno "soglia" da tutti quelli già entrati (0 = entra sempre)
  const prova = (hex, soglia) => {
    const p = lab(hex);
    if (scelti.every(([h, q]) => h !== hex && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) >= soglia)) scelti.push([hex, p]);
  };
  const TONI = ['profondo', 'buio', 'mezzo', 'luce'];
  prova(CIELO_NOTTE_PAGINA, 0);
  prova('#14121c', 0);
  for (const hex of Object.values(LUCI)) for (const k of LIVELLI) prova(comeEsce(lin(hex).map((x) => x * k), saturazione), 0);
  // la città al buio: prima i grigi (la linea principale dei blu), poi le superfici colorate
  // Le due soglie (0,024 e 0,03) sono provate con le foto: nel giro 3 del 21/11, con 0,016 e 0,036, i viola dei tetti e i
  // verdi degli alberi uscivano dalla tavolozza, e tetti e chiome cadevano sui bruni degli aloni (tetti rossi, alberi marroni).
  for (const hex of GRIGI) for (const t of TONI) prova(comeEsce(gradoNotte(lin(hex), t), saturazione), 0.024);
  for (const hex of SUPERFICI) for (const t of TONI) prova(comeEsce(gradoNotte(lin(hex), t), saturazione), 0.03);
  // sotto i lampioni, sotto la luce bianca e sulle facciate illuminate: i 4 gradini
  for (const luce of [SU_COSE.lampione, SU_COSE.facciata, SU_COSE.bianca]) {
    for (const hex of ILLUMINATE) for (const t of ['buio', 'luce']) for (const g of [0.25, 0.5, 0.75, 1]) {
      prova(comeEsce(gradoNotte(lin(hex), t, g, luce), saturazione), 0.032);
    }
  }
  // monumenti con i fari e tutto ciò che è molto illuminato: i colori chiari del giorno
  for (const hex of giorno) if (chiarezza(hex) >= 0.6) prova(hex, 0.03);
  // 11/12: senza il verde-rame (#5d9185): di notte ci cadeva l'erba sotto la luce bianca (chiazze turchesi a nord di
  // Porta Susa). Toglierlo cambia solo quei punti, che passano al verde prato o al grigio. I tetti di rame sotto i fari
  // non c'entrano: quelli usano i colori del giorno.
  return scelti.map(([h]) => h).filter((h) => h !== '#5d9185');
}

// ------------------------------------------------------------ pezzi di shader
// Dichiarazioni comuni a tutti i materiali (stili.js le attacca a GLSL_PUNTINI).
export const GLSL_NOTTE_COMUNE = /* glsl */`
  uniform float notte;          // 0 = giorno, 1 = notte
  uniform float notteProva;     // solo per i collaudi: 1 = tutte le finestre accese e uguali
  uniform sampler2D tLuciNotte; // foglio delle luci: r lampioni, g facciate illuminate, b luce bianca, a quota del suolo
  uniform vec3 notteArea;       // (non usato), lato del foglio (metri, con il margine), quota più alta del suolo (metri)
  uniform vec2 notteOrigine;    // da (est, -sud) della scena al foglio: metri che si sommano (nel centro 1000, 1000)
  vec4 luceNotte = vec4(0.0);   // luce propria di questo pixel (finestra accesa, semaforo): a > 0 = c'è
  float fariNotte = 0.0;        // 1 = pixel di un monumento sotto i fari: nel passaggio finale usa i colori del giorno
`;

// Dentro glslToni (stili.js), dopo il colore del giorno. Variabili già pronte lì: L (quanta luce), LUMA, diffuseColor,
// normal, outgoingLight; vMondoP = posizione nel mondo in metri (main.js, stilizza).
export function glslToniNotte(st, opz = {}) {
  const T = TONI_NOTTE;
  return /* glsl */`
    if (notte > 0.5) {
      vec3 albedoN = diffuseColor.rgb;
      vec3 tonoN = L < 1.65 ? ${v3(pot(T.buio))} : (L < 2.55 ? ${v3(pot(T.mezzo))} : ${v3(pot(T.luce))});
      ${st.toni.profondo ? `if (L < 0.9) tonoN = ${v3(pot(T.profondo))};` : ''}
      // un po' meno colore, poi il tono blu: l'ocra diventa grigio-blu, i coppi viola
      vec3 colN = mix(vec3(dot(albedoN, LUMA)), albedoN, ${TINTA_NOTTE.toFixed(2)}) * tonoN;
      // foglio delle luci: quanta luce arriva a terra in questo punto della città
      vec4 foglioN = texture2D(tLuciNotte, (vec2(vMondoP.x, -vMondoP.z) + notteOrigine) / notteArea.y);
      float quotaN = vMondoP.y - foglioN.a * notteArea.z;           // metri sopra il suolo (sotto zero: fianco della mappa o di un ponte)
      float sopraN = max(0.0, quotaN);
      float nYN = inverseTransformDirection(normal, viewMatrix).y;  // 1 = guarda in su (tetto, strada), 0 = muro
      // piena a terra, sempre meno salendo sui muri; i tetti sopra i lampioni restano al buio
      float calaN = quotaN < -1.5 ? 0.0 : (sopraN < 0.8 ? 1.0 : exp(-(sopraN - 0.8) / 6.0) * (nYN > 0.7 && sopraN > 6.0 ? 0.0 : 1.0));
      // a gradini (5 livelli): gli aloni vengono ad anelli netti, da pixel art, invece che sfumati
      float gLampN = floor(min(1.0, foglioN.r * calaN) * 4.0 + 0.5) * 0.25;
      float gBiancaN = floor(min(1.0, foglioN.b * calaN) * 4.0 + 0.5) * 0.25;
      // le facciate illuminate: solo i muri (a terra ci pensano i lampioni), un po' meno in alto
      float gFaccN = nYN > 0.6 || quotaN < -1.5 ? 0.0 : floor(min(1.0, foglioN.g * (1.0 - 0.5 * min(1.0, sopraN / 30.0))) * 4.0 + 0.5) * 0.25;
      colN += albedoN * (${v3(pot(SU_COSE.lampione))} * gLampN + ${v3(pot(SU_COSE.bianca))} * gBiancaN + ${v3(pot(SU_COSE.facciata))} * gFaccN);
      ${opz.finestre ? `// fari sui monumenti: una riga della tabella per ogni luogo (colore, fin dove sale la luce, forza)
      ivec2 doveN = ivec2(int(min(255.0, vGruppo + 0.5)), 0);
      vec4 faroN = texelFetch(tFari, doveN, 0);
      if (faroN.a > 0.0) {
        float forzaN = texelFetch(tFari, doveN + ivec2(0, 1), 0).g * 2.0;
        float suN = min(1.0, sopraN / (faroN.a * 255.0));
        // dal basso: più forte in basso, meno sui tetti; il tono del giorno resta, attenuato, per leggere i volumi
        float fN = forzaN * (1.0 - 0.45 * suN) * (nYN > 0.75 ? 0.3 : 1.0) * (L < 0.9 ? 0.82 : (L < 1.65 ? 0.9 : (L < 2.55 ? 0.96 : 1.0)));
        vec3 conFaroN = albedoN * pow(faroN.rgb, vec3(2.2)) * pow(fN, 2.2);
        if (dot(conFaroN, LUMA) > dot(colN, LUMA)) { colN = conFaroN; fariNotte = 1.0; }
      }` : ''}
      ${opz.oggetto === 'palo' ? `// semafori (rosso o verde pieno) e cartello delle fermate (azzurro): luce propria
      if ((albedoN.r > 0.3 && albedoN.r > albedoN.g * 4.0) || (albedoN.g > 0.25 && albedoN.g > albedoN.r * 4.0 && albedoN.g > albedoN.b * 2.5)) {
        luceNotte = vec4(albedoN.r > albedoN.g ? ${v3(lin(LUCI.rosso))} : ${v3(lin(LUCI.verde))}, 1.0);
      } else if (albedoN.b > 0.25 && albedoN.b > albedoN.r * 5.0) {
        luceNotte = vec4(${v3(lin(LUCI.palina))}, 1.0);
      }` : ''}
      if (luceNotte.a > 0.0) colN = luceNotte.rgb;
      outgoingLight = colN;
    }`;
}
// Dopo opaque_fragment: il quarto numero del pixel dice al passaggio finale che cos'è: 1 = normale, 0,875 = monumento
// sotto i fari (colori del giorno), 0,5 = luce propria (finestra, semaforo), 0 = lampione (puntini, più sotto).
export const GLSL_NOTTE_SEGNA = /* glsl */`
  if (notte > 0.5) gl_FragColor.a = luceNotte.a > 0.0 ? 0.5 : (fariNotte > 0.5 ? 0.875 : 1.0);`;

// Edifici e monumenti (main.js, conFinestre): cosa passa dal vertice al pixel, e le funzioni delle finestre.
export const NOTTE_VERTICE_DICHIARA = '\nattribute float luci;\nattribute float gruppo;\nvarying float vLuci;\nvarying float vGruppo;';
export const NOTTE_VERTICE = '\nvLuci = luci;\nvGruppo = gruppo;';
// Tipi di edificio (attributo "luci" = tipo * 4096 + numero del muro da 0 a 4095): 0 casa, 1 uffici, 2 chiesa,
// 3 palazzo storico, 4 albergo, 5 negozi, 6 capannone, 7 monumento fatto a mano.
// Quante finestre accese per tipo: scelta nostra, guardando le foto di sera (poche accese, facciate storiche buie).
export const NOTTE_FRAMMENTO_FINESTRE = /* glsl */`
  varying float vLuci;
  varying float vGruppo;
  uniform sampler2D tFari;
  // id = (colonna, piano) della finestra, fissi sul muro; seme = numero del muro; tipo = che edificio è;
  // px = pixel dentro la finestra (da sinistra, dal basso); dim = larghezza e altezza della finestra in pixel.
  vec4 finestraNotte(vec2 id, float seme, float tipo, vec2 px, vec2 dim) {
    if (notteProva > 0.5) return vec4(${v3(lin(LUCI.calda))}, 1.0);
    float a = casoCella3(vec3(id, seme));
    float b = casoCella3(vec3(id.y + 7.0, seme + 13.0, id.x + 5.0));
    float c = casoCella3(vec3(seme + 29.0, id.x + 1.0, id.y + 3.0));
    float d = casoCella3(vec3(id.x + 3.0, id.y + 11.0, seme + 5.0));
    float vivace = 0.5 + casoCella2(vec2(seme, 91.0));  // qualche muro più acceso, qualcuno quasi buio
    float quante = (tipo < 0.5 ? 0.24 : (tipo < 1.5 ? 0.08 : (tipo < 2.5 ? 0.01 : (tipo < 3.5 ? 0.09 : (tipo < 4.5 ? 0.4 : (tipo < 5.5 ? 0.12 : (tipo < 6.5 ? 0.03 : 0.05))))))) * vivace;
    vec3 col = b < 0.46 ? ${v3(lin(LUCI.calda))} : (b < 0.7 ? ${v3(lin(LUCI.ambra))} : (b < 0.88 ? ${v3(lin(LUCI.neutra))} : ${v3(lin(LUCI.tv))}));
    if ((tipo > 0.5 && tipo < 1.5) || (tipo > 5.5 && tipo < 6.5)) {
      // uffici e capannoni: neon freddo; ogni tanto un piano intero al lavoro
      col = b < 0.65 ? ${v3(lin(LUCI.ufficio))} : (b < 0.9 ? ${v3(lin(LUCI.neutra))} : ${v3(lin(LUCI.calda))});
      if (casoCella2(vec2(id.y + 2.0, seme + 47.0)) < 0.12) quante = 0.8;
    } else if ((tipo > 1.5 && tipo < 4.5) || tipo > 6.5) {
      col = b < 0.6 ? ${v3(lin(LUCI.ambra))} : ${v3(lin(LUCI.calda))};
    }
    float forza = c < 0.3 ? ${LIVELLI[2].toFixed(2)} : (c < 0.72 ? ${LIVELLI[1].toFixed(2)} : 1.0);
    // scala condominiale: nelle case, in circa 4 muri su 10, una colonna di finestre accesa a (quasi) tutti i piani
    if (tipo < 0.5 && mod(id.x, 11.0) == floor(casoCella2(vec2(seme, 5.0)) * 11.0) && casoCella2(vec2(seme, 9.0)) < 0.4) {
      return a < 0.85 ? vec4(${v3(lin(LUCI.scala))} * ${LIVELLI[1].toFixed(2)}, 1.0) : vec4(0.0);
    }
    if (a >= quante) return vec4(0.0);
    // mezza persiana chiusa: metà finestra resta buia
    if (dim.x >= 2.0 && d > 0.8 && (px.x < floor(dim.x * 0.5)) == (d > 0.9)) return vec4(0.0);
    // tenda o davanzale: la parte bassa più scura
    if (dim.y >= 3.0 && d < 0.35 && px.y < floor(dim.y * 0.4)) forza *= 0.58;
    return vec4(col * forza, 1.0);
  }
  // vetrina o portone del piano terra: id = numero del negozio lungo il muro
  // px = pixel dentro il negozio (da sinistra, dal basso), dim = larghezza del negozio e altezza del piano in pixel
  vec4 vetrinaNotte(float id, float seme, float tipo, vec2 px, vec2 dim) {
    if (notteProva > 0.5) return vec4(${v3(lin(LUCI.calda))}, 1.0);
    float a = casoCella3(vec3(id, seme, 71.0)), b = casoCella3(vec3(seme, 23.0, id));
    float quante = tipo < 0.5 ? 0.45 : (tipo < 1.5 ? 0.22 : (tipo < 2.5 ? 0.0 : (tipo < 3.5 ? 0.25 : (tipo < 4.5 ? 0.7 : (tipo < 5.5 ? 0.85 : (tipo < 6.5 ? 0.05 : 0.2))))));
    if (a >= quante) return vec4(0.0);
    // un montante scuro al centro e la fascia bassa più scura: una vetrina non è un rettangolo piatto di luce
    if (dim.x >= 7.0 && px.x == floor(dim.x * 0.5)) return vec4(0.0);
    vec3 col = b < 0.35 ? ${v3(lin(LUCI.vetrina))} : (b < 0.82 ? ${v3(lin(LUCI.calda))} : ${v3(lin(LUCI.ufficio))});
    float forza = b > 0.2 && b < 0.75 ? ${LIVELLI[1].toFixed(2)} : 1.0;
    if (dim.y >= 5.0 && px.y < 1.0 + floor(dim.y * 0.25)) forza *= 0.58;
    return vec4(col * forza, 1.0);
  }
`;
// Pezzi usati da glslFinestre (stili.js), nei punti dove di giorno si disegna il vetro.
export const NOTTE_FINESTRE = {
  // numero del muro e tipo di edificio, da "luci". Arrotondati: un numero che trema anche di pochissimo da un pixel
  // al vicino darebbe finestre a coriandoli (per questo qui non si usa hb, il numero del palazzo del disegno del giorno)
  inizio: 'float luN = floor(vLuci + 0.5), tipoN = floor(luN / 4096.0), semeN = luN - tipoN * 4096.0;',
  // la colonna vera della finestra: da lontano le finestre si diradano (una ogni 2, 4...), ma il numero resta il suo
  vetro: 'if (notte > 0.5) luceNotte = finestraNotte(vec2(floor(colonna * cc.z / passo + 0.5), piano), semeN, tipoN, vec2(cu - x0, cq - y0), vec2(largo, alto));',
  vetrina: 'if (notte > 0.5) luceNotte = vetrinaNotte(floor(negozio.x * negozio.z / 4.6 + 0.5), semeN, tipoN, vec2(cn, cq), vec2(floor(negozio.z / du + 0.5), Pq));',
  // insegna colorata sopra una vetrina accesa: si accende anche lei, del suo colore
  insegna: 'if (notte > 0.5 && ni < 0.75 && luceNotte.a > 0.0) luceNotte = vec4(diffuseColor.rgb * 2.4 + 0.02, 1.0);',
  // vetri e lanterne messi a mano nei monumenti (monumenti.js: facciata = [numero, sempre accesa, 0.5, 1.25])
  aMano: /* glsl */`
  if (notte > 0.5 && ((vFacciata.w > 1.2 && vFacciata.w < 1.3 && vFacciata.z < 0.75)
      || (vFacciata.w < 0.5 && vFacciata.y > 2.2 && vFacciata.z > 0.4 && vFacciata.z < 0.6))) {  // seconda riga: tetti di vetro
    float svN = floor(vFacciata.x + 0.5);
    if (vFacciata.y > 1.5) {
      // grande vetrata illuminata da dentro (monumenti.js, fin.dentro): bianco caldo, tutta accesa, con la sua forza
      luceNotte = vec4(${v3(lin(LUCI.neutra))} * (vFacciata.y - 2.0), 1.0);
    } else if (vFacciata.y > 0.5) {
      luceNotte = vec4(${v3(lin(LUCI.globo))}, 1.0);
    } else if (notteProva > 0.5 || casoCella2(vec2(svN, 3.0)) < texelFetch(tFari, ivec2(int(min(255.0, vGruppo + 0.5)), 1), 0).r) {
      float bN = casoCella2(vec2(svN, 11.0));
      luceNotte = vec4((bN < 0.55 || notteProva > 0.5 ? ${v3(lin(LUCI.calda))} : ${v3(lin(LUCI.ambra))}) * (bN > 0.3 && bN < 0.7 && notteProva < 0.5 ? ${LIVELLI[1].toFixed(2)} : 1.0), 1.0);
    }
  }`,
};

// Passaggio finale (stili.js, glslFinale). Di notte: bordi e spigoli più blu, alone attorno ai lampioni, tavolozza notte.
export const NOTTE_FINALE = {
  dichiara: 'uniform float notte;\n    uniform highp sampler3D tTavolozzaNotte;',
  bordo: [0.5, 0.5, 0.66], piega: [0.78, 0.78, 0.9], riflesso: [0.62, 0.7, 0.95],
  // un pixel accanto a un lampione (quarto numero = 0) prende metà della sua luce: l'alone
  alone: /* glsl */`
      if (notte > 0.5 && c4.a > 0.25) {
        vec3 sommaN = vec3(0.0); float quantiN = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 dN = i == 0 ? vec2(p.x, 0.0) : (i == 1 ? vec2(-p.x, 0.0) : (i == 2 ? vec2(0.0, p.y) : vec2(0.0, -p.y)));
          vec4 vN = texture2D(tColore, uv + dN);
          if (vN.a < 0.25) { sommaN += vN.rgb; quantiN += 1.0; }
        }
        if (quantiN > 0.0) s = mix(s, pow(sommaN / quantiN, vec3(1.0 / 2.2)), 0.5);
      }`,
};

// ------------------------------------------------------------ cosa è illuminato, dalle foto vere
// Fari sui monumenti. colore = luce (colore dello schermo); forza da 0 a 2; alto = metri su cui la luce cala fino a
// circa metà; finestre = quante delle finestre fatte a mano sono accese (da 0 a 1).
// Solo i monumenti visti accesi in una foto vera (foto/2026-11-21_notte/riferimenti/, il nome della foto è nel commento).
// Gli altri hanno solo le finestre: niente fari finché non c'è una foto.
export const FARI = {
  'Mole Antonelliana': { colore: '#e6f2f4', forza: 1.15, alto: 170, finestre: 0.04 },          // mole_notte_01, panorama_dai_cappuccini
  'Gran Madre di Dio': { colore: '#ffd24a', forza: 1.0, alto: 60, finestre: 0 },               // granmadre_da_piazza_vittorio
  'Palazzo Madama': { colore: '#f2ecda', forza: 0.95, alto: 60, finestre: 0.1 },               // madama_juvarra_notturna
  'Palazzo Reale': { colore: '#fff6dc', forza: 1.25, alto: 60, finestre: 0.08 },               // reale_notte_1
  'San Lorenzo': { colore: '#ffdc94', forza: 0.9, alto: 90, finestre: 0 },                    // reale_notte_1 (a sinistra)
  'Chiese gemelle di Piazza San Carlo': { colore: '#ffd070', forza: 0.95, alto: 70, finestre: 0 }, // sancarlo_notturna
  'Piazza Vittorio Veneto': { colore: '#ffcf7a', forza: 0.9, alto: 45, finestre: 0.14 },       // vittorio_veneto, panorama_dai_cappuccini
  'Ponte Vittorio Emanuele I': { colore: '#ffb45a', forza: 0.82, alto: 30, finestre: 0 },      // vittorio_veneto
  'Santa Maria al Monte': { colore: '#f6f1e0', forza: 1.1, alto: 80, finestre: 0 },            // cappuccini_2015
};
const FINESTRE_A_MANO = 0.12; // monumenti senza fari: una finestra fatta a mano su 8 accesa (scelta nostra)

// Lampioni. h = altezza della lanterna; raggio e forza dell'alone a terra; canale del foglio (0 calda, 2 bianca);
// colore del puntino; taglia = metri della lanterna (da vicino il puntino cresce fino a 4 pixel); globi = quante lanterne.
export const TIPI_LAMPIONE = {
  strada: { h: 8.2, raggio: 17, forza: 1.0, canale: 0, colore: LUCI.lampione, taglia: 0.7 },   // palo con il braccio, luce calda
  piazza: { h: 6.4, raggio: 16, forza: 1.0, canale: 0, colore: LUCI.globo, taglia: 0.6, globi: 5 }, // candelabro a 5 lanterne
  lanterna: { h: 0, raggio: 12, forza: 0.85, canale: 0, colore: LUCI.lampione, taglia: 0.6 },  // lanterna appesa (ponte, portici)
  pensilina: { h: 2.4, raggio: 5, forza: 0.45, canale: 2, colore: null, taglia: 0 },           // luce bianca debole, senza puntino
};

// ------------------------------------------------------------ la notte
// ctx: dati (area.json o un quadrato), quota(x, y) in metri dell'area, lato in metri, TOCCO (telefono: foglio più piccolo),
// dentroAnello, mpp (metri per pixel). Più quadrati (23/11/2026):
//  - scenaX, scenaZ: dai metri dell'area alla scena (in un quadrato nuovo non è più "meno metà lato");
//  - origine: [ox, oz] metri da sommare a (est, -sud) della scena per avere i metri dell'area (nel centro [1000, 1000]);
//  - qmax: quota più alta del suolo sopra la più bassa DEL MONDO (uguale per tutti i quadrati: la quota nel foglio è a 8 bit);
//  - margine: metri di foglio oltre il bordo dell'area, perché gli aloni dei lampioni dei quadrati vicini (aggiungiAlone) e il
//    filtro lineare non facciano una riga sulla giuntura; 0 per il centro da solo;
//  - condivisi: { notte, notteProva, tTavolozzaNotte }, oggetti uniform uguali per tutti i quadrati (giorno/notte si cambia una volta).
export function creaNotte({ dati, quota, L, TOCCO, dentroAnello, mpp, scenaX, scenaZ, origine, qmax, margine = 0, condivisi }) {
  const MEZZO = L / 2;
  const PAD = margine, SPAN = L + 2 * PAD;
  const W = Math.round((TOCCO ? 1024 : 2048) / 2000 * SPAN); // stessi metri per punto in ogni quadrato (centro: 2048 su 2000 m)
  const sX = scenaX || ((x) => x - MEZZO), sZ = scenaZ || ((y) => MEZZO - y);
  let zMin = Infinity, zMax = -Infinity;
  for (const z of dati.terreno.z) if (z > -90) { if (z < zMin) zMin = z; if (z > zMax) zMax = z; }
  const QMAX = qmax ?? (zMax - zMin + 1);
  const nuovaTexture = (d, w, h, liscia) => {
    const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
    t.minFilter = t.magFilter = liscia ? THREE.LinearFilter : THREE.NearestFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    return t;
  };
  const datiFari = new Uint8Array(256 * 2 * 4);
  const uniformi = {
    notte: condivisi ? condivisi.notte : { value: 0 }, notteProva: condivisi ? condivisi.notteProva : { value: 0 },
    tLuciNotte: { value: nuovaTexture(new Uint8Array(4), 1, 1, false) },
    notteArea: { value: new THREE.Vector3(MEZZO, SPAN, QMAX) },
    notteOrigine: { value: new THREE.Vector2(...(origine || [MEZZO, MEZZO]).map((v) => v + PAD)) },
    tFari: { value: nuovaTexture(datiFari, 256, 2, false) },
    tTavolozzaNotte: condivisi ? condivisi.tTavolozzaNotte : { value: null },
  };

  // sopra un ponte il "suolo" è il ponte (come in strade.js)
  const ponti = dati.ponti.map((p) => {
    const a = p.r[0];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < a.length; i += 2) { x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); y0 = Math.min(y0, a[i + 1]); y1 = Math.max(y1, a[i + 1]); }
    return { a, x0, y0, x1, y1, z: p.z - zMin };
  });
  function quotaSu(x, y) {
    const q = quota(x, y);
    for (const p of ponti) if (x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1 && dentroAnello(p.a, x, y)) return Math.max(q, p.z);
    return q;
  }

  // ---------------------------------------------------------- elenco delle luci
  const lampade = [];   // { x, y, z (quota nella scena), raggio, forza, canale, colore, taglia }
  const facciate = [];  // { anelli: [[x, y, ...], ...], largo (metri in più attorno), forza }: dove le facciate sono illuminate
  let pronta = false, accesa = false, senzaLampioni = false;
  // punti: elenco di [x, y] oppure { x, y, z } (z = quota nella scena, per le lanterne messe a mano), in metri della mappa.
  // o.tipo: una voce di TIPI_LAMPIONE; si può cambiare ogni numero (o.h, o.raggio, o.forza, o.colore...).
  function aggiungiLampioni(punti, o = {}) {
    const t = { ...TIPI_LAMPIONE[o.tipo || 'strada'], ...o };
    for (const p of punti) {
      const x = Array.isArray(p) ? p[0] : p.x, y = Array.isArray(p) ? p[1] : p.y;
      // soloAlone: lampione di un quadrato vicino, che illumina fin qui: solo l'alone, niente puntini (li disegna il suo quadrato)
      if (o.soloAlone ? !(x >= -PAD && x <= L + PAD && y >= -PAD && y <= L + PAD) : !(x >= 0 && x <= L && y >= 0 && y <= L)) continue;
      const z = !Array.isArray(p) && isFinite(p.z) ? p.z : quotaSu(x, y) + t.h;
      lampade.push({ x, y, z, raggio: t.raggio, forza: t.forza, canale: t.canale, colore: null, taglia: 0 }); // l'alone
      const n = t.colore && !o.soloAlone ? (t.globi || 1) : 0;
      for (let k = 0; k < n; k++) { // i puntini: uno, oppure uno al centro e gli altri attorno al palo
        const a = (k * 2 * Math.PI) / Math.max(1, n - 1), r = k === 0 || n === 1 ? 0 : 0.75;
        lampade.push({ x: x + r * Math.cos(a), y: y + r * Math.sin(a), z: z + (k === 0 && n > 1 ? 0.5 : 0), raggio: 0, forza: 0, canale: 0, colore: t.colore, taglia: t.taglia });
      }
    }
    if (pronta) rifai();
    return lampade.length;
  }
  function aggiungiFacciate(anelli, o = {}) {
    facciate.push({ anelli, largo: o.largo ?? 5, forza: o.forza ?? 0.8 });
    if (pronta) rifai();
  }
  // portici di un quadrato vicino (già in metri di questo quadrato): riempiono il margine del foglio
  const porticiVicini = [];
  function aggiungiPorticiVicini(lista) {
    porticiVicini.push(...lista);
    if (pronta) rifai();
  }

  // ---------------------------------------------------------- puntini luminosi
  // Un puntino per lanterna: 1 pixel da lontano, fino a 4 da vicino. Si disegnano dopo tutto il resto e non toccano la
  // profondità (così il passaggio finale non li scambia per uno spigolo); le case davanti li coprono.
  const geoPunti = new THREE.BufferGeometry();
  geoPunti.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
  geoPunti.setAttribute('colore', new THREE.Float32BufferAttribute([], 3));
  geoPunti.setAttribute('taglia', new THREE.Float32BufferAttribute([], 1));
  const punti = new THREE.Points(geoPunti, new THREE.ShaderMaterial({
    uniforms: { metriPerPixel: mpp },
    vertexShader: /* glsl */`
      attribute vec3 colore;
      attribute float taglia;
      uniform float metriPerPixel;
      varying vec3 vColore;
      void main() {
        vColore = colore;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(floor(taglia / metriPerPixel + 0.5), 1.0, 4.0);
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vColore;
      void main() { gl_FragColor = vec4(vColore, 0.0); }`, // quarto numero 0 = lampione: il passaggio finale gli fa l'alone
    transparent: true, blending: THREE.NoBlending, depthWrite: false, depthTest: true,
  }));
  punti.frustumCulled = false;
  punti.visible = false;

  // ---------------------------------------------------------- foglio delle luci
  function rifai() {
    const d = new Uint8Array(W * W * 4), K = W / SPAN;
    // quota del suolo (quarto numero)
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      d[4 * (j * W + i) + 3] = Math.round(255 * Math.min(1, Math.max(0, quotaSu((i + 0.5) / K - PAD, (j + 0.5) / K - PAD) / QMAX)));
    }
    // portici (luce calda, primo numero) e facciate illuminate (secondo numero): si dipingono su un foglio e si copiano
    const tela = document.createElement('canvas');
    tela.width = tela.height = W;
    const g = tela.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, W);
    g.globalCompositeOperation = 'lighter';
    const traccia = (anelli) => {
      g.beginPath();
      for (const a of anelli) {
        for (let i = 0; i < a.length; i += 2) { if (i === 0) g.moveTo((a[i] + PAD) * K, (SPAN - (a[i + 1] + PAD)) * K); else g.lineTo((a[i] + PAD) * K, (SPAN - (a[i + 1] + PAD)) * K); }
        g.closePath();
      }
    };
    if (!senzaLampioni) {
      g.fillStyle = 'rgb(190, 0, 0)'; // sotto i portici ci sono le lanterne: tutto il portico è in luce
      for (const r of dati.portici) { traccia(r); g.fill('evenodd'); }
      for (const r of porticiVicini) { traccia(r); g.fill('evenodd'); }
    }
    for (const f of facciate) {
      const v = Math.round(255 * Math.min(1, f.forza));
      g.fillStyle = g.strokeStyle = `rgb(0, ${v}, 0)`;
      g.lineWidth = 2 * f.largo * K;
      g.lineJoin = 'round';
      traccia(f.anelli);
      g.fill('evenodd');
      g.stroke();
    }
    const img = g.getImageData(0, 0, W, W).data;
    for (let r = 0; r < W; r++) for (let i = 0; i < W; i++) { // la tela ha il nord in alto, il foglio il sud alla riga 0
      const o = 4 * ((W - 1 - r) * W + i), q = 4 * (r * W + i);
      d[o] = img[q]; d[o + 1] = img[q + 1];
    }
    // aloni dei lampioni: una macchia tonda, piena al centro e zero al bordo; dove si sommano la luce cresce
    if (!senzaLampioni) for (const l of lampade) {
      if (!l.raggio) continue;
      const cx = (l.x + PAD) * K, cy = (l.y + PAD) * K, R = l.raggio * K;
      for (let j = Math.max(0, Math.floor(cy - R)); j <= Math.min(W - 1, Math.ceil(cy + R)); j++) {
        for (let i = Math.max(0, Math.floor(cx - R)); i <= Math.min(W - 1, Math.ceil(cx + R)); i++) {
          const dd = ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2) / (R * R);
          if (dd >= 1) continue;
          const o = 4 * (j * W + i) + l.canale;
          d[o] = Math.min(255, d[o] + 255 * l.forza * (1 - dd) ** 2);
        }
      }
    }
    const vecchio = uniformi.tLuciNotte.value;
    uniformi.tLuciNotte.value = nuovaTexture(d, W, W, true);
    vecchio.dispose();
    // puntini
    const P = [], C = [], T = [];
    if (!senzaLampioni) for (const l of lampade) {
      if (!l.colore) continue;
      P.push(sX(l.x), l.z, sZ(l.y));
      C.push(...lin(l.colore));
      T.push(l.taglia);
    }
    geoPunti.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geoPunti.setAttribute('colore', new THREE.Float32BufferAttribute(C, 3));
    geoPunti.setAttribute('taglia', new THREE.Float32BufferAttribute(T, 1));
    pronta = true;
  }

  // ---------------------------------------------------------- tabella dei fari
  // luoghi: l'elenco di main.js (il numero di un luogo è il "gruppo" dei suoi triangoli)
  function preparaFari(luoghi) {
    datiFari.fill(0);
    luoghi.forEach((l, k) => {
      if (!l || k > 255 || l.tipo === 'fermata') return;
      const f = FARI[l.monumento] || FARI[l.nome];
      const c = new THREE.Color(f ? f.colore : '#000000').convertLinearToSRGB();
      if (f) datiFari.set([Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), Math.max(1, Math.min(255, Math.round(f.alto)))], 4 * k);
      datiFari.set([Math.round(255 * (f ? f.finestre : FINESTRE_A_MANO)), f ? Math.round(127.5 * Math.min(2, f.forza)) : 0, 0, 255], 4 * (256 + k));
    });
    uniformi.tFari.value.needsUpdate = true;
  }

  return {
    uniformi, punti, aggiungiLampioni, aggiungiFacciate, aggiungiPorticiVicini, preparaFari, rifai, quotaSu,
    get accesa() { return accesa; },
    conta: () => ({ luci: lampade.filter((l) => l.raggio).length, puntini: lampade.filter((l) => l.colore).length, facciate: facciate.length, foglio: W }),
    // si: true = notte. creaLut: funzione che fa la tavolozza della notte (main.js, con creaTavolozza di stili.js);
    // serve solo la prima volta. Il foglio delle luci e la tavolozza si fanno alla prima accensione: di giorno non costano niente.
    imposta(si, creaLut) {
      accesa = !!si;
      if (accesa && !pronta) rifai();
      if (accesa && !uniformi.tTavolozzaNotte.value && creaLut) uniformi.tTavolozzaNotte.value = creaLut();
      uniformi.notte.value = accesa ? 1 : 0;
      punti.visible = accesa;
    },
    // solo per i collaudi (ricerca/blocco_21-11/notte.md): 'tutte' = ogni finestra accesa e uguale;
    // 'senzalampioni' = niente lampioni né portici accesi; '' = la notte normale
    prova(modo) {
      uniformi.notteProva.value = modo === 'tutte' ? 1 : 0;
      const senza = modo === 'senzalampioni';
      if (senza !== senzaLampioni) { senzaLampioni = senza; if (pronta) rifai(); }
    },
  };
}
