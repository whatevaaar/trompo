// Un dedo sobre las cosas: dice si tocó o si arrastró, y con qué vuelo soltó. Uno
// a la vez; si el gesto se corta, se olvida.

// Moverse esto (px) ya es arrastrar; menos es un toque.
const UMBRAL = 8;
// El vuelo sale de lo último que se movió (ms); más viejo, ya se había parado.
const VUELO = 90;
const MS = 1000;

/**
 * @typedef {object} Avisos  todo en px
 * @property {(x: number, y: number, boton: string) => void} empieza  `boton`: el
 *   id del que está ahí, si hay
 * @property {(x: number, y: number) => void} arranca  ya es arrastre; desde
 *   dónde empezó
 * @property {(x: number, y: number, dx: number, dy: number) => void} mueve
 * @property {(x: number, y: number, vx: number, vy: number) => void} suelta
 * @property {(x: number, y: number) => void} toca
 * @property {() => void} corta
 * @property {(duro: number) => void} [alza]  se levantó, haya hecho lo que haya
 *   hecho; lo que estuvo (ms)
 */

/** Si el clic no lo dio un dedo ni un ratón, sino el teclado o un lector de
 * pantalla. El de Android manda un clic con el botón apretado; los demás, sin
 * decir con qué. @type {(e: MouseEvent) => boolean} */
export const sinDedo = (e) =>
  !e.detail ||
  e.buttons === 1 ||
  (e instanceof PointerEvent && e.pointerType === "");

/** Los botones de adentro tienen su propio clic: el toque es suyo. Si además no
 * `arrastran`, el gesto ni empieza ahí.
 * @type {(sobre: HTMLElement, on: Avisos, arrastran?: boolean) => void} */
export function gesto(sobre, on, arrastran = false) {
  let dedo = -1;
  let arrastra = false;
  /** @type {Element | null} */
  let boton = null;
  /** @type {{ x: number, y: number, t: number }[]} */
  let trazo = [];
  /** @type {(e: PointerEvent) => void} */
  const junta = (e) => {
    trazo.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  };
  sobre.addEventListener("pointerdown", (e) => {
    if (dedo >= 0 || e.button) return;
    boton = /** @type {Element} */ (e.target).closest("button, input");
    // El arrastre de antes ya no cuenta: si no, se come el clic de este botón.
    arrastra = false;
    if (boton && !arrastran) return;
    // Atrapar el dedo le quitaría el clic al botón: hasta que arrastre.
    if (!boton) sobre.setPointerCapture(e.pointerId);
    dedo = e.pointerId;
    trazo = [];
    junta(e);
    on.empieza(e.clientX, e.clientY, boton?.id ?? "");
  });
  sobre.addEventListener("pointermove", (e) => {
    if (e.pointerId !== dedo) return;
    const [a] = trazo;
    const antes = trazo[trazo.length - 1];
    if (!arrastra) {
      if (Math.hypot(e.clientX - a.x, e.clientY - a.y) < UMBRAL) return;
      arrastra = true;
      sobre.setPointerCapture(e.pointerId);
      on.arranca(a.x, a.y);
    }
    junta(e);
    on.mueve(e.clientX, e.clientY, e.clientX - antes.x, e.clientY - antes.y);
  });
  sobre.addEventListener("pointerup", (e) => {
    if (e.pointerId !== dedo) return;
    dedo = -1;
    on.alza?.(e.timeStamp - trazo[0].t);
    if (!arrastra) {
      if (!boton) on.toca(e.clientX, e.clientY);
      return;
    }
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
  sobre.addEventListener("lostpointercapture", (e) => {
    // El botón también lo suelta, cuando se lo quitamos.
    if (e.target === sobre) corta(e);
  });
  // Lo que acabó en arrastre no es un clic.
  sobre.addEventListener(
    "click",
    (e) => {
      if (!arrastra || !e.detail) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
}
