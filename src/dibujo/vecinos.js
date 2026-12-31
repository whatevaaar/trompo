// Las casas de junto, vistas desde la azotea: de la calle para arriba, con lo
// que cada quien tiene en su techo. La física deja caer entre ellas: ninguna
// llega a menos de lo que vuela un trompo al irse para abajo (ADR 0026).
import { lista } from "../base/num.js";
import { BARRO, TINTA, TINTAS, azul, cuarto, medio } from "../piezas/tintas.js";
import {
  cubeta,
  GERANIO,
  NOPAL,
  PAPALOTE,
  ROPA,
  TINACO,
  VARILLAS,
} from "./tendido.js";
/** @import { Pieza, Puesta } from "./bulto.js" */

// Lo que está abajo se ve más azul: le toca menos sol.
/** @type {(color: string) => string} */
const lejos = (color) => cuarto(color, azul.sombra);
const CASA = {
  techo: { alto: 1.6, sale: 0.8, color: TINTAS.papel },
  piso: { alto: 0.4, color: BARRO.rosado },
  ventana: { w: 4, h: 6, grueso: 0.5, cada: 11, desde: 6 },
  // Cuántas ventanas a lo ancho.
  columnas: 9,
};
/** Una casa: su ancho, alto y hondo (cm).
 * @type {(w: number, h: number, d: number, color: string) => Pieza[]} */
function casa(w, h, d, color) {
  const { techo, piso, ventana: v, columnas } = CASA;
  const [a, b] = [Math.floor(w / columnas), Math.floor((h - v.desde) / v.cada)];
  return [
    { caja: [w, h, d], en: [0, h / 2, 0], color },
    {
      caja: [w + techo.sale, techo.alto, d + techo.sale],
      en: [0, h, 0],
      color: techo.color,
    },
    {
      caja: [w - techo.sale, piso.alto, d - techo.sale],
      en: [0, h + techo.alto / 2, 0],
      color: piso.color,
      sinFilo: true,
    },
    ...lista(a * b, (i) => ({
      caja: [v.w, v.h, v.grueso],
      en: [
        ((i % a) + 1 / 2 - a / 2) * (w / a),
        h - v.desde - Math.floor(i / a) * v.cada,
        d / 2,
      ],
      color: (i * a + b) % columnas ? TINTA : TINTAS.oro,
      sinFilo: true,
    })),
  ];
}
// x, z, ancho, alto, hondo y color. Las de atrás asoman sobre la losa.
/** @type {[number, number, number, number, number, string][]} */
const CASAS = [
  [-6, -86, 74, 70, 30, BARRO.rosado],
  [-66, -74, 34, 52, 40, TINTAS.oro],
  [64, -78, 38, 60, 36, medio(TINTAS.rojo, BARRO.claro)],
  [-82, -20, 34, 38, 44, medio(TINTAS.papel, azul.luz)],
  [84, -24, 36, 30, 40, lejos(TINTAS.oro)],
  [-80, 34, 36, 24, 40, lejos(BARRO.vivo)],
  [84, 30, 36, 40, 42, lejos(BARRO.rosado)],
  [-104, -120, 50, 74, 30, TINTAS.azul],
  [54, -128, 60, 66, 30, TINTAS.papel],
  [116, -104, 44, 72, 34, BARRO.claro],
  [-160, -80, 60, 56, 60, BARRO.rosado],
  [170, -60, 60, 50, 60, TINTAS.azul],
];
/** Encima de cuál va cada cosa, corrida cuánto, y a qué tamaño. */
const ENCIMA = [
  { casa: 0, que: ROPA, corre: [4, 6], escala: 0.8 },
  { casa: 0, que: TINACO, corre: [-26, -4], escala: 0.72 },
  { casa: 0, que: NOPAL, corre: [30, 8], escala: 0.7 },
  { casa: 0, que: GERANIO, corre: [-14, 11], escala: 0.6 },
  { casa: 0, que: cubeta(TINTAS.oro), corre: [20, 10], escala: 0.6 },
  { casa: 1, que: VARILLAS, corre: [-8, 10], escala: 0.8 },
  { casa: 2, que: PAPALOTE, corre: [-4, -12], escala: 0.8 },
  { casa: 1, que: TINACO, corre: [4, -6], escala: 0.7 },
  { casa: 2, que: TINACO, corre: [8, -4], escala: 0.7 },
  { casa: 2, que: GERANIO, corre: [-12, 10], escala: 0.6 },
  { casa: 3, que: NOPAL, corre: [8, 8], escala: 0.7 },
  { casa: 6, que: TINACO, corre: [4, 0], escala: 0.6 },
  { casa: 7, que: TINACO, corre: [0, 0], escala: 0.8 },
  { casa: 9, que: TINACO, corre: [-6, 0], escala: 0.8 },
];
/** @type {Puesta[]} */
export const VECINOS = [
  ...CASAS.map(([x, z, w, h, d, color]) => ({
    que: casa(w, h, d, color),
    en: [x, z],
  })),
  ...ENCIMA.map(({ casa: i, que, corre, escala }) => {
    const [x, z, , h] = CASAS[i];
    return {
      que,
      en: [x + corre[0], z + corre[1], h + CASA.techo.alto],
      escala,
    };
  }),
];
