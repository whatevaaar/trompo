// El vecino (ADR 0041): quién es, qué pide, qué da y con qué trompo vas, parado en su
// ruedo. Su estampa la dibuja el careo, que de aquí se va a su lugar en la partida.
import { ESCENARIOS } from "../../piezas/escenarios.js";
import { danado, globo, loQueDa, nota, pieza } from "../dichos.js";
import { seLlaman } from "../armario.js";
import { $, escribe, lienzos } from "../pagina.js";
import { pon } from "./cosas.js";
/** @import { Armado } from "../../piezas/catalogo.js" */
/** @import { Ejemplar, Estados } from "../../piezas/coleccion.js" */
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @import { Pinta } from "../../piezas/pinta.js" */
/** @import { Da } from "../dichos.js" */
/** @import { Foto } from "../pagina.js" */

/**
 * @typedef {object} Frente
 * @property {string[]} contra
 * @property {Escenario} donde
 * @property {boolean} revancha
 * @property {Ejemplar | null} pide
 * @property {Ejemplar | null} tiene
 * @property {boolean} repite  ya le ganaste: va por puro gusto
 * @property {Da | null} da
 * @property {boolean} dorada
 * @property {string | null} falta
 * @property {{ pinta: Pinta, armado: Armado, dano?: Estados }} mio
 * @property {boolean} varios  si tienes otro trompo con cual ir
 * @property {{ puesta: boolean, hay: boolean }} apuesta
 */
/** La junta, en un renglón. */
const REGLA = "Por cada uno que saques, un cerillo. Con tres ganas.";
/** Lo que está en juego, como se lee. @type {(f: Frente) => { da: Da, dice: string, clase?: string }[]} */
export function enJuego({ contra, pide, tiene, da, dorada, revancha }) {
  if (!da) return [];
  /** @type {{ da: Da, dice: string, clase?: string }[]} */
  const van = [];
  if (pide)
    van.push({
      da: { que: "pieza", pieza: pide },
      dice: `Arriesgas tu ${pieza(pide)}`,
      clase: "arriesga",
    });
  van.push({ da, dice: `Ganas ${loQueDa(da)}` });
  if (tiene)
    van.push({
      da: { que: "pieza", pieza: tiene },
      dice: `Recuperas tu ${pieza(tiene)}`,
    });
  if (contra.length > 1 || revancha) return van;
  const es = dorada ? "dorada" : "normal";
  /** @type {Da} */
  const estampa = { que: "estampa", vecino: contra[0], es };
  van.push({ da: estampa, dice: `y ${loQueDa(estampa)}` });
  return van;
}

/** @param {Foto} foto */
export function vecino(foto) {
  const seccion = $("vecino");
  return {
    /** @type {(f: Frente) => void} */
    pinta(f) {
      const junta = f.contra.length > 1;
      seccion.classList.toggle("junta", junta);
      escribe(
        $("vecino-titulo"),
        junta ? "La junta" : ESCENARIOS[f.donde].nombre,
      );
      $("globo").hidden = junta;
      escribe($("globo"), globo(f.contra));
      const regla = $("regla");
      regla.hidden = !junta;
      escribe(regla, REGLA);
      pon($("en-juego"), enJuego(f), foto);
      const { pinta, dano } = f.mio;
      escribe($("vas-con"), `Vas con ${pinta.nombre}`);
      escribe($("vas-dano"), danado(dano));
      const cambia = $("cambia-aqui");
      foto(lienzos(cambia)[0], { trompo: f.mio });
      /** @type {HTMLButtonElement} */ (cambia).disabled = !f.varios;
      cambia.ariaLabel = f.varios
        ? `${pinta.nombre}: cambia de trompo`
        : pinta.nombre;
      escribe($("nota"), nota(f.falta, f.apuesta.hay));
      const va = $("va");
      // Sin qué apostar se puede, por puro gusto.
      va.ariaDisabled = String(!!f.falta && f.falta !== "falta-apostar");
      va.ariaLabel = `¡Va! contra ${seLlaman(f.contra)}`;
      $("al-taller").classList.toggle("principal", !!f.falta && f.apuesta.hay);
    },
  };
}
