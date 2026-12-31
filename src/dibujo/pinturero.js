// Quien pinta los trompos de la caja sin trabar la pantalla: a ratos cortos,
// un paso a la vez, aunque la caja siga cerrada.
import { pinturaChica, pinturaFina } from "./modelo.js";
/** @import { Object3D, Texture } from "three" */
/** @import { Pinta } from "../piezas/pinta.js" */
/** @import { Pintura } from "./modelo.js" */

// Lo que se pinta por cuadro (ms): de reserva, y si alguien está esperando.
const RATO = { reserva: 2, espera: 7 };

/**
 * @param {Pinta[]} pintas
 * @param {(Texture | Object3D)[]} otras  lo demás que hay que tener listo
 * @param {(que: Texture | Object3D) => void} sube  a la tarjeta de video
 */
export function pinturero(pintas, otras, sube) {
  /** @type {(Pintura | null)[]} */
  const pieles = pintas.map(() => null);
  function* chicas() {
    for (const t of otras) {
      sube(t);
      yield;
    }
    for (const [i, p] of pintas.entries()) {
      const piel = yield* pinturaChica(p);
      yield;
      sube(piel.quieto);
      pieles[i] = piel;
      yield;
    }
  }
  /** @type {(i: number, lista: (quieto: Texture, bulto: Texture) => void) => Generator<void>} */
  function* deCerca(i, lista) {
    const dos = yield* pinturaFina(pintas[i]);
    fina = dos;
    for (const t of dos) {
      sube(t);
      yield;
    }
    lista(dos[0], dos[1]);
  }
  const reserva = chicas();
  let acabo = false;
  /** @type {Generator<void> | null} */
  let pedido = null;
  /** @type {Texture[]} */
  let fina = [];

  return {
    pieles,
    /** Un rato por cuadro. → si le queda trabajo.
     * @type {(espera: boolean, ahora?: () => number) => boolean} */
    pinta(espera, ahora = () => performance.now()) {
      const hasta = ahora() + (espera ? RATO.espera : RATO.reserva);
      do {
        if (!acabo) acabo = !!reserva.next().done;
        else if (!pedido) return false;
        else if (pedido.next().done) pedido = null;
      } while (ahora() < hasta);
      return true;
    },
    /** Pinta completa la de uno y avisa. @type {(i: number, lista: (quieto: Texture, bulto: Texture) => void) => void} */
    afina(i, lista) {
      pedido = deCerca(i, lista);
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
