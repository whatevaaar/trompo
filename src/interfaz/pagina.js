// Lo que comparten las pantallas: hallar y poner cosas en la página.
/** @import { Armado } from "../piezas/catalogo.js" */
/** @import { Ejemplar, Estados } from "../piezas/coleccion.js" */
/** @import { Pinta } from "../piezas/pinta.js" */
/** @import { Sellos } from "../piezas/sello.js" */

/** Una foto recortada de una cosa del juego, en ese lienzo.
 * @typedef {{ pieza: Ejemplar, tuya?: Pinta }
 *   | { trompo: { pinta: Pinta, armado: Armado, dano?: Estados, sellos?: Sellos } }
 *   | { vecino: string, es?: "dorada" | "normal" | "falta" }} Que
 * @typedef {(lienzo: HTMLCanvasElement, que: Que) => void} Foto */

/** @type {(id: string) => HTMLElement} */
export const $ = (id) =>
  /** @type {HTMLElement} */ (document.getElementById(id));
/** @type {(de: HTMLElement) => HTMLCanvasElement[]} */
export const lienzos = (de) => [...de.querySelectorAll("canvas")];
/** Un elemento con su clase y lo que lleva adentro.
 * @type {<K extends keyof HTMLElementTagNameMap>(cual: K, clase: string, ...lleva: (Node | string)[]) => HTMLElementTagNameMap[K]} */
export function nodo(cual, clase, ...lleva) {
  const e = document.createElement(cual);
  if (clase) e.className = clase;
  e.append(...lleva);
  return e;
}
/** Solo para quien lo oye. @type {(texto: string) => HTMLElement} */
export const oculto = (texto) => nodo("span", "oculto", texto);
/** Escribe sin volver a anunciar lo que ya decía.
 * @type {(e: HTMLElement, texto: string) => void} */
export function escribe(e, texto) {
  if (e.textContent !== texto) e.textContent = texto;
}
/** Las caras de uno o de dos, en esos lienzos.
 * @type {(en: HTMLCanvasElement[], quienes: string[], foto: Foto, es?: "dorada" | "normal" | "falta") => void} */
export function caras(en, quienes, foto, es = "normal") {
  en.forEach((lienzo, i) => {
    lienzo.hidden = !quienes[i];
    if (quienes[i]) foto(lienzo, { vecino: quienes[i], es });
  });
}
/** Un estilo que baja aparte. @type {(cual: "banco" | "apertura") => Promise<void>} */
export function estilo(cual) {
  const id = `estilo-${cual}`;
  if (document.getElementById(id)) return Promise.resolve();
  const link = document.createElement("link");
  Object.assign(link, {
    id,
    rel: "stylesheet",
    href: document.querySelector("main")?.dataset[cual],
  });
  return new Promise((ok, mal) => {
    link.onload = () => ok();
    link.onerror = () => {
      // Para que la próxima vez se vuelva a pedir.
      link.remove();
      mal(new Error("No llegó el estilo"));
    };
    document.head.append(link);
  });
}
