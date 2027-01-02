// El daño de un trompo (ADR 0030). Lo que talla solo hace falta si algo se daña: baja
// aparte, cuando ya se ve el menú. Mientras no llegue, o si no llega, se ve sano.
/** @import * as THREE from "three" */
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Dano } from "./heridas.js" */
/** @import { P } from "./lienzo.js" */

/** De 0, sana, a 3, rota. Lo que falte está sano.
 * @typedef {Partial<Record<Lugar, number>>} Estados */
/** Un perfil y qué le toca de la pintura. Sin `qs`, la de siempre: lo ancho, su
 * vuelta, y lo alto, su largo. `en`: dónde cae un punto que trae `q`.
 * @typedef {{ pts: P[], qs?: (number | null)[], en?: (q: number | null, u: number, t: number) => P }} Molde */
/** Lo que se ve de una pieza: ella, su contorno y su barrido. `dano`: cómo se daña
 * su material; sin decir, como los de siempre.
 * @typedef {{ molde: Molde, mallas: THREE.Mesh[], dano?: Dano }} Pieza */
/** Un trompo que ya se puede golpear. `libera` le regresa lo sano.
 * `listo`: si ya se ve como está.
 * @typedef {{ pon: (e: Estados) => void, listo: () => boolean, libera: () => void }} Golpeada */
/** @typedef {{ molde: Molde, dano: Dano }} DeQue */
/** Si ya bajó con qué tallar. */
export const hayGubia = () => !!gubia;
/** Si trae algo dañado. @type {(e?: Estados) => boolean} */
export const estaMal = (e) => Object.values(e ?? {}).some(Boolean);

/** @type {typeof import("./gubia.js") | null} */
let gubia = null;
/** @type {Promise<void> | null} */
let baja = null;
/** Trae con qué tallar. Ya traído, no vuelve a bajar; si no se pudo, a la siguiente
 * se intenta otra vez. @type {() => Promise<void>} */
export function cargaGubia() {
  baja ??= import("./gubia.js").then(
    (g) => void (gubia = g),
    () => void (baja = null),
  );
  return baja;
}
let pedida = false;
/** Lo mismo, pero una sola vez: se llama en cada cuadro. */
export function pideGubia() {
  if (pedida) return;
  pedida = true;
  void cargaGubia();
}
// Lo que se talla por cuadro: lo menos (ms), y cuánto por cada segundo que duró.
const RATO = { menos: 2.5, parte: 120 };
/** En un cuadro largo talla más: cuesta lo mismo, en proporción.
 * @type {(dt: number) => number} */
export const ratoDe = (dt) => Math.max(RATO.menos, dt * RATO.parte);
/** Talla un rato. → si le queda trabajo.
 * @type {(ms: number, ahora?: () => number) => boolean} */
export const adelanta = (ms, ahora) => !!gubia?.adelanta(ms, ahora);
/** Una pieza en un solo estado, para verla suelta; `null` mientras no haya con qué.
 * `de`: su molde y cómo se daña su material; sin decir, como los de siempre.
 * @type {(semilla: number, lugar: Lugar, estado: number, pts: P[], de?: DeQue) => THREE.BufferGeometry | null} */
export function danada(semilla, lugar, estado, pts, de) {
  void cargaGubia();
  return gubia && gubia.suelta(semilla, lugar, estado, pts, de);
}
/** Deja un trompo listo para dañarse, a ratos (`adelanta`).
 * @param {(l: Lugar) => number} semilla  la del trompo del que salió cada pieza
 * @param {Record<Lugar, Pieza>} piezas
 * @param {boolean} [fijo]  nada más le va a pasar: solo se talla cómo está
 * @returns {Golpeada} */
export function golpeada(semilla, piezas, fijo = false) {
  /** @type {Golpeada | null} */
  let suya = null;
  let suelto = false;
  /** @type {Estados} */
  let va = {};
  const empieza = () => {
    if (!gubia || suelto) return;
    suya = gubia.golpeada(semilla, piezas, fijo);
    suya.pon(va);
  };
  if (gubia) empieza();
  else void cargaGubia().then(empieza);
  return {
    pon(e) {
      va = { ...e };
      suya?.pon(e);
    },
    // Sin con qué tallar, sana es como se queda.
    listo: () => suya?.listo() ?? true,
    libera() {
      suelto = true;
      suya?.libera();
    },
  };
}
