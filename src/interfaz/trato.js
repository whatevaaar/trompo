// El trato (ADR 0034): de a devis, qué pieza te pide él y cuál le pides tú. Se
// cierra sin costo hasta que le entras.
import { LUGARES } from "../piezas/catalogo.js";
import { VECINOS } from "../piezas/trofeos.js";
import { comoSeLee } from "./opciones.js";
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Ejemplar } from "../piezas/coleccion.js" */

/** Dibuja una pieza en ese lienzo. @typedef {(c: HTMLCanvasElement, e: Ejemplar) => void} Foto */
/** @typedef {(e: Ejemplar) => string} Estado  «punta rajada» */
/** @typedef {{ vecino: string, mia: Ejemplar, suyas: Record<Lugar, Ejemplar> }} Trato */

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** «cuerpo alto», «punta rajada de clavo». @type {(e: Ejemplar, estado: Estado) => string} */
export const comoEs = (e, estado) => {
  const modelo = comoSeLee(e.lugar, e.modelo);
  return e.estado ? `${estado(e)} (${modelo})` : `${e.lugar} ${modelo}`;
};

/** Una pieza que se puede escoger: su foto y cómo es.
 * @type {(grupo: string, e: Ejemplar, dice: string, foto: Foto) => HTMLLabelElement} */
export function ficha(grupo, e, dice, foto) {
  const caja = document.createElement("label");
  caja.className = "pieza";
  const o = document.createElement("input");
  Object.assign(o, { type: "radio", name: grupo, value: e.id });
  const lienzo = document.createElement("canvas");
  const pie = document.createElement("span");
  pie.textContent = dice;
  caja.append(o, lienzo, pie);
  foto(lienzo, e);
  return caja;
}

/** @param {{ foto: Foto, estado: Estado, acaba: (quiero: Lugar | null) => void }} on
 *   `acaba`: la que le pediste; nada, si te echaste para atrás */
export function trato({ foto, estado, acaba }) {
  const caja = /** @type {HTMLDialogElement} */ ($("trato"));
  const entra = $("le-entro");
  /** @type {Lugar | null} */
  let quiero = null;
  const marca = () => {
    entra.ariaDisabled = String(!quiero);
  };
  $("suyas").addEventListener("change", ({ target }) => {
    quiero = /** @type {Lugar} */ (
      /** @type {HTMLInputElement} */ (target).value
    );
    marca();
  });
  entra.addEventListener("click", (e) => {
    if (quiero) return;
    // Falta escoger: que se vea qué.
    e.preventDefault();
    $("suyas").querySelector("input")?.focus();
  });
  caja.addEventListener("close", () =>
    acaba(caja.returnValue === "entra" ? quiero : null),
  );
  return {
    abierto: () => caja.open,
    cierra() {
      if (caja.open) caja.close("");
    },
    /** @type {(t: Trato) => void} */
    abre({ vecino, mia, suyas }) {
      const quien = VECINOS[vecino];
      quiero = null;
      marca();
      $("trato-pide").textContent = `${quien} quiere tu ${comoEs(mia, estado)}`;
      foto(/** @type {HTMLCanvasElement} */ ($("trato-mia")), mia);
      $("suyas").replaceChildren(
        $("trato-escoge"),
        ...LUGARES.map((l) =>
          ficha("suya", { ...suyas[l], id: l }, comoEs(suyas[l], estado), foto),
        ),
      );
      caja.returnValue = "";
      caja.showModal();
      $("trato-titulo").focus();
    },
  };
}
