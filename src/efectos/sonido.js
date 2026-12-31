// La puerta del sonido (ADR 0023): cuándo hay contexto de audio y cuándo se
// calla. El navegador solo deja sonar después de un toque, y el teléfono lo
// quita cuando quiere (una llamada, otra app): cada toque lo vuelve a pedir.
import { consola } from "./mezcla.js";
import { nota, vozDe } from "./tonos.js";
/** @import { Consola } from "./mezcla.js" */
/** @import { Gira, Paso } from "./tonos.js" */

// Apagado mientras se escoge otro: el de ahora suena a avión, no a trompo.
const ZUMBA = false;
// Lo que tarda en dormirse después de callarse (ms).
const DUERME = 120;
// Lo que se hornea en cada cuadro (ms).
const HORNEA = 2;
// Al soltar y no al apretar: abrir el audio puede tardar, y a medio gesto un
// toque se volvería «mantener».
const GESTOS = ["pointerup", "keydown", "click"];

/**
 * @typedef {object} Oido
 * @property {(s: Paso, pan?: number) => void} suena
 * @property {Consola["golpea"]} golpea
 * @property {(lado: number, g: Gira | null, pan?: number, k?: number) => void} zumba
 *   `k`: con cuánta fuerza, además de la suya
 * @property {(si: boolean) => void} espera  la partida está en pausa
 * @property {(si: boolean) => Promise<void>} calla   lo silenciaron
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
    if (!puede() || ctx?.state === "running") return;
    // Sin Web Audio, o si todavía no deja, se juega en silencio.
    try {
      if (!ctx) abre();
      await ctx?.resume();
      ajusta();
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
    if (v) oye()?.toca(v, pan);
  };
  for (const g of GESTOS) addEventListener(g, despierta, { passive: true });
  document.addEventListener("visibilitychange", () => {
    // Antes de cualquier gesto no hay nada que despertar.
    if (ctx) void cambia();
  });
  addEventListener("pagehide", duerme);

  return {
    suena,
    golpea: (...a) => oye()?.golpea(...a),
    zumba(lado, g, pan, k = 1) {
      if (!ZUMBA) return;
      if (!g) return mesa?.zumba(lado, null);
      const n = nota(g, lado);
      oye()?.zumba(lado, { ...n, fuerza: n.fuerza * k }, pan);
    },
    espera(si) {
      if (si === espera) return;
      espera = si;
      ajusta();
    },
    async calla(si) {
      mudo = si;
      await cambia();
      // Que se oiga que ya volvió.
      if (!mudo) suena({ que: "prueba" });
    },
    // De a poco, para que hornear no trabe el menú.
    cuadro() {
      if (falta && mesa) falta = mesa.prepara(HORNEA);
    },
    estado: () => (mudo ? "mudo" : (ctx?.state ?? "sin abrir")),
    volumen: () => mesa?.cuanto() ?? 0,
    interrumpe: () => void ctx?.suspend(),
  };
}
