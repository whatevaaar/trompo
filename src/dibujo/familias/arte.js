// El arte de todas las familias y quien lo pinta (ADR 0040): es lo que baja aparte.
// Para agregar un modelo: sus datos en `src/piezas/familias.js` y su `Dibujo` en la
// lista de su familia.
import { ATOMICOS } from "./atomicos.js";
import { MERCED } from "./merced.js";
import { MOLDE, moldeaCabeza, moldeaCuerpo } from "./molde.js";
import { pintor } from "./pintor.js";
import { RING } from "./ring.js";
/** @import { LatheGeometry } from "three" */
/** @import { Forma } from "../../piezas/catalogo.js" */
/** @import { Dano } from "../heridas.js" */
/** @import { P } from "../lienzo.js" */
/** @import { Dibujo, Material, Pintor } from "./pintor.js" */

/** @typedef {{ material: Material, dano: Dano, dibujos: Record<string, Dibujo> }} Taller */
/** @type {Record<string, Taller>} */
export const TALLERES = { merced: MERCED, ring: RING, atomicos: ATOMICOS };

/**
 * @typedef {object} Traje
 * @property {Material} material
 * @property {Pintor} pintor
 * @property {Dano} dano  cómo se daña su material (ADR 0030)
 * @property {typeof MOLDE} molde
 * @property {(pts: P[], f: Forma) => LatheGeometry} cuerpo
 * @property {(pts: P[], f: Forma) => LatheGeometry} cabeza
 */
/** @type {(familia: string, modelo: string) => Traje | null} */
export function viste(familia, modelo) {
  const taller = TALLERES[familia];
  const dibujo = taller?.dibujos[modelo];
  if (!dibujo) return null;
  return {
    material: taller.material,
    pintor: pintor(dibujo),
    dano: taller.dano,
    molde: MOLDE,
    cuerpo: moldeaCuerpo,
    cabeza: moldeaCabeza,
  };
}
