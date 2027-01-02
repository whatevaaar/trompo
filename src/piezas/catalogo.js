// Las piezas de un trompo (ADR 0006). Una pieza es geometría y masa: aquí no
// hay «ataque» ni «defensa»; lo que hace en la mesa sale de la física.
// Unidades: centímetros, gramos, segundos. z corre por el eje desde la punta.

import { UNICAS } from "./unicas.js";

/**
 * @typedef {object} Punta
 * @property {string} id
 * @property {number} masa
 * @property {number} largo   de la punta al cuerpo
 * @property {number} radio   de la bolita que toca el piso
 * @property {number} huella  radio del contacto: cuánto giro gasta
 * @property {number} roce    fricción de Coulomb
 *
 * @typedef {object} Cuerpo
 * @property {string} id
 * @property {number} masa
 * @property {number} radio
 * @property {number} centro  altura del centro geométrico sobre la punta
 * @property {number} cm      altura del centro de masa sobre la punta
 * @property {number} giro    inercia del eje = giro · m · r²
 * @property {number} vuelco  inercia transversal = vuelco · m · r²
 *
 * @typedef {object} Cabeza
 * @property {string} id
 * @property {number} masa
 * @property {number} alto    cuánto sobresale del cuerpo
 * @property {number} radio   de la cara de arriba
 * @property {number} curva   de la cara: < 0 domo, 0 plana, > 0 cuenco
 *
 * @typedef {{ punta: string, cuerpo: string, cabeza: string }} Armado
 * @typedef {"punta" | "cuerpo" | "cabeza"} Lugar
 *
 * @typedef {{ z: number, r: number, lugar: Lugar }} Esfera
 * @typedef {object} Forma  un trompo armado, listo para la física
 * @property {number} masa
 * @property {number} cm
 * @property {number} giro    inercia alrededor del eje
 * @property {number} vuelco  inercia transversal, en el centro de masa
 * @property {number} radio   el mayor
 * @property {number} alto
 * @property {Esfera[]} esferas  punta, cuerpo y cabeza
 * @property {{ z: number, r: number, curva: number }} cara
 * @property {{ huella: number, roce: number }} pisa
 */

/** @type {Lugar[]} */
export const LUGARES = ["punta", "cuerpo", "cabeza"];

/** @type {Record<string, Punta>} */
export const PUNTAS = {
  clavo: {
    id: "clavo",
    masa: 5,
    largo: 1.7,
    radio: 0.2,
    huella: 0.1,
    roce: 0.15,
  },
  bola: {
    id: "bola",
    masa: 10,
    largo: 1.1,
    radio: 0.4,
    huella: 0.095,
    roce: 0.3,
  },
  chata: {
    id: "chata",
    masa: 11,
    largo: 0.9,
    radio: 0.94,
    huella: 0.074,
    roce: 0.45,
  },
};
/** @type {Record<string, Cuerpo>} */
export const CUERPOS = {
  panzon: {
    id: "panzon",
    masa: 58,
    radio: 2.6,
    centro: 2.2,
    cm: 1.65,
    giro: 0.46,
    vuelco: 0.36,
  },
  alto: {
    id: "alto",
    masa: 39,
    radio: 2.3,
    centro: 2.3,
    cm: 2.15,
    giro: 0.49,
    vuelco: 0.5,
  },
  ancho: {
    id: "ancho",
    masa: 84,
    radio: 3,
    centro: 2.58,
    cm: 1.65,
    giro: 0.44,
    vuelco: 0.36,
  },
};
/** @type {Record<string, Cabeza>} */
export const CABEZAS = {
  domo: { id: "domo", masa: 6, alto: 0.4, radio: 1.2, curva: -0.35 },
  plana: { id: "plana", masa: 7, alto: 0.4, radio: 1.5, curva: 0 },
  corona: { id: "corona", masa: 7, alto: 0.6, radio: 1.35, curva: 0.25 },
};

/** Todas las que se pueden armar en el taller. @type {() => Armado[]} */
export const armados = () =>
  Object.keys(PUNTAS).flatMap((punta) =>
    Object.keys(CUERPOS).flatMap((cuerpo) =>
      Object.keys(CABEZAS).map((cabeza) => ({ punta, cuerpo, cabeza })),
    ),
  );
/** @type {(a: Armado) => string} */
export const nombre = (a) => `${a.punta}-${a.cuerpo}-${a.cabeza}`;

// La cabeza rueda en el piso con una esfera de esta parte de su radio.
const CANTO = 0.6;

/** Arma tres piezas: masa, centro e inercias por ejes paralelos.
 * @type {(a: Armado) => Forma} */
export function armar(a) {
  const p = PUNTAS[a.punta] ?? UNICAS.punta[a.punta];
  const c = CUERPOS[a.cuerpo] ?? UNICAS.cuerpo[a.cuerpo];
  const k = CABEZAS[a.cabeza] ?? UNICAS.cabeza[a.cabeza];
  if (!p || !c || !k) throw new Error(`Armado desconocido: ${nombre(a)}`);
  const centro = p.largo + c.centro;
  const cara = centro + Math.sqrt(c.radio ** 2 - k.radio ** 2) + k.alto;
  const partes = [
    { m: p.masa, z: p.largo / 2 },
    { m: c.masa, z: p.largo + c.cm },
    { m: k.masa, z: cara - k.alto / 2 },
  ];
  const masa = partes.reduce((s, q) => s + q.m, 0);
  const cm = partes.reduce((s, q) => s + q.m * q.z, 0) / masa;
  const bulto = c.masa * c.radio ** 2;
  return {
    masa,
    cm,
    giro: c.giro * bulto + (k.masa * k.radio ** 2) / 2,
    vuelco:
      c.vuelco * bulto + partes.reduce((s, q) => s + q.m * (q.z - cm) ** 2, 0),
    radio: c.radio,
    alto: cara,
    esferas: [
      { z: p.radio, r: p.radio, lugar: "punta" },
      { z: centro, r: c.radio, lugar: "cuerpo" },
      { z: cara - CANTO * k.radio, r: CANTO * k.radio, lugar: "cabeza" },
    ],
    cara: { z: cara, r: k.radio, curva: k.curva },
    pisa: { huella: p.huella, roce: p.roce },
  };
}
