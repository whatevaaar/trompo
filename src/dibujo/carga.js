// Lo que se sube a la tarjeta de video a ratos, ya con el menú a la vista: lo que sale
// de golpe a media pelea.
/** @import { Object3D, Texture } from "three" */
/** @import { Efectos } from "./efectos.js" */
/** @import { Marcas } from "./marcas.js" */

// Lo que se hace por cuadro (ms).
const RATO = 5;

/**
 * @param {object} on
 * @param {Marcas} on.marca
 * @param {Pick<Efectos, "prepara">} on.deja
 * @param {(t: Texture) => void} on.sube
 * @param {(o: Object3D) => void} on.ensaya  lo dibuja donde nadie lo ve
 */
export function carga({ marca, deja, sube, ensaya }) {
  /** La diana de una picada, las estacas, los gritos: si se suben cuando salen, traban
   * el cuadro en que más importa verlos. */
  function* pelea() {
    for (const t of [...marca.mapas, ...deja.prepara()]) {
      yield;
      sube(t);
    }
    yield;
    ensaya(marca.grupo);
  }
  const obra = pelea();
  let [visto, falta] = [false, true];
  /** Un rato de eso. → si falta algo. */
  return () => {
    // El primer cuadro sale solo: es el que se está esperando.
    const hasta = visto ? performance.now() + RATO : 0;
    visto = true;
    while (falta && performance.now() < hasta) falta = !obra.next().done;
    return falta;
  };
}
