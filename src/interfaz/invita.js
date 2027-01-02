// La invitación a instalar (ADR 0028): un papelito en Inicio, después de la primera
// partida, una sola vez.
import { invitado } from "./guardado.js";

/** Lo que el navegador ofrece cuando la app se puede instalar.
 * @typedef {Event & { prompt: () => Promise<unknown> }} Ofrece */

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const INSTALADA =
  "(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)";

/** Un iPad dice que es una Mac, pero con varios dedos.
 * @type {(n: Pick<Navigator, "userAgent" | "maxTouchPoints">) => boolean} */
export const esIphone = ({ userAgent, maxTouchPoints }) =>
  /iPhone|iPad|iPod/.test(userAgent) ||
  (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
/** Cómo se invita: con el aviso del navegador, diciendo los pasos o de ningún
 * modo.
 * @type {(q: { instalada: boolean, enLinea: boolean, invitado: boolean, ofrece: boolean, iphone: boolean }) => "aviso" | "pasos" | null} */
export function comoInvita({ instalada, enLinea, invitado, ofrece, iphone }) {
  // Sin internet no se puede instalar: se espera a otra partida.
  if (instalada || !enLinea || invitado) return null;
  if (ofrece) return "aviso";
  return iphone ? "pasos" : null;
}
export const instalada = () =>
  matchMedia(INSTALADA).matches ||
  ("standalone" in navigator && navigator.standalone === true);

/** → cambió la pantalla (`app.js`). @type {() => (f: string) => void} */
export function invita() {
  const papelito = $("invita");
  /** @type {Ofrece | null} */
  let ofrece = null;
  // Aunque no haya dónde recordarlo, en esta visita no regresa.
  let ya = invitado.recuerda();
  const quita = () => {
    papelito.hidden = true;
  };
  addEventListener("beforeinstallprompt", (e) => {
    // El navegador no invita por su cuenta: a media partida estorba.
    e.preventDefault();
    ofrece = /** @type {Ofrece} */ (e);
  });
  addEventListener("appinstalled", quita);
  $("luego").addEventListener("click", quita);
  $("me-lo-llevo").addEventListener("click", () => {
    quita();
    void ofrece?.prompt();
    ofrece = null;
  });
  return (f) => {
    quita();
    if (f !== "fin") return;
    const como = comoInvita({
      instalada: instalada(),
      enLinea: navigator.onLine,
      invitado: ya,
      ofrece: !!ofrece,
      iphone: esIphone(navigator),
    });
    if (!como) return;
    papelito.dataset.como = como;
    papelito.hidden = false;
    ya = true;
    invitado.guarda(true);
  };
}
