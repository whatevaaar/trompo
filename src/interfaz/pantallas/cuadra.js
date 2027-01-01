// La cuadra (ADR 0041): el camino como un avión pintado con gis. Los vencidos traen
// pegada su estampa; el que toca, en oro; los demás, a la vista con lo que dan. Se
// toca uno para saber de él y se raspa para ir.
import { ESCENARIOS } from "../../piezas/escenarios.js";
import { enDonde, loQueDa, quien } from "../dichos.js";
import { seLlaman } from "../armario.js";
import { $, caras, escribe, lienzos, nodo } from "../pagina.js";
import { dibujo } from "./cosas.js";
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @import { Da } from "../dichos.js" */
/** @import { Foto } from "../pagina.js" */

/**
 * @typedef {object} Cuadro
 * @property {number} n
 * @property {string[]} contra
 * @property {Escenario} donde
 * @property {"ya" | "dorada" | "va" | "falta"} como
 * @property {Da} da
 * @property {boolean} revancha
 *
 * @typedef {object} Camino
 * @property {Cuadro[]} cuadros
 * @property {boolean} terminada
 * @property {number} doradas
 * @property {number} de
 * @property {boolean} completa
 * @property {number[]} van  cómo va la que quedó a medias; vacío, si no hay
 * @property {(donde: Escenario) => string} estampa  la imagen del lugar
 */
/** Lo que se dice del cuadro escogido. @type {(c: Cuadro, q: Camino) => string} */
export function comoVa(c, { terminada, van, doradas, de, completa }) {
  const nombre = seLlaman(c.contra);
  const da = loQueDa(c.da);
  if (c.como === "va")
    return van.length
      ? `Te espera${c.contra.length > 1 ? "n" : ""} ${nombre}: van ${van.join(" a ")}.`
      : `${nombre}, ${enDonde(c.donde)}. Te da${c.contra.length > 1 ? "n" : ""} ${da}.`;
  if (c.como === "falta")
    return `Más adelante: ${nombre}. Te da${c.contra.length > 1 ? "n" : ""} ${da}.`;
  if (c.revancha)
    return `Gánale a ${nombre} arriesgando y su estampa se hace dorada.`;
  if (completa) return "¡Puras doradas! La cuadra es toda tuya.";
  if (c.como === "dorada")
    return `${nombre}: su estampa es dorada, ya arriesgaste y ganaste.`;
  if (terminada) return `Llevas ${doradas} doradas de ${de}.`;
  return `Ya le ganaste a ${nombre}.`;
}
/** Lo que se oye de un cuadro. @type {(c: Cuadro) => string} */
function seOye({ n, contra, donde, como, da, revancha }) {
  const estado = {
    ya: "ya le ganaste",
    dorada: "ya le ganaste, estampa dorada",
    va: "te toca",
    falta: "todavía no",
  }[como];
  const extra = revancha ? ", hay revancha" : "";
  return `${n}: ${seLlaman(contra)}, ${ESCENARIOS[donde].nombre}. Da ${loQueDa(da)}. ${estado}${extra}`;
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
    const premio = dibujo(c.da);
    const gana = nodo("span", "premiecito", premio.de);
    const boton = nodo(
      "button",
      `paso ${c.como}${c.revancha ? " revancha" : ""}`,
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
    const vencido = c.como === "ya" || c.como === "dorada";
    return {
      li: nodo("li", "", boton),
      pide() {
        const es = c.como === "dorada" ? "dorada" : "normal";
        caras(lienzos(suyas), c.contra, foto, vencido ? es : "falta");
        premio.pide(foto);
      },
    };
  }
  return {
    /** De cuál se habla. */
    cual: () => va?.cuadros.find((c) => c.n === cual),
    /** `n`: de cuál; sin decir, del que sigue. @type {(q: Camino, n?: number) => void} */
    pinta(q, n) {
      va = q;
      const sigue =
        q.cuadros.find((c) => c.como === "va") ??
        q.cuadros.find((c) => c.revancha) ??
        q.cuadros[q.cuadros.length - 1];
      cual = n ?? sigue.n;
      const clave = JSON.stringify(q.cuadros);
      if (clave !== puesto) {
        puesto = clave;
        const hechos = q.cuadros.map((c) => arma(c, q));
        lista.replaceChildren(...hechos.map((h) => h.li));
        for (const h of hechos) h.pide();
      }
      for (const b of lista.querySelectorAll("button"))
        b.ariaPressed = String(Number(b.dataset.n) === cual);
      const suyo = q.cuadros[cual - 1];
      escribe($("cuadra-dice"), comoVa(suyo, q));
      const sePuede = suyo.como === "va" || suyo.revancha;
      const boton = $("vamos");
      boton.ariaDisabled = String(!sePuede && !q.completa);
      const dice = q.van.length ? "Seguir" : "¡Vamos!";
      const suTexto = q.completa ? "Partida rápida" : dice;
      escribe(/** @type {HTMLElement} */ (boton.firstElementChild), suTexto);
    },
  };
}
