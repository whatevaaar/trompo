// Lo que hay en el patio de la casa. Todo en cm, con el origen en el piso.
import * as THREE from "three";
import { lista } from "../base/num.js";
import { FLOR } from "./bugambilia.js";
import { TONO } from "./bulto.js";
import { polar, VUELTA } from "./lienzo.js";
import {
  MADERA,
  medio,
  nopal,
  papel,
  rosa,
  tinta,
  turquesa,
} from "../piezas/tintas.js";
/** @import { Pieza } from "./bulto.js" */

const CANTERA = {
  cuerpo: medio(MADERA.media, tinta.luz),
  claro: medio(papel.sombra, papel.base),
  hondo: medio(papel.sombra, tinta.sombra),
};
const ESTRIAS = [-3, -1.8, -0.6, 0.6, 1.8, 3];
const TALLA = { gira: 0.2, x: 4.7, y: 11.4 };
/** El lavadero de piedra: la pileta con agua, donde se talla y su llave.
 * @type {Pieza[]} */
export const LAVADERO = [
  { caja: [18, 8.6, 9], en: [0, 4.3, 0], color: CANTERA.cuerpo },
  { caja: [19.4, 1.6, 10.4], en: [0, 9.2, 0], color: CANTERA.claro },
  { caja: [8, 0.5, 7.4], en: [-4.7, 10.1, 0], color: CANTERA.hondo },
  {
    caja: [7.2, 0.3, 6.6],
    en: [-4.7, 10.4, 0],
    color: turquesa.luz,
    sinFilo: true,
  },
  {
    caja: [8.2, 1.2, 8.4],
    en: [4.7, 10.7, 0],
    gira: [TALLA.gira, 0, 0],
    color: CANTERA.claro,
  },
  ...ESTRIAS.map((z) => ({
    caja: [6.8, 0.5, 0.5],
    en: [TALLA.x, TALLA.y - z * TALLA.gira, z],
    gira: [TALLA.gira, 0, 0],
    color: CANTERA.hondo,
    sinFilo: true,
  })),
  { palo: [0.6, 0.6, 17], en: [-4.7, 8.5, -5], color: TONO.lamina },
  {
    palo: [0.7, 0.7, 4],
    en: [-4.7, 16.4, -3.4],
    gira: [Math.PI / 2, 0, 0],
    color: TONO.lamina,
  },
  { caja: [3, 0.7, 0.7], en: [-4.7, 17.6, -3.6], color: TONO.rojo },
  {
    caja: [2.6, 1.3, 1.7],
    en: [8, 12, -2.6],
    gira: [TALLA.gira, 0.4, 0],
    color: rosa.luz,
  },
];

const PATAS = [-1, 1];
const RESPALDO = [
  [-5, 0],
  [5, 0],
  [5.4, 5.4],
  [4.4, 6.8],
  [-4.4, 6.8],
  [-5.4, 5.4],
];
const ESTRELLA = { puntas: 5, fuera: 2.4, dentro: 1, gira: Math.PI / 2 };
const estrella = lista(2 * ESTRELLA.puntas, (i) =>
  polar(
    i % 2 ? ESTRELLA.dentro : ESTRELLA.fuera,
    (i * VUELTA) / (2 * ESTRELLA.puntas) + ESTRELLA.gira,
  ),
);
const PATA = { atras: 5, adelante: 4.3 };
const RECUESTA = -0.16;
/** Una silla de lámina, de las que se doblan. @type {Pieza[]} */
export const SILLA = [
  ...PATAS.flatMap((s) => [
    {
      palo: [0.55, 0.55, 20],
      en: [s * PATA.atras, 9.7, -1.4],
      gira: [-0.32, 0, 0],
      color: TONO.papel,
    },
    {
      palo: [0.55, 0.55, 11.6],
      en: [s * PATA.adelante, 5.2, -0.4],
      gira: [0.7, 0, 0],
      color: TONO.papel,
    },
  ]),
  { caja: [9.8, 0.9, 8.6], en: [0, 9.4, 0.4], color: TONO.oro },
  {
    recorte: RESPALDO,
    grueso: 0.7,
    en: [0, 13, -3],
    gira: [RECUESTA, 0, 0],
    color: TONO.oro,
  },
  {
    recorte: estrella,
    grueso: 0.3,
    en: [0, 16.4, -3],
    gira: [RECUESTA, 0, 0],
    color: TONO.rojo,
    sinFilo: true,
  },
];

