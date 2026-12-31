// Lo que se apaga y se prende: el sonido (ADR 0023), en el menú y en la pausa, y
// la vibración. Es la misma llave en todos lados, y se queda en el aparato.
/** @import { mudo } from "./guardado.js" */

/** Los botones de esa clase. `cambia` se llama dentro del toque: así el navegador
 * deja sonar. @type {(clase: string, llave: typeof mudo, cambia: (apagado: boolean) => void) => void} */
export function apagador(clase, llave, cambia) {
  const botones = document.querySelectorAll(`.${clase}`);
  let apagado = llave.recuerda();
  const pinta = () => {
    for (const b of botones) b.setAttribute("aria-pressed", String(!apagado));
  };
  for (const b of botones)
    b.addEventListener("click", () => {
      apagado = !apagado;
      llave.guarda(apagado);
      pinta();
      cambia(apagado);
    });
  pinta();
}
