// El careo: el rival se presenta en grande, se va a su lugar en el marcador y
// desde ahí le hace gestos a la pelea. En la bolita son dos, juntos (ADR 0036).
// Solo mira: a qué juega lo dicen sus mañas, en `src/partida/` (ADR 0029).
import { retrato } from "./retrato.js";
import { TIEMPO, timbre } from "./timbre.js";
import { conocido, reparto } from "./vecinos.js";
/** @import { WebGLRenderer } from "three" */
/** @import { Suceso } from "../../partida/ronda.js" */
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @import { Ficha } from "./busto.js" */
/** @import { Timbre, Va } from "./timbre.js" */

/** @param {WebGLRenderer} render @param {boolean} calma */
export function careo(render, calma) {
  const vecino = reparto();
  const dibujo = retrato(render);
  const solo = timbre("retrato", dibujo, calma);
  /** Los dos de la bolita: se arman la primera vez que se juega.
   * @type {Timbre[] | null} */
  let dos = null;
  const juntos = () =>
    (dos ??= [dibujo, retrato(render)].map((d, i) =>
      timbre(`estampa-${i + 1}`, d, calma, i + 1),
    ));
  /** Los que están en la mesa. @type {Timbre[]} */
  let van = [];

  function quita() {
    for (const t of van) t.quita();
    van = [];
  }
  // El toque o la tecla que lo adelanta también cuenta para lo que haya debajo.
  for (const cual of ["pointerdown", "keydown"])
    addEventListener(cual, () => van.forEach((t) => t.adelanta()), true);

  return {
    /** El que sigue en este lugar o, si ya se sabe quién, él. → cómo se llama y su
     * maña
     * @type {(lugar: Escenario, quien?: string) => { nombre: string, mana: string }} */
    llega(lugar, quien) {
      const ficha = conocido(quien) ?? vecino(lugar);
      if (van[0] !== solo) quita();
      van = [solo];
      solo.llega(ficha, TIEMPO.llega);
      return ficha;
    },
    /** Dos a la vez, por su maña. @type {(quienes: string[]) => Ficha[]} */
    llegan(quienes) {
      quita();
      van = juntos();
      const fichas = quienes.flatMap((q) => conocido(q) ?? []);
      fichas.forEach((f, i) => van[i].llega(f, TIEMPO.llegan, i > 0));
      return fichas;
    },
    quita,
    /** Algo pasó en la mesa. @type {(s: Suceso) => void} */
    siente(s) {
      for (const t of van) t.siente(s);
    },
    /** Un cuadro, antes que el de la mesa. `lados`: cómo va cada quien, desde ti.
     * → si todavía se están presentando, y la partida espera.
     * @type {(dt: number, gana: number | null, lados: Va[]) => boolean} */
    avanza(dt, gana, lados) {
      const llegan = van.map((t, i) => t.avanza(dt, gana, lados[i + 1]));
      return llegan.includes(true);
    },
    /** Para los recorridos: en qué va y qué cara trae; `dos`, cada uno. */
    como: () => ({
      ...(van[0] ?? solo).como(),
      dos: van.map((t) => t.como()),
    }),
  };
}
