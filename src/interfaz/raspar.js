// Jugar: se raspa, prende y, detrás de la llama, empieza (ADR 0025). Hay una lija en
// cada pantalla desde donde se avanza, y un solo cerillo que se muda a la que se ve.
import { gesto, sinDedo } from "./arrastre.js";
import { sabeRaspar } from "./guardado.js";
/** @import { Telon } from "./telon.js" */

/** @typedef {{ x: number, y: number, w: number, h: number }} Marco */
/** Dónde va el dedo se dice en partes de la lija.
 * @typedef {object} Cerillo
 * @property {(lija: HTMLElement) => void} en  se muda a ésa
 * @property {(u: number, v: number) => void} toma
 * @property {(u: number, v: number) => void} lleva
 * @property {(duro?: number) => void} suelta
 * @property {() => void} brinca  lo tocaron sin raspar
 * @property {() => void} prende  se raspa solo
 * @property {() => void} apaga
 * @property {(si: boolean) => void} sabe  si ya no hay que enseñarle
 * @property {() => Roce} roce
 * @property {() => number} ganas  con cuántas prendió, de 0 a 1
 * @property {() => Marco | null} llama  dónde se ve (px)
 * @property {(f: () => void) => void} alPrender
 *
 * @typedef {{ rapidez: number, calor: number, corrio: number }} Roce  cómo va
 *   raspando: cm/s, de 0 a 1, y cm
 */

// Dos toques al cerillo antes de esto (ms) lo prenden, y con estas ganas ya es
// llamarada.
const SEGUIDO = 3000;
const LLAMARADA = 0.5;

/** @type {(boton: HTMLElement) => boolean} */
const apagada = (boton) => boton.ariaDisabled === "true";

/**
 * @param {object} on
 * @param {Cerillo} on.cerillo
 * @param {Telon} on.cubre
 * @param {() => string} on.pantalla  en cuál va
 * @param {(haz: () => void) => void} on.listo  en cuanto el lugar esté puesto
 * @param {(que: "chispa" | "prende" | "llamarada") => void} on.avisa
 * @param {(de: string) => void} on.alista  va a hacer falta otro lugar
 * @param {(de: string) => void} on.entra  a lo que se pidió desde esa pantalla
 */
export function raspar({
  cerillo,
  cubre,
  pantalla,
  listo,
  avisa,
  alista,
  entra,
}) {
  /** Si ya se raspó, y falta entrar. */
  let raspado = false;
  let tocado = -Infinity;
  function raspa() {
    if (raspado) return;
    raspado = true;
    cerillo.prende();
  }
  cerillo.sabe(sabeRaspar.recuerda());
  cerillo.alPrender(() => {
    // Con el dedo: ya aprendió.
    if (!raspado) {
      sabeRaspar.guarda(true);
      cerillo.sabe(true);
    }
    raspado = true;
    tocado = -Infinity;
    const de = pantalla();
    const ganas = cerillo.ganas();
    avisa(ganas > LLAMARADA ? "llamarada" : "prende");
    alista(de);
    // Recién cambiado, el lugar puede tardar un instante. Si mientras tanto te
    // regresas, ya no se juega.
    listo(async () => {
      const sigue = () => pantalla() === de;
      if (sigue()) await cubre.cierra(cerillo.llama(), ganas);
      raspado = false;
      cerillo.apaga();
      if (sigue()) entra(de);
      cubre.abre();
    });
  });
  /** Un toque enseña cómo se raspa; dos seguidos lo hacen por ti. Sin dedo, a la
   * primera. @type {(e: MouseEvent) => void} */
  function toca(e) {
    const ya = e.timeStamp - tocado < SEGUIDO;
    if (raspado || apagada(/** @type {HTMLElement} */ (e.currentTarget)))
      return;
    if (sinDedo(e) || ya) return raspa();
    tocado = e.timeStamp;
    cerillo.brinca();
    avisa("chispa");
  }
  for (const lija of document.querySelectorAll(".raspa")) {
    const caja = /** @type {HTMLElement} */ (lija);
    const boton = /** @type {HTMLElement} */ (caja.firstElementChild);
    /** Dónde va el dedo en la lija. @type {(x: number, y: number) => [number, number]} */
    const enLija = (x, y) => {
      const m = boton.getBoundingClientRect();
      return [(x - m.x) / m.width, (y - m.y) / m.height];
    };
    const sirve = () => !raspado && !apagada(boton);
    boton.addEventListener("click", toca);
    gesto(
      caja,
      {
        empieza(x, y) {
          if (sirve()) cerillo.toma(...enLija(x, y));
        },
        arranca() {},
        mueve(x, y) {
          if (sirve()) cerillo.lleva(...enLija(x, y));
        },
        suelta() {},
        toca() {},
        corta: () => cerillo.suelta(),
        alza: cerillo.suelta,
      },
      true,
    );
  }
  return {
    /** El cerillo se va a la lija de esa pantalla, si tiene.
     * @type {(seccion: HTMLElement) => void} */
    muda(seccion) {
      const lija = seccion.querySelector(".raspa");
      if (lija instanceof HTMLElement) cerillo.en(lija);
    },
  };
}
