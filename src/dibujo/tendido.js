// Lo que hay en la azotea. Todo en cm, con el origen en el piso.
import { lista } from "../base/num.js";
import { TONO } from "./bulto.js";
import { BARRO, MADERA, medio, azul, turquesa } from "../piezas/tintas.js";
/** @import { Pieza } from "./bulto.js" */

const RESORTE = Math.PI / 2;
const PALITO = [
  [-5, 0.35],
  [-1, 0.3],
  [4.4, 1.1],
  [4.4, 2],
  [1, 1.35],
  [-4.8, 1.1],
];
/** Una pinza de ropa, acostada. @type {(color: string) => Pieza[]} */
export const pinza = (color) => [
  ...[-1, 1].map((s) => ({
    recorte: PALITO.map(([x, y]) => [x, s * y]),
    grueso: 1.3,
    en: [0, 0.7, 0],
    gira: [-Math.PI / 2, 0, 0],
    color,
  })),
  {
    dona: [0.75, 0.24, 2 * Math.PI],
    en: [0.1, 1.4, 0],
    gira: [RESORTE, 0, 0],
    color: TONO.lamina,
  },
  { caja: [0.5, 0.3, 3], en: [0.1, 1.5, 0], color: TONO.lamina },
];

const ANILLOS = [7.6, 11.6, 15.6, 19.6];
/** El tinaco, sobre su base de tabiques. @type {Pieza[]} */
export const TINACO = [
  { caja: [19, 2.6, 19], en: [0, 1.3, 0], color: TONO.barro },
  { caja: [17, 2.4, 17], en: [0, 3.7, 0], color: BARRO.claro },
  {
    torno: [
      [0, 5],
      [8.6, 5],
      [9.2, 6],
      [9.2, 20],
      [8.6, 22],
      [4, 25],
      [3.6, 25.2],
    ],
    color: TONO.azul,
  },
  ...ANILLOS.map((y) => ({
    palo: [9.6, 9.6, 1.3, 26],
    en: [0, y, 0],
    color: medio(azul.sombra, azul.base),
  })),
  { palo: [3.8, 4.2, 2], en: [0, 26, 0], color: TONO.oro },
  { palo: [0.7, 0.7, 24], en: [10.8, 12, 3], color: TONO.lamina },
  {
    palo: [0.7, 0.7, 4],
    en: [9.4, 7.6, 3],
    gira: [0, 0, RESORTE],
    color: TONO.lamina,
  },
];

/** Pencas: dónde van, su ancho y su alto, y cuánto se ladean. */
const PENCAS = [
  { en: [0, 10, 0], tam: [2.7, 4], ladea: 0, color: TONO.hoja },
  { en: [-3.1, 14.2, 0.2], tam: [2.1, 3], ladea: 0.7, color: TONO.hoja2 },
  { en: [2.8, 14.6, 0], tam: [2.2, 3.2], ladea: -0.55, color: TONO.hoja },
  { en: [4.9, 18.6, 0.3], tam: [1.5, 2.2], ladea: -0.4, color: TONO.hoja2 },
];
const LATA = 3.4;
/** Un nopal en lata de chiles. @type {Pieza[]} */
export const NOPAL = [
  { palo: [LATA, LATA, 6.4, 22], en: [0, 3.2, 0], color: TONO.rojo },
  { palo: [3.5, 3.5, 2.6, 22], en: [0, 3.2, 0], color: TONO.papel },
  { palo: [3.65, 3.65, 0.5, 22], en: [0, 6.4, 0], color: TONO.lamina },
  {
    palo: [3.1, 3.1, 0.3, 22],
    en: [0, 6.6, 0],
    color: MADERA.vieja,
  },
  ...PENCAS.map(({ en, tam: [w, h], ladea, color }) => ({
    bola: [w, h, 1],
    en,
    gira: [0, ladea / 2, ladea],
    color,
  })),
  { bola: [0.8, 1.1, 0.8], en: [-4.8, 17.6, 0.2], color: TONO.rojo },
  { bola: [0.8, 1.1, 0.8], en: [1.8, 18.2, 0], color: TONO.rojo },
  { bola: [0.7, 1, 0.7], en: [5.7, 21.2, 0.3], color: TONO.rojo },
];

const FLORES = [
  [-2.6, 11.4, 1.4],
  [2.4, 11.8, 1.6],
  [0, 13.4, 0],
  [-0.4, 10.6, 3],
  [2.6, 10, -1.6],
];
/** @type {Pieza[]} */
export const GERANIO = [
  { palo: [4.2, 2.9, 5.6, 22], en: [0, 2.8, 0], color: TONO.barro },
  { palo: [4.7, 4.6, 1.6, 22], en: [0, 6, 0], color: BARRO.claro },
  { bola: [4.4, 3.2, 4.2], en: [0, 8.8, 0], color: TONO.hoja },
  { bola: [2.6, 2, 2.6], en: [-3.2, 8, 1.6], color: TONO.hoja2 },
  ...FLORES.map((en) => ({ bola: [1.3, 1.1, 1.3], en, color: TONO.rojo })),
];

/** @type {(color: string) => Pieza[]} */
export const cubeta = (color) => [
  {
    torno: [
      [0, 0],
      [3.4, 0],
      [4.4, 7.4],
      [4.8, 7.6],
      [4.8, 8.2],
      [4.2, 8.2],
      [4.1, 7],
      [0, 7],
    ],
    color,
  },
  {
    palo: [4, 4, 0.2, 22],
    en: [0, 7.1, 0],
    color: turquesa.luz,
    sinFilo: true,
  },
  {
    dona: [4.6, 0.26, Math.PI],
    en: [0, 8, 0],
    gira: [1.1, 0, 0],
    color: TONO.lamina,
  },
];

