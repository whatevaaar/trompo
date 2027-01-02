// Cuándo sale la apertura (ADR 0044) y qué hace con lo tuyo: la primera vez te llega El
// Renegado; después, la carta se vuelve a leer desde Inicio.
import { rasca, siente } from "./efectos/haptica.js";
import { yaLlego } from "./interfaz/guardado.js";
import { estilo } from "./interfaz/pagina.js";
import { hereda } from "./piezas/renegado.js";
/** @import { Escena } from "./dibujo/escena.js" */
/** @import { Oido } from "./efectos/sonido.js" */
/** @import { Archivo } from "./interfaz/archivo.js" */
/** @import { Apertura } from "./interfaz/apertura/apertura.js" */
/** @import { Mio } from "./interfaz/mio.js" */
/** @import { Trompos } from "./trompos.js" */

/** El trapo sobre el polvo: qué tan rápido se siente y cuánto corre cada vez (cm). */
const TRAPO = { paso: 60, corre: 1 };
/** Cómo se siente cada ruido. @type {Record<string, Parameters<typeof siente>[0]>} */
const SE_SIENTE = {
  timbre: "aviso",
  golpe: "marca",
  nudo: "bueno",
  prende: "prende",
};

/** Con la que va escrita la etiqueta del paquete. */
const cargaSuLetra = () =>
  document.fonts.load('20px "Cedarville Cursive"').catch(() => []);

/**
 * @param {object} on
 * @param {Archivo} on.archivo
 * @param {Mio} on.mio
 * @param {Escena} on.vista
 * @param {Trompos} on.mesa
 * @param {Oido} on.oido
 * @param {() => void} on.cambia  vuelve a leer lo tuyo y lo pone
 */
export function laApertura({ archivo, mio, vista, mesa, oido, cambia }) {
  const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
  async function trae() {
    const [m, { teatro }] = await Promise.all([
      import("./interfaz/apertura/apertura.js"),
      import("./dibujo/apertura/teatro.js"),
      estilo("apertura"),
      cargaSuLetra(),
    ]);
    return m.apertura({
      monta() {
        /** @type {ReturnType<ReturnType<typeof teatro>> | undefined} */
        let foro;
        vista.presenta((render) => (foro = teatro(calma)(render)));
        return /** @type {NonNullable<typeof foro>} */ (foro);
      },
      desmonta: () => vista.presenta(null),
      suena(que) {
        if (que === "frota") return rasca(TRAPO.paso, TRAPO.corre);
        oido.suena({ que: "caja", como: que });
        if (SE_SIENTE[que]) siente(SE_SIENTE[que]);
      },
      ultimo: mio.lado,
      tira({ lado }) {
        if (lado) mio.enreda(lado);
        oido.suena({ que: "jalon", como: "bueno" });
        siente("bueno");
        vista.menu.salta();
        mesa.echa();
      },
    });
  }
  document.getElementById("a-carta")?.addEventListener("click", () =>
    trae().then(
      (a) => a.lee(),
      () => {},
    ),
  );
  return {
    /** Si toca, la trae. Sin internet se juega igual, y llega a la otra.
     * @type {() => Promise<Apertura | null>} */
    alista: async () => (yaLlego.recuerda() ? null : trae().catch(() => null)),
    /** @type {(a: Apertura | null) => Promise<void>} */
    async abre(a) {
      if (!a) return;
      archivo.haz((j) => ({ ok: true, juego: hereda(j) }));
      cambia();
      await a.abre();
      yaLlego.guarda(true);
    },
  };
}
