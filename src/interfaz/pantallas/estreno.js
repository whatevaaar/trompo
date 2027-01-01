// El trompo que llega al acabar la cuadra, o con puras doradas (ADR 0041): tú lo ves
// girar en grande. Si llegan dos, cada uno tiene su pantalla.
import { $, escribe, lienzos, nodo } from "../pagina.js";
/** @import { Foto } from "../pagina.js" */

/**
 * @typedef {object} Estreno
 * @property {string} nombre     el de fábrica: «La Báscula»
 * @property {boolean} deDoradas
 * @property {{ vecino: string, es: "normal" | "dorada" }[]} estampas
 * @property {string} ultimo     a quién le ganaste
 */
/** @param {Foto} foto */
export function estreno(foto) {
  const seccion = $("estreno");
  const siete = $("las-siete");
  return {
    /** @type {(q: Estreno) => void} */
    pinta({ nombre, deDoradas, estampas, ultimo }) {
      escribe(
        $("estreno-titulo"),
        deDoradas ? "¡Puras doradas!" : "¡La cuadra es tuya!",
      );
      escribe(
        $("estreno-dice"),
        deDoradas
          ? "«Arriesgaste con todos y a todos les ganaste. Ten.»"
          : "«Nadie me había ganado. Llévatelo.»",
      );
      escribe($("estreno-nombre"), `Ya tienes ${nombre}`);
      const [cara] = lienzos(
        /** @type {HTMLElement} */ (seccion.querySelector(".dicho")),
      );
      const es = deDoradas ? "dorada" : "normal";
      foto(cara, { vecino: ultimo, es });
      siete.replaceChildren(...estampas.map(() => nodo("canvas", "")));
      lienzos(siete).forEach((l, i) => foto(l, estampas[i]));
    },
  };
}
