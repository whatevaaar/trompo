// Un gesto de la apertura: arrastrar algo, o darle con el teclado a lo mismo.

/** `mueve`: cuánto va desde donde empezó (px) y dónde está. `teclado`: Enter o espacio.
 * @typedef {object} Gesto
 * @property {(p: { dx: number, dy: number, x: number, y: number }) => void} mueve
 * @property {() => void} [suelta]
 * @property {() => void} teclado
 */
/** @type {(e: HTMLElement, on: Gesto) => void} */
export function arrastra(e, { mueve, suelta, teclado }) {
  /** @type {{ id: number, x: number, y: number } | null} */
  let va = null;
  const lleva = (/** @type {PointerEvent} */ q) => {
    if (q.pointerId !== va?.id) return;
    const { clientX: x, clientY: y } = q;
    mueve({ dx: x - va.x, dy: y - va.y, x, y });
  };
  const deja = (/** @type {PointerEvent} */ q) => {
    if (q.pointerId !== va?.id) return;
    va = null;
    suelta?.();
  };
  e.addEventListener("pointerdown", (q) => {
    if (va) return;
    e.setPointerCapture(q.pointerId);
    va = { id: q.pointerId, x: q.clientX, y: q.clientY };
    lleva(q);
  });
  e.addEventListener("pointermove", lleva);
  e.addEventListener("pointerup", deja);
  e.addEventListener("pointercancel", deja);
  e.addEventListener("keydown", (q) => {
    if (q.key !== "Enter" && q.key !== " ") return;
    q.preventDefault();
    teclado();
  });
}
