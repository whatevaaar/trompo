// El patio de la casa a las cinco de la tarde: los niños trazaron su ruedo en la
// tierra, entre el lavadero y la silla de lámina.
import { lista } from "../base/num.js";
import { azar } from "../base/rng.js";
import {
  BARRO,
  CIELO,
  MADERA,
  TINTAS,
  medio,
  nopal,
} from "../piezas/tintas.js";
import { bugambilia } from "./bugambilia.js";
import { TONO } from "./bulto.js";
import { casa } from "./casa.js";
import { CAJITA, cerillo } from "./cerillos.js";
import { corcholata } from "./juguetes.js";
import { polar, VUELTA } from "./lienzo.js";
import { PISO_PATIO } from "./piso.js";
import { cubeta } from "./tendido.js";
import {
  canica,
  HUACAL,
  LAJA,
  ladrillo,
  LAVADERO,
  maceta,
  PETALO,
  PIEDRA,
  SILLA,
} from "./trastes.js";
/** @import { Puesta } from "./bulto.js" */
/** @import { Acabado } from "./escenarios.js" */

const CERCO = { cuantos: 78, q: 40.9, colores: [TONO.barro, BARRO.claro] };
/** El ruedo va cercado con ladrillo enterrado en diagonal. @type {Puesta[]} */
const cerco = CERCO.colores.map((color, k) => ({
  que: ladrillo(color),
  lugares: lista(CERCO.cuantos / 2, (i) => {
    const a = ((2 * i + k) * VUELTA) / CERCO.cuantos;
    const [x, z] = polar(CERCO.q, a);
    return [x, z, -a];
  }),
}));

// Piedras de río: x, z, cuánto giran y qué tan grandes son.
const PIEDRAS = [
  [-33, -44, 0.4, 1.5],
  [-36, -42, 1.9, 0.8],
  [3, -44, 2.2, 0.6],
  [25, -44, 1, 0.9],
  [47, -26, 0.2, 1.3],
  [54, 2, 1.2, 2.4],
  [57, 5, 2.6, 1.5],
  [-53, -22, 0.8, 2.2],
  [-50, -19, 2, 1.1],
  [-48, 22, 1.4, 1.2],
  [-31, 38, 0.3, 0.9],
  [-8, 46, 2.1, 1],
  [5, 48, 0.9, 1.5],
  [30, 38, 1.7, 1.2],
  [38, 31, 2.8, 0.7],
  [48, 26, 0.5, 1.6],
];
const piedras = PIEDRAS.map(([x, z, giro, escala], i) => ({
  que: i % 2 ? PIEDRA : LAJA,
  en: [x, z],
  gira: [0, giro, 0],
  escala,
}));

// La barda de la portada mide 2048 px y 64 cm de ancho.
const PORTADA = {
  escala: 32,
  // La flor va más chica que en la barda de la mesa: aquí se ve de cerca.
  chica: 0.62,
  semilla: 5,
  // Desde la orilla de arriba, al centro: x, y y radio (cm).
  ramas: [
    [-6, 13.6, 1.9],
    [-8.8, 14.8, 2.5],
    [-9, 18.4, 1.5],
    [-9.2, 21, 1],
    [-14, 14.6, 3.4],
    [-15.4, 19.4, 2.3],
    [-19, 15, 4],
    [6.4, 13.4, 1.7],
    [9, 14.4, 2.3],
    [9.4, 17.6, 1.3],
    [14.4, 14.4, 3.2],
    [19, 15.6, 4],
    [18, 21, 2],
  ],
};
/** @type {NonNullable<Acabado["barda"]["encima"]>} */
function enramada(g, w) {
  g.save();
  g.translate(w / 2, 0);
  const { escala, chica, ramas, semilla } = PORTADA;
  g.scale(escala * chica, escala * chica);
  bugambilia(
    g,
    azar(semilla),
    ramas.map((bola) => bola.map((v) => v / chica)),
  );
  g.restore();
}
// Tirados: x, z y hacia dónde apuntan.
const CERILLOS = {
  mesa: [
    [13, -46, 0.7],
    [-2, -48, 1.9],
    [46, 8, 0.4],
    [-46, 12, 2],
    [12, 46, 1.2],
  ],
  portada: [
    [6.6, -2.5, 1.1],
    [5.2, 2.6, 0.5],
    [-5.4, 2.4, -0.9],
  ],
};
const ACOSTADA = -Math.PI / 2;

