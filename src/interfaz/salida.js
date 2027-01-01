// Salir a media partida (ADR 0020 y 0034). De a mentís se confirma y ya; de a
// devis se deja para al rato o te rajas, que cuesta la pieza y se confirma aparte.

/** Lo que está en juego: con quién, la pieza que se perdería, «tu cuerpo alto», y
 * cómo va lo que se queda guardado, «0 a 1».
 * @typedef {{ quien: string, pieza: string, van: string }} EnJuego */

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** @param {{ enJuego: () => EnJuego | null, sigue: () => void, sale: () => void, raja: () => void }} on */
export function salida({ enJuego, sigue, sale, raja }) {
  const caja = /** @type {HTMLDialogElement} */ ($("salida"));
  const [mentis, devis] = [$("salida-mentis"), $("salida-devis")];
  const [titulo, texto] = [$("salida-titulo"), $("salida-texto")];
  /** @param {EnJuego | null} va @param {boolean} [seguro]  ya dijo que se raja */
  function pon(va, seguro = false) {
    mentis.hidden = !!va;
    devis.hidden = !va || seguro;
    $("salida-rajarse").hidden = !seguro;
    titulo.textContent = va && !seguro ? "¿Te vas?" : "¿Te rajas?";
    if (!va) texto.textContent = "Si sales, esta partida se pierde.";
    else if (seguro)
      texto.textContent = `${va.quien} se queda con ${va.pieza}. Esa pieza ya no regresa.`;
    else
      texto.textContent = `«Al rato» deja la reta pendiente: van ${va.van}. Si te rajas, pierdes ${va.pieza}.`;
  }
  $("me-rajo").addEventListener("click", () => {
    pon(enJuego(), true);
    // Lo seguro es lo que trae el foco.
    $("no-me-rajo").focus();
  });
  $("no-me-rajo").addEventListener("click", () => {
    pon(enJuego());
    $("sigue-devis").focus();
  });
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
      const va = enJuego();
      pon(va);
      caja.showModal();
      if (va) $("sigue-devis").focus();
    },
    cierra: () => caja.close(),
  };
}