const VARILLA = [
  [-2.4, -2.4, 25],
  [2.4, -2.4, 22],
  [-2.4, 2.4, 20],
  [2.4, 2.4, 26],
];
/** Varillas esperando el segundo piso, con su botella. @type {Pieza[]} */
export const VARILLAS = [
  {
    caja: [8, 7, 8],
    en: [0, 3.5, 0],
    color: MADERA.clara,
  },
  ...VARILLA.map(([x, z, alto]) => ({
    palo: [0.36, 0.36, alto, 8],
    en: [x, alto / 2, z],
    color: TONO.barro,
  })),
  { caja: [5.6, 0.5, 5.6], en: [0, 11, 0], color: TONO.barro },
  { caja: [5.6, 0.5, 5.6], en: [0, 16, 0], color: TONO.barro },
  {
    torno: [
      [0.8, 20],
      [0.8, 21.6],
      [2, 24],
      [2, 30],
      [1.4, 31],
      [0, 31],
    ],
    en: [2.4, 0, 2.4],
    color: TONO.vidrio,
  },
];

/** Las prendas: cuelgan desde y = 0. @type {Record<string, number[][]>} */
const PRENDA = {
  playera: [
    [-3.4, 0],
    [-1.6, 0],
    [0, -1],
    [1.6, 0],
    [3.4, 0],
    [7, -3],
    [5.4, -5.6],
    [4, -4.6],
    [4.2, -12.6],
    [-4.2, -12.4],
    [-4, -4.6],
    [-5.4, -5.6],
    [-7, -3],
  ],
  short: [
    [-4.2, 0],
    [4.2, 0],
    [5.4, -7.6],
    [0.8, -8],
    [0, -4],
    [-0.8, -8],
    [-5.4, -7.6],
  ],
  calcetin: [
    [-1.2, 0],
    [1.2, 0],
    [1.2, -5],
    [3.8, -6.4],
    [3.6, -8],
    [0, -8],
    [-1.2, -6.2],
  ],
  toalla: [
    [-5, 0],
    [5, 0],
    [5.4, -13.6],
    [-4.8, -13.2],
  ],
};
const TENDEDERO = {
  alto: 20.5,
  lado: 41,
  cuelga: 1.6,
  prendas: [
    { que: "toalla", x: -31, color: TONO.oro, vuela: 0.1 },
    { que: "calcetin", x: -21.5, color: TONO.papel, vuela: -0.14 },
    { que: "calcetin", x: -16.5, color: TONO.papel, vuela: 0.16 },
    { que: "playera", x: -5.4, color: TONO.rojo, vuela: 0.12 },
    { que: "short", x: 9, color: TONO.azul, vuela: -0.12 },
    { que: "playera", x: 23, color: TONO.papel, vuela: 0.1 },
    { que: "short", x: 35, color: TONO.oro, vuela: -0.1 },
  ],
};
/** La cuerda se cuelga a la mitad. @type {(x: number) => number} */
const cuerda = (x) =>
  TENDEDERO.alto - TENDEDERO.cuelga * (1 - (x / TENDEDERO.lado) ** 2);
const TRAMOS = 12;
/** @type {Pieza[]} */
export const ROPA = [
  ...[-1, 1].flatMap((s) => [
    {
      palo: [0.8, 0.9, 22.5],
      en: [s * TENDEDERO.lado, 11.2, 0],
      color: TONO.madera,
    },
    {
      caja: [1, 1, 9],
      en: [s * TENDEDERO.lado, 20.9, 0],
      color: TONO.madera,
    },
  ]),
  ...lista(TRAMOS, (i) => {
    const { lado } = TENDEDERO;
    const [a, b] = [i, i + 1].map((k) => ((2 * k) / TRAMOS - 1) * lado);
    const [ya, yb] = [cuerda(a), cuerda(b)];
    return {
      caja: [Math.hypot(b - a, yb - ya), 0.4, 0.4],
      en: [(a + b) / 2, (ya + yb) / 2, 0],
      gira: [0, 0, Math.atan2(yb - ya, b - a)],
      sinFilo: true,
      color: TONO.tinta,
    };
  }),
  ...TENDEDERO.prendas.flatMap(({ que, x, color, vuela }) => [
    {
      recorte: PRENDA[que],
      grueso: 0.5,
      en: [x, cuerda(x), 0],
      gira: [vuela, vuela, 0],
      color,
    },
    ...[-1, 1].map((s) => ({
      caja: [0.7, 2.2, 1.2],
      en: [x + s, cuerda(x), 0],
      color: TONO.palo,
    })),
  ]),
];

const MONOS = [
  [-1.6, -2, 0.7],
  [-4.4, -3.4, -0.5],
  [-7.6, -3.8, 0.6],
];
/** Un papalote que se cayó de lado. @type {Pieza[]} */
export const PAPALOTE = [
  {
    recorte: [
      [0, 0],
      [7, 9],
      [0, 14],
    ],
    grueso: 0.3,
    color: TONO.rojo,
  },
  {
    recorte: [
      [0, 0],
      [0, 14],
      [-7, 9],
    ],
    grueso: 0.3,
    color: TONO.oro,
  },
  { caja: [14, 0.5, 0.5], en: [0, 9, 0.3], color: TONO.palo },
  { caja: [0.5, 14, 0.5], en: [0, 7, 0.3], color: TONO.palo },
  ...MONOS.map(([x, y, giro]) => ({
    caja: [2.6, 1.2, 0.4],
    en: [x, y, 0],
    gira: [0, 0, giro],
    color: TONO.azul,
  })),
];