/** @type {Acabado} */
export const PATIO = {
  suelo: PISO_PATIO,
  borde: [TINTAS.oro, TINTAS.papel],
  surco: MADERA.honda,
  barda: {
    rayos: CIELO.patio.rayos,
    pelado: [MADERA.media, MADERA.tostada],
    ladrillo: true,
    encima: enramada,
  },
  telon: casa,
  alcance: 60,
  mesa: [
    ...cerco,
    ...piedras,
    { que: LAVADERO, en: [-24, -52], gira: [0, 0.12, 0] },
    { que: cubeta(TINTAS.azul), en: [-11, -48], gira: [0, 0.5, 0] },
    { que: SILLA, en: [19, -51], gira: [0, -0.3, 0] },
    { que: maceta(TINTAS.rojo, TINTAS.papel), en: [31, -45] },
    { que: maceta(TINTAS.papel, TINTAS.rojo), en: [-40, -50] },
    { que: CAJITA, en: [6, -47, 4], gira: [-0.12, -0.3, 0], escala: 1.6 },
    { que: CAJITA, en: [46, 18, 1.3], gira: [ACOSTADA, 0, 0.5], escala: 1.6 },
    ...CERILLOS.mesa.map(cerillo),
    { que: HUACAL, en: [62, -40], gira: [0, -0.4, 0] },
    { que: HUACAL, en: [-70, -38], gira: [0, 0.5, 0] },
    { que: maceta(TINTAS.oro, TINTAS.rojo), en: [-60, 2] },
    { que: SILLA, en: [70, -8], gira: [0, -1.1, 0] },
    { que: corcholata(TINTAS.rojo, TINTAS.papel), en: [-17, 43] },
    { que: corcholata(TINTAS.oro, TINTAS.rojo), en: [-23, 41] },
    { que: corcholata(TINTAS.azul, TINTAS.papel), en: [44, -14] },
    {
      que: canica(medio(nopal.base, nopal.luz), TINTAS.papel),
      en: [20, 42],
    },
    { que: canica(TINTAS.azul, TINTAS.oro), en: [24, 41] },
    { que: canica(TINTAS.rojo, TINTAS.papel), en: [22, 45] },
    {
      que: canica(medio(nopal.base, nopal.luz), TINTAS.papel),
      en: [-46, -6],
    },
    {
      que: PETALO,
      lugares: [
        [27, -44, 0.4],
        [38, -41, 1.6],
        [30, -55, 2.2],
        [16, -44, 2.8],
        [41, -52, 0.9],
        [44, -36, 2],
        [36, 40, 1.1],
        [-52, -40, 0.3],
        [-49, -47, 2.4],
        [52, -30, 1.4],
      ],
    },
  ],
  portada: [
    {
      que: CAJITA,
      en: [-4.7, -6.5, 2.8],
      gira: [-0.03, 0.3, 0],
      escala: 1.05,
    },
    ...CERILLOS.portada.map(cerillo),
    { que: maceta(TINTAS.rojo, TINTAS.papel), en: [7.5, -6.6], escala: 0.66 },
    { que: canica(TINTAS.azul, TINTAS.oro), en: [0.9, 5.8], escala: 0.42 },
    {
      que: PETALO,
      lugares: [
        [-1.5, 6.4, 0.6],
        [2.6, 7, 2],
      ],
      escala: 0.6,
    },
  ],
};
