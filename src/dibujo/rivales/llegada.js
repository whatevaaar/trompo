// Los vecinos bajan aparte (ADR 0041): son muchos dibujos y el menú se ve sin ellos.
// Quien los pida mientras llegan, los tiene en cuanto estén; si no llegan, se juega
// igual, sin su estampa.
/** @import { WebGLRenderer } from "three" */
/** @import { Suceso } from "../../partida/ronda.js" */
/** @import { Va } from "./timbre.js" */

/** @typedef {typeof import("./careo.js")} Vecinos */
/** @type {Promise<Vecinos> | null} */
let bajan = null;
/** @type {() => Promise<Vecinos>} */
export function vecinos() {
  bajan ??= import("./careo.js").catch((e) => {
    // Para que la próxima vez se vuelva a pedir.
    bajan = null;
    throw e;
  });
  return bajan;
}

/** El careo (`careo.js`), aunque todavía no haya llegado.
 * @param {WebGLRenderer} render @param {boolean} calma */
export function careo(render, calma) {
  /** @type {ReturnType<Vecinos["careo"]> | null} */
  let suyo = null;
  /** Lo último que se pidió mientras bajaban. @type {(() => void) | null} */
  let falta = null;
  async function trae() {
    const m = await vecinos();
    suyo ??= m.careo(render, calma);
    falta?.();
    falta = null;
  }
  return {
    /** @type {(quienes: string[], espera?: boolean) => void} */
    llega(quienes, espera) {
      if (suyo) return suyo.llega(quienes, espera);
      falta = () => suyo?.llega(quienes, espera);
      trae().catch(() => {});
    },
    pasa() {
      falta = null;
      suyo?.pasa();
    },
    quita() {
      falta = null;
      suyo?.quita();
    },
    /** @type {(s: Suceso) => void} */
    siente: (s) => suyo?.siente(s),
    /** @type {(dt: number, gana: number | null, lados: Va[]) => boolean} */
    avanza: (dt, gana, lados) => !!suyo?.avanza(dt, gana, lados),
    como: () => suyo?.como() ?? { paso: "nadie", cara: null, dos: [] },
  };
}
