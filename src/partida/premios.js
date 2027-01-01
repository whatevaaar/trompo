// Qué cambió de manos al acabar la partida (ADR 0034), para enseñarlo ya cobrado.
// No cobra nada: compara la colección de antes con la que se guardó.
import { busca } from "../piezas/coleccion.js";
import { ROTA } from "../piezas/estados.js";
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Coleccion, Ejemplar } from "../piezas/coleccion.js" */
/** @import { Piezas } from "./dano.js" */

/**
 * @typedef {object} Premio
 * @property {"ganas" | "pierdes" | "regalo"} como
 * @property {Ejemplar} pieza  como quedó
 * @property {boolean} cabe    si no, hay que escoger cuál se va
 *
 * @typedef {object} Cambio
 * @property {Premio[]} premios  primero lo apostado y luego el regalo
 * @property {Lugar[]} rotas     las tuyas que se rompieron y te quitaste
 */
/** `mias`: cómo acabó cada una de las tuyas. De a mentís no importa.
 * @type {(antes: Coleccion, ya: { coleccion: Coleccion, regalo?: string }, mias: Piezas) => Cambio} */
export function loQueCambio(antes, { coleccion: c, regalo }, mias) {
  const todas = [...c.ganadas, ...c.espera];
  /** @type {(como: "ganas" | "regalo", id?: string) => Premio[]} */
  const llega = (como, id) =>
    todas
      .filter((e) => e.id === id)
      .map((pieza) => ({ como, pieza, cabe: !c.espera.includes(pieza) }));
  /** @type {Premio[]} */
  const apostado = [];
  /** @type {Lugar[]} */
  const rotas = [];
  if (antes.reta) {
    const mia = busca(antes, antes.reta.mia);
    if (mia && !busca(c, mia.id))
      apostado.push({
        como: "pierdes",
        pieza: { ...mia, estado: mias[mia.lugar] },
        cabe: true,
      });
    else apostado.push(...llega("ganas", `g${antes.sigue}`));
    for (const id of Object.values(antes.puestas)) {
      const e = busca(c, id);
      if (e?.estado === ROTA) rotas.push(e.lugar);
    }
  }
  return { premios: [...apostado, ...llega("regalo", regalo)], rotas };
}
