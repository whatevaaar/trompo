// Cómo se viste un trompo de familia (ADR 0040). Su arte y quien lo pinta bajan
// aparte: quien vaya a dibujar uno espera antes a `cargaFamilias`.
/** @import { Pinta } from "../../piezas/pinta.js" */
/** @import { PintaDeFamilia } from "../../piezas/familias.js" */
/** @import { Traje } from "./arte.js" */

/** @type {typeof import("./arte.js").viste | null} */
let viste = null;
/** Trae el arte. Ya traído, no vuelve a bajar. @type {() => Promise<void>} */
export async function cargaFamilias() {
  ({ viste } = await import("./arte.js"));
}
/** El de un trompo de siempre, `null`; también el de uno que no ha bajado o que esta
 * versión no conoce, que se ve como los de siempre. Manda el cuerpo: si es ganado,
 * el trompo del que salió (ADR 0032). @type {(p: Pinta) => Traje | null} */
export function trajeDe(p) {
  const { familia, modelo } = /** @type {Partial<PintaDeFamilia>} */ (
    p.de?.cuerpo ?? p
  );
  return (familia && modelo && viste?.(familia, modelo)) || null;
}
