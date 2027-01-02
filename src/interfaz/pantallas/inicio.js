// Inicio (ADR 0041): tu trompo y la cajita de cerillos con lo que sigue; a los lados,
// tus trompos y la partida rápida. La primera vez, solo el trompo y la cajita.
import { lista } from "../../base/num.js";
import { $, caras, escribe, lienzos, nodo } from "../pagina.js";
import { quien } from "../dichos.js";
import { seLlaman } from "../armario.js";
/** @import { Armado } from "../../piezas/catalogo.js" */
/** @import { Pinta } from "../../piezas/pinta.js" */
/** @import { Foto } from "../pagina.js" */

/** @typedef {{ pinta: Pinta, armado: Armado }} Visto  un trompo, como se ve
 * @typedef {object} Inicio
 * @property {boolean} estreno    nunca ha ganado nada: todavía no se abre lo demás
 * @property {string[]} contra    con quién sigue; vacío, si ya acabaste
 * @property {number[]} van       cómo va la que quedó a medias; vacío, si no hay
 * @property {("ya" | "va" | "falta")[]} avance
 * @property {boolean} terminada
 * @property {number} faltan      cuántos trompos de la cuadra no has ganado
 * @property {Visto} mio
 * @property {Visto[]} rivales    dos, para la puerta de la rápida
 * @property {string} estampa     la imagen del lugar de la rápida
 */
/** Lo que dice la cajita, y lo que se raspa. @type {(q: Inicio) => { dice: string, raspa: string }} */
export function queSigue({ contra, van, terminada, faltan }) {
  if (van.length)
    return {
      dice: `${quien(contra)} te espera: van ${van.join(" a ")}`,
      raspa: "Seguir",
    };
  const sigue = contra.length > 1 ? "la junta" : quien(contra);
  if (!terminada) return { dice: `Te toca ${sigue}`, raspa: "Jugar" };
  if (faltan)
    return {
      dice: `Falta${faltan > 1 ? "n" : ""} ${faltan} trompo${faltan > 1 ? "s" : ""} por ganar`,
      raspa: "Jugar",
    };
  return { dice: "Ya es toda tuya", raspa: "Jugar" };
}

/** @param {Foto} foto */
export function inicio(foto) {
  const seccion = $("inicio");
  const [mios, rapida] = [$("a-tesoros"), $("a-rapida")];
  const suyas = /** @type {HTMLElement} */ (seccion.querySelector(".caras"));
  const avance = /** @type {HTMLElement} */ (seccion.querySelector(".avance"));
  return {
    /** @type {(q: Inicio) => void} */
    pinta(q) {
      seccion.classList.toggle("estrena", q.estreno);
      const { dice, raspa } = queSigue(q);
      escribe($("inicio-dice"), dice);
      const boton = $("jugar");
      escribe(/** @type {HTMLElement} */ (boton.firstElementChild), raspa);
      boton.ariaLabel = q.contra.length
        ? `${raspa}: ${seLlaman(q.contra)}. ${dice}`
        : `${raspa}. ${dice}`;
      avance.replaceChildren(
        ...lista(q.avance.length, (i) => nodo("i", q.avance[i])),
      );
      suyas.hidden = !q.contra.length;
      caras(lienzos(suyas), q.contra, foto);
      if (q.estreno) return;
      const [mio] = lienzos(mios);
      foto(mio, { trompo: q.mio });
      lienzos(rapida).forEach((l, i) => foto(l, { trompo: q.rivales[i] }));
      const im = rapida.querySelector("img");
      if (im && im.src !== q.estampa) im.src = q.estampa;
    },
  };
}
