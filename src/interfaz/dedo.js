// El dedo sobre la mesa: dice si tocó, mantuvo o arrastró. Qué hacer con eso lo
// decide quien lo usa.

const DEDO = {
  // Menos de esto (ms) es un toque; más, sin moverse, es mantener.
  toque: 170,
  // Moverse esto (px) ya es arrastrar.
  mueve: 12,
  // Volver a menos de esto (px) de donde empezó es arrepentirse.
  vuelve: 36,
  // La marca va arriba del dedo (px), para que no la tape.
  alza: 56,
};

/** @typedef {{ x: number, y: number }} Punto  px en la pantalla */
/**
 * @typedef {object} Avisos
 * @property {() => boolean} apuntando  si solo se apunta: sin toque ni mantener
 * @property {(p: Punto | null) => void} arrastra
 * @property {(p: Punto) => void} suelta  acabó de arrastrar aquí
 * @property {(si: boolean) => void} mantiene
 * @property {() => void} toca
 */

/** @type {(lienzo: HTMLElement, on: Avisos) => void} */
export function escucha(lienzo, on) {
  /** @type {{ x: number, y: number, t: number, id: number } | null} */
  let baja = null;
  /** @type {"nada" | "mantiene" | "arrastra" | "apunta"} */
  let hace = "nada";
  let reloj = 0;
  /** @type {(e: PointerEvent) => Punto} */
  const marca = (e) => ({ x: e.clientX, y: e.clientY - DEDO.alza });
  /** @type {(e: PointerEvent) => number} */
  const lejos = (e) =>
    baja ? Math.hypot(e.clientX - baja.x, e.clientY - baja.y) : 0;
  const acaba = () => {
    clearTimeout(reloj);
    if (hace === "mantiene") on.mantiene(false);
    on.arrastra(null);
    baja = null;
    hace = "nada";
  };
  lienzo.addEventListener("pointerdown", (e) => {
    if (baja) return;
    lienzo.setPointerCapture(e.pointerId);
    baja = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId };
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
    if (e.pointerId !== baja?.id || hace === "mantiene") return;
    if (hace === "nada") {
      if (lejos(e) < DEDO.mueve) return;
      clearTimeout(reloj);
      hace = "arrastra";
    }
    const vale = hace === "apunta" || lejos(e) > DEDO.vuelve;
    on.arrastra(vale ? marca(e) : null);
  });
  lienzo.addEventListener("pointerup", (e) => {
    if (e.pointerId !== baja?.id) return;
    const hizo = hace;
    const vale = hizo === "apunta" || lejos(e) > DEDO.vuelve;
    const rapido = e.timeStamp - baja.t < DEDO.toque;
    acaba();
    if (hizo === "nada" && rapido) on.toca();
    else if (vale && (hizo === "apunta" || hizo === "arrastra"))
      on.suelta(marca(e));
  });
  lienzo.addEventListener("pointercancel", (e) => {
    if (e.pointerId === baja?.id) acaba();
  });
}
