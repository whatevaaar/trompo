// Salir a media partida (ADR 0020 y 0038). En la rápida se confirma y ya; en la
// campaña se deja para al rato o te rajas, que es perder y se confirma aparte.

/** Una de la campaña: contra quién, la pieza que se perdería, «tu cuerpo alto», y cómo
 * va lo que se queda guardado, «0 a 1»; vacío, si apenas empieza. Sin `pieza`, no hay nada apostado.
 * @typedef {{ quien: string, pieza: string, van: string }} EnJuego */

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** @type {(va: EnJuego | null, seguro: boolean) => { titulo: string, texto: string }} */
export function comoSePregunta(va, seguro) {
  if (!va)
    return { titulo: "¿Te vas?", texto: "Si sales, esta partida se pierde." };
  const { quien, pieza, van } = va;
  if (seguro)
    return {
      titulo: "¿Te rajas?",
      texto: pieza
        ? `Cuenta como perder: ${quien} se queda con ${pieza} hasta que le ganes.`
        : "Cuenta como perder, y empiezas ésta otra vez.",
    };
  return {
    titulo: "¿Te vas?",
    texto: `Tranquilo: se queda guardada.${van ? ` Van ${van}.` : ""}`,
  };
}

/** @param {{ enJuego: () => EnJuego | null, sigue: () => void, sale: () => void, raja: () => void }} on */
export function salida({ enJuego, sigue, sale, raja }) {
  const caja = /** @type {HTMLDialogElement} */ ($("salida"));
  /** @param {boolean} seguro  ya dijo que se raja */
  function pon(seguro) {
    const va = enJuego();
    const { titulo, texto } = comoSePregunta(va, seguro);
    $("salida-titulo").textContent = titulo;
    $("salida-texto").textContent = texto;
    $("salida-botones").hidden = seguro;
    $("salida-rajarse").hidden = !seguro;
    $("me-rajo").hidden = !va;
    $("al-rato").textContent = va ? "Al rato" : "Salir";
    // Lo seguro es lo que trae el foco.
    $(seguro ? "no-me-rajo" : "sigue").focus();
  }
  $("me-rajo").addEventListener("click", () => pon(true));
  $("no-me-rajo").addEventListener("click", () => pon(false));
  caja.addEventListener("close", () => {
    const que = caja.returnValue;
    if (que === "raja") raja();
    if (que === "raja" || que === "salir") sale();
    else sigue();
  });
  return {
    abierta: () => caja.open,
    pregunta() {
      caja.returnValue = "";
      caja.showModal();
      pon(false);
    },
    cierra: () => caja.close(),
  };
}
