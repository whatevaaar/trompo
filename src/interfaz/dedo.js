// El dedo: sobre la mesa dice si tocó, mantiene o soltó un latigazo; desde un
// botón, a dónde lo arrastró. Qué hacer con eso lo decide quien lo usa.
import { latigazo, ultimo } from "../entrada/gesto.js";
/** @import { Latigazo, Muestra } from "../entrada/gesto.js" */

const DEDO = {
  // Soltar antes de esto (ms) sin moverse más que esto (px) es un toque.
  toque: 170,
  mueve: 12,
  // Si deja de moverse este rato (ms) sin soltar, el latigazo ya acabó.
  reposa: 90,
  // Lo que se recuerda del trazo (ms).
  memoria: 250,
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
  /** @type {Punto} */
  let baja = { x: 0, y: 0 };
  let bajo = 0;
  let dedo = -1;
  let reloj = 0;
  /** `embistio`: el latigazo ya salió, y hasta levantar el dedo no hace nada más.
   * @type {"nada" | "mantiene" | "latiga" | "embistio" | "apunta"} */
  let hace = "nada";
  /** Lo más fuerte del latigazo que lleva. @type {Latigazo | null} */
  let lleva = null;
  /** @type {(e: PointerEvent) => void} */
  const junta = (e) => {
    trazo.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
    while (trazo.length > 2 && e.timeStamp - trazo[1].t > DEDO.memoria)
      trazo.shift();
  };
  /** Mantiene hasta que arranca un latigazo.
   * @type {(que: "mantiene" | "latiga") => void} */
  const cambia = (que) => {
    if (que === hace) return;
    hace = que;
    on.mantiene(que === "mantiene");
  };
  /** Embiste al frenar el dedo, aunque no se levante: si no, quien lo deja puesto
   * acaba plantado en vez de embestir. */
  const sale = () => {
    clearTimeout(reloj);
    hace = "embistio";
    if (lleva) on.latiga(lleva);
    lleva = null;
  };
  /** Un dedo quieto no manda eventos: por eso el reloj.
   * @type {(l: Latigazo | null) => void} */
  const sigue = (l) => {
    if (hace === "embistio") return;
    if (!l) return hace === "latiga" ? sale() : cambia("mantiene");
    if (!lleva || l.potencia >= lleva.potencia) lleva = l;
    cambia("latiga");
    clearTimeout(reloj);
    reloj = window.setTimeout(sale, DEDO.reposa);
  };
  const acaba = () => {
    if (dedo < 0) return;
    clearTimeout(reloj);
    if (hace === "mantiene") on.mantiene(false);
    on.arrastra(null);
    dedo = -1;
    hace = "nada";
    lleva = null;
  };
  lienzo.addEventListener("pointerdown", (e) => {
    if (dedo >= 0) return;
    lienzo.setPointerCapture(e.pointerId);
    dedo = e.pointerId;
    trazo = [];
    baja = { x: e.clientX, y: e.clientY };
    bajo = e.timeStamp;
    junta(e);
    if (on.apuntando()) {
      hace = "apunta";
      on.arrastra(marca(e));
      return;
    }
    cambia("mantiene");
  });
  lienzo.addEventListener("pointermove", (e) => {
    if (e.pointerId !== dedo) return;
    if (hace === "apunta") return on.arrastra(marca(e));
    // Un latigazo cabe en dos cuadros: hacen falta los puntos de en medio.
    for (const q of e.getCoalescedEvents?.() ?? []) junta(q);
    junta(e);
    sigue(latigazo(ultimo(trazo), innerHeight));
  });
  lienzo.addEventListener("pointerup", (e) => {
    if (e.pointerId !== dedo) return;
    junta(e);
    const [apuntaba, ya] = [hace === "apunta", hace === "embistio"];
    const pronto = e.timeStamp - bajo < DEDO.toque;
    acaba();
    if (apuntaba) return on.suelta(marca(e));
    if (ya) return;
    const l = latigazo(pronto ? trazo : ultimo(trazo), innerHeight);
    const lejos = Math.hypot(e.clientX - baja.x, e.clientY - baja.y);
    if (l) on.latiga(l);
    else if (pronto && lejos < DEDO.mueve) on.toca();
  });
  lienzo.addEventListener("pointercancel", (e) => {
    if (e.pointerId === dedo) acaba();
  });
  return acaba;
}

/** Arrastrar algo desde su botón hasta la mesa; regresarlo es arrepentirse. `baja`:
 * lo tocó; si contesta que sí, con eso bastó y no hay arrastre.
 * → cómo olvidar el gesto a medias.
 * @type {(boton: HTMLElement, on: Arrastre & { baja: () => boolean }) => () => void} */
export function saca(boton, on) {
  /** @type {Punto | null} */
  let baja = null;
  let dedo = -1;
  /** @type {(e: PointerEvent) => boolean} */
  const lejos = (e) =>
    !!baja && Math.hypot(e.clientX - baja.x, e.clientY - baja.y) > DEDO.vuelve;
  const acaba = () => {
    if (dedo < 0) return;
    dedo = -1;
    boton.classList.remove("sacando");
    on.arrastra(null);
  };
  boton.addEventListener("pointerdown", (e) => {
    if (dedo >= 0 || on.baja()) return;
    boton.setPointerCapture(e.pointerId);
    boton.classList.add("sacando");
    dedo = e.pointerId;
    baja = { x: e.clientX, y: e.clientY };
  });
  boton.addEventListener("pointermove", (e) => {
    if (e.pointerId === dedo) on.arrastra(lejos(e) ? marca(e) : null);
  });
  boton.addEventListener("pointerup", (e) => {
    if (e.pointerId !== dedo) return;
    acaba();
    if (lejos(e)) on.suelta(marca(e));
  });
  boton.addEventListener("pointercancel", (e) => {
    if (e.pointerId === dedo) acaba();
  });
  return acaba;
}
