// Hace los granos y los toques de «Tierra» (ADR 0023): suma muchos soniditos
// en un solo pedazo de muestras, así tocarlos cuesta un nodo y no cien.
import { rango } from "../base/rng.js";
/** @import { Azar } from "../base/rng.js" */

/**
 * @typedef {object} Grano  ruido con color
 * @property {number} en     a qué hora (s)
 * @property {number} nivel
 * @property {number} hz
 * @property {number} q
 * @property {number} dura   en cuánto baja a un tercio (s)
 *
 * @typedef {object} Toc  un toque de madera
 * @property {number} en
 * @property {number} nivel
 * @property {number} tono   1, como se hizo
 * @property {number} seco   cuánto chasquido lleva
 *
 * @typedef {Grano | Toc} Sonidito
 */
// La madera suena a varias cosas a la vez, y ninguna alcanza a ser nota: Hz, en
// cuánto baja a un tercio (s) y nivel.
const MODOS = [
  [560, 0.0085, 0.35],
  [930, 0.0065, 0.45],
  [1580, 0.0045, 0.375],
  [2650, 0.003, 0.3],
];
const TOC = {
  // Cada uno sale distinto: su nota, lo que dura y su fuerza.
  nota: [0.8, 1.22],
  dura: [0.7, 1.3],
  fuerza: [0.7, 1.3],
  sube: 0.00045,
};
const CHASCA = { hz: [2600, 4000], q: 0.7, dura: 0.0025, nivel: 1.7 };
const SUBE = 0.0004;
// Al pasar tantas veces su decaimiento ya no se oye.
const FONDO = { grano: 6, toc: 7 };

/** @type {(out: Float32Array, i0: number, g: Omit<Grano, "en">, hz: number, rand: Azar) => void} */
function suena(out, i0, { nivel, hz: color, q, dura }, hz, rand) {
  const n = Math.min(out.length - i0, Math.ceil(dura * FONDO.grano * hz));
  const g = Math.tan((Math.PI * color) / hz);
  const k = 1 / (1 + g * (g + 1 / q));
  const baja = Math.exp(-1 / (dura * hz));
  const sube = SUBE * hz;
  let [a, b, cola] = [0, 0, nivel / Math.sqrt(q)];
  for (let i = 0; i < n; i++) {
    const v = (a + g * (2 * rand() - 1 - b)) * k;
    const w = b + g * v;
    a = 2 * v - a;
    b = 2 * w - b;
    out[i0 + i] += v * cola * Math.min(1, i / sube);
    cola *= baja;
  }
}
/** @type {(out: Float32Array, i0: number, t: Toc, hz: number, rand: Azar) => void} */
function toca(out, i0, { nivel, tono, seco }, hz, rand) {
  const sube = TOC.sube * hz;
  for (const [nota, decae, peso] of MODOS) {
    const gira = (2 * Math.PI * nota * tono * rango(rand, TOC.nota)) / hz;
    const dura = decae * rango(rand, TOC.dura) * hz;
    const n = Math.min(out.length - i0, Math.ceil(dura * FONDO.toc));
    const baja = Math.exp(-1 / dura);
    // Un seno que se apaga, sin calcularlo cada vez: cada muestra sale de las
    // dos de antes.
    const [k, k2] = [2 * baja * Math.cos(gira), baja * baja];
    const fuerte = nivel * peso * rango(rand, TOC.fuerza);
    let [v, antes] = [0, (-fuerte * Math.sin(gira)) / baja];
    for (let i = 0; i < n; i++) {
      out[i0 + i] += v * Math.min(1, i / sube);
      const sigue = k * v - k2 * antes;
      antes = v;
      v = sigue;
    }
  }
  const { hz: color, q, dura, nivel: fuerte } = CHASCA;
  const c = { hz: rango(rand, color), q, dura, nivel: nivel * fuerte * seco };
  suena(out, i0, c, hz, rand);
}
/** Lo que tarda en apagarse el toque más largo (s). */
const COLA = MODOS[0][1] * TOC.dura[1] * FONDO.toc;
/** A qué hora se acaba uno. @type {(s: Sonidito) => number} */
const acaba = (s) => s.en + ("tono" in s ? COLA : s.dura * FONDO.grano);

/** Los suma en un pedazo que empieza en `desde` (s) y dura hasta que se apaga el
 * último.
 * @type {(que: Sonidito[], desde: number, hz: number, rand: Azar) => Float32Array<ArrayBuffer>} */
export function junta(que, desde, hz, rand) {
  const fin = que.reduce((m, s) => Math.max(m, acaba(s)), desde);
  const out = new Float32Array(Math.ceil((fin - desde) * hz) + 1);
  for (const s of que) {
    const i0 = Math.max(0, Math.round((s.en - desde) * hz));
    if ("tono" in s) toca(out, i0, s, hz, rand);
    else suena(out, i0, s, hz, rand);
  }
  return out;
}
