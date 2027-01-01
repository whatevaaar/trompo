// El marcador de «La bolita» (ADR 0036): tres cerillos por jugador, y cada punto
// prende uno. Tú a la izquierda; los vecinos, a la derecha con su estampa.
import { lista } from "../base/num.js";
/** @import { Pinta } from "../piezas/pinta.js" */

const SVG = "http://www.w3.org/2000/svg";
/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** @param {number} meta  con cuántos se gana */
export function tablero(meta) {
  const caja = $("tablero");
  const cuentas = [0, 1, 2].map((i) => {
    const suya = $(`cuenta-${i}`);
    const usos = lista(meta, () => {
      const [svg, use] = ["svg", "use"].map((n) =>
        document.createElementNS(SVG, n),
      );
      svg.setAttribute("viewBox", "0 0 16 30");
      svg.setAttribute("aria-hidden", "true");
      use.setAttribute("href", "#cerillo");
      svg.append(use);
      return { svg, use };
    });
    const oye = document.createElement("span");
    oye.className = "oculto";
    suya.querySelector(".cerillos")?.append(...usos.map(({ svg }) => svg), oye);
    return { suya, usos, oye, nombre: suya.querySelector("b") };
  });
  const dano = $("mi-dano");
  return {
    /** Quiénes juegan; sin nadie, se quita. @type {(quienes: Pinta[]) => void} */
    viste(quienes) {
      caja.hidden = !quienes.length;
      document.body.toggleAttribute("data-bolita", !!quienes.length);
      quienes.forEach(({ nombre, colores }, i) => {
        const c = cuentas[i];
        if (c.nombre) c.nombre.textContent = nombre;
        c.suya.dataset.tinta = colores.base;
      });
    },
    /** Cuántos lleva cada quien, y quién ya salió de la ronda.
     * @type {(lleva: number[], fuera: boolean[]) => void} */
    pon(lleva, fuera) {
      cuentas.forEach(({ suya, usos, oye }, i) => {
        usos.forEach(({ svg, use }, k) => {
          const arde = k < lleva[i];
          svg.classList.toggle("arde", arde);
          use.setAttribute("href", arde ? "#cerillo-arde" : "#cerillo");
        });
        suya.classList.toggle("fuera", !!fuera[i]);
        const dice = `${lleva[i]} de ${meta}`;
        if (oye.textContent !== dice) oye.textContent = dice;
      });
    },
    /** El daño tuyo, corto; vacío, si todo está sano.
     * @type {(texto: string) => void} */
    danado(texto) {
      dano.textContent = texto;
    },
  };
}
/** @typedef {ReturnType<typeof tablero>} Tablero */
