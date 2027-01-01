// Quien pinta los trompos de la caja sin trabar la pantalla: a ratos cortos,
// un paso a la vez, aunque la caja siga cerrada.
import { pinturaChica, pinturaFina } from "./modelo.js";
/** @import { Object3D, Texture } from "three" */
/** @import { Pinta } from "../piezas/pinta.js" */
/** @import { Pintura } from "./modelo.js" */

// Lo que se pinta por cuadro (ms): de reserva, y si alguien está esperando.
const RATO = { reserva: 2, espera: 7 };

/**
 * @param {(Texture | Object3D)[]} otras  lo demás que hay que tener listo
 * @param {(que: Texture | Object3D) => void} sube  a la tarjeta de video
 */
export function pinturero(otras, sube) {
  /** Las ya pintadas, por la clave con que se encargaron. @type {Map<string, Pintura>} */
  const pieles = new Map();
  /** @type {{ clave: string, pinta: Pinta }[]} */
  let encargos = [];
  /** @type {Generator<void> | null} */
  let va = null;
  /** La completa del que se mira. @type {Generator<void> | null} */
  let pedido = null;
  /** @type {Texture[]} */
  let fina = [];
  function* prepara() {
    for (const t of otras) {
      sube(t);
      yield;
    }
  }
  /** @type {(clave: string, p: Pinta) => Generator<void>} */
  function* chica(clave, p) {
    const piel = yield* pinturaChica(p);
    yield;
    sube(piel.quieto);
    pieles.set(clave, piel);
  }
  /** @type {(p: Pinta, lista: (quieto: Texture, bulto: Texture) => void) => Generator<void>} */
  function* deCerca(p, lista) {
    const dos = yield* pinturaFina(p);
    fina = dos;
    for (const t of dos) {
      sube(t);
      yield;
    }
    lista(dos[0], dos[1]);
  }
  va = prepara();
  /** Un paso. → si hubo algo que hacer. */
  function paso() {
    if (!va && encargos.length) {
      const [{ clave, pinta }, ...resto] = encargos;
      encargos = resto;
      va = chica(clave, pinta);
    }
    if (va) {
      if (va.next().done) va = null;
      return true;
    }
    if (!pedido) return false;
    if (pedido.next().done) pedido = null;
    return true;
  }

  return {
    pieles,
    /** @type {(clave: string, pinta: Pinta) => void} */
    encarga(clave, pinta) {
      if (pieles.has(clave) || encargos.some((e) => e.clave === clave)) return;
      encargos.push({ clave, pinta });
    },
    /** Un rato por cuadro. → si le queda trabajo.
     * @type {(espera: boolean, ahora?: () => number) => boolean} */
    pinta(espera, ahora = () => performance.now()) {
      const hasta = ahora() + (espera ? RATO.espera : RATO.reserva);
      let hubo = true;
      while (hubo && ahora() < hasta) hubo = paso();
      return hubo;
    },
    /** Pinta completa la de uno y avisa. @type {(p: Pinta, lista: (quieto: Texture, bulto: Texture) => void) => void} */
    afina(p, lista) {
      pedido = deCerca(p, lista);
    },
    hayFina: () => !pedido && fina.length > 0,
    /** Suelta la completa, que ya nadie debe traer puesta. */
    olvida() {
      pedido = null;
      for (const t of fina) t.dispose();
      fina = [];
    },
  };
}
