// El taller (ADR 0031): reparar una ganada cuesta otras ganadas del mismo
// lugar, que se gastan. Siempre queda sana.
import { acomoda, busca, estaPuesta, no, si } from "../piezas/coleccion.js";
import { ESTADOS, ROTA } from "../piezas/estados.js";
/** @import { Coleccion, Ejemplar, Motivo, Resultado } from "../piezas/coleccion.js" */

/** Cuántas piezas cuesta, según cómo está.
 * @type {Record<string, number>} */
export const PRECIO = { marcada: 1, rajada: 2, rota: 3 };
/** Una sana no cuesta: no se repara. @type {(e: Ejemplar) => number} */
export const precio = (e) => PRECIO[ESTADOS[e.estado]] ?? 0;

/** Por qué esa pieza no sirve para pagar la otra; null si sirve.
 * @type {(c: Coleccion, e: Ejemplar, pago: Ejemplar | undefined) => Motivo | null} */
function pega(c, e, pago) {
  if (!pago) return "no-existe";
  if (pago.inicial) return "inicial";
  if (pago.id === e.id) return "se-paga-sola";
  if (pago.lugar !== e.lugar) return "otro-lugar";
  if (pago.estado === ROTA) return "rota";
  return estaPuesta(c, pago.id) ? "puesta" : null;
}
/** Las que sirven para pagar esa reparación.
 * @type {(c: Coleccion, id: string) => Ejemplar[]} */
export function pagos(c, id) {
  const e = busca(c, id);
  return e ? c.ganadas.filter((p) => !pega(c, e, p)) : [];
}

/** Repara una pieza con las que digas. Si eso abre lugar, entra la que esperaba.
 * @type {(c: Coleccion, id: string, pago: string[]) => Resultado} */
export function repara(c, id, pago) {
  if (c.reta) return no("hay-reta");
  const e = busca(c, id);
  if (!e) return no("no-existe");
  if (e.inicial) return no("inicial");
  if (e.estado === 0) return no("sana");
  if (new Set(pago).size !== pago.length) return no("pago-repetido");
  if (pago.length !== precio(e)) return no("precio");
  for (const p of pago) {
    const motivo = pega(c, e, busca(c, p));
    if (motivo) return no(motivo);
  }
  const ganadas = c.ganadas
    .filter((g) => !pago.includes(g.id))
    .map((g) => (g.id === id ? { ...g, estado: 0 } : g));
  return si(acomoda({ ...c, ganadas }));
}
