// El azulejo de talavera de la azotea, visto desde su centro (cm).
import { TINTAS } from "../piezas/tintas.js";
import { disco, polar, VUELTA } from "./lienzo.js";
import { trazo } from "./plumilla.js";
/** @import { G } from "./lienzo.js" */

export const AZULEJO = {
  // Su lado (cm).
  lado: 8.4,
  flor: { petalos: 8, q: [0.7, 1.5, 2.5], w: 1.5, punta: 0.2 },
  botones: [1, 0.45],
  esquinas: [
    [-3.2, -2.9],
    [3.2, -2.9],
    [-3, 2.9],
    [3, 2.9],
  ],
  gotas: [0.95, 0.42],
};
/** @type {(g: G, claro: boolean) => void} */
export function talavera(g, claro) {
  const [tinta, fondo] = claro
    ? [TINTAS.azul, TINTAS.papel]
    : [TINTAS.papel, TINTAS.azul];
  const { flor, botones, esquinas, gotas } = AZULEJO;
  for (let i = 0; i < flor.petalos; i++) {
    const a = (i * VUELTA) / flor.petalos;
    const petalo = flor.q.map((q) => polar(q, a));
    trazo(g, petalo, flor.w, tinta, flor.punta);
  }
  disco(g, 0, 0, botones[0], TINTAS.oro);
  disco(g, 0, 0, botones[1], fondo);
  for (const [x, y] of esquinas) {
    disco(g, x, y, gotas[0], tinta);
    disco(g, x, y, gotas[1], TINTAS.oro);
  }
}
