// Lo que hace de la página una app que se instala (ADR 0028).
import { estreno } from "./estreno.js";
import { esIphone, instalada, invita } from "./invita.js";
import { version } from "./version.js";

/** → cambió la pantalla; `fin`, si es Inicio y se acaba de jugar.
 * @type {() => (f: string) => void} */
export function app() {
  const busca = version();
  const papelito = invita();
  let falta = esIphone(navigator) && !instalada();
  return (f) => {
    papelito(f);
    if (f !== "inicio" && f !== "fin") return;
    busca();
    // Ya con el menú puesto: mientras carga, estorbaría.
    if (falta) estreno();
    falta = false;
  };
}
