// La caja que llega por correo (ADR 0044): el timbre de tu casa, el papel, y lo que se
// oye en los golpes de El Renegado y desde el camión.
/** @import { Receta } from "./recetas.js" */

const GOTAS = [0.05, 0.19, 0.27, 0.44, 0.52, 0.71, 0.83, 0.96, 1.14, 1.22];
const TUMBOS = [0, 0.17, 0.33, 0.5, 0.68, 0.84, 1.01, 1.19, 1.36, 1.54];

export const CAJA = /** @satisfies {Record<string, Receta>} */ ({
  timbre: {
    dura: 1.4,
    capas: [
      {
        teclas: [
          [659.3, 0.02, 1, 0.34],
          [523.3, 0.46, 1, 0.4],
        ],
      },
    ],
  },
  papel: {
    dura: 0.6,
    varias: 2,
    capas: [
      { hz: 3800, q: 0.7, decae: 0.06, nivel: 0.8, ataque: 0.03 },
      { tac: [5200, 0.5], veces: [0.03, 0.09, 0.13, 0.22, 0.3] },
      { hz: 2600, q: 0.8, decae: 0.07, nivel: 0.6, ataque: 0.04, veces: [0.2] },
    ],
  },
  lluvia: {
    dura: 2.2,
    capas: [
      { hz: 2900, q: 0.4, decae: 0.8, nivel: 0.7, ataque: 0.35 },
      { tac: [3300, 0.5], veces: GOTAS },
    ],
  },
  viento: {
    dura: 1.9,
    capas: [
      { hz: 420, a: 760, en: 0.8, q: 2.6, decae: 0.6, nivel: 1, ataque: 0.4 },
    ],
  },
  motor: {
    dura: 2.4,
    capas: [
      { hz: 62, a: 84, en: 1.6, decae: 0.9, nivel: 1, ataque: 0.2 },
      { hz: 180, q: 1.1, decae: 0.07, nivel: 0.7, veces: TUMBOS },
    ],
  },
});
