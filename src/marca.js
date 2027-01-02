// La marca de a dónde vas a caer: sigue al dedo al apuntar y en la picada, y avisa
// si de ahí te irías al vacío. También el botón de la picada, que avisa cuando con
// un toque contestas la que te va a caer (ADR 0045).
import { siente } from "./efectos/haptica.js";
import { riesgosa } from "./partida/orilla.js";
import { amenazado, contrapica } from "./partida/picada.js";
import { apunta } from "./partida/punteria.js";
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Punto } from "./interfaz/dedo.js" */
/** @import { Reto } from "./pelea.js" */

// Mientras la marca de tu picada está donde te irías para abajo.
const VOLADO = "¡Aguas! De ahí te vas pa’ abajo";

const BOTON = { saca: ["Picada", "arrastra"], choca: ["¡Chócala!", "toca"] };

/** @param {{ vista: Escena, reto: Reto, boton: HTMLElement, avisa: (texto: string) => void }} on */
export function marca({ vista, reto, boton, avisa }) {
  /** Si se está avisando que de ahí te vas. */
  let volado = false;
  const letras = [...boton.children];
  /** Si con un toque se contesta la que viene. */
  let urge = false;
  /** @type {(fase: string | undefined) => void} */
  function ponBoton(fase) {
    const r = reto.ronda();
    const { pico } = r.lados[0];
    boton.classList.toggle("gastada", pico);
    const va = fase === "juega" && !pico && amenazado(r, 0) !== null;
    if (va === urge) return;
    urge = va;
    boton.classList.toggle("urge", va);
    BOTON[va ? "choca" : "saca"].forEach((t, i) => (letras[i].textContent = t));
  }
  /** Dónde cae la picada con la marca ahí, y si de ahí te irías al vacío.
   * @type {(p: Punto) => { x: number, z: number, mal: boolean }} */
  function caeEn({ x, y }) {
    const r = reto.ronda();
    const p = vista.enPiso(x, y);
    const en = apunta(r, 0, p, vista.linea(x, y));
    return { ...en, mal: p.fuera || riesgosa(r, 0, en) };
  }
  return {
    caeEn,
    /** Tocaste el botón: si te va a caer una, la contestas ahí mismo. */
    contesta() {
      if (!urge || !contrapica(reto.ronda(), 0)) return false;
      siente("embiste");
      return true;
    },
    /** La marca sigue al dedo; al lanzar, se queda donde la dejaste.
     * @type {(fase: string | undefined, dedo: Punto | null) => void} */
    sigue(fase, dedo) {
      ponBoton(fase);
      const lanza = fase === "lanza";
      let mal = false;
      if (lanza && dedo) {
        const p = vista.enPiso(dedo.x, dedo.y);
        mal = p.fuera;
        reto.apunta(p);
      }
      const pica = fase === "juega" && !reto.ronda().lados[0].pico;
      const cae = pica && dedo ? caeEn(dedo) : null;
      vista.meta(lanza ? reto.meta() : cae, mal || cae?.mal);
      if (volado === !!cae?.mal) return;
      volado = !volado;
      avisa(volado ? VOLADO : "");
    },
  };
}
