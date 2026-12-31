// Lo que hay en la carpintería. Todo en cm, con el origen en el piso.
import { lista } from "../base/num.js";
import { TONO } from "./bulto.js";
import { MADERA } from "../piezas/tintas.js";
/** @import { Pieza } from "./bulto.js" */

const ACOSTADO = Math.PI / 2;

const SIERRA = { dientes: 22, largo: 32, alto: 2, hondo: 1.1, sube: 0.13 };
// El filo va del mango a la punta, con sus dientes.
const dientes = lista(2 * SIERRA.dientes + 1, (i) => {
  const { dientes: n, largo, alto, hondo, sube } = SIERRA;
  const x = (i * largo) / (2 * n);
  return [x, x * sube + (i % 2 ? alto - hondo : alto)];
});
/** @type {Pieza[]} */
export const SERRUCHO = [
  {
    recorte: [...dientes, [32, 9], [0, 11.5]],
    grueso: 0.35,
    color: TONO.lamina,
  },
  {
    recorte: [
      [-9, 3.4],
      [-8.4, 1.4],
      [-6.4, 0.9],
      [-4.6, 2],
      [1.6, 2.6],
      [3.2, 5.2],
      [2.4, 11.2],
      [-1, 12.4],
      [-5.4, 13.2],
      [-7.6, 12.6],
      [-7.6, 11],
      [-5.4, 10],
      [-6.2, 7],
    ],
    grueso: 1.7,
    color: TONO.rojo,
  },
  {
    palo: [0.55, 0.55, 2.1],
    en: [0, 5],
    gira: [ACOSTADO, 0, 0],
    color: TONO.oro,
  },
  {
    palo: [0.55, 0.55, 2.1],
    en: [-0.6, 9.4],
    gira: [ACOSTADO, 0, 0],
    color: TONO.oro,
  },
].map((p) => ({ ...p, en: p.en && [...p.en, 0] }));

/** @type {Pieza[]} */
export const MARTILLO = [
  {
    palo: [0.75, 1, 22],
    en: [2, 1.5, 0],
    gira: [0, 0, ACOSTADO],
    color: TONO.palo,
  },
  {
    palo: [1.15, 1.2, 7],
    en: [10.5, 1.5, 0],
    gira: [0, 0, ACOSTADO],
    color: TONO.rojo,
  },
  { caja: [2.8, 3, 4.4], en: [-9.6, 1.6, 0.2], color: TONO.azul },
  {
    palo: [1.8, 1.8, 2.6],
    en: [-9.6, 1.8, 3.6],
    gira: [ACOSTADO, 0, 0],
    color: TONO.azul,
  },
  {
    recorte: [
      [-1.6, 0.4],
      [-5, 1.6],
      [-7.4, 0.2],
      [-5, 3],
      [-1.6, 3.2],
    ],
    grueso: 2.4,
    en: [-9.6, 0, 0],
    gira: [0, -ACOSTADO, 0],
    color: TONO.azul,
  },
];

/** @type {Pieza[]} */
export const CEPILLO = [
  { caja: [19, 4, 5.4], en: [0, 2, 0], color: TONO.madera },
  { caja: [19.4, 0.8, 5.8], en: [0, 0.4, 0], color: TONO.tabla },
  {
    caja: [0.6, 6.4, 3.8],
    en: [1.6, 5, 0],
    gira: [0, 0, -0.6],
    color: TONO.lamina,
  },
  {
    caja: [1.4, 4.4, 3.4],
    en: [0.1, 5, 0],
    gira: [0, 0, -0.6],
    color: TONO.rojo,
  },
  { palo: [0.8, 1.1, 2], en: [-6.6, 4.8, 0], color: TONO.palo },
  { bola: [1.5, 1.4, 1.5], en: [-6.6, 6.4, 0], color: TONO.palo },
  {
    recorte: [
      [4.4, 3.6],
      [9, 3.6],
      [9.4, 6],
      [8.4, 9.4],
      [6.4, 9.6],
      [6.8, 7],
      [5.8, 5.4],
    ],
    grueso: 1.8,
    color: TONO.palo,
  },
];

/** @type {Pieza[]} */
export const LAPIZ = [
  {
    palo: [0.75, 0.75, 14, 6],
    en: [0, 0.75, 0],
    gira: [0, 0, ACOSTADO],
    color: TONO.rojo,
  },
  {
    palo: [0.28, 0.75, 2.4, 6],
    en: [-8.2, 0.75, 0],
    gira: [0, 0, ACOSTADO],
    color: TONO.palo,
  },
  {
    palo: [0.03, 0.28, 0.9, 6],
    en: [-9.8, 0.75, 0],
    gira: [0, 0, ACOSTADO],
    color: TONO.tinta,
  },
  {
    palo: [0.78, 0.78, 1.4],
    en: [7.6, 0.75, 0],
    gira: [0, 0, ACOSTADO],
    color: TONO.oro,
  },
];

