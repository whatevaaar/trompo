// La puerta del sonido (ADR 0023): cuándo hay contexto de audio y cuándo se
// calla. El navegador solo deja sonar después de un toque, y el teléfono lo
// quita cuando quiere (una llamada, otra app): cada toque lo vuelve a pedir.
import { consola } from "./mezcla.js";
import { vozDe } from "./tonos.js";
/** @import { Consola } from "./mezcla.js" */
/** @import { Paso } from "./tonos.js" */

// Lo que tarda en dormirse después de callarse (ms).
const DUERME = 120;
// Lo que se hornea en cada cuadro (ms).
const HORNEA = 2;
// El navegador no deja abrir el audio hasta que se levanta el primer dedo. Si lo
// último que pidió sonar fue hace menos de esto (ms), suena en cuanto se puede.
const TARDE = 700;
// Hacer el contexto traba la página un rato: se hace dormido, ya con el menú
// quieto (ms), para que el primer toque nada más lo despierte.
const LUEGO = 1200;
// Al soltar y no al apretar: abrir el audio puede tardar, y a medio gesto un
// toque se volvería «mantener».
const GESTOS = ["pointerup", "keydown", "click"];

/**
 * @typedef {object} Oido
 * @property {(s: Paso, pan?: number) => void} suena
 * @property {Consola["golpea"]} golpea
 * @property {Consola["zumba"]} zumba
 * @property {Consola["raspa"]} raspa
 * @property {(si: boolean) => void} espera  la partida está en pausa
 * @property {(si: boolean) => void} calla   lo silenciaron
 * @property {() => void} cuadro
 * @property {() => string} estado  para los recorridos, como los que siguen
 * @property {() => number} volumen
 * @property {() => void} interrumpe  lo que hace una llamada
 */
/** @type {(mudo: boolean) => Oido} */
export function sonido(mudo) {
  /** @type {AudioContext | null} */
  let ctx = null;
  /** @type {Consola | null} */
  let mesa = null;
  let espera = false;
  let falta = true;
  let tocado = false;
  let desde = 0;
  /** @type {{ v: ReturnType<typeof vozDe>, t: number }} */
  const pendiente = { v: null, t: 0 };
  const puede = () => !mudo && !document.hidden;
  const oye = () => (ctx?.state === "running" ? mesa : null);
  const ajusta = () => mesa?.volumen(puede() && !espera ? 1 : 0);

  function abre() {
    ctx = new AudioContext({ latencyHint: "interactive" });
    mesa = consola(ctx, Math.random);
    // Al regresar de una llamada entra sin tronar.
    ctx.addEventListener("statechange", ajusta);
  }
  /** Cada gesto pasa por aquí: si ya suena, no hace nada. */
  async function despierta() {
    tocado = true;
    if (!puede() || ctx?.state === "running") return;
    // Sin Web Audio, o si todavía no deja, se juega en silencio.
    try {
      if (!ctx) abre();
      await ctx?.resume();
      ajusta();
      const { v, t } = pendiente;
      if (v && performance.now() - t < TARDE) oye()?.toca(v);
      pendiente.v = null;
    } catch {}
  }
  /** Primero baja, para que no truene, y ya callado se duerme. */
  function duerme() {
    ajusta();
    setTimeout(async () => {
      if (puede()) return;
      try {
        await ctx?.suspend();
      } catch {}
    }, DUERME);
  }
  const cambia = () => (puede() ? despierta() : duerme());
  /** @type {Oido["suena"]} */
  const suena = (s, pan) => {
    const v = vozDe(s);
    if (!v) return;
    const suya = oye();
    if (suya) suya.toca(v, pan);
    else Object.assign(pendiente, { v, t: performance.now() });
  };
  /** Que se oiga que ya volvió. Si no se puede, se juega en silencio y el
   * siguiente toque lo vuelve a pedir. */
  async function vuelve() {
    await despierta();
    try {
      if (!mudo) suena({ que: "prueba" });
    } catch {}
  }
  for (const g of GESTOS) addEventListener(g, despierta, { passive: true });
  document.addEventListener("visibilitychange", () => {
    // Antes de cualquier gesto no hay nada que despertar.
    if (tocado) void cambia();
  });
  addEventListener("pagehide", duerme);

  return {
    suena,
    golpea: (...a) => oye()?.golpea(...a),
    zumba: (...a) => oye()?.zumba(...a),
    raspa: (...a) => oye()?.raspa(...a),
    espera(si) {
      if (si === espera) return;
      espera = si;
      ajusta();
    },
    calla(si) {
      mudo = si;
      if (mudo) duerme();
      else void vuelve();
    },
    // De a poco, para que hornear no trabe el menú.
    cuadro() {
      desde ||= performance.now();
      if (!ctx && !mudo && performance.now() - desde > LUEGO) {
        desde = Infinity;
        try {
          abre();
        } catch {}
      }
      if (falta && mesa) falta = mesa.prepara(HORNEA);
    },
    estado: () => {
      if (mudo) return "mudo";
      return tocado && ctx ? ctx.state : "sin abrir";
    },
    volumen: () => mesa?.cuanto() ?? 0,
    interrumpe: () => void ctx?.suspend(),
  };
}
