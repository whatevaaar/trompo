// El sonido se quita y se pone en la portada y en la pausa (ADR 0023). Es la
// misma llave en los dos lados, y se queda en el aparato.
import { guardaMudo } from "./guardado.js";

/** `cambia` se llama dentro del toque: así el navegador deja sonar.
 * @type {(mudo: boolean, cambia: (mudo: boolean) => void) => void} */
export function bocina(mudo, cambia) {
  const botones = document.querySelectorAll(".bocina");
  const pinta = () => {
    for (const b of botones) b.setAttribute("aria-pressed", String(!mudo));
  };
  for (const b of botones)
    b.addEventListener("click", () => {
      mudo = !mudo;
      guardaMudo(mudo);
      pinta();
      cambia(mudo);
    });
  pinta();
}
