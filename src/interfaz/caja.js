// La caja de Tesoros: doce lugares para mirar, girar y acomodar (ADR 0021).
// En qué paso va lo dice el camino, para que «atrás» deshaga uno a la vez.
import { cambia, HUECO } from "./acomodo.js";
import { arrastre } from "./arrastre.js";
import { guardaCaja, recuerdaCaja } from "./guardado.js";
import { comoSeLeen } from "./opciones.js";
import { pieza } from "./pieza.js";
/** @import { Armado } from "../piezas/catalogo.js" */
/** @import { Camino, Pantalla } from "./camino.js" */

/**
 * @typedef {object} Ejemplar
 * @property {string} clave   cambia si se ve distinto
 * @property {string} nombre
 * @property {Armado} armado
 * @property {boolean} propio
 *
 * @typedef {object} Retratos  quién dibuja los trompos. Cada `pinta` responde
 *   si pudo: sin contexto WebGL hay que volver a intentar
 * @property {Ejemplar[]} ejemplares  por número: el 0 es el tuyo
 * @property {(id: number, lienzo: HTMLCanvasElement) => boolean} foto
 * @property {(id: number, lienzo: HTMLCanvasElement, giro: number) => boolean} deCerca
 * @property {() => void} libera
 */

// Lado de cada foto (px): tres veces lo que mide en un teléfono.
const FOTO = 256;
const MIA = ["tesoros", "pieza", "acomoda"];
const TEMPORAL = "Acomodo temporal";

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** @type {(retrata: () => Retratos, va: Camino) => { pon: (p: Pantalla) => boolean, abierta: () => boolean }} */
export function caja(retrata, va) {
  const joyero = /** @type {HTMLDialogElement} */ ($("joyero"));
  const panel = $("lugares");
  const aviso = $("pista");
  let pista = aviso.textContent;
  /** @type {Pantalla} */
  let pantalla = "inicio";
  /** @type {Retratos | null} */
  let retratos = null;
  /** @type {number[]} */
  let orden = [];
  /** El lugar que se abrió o se está moviendo. */
  let tomado = 0;
  /** Una por ejemplar. @type {HTMLCanvasElement[]} */
  const fotos = [];
  /** Las que faltan de pintar. @type {number[]} */
  let faltan = [];

  const lugares = recuerdaCaja().map((_, i) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.addEventListener("click", () => toca(i));
    return boton;
  });
  panel.append(...lugares);
  const deCerca = pieza(() => {
    if (pantalla === "pieza") va.cierra();
  });

  function acomoda() {
    const eligiendo = pantalla === "acomoda";
    lugares.forEach((boton, i) => {
      const id = orden[i];
      const nombre = retratos?.ejemplares[id]?.nombre ?? "Hueco";
      boton.ariaLabel = `${nombre}, lugar ${i + 1}`;
      boton.ariaPressed = eligiendo && i === tomado ? "true" : null;
      // Un hueco solo sirve de destino.
      boton.disabled = id === HUECO && !eligiendo;
      if (id === HUECO) boton.replaceChildren();
      else if (boton.firstChild !== fotos[id]) boton.replaceChildren(fotos[id]);
    });
    const quien = retratos?.ejemplares[orden[tomado]]?.nombre;
    aviso.textContent = eligiendo
      ? `Elige dónde colocar ${quien} · Volver cancela`
      : pista;
  }
  /** @type {(i: number, j: number) => void} */
  function mueve(i, j) {
    if (i === j) return;
    orden = cambia(orden, i, j);
    tomado = j;
    if (!guardaCaja(orden)) pista = TEMPORAL;
    acomoda();
    lugares[j].focus();
  }
  /** @type {(i: number) => void} */
  function toca(i) {
    if (pantalla === "acomoda") {
      mueve(tomado, i);
      va.cierra();
    } else if (orden[i] !== HUECO) {
      tomado = i;
      va.abre("pieza");
    }
  }
  /** Una foto por cuadro: abrir no espera a que estén las ocho. */
  function cuadro() {
    const r = retratos;
    if (!r) return;
    requestAnimationFrame(cuadro);
    if (pantalla === "pieza")
      deCerca.pinta((lienzo, giro) => r.deCerca(orden[tomado], lienzo, giro));
    else if (faltan.length && r.foto(faltan[0], fotos[faltan[0]]))
      faltan.shift();
    joyero.ariaBusy = String(faltan.length > 0);
  }
  function abre() {
    const r = (retratos = retrata());
    orden = recuerdaCaja();
    r.ejemplares.forEach(({ clave }, id) => {
      fotos[id] ??= document.createElement("canvas");
      if (fotos[id].dataset.clave === clave) return;
      // Cambiarle el tamaño también la borra.
      fotos[id].width = fotos[id].height = FOTO;
      fotos[id].dataset.clave = clave;
      if (!faltan.includes(id)) faltan.push(id);
    });
    joyero.ariaBusy = String(faltan.length > 0);
    joyero.showModal();
    // Primero se ve la caja; en el cuadro que sigue empiezan las fotos.
    requestAnimationFrame(() => requestAnimationFrame(cuadro));
  }

  $("volver").addEventListener("click", va.cierra);
  $("guardar").addEventListener("click", va.cierra);
  $("acomodar").addEventListener("click", () => va.cambia("acomoda"));
  // Escape, o el «atrás» de Android, que cierra el diálogo antes de llegar al
  // historial: el camino se empareja.
  joyero.addEventListener("cancel", (e) => {
    if (pantalla !== "acomoda") return;
    e.preventDefault();
    va.cierra();
  });
  joyero.addEventListener("close", () => {
    // Si ya se volvió a abrir, este aviso llegó tarde.
    if (!joyero.open && MIA.includes(pantalla)) va.inicio();
  });
  arrastre(panel, {
    puede: (b) => pantalla === "tesoros" && b.firstChild !== null,
    suelta(boton, destino) {
      const j = lugares.findIndex((b) => b.contains(destino));
      if (j >= 0) mueve(lugares.indexOf(/** @type {any} */ (boton)), j);
    },
  });

  return {
    abierta: () => joyero.open,
    /** → si esa pantalla es de la caja. */
    pon(p) {
      const antes = pantalla;
      pantalla = p;
      if (p !== "pieza") deCerca.cierra();
      if (!MIA.includes(p)) {
        joyero.close();
        retratos?.libera();
        retratos = null;
        return false;
      }
      if (!retratos) abre();
      acomoda();
      // Al escoger o cancelar, el foco se queda con el trompo que se movía.
      if (antes === "acomoda" || p === "acomoda") lugares[tomado].focus();
      const quien = retratos?.ejemplares[orden[tomado]];
      if (p === "pieza" && quien) deCerca.abre(quien, comoSeLeen(quien.armado));
      return true;
    },
  };
}
