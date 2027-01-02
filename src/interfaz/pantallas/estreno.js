// El trompo que llega (ADR 0041 y 0048): el de un vecino o, al acabar la cuadra, el de
// La Seño. Lo ves girar en grande. Si llegan dos, cada uno tiene su pantalla.
import { $, escribe, lienzos, nodo } from "../pagina.js";
import { VOCES } from "../voces.js";
/** @import { Foto } from "../pagina.js" */

/**
 * @typedef {object} Estreno
 * @property {string} nombre    el de fábrica: «La Báscula»
 * @property {boolean} final    es el premio de toda la cuadra
 * @property {string[]} estampas  los vecinos vencidos, para pegarlas al final
 * @property {string} ultimo     a quién le ganaste
 */
/** @param {Foto} foto */
export function estreno(foto) {
  const seccion = $("estreno");
  const siete = $("las-siete");
  return {
    /** @type {(q: Estreno) => void} */
    pinta({ nombre, final, estampas, ultimo }) {
      escribe($("estreno-titulo"), final ? "¡La cuadra es tuya!" : nombre);
      escribe($("estreno-dice"), `«${VOCES[ultimo].entrega}»`);
      escribe($("estreno-nombre"), final ? `Ya tienes ${nombre}` : "¡Es tuyo!");
      const [cara] = lienzos(
        /** @type {HTMLElement} */ (seccion.querySelector(".dicho")),
      );
      foto(cara, { vecino: ultimo });
      const van = final ? estampas : [];
      siete.hidden = !final;
      siete.replaceChildren(...van.map(() => nodo("canvas", "")));
      lienzos(siete).forEach((l, i) => foto(l, { vecino: van[i] }));
    },
  };
}
