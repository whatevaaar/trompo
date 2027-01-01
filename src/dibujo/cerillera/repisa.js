// Lo que rodea a tu trompo en el menú: el carrete donde se para y el ladrillo de
// los Tesoros.
import { oro, papel, rojo } from "../../piezas/tintas.js";
import { CARTON, cosa } from "./cosas.js";

/** El carrete de hilo; `CARRETE`, lo que mide de alto (cm). */
export const CARRETE = 2.3;
const HILO = [0.85, 1.35];
export const carrete = () =>
  cosa([
    { palo: [2.3, 2.4, 0.5, 26], en: [0, 0.25, 0], color: oro.base },
    { palo: [1.5, 1.5, 1.4, 22], en: [0, 1.15, 0], color: rojo.base },
    ...HILO.map((y) => ({
      palo: [1.6, 1.6, 0.16, 22],
      en: [0, y, 0],
      color: papel.base,
      sinFilo: true,
    })),
    { palo: [2.4, 2.3, 0.45, 26], en: [0, 2.08, 0], color: oro.base },
  ]);
/** Donde se asienta la caja de Tesoros; `LADRILLO`, su alto (cm). */
export const LADRILLO = 1.6;
export const ladrillo = () =>
  cosa([
    {
      caja: [7.4, LADRILLO, 9],
      en: [0, LADRILLO / 2, 0],
      color: CARTON.crudo,
    },
  ]);
/** Donde va todo lo de atrás, para que la caja no lo tape; `TARIMA`, su alto (cm). */
export const TARIMA = 2.3;
export const tarima = () =>
  cosa([
    {
      caja: [22, TARIMA, 13.6],
      en: [0, TARIMA / 2, -2.2],
      color: CARTON.crudo,
    },
  ]);
