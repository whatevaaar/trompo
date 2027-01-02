// Cómo quedó una de la campaña (ADR 0041): una hoja abajo del ruedo con lo que llegó,
// o lo que se fue, una cosa tras otra. Ya está guardado.
import { comoQuedo, loQueDa, pieza } from "../dichos.js";
import { $, escribe } from "../pagina.js";
import { pon } from "./cosas.js";
/** @import { Lugar } from "../../piezas/catalogo.js" */
/** @import { Da } from "../dichos.js" */
/** @import { Foto } from "../pagina.js" */

/**
 * @typedef {object} Quedo
 * @property {boolean} gano
 * @property {string} pierde  cómo se llama el trompo que se quedó; vacío, ninguno
 * @property {Lugar[]} rotas
 * @property {string[]} contra
 * @property {{ da: Da, como: "gana" | "pierde" }[]} cosas
 * @property {boolean} guardado
 */
/** @type {(da: Da) => string} */
const rotulo = (da) =>
  da.que === "pieza"
    ? `Su ${pieza(da.pieza)}`
    : loQueDa(da).replace(/^./, (l) => l.toUpperCase());
/** @param {Foto} foto */
export function resultado(foto) {
  const hoja = $("resultado");
  return {
    /** Sin nada, se quita. @type {(q: Quedo | null) => void} */
    pinta(q) {
      hoja.hidden = !q;
      document.body.toggleAttribute("data-resultado", !!q);
      const cosas = $("cosas");
      if (!q) {
        cosas.replaceChildren();
        delete cosas.dataset.trae;
        return;
      }
      const { titulo, dice } = comoQuedo(q, q.contra);
      escribe($("fin-titulo"), titulo);
      pon(
        cosas,
        // El que se quedó ya lo dice el título.
        q.cosas.map(({ da, como }) => ({
          da,
          dice: como === "pierde" ? "" : rotulo(da),
          clase: como,
        })),
        foto,
      );
      cosas.hidden = !q.cosas.length;
      const aviso = "No se pudo guardar: esto dura hasta que cierres.";
      escribe($("fin-dice"), q.guardado ? dice : aviso);
      $("fin-dice").hidden = q.guardado && !dice;
    },
  };
}
