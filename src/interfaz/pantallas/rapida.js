// La partida rápida (ADR 0041): los trompos parados en el ruedo de verdad; se pone y
// se quita un rival, los cerillos dicen qué tan bravos y las estampas, dónde.
import { lista } from "../../base/num.js";
import { ESCENARIOS } from "../../piezas/escenarios.js";
import { seLlaman } from "../armario.js";
import { avisoDe } from "../dichos.js";
import { $, escribe, nodo } from "../pagina.js";
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @import { Rapida } from "../../piezas/juego.js" */

const SVG = "http://www.w3.org/2000/svg";
const BRAVOS = [
  ["novato", "Tranquilos"],
  ["aprendiz", "Picados"],
  ["experto", "Bravos"],
];
const SOLO_UNO = "aquí solo cabe uno";
/** @type {() => SVGElement} */
function cerillo() {
  const [svg, use] = ["svg", "use"].map((n) =>
    document.createElementNS(SVG, n),
  );
  svg.setAttribute("viewBox", "3 5 10 25");
  use.setAttribute("href", "#cerillo");
  svg.append(use);
  return svg;
}
/** Una cosa que se escoge: su dibujo y su letrero.
 * @type {(grupo: string, valor: string, dice: string, ...dibujo: (Node | string)[]) => HTMLElement} */
function opcion(grupo, valor, dice, ...dibujo) {
  const o = nodo("input", "");
  Object.assign(o, { type: "radio", name: grupo, value: valor });
  return nodo(
    "label",
    "opcion",
    o,
    nodo("span", "dibujo", ...dibujo),
    nodo("b", "", dice),
  );
}

/** @param {{ cambia: (r: Partial<Rapida>) => void, otro: () => void, sePuedeDos: (donde: Escenario) => boolean, estampa: (donde: Escenario) => string }} on */
export function rapida({ cambia, otro, sePuedeDos, estampa }) {
  const [bravos, lugares] = [$("bravos"), $("lugares-rapida")];
  const rival = $("otro-rival");
  let enemigos = 1;
  bravos.append(
    ...BRAVOS.map(([id, dice], i) =>
      opcion("nivel", id, dice, ...lista(i + 1, cerillo)),
    ),
  );
  const ids = /** @type {Escenario[]} */ (Object.keys(ESCENARIOS));
  lugares.append(
    ...ids.map((id) => {
      const im = nodo("img", "");
      Object.assign(im, { src: estampa(id), alt: "" });
      const suya = opcion("donde", id, ESCENARIOS[id].nombre, im);
      if (!sePuedeDos(id)) suya.append(nodo("u", "", "1"));
      return suya;
    }),
  );
  $("rapida").addEventListener("change", ({ target }) => {
    const { name, value } = /** @type {HTMLInputElement} */ (target);
    cambia({ [name]: value });
  });
  rival.addEventListener("click", () =>
    cambia({ enemigos: enemigos > 1 ? 1 : 2 }),
  );
  $("cambia-rapida").addEventListener("click", otro);
  return {
    /** `contra`: quiénes te tocan. `varios`: si tienes otro trompo.
     * `cuerpo`: el que traes puesto.
     * @type {(r: Rapida, contra: string[], varios: boolean, cuerpo: string) => void} */
    pinta(r, contra, varios, cuerpo) {
      enemigos = contra.length;
      for (const o of $("rapida").querySelectorAll("input"))
        o.checked = o.value === (o.name === "nivel" ? r.nivel : r.donde);
      const caben = sePuedeDos(r.donde);
      const dos = enemigos > 1;
      const contraQuien = `Contra ${seLlaman(contra)}`;
      escribe(
        $("contra"),
        caben ? contraQuien : `${contraQuien} · ${SOLO_UNO}`,
      );
      const { dice, ojo } = avisoDe(r.donde, cuerpo);
      escribe($("aviso-rapida"), dice);
      $("aviso-rapida").classList.toggle("ojo", ojo);
      rival.hidden = !caben;
      rival.classList.toggle("quita", dos);
      escribe(rival, dos ? "×" : "+ Otro");
      rival.ariaLabel = dos ? "Quitar a uno" : "Poner otro rival";
      $("cambia-rapida").hidden = !varios;
    },
  };
}
