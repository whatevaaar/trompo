// La cuadra (ADR 0046): la calle derecha, de arriba a abajo, y tu trompo parado en la
// casa donde vas. Los vencidos traen pegada su estampa; el que toca, en oro y más
// grande; los demás, apagados. Se toca uno para saber de él y se raspa para ir: a los
// vencidos, las veces que quieras.
import { ESCENARIOS } from "../../piezas/escenarios.js";
import { enDonde, loQueDa, quien } from "../dichos.js";
import { seLlaman } from "../armario.js";
import { $, caras, escribe, lienzos, nodo } from "../pagina.js";
import { dibujo } from "./cosas.js";
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @import { Armado } from "../../piezas/catalogo.js" */
/** @import { Pinta } from "../../piezas/pinta.js" */
/** @import { Da } from "../dichos.js" */
/** @import { Foto } from "../pagina.js" */

/**
 * @typedef {object} Cuadro
 * @property {number} n
 * @property {string[]} contra
 * @property {Escenario} donde
 * @property {"ya" | "va" | "falta"} como
 * @property {Da} da
 * @property {Extract<Da, { que: "trompo" }> | null} trae  su trompo, si todavía es suyo
 *
 * @typedef {object} Camino
 * @property {Cuadro[]} cuadros
 * @property {boolean} terminada
 * @property {number[]} van  cómo va la que quedó a medias; vacío, si no hay
 * @property {number} aMedias  cuál quedó a medias, desde 1; cero, ninguna
 * @property {{ pinta: Pinta, armado: Armado }} mio  tu trompo, como se ve
 * @property {(donde: Escenario) => string} estampa  la imagen del lugar
 */
/** Lo que se dice del cuadro escogido. @type {(c: Cuadro, q: Camino) => string} */
export function comoVa(c, { van, aMedias }) {
  const nombre = seLlaman(c.contra);
  const da = loQueDa(c.da);
  const trae = c.trae && `trae ${c.trae.nombre}`;
  if (c.n === aMedias)
    return `Te espera${c.contra.length > 1 ? "n" : ""} ${nombre}: van ${van.join(" a ")}.`;
  if (c.como === "va")
    return trae
      ? `${nombre}, ${enDonde(c.donde)}: ${trae}.`
      : `${nombre}, ${enDonde(c.donde)}. Te da${c.contra.length > 1 ? "n" : ""} ${da}.`;
  if (c.como === "falta")
    return trae
      ? `Más adelante: ${nombre} ${trae}.`
      : `Más adelante: ${nombre}. Te da${c.contra.length > 1 ? "n" : ""} ${da}.`;
  if (trae) return `${nombre} todavía ${trae}.`;
  return `Ya le ganaste a ${nombre}. ¿Otra, por gusto?`;
}
/** La casa donde vas. @type {(q: Camino) => Cuadro} */
const aqui = ({ cuadros }) =>
  cuadros.find((c) => c.como === "va") ?? cuadros[cuadros.length - 1];
/** Lo que se oye de un cuadro. @type {(c: Cuadro) => string} */
function seOye({ n, contra, donde, como, da, trae }) {
  const estado = {
    ya: "ya le ganaste",
    va: "te toca",
    falta: "todavía no",
  }[como];
  const lleva = trae ? `Trae ${trae.nombre}` : `Da ${loQueDa(da)}`;
  return `${n}: ${seLlaman(contra)}, ${ESCENARIOS[donde].nombre}. ${lleva}. ${estado}`;
}

/** @param {Foto} foto @param {(n: number) => void} escoge */
export function cuadra(foto, escoge) {
  const lista = $("camino");
  let puesto = "";
  /** El cuadro del que se habla. */
  let cual = 0;
  /** @type {Camino | null} */
  let va = null;

  /** @type {(c: Cuadro, q: Camino) => { li: HTMLElement, pide: () => void }} */
  function arma(c, q) {
    const fondo = nodo("img", "donde");
    fondo.src = q.estampa(c.donde);
    fondo.alt = "";
    const suyas = nodo("span", "caras", nodo("canvas", ""), nodo("canvas", ""));
    const premio = dibujo(c.trae ?? c.da);
    const gana = nodo("span", "premiecito", premio.de);
    const boton = nodo(
      "button",
      `paso ${c.como}${c.trae ? " trae" : ""}`,
      fondo,
      suyas,
      nodo("em", "", String(c.n)),
      gana,
      nodo("b", "", quien(c.contra)),
    );
    boton.type = "button";
    boton.dataset.n = String(c.n);
    boton.ariaLabel = seOye(c);
    boton.addEventListener("click", () => escoge(c.n));
    const vencido = c.como === "ya";
    // Tu trompo, parado donde vas; ya con todos vencidos, en la última.
    const voy = c === aqui(q) ? nodo("canvas", "voy") : null;
    return {
      li: nodo("li", c.como, ...(voy ? [voy] : []), boton),
      pide() {
        if (voy) foto(voy, { trompo: q.mio });
        caras(lienzos(suyas), c.contra, foto, vencido ? "normal" : "falta");
        premio.pide(foto);
      },
    };
  }
  /** El del que se habla, a media calle. */
  function alaVista() {
    const suyo = lista.children[cual - 1];
    if (!(suyo instanceof HTMLElement)) return;
    const sobra = lista.clientHeight - suyo.offsetHeight;
    lista.scrollTop = suyo.offsetTop - sobra / 2;
  }
  return {
    /** De cuál se habla. */
    cual: () => va?.cuadros.find((c) => c.n === cual),
    /** `n`: de cuál; sin decir, del que sigue. @type {(q: Camino, n?: number) => void} */
    pinta(q, n) {
      va = q;
      const sigue =
        q.cuadros.find((c) => c.n === q.aMedias) ??
        q.cuadros.find((c) => c.como === "va") ??
        q.cuadros.find((c) => c.trae) ??
        q.cuadros[q.cuadros.length - 1];
      cual = n ?? sigue.n;
      const clave = JSON.stringify([q.cuadros, q.mio]);
      if (clave !== puesto) {
        puesto = clave;
        const hechos = q.cuadros.map((c) => arma(c, q));
        lista.replaceChildren(...hechos.map((h) => h.li));
        for (const h of hechos) h.pide();
      }
      for (const b of lista.querySelectorAll("button"))
        b.ariaPressed = String(Number(b.dataset.n) === cual);
      if (n === undefined) alaVista();
      const suyo = q.cuadros[cual - 1];
      escribe($("cuadra-dice"), comoVa(suyo, q));
      const boton = $("vamos");
      boton.ariaDisabled = String(suyo.como === "falta");
      const dice = cual === q.aMedias ? "Seguir" : "¡Vamos!";
      escribe(/** @type {HTMLElement} */ (boton.firstElementChild), dice);
    },
  };
}
