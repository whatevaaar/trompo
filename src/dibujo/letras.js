// Las letras de rotulista, y la espera a que carguen.
import { TINTA } from "../piezas/tintas.js";
/** @import { Letra } from "../piezas/pinta.js" */
/** @import { G } from "./lienzo.js" */

/** @type {Record<Letra, (px: number) => string>} */
export const FUENTES = {
  rotulo: (px) => `italic 700 ${px}px "Lobster Two", cursive`,
  manuscrita: (px) => `400 ${px}px "Oleo Script Swash Caps", cursive`,
  bloque: (px) => `400 ${px}px "Alfa Slab One", serif`,
  gorda: (px) => `400 ${px}px "Chango", sans-serif`,
};
/** La de los datos: angosta, para lo que se escoge. @type {(px: number) => string} */
export const DATO = (px) => `700 ${px}px "Barlow Condensed", sans-serif`;
const PRUEBA = 80;
const LETRAS = "Trompo ÑÁÉÍÓÚ ñáéíóú ¡!";
// Cada cuántas partes del fondo se repite la sombra maciza.
const CAPAS = 5;

/** Sin red o sin fuente se dibuja con la de reserva. */
export const cargaLetras = () =>
  Promise.allSettled(
    [...Object.values(FUENTES), DATO].map((f) =>
      document.fonts.load(f(PRUEBA), LETRAS),
    ),
  );

/**
 * @typedef {object} Rotulo
 * @property {Letra} letra
 * @property {number} px     tamaño, si cabe
 * @property {number} ancho  lo más que puede ocupar
 * @property {string} cara
 * @property {number} grueso  del contorno
 * @property {number} fondo   de la sombra maciza
 * @property {string} [tinta]
 */
/** Rotula centrado en (x, y): sombra maciza, contorno y cara.
 * @type {(g: G, texto: string, x: number, y: number, o: Rotulo) => void} */
export function rotula(g, texto, x, y, o) {
  const fuente = FUENTES[o.letra];
  const t = o.letra === "bloque" ? texto.toUpperCase() : texto;
  g.font = fuente(o.px);
  const cabe = Math.min(1, o.ancho / g.measureText(t).width);
  g.font = fuente(Math.floor(o.px * cabe));
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.strokeStyle = o.tinta ?? TINTA;
  g.lineWidth = o.grueso * 2;
  for (let i = CAPAS; i >= 0; i--) {
    const d = (o.fondo * i) / CAPAS;
    g.strokeText(t, x + d, y + d);
  }
  g.fillStyle = o.cara;
  g.fillText(t, x, y);
}
