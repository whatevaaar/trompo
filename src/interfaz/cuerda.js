// La argolla de la cuerda: se jala hacia abajo y se suelta.
import { lee } from "../entrada/gesto.js";
/** @import { Jalon, Muestra } from "../entrada/gesto.js" */

/** → cómo olvidar el jalón a medias.
 * @type {(argolla: HTMLElement, jala: (j: Jalon) => void) => () => void} */
export function cuerda(argolla, jala) {
  /** @type {Muestra[]} */
  let trazo = [];
  let dedo = -1;
  /** @type {(px: number) => void} */
  const estira = (px) =>
    argolla.style.setProperty("--tira", `${Math.max(0, px)}px`);
  /** @type {(e: PointerEvent) => void} */
  const junta = (e) => {
    trazo.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  };
  const deja = () => {
    dedo = -1;
    argolla.classList.remove("jalando");
    estira(0);
  };
  argolla.addEventListener("pointerdown", (e) => {
    if (dedo >= 0) return;
    argolla.setPointerCapture(e.pointerId);
    argolla.classList.add("jalando");
    dedo = e.pointerId;
    trazo = [];
    junta(e);
  });
  argolla.addEventListener("pointermove", (e) => {
    if (e.pointerId !== dedo) return;
    // El navegador junta varios puntos por cuadro; un jalón rápido los necesita.
    for (const q of e.getCoalescedEvents?.() ?? []) junta(q);
    junta(e);
    estira(e.clientY - trazo[0].y);
  });
  argolla.addEventListener("pointerup", (e) => {
    if (e.pointerId !== dedo) return;
    junta(e);
    deja();
    const j = lee(trazo, innerHeight);
    if (j) jala(j);
  });
  argolla.addEventListener("pointercancel", (e) => {
    if (e.pointerId === dedo) deja();
  });
  return deja;
}
