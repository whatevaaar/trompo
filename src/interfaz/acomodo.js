// El acomodo de la caja de Tesoros: qué trompo va en cada uno de sus doce lugares
// (ADR 0021). Así se guardaba antes: el 0 es el tuyo y los demás, las muestras que
// traía; -1 es hueco. Solo lo lee la mudanza (ADR 0039).

export const HUECO = -1;
/** @type {readonly number[]} */
const INICIAL = [0, 1, -1, -1, 2, 3, 4, -1, 5, 6, 7, -1];

/** @type {(lista: readonly unknown[], id: number) => number} */
const cuantos = (lista, id) => lista.filter((x) => x === id).length;

/** Lee lo guardado. Si falta, sobra o se repite un trompo, el inicial.
 * @type {(texto: string | null) => number[]} */
export function acomodo(texto) {
  try {
    const orden = JSON.parse(texto ?? "null");
    if (
      Array.isArray(orden) &&
      orden.length === INICIAL.length &&
      INICIAL.every((id) => cuantos(orden, id) === cuantos(INICIAL, id))
    )
      return orden;
  } catch {
    // No es JSON: se empieza de nuevo, como con cualquier acomodo que no sirve.
  }
  return [...INICIAL];
}
/** El mismo acomodo, con dos lugares cambiados entre sí.
 * @type {(orden: readonly number[], i: number, j: number) => number[]} */
export const cambia = (orden, i, j) =>
  orden.with(i, orden[j]).with(j, orden[i]);
