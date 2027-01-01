// Jugar: se raspa, prende y, detrás de la llama, empieza (ADR 0025).
import { sinDedo } from "./arrastre.js";
import { sabeRaspar } from "./guardado.js";
import { telon } from "./telon.js";
/** @import { Marco } from "./blancos.js" */
/** @import { Cerillo } from "./menu.js" */

// Dos toques al cerillo antes de esto (ms) lo prenden, y con estas ganas ya es
// llamarada.
const SEGUIDO = 3000;
const LLAMARADA = 0.5;

/**
 * @param {object} on
 * @param {Cerillo} on.cerillo
 * @param {() => string} on.pantalla  en cuál va
 * @param {() => Marco | null} on.llama  dónde se ve
 * @param {(haz: () => void) => void} on.listo  en cuanto el lugar esté puesto
 * @param {(que: "chispa" | "prende" | "llamarada") => void} on.avisa
 * @param {() => void} on.entra  a jugar
 */
export function raspar({ cerillo, pantalla, llama, listo, avisa, entra }) {
  const cubre = telon();
  /** Si ya se raspó, y falta entrar. */
  let raspado = false;
  let tocado = -Infinity;
  function raspa() {
    if (raspado) return;
    raspado = true;
    cerillo.prende();
  }
  cerillo.sabe(sabeRaspar.recuerda());
  cerillo.alPrender(() => {
    // Con el dedo: ya aprendió.
    if (!raspado) {
      sabeRaspar.guarda(true);
      cerillo.sabe(true);
    }
    raspado = true;
    tocado = -Infinity;
    const de = pantalla();
    const ganas = cerillo.ganas();
    avisa(ganas > LLAMARADA ? "llamarada" : "prende");
    // Recién cambiado, el lugar puede tardar un instante. Si mientras tanto te
    // regresas, ya no se juega.
    listo(async () => {
      const sigue = () => pantalla() === de;
      if (sigue()) await cubre.cierra(llama(), ganas);
      raspado = false;
      if (sigue()) entra();
      else cerillo.apaga();
      cubre.abre();
    });
  });
  return {
    raspa,
    ya: () => raspado,
    /** Un toque enseña cómo se raspa; dos seguidos lo hacen por ti. Sin dedo, a la
     * primera. @type {(e: MouseEvent) => void} */
    toca(e) {
      const ya = e.timeStamp - tocado < SEGUIDO;
      if (raspado) return;
      if (sinDedo(e) || ya) return raspa();
      tocado = e.timeStamp;
      cerillo.brinca();
      avisa("chispa");
    },
  };
}
