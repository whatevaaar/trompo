// Dónde queda el juego en este aparato, versión 2 (ADR 0039). Otra pestaña pudo
// cambiarlo, así que se vuelve a leer antes de cada acción. Lo de antes nunca se borra
// ni se toca.
import { cancelada, esDeDespues, muda, recoge } from "../piezas/mudanza.js";
import { escribe, esFuturo, lee } from "../piezas/lectura.js";
import { acomodo } from "./acomodo.js";
/** @import { Juego } from "../piezas/juego.js" */

/** Las llaves. Las de antes son el respaldo. */
export const LLAVES = {
  juego: "trompo.juego",
  // Lo último que no se entendió, tal como estaba.
  roto: "trompo.juego.roto",
  ficha: "trompo.mio",
  coleccion: "trompo.coleccion",
  caja: "trompo.tesoros.1",
};

/** @typedef {Pick<Storage, "getItem" | "setItem" | "removeItem">} Almacen */
/** @typedef {"nuevo" | "mudado" | "rescatado" | "futuro" | "sin-lugar" | null} Aviso
 *   cómo se abrió. futuro: lo guardó una versión más nueva y no se toca. sin-lugar:
 *   no hay dónde guardar y dura lo que dure la página */

/** @typedef {{ juego: Juego, aviso: Aviso, escribible: boolean }} Apertura  lo que se
 *   entendió al abrir. `escribible`: si se puede guardar encima de lo que había */

/** @type {() => Almacen | null} */
function delAparato() {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

/** Abre lo guardado; si es de antes, lo muda.
 * @param {number} semilla  para la pinta de quien empieza
 * @param {Almacen | null} almacen */
export function archivo(semilla, almacen = delAparato()) {
  /** Lo que se sabe que hay en el aparato. @type {string | null} */
  let puesto = null;

  /** @type {(llave: string) => string | null} */
  const toma = (llave) => almacen?.getItem(llave) ?? null;
  /** Escribe y vuelve a leer. Si no quedó igual, deja lo que había.
   * @type {(llave: string, texto: string) => boolean} */
  function deja(llave, texto) {
    if (!almacen) return false;
    try {
      const antes = almacen.getItem(llave);
      if (antes === texto) return true;
      almacen.setItem(llave, texto);
      if (almacen.getItem(llave) === texto) return true;
      if (antes === null) almacen.removeItem(llave);
      else almacen.setItem(llave, antes);
    } catch {
      // No cupo, o no dejan: lo que había sigue ahí.
    }
    return false;
  }
  function viejo() {
    const [ficha, coleccion, caja] = [
      toma(LLAVES.ficha),
      toma(LLAVES.coleccion),
      toma(LLAVES.caja),
    ];
    const jugo = [ficha, coleccion, caja].some((t) => t !== null);
    return { ficha, coleccion, jugo, acomodo: acomodo(caja) };
  }
  /** De lo de antes. Si es de una versión futura, se juega pero no se guarda.
   * @type {() => Apertura} */
  function mudado() {
    const v = viejo();
    const juego = muda(v, semilla);
    if (esDeDespues(v)) return { juego, aviso: "futuro", escribible: false };
    return { juego, aviso: v.jugo ? "mudado" : "nuevo", escribible: true };
  }
  /** Lo que dice el aparato. @type {(texto: string | null) => Apertura} */
  function entiende(texto) {
    if (texto === null) return mudado();
    if (esFuturo(texto))
      return {
        juego: muda(viejo(), semilla),
        aviso: "futuro",
        escribible: false,
      };
    const leido = lee(texto, semilla);
    if (leido && !leido.rescatado)
      return { juego: leido.juego, aviso: null, escribible: true };
    // Antes de escribir encima, se aparta tal como estaba.
    const apartado = deja(LLAVES.roto, texto);
    if (leido)
      return {
        juego: leido.juego,
        aviso: "rescatado",
        escribible: apartado,
      };
    const de = mudado();
    return {
      juego: de.juego,
      aviso: de.aviso === "futuro" ? "futuro" : "rescatado",
      escribible: apartado && de.escribible,
    };
  }
  /** @type {() => Apertura} */
  function abre() {
    try {
      puesto = toma(LLAVES.juego);
      const de = entiende(puesto);
      return { ...de, juego: recoge(de.juego, toma(LLAVES.coleccion)) };
    } catch {
      // Ni leer se puede.
      const nada = { ficha: null, coleccion: null, jugo: false, acomodo: [] };
      return {
        juego: muda(nada, semilla),
        aviso: "sin-lugar",
        escribible: false,
      };
    }
  }

  const apertura = abre();
  let { juego } = apertura;
  /** Si se puede escribir. Lo de una versión futura, no. */
  let abierto = apertura.escribible;
  /** Guarda, si se puede y nadie más escribió mientras tanto.
   * @type {(j: Juego) => boolean} */
  function guarda(j) {
    const texto = escribe(j);
    if (!abierto || !deja(LLAVES.juego, texto)) return false;
    puesto = texto;
    return true;
  }
  /** Lo de la memoria todavía no está en el aparato. */
  let debe = !guarda(juego);
  // Lo de una versión futura tampoco se guarda, pero no es por falta de lugar.
  const sinLugar = debe && apertura.aviso !== "futuro";
  /** @type {Aviso} */
  let aviso = sinLugar ? "sin-lugar" : apertura.aviso;

  /** Lo último, aunque lo haya guardado otra pestaña. */
  function actual() {
    if (!abierto) return juego;
    try {
      const texto = toma(LLAVES.juego);
      // Nadie más escribió, o lo borraron: vale lo de aquí.
      if (texto === puesto || texto === null) return juego;
      // Lo de aquí no se pudo guardar y otra pestaña ya guardó lo suyo: no se pisa.
      if (debe) {
        abierto = false;
        return juego;
      }
      if (esFuturo(texto)) {
        abierto = false;
        aviso = "futuro";
        return juego;
      }
      const leido = lee(texto, semilla);
      if (leido && !leido.rescatado) {
        puesto = texto;
        juego = leido.juego;
      } else if (!deja(LLAVES.roto, texto)) abierto = false;
    } catch {
      abierto = false;
    }
    return juego;
  }
  return {
    juego: actual,
    aviso: () => aviso,
    /** Si ya jugaba antes de la campaña y, si dejó una apuesta a medias, con quién.
     * @returns {{ jugaba: boolean, cancelada: string }} */
    deAntes() {
      try {
        const { jugo, coleccion } = viejo();
        return { jugaba: jugo, cancelada: cancelada(coleccion) };
      } catch {
        return { jugaba: false, cancelada: "" };
      }
    },
    /** Si lo que se ve ya quedó en el aparato. */
    guardado: () => !debe,
    /** Hace algo con lo último y lo guarda. Lo que conteste la regla regresa completo;
     * `guardado` dice si quedó en el aparato o solo en la memoria.
     * @template {{ ok: true, juego: Juego } | { ok: false }} R
     * @param {(j: Juego) => R} accion */
    haz(accion) {
      const r = accion(actual());
      if (r.ok) {
        juego = r.juego;
        debe = !guarda(juego);
      }
      return { ...r, guardado: !debe };
    },
  };
}
/** @typedef {ReturnType<typeof archivo>} Archivo */
