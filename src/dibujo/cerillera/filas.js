// Cómo se acomoda una pieza en el cajón de Tu trompo: lo que comparten las
// iniciales y las ganadas.
import { CABEZAS, CUERPOS, PUNTAS } from "../../piezas/catalogo.js";

/** El resto del trompo, cuando solo importa una pieza. */
export const NEUTRO = { punta: "bola", cuerpo: "panzon", cabeza: "plana" };
export const BARNIZ = { roughness: 0.42, metalness: 0, envMapIntensity: 1.4 };
/** Cada renglón: a qué tamaño, qué tan inclinada, qué tan alta y qué tan atrás. */
export const FILAS = {
  cabeza: {
    ids: Object.keys(CABEZAS),
    k: 0.86,
    ladea: -0.35,
    alto: 1.8,
    z: -0.5,
  },
  cuerpo: {
    ids: Object.keys(CUERPOS),
    k: 0.38,
    ladea: -0.62,
    alto: 1.62,
    z: -0.2,
  },
  punta: {
    ids: Object.keys(PUNTAS),
    k: 1.4,
    ladea: -0.62,
    alto: 1.62,
    z: -0.5,
  },
};
/** La chata es ancha: va más chica. */
export const CHATA = 0.62;
/** @type {Record<string, string>} */
export const SE_LEE = { panzon: "panzón" };
export const NOMBRE = {
  mide: [2.95, 0.92],
  // En los renglones de las orillas va más arriba: ahí la pieza es chica.
  orilla: { y: 1.35, z: 0.57 },
  medio: { y: 1.15, z: 0.92 },
};
