// El nombre de tu trompo: se escribe en su placa, con el teclado del teléfono.

/** @type {(id: string) => HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** `nombra` se llama al cerrar, se cierre como se cierre.
 * @type {(nombra: (n: string) => void) => { abre: (nombre: string) => void, cierra: () => void, sugiere: (suyo: string) => void }} */
export function bautizo(nombra) {
  const caja = /** @type {HTMLDialogElement} */ ($("bautizo"));
  const campo = /** @type {HTMLInputElement} */ ($("nombre"));
  caja.addEventListener("click", (e) => {
    if (e.target === caja) caja.close();
  });
  caja.addEventListener("close", () => nombra(campo.value));
  return {
    abre(nombre) {
      campo.value = nombre;
      caja.showModal();
      campo.select();
    },
    cierra() {
      if (!caja.open) return;
      // «close» avisa después: que quien cierra ya lo encuentre puesto.
      nombra(campo.value);
      caja.close();
    },
    /** Lo que se lee si lo dejas vacío: el de su pinta. */
    sugiere(suyo) {
      campo.placeholder = suyo;
    },
  };
}
