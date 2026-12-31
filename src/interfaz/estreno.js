// Lo que enseña un iPhone mientras abre la app: sin esto, una pantalla blanca. Lo
// pide como imagen del tamaño exacto del aparato, y la toma al agregarla.
import { CIELO } from "../piezas/tintas.js";

/** El mismo azul con el que carga la página. */
export function estreno() {
  const c = document.createElement("canvas");
  c.width = screen.width * devicePixelRatio;
  c.height = screen.height * devicePixelRatio;
  const g = c.getContext("2d");
  if (!g) return;
  g.fillStyle = CIELO.menu.lejos;
  g.fillRect(0, 0, c.width, c.height);
  const liga = document.createElement("link");
  liga.rel = "apple-touch-startup-image";
  liga.href = c.toDataURL();
  document.head.append(liga);
}
