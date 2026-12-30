// El dedo sobre la mesa: junta el trazo y dice qué fue. Qué hacer con eso lo
// decide quien lo usa.
import { apunta, lee } from "../entrada/gesto.js";
/** @import { Meta, Muestra } from "../entrada/gesto.js" */

const DEDO = {
  // Menos de esto (ms) es un toque; más, sin subir, es mantener.
  toque: 170,
  // Subir esto (parte del alto) ya apunta.
  sube: 0.06,
};

/**
 * @typedef {object} Avisos
 * @property {(m: Meta | null) => void} apunta
 * @property {(si: boolean) => void} mantiene
 * @property {() => void} toca
 * @property {(m: Meta, tiro: ReturnType<typeof lee>) => void} sube
 */

/** @type {(lienzo: HTMLElement, borde: number, on: Avisos) => void} */
export function escucha(lienzo, borde, on) {
  /** @type {Muestra[]} */
  let trazo = [];
  let reloj = 0;
  /** @type {(e: PointerEvent) => Muestra} */
  const muestra = (e) => ({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  const meta = () => {
    const alto = trazo.reduce((a, q) => (q.y < a.y ? q : a));
    const dy = trazo[0].y - alto.y;
    if (dy < DEDO.sube * innerHeight) return null;
    return apunta(alto.x - trazo[0].x, dy, innerWidth, innerHeight, borde);
  };
  const quieto = () => {
    clearTimeout(reloj);
    on.mantiene(false);
  };
  const acaba = () => {
    quieto();
    on.apunta(null);
    trazo = [];
  };
  lienzo.addEventListener("pointerdown", (e) => {
    if (trazo.length) return;
    lienzo.setPointerCapture(e.pointerId);
    trazo = [muestra(e)];
    reloj = window.setTimeout(() => on.mantiene(true), DEDO.toque);
  });
  lienzo.addEventListener("pointermove", (e) => {
    if (!trazo.length) return;
    trazo.push(muestra(e));
    const m = meta();
    if (m) quieto();
    on.apunta(m);
  });
  lienzo.addEventListener("pointerup", (e) => {
    if (!trazo.length) return;
    trazo.push(muestra(e));
    const hecho = trazo;
    const m = meta();
    acaba();
    if (m) on.sube(m, lee(hecho, innerWidth, innerHeight, borde));
    else if (e.timeStamp - hecho[0].t < DEDO.toque) on.toca();
  });
  lienzo.addEventListener("pointercancel", acaba);
}
