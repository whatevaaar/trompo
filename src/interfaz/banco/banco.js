// El banco (ADR 0042): el taller, la mesa de pintura y lo que comparten: tu trompo en
// medio, que se voltea con el dedo y gira si lo tocas, y su nombre. Baja aparte.
import { gesto } from "../arrastre.js";
import { bautizo } from "../bautizo.js";
import { $, escribe } from "../pagina.js";
import { pintura } from "./pintura.js";
import { piezas } from "./piezas.js";
/** @import { Armado } from "../../piezas/catalogo.js" */
/** @import { Estados } from "../../piezas/coleccion.js" */
/** @import { Juego } from "../../piezas/juego.js" */
/** @import { Pinta } from "../../piezas/pinta.js" */
/** @import { Cambios, Campo } from "../../piezas/pintado.js" */
/** @import { Sellos } from "../../piezas/sello.js" */
/** @import { Armario } from "../armario.js" */
/** @import { Foto } from "../pagina.js" */
/** @import { Pantalla } from "../camino.js" */

/** A dónde se voltea para enseñar algo.
 * @typedef {"frente" | "cabeza" | "cuerpo" | "punta" | "adorno"} Parte */
/**
 * @typedef {object} Pedidos
 * @property {() => Juego} juego
 * @property {Armario} armario
 * @property {(como?: string) => void} cambia  algo de tu trompo; `como` suena
 * @property {(como: string) => void} suena
 * @property {() => void} otraMano
 * @property {(nombre: string) => void} nombra
 * @property {() => { nombre: string, puso: string, deSuyo: string, mano: string, pinta: Pinta }} mio
 * @property {(q: { armado: Armado, dano: Estados, sellos: Sellos } | null) => void} prueba
 *   enseña tu trompo con esas piezas, sin ponérselas; nada, el de verdad
 * @property {(p: Pinta) => void} pinta  lo enseña pintado así, sin guardarlo
 * @property {(cambios: Cambios) => boolean} repinta  así se queda. → si se pudo
 * @property {() => void} echa  a girar
 * @property {() => void} echalo  a girar con su física
 * @property {(cual: Parte) => void} ensena
 * @property {(dx: number, dy: number) => void} voltea  en partes de la pantalla
 * @property {Foto} foto
 * @property {(lienzo: HTMLCanvasElement, campo: Campo, id: string, p: Pinta) => void} muestra
 *   cómo se ve esa opción, con sus colores
 * @property {(p: Pantalla) => void} abre
 * @property {() => void} cierra
 * @property {() => void} mide  lo de abajo cambió de tamaño
 * @property {() => void} otroTrompo  a uno que sí se pinte
 */

/** @param {Pedidos} on */
export function banco(on) {
  const rotula = bautizo((n) => on.nombra(n));
  const suyas = { taller: piezas(on), pintura: pintura(on, () => nombra()) };
  /** @type {keyof typeof suyas | null} */
  let abierta = null;
  const nombra = () => rotula.abre(on.mio().puso);

  function dice() {
    const { nombre, deSuyo, pinta } = on.mio();
    escribe($("taller-titulo"), nombre);
    $("a-pintura").className = `icono de-${pinta.colores.base}`;
    rotula.sugiere(deSuyo);
    if (abierta) suyas[abierta].pinta();
  }
  $("nombrar").addEventListener("click", nombra);
  $("a-pintura").addEventListener("click", () => on.abre("pintura"));
  for (const e of document.querySelectorAll(".estrado"))
    gesto(/** @type {HTMLElement} */ (e), {
      empieza() {},
      arranca() {},
      mueve(_x, _y, dx, dy) {
        on.voltea(dx / innerWidth, dy / innerHeight);
      },
      suelta() {},
      toca: on.echa,
      corta() {},
    });
  return {
    /** Cambió la pantalla. `nuevo`: lo que hay que enseñar.
     * @type {(p: Pantalla, nuevo: string) => void} */
    pon(p, nuevo) {
      const otra = p === "taller" || p === "pintura" ? p : null;
      if (otra === abierta) return;
      if (abierta) {
        rotula.cierra();
        suyas[abierta].cierra();
      }
      abierta = otra;
      if (!otra) return;
      suyas[otra].abre(nuevo);
      dice();
      on.mide();
    },
    dice,
  };
}
/** @typedef {ReturnType<typeof banco>} Banco */
