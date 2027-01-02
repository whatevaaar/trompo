// Lo que se sube a la tarjeta de video a ratos, ya con el menú a la vista: el cajón del
// taller, para que abrirlo no trabe, y lo que sale de golpe a media pelea.
import { texturas } from "./sitio.js";
/** @import { Object3D, Texture } from "three" */
/** @import { Cerillera } from "./cerillera/cerillera.js" */
/** @import { Efectos } from "./efectos.js" */
/** @import { Marcas } from "./marcas.js" */

// Lo que se hace por cuadro (ms).
const RATO = 5;

/**
 * @param {object} on
 * @param {Cerillera} on.menu
 * @param {Marcas} on.marca
 * @param {Pick<Efectos, "prepara">} on.deja
 * @param {(t: Texture) => void} on.sube
 * @param {(o: Object3D) => void} on.compila
 * @param {(o: Object3D) => void} on.ensaya  lo dibuja donde nadie lo ve
 */
export function carga({ menu, marca, deja, sube, compila, ensaya }) {
  function* cajon() {
    while (menu.arma()) yield;
    for (const t of texturas([menu.cajon])) {
      yield;
      sube(t);
    }
    yield;
    compila(menu.cajon);
  }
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
  /** En orden. El cajón espera a bajar (ADR 0041), y lo de la pelea no depende de él. */
  let obras = [
    { puede: menu.hayCajon, pasos: cajon() },
    { puede: () => true, pasos: pelea() },
  ];
  const sigue = () => obras.find((o) => o.puede());
  let visto = false;
  /** Un rato de eso. → si falta algo que ya se puede hacer. */
  return () => {
    // El primer cuadro sale solo: es el que se está esperando.
    const hasta = visto ? performance.now() + RATO : 0;
    if (!visto) void menu.trae().catch(() => {});
    visto = true;
    let va = sigue();
    while (va && performance.now() < hasta) {
      const esta = va;
      if (esta.pasos.next().done) obras = obras.filter((o) => o !== esta);
      va = sigue();
    }
    return !!va;
  };
}
