// Lo que cambia de manos (ADR 0041): cae en la hoja, bota y, si es para ti, tres
// teclas que suben. La que se llevan solo bota, y una tecla se cae. Y el punto de la
// bolita (ADR 0036): el cerillo que prende y dos teclas.
/** @import { Receta } from "./recetas.js" */

// Lo que tarda en pegar la primera estampa de la hoja, y la segunda (`estampa`, en
// src/interfaz/fin.css).
const BOTES = [0.25, 0.53];
/** Notas (Hz). */
const N = {
  mib4: 311.1,
  sol4: 392,
  do5: 523.3,
  mi5: 659.3,
  sol5: 784,
  do6: 1046.5,
};

export const PREMIO = /** @satisfies {Record<string, Receta>} */ ({
  premio: {
    dura: 1.35,
    capas: [
      { madera: [290, 0.06, 1], veces: [BOTES[0]] },
      { madera: [372, 0.04, 0.5], veces: [BOTES[1]] },
      {
        teclas: [
          [N.sol4, 0.38, 0.8],
          [N.do5, 0.47, 0.9],
          [N.mi5, 0.56],
          [N.do6, 0.68, 1, 0.3],
          [N.do5, 0.68, 0.7, 0.3],
        ],
      },
    ],
  },
  punto: {
    dura: 0.75,
    capas: [
      { hz: 2400, a: 5200, en: 0.1, q: 0.7, decae: 0.05, nivel: 0.7 },
      { tac: [4600, 0.6], veces: [0, 0.02, 0.05] },
      {
        teclas: [
          [N.mi5, 0.1, 0.8, 0.14],
          [N.sol5, 0.19, 1, 0.2],
        ],
      },
    ],
  },
  seLleva: {
    dura: 1.1,
    capas: [
      { madera: [262, 0.06, 1], veces: [BOTES[0]] },
      { madera: [300, 0.04, 0.5], veces: [BOTES[1]] },
      { hz: N.sol4, a: N.mib4, en: 0.3, decae: 0.16, nivel: 0.6, veces: [0.6] },
    ],
  },
});
