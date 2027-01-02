// El nombre de tu trompo: se escribe en su placa, con el teclado del teléfono.

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** `nombra` se llama en cuanto se confirma, se cierre como se cierre. Puede repetirse.
 * @type {(nombra: (n: string) => void) => { abre: (nombre: string) => void, cierra: () => void, sugiere: (suyo: string) => void }} */
export function bautizo(nombra) {
  const caja = /** @type {HTMLDialogElement} */ ($("bautizo"));
  const campo = /** @type {HTMLInputElement} */ ($("nombre"));
  const guarda = () => nombra(campo.value);
  caja.addEventListener("click", (e) => {
    if (e.target !== caja) return;
    guarda();
    caja.close();
  });
  // Se guarda al confirmar y no al cerrar: «close» avisa después, y si en ese instante
  // se recarga la página, el nombre se perdía.
  for (const cuando of ["submit", "cancel", "close"])
    caja.addEventListener(cuando, guarda);
  return {
    abre(nombre) {
      campo.value = nombre;
      caja.showModal();
      campo.select();
    },
    cierra() {
      if (!caja.open) return;
      // «close» avisa después: que quien cierra ya lo encuentre puesto.
      guarda();
      caja.close();
    },
    /** Lo que se lee si lo dejas vacío: el de su pinta. */
    sugiere(suyo) {
      campo.placeholder = suyo;
    },
  };
}
