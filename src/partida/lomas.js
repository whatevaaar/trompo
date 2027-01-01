// Cómo lee los montones una mano simulada (ADR 0033): con lo que se ve, si entre
// ella y el otro hay subida o si lo tiene cuesta abajo. Donde no hay, no pinta nada.
import { entre } from "../base/num.js";
import { loma } from "../fisica/relieve.js";
import { rival } from "./rival.js";
/** @import { Ronda } from "./ronda.js" */

export const CAMINO = {
  // Desde qué desnivel (cm) ya lo toma en cuenta.
  nota: 0.3,
  // Cuántas veces menos embiste cuesta arriba, y cuántas más cuesta abajo.
  sube: 0.25,
  baja: 2,
};
/** Cuántas veces más (o menos) se le antoja embestir por cómo está el camino.
 * @type {(r: Ronda, i: number) => number} */
export function camino(r, i) {
  const { montones } = r.mundo.relieve;
  if (!montones) return 1;
  const [a, b] = [r.lados[i], r.lados[rival(r, i)]].map((l) => l.trompo.pos);
  const aqui = loma(a.x, a.z, montones).alto;
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const d2 = dx * dx + dz * dz || 1;
  // Lo más alto del camino queda donde pasa más cerca de cada cima.
  const cimas = montones.map((m) => {
    const k = entre(((m.x - a.x) * dx + (m.z - a.z) * dz) / d2, 0, 1);
    return loma(a.x + k * dx, a.z + k * dz, montones).alto;
  });
  if (Math.max(...cimas) - aqui > CAMINO.nota) return CAMINO.sube;
  return aqui - loma(b.x, b.z, montones).alto > CAMINO.nota ? CAMINO.baja : 1;
}
