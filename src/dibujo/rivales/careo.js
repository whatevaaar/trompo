// El careo: el rival se presenta en grande, se va a su lugar en el marcador y
// desde ahí le hace gestos a la pelea. Solo mira: a qué juega lo dicen sus
// mañas, en `src/partida/` (ADR 0029).
import { retrato } from "./retrato.js";
import { alPasar, mueca } from "./reacciones.js";
import { conocido, reparto } from "./vecinos.js";
/** @import { WebGLRenderer } from "three" */
/** @import { Suceso } from "../../partida/ronda.js" */
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @import { Cual } from "./muecas.js" */

// Los dibujos por segundo: a doces, como el barrido de los nombres.
const CUADROS = 12;
const TIEMPO = {
  // Lo que se queda en grande y lo que tarda en irse a su lugar (s).
  llega: 1.7,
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
/** Un brinquito cuando le pasa algo. */
const BRINCA = {
  cuadros: [{ scale: 1 }, { scale: 1.13 }, { scale: 1 }],
  como: { duration: 260, easing: "ease-out" },
};

/** @param {WebGLRenderer} render @param {boolean} calma */
export function careo(render, calma) {
  const estampa = /** @type {HTMLCanvasElement} */ (
    document.getElementById("retrato")
  );
  const g = /** @type {CanvasRenderingContext2D} */ (estampa.getContext("2d"));
  const vecino = reparto();
  const dibujo = retrato(render);
  /** @type {"nadie" | "llega" | "va" | "puesto"} */
  let paso = "nadie";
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
  // El toque o la tecla que lo adelanta también cuenta para lo que haya debajo.
  for (const cual of ["pointerdown", "keydown"])
    addEventListener(cual, () => paso === "llega" && vete(), true);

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
    /** El que sigue en este lugar o, si ya se sabe quién, él. → cómo se llama y su
     * maña
     * @type {(lugar: Escenario, quien?: string) => { nombre: string, mana: string }} */
    llega(lugar, quien) {
      const ficha = conocido(quien) ?? vecino(lugar);
      dibujo.elige(ficha);
      paso = "llega";
      t = desde = falta = apuro = 0;
      pasa = puesta = null;
      estampa.classList.add("grande");
      estampa.hidden = false;
      if (!calma) estampa.animate(ENTRA.cuadros, ENTRA.como);
      return ficha;
    },
    quita() {
      paso = "nadie";
      estampa.hidden = true;
      dibujo.elige(null);
    },
    /** Algo pasó en la mesa. @type {(s: Suceso) => void} */
    siente(s) {
      const nueva = alPasar(s);
      if (nueva) pasa = { cual: nueva.cual, hasta: t + nueva.dura };
    },
    /** Un cuadro, antes que el de la mesa. `apurado`: si ya casi se cae.
     * → si todavía se está presentando, y la partida espera.
     * @type {(dt: number, gana: number | null, apurado: boolean) => boolean} */
    avanza(dt, gana, apurado) {
      if (paso === "nadie") return false;
      t += dt;
      if (paso === "llega" && t > TIEMPO.llega) vete();
      if (paso === "va" && t - desde > TIEMPO.va) [paso, falta] = ["puesto", 0];
      if (pasa && t > pasa.hasta) pasa = null;
      if (apurado) apuro = t + TIEMPO.apuro;
      const cual = mueca(calma ? 0 : t, gana, pasa?.cual, t < apuro);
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
        t: calma ? 0 : t,
        dt: calma ? undefined : TIEMPO.cuadro,
        cual,
        k:
          paso === "llega"
            ? 0
            : paso === "puesto"
              ? 1
              : Math.min(1, (t - desde) / TIEMPO.va),
        nitidez: estampa.width / (estampa.clientWidth || 1),
      });
      return paso === "llega";
    },
    /** Para los recorridos: en qué va y qué cara trae. */
    como: () => ({ paso, cara: puesta }),
  };
}
