// Cómo quedó una de la campaña (ADR 0041): una hoja abajo del ruedo con lo que llegó,
// lo que regresó o lo que se fue, una cosa tras otra. Ya está guardado.
import { comoQuedo, loQueDa, pieza } from "../dichos.js";
import { $, escribe } from "../pagina.js";
import { pon } from "./cosas.js";
/** @import { Lugar } from "../../piezas/catalogo.js" */
/** @import { Ejemplar } from "../../piezas/coleccion.js" */
/** @import { Da } from "../dichos.js" */
/** @import { Foto } from "../pagina.js" */

/**
 * @typedef {object} Quedo
 * @property {boolean} gano
 * @property {Ejemplar | null} pierde
 * @property {Lugar[]} rotas
 * @property {string[]} contra
 * @property {boolean} danado  traías algo golpeado
 * @property {{ da: Da, como: "gana" | "regresa" | "pierde" }[]} cosas
 * @property {boolean} guardado
 */
/** @type {(da: Da, como: string) => string} */
function rotulo(da, como) {
  if (da.que !== "pieza")
    return da.que === "estampa" && da.es === "dorada"
      ? "¡Estampa dorada!"
      : loQueDa(da).replace(/^./, (l) => l.toUpperCase());
  if (como === "regresa") return `Regresa tu ${pieza(da.pieza)}`;
  return como === "pierde" ? "Se la quedó" : `Su ${pieza(da.pieza)}`;
}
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
      const { titulo, dice } = comoQuedo(q, q.contra, q.danado);
      escribe($("fin-titulo"), titulo);
      const pierde = q.cosas.some((c) => c.como === "pierde");
      pon(
        cosas,
        // La que se quedó ya la dice el título.
        q.cosas.map(({ da, como }) => ({
          da,
          dice: pierde ? "" : rotulo(da, como),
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
