// Que cualquier color se pueda escoger en la mesa de pintura (ADR 0042): si con él no se
// leería el nombre, lo que estorba se acomoda solo. Nunca se regaña ni se apaga un bote.
import { abiertas, repinta } from "./pintado.js";
/** @import { Cambios, Campo, Guardada } from "./pintado.js" */

// Lo que se mueve para que se lea: primero una sola cosa. La tapa no toca al nombre.
/** @type {Partial<Record<Campo, Campo[][]>>} */
const MUEVE = {
  base: [["cara"], ["filo"], ["cara", "filo"]],
  cara: [["base"], ["filo"], ["base", "filo"]],
  filo: [["base"], ["cara"], ["base", "cara"]],
};
/** Todas las maneras de llenar esos campos. @type {(campos: Campo[], ganadas: readonly string[]) => Cambios[]} */
function maneras([campo, ...resto], ganadas) {
  if (!campo) return [{}];
  return abiertas(campo, ganadas).flatMap(({ id }) =>
    maneras(resto, ganadas).map((c) => ({ [campo]: id, ...c })),
  );
}
/** Escoge eso y, si hace falta, acomoda lo demás: de preferencia con los colores que ya
 * traía, cambiados de lugar. → cómo queda y qué más se movió.
 * @type {(g: Guardada, campo: Campo, id: string, ganadas: readonly string[]) => { pinta: Guardada, movio: Campo[] }} */
export function combina(g, campo, id, ganadas) {
  const solo = repinta(g, { [campo]: id }, ganadas);
  if (solo.ok) return { pinta: solo.pinta, movio: [] };
  const traia = Object.values(g.colores);
  for (const campos of MUEVE[campo] ?? []) {
    const sirven = maneras(campos, ganadas).flatMap((c) => {
      const r = repinta(g, { ...c, [campo]: id }, ganadas);
      const nuevos = Object.values(c).filter(
        (x) => !traia.some((t) => t === x),
      ).length;
      return r.ok ? [{ pinta: r.pinta, nuevos }] : [];
    });
    if (!sirven.length) continue;
    const [mejor] = sirven.toSorted((a, b) => a.nuevos - b.nuevos);
    return { pinta: mejor.pinta, movio: campos };
  }
  // No la tienes, o no existe: se queda como estaba.
  return { pinta: g, movio: [] };
}
