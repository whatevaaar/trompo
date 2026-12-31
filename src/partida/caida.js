// Caerse (ADR 0026): donde el piso se acaba, el que se va para abajo pierde la
// ronda. Asomarse no cuesta: mientras su centro siga arriba, puede regresar.
import { giro } from "../fisica/cuerpo.js";
import { G } from "../fisica/mundo.js";
import { alturaFilo, alturaPiso, faltaAlFilo } from "../fisica/relieve.js";
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @typedef {{ x: number, z: number }} Lugar */
/** @import { Filo, Relieve } from "../fisica/relieve.js" */
/** @import { Ronda } from "./ronda.js" */

export const CAIDA = {
  // Con el centro así de abajo del filo (cm) ya no hay cómo regresar.
  hunde: 1,
  // Lo que se frena un trompo al irse para la orilla, por cada cm (cm/s²).
  frena: 150,
  // Qué tanto cuenta la franja: ya viene más lento cuando la cruza.
  suelto: 0.6,
};

/** Si ya se fue. @type {(t: Trompo, rel: Relieve) => boolean} */
export const cayo = (t, rel) =>
  t.dentro &&
  faltaAlFilo(t.pos, rel) < 0 &&
  t.pos.y < alturaFilo(rel) - CAIDA.hunde;

/** A qué rapidez (cm/s) se iría para abajo quien salga de `p` hacia allá: lo que
 * cuesta subir la hondonada, lo que raspa en el camino y lo que frena la franja.
 * @type {(p: Lugar, rumbo: Lugar, rel: Relieve) => number} */
export function aguanta(p, rumbo, rel) {
  const falta = faltaAlFilo(p, rel);
  if (falta === Infinity) return Infinity;
  if (falta <= 0) return 0;
  const largo = Math.hypot(rumbo.x, rumbo.z) || 1;
  const va = (p.x * rumbo.x + p.z * rumbo.z) / largo;
  const { radio } = /** @type {Filo} */ (rel.filo);
  const d = Math.sqrt(va * va + radio ** 2 - p.x ** 2 - p.z ** 2) - va;
  const sube = alturaFilo(rel) - alturaPiso(p.x, p.z, rel);
  const suelto = rel.franja
    ? CAIDA.suelto * rel.franja.frena * Math.min(d, radio - rel.franja.desde)
    : 0;
  return Math.sqrt(2 * (G * sube + CAIDA.frena * d)) + suelto;
}

/** El lado que se cayó en este paso, o null. Si se fueron los dos a la vez, el
 * que va más abajo; y si van igual, el que gira menos.
 * @type {(r: Ronda) => number | null} */
export function quienCayo({ mundo, lados }) {
  if (!mundo.relieve.filo) return null;
  const [a, b] = lados.map((l) => cayo(l.trompo, mundo.relieve));
  if (!a && !b) return null;
  if (a !== b) return Number(b);
  const [t, o] = lados.map((l) => l.trompo);
  if (t.pos.y !== o.pos.y) return Number(o.pos.y < t.pos.y);
  return Number(Math.abs(giro(o)) < Math.abs(giro(t)));
}
