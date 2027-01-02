// Lo que le pasa a una punta (ADR 0030). Es de fierro: no se astilla. Marcada se
// gasta y se mella; rajada se dobla, y rota se troza.
import { rampa } from "../base/num.js";
import { rango } from "../base/rng.js";
import { abolla, ancho, muerde, quebrado, rumbo, SIN_RAJA } from "./filo.js";
import { punto } from "./talla.js";
/** @import { Azar } from "../base/rng.js" */
/** @import { En } from "./filo.js" */
/** @import { P } from "./lienzo.js" */
/** @import { Golpe, Mordida, Raja, V3 } from "./talla.js" */

// Todo va en partes de su radio. `lima`: lo que se le gastó de un lado; `sume`, lo
// que se le hundió: corrida, mira (rad), hondo, y de qué bola y qué tanto sigue con
// su color. `dobla`: cuánto (rad), desde qué parte de lo alto, en cuánto, y qué
// tanto se corre. `corta`: por dónde se partió, con su filo (cm).
const DELGADA = {
  lima: [
    [0, -0.7, 0.34],
    [-1.6, -0.95, 0.1],
    [1.9, -0.8, 0.14],
  ],
  mella: [3, -0.12, 0.48, 0.6, 0.2],
  sume: [3.14, 0.1, 0.3, 0.6, 9],
  dobla: { gira: 1.15, desde: 0.8, en: 0.3, corre: 0.35, tope: 0 },
  corta: { mira: -1.2, alto: 0.58, filo: [0.11, 0.15] },
};
/** La chata es casi puro domo: se sume y se zafa de un lado, no se dobla. */
const CHATA = {
  radio: 0.8,
  // Un solo lado: en lo ancho, otro gastado de frente parecería un parche.
  lima: [[0, -0.7, 0.13]],
  mella: [3, -0.12, 0.22, 0.6, 0.1],
  sume: [3.14, -0.5, 0.42, 0.5, 9],
  dobla: { gira: 0.42, desde: 0.8, en: 0, corre: 0.2, tope: 0.1 },
  corta: { mira: -1, alto: 0.66, filo: [0.14, 0.3] },
};
const METAL = {
  corre: [-0.35, 0.35],
  filo: [0.1, 0.3],
  sesga: 1.3,
  ribete: 0.16,
};
/** Un punto de la bolita que pisa. @type {(a: number, mira: number, radio: number) => En} */
const enBola = (a, mira, radio) => ({
  a,
  r: radio * Math.cos(mira),
  y: radio * (1 + Math.sin(mira)),
});
/** La dobla hacia `de`. @type {(de: number, alto: number, radio: number, como: typeof DELGADA.dobla) => Golpe["dobla"]} */
function dobla(de, alto, radio, { gira, desde, en, corre, tope }) {
  const pivote = alto * desde;
  const [s, c] = [Math.sin(de), Math.cos(de)];
  return ([x, y, z]) => {
    const abajo = y - pivote;
    const k = en ? rampa(-abajo, 0, alto * en) : 1;
    const [g, h] = [Math.sin(gira * k), Math.cos(gira * k)];
    const va = x * s + z * c;
    const lado = x * c - z * s;
    const q = va * h - abajo * g + corre * radio * k;
    // No se mete en la madera.
    const sube = Math.min(alto + tope, pivote + abajo * h + va * g);
    return [q * s + lado * c, sube, q * c - lado * s];
  };
}
const [MARCADA, RAJADA] = [1, 2];
/** @type {(r: Azar, estado: number, pts: P[]) => Golpe} */
export function enPunta(r, estado, pts) {
  const radio = ancho(pts);
  const alto = pts[pts.length - 1][1];
  const como = radio > CHATA.radio ? CHATA : DELGADA;
  const de = rango(r, METAL.corre);
  /** @type {[Raja, Raja]} */
  const rajas = [SIN_RAJA, SIN_RAJA];
  /** @type {(q: number[]) => Mordida} */
  const sumida = ([corre, mira, hondo, bola, tapa]) =>
    abolla(r, enBola(de + corre, mira, radio), {
      mira,
      hondo: hondo * radio,
      bola: bola * radio,
      tapa: tapa * radio,
    });
  if (estado === MARCADA) {
    const filo = METAL.filo.map((v) => v * radio);
    const limadas = como.lima.map(([corre, mira, hondo]) =>
      muerde(r, enBola(de + corre, mira, radio), {
        mira,
        hondo: hondo * radio,
        filo,
      }),
    );
    return { mordidas: [...limadas, sumida(como.mella)], rajas };
  }
  if (estado === RAJADA)
    return {
      mordidas: [sumida(como.sume)],
      rajas,
      dobla: dobla(de, alto, radio, como.dobla),
    };
  const { mira, alto: donde, filo } = como.corta;
  const n = rumbo(de, mira);
  const d = n[1] * alto * donde;
  const sierra = quebrado(r, filo[1]);
  /** @type {Mordida} */
  const corte = (v) => {
    const { p } = v;
    const q = punto(p, n) - d - filo[0] * sierra(p[0] * METAL.sesga + p[2]);
    v.e = Math.max(v.e, q);
    if (q <= 0) return;
    v.h = q / METAL.ribete;
    v.p = /** @type {V3} */ (p.map((w, i) => w - n[i] * q));
  };
  return {
    mordidas: [corte],
    rajas,
    dobla: ([x, y, z]) => [x, Math.min(alto, y), z],
  };
}
