// Lo que se toca del menú: botones y opciones de verdad, sin dibujo, encima de
// las cosas que se ven. Así los encuentran el dedo, el teclado y el lector de
// pantalla (ADR 0025).
import { entre } from "../base/num.js";
import { ROTA } from "../piezas/estados.js";
import { vecinoDe } from "../piezas/trofeos.js";
import { GRUPOS, comoSeLee } from "./opciones.js";
/** @import { Lugar } from "../piezas/catalogo.js" */
/** @import { Ejemplar } from "../piezas/coleccion.js" */
/** @import { Cajon } from "./armario.js" */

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

/** «alto, era de Paloma, rajado». @type {(e: Ejemplar, estado: (e: Ejemplar) => string) => string} */
export function seOye(e, estado) {
  const de = vecinoDe(e);
  const partes = [comoSeLee(e.modelo), de ? `era de ${de}` : "ganada"];
  if (e.estado) partes.push(estado(e));
  return partes.join(", ");
}
/** El botón u opción de una pieza. La rota no se pone: solo se toca.
 * @type {(lugar: Lugar, valor: string, dice: string, rota: boolean) => HTMLInputElement | HTMLButtonElement} */
function blanco(lugar, valor, dice, rota) {
  const o = document.createElement(rota ? "button" : "input");
  Object.assign(o, {
    type: rota ? "button" : "radio",
    name: lugar,
    value: valor,
    id: `${lugar}-${valor}`,
    className: "blanco",
    ariaLabel: dice,
  });
  o.dataset.de = `${lugar}:${valor}`;
  o.dataset.corre = "";
  return o;
}
/** Las piezas que tienes, en su lugar del taller. Si son las mismas, no se mueven: el
 * foco se queda donde iba. @type {(c: Cajon, estado: (e: Ejemplar) => string) => void} */
export function acomoda(c, estado) {
  for (const { id, rotulo, opciones } of GRUPOS) {
    const caja = /** @type {HTMLElement} */ (
      document.getElementById(`grupo-${id}`)
    );
    const suyas = c.ganadas.filter((e) => e.lugar === id);
    const clave = JSON.stringify(suyas);
    if (caja.dataset.trae !== clave) {
      caja.dataset.trae = clave;
      const nombre = document.createElement("legend");
      nombre.className = "oculto";
      nombre.textContent = rotulo;
      caja.replaceChildren(
        nombre,
        ...opciones
          .filter((m) => c.iniciales[id].includes(m))
          .map((m) => blanco(id, m, `${comoSeLee(m)}, de siempre`, false)),
        ...suyas.map((e) =>
          blanco(id, e.id, seOye(e, estado), e.estado === ROTA),
        ),
      );
    }
    for (const o of caja.querySelectorAll("input"))
      o.checked = o.value === c.puestas[id];
  }
}
/** Un grupo vacío por cada lugar del trompo. */
export function llena() {
  const grupos = GRUPOS.map(({ id }) => {
    const caja = document.createElement("fieldset");
    caja.id = `grupo-${id}`;
    return caja;
  });
  document.querySelector("#taller .grupos")?.replaceWith(...grupos);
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
