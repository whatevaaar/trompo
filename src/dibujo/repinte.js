// Repintar tu trompo sin trabar la mesa de pintura (ADR 0042): primero sale chica, que
// tarda poco, y luego la completa, cuando ya no estás escogiendo. Si en lo que sale se
// pide otra, ésta se tira.
import {
  girandoPorPasos,
  quietaPorPasos,
  relievePorPasos,
  seca,
} from "./pintura.js";
import { pinturaChica } from "./modelo.js";
import { relieve, textura } from "./lienzo.js";
/** @import { Pinta } from "../piezas/pinta.js" */
/** @import { Pintura } from "./modelo.js" */

/** Lo que se le dedica por cuadro (ms). */
const RATO = 7;
/** Cuánto se espera para la completa (ms): si sigues tocando, no estorba. */
const ESPERA = 350;
/** Que ya no siga en este cuadro. */
const LUEGO = "luego";
/** @typedef {Generator<Pintura | typeof LUEGO | void>} Pasos */

/** Las dos, una tras otra. `prisa`: ya no hay que esperar.
 * @type {(p: Pinta, prisa: () => boolean) => Pasos} */
function* pasos(p, prisa) {
  const chica = yield* pinturaChica(p);
  // Si gira mientras tanto, se ve la quieta.
  yield { ...chica, barrido: chica.quieto };
  const hasta = performance.now() + ESPERA;
  while (!prisa() && performance.now() < hasta) yield LUEGO;
  const g = yield* quietaPorPasos(p);
  yield;
  const alturas = yield* relievePorPasos(p);
  yield;
  const giro = girandoPorPasos(g, p.semilla);
  let va = giro.next();
  while (!va.done) {
    seca(va.value);
    yield;
    va = giro.next();
  }
  const barrido = textura(va.value);
  yield;
  yield {
    pinta: p,
    quieto: textura(g),
    bulto: relieve(alturas),
    barrido,
    traje: null,
  };
}

/** @param {(p: Pintura) => void} lista  ya hay una que ponerle */
export function repinte(lista) {
  /** @type {Pasos | null} */
  let va = null;
  let prisa = false;
  /** La que se pidió. */
  let clave = "";
  /** → si se puede seguir ahora mismo. */
  function paso() {
    if (!va) return false;
    const { value, done } = va.next();
    if (value && value !== LUEGO) lista(value);
    if (done) va = null;
    return !done && value !== LUEGO;
  }
  return {
    /** @type {(p: Pinta) => void} */
    pide(p) {
      const suya = JSON.stringify(p);
      if (suya === clave) return;
      clave = suya;
      prisa = false;
      va = pasos(p, () => prisa);
    },
    /** Si ésa es la que ya trae o la que viene. @type {(p: Pinta) => boolean} */
    es: (p) => JSON.stringify(p) === clave,
    /** Un rato por cuadro. */
    avanza() {
      const hasta = performance.now() + RATO;
      let falta = !!va;
      while (falta && performance.now() < hasta) falta = paso();
    },
    /** Lo que falte, de una vez. */
    acaba() {
      prisa = true;
      let falta = !!va;
      while (falta) falta = paso();
    },
    /** Lo de antes ya no vale: lo pintó alguien más. */
    olvida() {
      va = null;
      clave = "";
    },
    lista: () => !va,
  };
}
