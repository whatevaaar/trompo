// Arrastrar un trompo dentro de la caja: un solo dedo a la vez, y si el gesto
// se corta, el trompo regresa a su lugar.

// Moverse esto (px) ya es arrastrar; menos es un toque.
const UMBRAL = 8;

/**
 * @typedef {object} Avisos
 * @property {(boton: HTMLElement) => boolean} puede  si ese se puede mover ahora
 * @property {(boton: HTMLElement, destino: Element | null) => void} suelta  lo
 *   dejó encima de `destino`
 */

/** @type {(panel: HTMLElement, on: Avisos) => void} */
export function arrastre(panel, on) {
  /** @type {{ boton: HTMLElement, dedo: number, x: number, y: number, mueve: boolean } | null} */
  let lleva = null;
  // El navegador manda un clic al soltar: ese no abre la pieza.
  let sobra = false;
  const deja = () => {
    lleva?.boton.classList.remove("en-mano");
    lleva?.boton.removeAttribute("style");
    lleva = null;
  };
  panel.addEventListener("pointerdown", (e) => {
    if (lleva || !e.isPrimary || e.button) return;
    sobra = false;
    const boton = /** @type {HTMLElement} */ (e.target).closest("button");
    if (!boton || !on.puede(boton)) return;
    boton.setPointerCapture(e.pointerId);
    const { pointerId: dedo, clientX: x, clientY: y } = e;
    lleva = { boton, dedo, x, y, mueve: false };
  });
  panel.addEventListener("pointermove", (e) => {
    if (e.pointerId !== lleva?.dedo) return;
    const [x, y] = [e.clientX - lleva.x, e.clientY - lleva.y];
    if (!lleva.mueve && Math.hypot(x, y) < UMBRAL) return;
    lleva.mueve = true;
    lleva.boton.classList.add("en-mano");
    lleva.boton.style.setProperty("--x", `${x}px`);
    lleva.boton.style.setProperty("--y", `${y}px`);
  });
  panel.addEventListener("pointerup", (e) => {
    if (e.pointerId !== lleva?.dedo) return;
    const { boton, mueve } = lleva;
    deja();
    if (!mueve) return;
    sobra = true;
    on.suelta(boton, document.elementFromPoint(e.clientX, e.clientY));
  });
  /** @type {(e: PointerEvent) => void} */
  const corta = (e) => {
    if (e.pointerId === lleva?.dedo) deja();
  };
  panel.addEventListener("pointercancel", corta);
  panel.addEventListener("lostpointercapture", corta);
  panel.addEventListener(
    "click",
    (e) => {
      // Con teclado, `detail` es 0: ese clic siempre vale.
      if (sobra && e.detail) e.stopPropagation();
      sobra = false;
    },
    true,
  );
}
