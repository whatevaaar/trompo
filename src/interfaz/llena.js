// La caja llena (ADR 0031 y 0034): se escoge cuál se va, y la nueva también se
// puede ir. Hasta que se escoja, la que no cupo espera guardada.
import { escoge, LIMITE } from "../piezas/coleccion.js";
import { vecinoDe } from "../piezas/trofeos.js";
import { comoEs, ficha } from "./trato.js";
/** @import { Ejemplar } from "../piezas/coleccion.js" */
/** @import { Armario } from "./armario.js" */
/** @import { Estado, Foto } from "./trato.js" */

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** @param {{ armario: Armario, foto: Foto, estado: Estado, listo: () => void }} on
 *   `listo`: ya cupo todo */
export function llena({ armario, foto, estado, listo }) {
  const caja = /** @type {HTMLDialogElement} */ ($("llena"));
  const lista = $("sobran");
  const [dice, seVa] = [$("llena-dice"), $("se-va")];
  let cual = "";
  // Se retratan cuando se van a ver: son muchas.
  /** @type {WeakMap<Element, Ejemplar>} */
  const deQuien = new WeakMap();
  const mira = new IntersectionObserver(
    (vistas) => {
      for (const { isIntersecting, target } of vistas) {
        const e = deQuien.get(target);
        if (!isIntersecting || !e) continue;
        mira.unobserve(target);
        foto(/** @type {HTMLCanvasElement} */ (target), e);
      }
    },
    { root: lista },
  );
  /** @type {(e: Ejemplar, nueva: boolean) => HTMLElement} */
  function pon(e, nueva) {
    const de = vecinoDe(e);
    const partes = [comoEs(e, estado), ...(de ? [`de ${de}`] : [])];
    const f = ficha("sobra", e, partes.join(", "), (lienzo) => {
      deQuien.set(lienzo, e);
      mira.observe(lienzo);
    });
    f.classList.toggle("nueva", nueva);
    return f;
  }
  function acomoda() {
    const c = armario.lee();
    const puestas = Object.values(c.puestas);
    cual = "";
    seVa.ariaDisabled = "true";
    const n = c.espera.length;
    dice.textContent = `Caben ${LIMITE} y ${n > 1 ? `sobran ${n}` : "sobra una"}. Escoge cuál se va para siempre. Las que traes puestas no salen aquí.`;
    lista.replaceChildren(
      $("llena-escoge"),
      ...c.espera.map((e) => pon(e, true)),
      ...c.ganadas
        .filter((e) => !puestas.includes(e.id))
        .map((e) => pon(e, false)),
    );
    lista.scrollTop = 0;
  }
  lista.addEventListener("change", ({ target }) => {
    cual = /** @type {HTMLInputElement} */ (target).value;
    seVa.ariaDisabled = "false";
  });
  seVa.addEventListener("click", () => {
    if (!cual) return void lista.querySelector("input")?.focus();
    if (!armario.fija((c) => escoge(c, cual))) {
      dice.textContent = "No se pudo guardar. Inténtalo otra vez.";
      return;
    }
    if (armario.lee().espera.length) {
      acomoda();
      $("llena-titulo").focus();
    } else caja.close();
  });
  // Escape no escoge por ti. Si el teléfono la cierra de todos modos, sigue
  // pendiente y vuelve a salir en el menú.
  caja.addEventListener("cancel", (e) => e.preventDefault());
  caja.addEventListener("close", listo);
  return {
    abierta: () => caja.open,
    /** Si algo no cupo, pregunta. → si preguntó. */
    revisa() {
      if (caja.open) return true;
      if (!armario.lee().espera.length) return false;
      acomoda();
      caja.showModal();
      $("llena-titulo").focus();
      return true;
    },
  };
}
