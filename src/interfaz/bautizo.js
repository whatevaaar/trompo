// El nombre de tu trompo: se escribe en su placa, con el teclado del teléfono.

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** `nombra` se llama al cerrar, se cierre como se cierre.
 * @type {(nombra: (n: string) => void) => { abre: (nombre: string) => void, cierra: () => void, sugiere: (suyo: string) => void }} */
export function bautizo(nombra) {
  const caja = /** @type {HTMLDialogElement} */ ($("bautizo"));
  const campo = /** @type {HTMLInputElement} */ ($("nombre"));
  const guarda = () => nombra(campo.value);
  // «close» avisa hasta el cuadro que sigue: si en lo que llega recargan o se van, el
  // nombre se perdía. Se guarda al cerrar, y repetirlo no cambia nada.
  function cierra() {
    if (!caja.open) return;
    guarda();
    caja.close();
  }
  caja.addEventListener("click", (e) => {
    if (e.target === caja) cierra();
  });
  for (const cual of ["submit", "cancel", "close"])
    caja.addEventListener(cual, guarda);
  return {
    abre(nombre) {
      campo.value = nombre;
      caja.showModal();
      campo.select();
    },
    cierra,
    /** Lo que se lee si lo dejas vacío: el de su pinta. */
    sugiere(suyo) {
      campo.placeholder = suyo;
    },
  };
}
