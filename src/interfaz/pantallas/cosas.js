// Una cosa que se gana, se arriesga o se pierde, como calcomanía con su letrero
// (ADR 0041): la foto de la pieza, la estampa del vecino, el trompo o el bote.
import { nodo } from "../pagina.js";
/** @import { Da } from "../dichos.js" */
/** @import { Foto } from "../pagina.js" */

const SVG = "http://www.w3.org/2000/svg";
/** El bote de pintura, del color que se gana. @type {(cual: string) => SVGElement} */
export function bote(cual) {
  const [svg, use] = ["svg", "use"].map((n) =>
    document.createElementNS(SVG, n),
  );
  svg.setAttribute("viewBox", "0 0 60 64");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("bote", `de-${cual}`);
  use.setAttribute("href", "#bote");
  svg.append(use);
  return svg;
}
/** Su dibujo. La foto se pide aparte: el lienzo tiene que estar a la vista.
 * @type {(da: Da) => { de: HTMLCanvasElement | SVGElement, pide: (foto: Foto) => void }} */
export function dibujo(da) {
  if (da.que === "pintura") return { de: bote(da.cual), pide() {} };
  const lienzo = nodo("canvas", da.que === "estampa" ? "timbre" : "recorte");
  return {
    de: lienzo,
    pide(foto) {
      if (da.que === "pieza") foto(lienzo, { pieza: da.pieza });
      else if (da.que === "trompo") foto(lienzo, { trompo: da });
      else foto(lienzo, { vecino: da.vecino, es: da.es });
    },
  };
}
/** Una hilera de cosas, cada una con lo que dice abajo. Si no cambió, se queda como
 * está. @type {(en: HTMLElement, cosas: { da: Da, dice: string, clase?: string }[], foto: Foto) => void} */
export function pon(en, cosas, foto) {
  const clave = JSON.stringify(cosas);
  if (en.dataset.trae === clave) return;
  en.dataset.trae = clave;
  const hechas = cosas.map(({ da, dice, clase = "" }) => {
    const d = dibujo(da);
    return { ...d, li: nodo("li", clase, d.de, nodo("span", "", dice)) };
  });
  en.replaceChildren(...hechas.map((h) => h.li));
  for (const h of hechas) h.pide(foto);
}
