// Lo que se oye y se siente en el menú: escoger, y el cerillo en la lija (ADR
// 0025).
import { rasca, siente } from "./haptica.js";
/** @import { Oido } from "./sonido.js" */

/** @param {Oido} oido */
export function efectosDeMenu(oido) {
  /** @type {(como: string) => void} */
  const suena = (como) => oido.suena({ que: "menu", como });
  return {
    suena,
    /** @type {(que: Parameters<typeof siente>[0] | "corre") => void} */
    avisa(que) {
      suena(que);
      if (que !== "corre") siente(que);
    },
    /** @type {(roce: { rapidez: number, calor: number, corrio: number }) => void} */
    roza({ rapidez, calor, corrio }) {
      oido.raspa(rapidez, calor);
      rasca(rapidez, corrio);
    },
  };
}
