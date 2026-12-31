// El dedo: sobre la mesa dice si tocó, mantuvo o soltó un latigazo; desde un
// recuadro, a dónde lo arrastró. Qué hacer con eso lo decide quien lo usa.
import { latigazo } from "../entrada/gesto.js";
/** @import { Latigazo, Muestra } from "../entrada/gesto.js" */

const DEDO = {
  // Menos de esto (ms) es un toque; más, sin moverse, es mantener.
  toque: 170,
  // Moverse esto (px) ya es latigazo.
  mueve: 12,
  // Volver a menos de esto (px) de donde empezó es arrepentirse.
  vuelve: 36,
  // La marca va arriba del dedo (px), para que no la tape.
  alza: 56,
};

/** @typedef {{ x: number, y: number }} Punto  px en la pantalla */
/**
 * @typedef {object} Arrastre
 * @property {(p: Punto | null) => void} arrastra  la marca sigue al dedo
 * @property {(p: Punto) => void} suelta  acabó de arrastrar aquí
 *
 * @typedef {object} Mesa
 * @property {() => boolean} apuntando  si solo se apunta: nada de lo demás
 * @property {(si: boolean) => void} mantiene
 * @property {() => void} toca
 * @property {(l: Latigazo) => void} latiga
 */

/** @type {(e: PointerEvent) => Punto} */
const marca = (e) => ({ x: e.clientX, y: e.clientY - DEDO.alza });

/** → cómo olvidar el gesto a medias.
 * @type {(lienzo: HTMLElement, on: Arrastre & Mesa) => () => void} */
export function escucha(lienzo, on) {
  /** @type {Muestra[]} */
  let trazo = [];
  let dedo = -1;
  /** @type {"nada" | "mantiene" | "latiga" | "apunta"} */
  let hace = "nada";
  let reloj = 0;
  /** @type {(e: PointerEvent) => void} */
  const junta = (e) => {
    trazo.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
  };
  const acaba = () => {
    if (dedo < 0) return;
    clearTimeout(reloj);
    if (hace === "mantiene") on.mantiene(false);
    on.arrastra(null);
    dedo = -1;
    hace = "nada";
  };
  lienzo.addEventListener("pointerdown", (e) => {
    if (dedo >= 0) return;
    lienzo.setPointerCapture(e.pointerId);
    dedo = e.pointerId;
    trazo = [];
    junta(e);
    if (on.apuntando()) {
      hace = "apunta";
      on.arrastra(marca(e));
      return;
    }
    reloj = window.setTimeout(() => {
      hace = "mantiene";
      on.mantiene(true);
    }, DEDO.toque);
  });
  lienzo.addEventListener("pointermove", (e) => {
    if (e.pointerId !== dedo) return;
    if (hace === "apunta") return on.arrastra(marca(e));
    // Si el navegador se atora, el reloj suena antes de que llegue el dedo:
    // manda la hora en que se movió.
    if (hace === "mantiene" && e.timeStamp - trazo[0].t > DEDO.toque) return;
    // Un latigazo cabe en dos cuadros: hacen falta los puntos de en medio.
    for (const q of e.getCoalescedEvents?.() ?? []) junta(q);
    junta(e);
    const [a] = trazo;
    if (Math.hypot(e.clientX - a.x, e.clientY - a.y) < DEDO.mueve) return;
    clearTimeout(reloj);
    if (hace === "mantiene") on.mantiene(false);
    hace = "latiga";
  });
  lienzo.addEventListener("pointerup", (e) => {
    if (e.pointerId !== dedo) return;
    junta(e);
    const hizo = hace;
    const rapido = e.timeStamp - trazo[0].t < DEDO.toque;
    acaba();
    if (hizo === "apunta") return on.suelta(marca(e));
    if (hizo === "mantiene") return;
    const l = latigazo(trazo, innerHeight);
    if (l) on.latiga(l);
    else if (hizo === "nada" && rapido) on.toca();
  });
  lienzo.addEventListener("pointercancel", (e) => {
    if (e.pointerId === dedo) acaba();
  });
  return acaba;
}

/** Arrastrar algo desde su recuadro hasta la mesa; regresarlo es arrepentirse.
 * → cómo olvidar el gesto a medias.
 * @type {(recuadro: HTMLElement, on: Arrastre) => () => void} */
export function saca(recuadro, on) {
  /** @type {Punto | null} */
  let baja = null;
  let dedo = -1;
  /** @type {(e: PointerEvent) => boolean} */
  const lejos = (e) =>
    !!baja && Math.hypot(e.clientX - baja.x, e.clientY - baja.y) > DEDO.vuelve;
  const acaba = () => {
    if (dedo < 0) return;
    dedo = -1;
    recuadro.classList.remove("sacando");
    on.arrastra(null);
  };
  recuadro.addEventListener("pointerdown", (e) => {
    if (dedo >= 0) return;
    recuadro.setPointerCapture(e.pointerId);
    recuadro.classList.add("sacando");
    dedo = e.pointerId;
    baja = { x: e.clientX, y: e.clientY };
  });
  recuadro.addEventListener("pointermove", (e) => {
    if (e.pointerId === dedo) on.arrastra(lejos(e) ? marca(e) : null);
  });
  recuadro.addEventListener("pointerup", (e) => {
    if (e.pointerId !== dedo) return;
    acaba();
    if (lejos(e)) on.suelta(marca(e));
  });
  recuadro.addEventListener("pointercancel", (e) => {
    if (e.pointerId === dedo) acaba();
  });
  return acaba;
}
