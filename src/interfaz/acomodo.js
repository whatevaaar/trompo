const INICIO = [0, 1, -1, -1, 2, 3, 4, -1, 5, 6, 7, -1];
/** @param {string|null} valor */
export function acomodo(valor) {
  try {
    const a = JSON.parse(valor ?? "null");
    if (
      Array.isArray(a) &&
      JSON.stringify([...a].sort()) === JSON.stringify([...INICIO].sort())
    )
      return /** @type {number[]} */ (a);
  } catch {}
  return [...INICIO];
}
