// Un dedo sobre la caja: dice si tocó o si arrastró, y con qué vuelo soltó. Uno
// a la vez; si el gesto se corta, se olvida.

// Moverse esto (px) ya es arrastrar; menos es un toque.
const UMBRAL = 8;
// El vuelo sale de lo último que se movió (ms); más viejo, ya se había parado.
const VUELO = 90;
const MS = 1000;

/**
 * @typedef {object} Avisos  todo en px
 * @property {(x: number, y: number) => void} empieza
 * @property {(x: number, y: number) => void} arranca  ya es arrastre; desde
 *   dónde empezó
 * @property {(x: number, y: number, dx: number, dy: number) => void} mueve
 * @property {(x: number, y: number, vx: number, vy: number) => void} suelta
 * @property {(x: number, y: number) => void} toca
 * @property {() => void} corta
 */

/** Los botones de adentro no cuentan: tienen su propio clic.
 * @type {(sobre: HTMLElement, on: Avisos) => void} */
export function gesto(sobre, on) {
  let dedo = -1;
  let arrastra = false;
  /** @type {{ x: number, y: number, t: number }[]} */
  let trazo = [];
  /** @type {(e: PointerEvent) => void} */
  const junta = (e) => {
    trazo.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  };
  sobre.addEventListener("pointerdown", (e) => {
    if (dedo >= 0 || e.button) return;
    if (/** @type {Element} */ (e.target).closest("button")) return;
    sobre.setPointerCapture(e.pointerId);
    dedo = e.pointerId;
    arrastra = false;
    trazo = [];
    junta(e);
    on.empieza(e.clientX, e.clientY);
  });
  sobre.addEventListener("pointermove", (e) => {
    if (e.pointerId !== dedo) return;
    const [a] = trazo;
    const antes = trazo[trazo.length - 1];
    if (!arrastra) {
      if (Math.hypot(e.clientX - a.x, e.clientY - a.y) < UMBRAL) return;
      arrastra = true;
      on.arranca(a.x, a.y);
    }
    junta(e);
    on.mueve(e.clientX, e.clientY, e.clientX - antes.x, e.clientY - antes.y);
  });
  sobre.addEventListener("pointerup", (e) => {
    if (e.pointerId !== dedo) return;
    dedo = -1;
    if (!arrastra) return on.toca(e.clientX, e.clientY);
    const a = trazo.find((p) => e.timeStamp - p.t < VUELO);
    const s = a ? Math.max(1, e.timeStamp - a.t) / MS : Infinity;
    const [x, y] = [e.clientX, e.clientY];
    on.suelta(x, y, (x - (a?.x ?? x)) / s, (y - (a?.y ?? y)) / s);
  });
  /** @type {(e: PointerEvent) => void} */
  const corta = (e) => {
    if (e.pointerId !== dedo) return;
    dedo = -1;
    on.corta();
  };
  sobre.addEventListener("pointercancel", corta);
  sobre.addEventListener("lostpointercapture", corta);
}
