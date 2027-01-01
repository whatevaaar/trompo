// La estampa de un vecino en la página: llega en grande, se va a su lugar en el
// marcador y desde ahí le hace gestos a la pelea (ADR 0027).
import { alPasar, mueca } from "./reacciones.js";
/** @import { Suceso } from "../../partida/ronda.js" */
/** @import { Ficha } from "./busto.js" */
/** @import { Cual } from "./muecas.js" */
/** @import { retrato } from "./retrato.js" */

// Los dibujos por segundo: a doces, como el barrido de los nombres.
const CUADROS = 12;
export const TIEMPO = {
  // Lo que se queda en grande y lo que tarda en irse a su lugar (s). Dos juntos
  // piden un poco más, sin pasar de 1.3 veces (ADR 0036).
  llega: 1.7,
  llegan: 2.1,
  va: 0.34,
  // Lo menos que le dura la cara de que se cae: el bamboleo va y viene.
  apuro: 0.5,
  cuadro: 1 / CUADROS,
};
/** Los pixeles que se le dan por cada uno de la página. */
const NITIDEZ = 2;
const MS = 1000;
/** @type {{ cuadros: Keyframe[], como: KeyframeAnimationOptions }} */
const ENTRA = {
  cuadros: [
    { transform: "scale(.5) rotate(-9deg)", opacity: 0 },
    { transform: "scale(1.06) rotate(1deg)", opacity: 1, offset: 0.7 },
    { transform: "none" },
  ],
  como: { duration: 320, delay: 160, easing: "ease-out", fill: "backwards" },
};
// El segundo cae encima del primero, un poco después (ms).
const LUEGO = 130;
/** Un brinquito cuando le pasa algo. */
const BRINCA = {
  cuadros: [{ scale: 1 }, { scale: 1.13 }, { scale: 1 }],
  como: { duration: 260, easing: "ease-out" },
};

/** @typedef {{ cae: boolean, fuera: boolean }} Va  si ya casi se cae, y si ya salió */

/**
 * @param {string} id  su lienzo en la página
 * @param {ReturnType<typeof retrato>} dibujo
 * @param {boolean} calma
 * @param {number} [lado]  de quién es
 */
export function timbre(id, dibujo, calma, lado = 1) {
  const estampa = /** @type {HTMLCanvasElement} */ (
    document.getElementById(id)
  );
  const g = /** @type {CanvasRenderingContext2D} */ (estampa.getContext("2d"));
  /** @type {"nadie" | "llega" | "va" | "puesto"} */
  let paso = "nadie";
  let llega = TIEMPO.llega;
  let [t, desde, falta, apuro] = [0, 0, 0, 0];
  /** Lo que le acaba de pasar, y hasta cuándo se le nota.
   * @type {{ cual: Cual, hasta: number } | null} */
  let pasa = null;
  /** @type {Cual | null} */
  let puesta = null;

  /** A su lugar, desde donde está. */
  function vete() {
    const de = estampa.getBoundingClientRect();
    estampa.classList.remove("grande");
    for (const a of estampa.getAnimations()) a.cancel();
    paso = calma ? "puesto" : "va";
    if (calma) puesta = null;
    desde = t;
    falta = 0;
    if (calma) return;
    const a = estampa.getBoundingClientRect();
    const corre = [de.left - a.left, de.top - a.top].map((v) => `${v}px`);
    const transform = `translate(${corre.join()}) scale(${de.width / a.width})`;
    estampa.animate([{ transform }, { transform: "none" }], {
      duration: TIEMPO.va * MS,
      easing: "ease-in-out",
    });
  }
  /** Qué tanto se le ve de cerca: 0, en grande y de cuerpo entero. */
  function cerca() {
    if (paso === "llega") return 0;
    return paso === "va" ? Math.min(1, (t - desde) / TIEMPO.va) : 1;
  }
  function mide() {
    const nitidez = Math.min(NITIDEZ, devicePixelRatio);
    const w = Math.round(estampa.clientWidth * nitidez);
    const h = Math.round(estampa.clientHeight * nitidez);
    // En el camino se queda del tamaño que traía.
    if (paso === "va" || !w || (estampa.width === w && estampa.height === h))
      return false;
    estampa.width = w;
    estampa.height = h;
    return true;
  }
  return {
    /** Si se está presentando, a su lugar de una vez. */
    adelanta() {
      if (paso === "llega" && llega < Infinity) vete();
    },
    /** Ya estaba en grande, esperando: a su lugar. */
    pasa() {
      if (paso === "llega") vete();
    },
    /** `dura`: cuánto se queda en grande (s); infinito, hasta que pase. `luego`: entra después del otro.
     * @type {(ficha: Ficha, dura: number, luego?: boolean) => void} */
    llega(ficha, dura, luego = false) {
      dibujo.elige(ficha);
      paso = "llega";
      llega = dura;
      t = desde = falta = apuro = 0;
      pasa = puesta = null;
      estampa.classList.add("grande");
      estampa.hidden = false;
      if (calma) return;
      const { cuadros, como } = ENTRA;
      const delay = Number(como.delay) + (luego ? LUEGO : 0);
      estampa.animate(cuadros, { ...como, delay });
    },
    quita() {
      paso = "nadie";
      estampa.hidden = true;
      dibujo.elige(null);
    },
    /** Algo pasó en la mesa. @type {(s: Suceso) => void} */
    siente(s) {
      const nueva = alPasar(s, lado);
      if (nueva) pasa = { cual: nueva.cual, hasta: t + nueva.dura };
    },
    /** Un cuadro, antes que el de la mesa. → si todavía se está presentando, y
     * la partida espera.
     * @type {(dt: number, gana: number | null, va: Va) => boolean} */
    avanza(dt, gana, va) {
      if (paso === "nadie") return false;
      t += dt;
      if (paso === "llega" && t > llega) vete();
      if (paso === "va" && t - desde > TIEMPO.va) [paso, falta] = ["puesto", 0];
      if (pasa && t > pasa.hasta) pasa = null;
      if (va.cae) apuro = t + TIEMPO.apuro;
      const reloj = calma ? 0 : t;
      const cual = mueca(reloj, gana, pasa?.cual, t < apuro, lado, va.fuera);
      falta -= dt;
      const cambia = cual !== puesta;
      // Con menos movimiento solo cambia de cara: lo demás se queda quieto.
      if (falta > 0 && !cambia) return paso === "llega";
      falta = TIEMPO.cuadro;
      const ajusta = mide();
      if (calma && !cambia && !ajusta) return paso === "llega";
      if (cambia && paso === "puesto" && !calma && pasa)
        estampa.animate(BRINCA.cuadros, BRINCA.como);
      puesta = cual;
      dibujo.pinta(g, {
        t: reloj,
        dt: calma ? undefined : TIEMPO.cuadro,
        cual,
        k: cerca(),
        nitidez: estampa.width / (estampa.clientWidth || 1),
      });
      return paso === "llega";
    },
    /** Para los recorridos: en qué va y qué cara trae. */
    como: () => ({ paso, cara: puesta }),
  };
}
/** @typedef {ReturnType<typeof timbre>} Timbre */
