// El fogonazo: la llama se come la pantalla y, al irse, deja ver el lugar. Tapa el
// cambio de un lado al otro.

// Lo que tarda en crecer y en irse, y lo que se deja ver el cerillo antes (ms).
const TARDA = { crece: 360, espera: 160, seVa: 320 };

/** @type {() => { cierra: () => Promise<void>, abre: () => void }} */
export function telon() {
  const tela = /** @type {HTMLElement} */ (document.getElementById("telon"));
  const llama = /** @type {HTMLElement} */ (tela.firstElementChild);
  const calma = matchMedia("(prefers-reduced-motion: reduce)");
  return {
    async cierra() {
      if (calma.matches) return;
      tela.hidden = false;
      const crece = llama.animate([{ scale: 0 }, { scale: 1 }], {
        duration: TARDA.crece,
        delay: TARDA.espera,
        easing: "ease-in",
        fill: "both",
      });
      await crece.finished;
    },
    async abre() {
      if (tela.hidden) return;
      const seVa = tela.animate([{ opacity: 1 }, { opacity: 0 }], TARDA.seVa);
      await seVa.finished;
      tela.hidden = true;
    },
  };
}
