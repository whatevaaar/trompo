// El vecino (ADR 0041 y 0047): quién es y tu trompo frente al suyo, parado en su ruedo.
// Si van los dos de por medio, quedan adentro del gis. Su estampa la dibuja el careo, que de aquí se va a su lugar en la partida.
import { ESCENARIOS } from "../../piezas/escenarios.js";
import { danado, globo, loQueDa } from "../dichos.js";
import { seLlaman } from "../armario.js";
import { $, escribe, lienzos } from "../pagina.js";
import { pon } from "./cosas.js";
/** @import { Armado } from "../../piezas/catalogo.js" */
/** @import { Estados } from "../../piezas/coleccion.js" */
/** @import { Escenario } from "../../piezas/escenarios.js" */
/** @import { Pinta } from "../../piezas/pinta.js" */
/** @import { Da } from "../dichos.js" */
/** @import { Foto } from "../pagina.js" */

/**
 * @typedef {object} Frente
 * @property {string[]} contra
 * @property {Escenario} donde
 * @property {Extract<Da, { que: "trompo" }> | null} trae  su trompo, si todavía lo trae
 * @property {string | null} mia  el tuyo que va de por medio
 * @property {boolean} gusto  ya le ganaste y no hay nada de por medio
 * @property {Da | null} da
 * @property {{ pinta: Pinta, armado: Armado, dano?: Estados }} mio
 * @property {boolean} varios  si tienes otro trompo con cual ir
 * @property {boolean} fijo    si el que traes no se desarma
 */
/** La junta, en un renglón. */
const REGLA = "Por cada uno que saques, un cerillo. Con tres ganas.";
/** @type {(f: Frente) => string} */
function regla({ contra, mia, gusto }) {
  // Quien repite una junta ya sabe cómo se juega.
  if (gusto) return "Ésta va por gusto: nada se daña ni se pierde.";
  if (contra.length > 1) return REGLA;
  return mia ? "El que gane se queda con los dos." : "";
}
/** Lo que se ve en medio del ruedo: los dos trompos o, si ya no trae el suyo, el premio
 * del paso. @type {(f: Frente) => { da: Da, dice: string, clase?: string }[]} */
export function enJuego({ trae, mio, da }) {
  if (!trae) return da ? [{ da, dice: `Ganas ${loQueDa(da)}` }] : [];
  const { nombre } = mio.pinta;
  return [
    { da: { que: "trompo", nombre, ...mio }, dice: nombre },
    { da: trae, dice: trae.nombre },
  ];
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
      const dice = regla(f);
      $("regla").hidden = !dice;
      escribe($("regla"), dice);
      pon($("en-juego"), enJuego(f), foto);
      seccion.classList.toggle("frente-a-frente", !!f.trae);
      seccion.classList.toggle("apuesta", !!f.mia);
      const { pinta, dano } = f.mio;
      escribe($("vas-con"), `Vas con ${pinta.nombre}`);
      escribe($("vas-dano"), danado(dano));
      const cambia = $("cambia-aqui");
      // Frente a frente ya se ve cuál es.
      if (!f.trae) foto(lienzos(cambia)[0], { trompo: f.mio });
      /** @type {HTMLButtonElement} */ (cambia).disabled = !f.varios;
      cambia.ariaLabel = f.varios
        ? `${pinta.nombre}: cambia de trompo`
        : pinta.nombre;
      $("va").ariaLabel = `¡Va! contra ${seLlaman(f.contra)}`;
      // Solo el tuyo se arma.
      $("al-taller").hidden = f.fijo;
    },
  };
}
