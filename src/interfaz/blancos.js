// Lo que se toca del menú: botones y opciones de verdad, sin dibujo, encima de
// las cosas que se ven. Así los encuentran el dedo, el teclado y el lector de
// pantalla (ADR 0025).
import { entre } from "../base/num.js";
import { GRUPOS } from "./opciones.js";
/** @import { Bolita, Devis } from "../piezas/trofeos.js" */
/** @import { Eleccion, Grupo } from "./opciones.js" */

// Lo mínimo que se toca con el dedo (px).
const DEDO = 46;

/** @typedef {{ x: number, y: number, w: number, h: number }} Marco */
/** Del tamaño de un dedo por lo menos, y dentro de la pantalla.
 * @type {(m: Marco, ancho: number, alto: number) => Marco} */
export function aDedo({ x, y, w, h }, ancho, alto) {
  /** @type {(de: number, largo: number, tope: number) => [number, number]} */
  const eje = (de, largo, tope) => {
    const falta = Math.max(0, DEDO - largo) / 2;
    const a = entre(de - falta, 0, tope - DEDO);
    return [a, entre(de + largo + falta, a + DEDO, tope)];
  };
  const [[a, c], [b, d]] = [eje(x, w, ancho), eje(y, h, alto)];
  return { x: a, y: b, w: c - a, h: d - b };
}

/** Un grupo de opciones, del que solo se oye el nombre.
 * @type {(g: Grupo, elige: Eleccion) => HTMLFieldSetElement} */
function grupo({ id, rotulo, opciones, pieza }, elige) {
  const caja = document.createElement("fieldset");
  const nombre = document.createElement("legend");
  nombre.className = "oculto";
  nombre.textContent = rotulo;
  caja.append(nombre);
  caja.id = `grupo-${id}`;
  for (const [value, texto, aviso] of opciones) {
    const o = document.createElement("input");
    Object.assign(o, { type: "radio", name: id, value, ariaLabel: texto });
    o.id = `${id}-${value}`;
    o.className = "blanco";
    o.dataset.de = `${id}:${value}`;
    o.checked = value === elige.de(id);
    if (pieza) o.dataset.corre = "";
    caja.append(o);
    if (!aviso) continue;
    // Se ve pintado en la caja; aquí es para quien lo oye.
    const dice = document.createElement("span");
    Object.assign(dice, {
      id: `${o.id}-aviso`,
      className: "oculto",
      textContent: aviso,
    });
    o.setAttribute("aria-describedby", dice.id);
    caja.append(dice);
  }
  return caja;
}

/** Pone las opciones en su pantalla. La cuerda no: es una sola cosa, y tocarla la
 * cambia de mano. @type {(elige: Eleccion) => void} */
export function llena(elige) {
  for (const [pantalla, grupos] of Object.entries(GRUPOS))
    document
      .querySelector(`#${pantalla} .grupos`)
      ?.replaceWith(
        ...grupos.filter((g) => g.id !== "mano").map((g) => grupo(g, elige)),
      );
}

/** La reta como está escogida: lo que no se puede, apagado, y por qué. Con una
 * pendiente nada se mueve.
 * @type {(elige: Eleccion, devis: Devis, bolita: Bolita) => void} */
export function marcaReta(elige, devis, bolita) {
  const { espera } = devis;
  /** @type {Record<string, string>} */
  const falta = {
    devis: devis.hay ? devis.falta : "",
    bolita: bolita.hay ? bolita.falta : "",
  };
  for (const { id } of GRUPOS.reta) {
    const caja = /** @type {HTMLFieldSetElement} */ (
      document.getElementById(`grupo-${id}`)
    );
    if (id === "va") caja.hidden = !bolita.hay;
    for (const o of caja.querySelectorAll("input")) {
      o.checked = o.value === elige.de(id);
      o.ariaDisabled = String(!!espera || !!falta[o.value]);
    }
  }
  const dice = /** @type {HTMLElement} */ (
    document.getElementById("reta-dice")
  );
  const texto = espera
    ? `Te espera ${espera}`
    : Object.values(falta).filter(Boolean).join(". ");
  if (dice.textContent !== texto) dice.textContent = texto;
}

/** Los tiene encima de lo suyo. → lo que hay que llamar en cada cuadro.
 * @type {(marco: (clave: string) => Marco | null) => () => void} */
export function blancos(marco) {
  // Los que haya ahora: las ganadas van y vienen.
  const todos = /** @type {HTMLCollectionOf<HTMLElement>} */ (
    document.getElementsByClassName("blanco")
  );
  /** @type {WeakMap<HTMLElement, string>} */
  const puestos = new Map();
  const menu = /** @type {HTMLElement} */ (document.getElementById("menu"));
  return () => {
    // Lo que de verdad se ve: sin la barra del navegador.
    const { clientWidth: ancho, clientHeight: alto } = menu;
    for (const b of todos) {
      // Los de otra pantalla no están: ni se miden.
      if (b.parentElement?.closest("[hidden]")) continue;
      const m = marco(b.dataset.de ?? b.id);
      const r = m && aDedo(m, ancho, alto);
      // La que queda fuera de su hilera no se toca, pero sí se alcanza con el
      // teclado: entonces la hilera corre hasta ella.
      if ("corre" in b.dataset) b.classList.toggle("oculto", !r);
      else b.hidden = !r;
      if (!r) {
        if (puestos.delete(b)) b.style.width = b.style.height = "";
        continue;
      }
      const [x, y, w, h] = [r.x, r.y, r.w, r.h].map(
        (v) => `${Math.round(v)}px`,
      );
      const donde = `${x} ${y} ${w} ${h}`;
      if (puestos.get(b) === donde) continue;
      puestos.set(b, donde);
      b.style.translate = `${x} ${y}`;
      b.style.width = w;
      b.style.height = h;
    }
  };
}
