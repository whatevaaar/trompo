// Acentos de presentación en radianes. Cada ficha elige un gesto. Dos
// acentos permiten, por ejemplo, mirar la cuerda y después al rival.
import { MathUtils } from "three";
/**
 * @typedef {object} Acento
 * @property {number[]} tiempo inicio, punto alto y fin en segundos
 * @property {number[]} cara
 * @property {number[]} izq elevación, apertura y giro de muñeca
 * @property {number[]} der
 */
export const entradas = {
  enredo: [
    {
      tiempo: [0, 0.42, 0.94],
      cara: [0.225, -0.12, 0],
      izq: [0.16, -0.06, 0.14],
      der: [0.21, 0.064, -0.12],
    },
    {
      tiempo: [0.66, 1.02, 1.48],
      cara: [-0.096, 0.21, 0.14],
      izq: [0.22, 0.16, -0.18],
      der: [0.06, 0.13, 0.13],
    },
  ],
  mide: [
    {
      tiempo: [0, 0.64, 1.44],
      cara: [0.083, 0.25, -0.095],
      izq: [0.069, 0.17, 0.145],
      der: [0.102, 0.045, -0.17],
    },
  ],
  planta: [
    {
      tiempo: [0, 0.29, 0.86],
      cara: [0.09, 0, 0],
      izq: [0.13, 0.49, 0.12],
      der: [0.05, 0.24, -0.1],
    },
    {
      tiempo: [0.57, 0.94, 1.54],
      cara: [-0.17, -0.145, 0.035],
      izq: [-0.036, 0, 0.07],
      der: [-0.04, 0, 0.06],
    },
  ],
  corre: [
    {
      tiempo: [0, 0.27, 0.64],
      cara: [-0.044, 0.21, -0.13],
      izq: [0.145, 0.19, 0.12],
      der: [-0.018, 0, 0],
    },
    {
      tiempo: [0.49, 0.84, 1.34],
      cara: [0.082, 0.08, 0.07],
      izq: [-0.18, -0.22, 0.13],
      der: [0.039, 0, 0],
    },
  ],
  presume: [
    {
      tiempo: [0, 0.63, 1.52],
      cara: [-0.098, -0.28, -0.16],
      izq: [0.04, 0.18, 0.11],
      der: [0.178, -0.14, 0.47],
    },
  ],
  asoma: [
    {
      tiempo: [0, 0.72, 1.51],
      cara: [0.078, 0.48, -0.23],
      izq: [0.076, 0.17, 0.16],
      der: [0.16, 0.26, 0.18],
    },
  ],
  domina: [
    {
      tiempo: [0, 0.69, 1.54],
      cara: [0.21, -0.42, 0.18],
      izq: [-0.07, 0.16, 0.28],
      der: [0.26, 0.03, 0],
    },
  ],
};
/** @type {(t:number,a:Acento)=>number} */
export function peso(t, a) {
  const [sale, tope, fin] = a.tiempo;
  return (
    MathUtils.smoothstep(t, sale, tope) - MathUtils.smoothstep(t, tope, fin)
  );
}
