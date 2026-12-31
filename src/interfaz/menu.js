// El menú: Inicio, Tu trompo, La reta y la salida de la partida (ADR 0020).
// Dice qué se pidió; hacerlo le toca a quien lo usa.
import { caja } from "./caja.js";
import { camino } from "./camino.js";
import { llena } from "./opciones.js";
/** @import { Ficha } from "../piezas/ficha.js" */
/** @import { Dibujo } from "./caja.js" */
/** @import { Pantalla } from "./camino.js" */

/**
 * @typedef {object} Pedidos
 * @property {() => void} mira       cambió la pantalla y lo que tapa
 * @property {() => void} cambia     cambió tu trompo
 * @property {() => void} guarda     cambió otra cosa que se recuerda
 * @property {() => void} otraPinta
 * @property {(haz: () => void) => void} listo  en cuanto el lugar esté puesto
 * @property {() => void} juega      partida nueva, contra lo que diga La reta
 * @property {() => void} otraVez    los mismos trompos y el mismo rival
 * @property {() => void} sale
 * @property {Dibujo} caja  quién dibuja la caja de Tesoros
 *
 * @typedef {object} Menu
 * @property {() => void} arranca
 * @property {(f: string) => void} fase   la partida cambió de fase
 * @property {() => boolean} pausa  si se está preguntando
 * @property {(ancho: number, alto: number) => { abajo: number, lado: number }} tapa
 *   lo que cubre la pantalla de ahora (px)
 */

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
// Al volver a Inicio, el foco va al botón de donde saliste.
/** @type {Partial<Record<Pantalla, string>>} */
const DE = {
  taller: "a-taller",
  tesoros: "a-tesoros",
  pieza: "a-tesoros",
  acomoda: "a-tesoros",
};

/** @type {(ficha: Ficha | null, on: Pedidos) => Menu} */
export function menu(ficha, on) {
  const nombre = $("nombre");
  const salida = /** @type {HTMLDialogElement} */ ($("salida"));
  const pantallas = [$("inicio"), $("taller"), $("reta")];
  let enPartida = false;
  llena(ficha);

  /** @type {(p: Pantalla) => void} */
  function muestra(p) {
    for (const s of pantallas) s.hidden = s.id !== p;
    on.mira();
  }
  const va = camino(history, {
    pon(p, antes) {
      // Atrás con el nombre a medio escribir: soltarlo lo guarda.
      nombre.blur();
      if (antes === "juego") {
        enPartida = false;
        on.sale();
      }
      const enCaja = tesoros.pon(p);
      muestra(p);
      if (enCaja) return;
      // El foco sigue a la pantalla: a su título, o al botón de donde saliste.
      if (p === "inicio") $(DE[antes] ?? "a-reta").focus();
      else if (p === "juego") $("salir").focus();
      else $(p).querySelector("h2")?.focus();
    },
    enPartida: () => enPartida,
    atras() {
      if (!salida.open) return pregunta();
      // Sin esperar a que el navegador avise que cerró: puede venir otro atrás.
      salida.close();
      va.sigue();
    },
  });
  const tesoros = caja(on.caja, va);
  function pregunta() {
    salida.returnValue = "";
    salida.showModal();
  }

  addEventListener("popstate", va.regresa);
  $("a-taller").addEventListener("click", () => va.abre("taller"));
  $("a-reta").addEventListener("click", () => va.abre("reta"));
  $("a-tesoros").addEventListener("click", () => va.abre("tesoros"));
  $("atras").addEventListener("click", va.inicio);
  $("salir").addEventListener("click", pregunta);
  salida.addEventListener("close", () => {
    if (salida.returnValue === "salir") va.inicio();
    else va.sigue();
  });

  // «Listo» en el teclado cierra el nombre; no sale del taller.
  nombre.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    nombre.blur();
  });
  $("taller").addEventListener("change", on.cambia);
  $("otra-pinta").addEventListener("click", on.otraPinta);
  $("taller").addEventListener("submit", (e) => {
    e.preventDefault();
    va.inicio();
  });
  $("reta").addEventListener("change", on.guarda);
  $("reta").addEventListener("submit", (e) => {
    e.preventDefault();
    // Recién cambiado, el lugar puede tardar un instante. Si mientras tanto te
    // regresas, ya no se juega.
    on.listo(() => {
      if ($("reta").hidden) return;
      va.juega();
      on.juega();
    });
  });
  $("otra-vez").addEventListener("click", () => {
    on.otraVez();
    $("salir").focus();
  });
  $("a-inicio").addEventListener("click", va.inicio);

  return {
    arranca() {
      muestra("inicio");
      va.arranca();
    },
    fase(f) {
      enPartida = f !== "arma" && f !== "fin";
      if (f === "fin") $("otra-vez").focus();
    },
    pausa: () => salida.open,
    tapa(ancho, alto) {
      const s = pantallas.find((s) => !s.hidden);
      const { left, top } =
        (s?.querySelector(".faja") ?? s)?.getBoundingClientRect() ??
        new DOMRect(ancho, alto);
      // Acostado, lo que se escoge va a un lado.
      return ancho < alto
        ? { abajo: alto - top, lado: 0 }
        : { abajo: 0, lado: ancho - left };
    },
  };
}
