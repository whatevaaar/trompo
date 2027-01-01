// Quién es el otro (ADR 0035). Con dos lados es obvio; con más, aquí se contesta:
// quiénes siguen, a quién atiende cada quien y a quién tocó de veras.
/** @import { Ronda } from "./ronda.js" */

/** Los que siguen en la ronda, menos él: desde el que le sigue, en orden.
 * @type {(r: Ronda, i: number) => number[]} */
export function otros({ lados }, i) {
  const n = lados.length;
  return lados
    .map((_, k) => (i + k) % n)
    .filter((j) => j !== i && !lados[j].fuera);
}

/** Qué tan lejos están, sin contar la altura (cm).
 * @type {(r: Ronda, i: number, j: number) => number} */
export function distancia({ lados }, i, j) {
  const [a, b] = [lados[i].trompo.pos, lados[j].trompo.pos];
  return Math.hypot(b.x - a.x, b.z - a.z);
}

/** A quién le juega: el que escogió su mano (`atiende`, en atiende.js) o, si no
 * ha escogido, el más cercano de los que siguen.
 * @type {(r: Ronda, i: number) => number} */
export function rival(r, i) {
  const { atiende } = r.lados[i].mente;
  if (atiende !== null && !r.lados[atiende].fuera) return atiende;
  const hay = otros(r, i);
  let cual = hay[0] ?? (i + 1) % r.lados.length;
  for (const j of hay) if (distancia(r, i, j) < distancia(r, i, cual)) cual = j;
  return cual;
}

/** Con quién chocó en este paso y con cuánta fuerza (g·cm/s). Si fueron varios,
 * con quien más fuerte. @type {(r: Ronda, i: number) => { lado: number, fuerza: number } | null} */
export function tocado({ mundo, lados }, i) {
  if (!mundo.golpes.length) return null;
  const suma = lados.map(() => 0);
  for (const { a, b, fuerza } of mundo.golpes) {
    if (a === i) suma[b] += fuerza;
    else if (b === i) suma[a] += fuerza;
  }
  const fuerza = Math.max(...suma);
  return fuerza ? { lado: suma.indexOf(fuerza), fuerza } : null;
}
