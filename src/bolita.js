// «La bolita»: tú contra dos vecinos (ADR 0036). Aquí se sabe quiénes se paran
// enfrente y con qué trompo. Siempre es de a mentís: nada de esto toca la
// colección.
import { MANAS } from "./partida/manas.js";
import { PAREJAS } from "./partida/parejas.js";
import { contrarias } from "./piezas/pinta.js";
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Tablero } from "./interfaz/tablero.js" */
/** @import { Reto } from "./pelea.js" */
/** @import { Armado } from "./piezas/catalogo.js" */
/** @import { Escenario } from "./piezas/escenarios.js" */
/** @import { Trompos } from "./trompos.js" */

const SANO = "De a mentís: todo entra sano";

/** Se turnan: cada partida en un lugar, la pareja que sigue.
 * @type {() => (lugar: Escenario) => [string, string]} */
export function seTurnan() {
  /** @type {Partial<Record<Escenario, number>>} */
  const van = {};
  return (lugar) => {
    const turno = van[lugar] ?? 0;
    van[lugar] = turno + 1;
    return PAREJAS[lugar][turno % PAREJAS[lugar].length];
  };
}

/**
 * @param {object} on
 * @param {Escena} on.vista
 * @param {Trompos} on.mesa
 * @param {Armado[]} on.equipo
 * @param {Tablero} on.tablero
 * @param {() => number} on.semilla
 * @param {() => Reto} on.reto
 * @param {() => boolean} on.danado  si traes algo dañado
 */
export function bolita({
  vista,
  mesa,
  equipo,
  tablero,
  semilla,
  reto,
  danado,
}) {
  const par = seTurnan();
  /** Los dos de enfrente; vacío, si no se está jugando.
   * @type {{ nombre: string, mana: string }[]} */
  let ellos = [];

  /** Cada quien con su trompo y un color que no se confunda. */
  function pinta() {
    contrarias(mesa.pintas[0].pinta, semilla).forEach((p, i) => {
      equipo[i + 1] = MANAS[ellos[i].mana].armado;
      mesa.repinta(i + 1, { ...p, nombre: ellos[i].nombre });
    });
  }
  function empieza() {
    tablero.viste(mesa.pintas.map((p) => p.pinta));
    reto().otraVez(undefined, danado() ? SANO : "");
  }
  return {
    va: () => ellos.length > 0,
    nombre: (/** @type {number} */ i) => ellos[i - 1].nombre,
    mana: (/** @type {number} */ i) => ellos[i - 1].mana,
    /** Del menú a la mesa. */
    juega() {
      ellos = vista.careo.llegan(par(vista.lugar.cual()));
      pinta();
      mesa.viste();
      empieza();
    },
    /** Los mismos tres. `cambio`: si tu trompo ya es otro.
     * @type {(cambio: boolean) => void} */
    otraVez(cambio) {
      const bases = mesa.pintas.map((p) => p.pinta.colores.base);
      const choca = new Set(bases).size < bases.length;
      if (choca) pinta();
      if (choca || cambio) mesa.viste();
      empieza();
    },
    /** Se acabó: la mesa vuelve a ser de dos. */
    quita() {
      if (!ellos.length) return;
      ellos = [];
      mesa.deja();
      tablero.viste([]);
      reto().prueba();
    },
  };
}
/** @typedef {ReturnType<typeof bolita>} Bolita */
