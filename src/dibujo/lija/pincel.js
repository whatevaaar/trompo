// El cerillo y su llama, dibujados en plano: van encima de la página, en la lija de
// cada pantalla (ADR 0025 y 0041). En cm, con «y» hacia arriba.
import { lista, mezcla } from "../../base/num.js";
import { oro, papel, rojo, tinta } from "../../piezas/tintas.js";
import { TONO } from "../bulto.js";
import { polar, VUELTA } from "../lienzo.js";
/** @import { G, P } from "../lienzo.js" */

/** De la mano a la cabeza (cm). */
export const LARGO = 3.3;
const PALO = { filo: 0.62, grueso: 0.34 };
// La cabeza: medio ancho, medio alto, su orilla y su brillo.
const CABEZA = {
  mide: [0.44, 0.62],
  filo: 0.15,
  brillo: [-0.14, 0.2, 0.1],
  brasa: 1.5,
};
// Lo que se aparta su sombra, quieto en la lija y por cada cm que se alza.
const SOMBRA = { aparta: 0.1, alza: 0.35, tinta: 0.35 };

/** A qué altura queda la cabeza, si la mano está en `y` y se ladea `dx`.
 * @type {(y: number, dx: number) => number} */
export const cabezaEn = (y, dx) =>
  y + Math.sqrt(Math.max(0, LARGO ** 2 - dx ** 2));

/**
 * @typedef {object} Palillo
 * @property {number} x  la mano
 * @property {number} y
 * @property {number} cabeza  a dónde llega la cabeza, a los lados
 * @property {number} alza    lo despegado de la lija
 * @property {number} arco    lo que se arquea
 * @property {number} calor   de 0 a 1
 * @property {boolean} quemado
 */
/** Por dónde va el palo. @type {(p: Palillo) => Path2D} */
function tallo({ x, y, cabeza, arco }) {
  const p = new Path2D();
  const alto = cabezaEn(y, cabeza - x);
  p.moveTo(x, y);
  p.quadraticCurveTo((x + cabeza) / 2 + 2 * arco, (y + alto) / 2, cabeza, alto);
  return p;
}
/** @type {(g: G, p: Palillo) => void} */
export function palillo(g, p) {
  const { x, y, cabeza, alza, calor, quemado } = p;
  const palo = tallo(p);
  const alto = cabezaEn(y, cabeza - x);
  const [w, h] = CABEZA.mide;
  g.lineCap = "round";
  g.save();
  const lejos = SOMBRA.aparta + alza * SOMBRA.alza;
  g.translate(lejos, -lejos);
  g.globalAlpha = SOMBRA.tinta;
  g.strokeStyle = tinta.sombra;
  g.lineWidth = PALO.filo;
  g.stroke(palo);
  g.restore();
  g.save();
  g.translate(0, alza);
  g.strokeStyle = tinta.base;
  g.lineWidth = PALO.filo;
  g.stroke(palo);
  g.strokeStyle = TONO.palo;
  g.lineWidth = PALO.grueso;
  g.stroke(palo);
  g.translate(cabeza, alto);
  g.rotate(-Math.asin((cabeza - x) / LARGO));
  /** @type {(k: number, color: string) => void} */
  const bola = (k, color) => {
    g.beginPath();
    g.ellipse(0, 0, w * k, h * k, 0, 0, VUELTA);
    g.fillStyle = color;
    g.fill();
  };
  if (calor > 0) {
    g.globalAlpha = calor ** 2 / 2;
    bola(CABEZA.brasa, oro.luz);
    g.globalAlpha = 1;
  }
  bola(1 + CABEZA.filo / w, tinta.base);
  bola(1, quemado ? tinta.luz : rojo.base);
  const [bx, by, r] = CABEZA.brillo;
  g.translate(bx, by);
  bola(r / w, calor > 1 / 2 ? oro.luz : rojo.luz);
  g.restore();
}

// Las lenguas, de afuera a adentro: su tamaño y su tinta.
const LENGUAS = [
  { k: 1.13, color: tinta.base },
  { k: 1, color: rojo.base },
  { k: 0.74, color: oro.base },
  { k: 0.42, color: papel.base },
];
const ANCHO = 0.36;
// Media lengua y la otra: tiradores y punta, en partes de lo ancho y lo alto.
const LENGUA = [
  [1.5, -0.4, 0.9, 0.45, 0.1, 1],
  [-0.2, 0.55, -1.7, 0.3, 0, 0],
];
/** La llama, con su base en (x, y). @type {(g: G, x: number, y: number, ancho: number, alto: number) => void} */
export function llama(g, x, y, ancho, alto) {
  for (const { k, color } of LENGUAS) {
    const [h, w] = [alto * k, ancho * k * ANCHO];
    const [ida, vuelta] = LENGUA;
    g.beginPath();
    g.moveTo(x, y - w / 2);
    g.bezierCurveTo(
      x + ida[0] * w,
      y + ida[1] * w,
      x + ida[2] * w,
      y + ida[3] * h,
      x + ida[4] * w,
      y + h,
    );
    g.bezierCurveTo(
      x + vuelta[0] * w,
      y + vuelta[1] * h,
      x + vuelta[2] * w,
      y + vuelta[3] * h,
      x,
      y - w / 2,
    );
    g.fillStyle = color;
    g.fill();
  }
}

const CHASQUIDO = {
  picos: 9,
  dentro: 0.42,
  tam: [0.6, 1.5],
  capas: [
    { k: 1.28, color: tinta.base },
    { k: 1, color: oro.base },
    { k: 0.6, color: papel.luz },
  ],
};
/** Un chasquido de historieta, de papel y oro; `k`, qué tan fuerte.
 * @type {(g: G, x: number, y: number, gira: number, k: number) => void} */
export function chasquido(g, x, y, gira, k) {
  const { picos, dentro, tam, capas } = CHASQUIDO;
  const r = mezcla(tam[0], tam[1], k);
  for (const { k: q, color } of capas) {
    figura(
      g,
      lista(2 * picos, (i) => {
        const [dx, dy] = polar(
          r * q * (i % 2 ? dentro : 1),
          gira + (i * VUELTA) / (2 * picos),
        );
        return [x + dx, y + dy];
      }),
      color,
    );
  }
}
/** @type {(g: G, pts: P[], color: string) => void} */
export function figura(g, pts, color) {
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}