const CHILE = [
  [-0.5, 2.3],
  [0.7, 2.2],
  [1.1, 0.8],
  [0.5, -1],
  [-1.1, -2.4],
  [-0.5, -0.6],
  [-0.9, 1],
];
const HOJA = [
  [0, 0],
  [1.9, 1.6],
  [2.9, 4],
  [2.6, 6.2],
  [1.4, 8.2],
  [0, 9.8],
  [-1.4, 8.2],
  [-2.6, 6.2],
  [-2.9, 4],
  [-1.9, 1.6],
];
/** Hojas de la mata: hacia dónde caen, cuánto y a qué escala. */
const HOJAS = [
  [0.3, 0.08, 1.1],
  [1.7, 0.42, 1.05],
  [4.6, 0.46, 1],
  [2.6, 0.72, 0.8],
  [3.7, 0.7, 0.86],
  [5.7, 0.82, 0.8],
  [0.7, 0.86, 0.84],
];
const TALLO = { y: 7.9, abre: 0.9 };
/** Una hoja que cae hacia `a`. @type {(a: number, cae: number) => number[]} */
const inclina = (a, cae) => {
  const { x, y, z } = new THREE.Euler(cae, a, 0, "YXZ").reorder("XYZ");
  return [x, y, z];
};
const BOTE = 3.7;
/** Una mata de hoja grande en su lata de chiles.
 * @type {(lata: string, faja: string) => Pieza[]} */
export const maceta = (lata, faja) => [
  { palo: [BOTE, BOTE, 8, 22], en: [0, 4, 0], color: TONO.lamina },
  { palo: [3.85, 3.85, 5.4, 22], en: [0, 4, 0], color: lata },
  {
    recorte: CHILE,
    grueso: 0.5,
    en: [0, 4, 3.8],
    gira: [0, 0, -0.5],
    color: faja,
  },
  { palo: [3.95, 3.95, 0.6, 22], en: [0, 8, 0], color: TONO.lamina },
  {
    palo: [3.3, 3.3, 0.3, 22],
    en: [0, 8.3, 0],
    color: MADERA.vieja,
  },
  ...HOJAS.map(([a, cae, k], i) => ({
    recorte: HOJA.map(([x, y]) => [x * k, y * k]),
    grueso: 0.4,
    en: [Math.sin(a) * TALLO.abre, TALLO.y, Math.cos(a) * TALLO.abre],
    gira: inclina(a, cae),
    color: i % 2 ? TONO.hoja : medio(nopal.base, nopal.luz),
  })),
];

const TABLAS = [1.4, 4.6, 7.8];
const REJA = { hondo: 5, largo: 7 };
/** Un huacal volteado de lado. @type {Pieza[]} */
export const HUACAL = [
  ...PATAS.flatMap((s) => [
    ...TABLAS.map((y) => ({
      caja: [15, 2.2, 0.6],
      en: [0, y, s * REJA.hondo],
      color: TONO.palo,
    })),
    { caja: [0.8, 9.4, 11], en: [s * REJA.largo, 4.7, 0], color: TONO.madera },
  ]),
  { caja: [14, 0.6, 10], en: [0, 0.4, 0], color: TONO.tabla },
];

const CANICA = 1.25;
/** Una canica con su gajo. @type {(vidrio: string, gajo: string) => Pieza[]} */
export const canica = (vidrio, gajo) => [
  { bola: [CANICA, CANICA, CANICA], en: [0, CANICA, 0], color: vidrio },
  {
    bola: [1.29, 1.29, 0.42],
    en: [0, CANICA, 0],
    gira: [0.4, 0.7, 0.3],
    color: gajo,
    sinFilo: true,
  },
];

const DIENTE = Math.PI / 4;
/** Un ladrillo enterrado de canto, en diagonal. @type {(color: string) => Pieza[]} */
export const ladrillo = (color) => [
  { caja: [2.3, 5.2, 2.5], gira: [DIENTE, 0, 0], color },
];
/** Lo que tira la bugambilia. @type {Pieza[]} */
export const PETALO = [
  {
    recorte: [
      [0, -1.1],
      [0.8, 0],
      [0, 1.2],
      [-0.8, 0],
    ],
    grueso: 0.16,
    en: [0, 0.2, 0],
    gira: [-Math.PI / 2, 0.12, 0],
    color: FLOR[1],
  },
];
/** @type {Pieza[]} */
export const PIEDRA = [
  {
    roca: [1.2, 0.9, 1],
    en: [0, 0.3, 0],
    color: MADERA.parda,
  },
];
/** @type {Pieza[]} */
export const LAJA = [
  { roca: [1.5, 0.7, 1.1], en: [0, 0.2, 0], color: MADERA.media },
];
