// El careo: el rival se presenta en grande, se va a su lugar en el marcador y
// desde ahí le hace gestos a la pelea. En la bolita son dos, juntos (ADR 0036).
// Solo mira: a qué juega lo dicen sus mañas, en `src/partida/` (ADR 0029).
import { retrato } from "./retrato.js";
import { TIEMPO, timbre } from "./timbre.js";
import { conocido } from "./vecinos.js";
/** @import { WebGLRenderer } from "three" */
/** @import { Suceso } from "../../partida/ronda.js" */
/** @import { Timbre, Va } from "./timbre.js" */

/** @type {Timbre[]} */
const NADIE = [];
// Mientras esperan, todavía no hay partida.
const TRANQUILO = { cae: false, fuera: false };

/** @param {WebGLRenderer} render @param {boolean} calma */
export function careo(render, calma) {
  const dibujo = retrato(render);
  const solo = timbre("retrato", dibujo, calma);
  const uno = [solo];
  /** Los dos de la bolita: se arman la primera vez que se juega.
   * @type {Timbre[] | null} */
  let dos = null;
  const juntos = () =>
    (dos ??= [dibujo, retrato(render)].map((d, i) =>
      timbre(`estampa-${i + 1}`, d, calma, i + 1),
    ));
  /** Los que están en la mesa. @type {Timbre[]} */
  let van = NADIE;

  function quita() {
    for (const t of van) t.quita();
    van = NADIE;
  }
  // El toque o la tecla que lo adelanta también cuenta para lo que haya debajo.
  for (const cual of ["pointerdown", "keydown"])
    addEventListener(cual, () => van.forEach((t) => t.adelanta()), true);

  return {
    /** Se paran enfrente, uno o dos, por su maña. `espera`: se quedan en grande hasta
     * que se les diga (`pasa`). Los que ya estaban esperando, ahí siguen.
     * @type {(quienes: string[], espera?: boolean) => void} */
    llega(quienes, espera = false) {
      const fichas = quienes.flatMap((q) => conocido(q) ?? []);
      const suyos = fichas.length > 1 ? juntos() : uno;
      if (van !== suyos) quita();
      van = suyos;
      const dura = fichas.length > 1 ? TIEMPO.llegan : TIEMPO.llega;
      fichas.forEach((f, i) =>
        suyos[i].llega(f, espera ? Infinity : dura, i > 0),
      );
    },
    /** Los que esperaban se van a su lugar del marcador. */
    pasa: () => van.forEach((t) => t.pasa()),
    quita,
    /** Algo pasó en la mesa. @type {(s: Suceso) => void} */
    siente(s) {
      for (const t of van) t.siente(s);
    },
    /** Un cuadro, antes que el de la mesa. `lados`: cómo va cada quien, desde ti.
     * → si todavía se están presentando, y la partida espera.
     * @type {(dt: number, gana: number | null, lados: Va[]) => boolean} */
    avanza(dt, gana, lados) {
      const llegan = van.map((t, i) =>
        t.avanza(dt, gana, lados[i + 1] ?? TRANQUILO),
      );
      return llegan.includes(true);
    },
    /** Para los recorridos: en qué va y qué cara trae; `dos`, cada uno. */
    como: () => ({
      ...(van[0] ?? solo).como(),
      dos: van.map((t) => t.como()),
    }),
  };
}
/** Para las fotos de la página, que los dibujan por su cuenta. */
export { conocido, retrato };
