// Caerse (ADR 0026): donde el piso se acaba, el que se va para abajo pierde la
// ronda. Asomarse no cuesta: mientras su centro siga arriba, puede regresar.
import { vec } from "../base/vec.js";
import { giro, ladea } from "../fisica/cuerpo.js";
import { DT, G } from "../fisica/mundo.js";
import {
  alturaFilo,
  alturaPintada,
  alturaPiso,
  faltaAlFilo,
} from "../fisica/relieve.js";
/** @import { Trompo } from "../fisica/cuerpo.js" */
/** @typedef {{ x: number, z: number }} Lugar */
/** @import { Filo, Relieve } from "../fisica/relieve.js" */
/** @import { Lado, Ronda } from "./ronda.js" */

export const CAIDA = {
  // Con el centro así de abajo del filo (cm) ya no hay cómo regresar.
  hunde: 1,
  // Lo que se frena un trompo al irse para la orilla, por cada cm (cm/s²).
  frena: 150,
  // Qué tanto cuenta la franja: ya viene más lento cuando la cruza.
  suelto: 0.6,
  // Se asoma si le falta menos que esto (cm) y va para allá, o ya se salió; y
  // deja de asomarse cuando le falta más que lo segundo.
  asoma: [2.6, 5],
  // A más de esto del piso (cm) no anda asomado: va volando.
  vuela: 1,
  // Ya en el aire, lo rápido que da la vuelta (rad/s).
  voltea: 5,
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

/** Lleva la cuenta de quién anda asomado. → true si acaba de asomarse.
 * @type {(l: Lado, rel: Relieve) => boolean} */
export function seAsoma(l, rel) {
  const { trompo: t } = l;
  if (!rel.filo || !t.dentro) return false;
  const alto = t.pos.y - t.forma.cm - alturaPintada(t.pos.x, t.pos.z, rel);
  if (alto > CAIDA.vuela) return false;
  const falta = faltaAlFilo(t.pos, rel);
  const [entra, sale] = CAIDA.asoma;
  if (falta > sale) l.asomado = false;
  const va = t.pos.x * t.vel.x + t.pos.z * t.vel.z > 0;
  if (l.asomado || falta > entra || (falta > 0 && !va)) return false;
  l.asomado = true;
  return true;
}
/** Un paso de quien ya va para abajo: da la vuelta hacia afuera, y al llegar
 * abajo deja de estar. @type {(t: Trompo, rel: Relieve) => void} */
export function sigueCayendo(t, { filo }) {
  if (!filo || !t.dentro) return;
  const lejos = Math.hypot(t.pos.x, t.pos.z) || 1;
  ladea(t, vec(t.pos.z / lejos, 0, -t.pos.x / lejos), CAIDA.voltea * DT);
  if (t.pos.y < -filo.hondo) t.dentro = false;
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