const METRO = {
  tramo: [13, 0.6, 2],
  raya: { w: 0.28, alto: 0.1, largo: [1.7, 1], encima: 0.64 },
  tramos: [
    [0, 0, 0.5],
    [9.6, 0.6, -0.62],
    [19.4, 0, 0.42],
  ],
  rayas: 6,
  paso: 2,
};
/** El metro de madera, a medio doblar. @type {Pieza[]} */
export const PLEGABLE = METRO.tramos.flatMap(([x, y, giro]) => [
  {
    caja: METRO.tramo,
    en: [x, METRO.tramo[1] / 2 + y, 0],
    gira: [0, giro, 0],
    color: TONO.oro,
  },
  ...lista(METRO.rayas, (i) => {
    const corre = (i + 1 / 2 - METRO.rayas / 2) * METRO.paso;
    return {
      caja: [METRO.raya.w, METRO.raya.alto, METRO.raya.largo[i % 2]],
      en: [
        x + Math.cos(giro) * corre,
        METRO.raya.encima + y,
        -Math.sin(giro) * corre,
      ],
      gira: [0, giro, 0],
      sinFilo: true,
      color: TONO.tinta,
    };
  }),
]);

/** Un bote de pintura abierto. @type {(color: string) => Pieza[]} */
export const bote = (color) => [
  { palo: [4, 4, 7.6, 24], en: [0, 3.8, 0], color: TONO.papel },
  { palo: [4.08, 4.08, 3.6, 24], en: [0, 3.6, 0], color },
  { palo: [4.3, 4.3, 0.7, 24], en: [0, 7.7, 0], color: TONO.lamina },
  { palo: [3.6, 3.6, 0.2, 24], en: [0, 8.1, 0], color, sinFilo: true },
  // Lo que escurrió.
  { bola: [0.6, 2, 0.5], en: [1.4, 6, 3.8], color, sinFilo: true },
  { bola: [0.5, 1.2, 0.5], en: [-0.4, 6.8, 4], color, sinFilo: true },
];
/** @type {(color: string) => Pieza[]} */
export const brocha = (color) => [
  { palo: [0.5, 0.8, 8], en: [0, 13, 0], color: TONO.palo },
  { caja: [3.4, 2, 1.3], en: [0, 8.4, 0], color: TONO.oro },
  { caja: [3.2, 3.4, 1.1], en: [0, 5.8, 0], color: TONO.palo },
  { caja: [3.3, 1.6, 1.2], en: [0, 4.2, 0], color },
];

/** Un trompo recién torneado, sin pintar. @type {Pieza[]} */
export const CRUDO = [
  {
    torno: [
      [0, 0],
      [0.5, 0.4],
      [0.7, 1.4],
      [2.2, 3.6],
      [3.5, 5.6],
      [3.7, 6.8],
      [3.1, 8.2],
      [2, 8.9],
      [1.7, 9.4],
      [2, 9.8],
      [1.8, 10.3],
      [0, 10.4],
    ],
    color: TONO.palo,
  },
];
/** @type {Pieza[]} */
export const RIZO = [
  {
    rizo: [0.5, 2.1, 1.9, 2.2],
    en: [0, 2, 0],
    color: MADERA.palida,
  },
];
/** @type {Pieza[]} */
export const RIZO_LARGO = [
  {
    rizo: [0.9, 2.6, 1.35, 2.6],
    en: [0, 2.5, 0],
    color: MADERA.clara,
  },
];
/** @type {Pieza[]} */
export const CLAVO = [
  {
    palo: [0.2, 0.2, 4.4, 8],
    en: [0, 0.4, 0],
    gira: [0, 0, ACOSTADO],
    color: TONO.lamina,
  },
  {
    palo: [0.65, 0.65, 0.3, 10],
    en: [2.3, 0.5, 0],
    gira: [0, 0, ACOSTADO],
    color: TONO.lamina,
  },
];

const PILA = [
  { caja: [30, 2.2, 7], en: [0, 1.1, 0], color: TONO.madera },
  {
    caja: [28, 2.2, 7],
    en: [1, 3.3, 0.4],
    gira: [0, 0.05, 0],
    color: TONO.palo,
  },
  {
    caja: [30, 2.2, 6.4],
    en: [-1, 5.5, 0],
    gira: [0, -0.07, 0],
    color: MADERA.media,
  },
];
/** Tablas apiladas. @type {Pieza[]} */
export const TABLAS = PILA;

const PATA = { x: 13, z: 4.2, abre: 0.36 };
/** El burro donde se corta, con una tabla encima. @type {Pieza[]} */
export const BURRO = [
  { caja: [34, 3, 4], en: [0, 19, 0], color: TONO.madera },
  {
    caja: [44, 1.6, 9],
    en: [3, 21.4, 0],
    gira: [0, 0.06, 0],
    color: TONO.palo,
  },
  ...[-1, 1].flatMap((lado) => [
    ...[-1, 1].map((pata) => ({
      caja: [2.6, 20, 2.6],
      en: [lado * PATA.x, 9.4, pata * PATA.z],
      gira: [-pata * PATA.abre, 0, 0],
      color: TONO.madera,
    })),
    {
      caja: [1.6, 2, 9.4],
      en: [lado * PATA.x, 7.4, 0],
      color: TONO.tabla,
    },
  ]),
];
