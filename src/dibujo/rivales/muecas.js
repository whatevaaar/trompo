// El carácter de cada vecino, en la cara: cómo se le ve en reposo y qué cara pone
// con lo que pasa. Las bocas y la tinta son de `cara.js`; aquí solo se escoge.
/** @import { PIEL } from "../../piezas/tintas.js" */

/** Lo que le puede pasar, en el orden de la hoja. `reojo` y `parpadea` van solas
 * mientras no pasa nada. */
export const MUECAS = /** @type {const} */ ([
  "reposo",
  "reojo",
  "parpadea",
  "trama",
  "golpe",
  "apuro",
  "gana",
  "pierde",
]);
/** @typedef {(typeof MUECAS)[number]} Cual */
/**
 * @typedef {"serena" | "terca" | "apretada" | "ladina" | "nervios" | "asoma" | "chifla" | "trabada" | "risa" | "chimuela" | "grito" | "puchero" | "ni_modo"} Boca
 *
 * @typedef {object} Ceja
 * @property {number} sube
 * @property {number} enojo  cuánto baja hacia la nariz (rad); negativo, preocupa
 * @property {number} [arco]
 *
 * @typedef {object} Ojo
 * @property {number} abre     0, cerrado
 * @property {number} [curva]  cerrado: 1, de risa; -1, dormido
 * @property {number} pupila
 * @property {number[]} mira   de -1 a 1
 * @property {number} [tapa]   qué parte cubre el párpado
 * @property {number} [cae]    qué tan de lado baja
 * @property {number} [sube]   qué parte cubre el de abajo
 * @property {Ceja} ceja
 *
 * @typedef {object} Mueca
 * @property {Ojo} izq  a la izquierda de quien lo ve
 * @property {Ojo} der
 * @property {Boca} boca
 * @property {number} [corre]   la boca, a un lado
 * @property {number} [ancha]
 * @property {boolean} [volteada]
 * @property {boolean} [suda]
 *
 * @typedef {object} Rasgos
 * @property {keyof typeof PIEL} piel
 * @property {number} ceja  su grueso
 * @property {string} [canas]
 * @property {string} [bigote]
 * @property {string} [arrugas]
 * @property {boolean} [cachetes]
 * @property {Record<Cual, Mueca>} muecas
 */
export const FRENTE = [0, 0];

/** Los dos ojos iguales, o con lo que cambie el derecho.
 * @type {(o: Ojo, boca: Omit<Mueca, "izq" | "der">, der?: Partial<Ojo>) => Mueca} */
export const cara = (o, boca, der = {}) => ({
  izq: o,
  der: { ...o, ...der },
  ...boca,
});
/** La misma con los ojos cerrados. @type {(m: Mueca, curva?: number) => Mueca} */
const cierra = (m, curva = -1 / 2) => ({
  ...m,
  izq: { ...m.izq, abre: 0, curva },
  der: { ...m.der, abre: 0, curva },
});
/** La misma mirando a otro lado. @type {(m: Mueca, mira: number[]) => Mueca} */
const voltea = (m, mira) => ({
  ...m,
  izq: { ...m.izq, mira },
  der: { ...m.der, mira },
});
/** El reposo da el parpadeo y, viendo hacia `reojo`, la otra.
 * @type {(reposo: Mueca, o: { reojo: number[] }, resto: Omit<Record<Cual, Mueca>, "reposo" | "reojo" | "parpadea">) => Record<Cual, Mueca>} */
export const juego = (reposo, { reojo }, resto) => ({
  reposo,
  reojo: voltea(reposo, reojo),
  parpadea: cierra(reposo),
  ...resto,
});
