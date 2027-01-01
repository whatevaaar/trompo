// Lo que dura un aviso. Cuenta con el reloj del juego y no con el de la pared: si el
// aparato se traba, la pelea se hace lenta y el aviso con ella; si no, se quitaba sin
// que nadie lo viera. Con la pausa puesta también espera.

/** @param {(texto: string, ademas: string) => void} pon  lo escribe; `ademas`, lo que
 *   solo se oye */
export function aviso(pon) {
  let queda = Infinity;
  /** `s`: cuánto se queda. Sin decir, hasta que otro lo cambie.
   * @type {(texto: string, s?: number, ademas?: string) => void} */
  function di(texto, s = Infinity, ademas = "") {
    pon(texto, ademas);
    queda = s;
  }
  return {
    di,
    /** Un cuadro. @type {(dt: number) => void} */
    avanza(dt) {
      queda -= dt;
      if (queda <= 0) di("");
    },
  };
}
