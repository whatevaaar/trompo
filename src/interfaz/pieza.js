// Un trompo de la caja, de cerca: se gira con el dedo o con las flechas.
/** @import { Ejemplar } from "./caja.js" */

const VUELTA = 2 * Math.PI;
// Lo que gira cada toque de flecha (rad).
const FLECHA = Math.PI / 12;

/** @type {(alCerrar: () => void) => { abre: (e: Ejemplar, piezas: string) => void, cierra: () => void, pinta: (f: (lienzo: HTMLCanvasElement, giro: number) => boolean) => void }} */
export function pieza(alCerrar) {
  const hoja = /** @type {HTMLDialogElement} */ (
    document.getElementById("pieza")
  );
  const lienzo = /** @type {HTMLCanvasElement} */ (
    hoja.querySelector("canvas")
  );
  let giro = 0;
  let falta = false;
  let dedo = -1;
  let ultimo = 0;
  /** @type {(cuanto: number) => void} */
  const gira = (cuanto) => {
    giro += cuanto;
    falta = true;
  };
  lienzo.addEventListener("pointerdown", (e) => {
    if (dedo >= 0) return;
    lienzo.setPointerCapture(e.pointerId);
    dedo = e.pointerId;
    ultimo = e.clientX;
  });
  lienzo.addEventListener("pointermove", (e) => {
    if (e.pointerId !== dedo) return;
    gira(((e.clientX - ultimo) * VUELTA) / lienzo.clientWidth);
    ultimo = e.clientX;
  });
  lienzo.addEventListener("lostpointercapture", (e) => {
    if (e.pointerId === dedo) dedo = -1;
  });
  hoja.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") gira(-FLECHA);
    if (e.key === "ArrowRight") gira(FLECHA);
  });
  hoja.addEventListener("close", () => {
    // Si ya se volvió a abrir, este aviso llegó tarde.
    if (!hoja.open) alCerrar();
  });
  return {
    abre({ nombre, propio }, piezas) {
      hoja.querySelector("h2")?.replaceChildren(nombre);
      const que = propio ? "Tu trompo" : "Muestra";
      hoja.querySelector("p")?.replaceChildren(`${que} · ${piezas}`);
      lienzo.getContext("2d")?.clearRect(0, 0, lienzo.width, lienzo.height);
      giro = 0;
      falta = true;
      hoja.showModal();
    },
    cierra: () => hoja.close(),
    /** Si algo cambió. Lo que no se pudo pintar se intenta al otro cuadro. */
    pinta(f) {
      if (falta) falta = !f(lienzo, giro);
    },
  };
}
