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
  /** Si se puede escribir. Lo de una versión futura, no. */
  let abierto = true;
  /** Lo que se sabe que hay en el aparato. @type {string | null} */
  let puesto = null;
  /** Lo de la memoria todavía no está en el aparato. */
  let debe = false;
  /** @type {Aviso} */
  let aviso = null;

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
  /** Guarda, si se puede y nadie más escribió mientras tanto.
   * @type {(j: Juego) => boolean} */
  function guarda(j) {
    const texto = escribe(j);
    if (!abierto || !deja(LLAVES.juego, texto)) return false;
    puesto = texto;
    return true;
  }
  /** De lo de antes. @type {() => Juego} */
  function mudado() {
    const v = viejo();
    if (esDeDespues(v)) {
      abierto = false;
      aviso = "futuro";
    } else aviso = v.jugo ? "mudado" : "nuevo";
    return muda(v, semilla);
  }
  /** Lo que dice el aparato. @type {(texto: string | null) => Juego} */
  function entiende(texto) {
    if (texto === null) return mudado();
    if (esFuturo(texto)) {
      abierto = false;
      aviso = "futuro";
      return muda(viejo(), semilla);
    }
    const leido = lee(texto, semilla);
    if (leido && !leido.rescatado) return leido.juego;
    // Antes de escribir encima, se aparta tal como estaba.
    if (!deja(LLAVES.roto, texto)) abierto = false;
    const j = leido?.juego ?? mudado();
    aviso = aviso === "futuro" ? aviso : "rescatado";
    return j;
  }

  /** @type {Juego} */
  let juego;
  try {
    puesto = toma(LLAVES.juego);
    juego = recoge(entiende(puesto), toma(LLAVES.coleccion));
  } catch {
    // Ni leer se puede.
    abierto = false;
    juego = muda(
      { ficha: null, coleccion: null, jugo: false, acomodo: [] },
      semilla,
    );
  }
  debe = !guarda(juego);
  if (debe && aviso !== "futuro") aviso = "sin-lugar";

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
