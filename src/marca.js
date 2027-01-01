// La marca de a dónde vas a caer: sigue al dedo al apuntar y en la picada, y avisa
// si de ahí te irías al vacío.
import { riesgosa } from "./partida/orilla.js";
import { apunta } from "./partida/punteria.js";
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Punto } from "./interfaz/dedo.js" */
/** @import { Reto } from "./pelea.js" */

// Mientras la marca de tu picada está donde te irías para abajo.
const VOLADO = "¡Aguas! De ahí te vas pa’ abajo";

/** @param {{ vista: Escena, reto: Reto, avisa: (texto: string) => void }} on */
export function marca({ vista, reto, avisa }) {
  /** Si se está avisando que de ahí te vas. */
  let volado = false;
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
    /** La marca sigue al dedo; al lanzar, se queda donde la dejaste.
     * @type {(fase: string | undefined, dedo: Punto | null) => void} */
    sigue(fase, dedo) {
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
