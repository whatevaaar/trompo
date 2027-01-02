// La argolla de la cuerda: se jala hacia abajo, a la izquierda o a la derecha, y se
// suelta (ADR 0043).
import { ladoDe, lee } from "../entrada/gesto.js";
/** @import { Jalon, Lado, Muestra } from "../entrada/gesto.js" */

// Lo que mide el cordel sin jalar (px).
const CORDEL = 34;

/**
 * @typedef {object} Cuerda
 * @property {() => void} deja  olvida el jalón a medias
 * @property {() => Lado} lado  para dónde va a girar lo que se está jalando; 0, si
 *   no se está jalando
 */
/**
 * @param {HTMLElement} argolla
 * @param {object} on
 * @param {(j: Jalon) => void} on.jala
 * @param {() => Lado} on.ultimo  el que se repite si se jala derecho
 * @param {(lado: Lado) => void} on.tantea  cambió el lado, o la soltó
 * @param {() => void} on.pulsa  se siente en el dedo
 * @returns {Cuerda}
 */
export function cuerda(argolla, { jala, ultimo, tantea, pulsa }) {
  /** @type {Muestra[]} */
  let trazo = [];
  let dedo = -1;
  /** @type {Lado} */
  let lado = 0;
  /** @type {(va: Lado) => void} */
  const anuncia = (va) => {
    if (va === lado) return;
    lado = va;
    if (va) pulsa();
    tantea(va);
  };
  /** La argolla sigue al dedo, y el cordel va de ella a donde cuelga.
   * @type {(dx: number, dy: number) => void} */
  const estira = (dx, dy) => {
    const y = Math.max(0, dy);
    const largo = Math.hypot(dx, CORDEL + y);
    const ladea = Math.atan2(-dx, CORDEL + y);
    argolla.style.setProperty("--corre", `${dx}px`);
    argolla.style.setProperty("--tira", `${y}px`);
    argolla.style.setProperty("--largo", `${largo}px`);
    argolla.style.setProperty("--ladea", `${ladea}rad`);
  };
  /** @type {(e: PointerEvent) => void} */
  const junta = (e) => {
    trazo.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  };
  const deja = () => {
    dedo = -1;
    argolla.classList.remove("jalando");
    estira(0, 0);
    anuncia(0);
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
    const [dx, dy] = [e.clientX - trazo[0].x, e.clientY - trazo[0].y];
    estira(dx, dy);
    anuncia(ladoDe(dx, dy, innerHeight) || ultimo());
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
  return { deja, lado: () => lado };
}
